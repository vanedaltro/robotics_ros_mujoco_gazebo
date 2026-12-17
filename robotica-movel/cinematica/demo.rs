type Row = [f64; 4];
fn d(r: f64, b: f64, l: f64, h: f64) -> Row {
    [r*(l+h)/2.0, r*(h-l)/b, 0.0, 0.0]
}
fn ack(v: f64, l: f64, d: f64) -> f64 {
    v*(d).tan()/l
}
fn step(x: f64, y: f64, t: f64, v: f64, w: f64, dt: f64) -> Row {
    let a=w*dt/2.0; let s=if a==0.0 {1.0} else {a.sin()/a};
    [x+v*dt*s*(t+a).cos(), y+v*dt*s*(t+a).sin(), t+2.0*a, 0.0]
}
fn wheels(r: f64, k: f64, x: f64, y: f64, w: f64) -> Row {
    [(x-y-k*w)/r, (x+y+k*w)/r, (x+y-k*w)/r, (x-y+k*w)/r]
}
fn body(r: f64, k: f64, a: f64, b: f64, c: f64, d: f64) -> Row {
    [r*(a+b+c+d)/4.0, r*(-a+b+c-d)/4.0, r*(-a+b-c+d)/(4.0*k), 0.0]
}
fn emit(row:Row,n:usize){ for x in &row[..n] {print!("{:.15} ",x)}; println!(); }
fn main(){ let p=std::f64::consts::PI; let vw=d(0.05,0.30,2.0,4.0); emit(step(0.0,0.0,0.0,vw[0],vw[1],3.0*p/2.0),3);
let straight=d(0.05,0.30,2.0,2.0); let spin=d(0.05,0.30,-3.0,3.0);
emit(step(0.0,0.0,0.0,straight[0],straight[1],3.0),3);
emit(step(0.0,0.0,0.0,spin[0],spin[1],p/2.0),3);
emit([ack(0.0,0.60,p/6.0),0.60/(p/6.0).tan(),ack(0.2,0.60,p/6.0),0.0],3);
for [x,y,w] in [[1.0,0.0,0.0],[0.0,1.0,0.0],[0.0,0.0,1.0],[0.2,-0.3,0.4]] { let z=wheels(0.05,0.25,x,y,w); emit(z,4); emit(body(0.05,0.25,z[0],z[1],z[2],z[3]),3); } }
