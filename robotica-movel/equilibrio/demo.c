#include <stdio.h>
typedef struct {double x,v,q,w;} State;
State run(double k,double d){
    State s={0.,0.,.05,0.};
    for(int i=0;i<2000;i++){
        double u=k*s.q+d*s.w;
        s.v+=.001*u;
        s.w+=.001*(9.81*s.q-u)/.5;
        s.x+=.001*s.v;
        s.q+=.001*s.w;
    }
    return s;
}
int main(void){
    const double gains[][2]={{0,0},{18,3},{9,3}};
    for(int i=0;i<3;i++){
        State s=run(gains[i][0],gains[i][1]);
        printf("%.16g %.16g %.16g %.16g\n",s.x,s.v,s.q,s.w);
    }
    return 0;
}
