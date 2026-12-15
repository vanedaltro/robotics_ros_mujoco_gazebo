fn main(){
 for ekf in [false,true] {
 let (mut q,mut w,mut a,mut b,mut c,mut t,mut ss)=(0.0_f64,0.,1.,0.,1.,0.0_f64,0.);
 let r=0.0064;
 for k in 1..=120 {
 let d=if k%3==0 {0.08} else {0.05};t+=d;
 let truth=0.8*t+0.16*(2.*t).sin();let z=truth+0.08*(17.*t).sin();
 q+=d*w;a+=2.*d*b+d*d*c+0.1*d*d*d;b+=d*c+0.15*d*d;c+=0.3*d;
 if k%9>1 {for j in 0..(if ekf {2}else{1}){
 let (h,e)=if !ekf {(1.,(z-q).sin().atan2((z-q).cos()))}
 else if j==0 {(q.cos(),z.sin()-q.sin())}
 else {(-q.sin(),z.cos()-q.cos())};
 let s=h*h*a+r;let (u,v)=(a*h/s,b*h/s);let aa=1.-u*h;
 q+=u*e;w+=v*e;c+=-2.*v*h*b+v*v*h*h*a+v*v*r;
 b=aa*(b-v*h*a)+u*v*r;a=aa*aa*a+u*u*r;
 }}
 assert!(a>0.&&c>0.&&a*c>=b*b-1e-12);
 ss+=(q-truth)*(q-truth);
 }
 let rmse=(ss/120.).sqrt();
 assert!((rmse-if ekf {0.03931377243}else{0.03934952042}).abs()<1e-8);
 println!("{ekf} {q:.12} {w:.12} {rmse:.12}");
 }}
