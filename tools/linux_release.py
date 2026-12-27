"""Promote verified Linux packages to an unpublished GitHub release. Python 3.11+."""

import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tomllib
import zipfile

DESKTOP = Path(__file__).resolve().parents[1] / "apps/desktop"
TAURI = DESKTOP / "src-tauri"
REPO = os.environ.get("GITHUB_REPOSITORY", "mucahit-kaya/OpenFizika")
LIMIT = 64 * 1024 * 1024


def require(ok, message):
    if not ok:
        raise ValueError(message)


def api(path, *, binary=False):
    data = subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}"], timeout=90)
    return data if binary else json.loads(data)


def summary(line):
    print(line)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as out:
            print(line, file=out)


def package_names(version):
    native = json.loads((TAURI / "tauri.conf.json").read_text())["version"]
    web = json.loads((DESKTOP / "package.json").read_text())["version"]
    rust = tomllib.loads((TAURI / "Cargo.toml").read_text())["package"]["version"]
    require(version == native == web == rust and re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version),
            "Version must match the desktop, Tauri and Cargo manifests")
    rev = json.loads((TAURI / "tauri.packages.conf.json").read_text())["bundle"]["linux"]["rpm"]["release"]
    require(re.fullmatch(r"[0-9]+", rev), "Expected numeric RPM release")
    return {
        "deb-amd64": f"OpenFizika_{version}_amd64.deb",
        "deb-arm64": f"OpenFizika_{version}_arm64.deb",
        "rpm-x86_64": f"OpenFizika-{version}-{rev}.x86_64.rpm",
        "rpm-aarch64": f"OpenFizika-{version}-{rev}.aarch64.rpm",
    }


def validate_source(run, built, target):
    require(run["repository"]["full_name"] == (run.get("head_repository") or {}).get("full_name") == REPO,
            "Only same-repository candidates can be promoted")
    # A reusable workflow shares the run ID and event of its caller.
    source = {"pull_request": "quality.yml", "workflow_dispatch": "linux-packages.yml"}.get(run["event"])
    require(source, "Expected a pull request or manual main build")
    require(run["path"] == f".github/workflows/{source}"
            and run["workflow_id"] == api(f"actions/workflows/{source}")["id"],
            "Wrong package workflow for this event")
    require(run["status"] == "completed" and run["conclusion"] == "success" and run["run_attempt"] == 1,
            "Use a successful first attempt to avoid mixed or replaced artifacts")
    if run["event"] == "workflow_dispatch":
        require(run["head_branch"] == "main" and run["head_sha"] == built == target,
                "Manual packages must come from this exact main commit")
    else:
        # A PR run reports the branch tip, but checkout tests a synthetic merge.
        tested = api(f"git/commits/{built}")
        merged = api(f"git/commits/{target}")
        parents = [p["sha"] for p in merged["parents"]]
        require(len(parents) == 2 and parents[1] == run["head_sha"]
                and parents == [p["sha"] for p in tested["parents"]]
                and merged["tree"]["sha"] == tested["tree"]["sha"],
                "PR parents or tree differ from main. Test fresh main packages instead.")
    quality = api(f"actions/runs?event=push&head_sha={target}&branch=main&per_page=50")
    runs = [r for r in quality["workflow_runs"] if r["path"] == ".github/workflows/quality.yml"]
    require(runs and runs[0]["head_sha"] == target and runs[0]["conclusion"] == "success",
            "Wait for successful main Quality checks")


def candidates(run_id, names):
    response = api(f"actions/runs/{run_id}/artifacts?per_page=100")
    items = response["artifacts"]
    # Windows and macOS jobs can finish before, during or after the Linux preview.
    # Accept only their exact names for this commit and never download them here.
    count = len(items)
    require(response["total_count"] == count and 4 <= count <= 7
            and len({a["id"] for a in items}) == count
            and len({a["name"] for a in items}) == count
            and all((a.get("workflow_run") or {}).get("id", int(run_id)) == int(run_id)
                    for a in items), "Expected four distinct artifacts for Linux from one run")
    by_name = {item["name"]: item for item in items}
    built = items[0]["name"].rsplit("-", 1)[-1]
    require(re.fullmatch("[0-9a-f]{40}", built), "Invalid artifact commit")
    expected = {f"OpenFizika-{key}-{built}": filename for key, filename in names.items()}
    other = {f"OpenFizika-{kind}-{built}" for kind in ("windows-x64", "windows-arm64", "macos-universal")}
    require(set(by_name) - other == set(expected), "Wrong format, architecture or mixed commits")
    result = []
    for name, filename in expected.items():
        item = by_name[name]
        require(not item["expired"] and 0 < item["size_in_bytes"] <= LIMIT, f"Unavailable artifact {name}")
        result.append((item, filename))
    return built, result


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_pair(item, filename):
    raw = api(f"actions/artifacts/{item['id']}/zip", binary=True)
    require(len(raw) == item["size_in_bytes"] and "sha256:" + digest(raw) == item["digest"],
            f"Archive digest or size mismatch for {filename}")
    sidecar = filename + ".sha256"
    # Never extract paths or run programs supplied by a build.
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        require(sorted(archive.namelist()) == [filename, sidecar], "Unexpected ZIP entries")
        for info in archive.infolist():
            require(info.orig_filename == info.filename and stat.S_IFMT(info.external_attr >> 16)
                    in (0, stat.S_IFREG) and 0 < info.file_size <= (LIMIT if info.filename == filename else 512),
                    "Unsafe ZIP member")
        package = archive.read(filename)
        checksum = archive.read(sidecar)
    require(checksum == f"{digest(package)}  {filename}\n".encode(), f"Wrong SHA-256 for {filename}")
    return {filename: package, sidecar: checksum}


def prepare(run_id, target, names, destination=None):
    built, items = candidates(run_id, names)
    if destination is None:
        require(built == target, "Unexpected preview commit")
    else:
        run = api(f"actions/runs/{run_id}")
        require(str(run["id"]) == run_id, "Run ID mismatch")
        validate_source(run, built, target)
        destination.mkdir()
    hashes = {}
    summary(f"### Linux packages · run {run_id}\n\nBuild commit {built}\n")
    for item, name in items:
        for filename, data in read_pair(item, name).items():
            hashes[filename] = digest(data)
            if destination is not None:
                (destination / filename).write_bytes(data)
        summary(f"- {name} — SHA-256 {hashes[name]}")
    return hashes


def releases(tag):
    page = 1
    while True:
        rows = api(f"releases?per_page=100&page={page}")
        for row in rows:
            if row["tag_name"] == tag:
                yield row
        if len(rows) < 100:
            return
        page += 1


def create_draft(run_id, target, version, names, directory, hashes):
    tag = "v" + version
    allowed = {entry for name in names.values() for entry in (name, name + ".sha256")}
    require(set(hashes) == allowed == {f.name for f in directory.iterdir()}, "Expected exactly eight files")
    for path in directory.iterdir():
        require(path.is_file() and not path.is_symlink() and digest(path.read_bytes()) == hashes[path.name],
                f"Staging mismatch for {path.name}")
    require(not list(releases(tag)), "Release or draft already exists. Inspect it manually.")
    refs = api(f"git/matching-refs/tags/{tag}")
    require(not any(ref["ref"] == f"refs/tags/{tag}" for ref in refs), "Tag already exists")
    require(api("git/ref/heads/main")["object"]["sha"] == target, "main has advanced")
    notes = (f"Linux packages from https://github.com/{REPO}/actions/runs/{run_id}.\n\n"
             "Check the matching SHA-256 file before installation. If the window stays blank, "
             "use the launcher's compatibility action or run `openfizika --compatibility`.\n\n"
             "Installation and troubleshooting: https://mucahit-kaya.github.io/OpenFizika/linux.html")
    subprocess.run(["gh", "release", "create", tag, "--repo", REPO, "--draft", "--target", target,
                    "--title", f"OpenFizika {tag}", "--generate-notes", "--notes", notes,
                    *[str(directory / name) for name in sorted(allowed)]], check=True, timeout=180)
    matches = list(releases(tag))
    require(len(matches) == 1, "Confirm the draft on GitHub before retrying")
    draft = matches[0]
    require(draft["draft"] and draft["target_commitish"] == target, "Inspect the release target and state")
    assets = draft["assets"]
    require(len(assets) == 8 and all(a["state"] == "uploaded" for a in assets)
            and {a["name"]: a["digest"] for a in assets} == {n: "sha256:" + h for n, h in hashes.items()},
            "Draft incomplete. Check all assets before publication.")
    summary(f"Draft only: {draft['html_url']}\n\nReview installation coverage before publishing.")


def main():
    mode, = sys.argv[1:]
    require(mode in {"preview", "prepare", "draft"}, "Expected preview, prepare or draft")
    target = os.environ["GITHUB_SHA"]
    if mode == "preview":
        version = json.loads((TAURI / "tauri.conf.json").read_text())["version"]
        prepare(os.environ["GITHUB_RUN_ID"], target, package_names(version))
        summary(f"\nTest these exact packages. Once main matches, use version v{version} "
                f"and this run ID {os.environ['GITHUB_RUN_ID']} in Release.")
        return
    require(os.environ["GITHUB_REF"] == "refs/heads/main"
            and os.environ["GITHUB_EVENT_NAME"] == "workflow_dispatch", "Manual main releases only")
    run_id = os.environ["RUN_ID"]
    require(re.fullmatch("[1-9][0-9]{0,18}", run_id), "Use the numeric Actions run ID")
    version = os.environ["VERSION"].removeprefix("v")
    names = package_names(version)
    destination = Path(os.environ["RUNNER_TEMP"]) / "release-assets"
    if mode == "prepare":
        hashes = prepare(run_id, target, names, destination)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            print("hashes=" + json.dumps(hashes), file=out)
    else:
        create_draft(run_id, target, version, names, destination, json.loads(os.environ["EXPECTED_HASHES"]))


if __name__ == "__main__":
    try:
        main()
    except (OSError, KeyError, ValueError, subprocess.SubprocessError, zipfile.BadZipFile) as error:
        raise SystemExit(f"Linux release stopped: {error}") from error
