#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>

static void run(bool anti) {
    const double pi=std::acos(-1.), dt=.01, limit=.60, inertia=.30*.30*.30/3,
        grav=.30*9.81*.30/2;
    double q=-pi/6, v=0, integral=0, max_q=q, torque=0;
    int last_out=0, saturated=0;
    for (int k=1; k<=800; ++k) {
        double e=-q, base=2*e-.25*v, change=10*e*dt;
        double proposed=base+integral+change;
        if (!anti || !((proposed>limit && change>0) || (proposed<-limit && change<0)))
            integral+=change;
        double requested=base+integral;
        torque=std::clamp(requested,-limit,limit);
        if (std::fabs(requested)>limit) saturated++;
        v+=dt*(torque-grav*std::cos(q)-.02*v)/inertia;
        q+=dt*v;
        max_q=std::max(max_q,q);
        if (std::fabs(q)>.60*pi/180) last_out=k;
    }
    double settle=last_out==800 ? std::numeric_limits<double>::infinity() : (last_out+1)*dt;
    std::cout << (anti ? "anti-windup" : "pid") << std::fixed
              << " " << std::setprecision(6) << max_q*180/pi
              << " " << std::setprecision(2) << settle << " " << saturated
              << " " << std::setprecision(6) << torque << '\n';
}
int main() { run(false); run(true); return 0; }
