fn main(){
 for i in 1..=2 {let nf=30.0*(0.2*i as f64)/0.6;let nt=30.0-nf;println!("normal,{i},{nf:.6},{nt:.6},{:.6}",0.5*nt);}
 for f in [4,8] {println!("tracao,{f},{}",(f<=6) as u8);}
 for mu in [0.50, 0.25] {let limite=mu*12.;println!("mesmo_pedido,{mu:.2},4,{limite:.6},{}",(4.<=limite) as u8);}
 let (mut x,mut v)=(0.0_f64,0.0_f64);
 for n in 1..=2 { x+=0.1*v;v+=0.1*(1.0-0.5*v);println!("euler,{n},{x:.6},{v:.6}");}
 for mode in 0..5 {
 let (mut x,mut v,mut z)=(0.0_f64,0.0_f64,0.0_f64);
 let (mut sat,mut last)=(0,0);
 for n in 0..2000 {
 let target=if n<200 {3.0}else{1.0}; let e=target-v;
 let raw=[0.1,0.1*e,0.1*e+0.05*target,0.1*e+z,0.1*e+z][mode];
 if raw.abs()>0.100000000001{sat+=1;}
 let u=raw.clamp(-0.1,0.1);
 if mode==3 || (mode==4 && (raw==u || (raw-u)*e<0.0)){z+=0.05*0.01*e;}
 x+=0.01*v;v+=0.01*(10.0*u-0.5*v);
 if n>=200 && (v-1.0).abs()>0.02{last=n+1;}
 }
 println!("controle,{mode},{x:.6},{v:.6},{sat},{last}");
 }
}
