#include <cstdio>
#include <cmath>
#include <initializer_list>
using std::printf; using std::fmin; using std::fmax; using std::fabs;
double clip(double u){return fmax(-.10,fmin(.10,u));}
int main(void){
 for(int i=1;i<=2;i++){
 double nf=30*(.2*i)/.6, nt=30-nf;
 printf("normal,%d,%.6f,%.6f,%.6f\n",i,nf,nt,.5*nt);}
 printf("tracao,4,%d\ntracao,8,%d\n",4<=.5*12,8<=.5*12);
 for(double mu : {0.50, 0.25}){double limite=mu*12;
 printf("mesmo_pedido,%.2f,4,%.6f,%d\n",mu,limite,4<=limite);}
 double x=0,v=0;
 for(int n=1;n<=2;n++){x+=.1*v;v+=.1*(1-.5*v);printf("euler,%d,%.6f,%.6f\n",n,x,v);}
 for(int mode=0;mode<5;mode++){
 double z=0;v=x=0;int sat=0,last=0;
 for(int n=0;n<2000;n++){
 double ref=n<200?3:1,e=ref-v;
 double raw=mode==0?.1:mode==1?.1*e:mode==2?.1*e+.05*ref:.1*e+z;
 if(fabs(raw)>.100000000001)sat++;
 double u=clip(raw);
 if(mode==3 || (mode==4 && (raw==u || (raw-u)*e<0)))z+=.05*.01*e;
 x+=.01*v;v+=.01*(10*u-.5*v);
 if(n>=200 && fabs(v-1)>.02)last=n+1;
 }
 printf("controle,%d,%.6f,%.6f,%d,%d\n",mode,x,v,sat,last);
 }
}
