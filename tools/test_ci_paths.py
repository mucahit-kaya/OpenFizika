"""Offline checks for package selection on PR merges."""

from pathlib import Path
import subprocess
import tempfile
import unittest

from ci_paths import changed_paths, package_scope


class PackageScopeTests(unittest.TestCase):
    def test_quality_only(self):
        for path in (b"README.md", b"website/docs/tr/linux.md", b"validation/test.py",
                     b".github/workflows/docs.yml", b"docs/development/quality-gates.md",
                     b"core-old/demo", b"apps/desktop-old/app", b"notes\ncore/file"):
            with self.subTest(path=path):
                self.assertEqual(package_scope([path]), {"linux": False, "windows": False, "macos": False})
        self.assertEqual(package_scope([]), {"linux": False, "windows": False, "macos": False})

    def test_shared_and_linux_inputs(self):
        for path in (b"apps/desktop/src/App.svelte", b"apps/desktop/src-tauri/Cargo.lock",
                     b"core/src/simple_pendulum.cpp", b"docs/design/openfizika-tokens.css",
                     b"LICENSE", b".github/workflows/quality.yml", b"tools/ci_paths.py",
                     b".github/workflows/linux-packages.yml",
                     b"tools/verify_linux_packages.py"):
            with self.subTest(path=path):
                self.assertTrue(package_scope([b"README.md"] * 350 + [path])["linux"])

    def test_shared_and_platform_specific_packages(self):
        for path in (b"core/src/free_fall.cpp", b"apps/desktop/src-tauri/build.rs",
                     b"apps/desktop/package.json", b"LICENSE", b".github/workflows/quality.yml",
                     b".github/workflows/release.yml", b"tools/desktop_release.py",
                     b"tools/test_desktop_release.py"):
            self.assertEqual(package_scope([path]), {"linux": True, "windows": True, "macos": True})
        linux = b".github/workflows/linux-packages.yml"
        self.assertEqual(package_scope([linux]), {"linux": True, "windows": False, "macos": False})
        for path in (b".github/workflows/windows-packages.yml", b"tools/verify_windows_packages.py",
                     b"tools/test_windows_packages.py", b"apps/desktop/src-tauri/icons/icon.ico",
                     b"apps/desktop/src-tauri/tauri.nsis.conf.json",
                     b"apps/desktop/src-tauri/.cargo/config.toml"):
            with self.subTest(path=path):
                self.assertEqual(package_scope([path]), {"linux": False, "windows": True, "macos": False})
                self.assertEqual(package_scope([path, linux]), {"linux": True, "windows": True, "macos": False})

    def test_macos_inputs_and_mixed_changes(self):
        for path in (b".github/workflows/macos-packages.yml", b"tools/verify_macos_package.py",
                     b"tools/test_macos_package.py", b"apps/desktop/src-tauri/tauri.dmg.conf.json"):
            with self.subTest(path=path):
                self.assertEqual(package_scope([path]), {"linux": False, "windows": False, "macos": True})
                self.assertEqual(package_scope([path, b"tools/test_windows_packages.py"]),
                                 {"linux": False, "windows": True, "macos": True})
                self.assertTrue(all(package_scope([path, b"apps/desktop/src-tauri/icons/icon.png"]).values()))

    def test_rename_out_of_core_on_earlier_commit(self):
        with tempfile.TemporaryDirectory() as folder:
            def git(*args):
                subprocess.run(["git", "-c", "user.name=CI", "-c", "user.email=ci@example.invalid",
                                "-c", "commit.gpgsign=false", *args], cwd=folder,
                               check=True, capture_output=True)

            root = Path(folder)
            git("init", "-b", "base")
            (root / "core").mkdir()
            (root / "core/model").write_text("model")
            git("add", "core/model")
            git("commit", "-m", "base")
            # An incomplete checkout must fail rather than silently skip packages.
            with self.assertRaises(subprocess.CalledProcessError):
                changed_paths(folder)
            git("switch", "-c", "topic")
            git("mv", "core/model", "note with spaces")
            git("commit", "-m", "move")
            (root / "README.md").write_text("docs")
            git("add", "README.md")
            git("commit", "-m", "docs")
            git("switch", "base")
            git("merge", "--no-ff", "-m", "merge", "topic")
            paths = changed_paths(folder)
            self.assertIn(b"core/model", paths)
            self.assertIn(b"note with spaces", paths)
            self.assertTrue(package_scope(paths)["linux"])
