#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-$HERE/saida}"
MODEL="${2:-$HERE/../simuladores/diferencial.sdf}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
cmake -S "$HERE" -B "$OUT/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$OUT/build" --parallel
python3 "$HERE/comparar.py" gerar "$OUT" --modelo "$MODEL"
export GZ_SIM_SYSTEM_PLUGIN_PATH="$OUT/build${GZ_SIM_SYSTEM_PLUGIN_PATH:+:$GZ_SIM_SYSTEM_PLUGIN_PATH}"
for piso in aderente liso; do
    rm -f "$OUT/$piso.csv"
    GZ_PARTITION="patinagem_$$_$piso" PATINAGEM_CSV="$OUT/$piso.csv" \
        timeout 60 gz sim -s -r --iterations 1800 "$OUT/$piso.sdf" \
        >"$OUT/$piso.log" 2>&1 || { tail -60 "$OUT/$piso.log" >&2; exit 1; }
done
python3 "$HERE/comparar.py" conferir "$OUT" | tee "$OUT/resumo.json"
