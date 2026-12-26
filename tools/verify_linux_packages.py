"""Inspect this checkout's native Tauri bundles before staging CI artifacts."""

import argparse
import configparser
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import tempfile

DESKTOP = Path(__file__).resolve().parents[1] / "apps/desktop"
TAURI = DESKTOP / "src-tauri"
VERSION = json.loads((TAURI / "tauri.conf.json").read_text())["version"]
ARCHES = {
    "x86_64": ("amd64", "x86_64", "Advanced Micro Devices X86-64"),
    "aarch64": ("arm64", "aarch64", "AArch64"),
}
PROGRAM = "usr/bin/openfizika"
PLUGIN = "usr/lib/OpenFizika/gstreamer-1.0/libgsttauriasset.so"
LAUNCHER = "usr/share/applications/OpenFizika.desktop"
COPIES = {
    "usr/share/icons/hicolor/128x128/apps/openfizika.png": TAURI / "icons/icon.png",
    "usr/share/doc/openfizika/LICENSE": DESKTOP.parents[1] / "LICENSE",
    "usr/share/doc/openfizika/THIRD-PARTY-NOTICES.md": DESKTOP / "dist/THIRD-PARTY-NOTICES.md",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def output(*args):
    return subprocess.check_output(args, text=True).strip()


def unpack_deb(package, root, arch):
    def field(name):
        return output("dpkg-deb", "-f", package, name)

    identity = field("Package"), field("Version"), field("Architecture")
    require(identity == ("open-fizika", VERSION, arch), f"Unexpected DEB: {identity}")
    dependencies = field("Depends")
    require("libwebkit2gtk-4.1-0" in dependencies and "libgtk-3-0" in dependencies,
            f"Missing GTK dependencies: {dependencies}")
    print(package.name, dependencies)
    control = root.parent / "control"
    subprocess.run(["dpkg-deb", "-e", package, control], check=True)
    require(all(p.name in {"control", "md5sums"} for p in control.iterdir()), "Extra DEB control files")
    subprocess.run(["dpkg-deb", "-x", package, root], check=True)


def unpack_rpm(package, root, arch):
    # Keep even package queries independent of the host's RPM database.
    database = root.parent / "rpmdb"
    database.mkdir()
    query = ["rpm", "--dbpath", database, "-qp"]
    identity = output(*query, "--qf", "%{NAME} %{VERSION} %{RELEASE} %{ARCH} %{LICENSE}", package)
    require(identity == f"open-fizika {VERSION} 1 {arch} MIT", f"Unexpected RPM: {identity}")
    dependencies = output(*query, "--requires", package).splitlines()
    required = {"gtk3", "webkit2gtk4.1", "glib2", "libsoup3", "gstreamer1", "dbus-libs", "libstdc++"}
    missing = required.difference(dependencies)
    require(not missing, f"Missing RPM dependencies: {missing}")
    print(package.name, ", ".join(dependencies))
    for option in ("--scripts", "--triggers"):
        require(not output(*query, option, package), f"Unexpected RPM {option}")
    require(shutil.which("bsdtar"), "RPM extraction requires bsdtar (libarchive-tools on Ubuntu)")
    subprocess.run(["rpm", "--dbpath", database, "-K", package], check=True)
    subprocess.run(["bsdtar", "--no-same-owner", "--no-same-permissions",
                    "-xf", package.resolve(), "-C", root], check=True)


def check_launcher(path):
    subprocess.run(["desktop-file-validate", path], check=True)
    data = configparser.ConfigParser(interpolation=None)
    data.optionxform = str
    data.read(path, encoding="utf-8")
    main = data["Desktop Entry"]
    expected = {"Name": "OpenFizika", "Exec": "openfizika", "Icon": "openfizika",
                "StartupWMClass": "openfizika", "Categories": "Education;", "Actions": "Compatibility;"}
    require(expected.items() <= main.items(), "Unexpected main desktop entry")
    action = data["Desktop Action Compatibility"]
    require(all(action.get(key) for key in ("Name", "Name[tr]", "Name[de]")), "Missing action translation")
    require(action["Exec"] == "openfizika --compatibility",
            "Incorrect compatibility launch")


def check_elf(path, machine):
    info = output("readelf", "-hW", "-lW", "-dW", path)
    header = re.search(r"Machine:\s+(.+)", info)
    require(header and header[1] == machine and re.search(r"Class:\s+ELF64\b", info),
            f"Wrong ELF architecture: {path.name}")
    needed = re.findall(r"\(NEEDED\).*?\[(.*?)\]", info)
    expected = ({"libwebkit2gtk-4.1.so.0", "libgtk-3.so.0"} if path.name == "openfizika"
                else {"libgstreamer-1.0.so.0"})
    require(expected.issubset(needed), f"Missing library references: {path.name}")
    loads = [line.split() for line in info.splitlines() if line.strip().startswith("LOAD ")]
    require(loads, f"No PT_LOAD in {path.name}")
    print(path.name, machine, "PT_LOAD alignment", [row[-1] for row in loads], "NEEDED", ", ".join(needed))
    compatible = True
    for row in loads:
        offset, address, alignment = (int(row[i], 16) for i in (1, 2, -1))
        require(alignment > 0 and not alignment & (alignment - 1) and (address - offset) % alignment == 0,
                f"Invalid PT_LOAD in {path.name}: {row}")
        if machine == "AArch64" and (alignment < 16384 or (address - offset) % 16384):
            compatible = False
            print(f"::warning::{path.name} failed the 16 KiB alignment or congruence check: {row}")
    if machine == "AArch64" and compatible:
        print(path.name, "all PT_LOAD segments aligned and congruent for 16 KiB pages")


def inspect(package, unpack, arch, machine):
    with tempfile.TemporaryDirectory() as work:
        root = Path(work) / "payload"
        root.mkdir()
        unpack(package, root, arch)
        files = set()
        for item in root.rglob("*"):
            require(not item.is_symlink(), f"Unexpected link: {item}")
            if not item.is_dir():
                require(item.is_file(), f"Unexpected special file: {item}")
                files.add(str(item.relative_to(root)))
        expected = {PROGRAM, PLUGIN, LAUNCHER, *COPIES}
        require(files == expected, f"Payload differences: {files ^ expected}")
        for name, source in COPIES.items():
            require(source.stat().st_size and source.read_bytes() == (root / name).read_bytes(),
                    f"Missing or changed {name}")
        require((root / PROGRAM).stat().st_mode & 0o111 == 0o111, "Executable permissions missing")
        check_launcher(root / LAUNCHER)
        for name in (PROGRAM, PLUGIN):
            check_elf(root / name, machine)


def manifest(package):
    digest = hashlib.sha256(package.read_bytes()).hexdigest()
    return f"{digest}  {package.name}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--stage", type=Path, help="inspect and copy to a new directory with checksums")
    mode.add_argument("--check", action="store_true", help="verify existing staged checksums")
    args = parser.parse_args()
    os.environ["LC_ALL"] = "C"
    host = platform.machine()
    require(host in ARCHES, f"Unsupported native host: {host}")
    deb, rpm, machine = ARCHES[host]
    packages = {}
    for fmt in ("deb", "rpm"):
        matches = list((args.directory / fmt).glob(f"*.{fmt}"))
        require(len(matches) == 1, f"Expected exactly one {fmt}, found {len(matches)}")
        package = matches[0]
        require(package.is_file() and not package.is_symlink(), f"Invalid package: {package}")
        packages[fmt] = package
    if args.check:
        for package in packages.values():
            checksum = package.with_name(package.name + ".sha256")
            require(not checksum.is_symlink() and checksum.read_text() == manifest(package),
                    f"Invalid checksum: {package}")
    inspect(packages["deb"], unpack_deb, deb, machine)
    inspect(packages["rpm"], unpack_rpm, rpm, machine)
    if args.stage:
        args.stage.mkdir(parents=True, exist_ok=False)
        for fmt, package in packages.items():
            destination = args.stage / fmt
            destination.mkdir()
            checksum = package.name + ".sha256"
            shutil.copyfile(package, destination / package.name)
            (destination / checksum).write_text(manifest(package))
            subprocess.run(["sha256sum", "--check", checksum], cwd=destination, check=True)
    print(f"Verified DEB and RPM for {host}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, KeyError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"Package verification failed: {error}") from error
