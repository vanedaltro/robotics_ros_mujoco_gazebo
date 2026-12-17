package main

import (
	"fmt"
	"math"
	"os"
	"strconv"
)

func fail() {
	fmt.Fprintln(os.Stderr, "uso: mecanum inverse|forward|limit r k argumentos (valores finitos)")
	os.Exit(2)
}
func inverse(r, k, x, y, w float64) []float64 {
	z := k * w
	return []float64{(x - y - z) / r, (x + y + z) / r, (x + y - z) / r, (x - y + z) / r}
}
func forward(r, k float64, q []float64) []float64 {
	a, b, c, d := q[0], q[1], q[2], q[3]
	return []float64{r * (a + b + c + d) / 4, r * (-a + b + c - d) / 4, r * (-a + b - c + d) / (4 * k), (a + b - c - d) / 4}
}
func finite(a float64) bool { return !math.IsInf(a, 0) && !math.IsNaN(a) }
func main() {
	if len(os.Args) < 4 || len(os.Args) > 8 {
		fail()
	}
	var v, out []float64
	for _, s := range os.Args[2:] {
		n, e := strconv.ParseFloat(s, 64)
		if e != nil || !finite(n) {
			fail()
		}
		v = append(v, n)
	}
	r, k := v[0], v[1]
	if r <= 0 || k <= 0 {
		fail()
	}
	switch {
	case os.Args[1] == "inverse" && len(v) == 5:
		out = inverse(r, k, v[2], v[3], v[4])
	case os.Args[1] == "forward" && len(v) == 6:
		out = forward(r, k, v[2:])
	case os.Args[1] == "limit" && len(v) == 6 && v[2] >= 0:
		cap := v[2]
		q := inverse(r, k, v[3], v[4], v[5])
		peak := 0.0
		for _, a := range q {
			peak = math.Max(peak, math.Abs(a))
		}
		s := 1.0
		if peak > cap {
			s = cap / peak
		}
		var common, cut []float64
		for _, a := range q {
			common = append(common, s*a)
			cut = append(cut, math.Max(-cap, math.Min(cap, a)))
		}
		out = append([]float64{s}, common...)
		out = append(out, cut...)
		out = append(out, forward(r, k, common)...)
		out = append(out, forward(r, k, cut)...)
	default:
		fail()
	}
	for _, a := range out {
		if !finite(a) {
			fail()
		}
	}
	for i, a := range out {
		if i != 0 {
			fmt.Print(",")
		}
		fmt.Printf("%.17g", a)
	}
	fmt.Println()
}
