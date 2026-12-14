package main

import ("encoding/csv"; "fmt"; "math"; "os"; "strconv")

type matriz [3][3]float64

func elo(q,l float64) matriz {
 c,s:=math.Cos(q),math.Sin(q)
 return matriz{{c,-s,l*c},{s,c,l*s},{0,0,1}}
}

func mult(a,b matriz) (m matriz) {
 for i:=0;i<3;i++ {for j:=0;j<3;j++ {for k:=0;k<3;k++ {m[i][j]+=a[i][k]*b[k][j]}}}
 return
}

func main() {
 f,e:=os.Open("../01-elos-e-juntas/poses.csv");if e!=nil{panic(e)};defer f.Close()
 r,e:=csv.NewReader(f).ReadAll();if e!=nil{panic(e)}
 if len(r)!=6 {panic("fixture inválido")}
 for _,row:=range r[1:] {
   var v [4]float64
   for i:=range v {v[i],e=strconv.ParseFloat(row[i],64);if e!=nil{panic(e)}}
   t:=mult(elo(v[0]*math.Pi/180,.30),elo(v[1]*math.Pi/180,.20))
   if !(math.Hypot(t[0][2]-v[2], t[1][2]-v[3])<1e-12) {panic(row)}
 }
 fmt.Println("5 poses conferidas")
}
