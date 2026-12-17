fn main() {
    let (m,r,j,t,te,td)=(1.2_f64,0.05,0.001,1.0,0.05,0.05);
    for extra in [0.0,2.0] {
    let massa=m+extra+2.0*j/(r*r);
    let a=(te+td)/(r*massa);
    for b in [0.0,1.0] {
        let k=b/massa;
        let z=k*t;
        let (x,v)=if k==0.0 {(a*t*t/2.0,a*t)} else {
            let e=(-z).exp_m1();
            let f=if z<1e-4 {z*z*(0.5-z/6.0+z*z/24.0)} else {z+e};
            (a*f/(k*k),-a*e/k)
        };
        println!("{x:.9},{v:.9}");
    }
    }
}
