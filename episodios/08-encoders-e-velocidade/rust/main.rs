use std::fs;
const N: i32 = 4096;

fn speed(a: i32, b: i32, dt: f64) -> Result<(i32, f64), &'static str> {
    if !(0..N).contains(&a) || !(0..N).contains(&b) || !dt.is_finite() || dt <= 0.0 {
        return Err("amostra inválida");
    }
    let d = (b - a + N / 2).rem_euclid(N) - N / 2;
    if d == -N / 2 {
        return Err("meia volta ambígua");
    }
    Ok((d, f64::from(d) * 360.0 / f64::from(N) / dt))
}

fn main() {
    let csv = fs::read_to_string("casos.csv").unwrap();
    let mut count = 0;
    for row in csv.lines().skip(1) {
        // O fixture didático não contém aspas nem vírgulas dentro dos campos.
        let r: Vec<&str> = row.split(',').collect();
        let elapsed = (r[3].parse::<f64>().unwrap() - r[1].parse::<f64>().unwrap()) / 1000.0;
        let result = speed(r[2].parse().unwrap(), r[4].parse().unwrap(), elapsed);
        if r[5] == "erro" {
            assert!(result.is_err(), "{}", r[0]);
        } else {
            let (d, v) = result.unwrap();
            assert_eq!(d, r[5].parse::<i32>().unwrap(), "{}", r[0]);
            assert!((v - r[6].parse::<f64>().unwrap()).abs() < 1e-9, "{}", r[0]);
        }
        count += 1;
    }
    println!("Rust: {count} casos");
}
