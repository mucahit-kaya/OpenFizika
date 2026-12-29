"""Offline release tests. No credentials, uploads or GitHub mutations."""

import io
import json
from pathlib import Path
import tempfile
import tomllib
import unittest
from unittest.mock import patch
import zipfile

import desktop_release as release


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


class DesktopReleaseTests(unittest.TestCase):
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
                           workflow_run=dict(id=14), size_in_bytes=len(self.raw[i]), digest="sha256:" + release.digest(self.raw[i]))
                      for i, key in enumerate(self.names)]
        self.api = {
            "actions/workflows/quality.yml": dict(id=7),
            "actions/runs/14/jobs?per_page=100": dict(jobs=[
                dict(name=n, conclusion="success") for n in ("quality", "physics", "frontend", "release-preview")]),
            "actions/runs/14": self.run,
            "actions/runs/14/artifacts?per_page=100": dict(total_count=7, artifacts=self.items),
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

    def test_preview_and_draft_preserve_the_same_fourteen_files(self):
        preview = release.prepare("14", TESTED, self.names)
        hashes = release.prepare("14", MERGE, self.names, self.folder)
        self.assertEqual(preview, hashes)
        self.assertEqual(len(hashes), 14)
        rpm = json.loads((release.TAURI / "tauri.packages.conf.json").read_text())["bundle"]["linux"]["rpm"]
        rev = rpm["release"]
        self.assertEqual(set(self.names.values()), {
            f"OpenFizika_{VERSION}_amd64.deb", f"OpenFizika_{VERSION}_arm64.deb",
            f"OpenFizika-{VERSION}-{rev}.x86_64.rpm", f"OpenFizika-{VERSION}-{rev}.aarch64.rpm",
            f"OpenFizika_{VERSION}_x64-setup.exe", f"OpenFizika_{VERSION}_arm64-setup.exe",
            f"OpenFizika_{VERSION}_universal.dmg",
        })
        self.write.assert_not_called()

        def mock_create(cmd, **kwargs):
            self.assertEqual(cmd[:4], ["gh", "release", "create", "v" + VERSION])
            self.assertIn("--draft", cmd)
            self.assertIn("--generate-notes", cmd)
            self.assertEqual(cmd[cmd.index("--notes") + 1], release.release_notes(VERSION, "14"))
            self.assertEqual(cmd[cmd.index("--target") + 1], MERGE)
            self.assertEqual({Path(p).name for p in cmd[-14:]}, set(hashes))
            assets = [dict(name=n, digest="sha256:" + d, state="uploaded") for n, d in hashes.items()]
            self.api["releases?per_page=100&page=1"].append(
                dict(tag_name="v" + VERSION, draft=True, target_commitish=MERGE, assets=assets, html_url="mock"))

        self.write.side_effect = mock_create
        self.draft(hashes)
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.draft(hashes)
        self.write.assert_called_once()

    def test_manual_main_requires_exact_commit(self):
        self.run.update(event="workflow_dispatch", head_sha=MERGE, head_branch="main")
        release.validate_source(self.run, MERGE, MERGE)
        with self.assertRaises(ValueError):
            release.validate_source(self.run, TESTED, MERGE)

    def test_manual_main_handoff_through_job_outputs(self):
        self.run.update(event="workflow_dispatch", head_sha=MERGE, head_branch="main")
        for item in self.items:
            item["name"] = item["name"].replace(TESTED, MERGE)
        temp = self.folder.parent
        output = temp / "outputs"
        env = dict(GITHUB_REF="refs/heads/main", GITHUB_EVENT_NAME="workflow_dispatch",
                   GITHUB_SHA=MERGE, GITHUB_RUN_ID="14", GITHUB_RUN_ATTEMPT="1",
                   GITHUB_OUTPUT=str(output), RUNNER_TEMP=str(temp))
        with patch.dict(release.os.environ, env), patch.object(release.sys, "argv", ["", "preview"]):
            release.main()
            self.assertFalse(output.exists())
            release.os.environ.update(RUN_ID="14", VERSION="v" + VERSION, GITHUB_RUN_ID="15")
            release.sys.argv[1] = "prepare"
            release.main()
            key, _, encoded = output.read_text().strip().partition("=")
            self.assertEqual(key, "hashes")
            self.assertEqual(len(json.loads(encoded)), 14)
            release.os.environ["EXPECTED_HASHES"] = encoded
            release.sys.argv[1] = "draft"
            with patch.object(release, "create_draft") as draft:
                release.main()
                draft.assert_called_once_with("14", MERGE, VERSION, self.names,
                                              temp / "release-assets", json.loads(encoded))
            self.write.assert_not_called()

    def test_retried_source_during_download_is_rejected(self):
        original = release.api.side_effect

        def fetch(path, **kwargs):
            if path == "actions/artifacts/6/zip":
                self.run["run_attempt"] = 2
            return original(path, **kwargs)

        release.api.side_effect = fetch
        with self.assertRaisesRegex(ValueError, "changed during verification"):
            release.prepare("14", MERGE, self.names, self.folder)
        self.write.assert_not_called()

    def test_run_must_match_both_workflow_and_event(self):
        for changes in (dict(path=".github/workflows/linux-packages.yml"),
                        dict(path=".github/workflows/linux-packages.yml", workflow_id=8),
                        dict(event="workflow_dispatch", head_branch="main", head_sha=MERGE,
                             workflow_id=8, path=".github/workflows/linux-packages.yml")):
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, "Wrong package workflow"):
                release.validate_source({**self.run, **changes}, TESTED, MERGE)

    def test_quality_only_run_has_no_candidate(self):
        self.api["actions/runs/14/artifacts?per_page=100"] = dict(total_count=0, artifacts=[])
        with self.assertRaisesRegex(ValueError, "distinct artifacts"):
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

    def test_linux_preview_only_cannot_stage_a_release(self):
        listing = self.api["actions/runs/14/artifacts?per_page=100"]
        for count in range(4, 7):
            with patch.dict(listing, total_count=count, artifacts=self.items[:count]):
                hashes = release.prepare("14", TESTED, self.names, linux_only=True)
                self.assertEqual(len(hashes), 8)
                with self.assertRaises(ValueError):
                    release.prepare("14", MERGE, self.names, self.folder)
                with self.assertRaises(ValueError):
                    release.prepare("14", MERGE, self.names, self.folder, linux_only=True)
        self.assertFalse(self.folder.exists())
        self.write.assert_not_called()

    def test_each_of_the_seven_artifacts_is_required(self):
        listing = self.api["actions/runs/14/artifacts?per_page=100"]
        for i in range(len(self.items)):
            subset = self.items[:i] + self.items[i+1:]
            with patch.dict(listing, total_count=6, artifacts=subset), self.assertRaises(ValueError):
                release.candidates("14", self.names)
        for change in (dict(id=self.items[0]["id"]), dict(name=self.items[1]["name"]),
                       dict(name="OpenFizika-macos-universal-" + TIP), dict(size_in_bytes=release.LIMIT + 1)):
            with patch.dict(self.items[-1], change), self.assertRaises(ValueError):
                release.candidates("14", self.names)
        self.items.append(dict(id=9, name="unknown-" + TESTED, workflow_run=dict(id=14)))
        with patch.dict(listing, total_count=8), self.assertRaises(ValueError):
            release.candidates("14", self.names)

    def test_skipped_preview_blocks_promotion(self):
        self.api["actions/runs/14/jobs?per_page=100"]["jobs"][-1]["conclusion"] = "skipped"
        with self.assertRaisesRegex(ValueError, "complete release preview"):
            release.prepare("14", MERGE, self.names, self.folder)
        self.write.assert_not_called()

    def test_previous_hardware_reports_are_version_specific(self):
        notes = release.release_notes("0.1.0", "14")
        for text in ("earlier v0.1.0 previews", "Ubuntu", "compatibility mode", "Fedora Asahi Remix",
                     "RPM aarch64", "Apple Silicon M2", "Privacy & Security"):
            self.assertIn(text, notes)
            self.assertNotIn(text, release.release_notes("0.2.0", "14"))
        for text in ("actions/runs/14", "unsigned NSIS", "ad-hoc signed", "SHA-256"):
            self.assertIn(text, notes)

    def test_verification_steps_in_current_and_future_release_notes(self):
        for version in ("0.1.0", "0.2.0"):
            notes = release.release_notes(version, "87")
            self.assertIn("actions/runs/87)", notes)
            self.assertEqual(notes.count("## Verify your download"), 1)
            for check in ("sha256sum --check OpenFizika*.sha256", "shasum -a 256 -c OpenFizika*.dmg.sha256",
                          "Get-FileHash -LiteralPath $file -Algorithm SHA256", "SHA-256 mismatch"):
                self.assertIn(check, notes)
            self.assertNotIn("OpenFizika_0.1.0", notes)
            self.assertIn("only if you see `OK`", notes)

    def test_draft_rejects_missing_or_extra_files_before_writing(self):
        hashes = release.prepare("14", MERGE, self.names, self.folder)
        extra = self.folder / "extra"
        extra.touch()
        with self.assertRaisesRegex(ValueError, "seven packages"):
            self.draft(hashes)
        extra.unlink()
        (self.folder / self.names["macos-universal"]).unlink()
        with self.assertRaisesRegex(ValueError, "seven packages"):
            self.draft(hashes)
        self.write.assert_not_called()

    def test_wrong_remote_digest_stops_at_draft(self):
        hashes = release.prepare("14", MERGE, self.names, self.folder)

        def create(cmd, **kwargs):
            self.assertIn("--draft", cmd)
            assets = [dict(name=n, digest="sha256:" + d, state="uploaded") for n, d in hashes.items()]
            assets[-1]["digest"] = "sha256:" + "0" * 64
            self.api["releases?per_page=100&page=1"].append(
                dict(tag_name="v" + VERSION, draft=True, target_commitish=MERGE, assets=assets))

        self.write.side_effect = create
        with self.assertRaisesRegex(ValueError, "Draft incomplete"):
            self.draft(hashes)
        self.write.assert_called_once()

    def test_entry_points_reject_wrong_ref_trigger_version_and_run_id(self):
        env = dict(GITHUB_REF="refs/heads/main", GITHUB_EVENT_NAME="workflow_dispatch",
                   GITHUB_SHA=MERGE, RUN_ID="14", VERSION="v" + VERSION, RUNNER_TEMP=str(self.folder.parent))
        for change in (dict(GITHUB_REF="refs/heads/test"), dict(GITHUB_EVENT_NAME="pull_request"),
                       dict(RUN_ID="../14"), dict(VERSION="v" + VERSION + "-beta")):
            with patch.dict(release.os.environ, {**env, **change}), patch.object(release.sys, "argv", ["", "prepare"]):
                with self.assertRaises(ValueError):
                    release.main()
        self.write.assert_not_called()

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

    def test_lockfiles_match_the_desktop_version(self):
        # setUp already checks the three manifests through package_names().
        npm = json.loads((release.DESKTOP / "package-lock.json").read_text(encoding="utf-8"))
        self.assertEqual(npm["version"], VERSION)
        self.assertEqual(npm["packages"][""]["version"], VERSION)
        cargo = tomllib.loads((release.TAURI / "Cargo.lock").read_text(encoding="utf-8"))
        self.assertEqual([p["version"] for p in cargo["package"]
                          if p["name"] == "openfizika" and "source" not in p], [VERSION])

    def test_reject_other_version(self):
        with self.assertRaises(ValueError):
            release.package_names(VERSION + "-other")
