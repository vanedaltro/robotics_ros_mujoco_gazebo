// Execute do diretório do episódio: go run go/main.go
package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

type Matriz [4][4]float64

func dh(q, d, a, alpha float64) Matriz {
	s, c := math.Sincos(q)
	sa, ca := math.Sincos(alpha)
	return Matriz{{c, -s * ca, s * sa, a * c}, {s, c * ca, -c * sa, a * s}, {0, sa, ca, d}, {0, 0, 0, 1}}
}

func mult(a, b Matriz) (out Matriz) {
	for i := range out {
		for j := range out[i] {
			for k := range a[i] {
				out[i][j] += a[i][k] * b[k][j]
			}
		}
	}
	return
}

func main() {
	f, err := os.Open("poses.csv")
	if err != nil {
		panic(err)
	}
	defer f.Close()
	rows, err := csv.NewReader(f).ReadAll()
	if err != nil {
		panic(err)
	}
	if len(rows) < 2 {
		panic("poses.csv sem casos")
	}
	for _, row := range rows[1:] {
		var p [5]float64
		for i := range p {
			p[i], err = strconv.ParseFloat(row[i], 64)
			if err != nil {
				panic(err)
			}
		}
		T := mult(dh(p[0]*math.Pi/180, 0, .30, 0), dh(p[1]*math.Pi/180, 0, .20, 0))
		for i := 0; i < 3; i++ {
			if math.Abs(T[i][3]-p[i+2]) > 1e-10 {
				panic(fmt.Sprintf("pose %v: eixo %d", p, i))
			}
		}
	}
	fmt.Printf("Go: %d/%d poses\n", len(rows)-1, len(rows)-1)
}
