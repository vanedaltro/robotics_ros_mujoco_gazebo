package main

import (
	"fmt"
	"math"
	"os"
	"strconv"
)

type ponto struct{ x, z float64 }

var pB, pC, pD, pE = ponto{-0.016, -0.039}, ponto{-0.028, -0.039}, ponto{-0.025, -0.014}, ponto{0, -0.081}

func (p ponto) menos(q ponto) ponto { return ponto{p.x - q.x, p.z - q.z} }
func (p ponto) tamanho() float64    { return math.Hypot(p.x, p.z) }
func (p ponto) girar(a float64) ponto {
	s, c := math.Sincos(a)
	return ponto{p.x*c + p.z*s, -p.x*s + p.z*c}
}
func angulo(a, d ponto) float64 { return math.Atan2(a.z*d.x-a.x*d.z, a.x*d.x+a.z*d.z) }

func main() {
	if len(os.Args) != 2 {
		os.Exit(2)
	}
	q, err := strconv.ParseFloat(os.Args[1], 64)
	if err != nil {
		os.Exit(2)
	}
	b := pB.girar(q)
	v := pD.menos(b)
	bc, cd, d := pC.menos(pB).tamanho(), pC.menos(pD).tamanho(), v.tamanho()
	aoLongo := (bc*bc - cd*cd + d*d) / (2 * d)
	h2 := bc*bc - aoLongo*aoLongo
	if h2 < 0 {
		fmt.Fprintln(os.Stderr, "o laço não fecha")
		os.Exit(1)
	}
	h := math.Sqrt(h2)
	c := ponto{b.x + (aoLongo*v.x-h*v.z)/d, b.z + (aoLongo*v.z+h*v.x)/d}
	canela := angulo(pC.menos(pB), c.menos(b))
	e := pE.menos(pB).girar(canela)
	fmt.Printf("%.12f,%.12f,%.12f,%.12f\n", canela, angulo(pC.menos(pD), c.menos(pD)), b.x+e.x, b.z+e.z)
}
