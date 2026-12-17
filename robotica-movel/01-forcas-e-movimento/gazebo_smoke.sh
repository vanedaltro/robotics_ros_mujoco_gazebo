#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
log=$(mktemp)
pid=
trap 'if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi; rm -f "$log"' EXIT
gz sdf -k gazebo.sdf
gz sim -s -r gazebo.sdf >"$log" 2>&1 &
pid=$!
ready=false
for _ in $(seq 1 60); do
  topics=$(gz topic -l)
  if grep -Fxq /world/laboratorio/pose/info <<<"$topics" && grep -Fxq /model/carro/joint/x/cmd_force <<<"$topics"; then ready=true; break; fi
  sleep 1
done
if ! $ready; then cat "$log"; exit 1; fi
pose() {
  timeout 10s gz topic -e -n 1 -t /world/laboratorio/pose/info | python3 -c '
import re, sys
msg=sys.stdin.read()
stamp=re.search(r"stamp\s*\{([^}]*)\}",msg)
model=re.search(r"\bname:\s*\"carro\"",msg)
assert stamp and model, msg
pos=re.search(r"position\s*\{([^}]*)\}",msg[model.end():])
assert pos, msg
ts=dict(re.findall(r"(sec|nsec):\s*(\d+)",stamp[1]))
p=dict(re.findall(r"([xyz]):\s*([-+\d.eE]+)",pos[1]))
print(int(ts.get("sec",0))+int(ts.get("nsec",0))/1e9,p.get("x","0"))
'
}
read -r t0 x0 <<<"$(pose)"
gz topic -t /model/carro/joint/x/cmd_force -m gz.msgs.Double -p 'data: 2'
# m/b=2 s; aguarda seis constantes de tempo no relógio do mundo.
for _ in $(seq 1 16); do
  read -r t1 x1 <<<"$(pose)"
  if awk "BEGIN{exit !($t1-$t0>=12)}"; then break; fi
  sleep 1
done
sleep 2
read -r t2 x2 <<<"$(pose)"
gz topic -t /model/carro/joint/x/cmd_force -m gz.msgs.Double -p 'data: 0'
python3 - "$t0" "$x0" "$t1" "$x1" "$t2" "$x2" <<'PY'
import sys
t0,x0,t1,x1,t2,x2=map(float,sys.argv[1:])
assert t1-t0>=12 and t2-t1>1 and x2>x1>x0
v=(x2-x1)/(t2-t1)
print(f'Gazebo pose mundial: t1={t1:.4f} s x1={x1:.6f} m; t2={t2:.4f} s x2={x2:.6f} m; v={v:.6f} m/s; F/b=2 m/s')
assert abs(v-2) < .08
PY
