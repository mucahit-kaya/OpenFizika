"""OpenFizika development checks. Exit 0 passed, 1 failed, 2 incomplete."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


class Incomplete(Exception):
    pass


def require(condition, label):
    if not condition:
        raise ValueError(label)


def guides():
    for path in ["AGENTS.md", "core/AGENTS.md", "validation/AGENTS.md",
                 "apps/desktop/AGENTS.md", "docs/development/quality-gates.md",
                 "docs/decisions/ADR-005-agent-skills.md",
                 "docs/design/OpenFizika-Design-System.md", "docs/design/openfizika-tokens.css"]:
        require((ROOT / path).read_text(encoding="utf-8").strip(), f"Empty file: {path}")
    return "Required guides and support files present"


def run(script, **expected_counts):
    path = ROOT / "tools" / script
    require(path.is_file(), f"Missing check: {script}")
    command = [sys.executable, str(path), "--json"]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=90)
    if result.returncode:
        detail = (result.stdout + result.stderr).strip()[-1200:]
        message = f"{script} exited {result.returncode}\n{detail}".strip()
        if result.returncode == 2:
            raise Incomplete(message)
        raise ValueError(message)
    try:
        report = json.loads(result.stdout)
    except json.JSONDecodeError as exc:
        raise ValueError(f"{script} returned invalid JSON: {exc}") from exc
    require(isinstance(report, dict) and report.get("ok") is True,
            f"{script} did not confirm success")
    for field, expected in expected_counts.items():
        count = report.get(field)
        require(type(count) is int and count == expected,
                f"{script} expected {field}={expected}, got {count!r}")
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Emit JSON to stdout")
    args = parser.parse_args()
    checks = [
        ("guides", guides),
        ("skills", lambda: run("check_skills.py", packages=7, completed=20)),
        ("contracts", lambda: run("check_contracts.py", completed=13)),
    ]
    rows = []
    for name, check in checks:
        try:
            detail = check()
            status = "PASS"
        except (Incomplete, subprocess.TimeoutExpired) as exc:
            status, detail = "UNVERIFIED", str(exc)
        except (OSError, ValueError) as exc:
            status, detail = "FAIL", str(exc)
        rows.append(dict(check=name, status=status, detail=detail))
    states = {row["status"] for row in rows}
    code = 1 if "FAIL" in states else 2 if "UNVERIFIED" in states else 0
    verdict = {0: "PASS", 1: "FAIL", 2: "UNVERIFIED"}[code]
    excluded = ["C++/Tauri", "rendering", "physical touch"]
    if args.json:
        print(json.dumps(dict(scope="portable", status=verdict, checks=rows,
                              outside_scope=excluded), indent=2))
    else:
        for row in rows:
            print(row["check"], row["status"])
            if row["status"] != "PASS":
                print(row["detail"])
        print("OUTSIDE SCOPE:", ", ".join(excluded))
        print("QUALITY_GATE portable", verdict)
    return code


if __name__ == "__main__":
    sys.exit(main())
