// Rode no diretório do episódio: go run go/main.go
package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

const l1 = .30
const l2 = .20
const eps = 1e-12

func inversa(x, y float64) (out [][2]float64) {
	c := (x*x + y*y - l1*l1 - l2*l2) / (2 * l1 * l2)
	if math.IsNaN(c) || c < -1-eps || c > 1+eps {
		return
	}
	if math.Abs(1-math.Abs(c)) <= eps {
		c = math.Copysign(1, c)
	}
	s := math.Sqrt(math.Max(0, 1-c*c))
	ss := []float64{s}
	if s != 0 {
		ss = append(ss, -s)
	}
	for _, v := range ss {
		q := math.Atan2(y, x) - math.Atan2(l2*v, l1+l2*c)
		out = append(out, [2]float64{math.Atan2(math.Sin(q), math.Cos(q)), math.Atan2(v, c)})
	}
	return
}
func main() {
	f, e := os.Open("alvos.csv")
	if e != nil {
		panic(e)
	}
	defer f.Close()
	rs, e := csv.NewReader(f).ReadAll()
	if e != nil {
		panic(e)
	}
	if len(rs) < 2 {
		panic("CSV sem casos")
	}
	val := func(s string) float64 {
		v, e := strconv.ParseFloat(s, 64)
		if e != nil {
			panic(e)
		}
		return v
	}
	for _, r := range rs[1:] {
		x, y := val(r[1]), val(r[2])
		sol := inversa(x, y)
		if len(sol) != int(val(r[3])) {
			panic(r)
		}
		for _, q := range sol {
			xx := l1*math.Cos(q[0]) + l2*math.Cos(q[0]+q[1])
			yy := l1*math.Sin(q[0]) + l2*math.Sin(q[0]+q[1])
			if math.Hypot(xx-x, yy-y) > 1e-10 {
				panic(r)
			}
		}
	}
	fmt.Printf("Go: %d alvos e ida-e-volta\n", len(rs)-1)
}
