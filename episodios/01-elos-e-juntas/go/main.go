package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

func main() {
	path := "../poses.csv"
	if len(os.Args) == 2 {
		path = os.Args[1]
	}
	f, err := os.Open(path)
	if err != nil {
		panic(err)
	}
	defer f.Close()
	rows, err := csv.NewReader(f).ReadAll()
	if err != nil {
		panic(err)
	}
	if len(rows) < 2 {
		panic("fixture vazio")
	}
	for _, row := range rows[1:] {
		var a [4]float64
		for i := range a {
			a[i], err = strconv.ParseFloat(row[i], 64)
			if err != nil {
				panic(err)
			}
		}
		q1, q2 := a[0]*math.Pi/180, a[1]*math.Pi/180
		x, y := .30*math.Cos(q1)+.20*math.Cos(q1+q2), .30*math.Sin(q1)+.20*math.Sin(q1+q2)
		if !(math.Hypot(x-a[2], y-a[3]) < 1e-9) {
			panic("posição divergente")
		}
		fmt.Printf("(%+.0f°, %+.0f°) → (%+.6f, %+.6f) m\n", a[0], a[1], x, y)
	}
}
