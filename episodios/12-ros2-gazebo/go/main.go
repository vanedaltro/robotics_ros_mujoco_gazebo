package main

import (
	"encoding/csv"
	"fmt"
	"io"
	"log"
	"math"
	"os"
	"strconv"
)

func i64(s string) int64 {
	n, e := strconv.ParseInt(s, 10, 64)
	if e != nil {
		log.Fatal(e)
	}
	return n
}
func f64(s string) float64 {
	n, e := strconv.ParseFloat(s, 64)
	if e != nil {
		log.Fatal(e)
	}
	return n
}
func main() {
	r := csv.NewReader(os.Stdin)
	var last, received int64
	var q, w float64
	for {
		row, err := r.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			log.Fatal(err)
		}
		if len(row) != 5 {
			log.Fatal("fixture must have five columns")
		}
		wall, sim := i64(row[0]), i64(row[1])
		accepted := "-"
		if row[2] != "" {
			stamp, qs, ws := i64(row[2]), f64(row[3]), f64(row[4])
			accepted = "drop"
			if stamp > 0 && stamp <= sim && stamp > last && !math.IsNaN(qs) && !math.IsNaN(ws) && !math.IsInf(qs, 0) && !math.IsInf(ws, 0) {
				last, received, q, w = stamp, wall, qs, ws
				accepted = "ok"
			}
		}
		state, eff := "tracking", 0.
		switch {
		case last == 0:
			state = "waiting"
		case sim < last || wall < received:
			state = "clock_reset"
		case sim-last >= 80 || wall-received >= 80:
			state = "stale"
		default:
			eff = math.Max(-.60, math.Min(.60, .44145*math.Cos(q)-2*q-.25*w))
		}
		fmt.Printf("%d,%s,%s,%.9f\n", wall, accepted, state, eff)
	}
}
