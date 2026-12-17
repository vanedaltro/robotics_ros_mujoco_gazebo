#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-$HERE/saida}"
MODEL="${2:-$HERE/../simuladores/diferencial.sdf}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
cmake -S "$HERE" -B "$OUT/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$OUT/build" --parallel
python3 "$HERE/verificar.py" preparar "$OUT" --modelo "$MODEL"
export GZ_SIM_SYSTEM_PLUGIN_PATH="$OUT/build${GZ_SIM_SYSTEM_PLUGIN_PATH:+:$GZ_SIM_SYSTEM_PLUGIN_PATH}"
for spec in reta:3300 giro:1871 curva:5012; do
    modo="${spec%:*}"
    passos="${spec#*:}"
    rm -f "$OUT/$modo.csv"
    GZ_PARTITION="diferencial_$$_$modo" RODAS_CASO="$modo" RODAS_CSV="$OUT/$modo.csv" \
        timeout 90 gz sim -s -r --iterations "$passos" "$OUT/rodas.sdf" \
        >"$OUT/$modo.log" 2>&1 || { tail -60 "$OUT/$modo.log" >&2; exit 1; }
done
python3 "$HERE/verificar.py" conferir "$OUT" | tee "$OUT/resumo.json"
