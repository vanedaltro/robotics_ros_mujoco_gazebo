#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-$HERE/saida}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
(cd "$HERE" && PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v)
cmake -S "$HERE" -B "$OUT/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$OUT/build" --parallel
python3 "$HERE/modelo.py" "$OUT/bipede.sdf"
export GZ_SIM_SYSTEM_PLUGIN_PATH="$OUT/build${GZ_SIM_SYSTEM_PLUGIN_PATH:+:$GZ_SIM_SYSTEM_PLUGIN_PATH}"
for modo in livre pd lqr; do
    rm -f "$OUT/$modo.csv"
    GZ_PARTITION="ep07_$$_$modo" EP07_CASO="$modo" EP07_CSV="$OUT/$modo.csv" \
        timeout 100 gz sim -s -r --iterations 5000 "$OUT/bipede.sdf" \
        >"$OUT/$modo.log" 2>&1 || { tail -60 "$OUT/$modo.log" >&2; exit 1; }
done
python3 "$HERE/verificar.py" "$OUT" | tee "$OUT/resumo.json"
