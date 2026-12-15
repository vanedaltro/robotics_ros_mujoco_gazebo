use std::f64::consts::PI;
const L: f64 = 0.30;
const M: f64 = 0.30;
const G: f64 = 9.81;
const B: f64 = 0.02;
const DT: f64 = 0.01;
const LIMIT: f64 = 0.60;
fn gravity(q: f64, load: f64) -> f64 {
    G * (M * L / 2.0 + load * L) * q.cos()
}
fn run(name: &str, load: f64, estimate: Option<f64>) {
    let (mut q, mut v) = (-PI / 6.0, 0.0);
    let j = M * L * L / 3.0 + load * L * L;
    let mut saturated = 0;
    for k in 0..=800 {
        let requested = -2.0 * q - 0.25 * v + estimate.map_or(0.0, |m| gravity(q, m));
        let applied = requested.clamp(-LIMIT, LIMIT);
        if k == 800 {
            let deg = q.to_degrees();
            let deg = if deg.abs() < 5e-7 { 0.0 } else { deg };
            println!("{name} {deg:.6} {applied:.6} {saturated}");
            break;
        }
        if requested.abs() > LIMIT { saturated += 1; }
        v += DT * (applied - gravity(q, load) - B * v) / j;
        q += DT * v;
    }
}
fn main() {
    run("pd_sem_carga", 0.0, None);
    run("ff_sem_carga", 0.0, Some(0.0));
    run("ff_40g_nao_prevista", 0.04, Some(0.0));
    run("ff_40g_modelada", 0.04, Some(0.04));
    run("ff_100g_modelada", 0.10, Some(0.10));
}
