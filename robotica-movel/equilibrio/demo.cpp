#include <array>
#include <cstdio>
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
    constexpr std::array gains{std::array{0.,0.},std::array{18.,3.},std::array{9.,3.}};
    for(const auto& [k,d]:gains){
        const auto s=run(k,d);
        std::printf("%.16g %.16g %.16g %.16g\n",s.x,s.v,s.q,s.w);
    }
    return 0;
}
