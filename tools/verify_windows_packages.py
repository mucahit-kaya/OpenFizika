"""Inspect a native OpenFizika NSIS build without running it. Python 3.11+ and 7-Zip."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import tomllib

ROOT = Path(__file__).resolve().parents[1]
TARGETS = {
    "x64": ("x86_64-pc-windows-msvc", 0x8664),
    "arm64": ("aarch64-pc-windows-msvc", 0xAA64),
}


def version(desktop):
    tauri = desktop / "src-tauri"
    native = json.loads((tauri / "tauri.conf.json").read_text(encoding="utf-8"))["version"]
    web = json.loads((desktop / "package.json").read_text(encoding="utf-8"))["version"]
    rust = tomllib.loads((tauri / "Cargo.toml").read_text(encoding="utf-8"))["package"]["version"]
    if native != web or web != rust or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", native):
        raise ValueError("Inconsistent desktop, Tauri and Cargo versions")
    return native


def check_application(data, arch):
    # The NSIS stub can be x86 on both platforms. Inspect the installed executable.
    if len(data) < 64 or data[:2] != b"MZ":
        raise ValueError("Missing executable header")
    pe = struct.unpack_from("<I", data, 60)[0]
    if pe < 64 or pe + 24 > len(data) or data[pe:pe + 4] != b"PE\0\0":
        raise ValueError("Invalid PE signature or offset")
    machine = struct.unpack_from("<H", data, pe + 4)[0]
    size = struct.unpack_from("<H", data, pe + 20)[0]
    optional = pe + 24
    if machine != TARGETS[arch][1] or size < 70 or optional + size > len(data):
        raise ValueError(f"Expected a complete {arch} application header")
    magic = struct.unpack_from("<H", data, optional)[0]
    subsystem = struct.unpack_from("<H", data, optional + 68)[0]
    if magic != 0x20B or subsystem != 2:
        raise ValueError("Expected a PE32+ Windows GUI application")


def member(installer, name):
    return subprocess.check_output(
        ["7z.exe", "e", "-tNSIS", "-so", "-r", str(installer), name], timeout=120
    )


def verify(root, arch):
    desktop = root / "apps/desktop"
    release = desktop / "src-tauri/target" / TARGETS[arch][0] / "release"
    bundle = release / "bundle/nsis"
    name = f"OpenFizika_{version(desktop)}_{arch}-setup.exe"
    setup = bundle / name
    if [p.name for p in bundle.glob("*.exe")] != [name] or setup.is_symlink():
        raise ValueError(f"Expected exactly one installer named {name}")
    data = setup.read_bytes()
    if not data.startswith(b"MZ"):
        raise ValueError("Invalid Windows installer")
    for path in (release / "openfizika.exe", root / "LICENSE", desktop / "dist/THIRD-PARTY-NOTICES.md"):
        contents = member(setup, path.name)
        expected = path.read_bytes()
        if path.name == "openfizika.exe":
            check_application(contents, arch)
            # Tauri CLI 2.13.1 patches the first bundle marker, then restores
            # the original on disk (tauri-bundler/src/bundle.rs, patch_binary).
            marker = b"__TAURI_BUNDLE_TYPE_VAR_UNK"
            if marker not in expected:
                raise ValueError("Missing Tauri bundle marker in the build output")
            expected = expected.replace(marker, b"__TAURI_BUNDLE_TYPE_VAR_NSS", 1)
        if not contents or contents != expected:
            raise ValueError(f"Missing or mismatched installer payload: {path.name}")

    out = root / "build/windows-artifacts"
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        raise ValueError(f"Use a clean artifact directory: {out}")
    checksum = f"{hashlib.sha256(data).hexdigest()}  {name}"
    (out / name).write_bytes(data)
    (out / (name + ".sha256")).write_bytes((checksum + "\n").encode("ascii"))
    return checksum


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arch", choices=TARGETS)
    result = verify(ROOT, parser.parse_args().arch)
    print(result)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print(f"Unsigned NSIS candidate (SHA-256)\n\n    {result}", file=summary)
