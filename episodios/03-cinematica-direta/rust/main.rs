// Execute do diretório do episódio: rustc --edition=2021 rust/main.rs -o /tmp/fk-2r && /tmp/fk-2r
type Matriz = [[f64; 4]; 4];

fn dh(q: f64, d: f64, a: f64, alpha: f64) -> Matriz {
    let (s, c) = q.sin_cos();
    let (sa, ca) = alpha.sin_cos();
    [[c, -s * ca, s * sa, a * c], [s, c * ca, -c * sa, a * s],
     [0., sa, ca, d], [0., 0., 0., 1.]]
}

fn mult(a: Matriz, b: Matriz) -> Matriz {
    std::array::from_fn(|i| std::array::from_fn(|j| (0..4).map(|k| a[i][k] * b[k][j]).sum()))
}

fn main() {
    let csv = std::fs::read_to_string("poses.csv").expect("execute do diretório do episódio");
    let mut n = 0;
    for line in csv.lines().skip(1).filter(|s| !s.trim().is_empty()) {
        let p: Vec<f64> = line.split(',').map(|v| v.parse().unwrap()).collect();
        let t = mult(dh(p[0].to_radians(), 0., 0.30, 0.), dh(p[1].to_radians(), 0., 0.20, 0.));
        for i in 0..3 {
            assert!((t[i][3] - p[i + 2]).abs() <= 1e-10, "pose {p:?}: eixo {i}");
        }
        n += 1;
    }
    assert!(n > 0, "poses.csv sem casos");
    println!("Rust: {n}/{n} poses");
}
