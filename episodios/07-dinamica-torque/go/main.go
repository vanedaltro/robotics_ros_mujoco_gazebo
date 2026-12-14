// Rode no episódio: go run go/main.go
package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

type V = [2]float64

func torque(q, dq, ddq V, p float64) V {
	const l1, l2, m1, m2 = .30, .20, .30, .20
	const r1, r2 = l1 / 2, l2 / 2
	const i1, i2 = m1 * l1 * l1 / 12, m2 * l2 * l2 / 12
	k := m1*r1*r1 + i1 + (m2+p)*l1*l1
	d := m2*r2*r2 + i2 + p*(l2*l2+.4*.01*.01)
	h := l1 * (m2*r2 + p*l2)
	s, c := math.Sincos(q[1])
	f := h * s
	o := h * c
	g2 := 9.81 * (m2*r2 + p*l2) * math.Cos(q[0]+q[1])
	g1 := g2 + 9.81*(m1*r1+(m2+p)*l1)*math.Cos(q[0])
	u, v := dq[0], dq[1]
	return V{(k+d+2*o)*ddq[0] + (d+o)*ddq[1] - f*(2*u*v+v*v) + g1, (d+o)*ddq[0] + d*ddq[1] + f*u*u + g2}
}
func main() {
	f, e := os.Open("casos.csv")
	if e != nil {
		panic(e)
	}
	defer f.Close()
	rs, e := csv.NewReader(f).ReadAll()
	if e != nil {
		panic(e)
	}
	if len(rs) < 2 {
		panic("CSV vazio")
	}
	num := func(s string) float64 {
		v, e := strconv.ParseFloat(s, 64)
		if e != nil {
			panic(e)
		}
		return v
	}
	for _, r := range rs[1:] {
		t := torque(V{num(r[1]) * math.Pi / 180, num(r[2]) * math.Pi / 180}, V{num(r[3]), num(r[4])}, V{num(r[5]), num(r[6])}, num(r[7]))
		if math.Hypot(t[0]-num(r[8]), t[1]-num(r[9])) > 1e-10 {
			panic(r)
		}
	}
	fmt.Printf("Go: %d/%d casos de referência\n", len(rs)-1, len(rs)-1)
}
