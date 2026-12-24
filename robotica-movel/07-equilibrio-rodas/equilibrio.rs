type Estado = [f64; 4];
const AD: [Estado; 4] = [
    [1., 0.01, 0., 0.],
    [0., 1., 0., 0.],
    [0., 0., 1.0009811604039902, 0.010003270320802],
    [0., 0., 0.1962641636941349, 1.0009811604039902],
];
const BD: Estado = [0.00005, 0.01, -0.00010001635106932748, -0.020006540641603971];
const K: Estado = [
    -4.148307177226197, -5.840857851153263,
    -45.06178999466296, -10.110966246156034,
];
fn dot(a: &Estado, b: &Estado) -> f64 {
    a.iter().zip(b).map(|(aa, bb)| aa * bb).sum()
}
fn main() {
    println!("caso,k,t_s,x_m,v_m_s,theta_rad,omega_rad_s,u_m_s2,saturou");
    for caso in ["sem_controle", "pd", "lqr"] {
        let mut s: Estado = [0., 0., 0.05, 0.];
        for k in 0..=500 {
            print!("{caso},{k},{:.2},{:.12},{:.12},{:.12},{:.12},", 
                   0.01 * f64::from(k), s[0], s[1], s[2], s[3]);
            if k == 500 || s[2].abs() >= std::f64::consts::PI / 12. {
                println!(",");
                break;
            }
            let raw = match caso {
                "pd" => 18. * s[2] + 3. * s[3],
                "lqr" => -dot(&K, &s),
                _ => 0.,
            };
            let u = raw.clamp(-2., 2.);
            println!("{u:.12},{}", u8::from(u != raw));
            s = std::array::from_fn(|i| dot(&AD[i], &s) + BD[i] * u);
        }
    }
}
