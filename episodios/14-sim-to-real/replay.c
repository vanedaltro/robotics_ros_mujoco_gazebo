/* Replay do modelo portátil. Entrada: fixture CSV, sem campos com aspas. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#define STEPS 220
#define RAD2DEG (180./3.14159265358979323846)
int main(int argc,char **argv) {
    if (argc!=2) return 2;
    FILE *f=fopen(argv[1],"r"); if(!f) return 2;
    char line[1024],g[16],c[16]; int id,delay;
    double m,d,fr,a,b,n,p,q0,kp,kd,ff;
    if (!fgets(line,sizeof line,f)) return 2;
    puts("group,case,controller,rmse_deg,late_error_deg,sat_pct,success");
    while (fgets(line,sizeof line,f)) {
        if (sscanf(line,"%15[^,],%d,%15[^,],%lf,%lf,%lf,%lf,%d,%lf,%lf,%lf,%lf,%lf,%lf,%lf",
                   g,&id,c,&m,&d,&fr,&a,&delay,&b,&n,&p,&q0,&kp,&kd,&ff)!=15
            || delay<0 || delay>=STEPS) return 2;
        double q[STEPS+1]={q0},w[STEPS+1]={0},sse=0,late=0,lastmax=0;
        unsigned sat=0;
        for(int k=0;k<STEPS;k++) {
            int j=k>delay?k-delay:0;
            double r=k<110?.24:-.16,qm=q[j]+b+n*sin(.37*k+p);
            double u=fmax(-.6,fmin(.6,kp*(r-qm)-kd*w[j]+.44145*ff*cos(qm)));
            double e=(q[k]-r)*RAD2DEG;
            sse+=e*e; sat+=fabs(u)>=.6-1e-12;
            if(k>=STEPS-30){late+=fabs(e); lastmax=fmax(lastmax,fabs(e));}
            w[k+1]=w[k]+.01*(a*u-(.44145+m*9.81*.30)*cos(q[k])-d*w[k]-fr*tanh(w[k]/.04))/(.009+m*.30*.30);
            q[k+1]=q[k]+.01*w[k+1];
        }
        printf("%s,%d,%s,%.8f,%.8f,%.8f,%d\n",g,id,c,sqrt(sse/STEPS),late/30,100.*sat/STEPS,lastmax<=5);
    }
    fclose(f);return 0;
}
