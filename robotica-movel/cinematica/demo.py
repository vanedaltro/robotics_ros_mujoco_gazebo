import math
def differential(r,b,l,h):
    return r*(l+h)/2, r*(h-l)/b
def ackermann(v,L,d):
    return v*math.tan(d)/L
def step(x,y,t,v,w,dt):
    a=w*dt/2
    s=1 if a==0 else math.sin(a)/a
    return x+v*dt*s*math.cos(t+a), y+v*dt*s*math.sin(t+a), t+2*a
def wheels(r,k,x,y,w):
    return ((x-y-k*w)/r,(x+y+k*w)/r,(x+y-k*w)/r,(x-y+k*w)/r)
def body(r,k,a,b,c,d):
    return (r*(a+b+c+d)/4,r*(-a+b+c-d)/4,r*(-a+b-c+d)/(4*k))
if __name__=='__main__':
    v,w=differential(.05,.30,2,4)
    rows=[step(0,0,0,v,w,3*math.pi/2),
          step(0,0,0,*differential(.05,.30,2,2),3),
          step(0,0,0,*differential(.05,.30,-3,3),math.pi/2),(ackermann(0,.60,math.pi/6),.60/math.tan(math.pi/6),ackermann(.2,.60,math.pi/6))]
    for x,y,w in [(1,0,0),(0,1,0),(0,0,1),(.2,-.3,.4)]:
        rates=wheels(.05,.25,x,y,w)
        rows += [rates,body(.05,.25,*rates)]
    for row in rows: print(*row)
