"""Select package jobs from the actual PR merge checked out by Actions."""

import subprocess


# Common inputs also apply to future desktop package jobs.
SHARED = {
    b"LICENSE",
    b"docs/design/openfizika-tokens.css",
    b".github/workflows/quality.yml",
    b"tools/ci_paths.py",
    b"tools/test_ci_paths.py",
}
LINUX = {
    b".github/workflows/linux-packages.yml",
    b".github/workflows/release.yml",
    b"tools/linux_release.py",
    b"tools/test_linux_release.py",
    b"tools/verify_linux_packages.py",
    b"apps/desktop/src-tauri/tauri.packages.conf.json",
    b"apps/desktop/src-tauri/OpenFizika.desktop.hbs",
}


def package_scope(paths):
    shared = linux = False
    for path in paths:
        if path in LINUX:
            linux = True
        elif path in SHARED or path.startswith((b"apps/desktop/", b"core/")):
            shared = True
    return {"linux": shared or linux}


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
