"""Compila e executa as cinco CLIs; usa a mesma fixture em todas."""
import csv
import math
import os
from pathlib import Path
import shlex
import subprocess
import sys
import tempfile

os.chdir(Path(__file__).resolve().parent)

with open("fixture.csv", newline="") as file:
    rows = list(csv.reader(file))[1:]

with tempfile.TemporaryDirectory() as tmp:
    runtime = {"Python": [sys.executable, "ackermann.py"]}
    for lang, binary, command in [
        ("C", "c", ["cc", "-std=c17", "-Wall", "-Wextra", "-Werror", "ackermann.c", "-lm"]),
        ("C++", "cpp", ["c++", "-std=c++20", "-Wall", "-Wextra", "-Werror", "ackermann.cpp"]),
        ("Go", "go", ["go", "build"]),
        ("Rust", "rust", [*shlex.split(os.environ.get("RUSTC", "rustc")), "--edition=2021", "-D", "warnings", "ackermann.rs"]),
    ]:
        target = str(Path(tmp) / binary)
        subprocess.run([*command, "-o", target, *(["ackermann.go"] if lang == "Go" else [])], check=True)
        runtime[lang] = [target]
    invalid = [[], ["NaN", "0", "1"], ["0", "inf", "1"], ["0", "1.1", "1"], ["0", "0", "-1"], ["abc", "0", "1"]]
    for lang, exe in runtime.items():
        for name, v, angle, t, *expected in rows:
            out = subprocess.check_output([*exe, v, angle, t], text=True)
            actual = list(map(float, out.strip().split(",")))
            if len(actual) != len(expected) or not all(
                math.isclose(got, float(want), abs_tol=1e-12, rel_tol=1e-12)
                for got, want in zip(actual, expected)
            ):
                raise AssertionError((lang, name, actual, expected))
        for args in invalid:
            ret = subprocess.run([*exe, *args], capture_output=True)
            if ret.returncode != 2 or ret.stdout:
                raise AssertionError((lang, args, ret))
        print(f"{lang}: {len(rows)} trajetórias e {len(invalid)} entradas inválidas OK")
