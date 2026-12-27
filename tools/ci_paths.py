"""Select package jobs from the actual PR merge checked out by Actions."""

import subprocess


# Platform-specific files take precedence over shared desktop paths.
SHARED = {
    b"LICENSE",
    b"docs/design/openfizika-tokens.css",
    b".github/workflows/quality.yml",
    b".github/workflows/release.yml",
    b"tools/desktop_release.py",
    b"tools/test_desktop_release.py",
    b"tools/ci_paths.py",
    b"tools/test_ci_paths.py",
}
LINUX = {
    b".github/workflows/linux-packages.yml",
    b"tools/verify_linux_packages.py",
    b"apps/desktop/src-tauri/tauri.packages.conf.json",
    b"apps/desktop/src-tauri/OpenFizika.desktop.hbs",
}
WINDOWS = {
    b".github/workflows/windows-packages.yml",
    b"tools/verify_windows_packages.py",
    b"tools/test_windows_packages.py",
    b"apps/desktop/src-tauri/tauri.nsis.conf.json",
    b"apps/desktop/src-tauri/icons/icon.ico",
    b"apps/desktop/src-tauri/.cargo/config.toml",
}
MACOS = {
    b".github/workflows/macos-packages.yml",
    b"tools/verify_macos_package.py",
    b"tools/test_macos_package.py",
    b"apps/desktop/src-tauri/tauri.dmg.conf.json",
}
PLATFORMS = {"linux": LINUX, "windows": WINDOWS, "macos": MACOS}
SPECIFIC = {path: name for name, paths in PLATFORMS.items() for path in paths}


def package_scope(paths):
    selected = dict.fromkeys(PLATFORMS, False)
    for path in paths:
        if path in SPECIFIC:
            selected[SPECIFIC[path]] = True
        elif path in SHARED or path.startswith((b"apps/desktop/", b"core/")):
            return dict.fromkeys(PLATFORMS, True)
    return selected


def changed_paths(repo="."):
    # Compare against the first parent, not the last push. Include both sides
    # of renames and do not split filenames at whitespace or line breaks.
    data = subprocess.check_output(
        ["git", "diff", "--no-renames", "--name-only", "-z", "HEAD^1", "HEAD", "--"],
        cwd=repo, stderr=subprocess.PIPE,
    )
    return data.split(b"\0")[:-1]


if __name__ == "__main__":
    for job, enabled in package_scope(changed_paths()).items():
        print(f"{job}={str(enabled).lower()}")
