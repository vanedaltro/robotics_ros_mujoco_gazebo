#include <math.h>
#include <stdbool.h>
#include <stdio.h>

static void run(bool anti) {
    const double pi=acos(-1.), dt=.01, limit=.60, inertia=.30*.30*.30/3,
        grav=.30*9.81*.30/2;
    double q=-pi/6, v=0, integral=0, max_q=q, torque=0;
    int last_out=0, saturated=0;
    for (int k=1; k<=800; ++k) {
        double e=-q, base=2*e-.25*v, change=10*e*dt;
        double proposed=base+integral+change;
        if (!anti || !((proposed>limit && change>0) || (proposed<-limit && change<0)))
            integral+=change;
        double requested=base+integral;
        torque=fmax(-limit,fmin(limit,requested));
        if (fabs(requested)>limit) saturated++;
        v+=dt*(torque-grav*cos(q)-.02*v)/inertia;
        q+=dt*v;
        max_q=fmax(max_q,q);
        if (fabs(q)>.60*pi/180) last_out=k;
    }
    double settle=last_out==800 ? INFINITY : (last_out+1)*dt;
    printf("%s %.6f %.2f %d %.6f\n",anti ? "anti-windup" : "pid",
        max_q*180/pi,settle,saturated,torque);
}
int main(void) { run(false); run(true); return 0; }
