type Ponto = (f64, f64);
const B: Ponto = (-0.016, -0.039);
const C: Ponto = (-0.028, -0.039);
const D: Ponto = (-0.025, -0.014);
const E: Ponto = (0.0, -0.081);

fn menos(p: Ponto, q: Ponto) -> Ponto { (p.0 - q.0, p.1 - q.1) }
fn tamanho(p: Ponto) -> f64 { p.0.hypot(p.1) }
fn girar(a: f64, p: Ponto) -> Ponto { (p.0 * a.cos() + p.1 * a.sin(), -p.0 * a.sin() + p.1 * a.cos()) }
fn angulo(a: Ponto, d: Ponto) -> f64 { (a.1 * d.0 - a.0 * d.1).atan2(a.0 * d.0 + a.1 * d.1) }

fn perna(q: f64) -> Option<[f64; 4]> {
    let b = girar(q, B);
    let v = menos(D, b);
    let (bc, cd, d) = (tamanho(menos(C, B)), tamanho(menos(C, D)), tamanho(v));
    let ao_longo = (bc * bc - cd * cd + d * d) / (2.0 * d);
    let h2 = bc * bc - ao_longo * ao_longo;
    if h2 < 0.0 { return None; }
    let h = h2.sqrt();
    let c = (b.0 + (ao_longo * v.0 - h * v.1) / d, b.1 + (ao_longo * v.1 + h * v.0) / d);
    let canela = angulo(menos(C, B), menos(c, b));
    let e = girar(canela, menos(E, B));
    Some([canela, angulo(menos(C, D), menos(c, D)), b.0 + e.0, b.1 + e.1])
}

fn main() {
    let q = std::env::args().nth(1).and_then(|t| t.parse().ok()).unwrap_or_else(|| std::process::exit(2));
    match perna(q) {
        Some([a, b, x, z]) => println!("{a:.12},{b:.12},{x:.12},{z:.12}"),
        None => { eprintln!("o laço não fecha"); std::process::exit(1) }
    }
}
