#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <numbers>
#include <numeric>

using Estado = std::array<double, 4>;
constexpr std::array<const char*,3> casos{"sem_controle", "pd", "lqr"};
constexpr std::array<Estado,4> ad{{
    {1., .01, 0., 0.}, {0., 1., 0., 0.},
    {0., 0., 1.0009811604039902, .010003270320802},
    {0., 0., .1962641636941349, 1.0009811604039902}
}};
constexpr Estado bd{.00005, .01, -.00010001635106932748, -.020006540641603971};
constexpr Estado gain{-4.148307177226197, -5.840857851153263,
                      -45.06178999466296, -10.110966246156034};
double dot(const Estado& a, const Estado& b) {
    return std::inner_product(a.begin(), a.end(), b.begin(), 0.);
}
int main() {
    std::puts("caso,k,t_s,x_m,v_m_s,theta_rad,omega_rad_s,u_m_s2,saturou");
    for (std::size_t c=0; c<casos.size(); ++c) {
        Estado s{0., 0., .05, 0.};
        for (int k=0; k<=500; ++k) {
            std::printf("%s,%d,%.2f,%.12f,%.12f,%.12f,%.12f,", casos[c], k, .01*k, s[0], s[1], s[2], s[3]);
            if (k==500 || std::abs(s[2])>=std::numbers::pi/12.) {
                std::puts(",");
                break;
            }
            double raw=c==1 ? 18.*s[2]+3.*s[3] : c==2 ? -dot(gain,s) : 0.;
            double u=std::clamp(raw,-2.,2.);
            std::printf("%.12f,%d\n",u,static_cast<int>(u!=raw));
            Estado next{};
            for (std::size_t i=0; i<s.size(); ++i) next[i]=dot(ad[i],s)+bd[i]*u;
            s=next;
        }
    }
}
