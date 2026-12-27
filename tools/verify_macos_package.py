"""Verify one ad-hoc signed universal app on its read-only DMG. Python 3.11+."""

from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import tempfile
import tomllib

ROOT = Path(__file__).resolve().parents[1]
ARCHES = {"arm64", "x86_64"}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def apple(tool, *args):
    return subprocess.check_output(
        ["/usr/bin/" + tool, *args], text=True, stderr=subprocess.STDOUT, timeout=120
    )


@contextmanager
def mounted(image):
    apple("hdiutil", "verify", image)
    mount = Path(tempfile.mkdtemp(prefix="openfizika-dmg-")).resolve()
    attached = False
    try:
        apple("hdiutil", "attach", "-readonly", "-nobrowse", "-noautoopen", "-mountpoint", mount, image)
        attached = True
        yield mount
    finally:
        # Even a failed inspection must release our own volume. Never recursively
        # delete a mount point or detach an unrelated volume by its display name.
        if attached or mount.is_mount():
            apple("hdiutil", "detach", mount)
        if mount.exists():
            mount.rmdir()


def read(path):
    require(path.is_file() and not path.is_symlink() and path.stat().st_size, f"Missing or invalid {path}")
    return path.read_bytes()


def macho_uuids(executable):
    output = apple("dwarfdump", "--uuid", executable)
    entries = re.findall(r"^UUID: ([0-9A-Fa-f-]+) \(([^)]+)\)", output, re.MULTILINE)
    require(len(entries) == len(ARCHES) and {arch for _, arch in entries} == ARCHES,
            "Expected arm64 and x86_64 Mach-O UUIDs")
    return dict((arch, identifier) for identifier, arch in entries)


def inspect_app(app, built_executable, root, version, minimum):
    require(app.is_dir() and not app.is_symlink(), "Missing application bundle")
    contents = app / "Contents"
    resources = contents / "Resources"
    executable = contents / "MacOS/openfizika"
    info = plistlib.loads(read(contents / "Info.plist"))
    expected = {
        "CFBundlePackageType": "APPL",
        "CFBundleIdentifier": "io.github.mucahit-kaya.openfizika",
        "CFBundleDisplayName": "OpenFizika",
        "CFBundleExecutable": "openfizika",
        "CFBundleShortVersionString": version,
        "CFBundleVersion": version,
        "LSMinimumSystemVersion": minimum,
    }
    for key, value in expected.items():
        require(info.get(key) == value, f"Unexpected {key}")
    icon = info.get("CFBundleIconFile", "")
    require(icon == Path(icon).name and icon.endswith(".icns") and
            read(resources / icon).startswith(b"icns"), "Invalid application icon")
    for source in (root / "LICENSE", root / "apps/desktop/dist/THIRD-PARTY-NOTICES.md"):
        require(read(resources / source.name) == read(source), f"Incorrect {source.name}")

    require(os.access(executable, os.X_OK), "Mounted executable cannot be executed")
    require(set(apple("lipo", "-archs", executable).split()) == ARCHES, "Expected arm64 and x86_64")
    require(macho_uuids(executable) == macho_uuids(built_executable),
            "Mounted executable differs from the universal build")
    apple("codesign", "--verify", "--deep", "--strict", "--all-architectures", app)
    for arch in sorted(ARCHES):
        details = apple("codesign", "--display", "--verbose=4", "--arch", arch, app)
        require("Signature=adhoc" in details.splitlines(), f"Expected an ad-hoc signature for {arch}")


def verify(root):
    desktop = root / "apps/desktop"
    tauri = desktop / "src-tauri"
    version = json.loads(read(tauri / "tauri.conf.json"))["version"]
    web = json.loads(read(desktop / "package.json"))["version"]
    rust = tomllib.loads(read(tauri / "Cargo.toml").decode())["package"]["version"]
    require(version == web == rust and re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version),
            "Inconsistent desktop, Tauri and Cargo versions")
    config = json.loads(read(tauri / "tauri.dmg.conf.json"))["bundle"]["macOS"]
    require(config["signingIdentity"] == "-", "Expected the ad-hoc preview configuration")
    bundle = tauri / "target/universal-apple-darwin/release/bundle"
    name = f"OpenFizika_{version}_universal.dmg"
    image = bundle / "dmg" / name
    built_executable = tauri / "target/universal-apple-darwin/release/openfizika"
    require([p.name for p in image.parent.glob("*.dmg")] == [name], f"Expected exactly {name}")
    data = read(image)
    with mounted(image) as volume:
        require([p.name for p in volume.glob("*.app")] == ["OpenFizika.app"], "Unexpected app set")
        require((volume / "Applications").readlink() == Path("/Applications"), "Invalid Applications link")
        inspect_app(volume / "OpenFizika.app", built_executable,
                    root, version, config["minimumSystemVersion"])
        # Signing changes bytes without necessarily changing a slice's Mach-O UUID.
        executable = Path("OpenFizika.app/Contents/MacOS/openfizika")
        require(read(volume / executable) == read(bundle / "macos" / executable),
                "Mounted executable differs from the signed app")

    require(read(image) == data, "DMG changed during verification")
    out = root / "build/macos-artifacts"
    out.mkdir(parents=True, exist_ok=True)
    require(not any(out.iterdir()), f"Use an empty artifact directory: {out}")
    checksum = f"{hashlib.sha256(data).hexdigest()}  {name}"
    (out / name).write_bytes(data)
    (out / (name + ".sha256")).write_bytes((checksum + "\n").encode("ascii"))
    return checksum


if __name__ == "__main__":
    if sys.platform != "darwin":
        sys.exit("Run the DMG verifier on macOS.")
    try:
        result = verify(ROOT)
    except subprocess.CalledProcessError as error:
        sys.exit(f"{error.cmd[0]} failed ({error.returncode}): {error.output[-1200:]}")
    print(result)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print("Universal DMG (arm64 and x86_64). Ad-hoc app signature. No Apple notarization.", file=summary)
            print(f"\n    {result}", file=summary)
