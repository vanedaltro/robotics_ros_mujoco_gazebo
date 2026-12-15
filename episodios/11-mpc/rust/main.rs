use std::f64::consts::PI;
const G: f64 = 0.44145;
const LIMIT: f64 = 2.0*PI/180.0;
const TARGET: f64 = 1.5*PI/180.0;
fn local(q:f64,w:f64,u:f64,h:f64)->(f64,f64){
 let v=w+h*(u-0.02*w)/0.009;
 (q+h*v,v)
}
fn hand(q:f64,w:f64)->[f64;5]{
 let mut best=[f64::INFINITY,0.,0.,0.,0.];
 for a in [-0.15,0.,0.15,0.18] {for b in [-0.15,0.,0.15,0.18] {
  if (G+a).abs().max((G+b).abs()) > 0.60 {continue;}
  let (q1,w1)=local(q,w,a,0.04); let(q2,w2)=local(q1,w1,b,0.04);
  if q1.abs().max(q2.abs())>LIMIT{continue;}
  let score=(q1.to_degrees()-1.5).powi(2)+(q2.to_degrees()-1.5).powi(2)+2.*(a*a+b*b)+(0.04*w2.to_degrees()).powi(2);
  if score<best[0]{best=[score,a,b,q1,q2];}
 }}
 best
}
fn step(q:f64,w:f64)->(f64,bool){
 let moves=[-0.30,-0.15,-0.075,0.,0.075,0.15]; let(mut best,mut a_best)=(f64::INFINITY,0.);
 for a in moves {for b in moves {for c in moves {
  let(mut p,mut v,mut cost,mut ok)=(q,w,0.,true);
  for u in [a,b,c]{for _ in 0..5{
   (p,v)=local(p,v,u,0.01);
   cost+=(p-TARGET).powi(2)+0.003*u*u;
   if p.abs()>LIMIT{ok=false;}
  }}
  cost+=0.025*v*v;
  if ok && cost < best {best=cost;a_best=a;}
 }}}
 if best.is_infinite(){((G-2.*q-0.25*w).clamp(-0.60,0.60),true)} else {(G+a_best,false)}
}
fn main(){
 let a=hand(0.,0.);let b=hand(a[3],0.1);
 println!("{:.9} {:.9} {:.9} {:.9} {:.9} {:.9} {:.9} {:.9}",a[0],a[1],a[2],a[3].to_degrees(),a[4].to_degrees(),b[0],b[1],b[2]);
 for impulse in [0.,0.8,-0.8] {
  let(mut q,mut w,mut viol,mut fallback)=(-PI/180.,0.,0,0);
  for k in 0..100{
   if k==30 {w+=impulse;}
   let(u,bad)=step(q,w);fallback+=i32::from(bad);
   (q,w)=local(q,w,u-G*q.cos(),0.01);
   viol+=i32::from(q.abs()>LIMIT);
  }
  println!("{viol} {fallback}");
 }
}
