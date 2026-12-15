package main

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"strconv"
)

func main() {
	if len(os.Args) != 2 {
		panic("informe fixture.csv")
	}
	f, e := os.Open(os.Args[1])
	if e != nil {
		panic(e)
	}
	defer f.Close()
	rows, e := csv.NewReader(f).ReadAll()
	if e != nil {
		panic(e)
	}
	fmt.Println("group,case,controller,rmse_deg,late_error_deg,sat_pct,success")
	for _, row := range rows[1:] {
		if len(row) != 15 {
			panic("linha inválida")
		}
		val := func(i int) float64 {
			v, e := strconv.ParseFloat(row[i], 64)
			if e != nil {
				panic(e)
			}
			return v
		}
		m, d, fr, a, delay := val(3), val(4), val(5), val(6), int(val(7))
		b, n, p, q0, kp, kd, ff := val(8), val(9), val(10), val(11), val(12), val(13), val(14)
		const steps = 220
		if delay < 0 || delay >= steps {
			panic("atraso inválido")
		}
		var q, w [steps + 1]float64
		q[0] = q0
		sse, late, lastMax, sat := 0., 0., 0., 0.
		for k := 0; k < steps; k++ {
			j := k - delay
			if j < 0 {
				j = 0
			}
			r := -.16
			if k < 110 {
				r = .24
			}
			qm := q[j] + b + n*math.Sin(.37*float64(k)+p)
			u := math.Max(-.6, math.Min(.6, kp*(r-qm)-kd*w[j]+.44145*ff*math.Cos(qm)))
			err := (q[k] - r) * (180 / math.Pi)
			sse += err * err
			if math.Abs(u) >= .6-1e-12 {
				sat++
			}
			if k >= steps-30 {
				late += math.Abs(err)
				lastMax = math.Max(lastMax, math.Abs(err))
			}
			w[k+1] = w[k] + .01*(a*u-(.44145+m*9.81*.30)*math.Cos(q[k])-d*w[k]-fr*math.Tanh(w[k]/.04))/(.009+m*.30*.30)
			q[k+1] = q[k] + .01*w[k+1]
		}
		ok := 0
		if lastMax <= 5 {
			ok = 1
		}
		fmt.Printf("%s,%s,%s,%.8f,%.8f,%.8f,%d\n", row[0], row[1], row[2], math.Sqrt(sse/steps), late/30, 100*sat/steps, ok)
	}
}
