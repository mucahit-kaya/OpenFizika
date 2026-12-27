"""Offline Windows packaging checks. The Windows jobs additionally inspect real NSIS files."""

import hashlib
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch

from verify_windows_packages import check_application, verify


def application(machine):
    data = bytearray(512)
    data[:2] = b"MZ"
    struct.pack_into("<I", data, 60, 128)
    struct.pack_into("<4sH", data, 128, b"PE\0\0", machine)
    struct.pack_into("<H", data, 148, 240)
    struct.pack_into("<H", data, 152, 0x20B)
    struct.pack_into("<H", data, 220, 2)
    return bytes(data)


class WindowsPackages(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.out = self.root / "build/windows-artifacts"
        self.payload = {"LICENSE": b"license", "THIRD-PARTY-NOTICES.md": b"credits"}
        reader = patch("verify_windows_packages.member", side_effect=lambda _, key: self.payload[key])
        reader.start()
        self.addCleanup(reader.stop)

    def build(self, arch="arm64"):
        desktop = self.root / "apps/desktop"
        tauri = desktop / "src-tauri"
        cpu = "aarch64" if arch == "arm64" else "x86_64"
        release = tauri / f"target/{cpu}-pc-windows-msvc/release"
        setup = release / f"bundle/nsis/OpenFizika_0.1.0_{arch}-setup.exe"
        setup.parent.mkdir(parents=True)
        (desktop / "dist").mkdir()
        for config in (desktop / "package.json", tauri / "tauri.conf.json"):
            config.write_text('{"version":"0.1.0"}')
        (tauri / "Cargo.toml").write_text('[package]\nversion = "0.1.0"\n')
        self.payload["openfizika.exe"] = application(0xAA64 if arch == "arm64" else 0x8664)
        for path in (self.root / "LICENSE", desktop / "dist/THIRD-PARTY-NOTICES.md",
                     release / "openfizika.exe"):
            path.write_bytes(self.payload[path.name])
        setup.write_bytes(application(0x14C))  # x86 stub, independent of the installed app
        return setup

    def test_x64_and_arm64_payloads(self):
        for arch in ("x64", "arm64"):
            with self.subTest(arch=arch), tempfile.TemporaryDirectory() as tmp:
                self.root = Path(tmp)
                setup = self.build(arch)
                verify(self.root, arch)
                folder = self.root / "build/windows-artifacts"
                checksum = f"{hashlib.sha256(setup.read_bytes()).hexdigest()}  {setup.name}\n"
                self.assertEqual((folder / setup.name).read_bytes(), setup.read_bytes())
                self.assertEqual((folder / (setup.name + ".sha256")).read_bytes(), checksum.encode())
                self.assertEqual(len(list(folder.iterdir())), 2)
                with self.assertRaises(ValueError):
                    verify(self.root, arch)

    def test_malformed_wrong_arch_or_console(self):
        valid = application(0xAA64)
        for data in (b"", valid[:120], valid[:223], valid[:128] + b"bad!" + valid[132:],
                     application(0x8664), application(0x14C), valid[:220] + b"\x03" + valid[221:],
                     valid[:152] + b"\x0b\x01" + valid[154:]):
            with self.assertRaises(ValueError):
                check_application(data, "arm64")

    def test_payload_substitution_or_omission(self):
        self.build()
        for key in ("LICENSE", "THIRD-PARTY-NOTICES.md"):
            for replacement in (b"", self.payload[key] + b"changed"):
                with patch.dict(self.payload, {key: replacement}), self.assertRaises(ValueError):
                    verify(self.root, "arm64")
        with patch.dict(self.payload, {"openfizika.exe": b""}), self.assertRaises(ValueError):
            verify(self.root, "arm64")
        self.assertFalse(self.out.exists())

    def test_patched_application_payload_is_validated(self):
        setup = self.build()
        self.payload["openfizika.exe"] += b"bundler metadata"
        verify(self.root, "arm64")
        self.assertTrue((self.out / setup.name).exists())

    def test_extra_or_mislabeled_installer(self):
        setup = self.build()
        other = setup.with_name(setup.name.replace("arm64", "x64"))
        other.write_bytes(setup.read_bytes())
        with self.assertRaises(ValueError):
            verify(self.root, "arm64")
        setup.unlink()
        with self.assertRaises(ValueError):
            verify(self.root, "arm64")

    def test_version_drift(self):
        self.build()
        (self.root / "apps/desktop/package.json").write_text('{"version":"0.2.0"}')
        with self.assertRaises(ValueError):
            verify(self.root, "arm64")
