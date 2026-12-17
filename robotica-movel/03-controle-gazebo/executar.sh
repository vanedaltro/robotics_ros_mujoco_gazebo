#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-$HERE/saida}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
cmake -S "$HERE" -B "$OUT/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$OUT/build" --parallel
export GZ_SIM_SYSTEM_PLUGIN_PATH="$OUT/build${GZ_SIM_SYSTEM_PLUGIN_PATH:+:$GZ_SIM_SYSTEM_PLUGIN_PATH}"
for mode in pi anti; do
    rm -f "$OUT/$mode.csv"
    GZ_PARTITION="controle_$$_$mode" CONTROLE_MODO="$mode" CONTROLE_CSV="$OUT/$mode.csv" \
        timeout 90 gz sim -s -r --iterations 40000 "$HERE/controle.sdf" \
        >"$OUT/$mode.log" 2>&1 || { tail -60 "$OUT/$mode.log" >&2; exit 1; }
done
python3 "$HERE/verificar.py" "$OUT" | tee "$OUT/resumo.json"
