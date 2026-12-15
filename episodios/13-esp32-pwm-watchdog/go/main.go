package main

import (
	"fmt"
	"math"
)

type sample struct {
	seq  int
	q, w float64
}
type gate struct {
	last     sample
	received int
}

func (g *gate) accept(t int, s sample) bool {
	if t < g.received || s.seq <= g.last.seq || math.IsNaN(s.q) ||
		math.IsNaN(s.w) || math.Abs(s.q) > 3.2 || math.Abs(s.w) > 20 {
		return false
	}
	g.last, g.received = s, t
	return true
}
func (g *gate) output(t int) (string, float64, int) {
	if g.last.seq == 0 {
		return "espera", 0, 0
	}
	if t < g.received || t-g.received >= 80 {
		return "vencido", 0, 0
	}
	s := g.last
	torque := math.Max(-0.6, math.Min(0.6, -2.2*s.q-0.15*s.w+0.44145*math.Cos(s.q)))
	return "ativo", torque, int(math.Floor(1023*math.Abs(torque)/0.6 + 0.5))
}
func main() {
	g := gate{}
	events := map[int]sample{130: {9, -.50, 0}, 200: {10, math.NaN(), 0}, 260: {11, .25, .20}, 290: {12, -.50, 0}}
	for t := 20; t <= 100; t += 10 {
		events[t] = sample{t/10 - 1, .10, .20}
	}
	fmt.Println("ms,entrada,seq_aceita,estado,torque_nm,duty")
	for t := 0; t <= 420; t += 10 {
		e := "-"
		if s, ok := events[t]; ok {
			if g.accept(t, s) {
				e = "aceito"
			} else {
				e = "rejeitado"
			}
		}
		st, u, d := g.output(t)
		fmt.Printf("%d,%s,%d,%s,%.6f,%d\n", t, e, g.last.seq, st, u, d)
	}
}
