#include <math.h>
#include <stdio.h>

int main(void) {
    const double m=1.2, r=.05, j=.001, t=1, te=.05, td=.05;
    for(int mi=0;mi<2;mi++) {
    const double massa=m+2*mi+2*j/(r*r), a=(te+td)/(r*massa);
    for(int i=0;i<2;i++){
        double k=(1.0*i)/massa, z=k*t, x=a*t*t/2, v=a*t;
        if(k!=0){
            double e=expm1(-z);
            double f=z<1e-4?z*z*(.5-z/6+z*z/24):z+e;
            x=a*f/(k*k);v=-a*e/k;
        }
        printf("%.9f,%.9f\n",x,v);
    }
    }
}
