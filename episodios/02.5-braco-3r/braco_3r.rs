type Mat4 = [[f64; 4]; 4];
fn mul(a: Mat4, b: Mat4) -> Mat4 {
    std::array::from_fn(|i| std::array::from_fn(|j| (0..4).map(|k| a[i][k]*b[k][j]).sum()))
}
fn pitch_link(q: f64, length: f64) -> Mat4 {
    let (s,c) = q.sin_cos();
    [[c,0.,-s,length*c],[0.,1.,0.,0.],[s,0.,c,length*s],[0.,0.,0.,1.]]
}
fn main() {
    let q: Vec<f64> = std::env::args().skip(1)
        .map(|x| x.parse::<f64>().expect("ângulo em graus").to_radians()).collect();
    if q.len()!=3 {std::process::exit(2)}
    let (s,c) = q[0].sin_cos();
    let a1 = [[c,-s,0.,0.],[s,c,0.,0.],[0.,0.,1.,0.10],[0.,0.,0.,1.]];
    for [x,y,z,w] in mul(mul(a1,pitch_link(q[1],0.30)),pitch_link(q[2],0.20)) {
        println!("{x:.12} {y:.12} {z:.12} {w:.12}");
    }
}
