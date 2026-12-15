package main

import (
	"fmt"
	"math"
)

const dt, limit = 0.01, 0.60
const inertia = .30 * .30 * .30 / 3
const grav = .30 * 9.81 * .30 / 2

func run(anti bool) {
	q, v, integral := -math.Pi/6, 0., 0.
	maxQ, lastOut, saturated, torque := q, 0, 0, 0.
	for k := 1; k <= 800; k++ {
		e := -q
		base, change := 2*e-.25*v, 10*e*dt
		proposed := base + integral + change
		if !anti || !((proposed > limit && change > 0) || (proposed < -limit && change < 0)) {
			integral += change
		}
		requested := base + integral
		torque = math.Max(-limit, math.Min(limit, requested))
		if math.Abs(requested) > limit {
			saturated++
		}
		v += dt * (torque - grav*math.Cos(q) - .02*v) / inertia
		q += dt * v
		maxQ = math.Max(maxQ, q)
		if math.Abs(q) > .60*math.Pi/180 {
			lastOut = k
		}
	}
	label := "pid"
	if anti {
		label = "anti-windup"
	}
	settle := float64(lastOut+1) * dt
	if lastOut == 800 {
		settle = math.Inf(1)
	}
	fmt.Printf("%s %.6f %.2f %d %.6f\n", label, maxQ*180/math.Pi, settle, saturated, torque)
}
func main() { run(false); run(true) }
