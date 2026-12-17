package main

import (
	"fmt"
	"math"
	"os"
	"strconv"
)

func invalid() {
	fmt.Fprintln(os.Stderr, "uso: ackermann v delta_rad t (|delta| <= pi/3, t >= 0)")
	os.Exit(2)
}

func main() {
	const L, b, r = .60, .30, .05
	if len(os.Args) != 4 {
		invalid()
	}
	var p [3]float64
	for i, s := range os.Args[1:] {
		a, err := strconv.ParseFloat(s, 64)
		if err != nil || math.IsInf(a, 0) || math.IsNaN(a) {
			invalid()
		}
		p[i] = a
	}
	v, d, t := p[0], p[1], p[2]
	if math.Abs(d) > math.Pi/3 || t < 0 {
		invalid()
	}
	k := math.Tan(d) / L
	w, f := v*k, L*k
	a, z, h := 1-b*k/2, 1+b*k/2, w*t/2
	s := v * t
	if h != 0 {
		s *= math.Sin(h) / h
	}
	fmt.Printf("%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g\n",
		k, w, math.Atan2(f, a), math.Atan2(f, z), v*a/r, v*z/r,
		v*math.Hypot(a, f)/r, v*math.Hypot(z, f)/r, s*math.Cos(h), s*math.Sin(h), 2*h)
}
