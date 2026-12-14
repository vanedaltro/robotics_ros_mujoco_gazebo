// Rode no episódio: rustc --edition=2021 rust/main.rs -o /tmp/din2r && /tmp/din2r
type V=[f64;2];
fn torque([a,b]: V,[u,v]: V,[aa,bb]: V,p: f64)->V {
    let (l1,l2,m1,m2)=(0.30,0.20,0.30,0.20);
    let (r1,r2)=(l1/2.,l2/2.);
    let (i1,i2)=(m1*l1*l1/12.,m2*l2*l2/12.);
    let k=m1*r1*r1+i1+(m2+p)*l1*l1;
    let d=m2*r2*r2+i2+p*(l2*l2+0.4*0.01*0.01);
    let h=l1*(m2*r2+p*l2);
    let (s,c)=b.sin_cos();
    let (f,o)=(h*s,h*c);
    let g2=9.81*(m2*r2+p*l2)*(a+b).cos();
    let g1=g2+9.81*(m1*r1+(m2+p)*l1)*a.cos();
    [(k+d+2.*o)*aa+(d+o)*bb-f*(2.*u*v+v*v)+g1,(d+o)*aa+d*bb+f*u*u+g2]
}
fn main(){
    let csv=std::fs::read_to_string("casos.csv").expect("execute no diretório do episódio");
    let mut n=0;
    for row in csv.lines().skip(1).filter(|x|!x.trim().is_empty()){
        let col:Vec<_>=row.split(',').collect();
        let num=|i:usize|col[i].parse::<f64>().unwrap();
        let t=torque([num(1).to_radians(),num(2).to_radians()],[num(3),num(4)],[num(5),num(6)],num(7));
        assert!((t[0]-num(8)).hypot(t[1]-num(9))<1e-10,"{row}");
        n+=1;
    }
    assert!(n>0);
    println!("Rust: {n}/{n} casos de referência");
}
