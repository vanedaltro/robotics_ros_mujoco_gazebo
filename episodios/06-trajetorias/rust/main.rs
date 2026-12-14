// Rode do episódio: rustc --edition=2021 rust/main.rs -o /tmp/traj2r && /tmp/traj2r
fn escala(t: f64, total: f64, perfil: &str) -> [f64; 3] {
    assert!(t.is_finite() && total.is_finite() && total > 0. && matches!(perfil, "cubico" | "quintico"));
    if t < 0. { return [0.; 3]; }
    if t > total { return [1., 0., 0.]; }
    let u = t / total;
    let v = 1. - u;
    if perfil == "cubico" {
        return [u*u*(3.-2.*u), 6.*u*v/total, (6.-12.*u)/(total*total)];
    }
    [u.powi(3)*(10.+u*(-15.+6.*u)), 30.*u*u*v*v/total, 60.*u*v*(1.-2.*u)/(total*total)]
}

fn main() {
    let csv = std::fs::read_to_string("perfis.csv").expect("execute no diretório do episódio");
    let mut n=0;
    for row in csv.lines().skip(1).filter(|x|!x.trim().is_empty()) {
        let col: Vec<_> = row.split(',').collect();
        let num = |i: usize| col[i].parse::<f64>().unwrap();
        for (i,v) in escala(num(1), num(2), col[0]).iter().enumerate() {
            assert!((v-num(i+3)).abs() <= 1e-10, "{row}");
        }
        n+=1;
    }
    assert!(n>0);
    println!("Rust: {n}/{n} amostras de escala");
}
