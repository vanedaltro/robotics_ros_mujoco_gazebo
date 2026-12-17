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
stamp=re.search(r"stamp\s*\{([^}]*)\}", msg)
assert stamp, msg
ts=dict(re.findall(r"(sec|nsec):\s*(\d+)",stamp[1]))
time=int(ts.get("sec",0))+int(ts.get("nsec",0))/1e9
print(time,p.get("x","0"),p.get("y","0"),p.get("z","0"))
'
}
gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.15}'
sleep 1
read_pose > "$work/before"
sleep 2
read_pose > "$work/after"
gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.0}'
python3 - "$work/before" "$work/after" <<'PY'
import sys
a,b=[list(map(float,open(p).read().split())) for p in sys.argv[1:]]
dt,dx,dy,dz=[v-u for u,v in zip(a,b)]
assert dt > .5, (a,b)
speed=dx/dt
print(f"Pose mundial antes={a[1:]} depois={b[1:]}; dt simulado={dt:.3f} s; vx={speed:.4f} m/s")
assert .10 < speed < .20, (a,b)
assert abs(dy)/dt < .02 and abs(dz) < .025, (a,b)
PY
