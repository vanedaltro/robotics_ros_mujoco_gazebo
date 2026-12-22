"""Compila as CLIs e as verifica na mesma fixture com tolerância 1e-12."""
import json
import math
import os
from pathlib import Path
import shlex
import subprocess
import sys
import tempfile

os.chdir(Path(__file__).resolve().parent)
cases = json.loads(Path("fixture.json").read_text())
invalid = [[], ["bogus","1","1","0","0","0"], ["inverse","0","1","0","0","0"],
           ["inverse","1","-1","0","0","0"], ["forward","1","1","0","0","0"],
           ["inverse","1","1","nan","0","0"], ["inverse","1","1","-inf","0","0"],
           ["limit","1","1","-1","0","0","0"]]

with tempfile.TemporaryDirectory() as tmp:
    exe = {"Python": [sys.executable,"mecanum.py"]}
    for name,cmd,src in [
        ("C",["cc","-std=c17","-Wall","-Wextra","-Werror"],["mecanum.c","-lm"]),
        ("C++",["c++","-std=c++20","-Wall","-Wextra","-Werror"],["mecanum.cpp"]),
        ("Go",[*shlex.split(os.environ.get("GO","go")),"build"],["mecanum.go"]),
        ("Rust",[*shlex.split(os.environ.get("RUSTC","rustc")),"--edition=2021","-Dwarnings"],["mecanum.rs"]),
    ]:
        target = str(Path(tmp)/name)
        subprocess.run([*cmd,"-o",target,*src],check=True)
        exe[name] = [target]
    for name, base in exe.items():
        for case in cases:
            raw = subprocess.check_output([*base,*case["args"]],text=True)
            got = list(map(float,raw.strip().split(",")))
            want = case["expected"]
            if len(got)!=len(want) or not all(math.isclose(a,b,rel_tol=1e-12,abs_tol=1e-12) for a,b in zip(got,want)):
                raise AssertionError((name,case["name"],got,want))
        for args in invalid:
            p = subprocess.run([*base,*args],capture_output=True)
            if p.returncode!=2 or p.stdout:
                raise AssertionError((name,args,p.returncode,p.stdout))
        print(f"{name}: {len(cases)} cenários e {len(invalid)} entradas inválidas OK")
