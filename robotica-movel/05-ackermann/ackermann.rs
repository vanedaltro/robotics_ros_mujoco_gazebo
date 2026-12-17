use std::{env, f64::consts::PI, process};

fn fail() -> ! {
    eprintln!("uso: ackermann v delta_rad t (|delta| <= pi/3, t >= 0)");
    process::exit(2)
}

fn main() {
    let p: Vec<f64> = env::args()
        .skip(1)
        .map(|s| match s.parse::<f64>() {
            Ok(x) if x.is_finite() => x,
            _ => fail(),
        })
        .collect();
    let [v, d, t] = p[..] else { fail() };
    if d.abs() > PI / 3.0 || t < 0.0 { fail() }
    let (l, b, r) = (0.60, 0.30, 0.05);
    let k = d.tan() / l;
    let (w, f) = (v*k, l*k);
    let (a, z, h) = (1.0-b*k/2.0, 1.0+b*k/2.0, w*t/2.0);
    let s = v*t*if h == 0.0 { 1.0 } else { h.sin()/h };
    let x = [k,w,f.atan2(a),f.atan2(z),v*a/r,v*z/r,
        v*a.hypot(f)/r,v*z.hypot(f)/r,s*h.cos(),s*h.sin(),2.0*h];
    println!("{}", x.map(|v| format!("{v:.17e}")).join(","));
}
