"""Portable fixtures for the macOS verifier. Only macOS CI mounts a real DMG."""

import hashlib
from pathlib import Path
import plistlib
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import verify_macos_package as package


class MacPackageTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        desktop = self.root / "apps/desktop"
        tauri = desktop / "src-tauri"
        bundle = tauri / "target/universal-apple-darwin/release/bundle"
        self.image = bundle / "dmg/OpenFizika_0.1.0_universal.dmg"
        self.image.parent.mkdir(parents=True)
        self.image.write_bytes(b"sample disk image")
        self.output = self.root / "build/macos-artifacts"
        for path in (tauri / "tauri.conf.json", desktop / "package.json"):
            path.write_text('{"version":"0.1.0"}')
        (tauri / "Cargo.toml").write_text('[package]\nversion = "0.1.0"\n')
        (tauri / "tauri.dmg.conf.json").write_text(
            '{"bundle":{"macOS":{"minimumSystemVersion":"11.0","signingIdentity":"-"}}}')
        self.volume = self.root / "mounted"
        self.contents = self.volume / "OpenFizika.app/Contents"
        (self.contents / "MacOS").mkdir(parents=True)
        (self.volume / "Applications").symlink_to("/Applications")
        (self.contents / "MacOS/openfizika").write_bytes(b"example executable")
        (self.contents / "MacOS/openfizika").chmod(0o755)
        self.built_executable = tauri / "target/universal-apple-darwin/release/openfizika"
        self.built_executable.parent.mkdir(parents=True, exist_ok=True)
        self.built_executable.write_bytes(b"example executable")
        self.built_executable.chmod(0o755)
        resources = self.contents / "Resources"
        resources.mkdir()
        (resources / "OpenFizika.icns").write_bytes(b"icns icon")
        (desktop / "dist").mkdir()
        for path in (self.root / "LICENSE", desktop / "dist/THIRD-PARTY-NOTICES.md"):
            path.write_bytes(path.name.encode())
            shutil.copyfile(path, resources / path.name)
        self.plist = self.contents / "Info.plist"
        self.plist.write_bytes(plistlib.dumps(dict(
            CFBundleIdentifier="io.github.mucahit-kaya.openfizika", CFBundleDisplayName="OpenFizika",
            CFBundleExecutable="openfizika", CFBundlePackageType="APPL", CFBundleVersion="0.1.0",
            CFBundleShortVersionString="0.1.0", LSMinimumSystemVersion="11.0", CFBundleIconFile="OpenFizika.icns")))
        self.signed = bundle / "macos/OpenFizika.app/Contents/MacOS/openfizika"
        self.signed.parent.mkdir(parents=True)
        shutil.copyfile(self.contents / "MacOS/openfizika", self.signed)
        self.arches = "x86_64 arm64"
        self.signatures = {"arm64": "Signature=adhoc", "x86_64": "Signature=adhoc"}
        self.commands = self.enterContext(patch.object(package, "apple", side_effect=self.apple))
        self.mount = self.enterContext(patch.object(package, "mounted"))
        self.mount.return_value.__enter__.return_value = self.volume

    def apple(self, tool, *args):
        if tool == "lipo" and args[0] == "-archs":
            return self.arches
        if tool == "dwarfdump" and args[0] == "--uuid":
            path = Path(args[1])
            data = path.read_bytes()
            return "\n".join(
                f"UUID: {hashlib.sha256(data + arch.encode()).hexdigest()} ({arch}) {path}"
                for arch in ("arm64", "x86_64")
            )
        if tool == "codesign" and args[0] == "--display":
            return self.signatures[args[args.index("--arch") + 1]]
        if tool == "codesign" and args[0] == "--verify":
            self.assertIn("--all-architectures", args)
            self.assertIn("--strict", args)
            return ""
        self.fail(f"Unexpected command {tool} {args}")

    def test_exact_image_and_sidecar(self):
        package.verify(self.root)
        digest = hashlib.sha256(self.image.read_bytes()).hexdigest()
        self.assertEqual(len(list(self.output.iterdir())), 2)
        self.assertEqual((self.output / self.image.name).read_bytes(), self.image.read_bytes())
        self.assertEqual((self.output / (self.image.name + ".sha256")).read_bytes(),
                         f"{digest}  {self.image.name}\n".encode())
        self.assertEqual(self.commands.call_count, 6)
        with self.assertRaisesRegex(ValueError, "empty artifact"):
            package.verify(self.root)

    def test_missing_or_unexpected_architecture(self):
        for self.arches in ("x86_64", "arm64", "arm64 x86_64 i386"):
            with self.assertRaisesRegex(ValueError, "arm64 and x86_64"):
                package.verify(self.root)
        self.assertFalse(self.output.exists())

    def test_signatures_and_tool_errors(self):
        for arch in self.signatures:
            with patch.dict(self.signatures, {arch: "unsigned"}), self.assertRaisesRegex(ValueError, arch):
                package.verify(self.root)
        self.commands.side_effect = ["arm64 x86_64", subprocess.CalledProcessError(1, "codesign")]
        with self.assertRaises(subprocess.CalledProcessError):
            package.verify(self.root)
        self.assertFalse(self.output.exists())

    def test_stale_app_and_resources(self):
        for rel in ("Resources/LICENSE", "Resources/THIRD-PARTY-NOTICES.md"):
            path = self.contents / rel
            data = path.read_bytes()
            path.write_bytes(data + b"changed")
            with self.assertRaises(ValueError):
                package.verify(self.root)
            path.write_bytes(data)
        executable = self.contents / "MacOS/openfizika"
        data = executable.read_bytes()
        executable.write_bytes(data + b"changed")
        with self.assertRaisesRegex(ValueError, "differs from the universal build"):
            package.verify(self.root)
        executable.write_bytes(data)
        info = plistlib.loads(self.plist.read_bytes())
        self.plist.write_bytes(plistlib.dumps({**info, "CFBundleIdentifier": "wrong.app"}))
        with self.assertRaisesRegex(ValueError, "CFBundleIdentifier"):
            package.verify(self.root)
        self.assertFalse(self.output.exists())

    def test_signed_bytes_must_match_even_with_matching_uuids(self):
        self.signed.write_bytes(b"other signed executable")
        with self.assertRaisesRegex(ValueError, "differs from the signed app"):
            package.verify(self.root)
        self.assertFalse(self.output.exists())

    def test_ambiguous_image(self):
        self.image.with_name("old.dmg").touch()
        with self.assertRaisesRegex(ValueError, "exactly"):
            package.verify(self.root)
        self.mount.assert_not_called()


class DiskTests(unittest.TestCase):
    def test_read_only_and_detach_on_inspection_error(self):
        with patch.object(package, "apple") as command:
            with self.assertRaisesRegex(ValueError, "sample"):
                with package.mounted(Path("sample.dmg")) as mount:
                    raise ValueError("sample")
            verify, attach, detach = command.call_args_list
            self.assertEqual(verify.args[:2], ("hdiutil", "verify"))
            self.assertIn("-readonly", attach.args)
            self.assertIn("-nobrowse", attach.args)
            self.assertEqual(detach.args, ("hdiutil", "detach", mount))
            self.assertFalse(mount.exists())
