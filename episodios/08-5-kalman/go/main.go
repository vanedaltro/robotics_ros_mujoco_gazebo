package main
import ("fmt"; "math")
func main(){
for _,ekf:=range []bool{false,true}{
q,w,a,b,c,t,ss,r:=0.,0.,1.,0.,1.,0.,0.,.0064
for k:=1;k<=120;k++{
d:=.05; if k%3==0 {d=.08}; t+=d
truth:=.8*t+.16*math.Sin(2*t); z:=truth+.08*math.Sin(17*t)
q+=d*w; a+=2*d*b+d*d*c+.1*d*d*d; b+=d*c+.15*d*d; c+=.3*d
n:=1; if ekf {n=2}
if k%9>1 { for j:=0;j<n;j++{
h,e:=1.,math.Atan2(math.Sin(z-q),math.Cos(z-q))
if ekf&&j==0 {h=math.Cos(q);e=math.Sin(z)-math.Sin(q)}
if ekf&&j==1 {h=-math.Sin(q);e=math.Cos(z)-math.Cos(q)}
s:=h*h*a+r;u,v:=a*h/s,b*h/s; A:=1-u*h
q+=u*e; w+=v*e;c+=-2*v*h*b+v*v*h*h*a+v*v*r
b=A*(b-v*h*a)+u*v*r;a=A*A*a+u*u*r
}}
if !(a>0&&c>0&&a*c>=b*b-1e-12){panic("covariância")}
ss+=(q-truth)*(q-truth)
}
rmse:=math.Sqrt(ss/120);want:=.03934952042;if ekf{want=.03931377243}
if math.Abs(rmse-want)>1e-8{panic("RMSE")}
fmt.Printf("%v %.12f %.12f %.12f\n",ekf,q,w,rmse)
}}
