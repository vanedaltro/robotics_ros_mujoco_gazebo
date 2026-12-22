"""Confere as poses extraídas do CAD sem dependências externas. Execute sem -O."""
import json,math
from pathlib import Path
root=Path(__file__).resolve().parent
cfg=json.loads((root/'r180.json').read_text())
def rot(q,v):
    c,s=math.cos(q),math.sin(q)
    x,z=v
    return (x*c+z*s,-x*s+z*c)
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def diff(a,b):return tuple(x-y for x,y in zip(a,b))
P=cfg['pivot_xz_rel_A_m']
for name,p in cfg['poses'].items():
    a=p['hip_rad']
    b=rot(a,P['B'])
    c=add(b,rot(a+p['knee_relative_rad'],diff(P['C'],P['B'])))
    e=add(b,rot(a+p['knee_relative_rad'],diff(P['E'],P['B'])))
    ct=add(P['D'],rot(p['guide_rad'],diff(P['C'],P['D'])))
    err=max(math.dist(c,ct),math.dist(c,p['C_xz_m']),math.dist(e,p['E_xz_m']),math.dist(b,p['B_xz_m']))
    assert err<1e-6,(name,err)
    assert abs(.030-e[1]+.065-p['height_m'])<1e-6
    print(f"{name:12} quadril {math.degrees(a):7.3f} graus | E {e[0]*1000:7.3f}, {e[1]*1000:7.3f} mm | altura {1000*p['height_m']:.3f} mm")
m=cfg['mass_estimates_kg']
assert abs(m['trunk_incl_servos']+m['head']+2*m['each_leg_incl_wheel']-m['total'])<1e-8
for key,path in cfg['visual_files'].items():
    assert (root/path).is_file() and key in cfg['neutral_origins_world_m']
print('Geometria de referência e soma de massas conferidas. Este teste não executa o MuJoCo.')
