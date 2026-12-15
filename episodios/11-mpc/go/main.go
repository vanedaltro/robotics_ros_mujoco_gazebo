package main

import (
	"fmt"
	"math"
)

const (
	g         = .44145
	limit     = 2 * math.Pi / 180
	target    = 1.5 * math.Pi / 180
	maxTorque = .60
)

func local(q, w, u, h float64) (float64, float64) { w += h * (u - .02*w) / .009; return q + h*w, w }
func clamp(x float64) float64                     { return math.Max(-maxTorque, math.Min(maxTorque, x)) }
func deg(x float64) float64                       { return x * 180 / math.Pi }
func sq(x float64) float64                        { return x * x }

type plan struct{ cost, a, b, q1, q2 float64 }

func hand(q, w float64) plan {
	best := plan{cost: math.Inf(1)}
	for _, a := range []float64{-.15, 0, .15, .18} {
		for _, b := range []float64{-.15, 0, .15, .18} {
			if math.Max(math.Abs(g+a), math.Abs(g+b)) > maxTorque {
				continue
			}
			q1, w1 := local(q, w, a, .04)
			q2, w2 := local(q1, w1, b, .04)
			if math.Max(math.Abs(q1), math.Abs(q2)) > limit {
				continue
			}
			cost := sq(deg(q1)-1.5) + sq(deg(q2)-1.5) + 2*(a*a+b*b) + sq(.04*deg(w2))
			if cost < best.cost {
				best = plan{cost, a, b, q1, q2}
			}
		}
	}
	return best
}
func step(q, w float64) (float64, bool) {
	moves := []float64{-.30, -.15, -.075, 0, .075, .15}
	best := math.Inf(1)
	first := 0.
	for _, a := range moves {
		for _, b := range moves {
			for _, c := range moves {
				p, v, cost, ok := q, w, 0., true
				for _, u := range []float64{a, b, c} {
					for k := 0; k < 5; k++ {
						p, v = local(p, v, u, .01)
						cost += sq(p-target) + .003*u*u
						if math.Abs(p) > limit {
							ok = false
						}
					}
				}
				cost += .025 * v * v
				if ok && cost < best {
					best = cost
					first = a
				}
			}
		}
	}
	if math.IsInf(best, 1) {
		return clamp(g - 2*q - .25*w), true
	}
	return g + first, false
}
func main() {
	a := hand(0, 0)
	b := hand(a.q1, .1)
	fmt.Printf("%.9f %.9f %.9f %.9f %.9f %.9f %.9f %.9f\n", a.cost, a.a, a.b, deg(a.q1), deg(a.q2), b.cost, b.a, b.b)
	for _, imp := range []float64{0, .8, -.8} {
		q, w, viol, fallback := -math.Pi/180, 0., 0, 0
		for k := 0; k < 100; k++ {
			if k == 30 {
				w += imp
			}
			u, bad := step(q, w)
			if bad {
				fallback++
			}
			q, w = local(q, w, u-g*math.Cos(q), .01)
			if math.Abs(q) > limit {
				viol++
			}
		}
		fmt.Printf("%d %d\n", viol, fallback)
	}
}
