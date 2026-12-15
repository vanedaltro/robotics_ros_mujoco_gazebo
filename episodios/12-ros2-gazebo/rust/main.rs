use std::io::{self,BufRead};
fn main(){
    let (mut last, mut received, mut q, mut w)=(0_i64,0_i64,0_f64,0_f64);
    for line in io::stdin().lock().lines() {
        let line=line.expect("linha CSV");
        let v:Vec<_>=line.split(',').collect();
        assert_eq!(v.len(),5);
        let wall:i64=v[0].parse().unwrap();
        let sim:i64=v[1].parse().unwrap();
        let mut accepted="-";
        if !v[2].is_empty(){
            let stamp:i64=v[2].parse().unwrap();
            let qs:f64=v[3].parse().unwrap();
            let ws:f64=v[4].parse().unwrap();
            accepted="drop";
            if stamp>0 && stamp<=sim && stamp>last && qs.is_finite() && ws.is_finite() {
                (last,received,q,w)=(stamp,wall,qs,ws);
                accepted="ok";
            }
        }
        let (state,eff)=if last==0 {("waiting",0.)}
        else if sim<last || wall<received {("clock_reset",0.)}
        else if sim-last>=80 || wall-received>=80 {("stale",0.)}
        else {("tracking",(0.44145*q.cos()-2.*q-0.25*w).clamp(-0.60,0.60))};
        println!("{wall},{accepted},{state},{eff:.9}");
    }
}
