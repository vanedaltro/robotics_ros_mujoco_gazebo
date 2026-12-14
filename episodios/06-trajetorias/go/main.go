// Rode no diretório do episódio: go run go/main.go
package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

func escala(t, T float64, p string) [3]float64 {
	if T <= 0 || math.IsNaN(t) || math.IsInf(t, 0) || math.IsNaN(T) || math.IsInf(T, 0) || (p != "cubico" && p != "quintico") {
		panic("tempo ou perfil inválido")
	}
	if t < 0 {
		return [3]float64{}
	}
	if t > T {
		return [3]float64{1, 0, 0}
	}
	u := t / T
	v := 1 - u
	if p == "cubico" {
		return [3]float64{u * u * (3 - 2*u), 6 * u * v / T, (6 - 12*u) / (T * T)}
	}
	return [3]float64{u * u * u * (10 + u*(-15+6*u)), 30 * u * u * v * v / T, 60 * u * v * (1 - 2*u) / (T * T)}
}

func main() {
	f, e := os.Open("perfis.csv")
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
		val := escala(num(r[1]), num(r[2]), r[0])
		for k, x := range val {
			if math.Abs(x-num(r[k+3])) > 1e-10 {
				panic(r)
			}
		}
	}
	fmt.Printf("Go: %d/%d amostras de escala\n", len(rs)-1, len(rs)-1)
}
