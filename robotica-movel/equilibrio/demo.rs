fn run(k: f64, d: f64) -> [f64; 4] {
    let (mut x, mut v, mut q, mut w) = (0., 0., 0.05, 0.);
    for _ in 0..2000 {
        let u = k*q+d*w;
        v += 0.001*u;
        w += 0.001*(9.81*q-u)/0.5;
        x += 0.001*v;
        q += 0.001*w;
    }
    [x,v,q,w]
}
fn main() {
    for [k,d] in [[0.,0.],[18.,3.],[9.,3.]] {
        let [x,v,q,w] = run(k,d);
        println!("{x:.16} {v:.16} {q:.16} {w:.16}");
    }
}
