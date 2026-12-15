"""Oráculo Python e regressão cruzada. Entrada: q w alvo ação dwell passo."""
import math
import random
import subprocess
import sys
from ambiente import score

def fixture():
    rng=random.Random(15)
    edge=[(.10,.40,.20,.5,0,1),(0,.20,0,.5,14,200),
          (0,math.nextafter(.20,math.inf),0,.5,14,200),
          (math.pi/90,0,0,-.5,14,100), (math.pi/3,0,0,1,0,200),
          (math.nextafter(math.pi/3,math.inf),0,0,1,0,200),
          (-math.pi/3,0,0,-1,0,200)]
    return edge+[(rng.uniform(-1.2,1.2),rng.uniform(-1.2,1.2),
                  rng.uniform(-.2,.2),rng.uniform(-1,1),
                  rng.randrange(15),rng.randint(1,200)) for _ in range(200)]

if __name__=="__main__":
    cases=fixture()
    feed="".join(" ".join(map(str,row))+"\n" for row in cases)
    expected=[score(*row) for row in cases]
    for exe in sys.argv[1:]:
        lines=subprocess.check_output([exe],input=feed,text=True).splitlines()
        assert len(lines)==len(cases),(exe,len(lines))
        for k,(line,exp) in enumerate(zip(lines,expected)):
            r,*fields=line.split()
            assert math.isclose(float(r),exp[0],abs_tol=1e-11,rel_tol=0),(exe,k,line,exp)
            assert list(map(int,fields))==list(map(int,exp[1:])),(exe,k,line,exp)
        print(f"{exe}: {len(lines)} casos conferidos contra Python")
