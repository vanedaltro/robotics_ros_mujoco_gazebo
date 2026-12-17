from math import isclose, exp, sqrt, cosh, sinh, cos, sin
from pathlib import Path
import subprocess
import tempfile

# Solução contínua independente da integração numérica.
def exact(k,d,t):
    a=d
    b=(k-9.81)/.5
    z=a*a-b
    if z>=0:
        z=sqrt(z)
        return .05*exp(-a*t)*(cosh(z*t)+a*sinh(z*t)/z)
    z=sqrt(-z)
    return .05*exp(-a*t)*(cos(z*t)+a*sin(z*t)/z)

root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as tmp:
    reference=None
    for lang,build in [('py',None),('c',['cc','-std=c17','-Wall','-Wextra']),('cpp',['c++','-std=c++20','-Wall','-Wextra']),('go',['go','build']),('rs',['rustc','--edition=2021'])]:
        src=str(root/f'demo.{lang}')
        dest=str(Path(tmp)/lang)
        if build: subprocess.run([*build,'-o',dest,src],check=True)
        rows=[list(map(float,row.split())) for row in subprocess.check_output([dest] if build else ['python3',src],text=True).splitlines()]
        assert len(rows)==3 and all(len(r)==4 for r in rows), (lang,rows)
        if reference is None: reference=rows
        assert all(isclose(a,b,abs_tol=1e-11) for r,s in zip(rows,reference) for a,b in zip(r,s)), lang
        for row,(k,d) in zip(rows,[(0,0),(18,3),(9,3)]):
            assert isclose(row[2],exact(k,d,2),rel_tol=.005,abs_tol=.001), (lang,row)
        assert abs(rows[1][2])<.005 and rows[2][2]>.06 and rows[0][2]>1, (lang,rows)
        print(f'{lang}: três cenários OK')
