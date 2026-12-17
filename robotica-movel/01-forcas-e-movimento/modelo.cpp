#include <array>
#include <cmath>
#include <cstdio>

int main() {
    constexpr double m=1.2, r=.05, j=.001, t=1, te=.05, td=.05;
    for(double extra: std::array{0.0,2.0}) {
    const double massa=m+extra+2*j/(r*r), a=(te+td)/(r*massa);
    for(double b: std::array{0.0,1.0}) {
        double k=b/massa, z=k*t, x=a*t*t/2, v=a*t;
        if(k!=0) {
            double e=std::expm1(-z);
            double f=z<1e-4?z*z*(.5-z/6+z*z/24):z+e;
            x=a*f/(k*k);v=-a*e/k;
        }
        std::printf("%.9f,%.9f\n",x,v);
    }
    }
}
