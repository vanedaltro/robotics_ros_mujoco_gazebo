#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
pid=
trap 'if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi; rm -rf "$work"' EXIT
gz sdf -k diferencial.sdf
gz sim -s -r diferencial.sdf >"$work/server.log" 2>&1 &
pid=$!
ready=0
for _ in $(seq 1 60); do
  if gz topic -l | grep -Fxq /world/diferencial/pose/info; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then cat "$work/server.log"; exit 1; fi

read_pose() {
  timeout 8s gz topic -e -t /world/diferencial/pose/info -n 1 | python3 -c '
import re,sys
msg=sys.stdin.read()
m=re.search(r"\bname:\s*\"base_diferencial\"",msg)
assert m, msg
pos=re.search(r"position\s*\{([^}]*)\}", msg[m.end():])
assert pos, msg
p=dict(re.findall(r"([xyz]):\s*([-+\d.eE]+)",pos[1]))
print(p.get("x","0"),p.get("y","0"),p.get("z","0"))
'
}
read_pose > "$work/before"
for _ in $(seq 1 15); do
  gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.15}'
  sleep .2
done
read_pose > "$work/after"
gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.0}'
python3 - "$work/before" "$work/after" <<'PY'
import sys
a,b=[list(map(float,open(p).read().split())) for p in sys.argv[1:]]
dx,dy,dz=[v-u for u,v in zip(a,b)]
print(f"Pose mundial antes={a} depois={b}; dx={dx:.3f} m dy={dy:.3f} m")
assert .12 < dx < 1.1, (a,b)
assert abs(dy) < .10 and abs(dz) < .025, (a,b)
PY
