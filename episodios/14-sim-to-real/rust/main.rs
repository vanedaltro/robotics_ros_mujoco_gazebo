use std::{env, fs, f64::consts::PI};
fn main(){
    let input=fs::read_to_string(env::args().nth(1).expect("informe fixture.csv")).unwrap();
    println!("group,case,controller,rmse_deg,late_error_deg,sat_pct,success");
    for line in input.lines().skip(1){
        let row:Vec<_>=line.split(',').collect();
        assert_eq!(row.len(),15);
        let v=|i:usize| row[i].parse::<f64>().unwrap();
        let (m,d,fr,a,delay)=(v(3),v(4),v(5),v(6),row[7].parse::<usize>().unwrap());
        let (b,n,p,q0,kp,kd,ff)=(v(8),v(9),v(10),v(11),v(12),v(13),v(14));
        const STEPS:usize=220;
        assert!(delay<STEPS);
        let(mut q,mut w)=([0.;STEPS+1],[0.;STEPS+1]);
        q[0]=q0;
        let (mut sse,mut late,mut last_max,mut sat)=(0.,0.,0_f64,0.);
        for k in 0..STEPS{
            let j=k.saturating_sub(delay);
            let r=if k<110 {0.24}else{-0.16};
            let qm=q[j]+b+n*(0.37*k as f64+p).sin();
            let u=(kp*(r-qm)-kd*w[j]+0.44145*ff*qm.cos()).clamp(-0.6,0.6);
            let err=(q[k]-r)*(180./PI);
            sse+=err*err;
            if u.abs()>=0.6-1e-12{sat+=1.;}
            if k>=STEPS-30{late+=err.abs();last_max=last_max.max(err.abs());}
            w[k+1]=w[k]+0.01*(a*u-(0.44145+m*9.81*0.30)*q[k].cos()-d*w[k]-fr*(w[k]/0.04).tanh())/(0.009+m*0.30*0.30);
            q[k+1]=q[k]+0.01*w[k+1];
        }
        println!("{},{},{},{:.8},{:.8},{:.8},{}",row[0],row[1],row[2],(sse/STEPS as f64).sqrt(),late/30.,100.*sat/STEPS as f64,u8::from(last_max<=5.));
    }
}
