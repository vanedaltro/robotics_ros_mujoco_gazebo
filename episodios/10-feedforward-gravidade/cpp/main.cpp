#include <cmath>
#include <cstdio>
static const double L=.30, M=.30, G=9.81, B=.02, dt=.01, limit=.60;
static double gravity(double q, double load) {
    return G*(M*L/2+load*L)*std::cos(q);
}
static void run(const char *name, double load, double estimate, bool use_ff) {
    const double pi=std::acos(-1.), j=M*L*L/3+load*L*L;
    double q=-pi/6, v=0, applied=0;
    int saturated=0;
    for(int k=0; k<=800; ++k) {
        double requested=-2*q-.25*v+(use_ff?gravity(q,estimate):0.);
        applied=std::fmax(-limit,std::fmin(limit,requested));
        if(k==800) break;
        if(std::fabs(requested)>limit) ++saturated;
        v+=dt*(applied-gravity(q,load)-B*v)/j;
        q+=dt*v;
    }
    double deg=q*180/pi;
    std::printf("%s %.6f %.6f %d\n",name,std::fabs(deg)<5e-7?0.:deg,applied,saturated);
}
int main() {
    run("pd_sem_carga",0,0,false);
    run("ff_sem_carga",0,0,true);
    run("ff_40g_nao_prevista",.04,0,true);
    run("ff_40g_modelada",.04,.04,true);
    run("ff_100g_modelada",.10,.10,true);
}
