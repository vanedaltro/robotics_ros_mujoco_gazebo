package main

import (
	"fmt"
	"math"
)

const (
	l1      = .30
	l2      = .20
	dt      = .01
	inertia = .009
	damping = .02
)

func step(q, w, u float64) (float64, float64) {
	next := (1-dt*damping/inertia)*w + dt/inertia*u
	return q + dt*next, next
}
func fk(a, b float64) (float64, float64) {
	return l1*math.Cos(a) + l2*math.Cos(a+b), l1*math.Sin(a) + l2*math.Sin(a+b)
}
func err(da, db float64) float64 {
	a, b := math.Pi/6, -math.Pi/3
	x, y := fk(a, b)
	xe, ye := fk(a+da, b+db)
	xp := x - y*da - l2*math.Sin(a+b)*db
	yp := y + x*da + l2*math.Cos(a+b)*db
	return 1000 * math.Hypot(xe-xp, ye-yp)
}
func main() {
	a, _ := step(0, .6, 0)
	b, _ := step(0, -.6, 0)
	fmt.Printf("%.9f %.9f %.9f %.9f\n", a*180/math.Pi, b*180/math.Pi, err(.01, -.005), err(.6, -.3))
}
