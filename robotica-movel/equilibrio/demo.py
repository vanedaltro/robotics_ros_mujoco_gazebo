def run(k,d):
    x,v,q,w=0.,0.,.05,0.
    for _ in range(2000):
        u=k*q+d*w
        v+=.001*u
        w+=.001*(9.81*q-u)/.5
        x+=.001*v
        q+=.001*w
    return x,v,q,w
for k,d in [(0,0),(18,3),(9,3)]:
    print(*run(k,d))
