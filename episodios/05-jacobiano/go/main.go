// Rode no diretório do episódio: go run go/main.go
package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

type V = [2]float64
type M = [2][2]float64

func fk(q V) V {
	return V{.30*math.Cos(q[0]) + .20*math.Cos(q[0]+q[1]), .30*math.Sin(q[0]) + .20*math.Sin(q[0]+q[1])}
}
func jac(q V) M {
	s, c := math.Sincos(q[0])
	t, u := math.Sincos(q[0] + q[1])
	return M{{-.30*s - .20*t, -.20 * t}, {.30*c + .20*u, .20 * u}}
}
func dls(j M, v V, l float64) V {
	a := j[0][0]*j[0][0] + j[0][1]*j[0][1] + l*l
	b := j[0][0]*j[1][0] + j[0][1]*j[1][1]
	d := j[1][0]*j[1][0] + j[1][1]*j[1][1] + l*l
	k := a*d - b*b
	w := V{(d*v[0] - b*v[1]) / k, (a*v[1] - b*v[0]) / k}
	return V{j[0][0]*w[0] + j[1][0]*w[1], j[0][1]*w[0] + j[1][1]*w[1]}
}
func main() {
	f, e := os.Open("poses.csv")
	if e != nil {
		panic(e)
	}
	defer f.Close()
	r, e := csv.NewReader(f).ReadAll()
	if e != nil {
		panic(e)
	}
	if len(r) < 2 {
		panic("CSV sem casos")
	}
	val := func(x string) float64 {
		a, e := strconv.ParseFloat(x, 64)
		if e != nil {
			panic(e)
		}
		return a * math.Pi / 180
	}
	const h = 1e-6
	worst := 0.
	for _, row := range r[1:] {
		q := V{val(row[0]), val(row[1])}
		J := jac(q)
		for k := 0; k < 2; k++ {
			a, b := q, q
			a[k] += h
			b[k] -= h
			p, m := fk(a), fk(b)
			for i := 0; i < 2; i++ {
				worst = math.Max(worst, math.Abs(J[i][k]-(p[i]-m[i])/(2*h)))
			}
		}
	}
	if worst > 1e-8 {
		panic(worst)
	}
	if math.Hypot(dls(jac(V{}), V{.02, 0}, .03)[0], dls(jac(V{}), V{.02, 0}, .03)[1]) > 1e-12 {
		panic("DLS reto")
	}
	fmt.Printf("Go: %d poses, maior erro %.3e m/rad\n", len(r)-1, worst)
}
