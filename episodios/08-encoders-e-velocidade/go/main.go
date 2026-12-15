package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

const n = 4096

func speed(a, b int, dt float64) (int, float64, error) {
	if a < 0 || a >= n || b < 0 || b >= n || dt <= 0 || math.IsNaN(dt) || math.IsInf(dt, 0) {
		return 0, 0, fmt.Errorf("amostra inválida")
	}
	d := ((b-a+n/2)%n+n)%n - n/2
	if d == -n/2 {
		return 0, 0, fmt.Errorf("meia volta ambígua")
	}
	return d, float64(d) * 360 / n / dt, nil
}
func intOf(s string) int {
	v, e := strconv.Atoi(s)
	if e != nil {
		panic(e)
	}
	return v
}
func floatOf(s string) float64 {
	v, e := strconv.ParseFloat(s, 64)
	if e != nil {
		panic(e)
	}
	return v
}
func main() {
	f, e := os.Open("casos.csv")
	if e != nil {
		panic(e)
	}
	defer f.Close()
	rows, e := csv.NewReader(f).ReadAll()
	if e != nil {
		panic(e)
	}
	for _, r := range rows[1:] {
		d, v, e := speed(intOf(r[2]), intOf(r[4]), (floatOf(r[3])-floatOf(r[1]))/1000)
		if r[5] == "erro" {
			if e == nil {
				panic(r[0])
			}
			continue
		}
		if e != nil || d != intOf(r[5]) || math.Abs(v-floatOf(r[6])) > 1e-9 {
			panic(r[0])
		}
	}
	fmt.Printf("Go: %d casos\n", len(rows)-1)
}
