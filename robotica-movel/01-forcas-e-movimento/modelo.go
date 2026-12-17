package main

import (
	"fmt"
	"math"
)

func main() {
	const m, r, j, t, te, td = 1.2, .05, .001, 1., .05, .05
	for _, extra := range []float64{0, 2} {
	massa := m + extra + 2*j/(r*r)
	a := (te + td) / (r * massa)
	for _, b := range []float64{0, 1} {
		k := b / massa
		z := k * t
		x, v := a*t*t/2, 1.0*a*t
		if k != 0 {
			e := math.Expm1(-z)
			f := z + e
			if z < 1e-4 {
				f = z * z * (.5 - z/6 + z*z/24)
			}
			x, v = a*f/(k*k), -a*e/k
		}
		fmt.Printf("%.9f,%.9f\n", x, v)
	}
    }
}
