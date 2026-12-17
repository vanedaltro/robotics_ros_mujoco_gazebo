import math, subprocess, tempfile
from pathlib import Path
root=Path(__file__).resolve().parent
expected=[[.45,.45,math.pi/2],[.30,0,0],[0,0,math.pi/2],[0,.6*math.sqrt(3),.2/(.6*math.sqrt(3))],
          [20,20,20,20],[1,0,0],[-20,20,20,-20],[0,1,0],
          [-5,5,-5,5],[0,0,1],[8,0,-4,12],[.2,-.3,.4]]
with tempfile.TemporaryDirectory() as td:
    for lang, compiler in [('py',None),('c',['cc','-std=c17','-Wall','-Wextra','-pedantic']),('cpp',['c++','-std=c++20','-Wall','-Wextra','-pedantic']),('go',['go','build']),('rs',['rustc','--edition=2021'])]:
        source=str(root/('demo.'+lang))
        output=str(Path(td)/lang)
        if compiler:
            subprocess.run(compiler+['-o',output,source]+(['-lm'] if lang=='c' else []),check=True)
        command=[output] if compiler else ['python3',source]
        rows=[[float(s) for s in line.split()] for line in subprocess.check_output(command,text=True).splitlines()]
        if len(rows)!=len(expected) or any(len(r)!=len(e) or not all(math.isclose(a,b,abs_tol=1e-10) for a,b in zip(r,e)) for r,e in zip(rows,expected)):
            raise AssertionError((lang, rows, expected))
        print(f'{lang}: {len(rows)} casos OK')
