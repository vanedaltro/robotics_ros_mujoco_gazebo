use std::f64::consts::PI;
const DT: f64 = 0.01;
const LIMIT: f64 = 0.60;
const INERTIA: f64 = 0.30 * 0.30 * 0.30 / 3.0;
const GRAV: f64 = 0.30 * 9.81 * 0.30 / 2.0;
fn run(anti: bool) {
    let (mut q, mut v, mut integral) = (-PI/6.0, 0.0, 0.0);
    let (mut max_q, mut last_out, mut saturated, mut torque) = (q, 0, 0, 0.0);
    for k in 1..=800 {
        let e = -q;
        let base = 2.0 * e - 0.25 * v;
        let change = 10.0 * e * DT;
        let proposed = base + integral + change;
        if !(anti && ((proposed > LIMIT && change > 0.0) || (proposed < -LIMIT && change < 0.0))) {
            integral += change;
        }
        let requested = base + integral;
        torque = requested.clamp(-LIMIT, LIMIT);
        if requested.abs() > LIMIT { saturated += 1; }
        v += DT * (torque - GRAV * q.cos() - 0.02 * v) / INERTIA;
        q += DT * v;
        max_q = max_q.max(q);
        if q.abs() > 0.60_f64.to_radians() { last_out = k; }
    }
    let settle = if last_out == 800 { f64::INFINITY } else { f64::from(last_out+1)*DT };
    let label = if anti { "anti-windup" } else { "pid" };
    println!("{label} {:.6} {settle:.2} {saturated} {torque:.6}", max_q.to_degrees());
}
fn main() { run(false); run(true); }
