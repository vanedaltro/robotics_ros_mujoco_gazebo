use std::f64::consts::PI;

fn step(q: f64, w: f64, u: f64) -> (f64, f64) {
    let (dt, inertia, damping) = (0.01, 0.009, 0.02);
    let next = (1.0 - dt * damping / inertia) * w + dt / inertia * u;
    (q + dt * next, next)
}
fn fk(a: f64, b: f64) -> (f64, f64) {
    (0.3 * a.cos() + 0.2 * (a + b).cos(), 0.3 * a.sin() + 0.2 * (a + b).sin())
}
fn err(da: f64, db: f64) -> f64 {
    let (a, b) = (PI / 6.0, -PI / 3.0);
    let (x, y) = fk(a, b);
    let (xe, ye) = fk(a + da, b + db);
    let xp = x - y * da - 0.2 * (a + b).sin() * db;
    let yp = y + x * da + 0.2 * (a + b).cos() * db;
    1000.0 * (xe - xp).hypot(ye - yp)
}
fn main() {
    let (a, _) = step(0.0, 0.6, 0.0);
    let (b, _) = step(0.0, -0.6, 0.0);
    println!("{:.9} {:.9} {:.9} {:.9}", a.to_degrees(), b.to_degrees(), err(0.01,-0.005), err(0.6,-0.3));
}
