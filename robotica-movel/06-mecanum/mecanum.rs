use std::{env, process};

fn fail() -> ! {
    eprintln!("uso: mecanum inverse|forward|limit r k argumentos (valores finitos)");
    process::exit(2)
}

fn inverse(r: f64, k: f64, x: f64, y: f64, w: f64) -> [f64; 4] {
    let z = k * w;
    [(x-y-z)/r,(x+y+z)/r,(x+y-z)/r,(x-y+z)/r]
}

fn forward(r: f64, k: f64, q: &[f64]) -> [f64; 4] {
    let [a,b,c,d] = *q else { unreachable!() };
    [r*(a+b+c+d)/4.0,r*(-a+b+c-d)/4.0,r*(-a+b-c+d)/(4.0*k),(a+b-c-d)/4.0]
}

fn main() {
    let mut args = env::args().skip(1);
    let mode = args.next().unwrap_or_else(|| fail());
    let v: Vec<f64> = args.map(|t| t.parse::<f64>().ok().filter(|x|x.is_finite()).unwrap_or_else(||fail())).collect();
    if v.len() < 2 || v[0] <= 0.0 || v[1] <= 0.0 { fail() }
    let (r,k)=(v[0],v[1]);
    let out: Vec<f64> = match (mode.as_str(), &v[2..]) {
        ("inverse",[x,y,w])=>inverse(r,k,*x,*y,*w).to_vec(),
        ("forward",q) if q.len()==4=>forward(r,k,q).to_vec(),
        ("limit",[cap,x,y,w]) if *cap>=0.0=>{
            let q=inverse(r,k,*x,*y,*w);
            let peak=q.iter().map(|a|a.abs()).fold(0.0,f64::max);
            let s=if peak>*cap {*cap/peak} else {1.0};
            let common=q.map(|a|s*a);
            let cut=q.map(|a|a.clamp(-*cap,*cap));
            let mut out=vec![s];
            out.extend(common);
            out.extend(cut);
            out.extend(forward(r,k,&common));
            out.extend(forward(r,k,&cut));
            out
        },
        _=>fail()
    };
    if !out.iter().all(|x|x.is_finite()) {fail()}
    println!("{}",out.iter().map(|x|format!("{x:.17e}")).collect::<Vec<_>>().join(","));
}
