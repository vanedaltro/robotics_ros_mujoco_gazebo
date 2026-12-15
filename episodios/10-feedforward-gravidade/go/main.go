package main

import (
	"fmt"
	"math"
)

const L, M, G, B = .30, .30, 9.81, .02
const dt, limit = .01, .60

func gravity(q, load float64) float64 { return G * (M*L/2 + load*L) * math.Cos(q) }
func run(name string, load, estimated float64, useFF bool) {
	q, v := -math.Pi/6, 0.
	j := M*L*L/3 + load*L*L
	saturated, applied := 0, 0.
	for k := 0; k <= 800; k++ {
		requested := -2*q - .25*v
		if useFF {
			requested += gravity(q, estimated)
		}
		applied = math.Max(-limit, math.Min(limit, requested))
		if k == 800 {
			break
		}
		if math.Abs(requested) > limit {
			saturated++
		}
		v += dt * (applied - gravity(q, load) - B*v) / j
		q += dt * v
	}
	deg := q * 180 / math.Pi
	if math.Abs(deg) < 5e-7 {
		deg = 0
	}
	fmt.Printf("%s %.6f %.6f %d\n", name, deg, applied, saturated)
}
func main() {
	run("pd_sem_carga", 0, 0, false)
	run("ff_sem_carga", 0, 0, true)
	run("ff_40g_nao_prevista", .04, 0, true)
	run("ff_40g_modelada", .04, .04, true)
	run("ff_100g_modelada", .10, .10, true)
}
