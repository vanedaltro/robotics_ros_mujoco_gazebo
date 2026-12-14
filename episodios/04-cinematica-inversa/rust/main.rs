// Rode do episódio: rustc --edition=2021 rust/main.rs -o /tmp/ik2r && /tmp/ik2r
const L1: f64 = 0.30;
const L2: f64 = 0.20;
const EPS: f64 = 1e-12;

fn inversa(x: f64, y: f64) -> Vec<[f64; 2]> {
    let mut c = (x*x + y*y - L1*L1 - L2*L2) / (2.*L1*L2);
    if !(-1.-EPS..=1.+EPS).contains(&c) {return vec![];}
    if (1.-c.abs()).abs() <= EPS {c = 1_f64.copysign(c);}
    let s = (1.-c*c).max(0.).sqrt();
    let possiveis = [s, -s];
    possiveis[..if s == 0. {1} else {2}].iter().map(|&v| {
        let q = y.atan2(x) - (L2*v).atan2(L1+L2*c);
        [q.sin().atan2(q.cos()), v.atan2(c)]
    }).collect()
}

fn main() {
    let csv = std::fs::read_to_string("alvos.csv").expect("execute no diretório do episódio");
    let mut n = 0;
    for row in csv.lines().skip(1).filter(|s|!s.trim().is_empty()) {
        let r: Vec<_> = row.split(',').collect();
        let x: f64 = r[1].parse().unwrap();
        let y: f64 = r[2].parse().unwrap();
        let expected: usize = r[3].parse().unwrap();
        let ans = inversa(x, y);
        assert_eq!(ans.len(), expected, "{row}");
        for [q1,q2] in ans {
            let dx = L1*q1.cos()+L2*(q1+q2).cos()-x;
            let dy = L1*q1.sin()+L2*(q1+q2).sin()-y;
            assert!(dx.hypot(dy) <= 1e-10,"{row}");
        }
        n+=1;
    }
    assert!(n>0);
    println!("Rust: {n} alvos e ida-e-volta");
}
