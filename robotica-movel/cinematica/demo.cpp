#include <math.h>
#include <stdio.h>
typedef struct { double a,b,c,d; } Row;
Row d(double r, double b, double l, double h) {
    Row row = {r*(l+h)/2, r*(h-l)/b, 0, 0}; return row;
}
double ack(double v, double L, double d) {
return v*tan(d)/L;
}
Row step(double x, double y, double t, double v, double w, double dt) {
    double a=w*dt/2, s=a==0?1:sin(a)/a;
    Row row = {x+v*dt*s*cos(t+a), y+v*dt*s*sin(t+a), t+2*a, 0}; return row;
}
Row wheels(double r, double k, double x, double y, double w) {
    Row row = {(x-y-k*w)/r, (x+y+k*w)/r, (x+y-k*w)/r, (x-y+k*w)/r}; return row;
}
Row body(double r, double k, double a, double b, double c, double d) {
    Row row = {r*(a+b+c+d)/4, r*(-a+b+c-d)/4, r*(-a+b-c+d)/(4*k), 0}; return row;
}
void emit(Row row,int n){ double a[]={row.a,row.b,row.c,row.d}; for(int i=0;i<n;i++) printf("%.15g ",a[i]); puts(""); }
int main(void){double pi=acos(-1); Row v=d(.05,.30,2,4); emit(step(0,0,0,v.a,v.b,3*pi/2),3);
Row straight=d(.05,.30,2,2), spin=d(.05,.30,-3,3);
emit(step(0,0,0,straight.a,straight.b,3),3);
emit(step(0,0,0,spin.a,spin.b,pi/2),3);
printf("%.15g %.15g %.15g\n",ack(0,.60,pi/6),.60/tan(pi/6),ack(.2,.60,pi/6));
double cases[][3]={{1,0,0},{0,1,0},{0,0,1},{.2,-.3,.4}};
for(int i=0;i<4;i++){Row z=wheels(.05,.25,cases[i][0],cases[i][1],cases[i][2]);emit(z,4);emit(body(.05,.25,z.a,z.b,z.c,z.d),3);} return 0;}
