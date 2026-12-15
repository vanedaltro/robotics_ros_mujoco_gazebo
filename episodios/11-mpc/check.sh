#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
PY=${PYTHON:-python3}
GO=${GO:-go}
RUST=${RUSTC:-rustc}
"$PY" -m unittest -v
"$PY" mpc.py | head -n 1 > "$T/ref"
"$PY" - <<'PYTHON_CODE' >> "$T/ref"
from mpc import MPC, SCENARIOS, metrics, rollout
for _, impulse in SCENARIOS:
    m = metrics(rollout(MPC(), impulse))
    print(m["violations"], m["fallback"])
PYTHON_CODE
"$GO" run go/main.go > "$T/go.out"
"$RUST" --edition=2021 -O rust/main.rs -o "$T/rust"
"$T/rust" > "$T/rs.out"
diff -u "$T/ref" "$T/go.out"
diff -u "$T/ref" "$T/rs.out"
"${CC:-cc}" -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o "$T/c-bin"
"${CXX:-c++}" -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$T/cpp-bin"
"$T/c-bin" > "$T/c.out"
"$T/cpp-bin" > "$T/cpp.out"
diff -u "$T/ref" "$T/c.out"
diff -u "$T/ref" "$T/cpp.out"
if [ "${PORTABLE_ONLY:-0}" != 1 ]; then "$PY" lab_mujoco.py --repeat 2; fi
if [ "${PORTABLE_ONLY:-0}" != 1 ]; then "$PY" lab_gymnasium.py; fi
echo 'Python, Go, Rust, C e C++: plano inicial, replanejamento e contagens conferidos.'
