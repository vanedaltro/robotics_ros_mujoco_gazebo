#include <math.h>
#include <stdio.h>

static const char *const cases[] = {"sem_controle", "pd", "lqr"};
static const double ad[4][4] = {{1., .01, 0., 0.}, {0., 1., 0., 0.},
    {0., 0., 1.0009811604039902, .010003270320802},
    {0., 0., .1962641636941349, 1.0009811604039902}};
static const double bd[] = {.00005, .01, -.00010001635106932748, -.020006540641603971};
static const double gain[] = {-4.148307177226197, -5.840857851153263,
    -45.06178999466296, -10.110966246156034};
static double dot(const double a[4], const double b[4]) {
    double value=0.;
    for (int i=0; i<4; ++i) value += a[i]*b[i];
    return value;
}
int main(void) {
    puts("caso,k,t_s,x_m,v_m_s,theta_rad,omega_rad_s,u_m_s2,saturou");
    for (int c=0; c<3; ++c) {
        double s[4] = {0., 0., .05, 0.};
        for (int k=0; k<=500; ++k) {
            printf("%s,%d,%.2f,%.12f,%.12f,%.12f,%.12f,", cases[c], k, .01*k, s[0], s[1], s[2], s[3]);
            if (k==500 || fabs(s[2])>=acos(-1.)/12.) {
                puts(",");
                break;
            }
            double raw = c==1 ? 18.*s[2]+3.*s[3] : c==2 ? -dot(gain,s) : 0.;
            double u = fmax(-2., fmin(raw,2.));
            printf("%.12f,%d\n",u,u!=raw);
            double next[4];
            for (int i=0; i<4; ++i) next[i]=dot(ad[i],s)+bd[i]*u;
            for (int i=0; i<4; ++i) s[i]=next[i];
        }
    }
}
