type Matriz = [[f64;3];3];
fn elo(q: f64,l: f64) -> Matriz {
    let (s,c)=q.sin_cos();
    [[c,-s,l*c],[s,c,l*s],[0.,0.,1.]]
}
fn mult(a: Matriz,b: Matriz)->Matriz {
    std::array::from_fn(|i|std::array::from_fn(|j|(0..3).map(|k| a[i][k]*b[k][j]).sum()))
}
fn main() {
    let dados=include_str!("../../01-elos-e-juntas/poses.csv");
    assert_eq!(dados.lines().skip(1).count(),5);
    for linha in dados.lines().skip(1) {
        let v:Vec<f64>=linha.split(',').map(|x|x.parse().unwrap()).collect();
        let t=mult(elo(v[0].to_radians(),0.30),elo(v[1].to_radians(),0.20));
        assert!((t[0][2]-v[2]).hypot(t[1][2]-v[3])<1e-12,"{linha}");
    }
    println!("5 poses conferidas");
}
