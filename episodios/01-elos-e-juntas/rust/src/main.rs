const POSES: &str = include_str!("../../poses.csv");

fn main() {
    for linha in POSES.lines().skip(1) {
        let a: Vec<f64> = linha.split(',').map(|s| s.parse().unwrap()).collect();
        let (q1, q2) = (a[0].to_radians(), a[1].to_radians());
        let x = 0.30 * q1.cos() + 0.20 * (q1 + q2).cos();
        let y = 0.30 * q1.sin() + 0.20 * (q1 + q2).sin();
        assert!((x - a[2]).hypot(y - a[3]) < 1e-9, "posição divergente");
        println!("({:+.0}°, {:+.0}°) → ({:+.6}, {:+.6}) m", a[0], a[1], x, y);
    }
}
