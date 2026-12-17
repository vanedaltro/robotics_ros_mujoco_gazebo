package main
import ("fmt"; "math")
type Row [4]float64
func d(r, b, l, h float64) Row {
    return Row{r*(l+h)/2, r*(h-l)/b, 0, 0}
}
func ack(v, L, d float64) float64 {
    return v*math.Tan(d)/L
}
func step(x, y, t, v, w, dt float64) Row {
    a := w*dt/2; s := 1.0; if a != 0 { s = math.Sin(a)/a }
    return Row{x+v*dt*s*math.Cos(t+a), y+v*dt*s*math.Sin(t+a), t+2*a, 0}
}
func wheels(r, k, x, y, w float64) Row {
    return Row{(x-y-k*w)/r, (x+y+k*w)/r, (x+y-k*w)/r, (x-y+k*w)/r}
}
func body(r, k, a, b, c, d float64) Row {
    return Row{r*(a+b+c+d)/4, r*(-a+b+c-d)/4, r*(-a+b-c+d)/(4*k), 0}
}
func emit(row Row,n int){ for _,x:=range row[:n] {fmt.Printf("%.15g ",x)}; fmt.Println() }
func main(){p:=math.Pi; vw:=d(.05,.30,2,4); emit(step(0,0,0,vw[0],vw[1],3*p/2),3)
straight,spin:=d(.05,.30,2,2),d(.05,.30,-3,3); emit(step(0,0,0,straight[0],straight[1],3),3); emit(step(0,0,0,spin[0],spin[1],p/2),3)
emit(Row{ack(0,.60,p/6),.60/math.Tan(p/6),ack(.2,.60,p/6)},3)
for _,q:=range [][3]float64{{1,0,0},{0,1,0},{0,0,1},{.2,-.3,.4}} { z:=wheels(.05,.25,q[0],q[1],q[2]); emit(z,4); emit(body(.05,.25,z[0],z[1],z[2],z[3]),3) }}
