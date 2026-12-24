package main
import ("fmt";"math")
func main(){
 for i:=1;i<=2;i++{nf:=30*(.2*float64(i))/.6;nt:=30-nf;fmt.Printf("normal,%d,%.6f,%.6f,%.6f\n",i,nf,nt,.5*nt)}
 for _,f:=range []int{4,8}{ok:=0;if f<=6{ok=1};fmt.Printf("tracao,%d,%d\n",f,ok)}
 for _,mu:=range []float64{.50,.25}{limite:=mu*12;ok:=0;if 4<=limite{ok=1};fmt.Printf("mesmo_pedido,%.2f,4,%.6f,%d\n",mu,limite,ok)}
 x,v:=0.,0.
 for n:=1;n<=2;n++{x+=.1*v;v+=.1*(1-.5*v);fmt.Printf("euler,%d,%.6f,%.6f\n",n,x,v)}
 for mode:=0;mode<5;mode++{
 x,v,z:=0.,0.,0.;sat,last:=0,0
 for n:=0;n<2000;n++{
 ref:=1.;if n<200{ref=3}
 e:=ref-v
 raw:=[]float64{.1,.1*e,.1*e+.05*ref,.1*e+z,.1*e+z}[mode]
 if math.Abs(raw)>.100000000001{sat++}
 u:=math.Max(-.1,math.Min(.1,raw))
 if mode==3 || (mode==4 && (raw==u || (raw-u)*e<0)){z+=.05*.01*e}
 x+=.01*v;v+=.01*(10*u-.5*v)
 if n>=200 && math.Abs(v-1)>.02{last=n+1}
 }
 fmt.Printf("controle,%d,%.6f,%.6f,%d,%d\n",mode,x,v,sat,last)
 }
}
