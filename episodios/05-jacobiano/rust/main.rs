// Rode no diretório do episódio: rustc --edition=2021 rust/main.rs -o /tmp/jac2r && /tmp/jac2r
type V = [f64; 2];
type M = [V; 2];

fn fk([q1, q2]: V) -> V {
    [0.30*q1.cos()+0.20*(q1+q2).cos(),0.30*q1.sin()+0.20*(q1+q2).sin()]
}

fn jac([q1,q2]: V) -> M {
    let (s,c)=q1.sin_cos();
    let (t,u)=(q1+q2).sin_cos();
    [[-0.30*s-0.20*t,-0.20*t],[0.30*c+0.20*u,0.20*u]]
}

fn dls([[j00,j01],[j10,j11]]: M,[x,y]: V,l: f64) -> V {
    let a=j00*j00+j01*j01+l*l;
    let b=j00*j10+j01*j11;
    let d=j10*j10+j11*j11+l*l;
    let k=a*d-b*b;
    let w0=(d*x-b*y)/k;
    let w1=(a*y-b*x)/k;
    [j00*w0+j10*w1,j01*w0+j11*w1]
}

fn main() {
    let csv=std::fs::read_to_string("poses.csv").expect("execute no diretório do episódio");
    let (mut n,mut worst)=(0,0.0_f64);
    let h=1e-6;
    for row in csv.lines().skip(1).filter(|x|!x.trim().is_empty()) {
        let (x,y)=row.split_once(',').unwrap();
        let q=[x.parse::<f64>().unwrap().to_radians(),y.parse::<f64>().unwrap().to_radians()];
        let j=jac(q);
        for k in 0..2 {
            let (mut a,mut b)=(q,q);
            a[k]+=h;b[k]-=h;
            let (p,m)=(fk(a),fk(b));
            for i in 0..2 {worst=worst.max((j[i][k]-(p[i]-m[i])/(2.*h)).abs());}
        }
        n+=1;
    }
    assert!(n>0 && worst<=1e-8);
    let v=dls(jac([0.,0.]),[0.02,0.],0.03);
    assert!(v[0].hypot(v[1])<=1e-12);
    println!("Rust: {n} poses, maior erro {worst:.3e} m/rad");
}
