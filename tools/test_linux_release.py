"""Offline release tests. No credentials, uploads or GitHub mutations."""

import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import linux_release as release


TIP, MERGE, TESTED = "a" * 40, "b" * 40, "c" * 40
VERSION = json.loads((release.TAURI / "tauri.conf.json").read_text())["version"]


def archive(name, contents=b"sample", extra=None):
    raw = io.BytesIO()
    with zipfile.ZipFile(raw, "w") as z:
        z.writestr(name, contents)
        z.writestr(name + ".sha256", f"{release.digest(b'sample')}  {name}\n")
        if extra:
            z.writestr(extra, "unexpected")
    return raw.getvalue()


class LinuxReleaseTests(unittest.TestCase):
    def setUp(self):
        self.names = release.package_names(VERSION)
        self.run = dict(id=14, event="pull_request", head_sha=TIP, workflow_id=7,
                        repository=dict(full_name=release.REPO), head_repository=dict(full_name=release.REPO),
                        path=".github/workflows/quality.yml", status="completed",
                        conclusion="success", run_attempt=1)
        self.commit = dict(parents=[dict(sha="0" * 40), dict(sha=TIP)], tree=dict(sha="e" * 40))
        self.quality = dict(head_sha=MERGE, path=".github/workflows/quality.yml", conclusion="success")
        self.raw = [archive(n) for n in self.names.values()]
        self.items = [dict(id=i, name=f"OpenFizika-{key}-{TESTED}", expired=False,
                           size_in_bytes=len(self.raw[i]), digest="sha256:" + release.digest(self.raw[i]))
                      for i, key in enumerate(self.names)]
        self.api = {
            "actions/workflows/quality.yml": dict(id=7),
            "actions/workflows/linux-packages.yml": dict(id=8),
            "actions/runs/14": self.run,
            "actions/runs/14/artifacts?per_page=100": dict(total_count=4, artifacts=self.items),
            f"git/commits/{TESTED}": self.commit,
            f"git/commits/{MERGE}": self.commit.copy(),
            "git/ref/heads/main": dict(object=dict(sha=MERGE)),
            "git/matching-refs/tags/v" + VERSION: [],
            "releases?per_page=100&page=1": [],
            **{f"actions/artifacts/{i}/zip": data for i, data in enumerate(self.raw)},
        }
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "assets"
        self.enterContext(patch.object(release, "api", side_effect=self.fetch))
        self.enterContext(patch.object(release, "summary"))
        self.write = self.enterContext(patch.object(release.subprocess, "run"))

    def fetch(self, path, **kwargs):
        if path.startswith("actions/runs?"):
            return dict(workflow_runs=[self.quality])
        return self.api[path]

    def draft(self, hashes):
        release.create_draft("14", MERGE, VERSION, self.names, self.folder, hashes)

    def test_preview_and_draft_preserve_the_same_eight_files(self):
        preview = release.prepare("14", TESTED, self.names)
        hashes = release.prepare("14", MERGE, self.names, self.folder)
        self.assertEqual(preview, hashes)
        self.write.assert_not_called()

        def mock_create(cmd, **kwargs):
            self.assertEqual(cmd[:4], ["gh", "release", "create", "v" + VERSION])
            self.assertIn("--draft", cmd)
            self.assertIn("--generate-notes", cmd)
            self.assertEqual(cmd[cmd.index("--target") + 1], MERGE)
            self.assertEqual({Path(p).name for p in cmd[-8:]}, set(hashes))
            assets = [dict(name=n, digest="sha256:" + d, state="uploaded") for n, d in hashes.items()]
            self.api["releases?per_page=100&page=1"].append(
                dict(tag_name="v" + VERSION, draft=True, target_commitish=MERGE, assets=assets, html_url="mock"))

        self.write.side_effect = mock_create
        self.draft(hashes)
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.draft(hashes)
        self.write.assert_called_once()

    def test_manual_main_requires_exact_commit(self):
        self.run.update(event="workflow_dispatch", head_sha=MERGE, head_branch="main",
                        workflow_id=8, path=".github/workflows/linux-packages.yml")
        release.validate_source(self.run, MERGE, MERGE)
        with self.assertRaises(ValueError):
            release.validate_source(self.run, TESTED, MERGE)

    def test_run_must_match_both_workflow_and_event(self):
        for changes in (dict(path=".github/workflows/linux-packages.yml"),
                        dict(path=".github/workflows/linux-packages.yml", workflow_id=8),
                        dict(event="workflow_dispatch", head_branch="main", head_sha=MERGE)):
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, "Wrong package workflow"):
                release.validate_source({**self.run, **changes}, TESTED, MERGE)

    def test_quality_only_run_has_no_candidate(self):
        self.api["actions/runs/14/artifacts?per_page=100"] = dict(total_count=0, artifacts=[])
        with self.assertRaisesRegex(ValueError, "four distinct artifacts"):
            release.prepare("14", MERGE, self.names, self.folder)
        self.write.assert_not_called()

    def test_unrelated_or_untrusted_run(self):
        for key, bad in dict(workflow_id=8, event="push", conclusion="failure", head_sha=MERGE,
                             head_repository=dict(full_name="another/fork"), run_attempt=2).items():
            with self.subTest(key=key), self.assertRaises(ValueError):
                release.validate_source({**self.run, key: bad}, TESTED, MERGE)
        self.quality["conclusion"] = "failure"
        with self.assertRaises(ValueError):
            release.validate_source(self.run, TESTED, MERGE)

    def test_changed_tree_or_base(self):
        for change in (dict(tree=dict(sha="1" * 40)), dict(parents=[dict(sha="2" * 40), dict(sha=TIP)])):
            self.api[f"git/commits/{MERGE}"] = {**self.commit, **change}
            with self.assertRaises(ValueError):
                release.validate_source(self.run, TESTED, MERGE)

    def test_mixed_missing_and_expired_artifacts(self):
        for change in (dict(name="wrong-" + TIP), dict(expired=True), dict(workflow_run=dict(id=9))):
            with patch.dict(self.items[0], change), self.assertRaises(ValueError):
                release.candidates("14", self.names)
        self.items.pop()
        with self.assertRaises(ValueError):
            release.candidates("14", self.names)

    def test_concurrent_windows_uploads_never_enter_linux_draft(self):
        listing = self.api["actions/runs/14/artifacts?per_page=100"]
        expected = release.prepare("14", TESTED, self.names)
        for i, arch in enumerate(("arm64", "x64"), 4):
            self.items.insert(0, dict(id=i, name=f"OpenFizika-windows-{arch}-{TESTED}"))
            listing["total_count"] = len(self.items)
            self.assertEqual(release.prepare("14", TESTED, self.names), expected)
        self.assertEqual(release.prepare("14", MERGE, self.names, self.folder), expected)
        self.assertEqual(len(list(self.folder.iterdir())), 8)

    def test_windows_cannot_mask_bad_or_missing_linux_artifacts(self):
        listing = self.api["actions/runs/14/artifacts?per_page=100"]
        for name in (f"OpenFizika-windows-arm64-{TIP}", f"unknown-{TESTED}", self.items[0]["name"]):
            extra = dict(id=9, name=name)
            with self.subTest(name=name), patch.dict(listing, total_count=5, artifacts=self.items + [extra]):
                with self.assertRaises(ValueError):
                    release.candidates("14", self.names)
        self.items[0]["name"] = f"OpenFizika-windows-x64-{TESTED}"
        with self.assertRaises(ValueError):
            release.candidates("14", self.names)

    def test_macos_is_optional_and_never_promoted_by_linux(self):
        listing = self.api["actions/runs/14/artifacts?per_page=100"]
        expected = release.prepare("14", TESTED, self.names)
        for i, kind in enumerate(("macos-universal", "windows-x64", "windows-arm64"), 4):
            self.items.insert(0, dict(id=i, name=f"OpenFizika-{kind}-{TESTED}"))
            listing["total_count"] = len(self.items)
            self.assertEqual(release.prepare("14", TESTED, self.names), expected)
        self.assertEqual(release.prepare("14", MERGE, self.names, self.folder), expected)
        self.assertEqual(len(list(self.folder.iterdir())), 8)
        for bad in (f"macos-universal-{TIP}", f"macos-arm64-{TESTED}", f"windows-x64-{TESTED}"):
            with patch.dict(self.items[2], name="OpenFizika-" + bad), self.assertRaises(ValueError):
                release.candidates("14", self.names)
        self.items.pop()
        listing["total_count"] -= 1
        with self.assertRaises(ValueError):
            release.candidates("14", self.names)

    def test_modified_bytes_and_unexpected_member(self):
        name = next(iter(self.names.values()))
        with self.assertRaisesRegex(ValueError, "Archive digest"):
            release.read_pair({**self.items[0], "digest": "bad"}, name)
        for data in (archive(name, b"tampered"), archive(name, extra="../bad")):
            self.api["actions/artifacts/0/zip"] = data
            with self.assertRaises(ValueError):
                release.read_pair(dict(id=0, size_in_bytes=len(data), digest="sha256:" + release.digest(data)), name)

    def test_no_write_on_drift_or_existing_tag(self):
        hashes = release.prepare("14", MERGE, self.names, self.folder)
        with patch.dict(self.api, {"git/matching-refs/tags/v" + VERSION: [dict(ref="refs/tags/v" + VERSION)]}):
            with self.assertRaisesRegex(ValueError, "Tag already"):
                self.draft(hashes)
        with patch.dict(self.api, {"git/ref/heads/main": dict(object=dict(sha=TIP))}):
            with self.assertRaisesRegex(ValueError, "advanced"):
                self.draft(hashes)
        (self.folder / next(iter(hashes))).write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "Staging mismatch"):
            self.draft(hashes)
        self.write.assert_not_called()

    def test_reject_other_version(self):
        with self.assertRaises(ValueError):
            release.package_names(VERSION + "-other")
