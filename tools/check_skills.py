"""Run offline package checks. No external dependencies."""
from pathlib import Path
import math
import json
import re
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
skills = root / ".agents/skills"
names = "physics-validation numerical-methods ui-system scientific-visualization tauri-integration code-review education".split()
def check(condition, message):
    if not condition:
        raise SystemExit(message)

packages = 0
completed = 0
for key in names:
    name = "openfizika-" + key
    folder = skills / name
    for path in ["SKILL.md", "examples/scenario.md", "agents/openai.yaml", "references/checks.md"]:
        text = (folder/path).read_text(encoding="utf-8")
        check(text.strip(), path)
        if path == "SKILL.md":
            check(text.startswith("---\nname: " + name + "\ndescription: "), name)
        if path.startswith(("examples", "agents")):
            check("$"+name+" " in text, path)
        for link in re.findall(r'\]\(([^)]+)\)', text):
            check((folder/link).is_file(), link)
    packages += 1
    if "--json" not in sys.argv:
        print("OK", name)

def run(index, script, args, expected):
    global completed
    path = skills / ("openfizika-" + names[index]) / "scripts" / script
    proc = subprocess.run([sys.executable, str(path), *args], capture_output=True, text=True)
    check(proc.returncode == expected and "Traceback" not in proc.stderr, str(proc))
    completed += 1

with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp)/"drop.csv"
    for g in [9.81, 1.62, 3.71]:
        end = math.sqrt(80/g)
        for case, code in [("valid",0),("sign",1),("nan",2),("time",2),("height",1)]:
            v = {"sign":g, "nan":float("nan")}.get(case, -g)
            t = 0 if case == "time" else 1
            h = 40-g/2 + int(case == "height")
            path.write_text(f"time_s,height_m,velocity_m_s\n0,40,0\n{t},{h},{v}\n{end},0,{-math.sqrt(80*g)}\n")
            run(0,"check_drop.py",[str(path),"--height","40","--gravity",str(g)],code)
for values, code in [("0.0016 0.0001 0.00000625",0),("0.16 0.04 0.01",1),("1 0 0",2),("1 nan 0.1",2)]:
    run(1,"order.py",[*values.split(),"--expected","4"],code)
# Generate actual RK4 errors for a unit oscillator.
errors = []
for n in [8,16,32,64]:
    z = 1+0j
    a = -1j/n
    for _ in range(n):
        z *= 1+a+a**2/2+a**3/6+a**4/24
    errors.append(str(abs(z-complex(math.cos(1),-math.sin(1)))))
run(1,"order.py",errors+["--expected","4"],0)
ok = packages == 7 and completed == 20
if "--json" in sys.argv:
    print(json.dumps({"packages": packages, "completed": completed, "ok": ok}))
else:
    print("PASS" if ok else "FAIL", packages, "packages and", completed, "numerical checks")
sys.exit(0 if ok else 1)
