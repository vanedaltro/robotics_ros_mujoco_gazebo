"""Valida a referência, as cinco implementações e os casos calculados à mão."""
import csv
import io
import math
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import numpy as np
from equilibrio import AD, BD, K, CASES, perna
from projetar import projeto

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)


def close(actual, expected, tol=1e-9):
    if not math.isclose(float(actual), expected, rel_tol=0, abs_tol=tol):
        raise AssertionError((actual, expected))


def load(stdout):
    return list(csv.DictReader(io.StringIO(stdout)))


def run(cmd, env=None):
    return subprocess.run(cmd, check=True, text=True, stdout=subprocess.PIPE, env=env).stdout


def invariants(rows):
    for case in CASES:
        group = [r for r in rows if r["caso"] == case]
        assert len(group) == (54 if case == "sem_controle" else 501)
        start, end = group[0], group[-1]
        close(start["theta_rad"], .05)
        close(start["x_m"], 0)
        assert not end["u_m_s2"] and not end["saturou"]
        for i, row in enumerate(group):
            assert int(row["k"]) == i
            close(row["t_s"], .01*i)
            if i < len(group)-1:
                assert abs(float(row["u_m_s2"])) <= 2.
                assert abs(float(row["theta_rad"])) < math.pi/12
            if case == "sem_controle":
                close(row["x_m"], 0)
                close(row["v_m_s"], 0)
        if case == "sem_controle":
            assert float(end["theta_rad"]) >= math.pi/12
            close(end["theta_rad"], .05 * math.cosh(math.sqrt(9.81/.50)*.53))
        else:
            close(start["u_m_s2"], .9 if case == "pd" else 2.)
            close(group[1]["x_m"], float(start["u_m_s2"])*.01**2/2)
            close(group[1]["v_m_s"], float(start["u_m_s2"])*.01)
            assert abs(float(end["theta_rad"])) < math.radians(.01)
            close(end["x_m"], .863667865256 if case == "pd" else -.000613457178)
            close(end["v_m_s"], .174309632255 if case == "pd" else .000539655595)
            assert sum(r["saturou"] == "1" for r in group) == (0 if case == "pd" else 2)
            if case == "lqr":
                close(max(abs(float(r["x_m"])) for r in group), .076212555766)


def compare(rows, reference):
    assert len(rows) == len(reference)
    for i, (r, ref) in enumerate(zip(rows, reference)):
        try:
            assert r.keys() == ref.keys()
            for key in r:
                if key in ("caso", "k", "saturou") or ref[key] == "":
                    assert r[key] == ref[key]
                else:
                    close(r[key], float(ref[key]), 1e-10)
        except (AssertionError, ValueError) as e:
            raise AssertionError(f"Linha CSV {i+2}: {r} não coincide com {ref}") from e


def main():
    for calculated, embedded in zip(projeto(), (AD, BD, K)):
        np.testing.assert_allclose(calculated, embedded, atol=1e-9, rtol=0)
    close(perna(-math.pi/2, 0)[0], 0)
    close(perna(-math.pi/2, 0)[1], -.24)
    close(perna(-math.pi/3, -math.pi/3)[0], 0)
    close(perna(-math.pi/3, -math.pi/3)[1], -.12*math.sqrt(3))
    ref = load((ROOT / "trajetorias.csv").read_text(encoding="utf-8"))
    invariants(ref)
    with TemporaryDirectory() as d:
        env = dict(os.environ, GOCACHE=os.environ.get("GOCACHE") or d + "/gocache")
        compilers = [
            ("C", [os.environ.get("CC", "cc"), "-std=c11", "-O2", "-Wall", "-Wextra",
                   "-Werror", "equilibrio.c", "-lm"], d + "/lab-c"),
            ("C++", [os.environ.get("CXX", "c++"), "-std=c++20", "-O2", "-Wall", "-Wextra",
                     "-Werror", "equilibrio.cpp"], d + "/lab-cpp"),
            ("Rust", [os.environ.get("RUSTC", "rustc"), "--edition=2021", "-D", "warnings",
                      "-O", "equilibrio.rs"], d + "/lab-rust"),
            ("Go", [os.environ.get("GO", "go"), "build"], d + "/lab-go"),
        ]
        compare(load(run([sys.executable, "equilibrio.py"])), ref)
        print(f"Python: {len(ref)} linhas")
        for name, build, path in compilers:
            if name == "Go":
                run([*build, "-o", path, "equilibrio.go"], env)
            else:
                run([*build, "-o", path], env)
            compare(load(run([path])), ref)
            print(f"{name}: {len(ref)} linhas")
    print(f"OK: {5*len(ref)} comparações de linhas + DARE, contagem de saturação, geometria 2R e invariantes.")


if __name__ == "__main__":
    main()
