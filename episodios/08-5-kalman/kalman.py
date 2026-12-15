from math import sin, cos, pi
def run(ekf):
 q,w,a,b,c=0.,0.,1.,0.,1.
 for k in range(1,121):
  dt=.05 if k%3 else .08
  t=sum(.05 if j%3 else .08 for j in range(1,k+1))
  truth=.8*t+.16*sin(2*t)
  z=truth+.08*sin(17*t)
  q,a,b,c=q+dt*w,a+2*dt*b+dt*dt*c+.3*dt**3/3,b+dt*c+.3*dt**2/2,c+.3*dt
  if k%9 not in (0,1):
   for channel in (range(2) if ekf else range(1)):
    if ekf:
     fn,df=(sin,cos) if channel==0 else (cos,lambda x:-sin(x))
     e,h=fn(z)-fn(q),df(q)
    else:
     e,h=(z-q+pi)%(2*pi)-pi,1.
    s=h*h*a+.0064
    u,v=a*h/s,b*h/s
    A=1-u*h
    q,w,a,b,c=q+u*e,w+v*e,A*A*a+u*u*.0064,A*(b-v*h*a)+u*v*.0064,c-2*v*h*b+v*v*h*h*a+v*v*.0064
  yield t,truth,z,q,w,a,b,c,k%9 not in (0,1)
if __name__=="__main__":
 for e in (False,True):
  rows=list(run(e))
  for t,truth,z,q,w,a,b,c,ok in rows:
   assert a>0 and c>0 and a*c>=b*b-1e-12
  expected = 0.03931377243 if e else 0.03934952042
  rmse = (sum((r[3]-r[1])**2 for r in rows)/len(rows))**.5
  assert abs(rmse-expected)<1e-8
  print(e,rows[-1][3:5],(sum((r[3]-r[1])**2 for r in rows)/len(rows))**.5)
