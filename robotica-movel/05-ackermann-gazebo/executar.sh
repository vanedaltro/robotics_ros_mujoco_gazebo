#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-$HERE/saida}"
MODEL="$HERE/../simuladores/ackermann.sdf"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
(cd "$HERE" && PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v)
cmake -S "$HERE" -B "$OUT/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$OUT/build" --parallel
python3 "$HERE/verificar.py" preparar "$OUT" "$MODEL"
export GZ_SIM_SYSTEM_PLUGIN_PATH="$OUT/build${GZ_SIM_SYSTEM_PLUGIN_PATH:+:$GZ_SIM_SYSTEM_PLUGIN_PATH}"
for modo in reta curva; do
    rm -f "$OUT/$modo.csv"
    GZ_PARTITION="ackermann_$$_$modo" ACK_CASO="$modo" ACK_CSV="$OUT/$modo.csv" \
        timeout 90 gz sim -s -r --iterations 3500 "$OUT/ackermann-lab.sdf" \
        >"$OUT/$modo.log" 2>&1 || { tail -60 "$OUT/$modo.log" >&2; exit 1; }
done
python3 "$HERE/verificar.py" conferir "$OUT" | tee "$OUT/resumo.json"
