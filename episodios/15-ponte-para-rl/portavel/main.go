package main

import (
	"bufio"
	"fmt"
	"math"
	"os"
	"strings"
)

func flag(x bool) int {
	if x {
		return 1
	}
	return 0
}

func main() {
	in := bufio.NewScanner(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	for in.Scan() {
		line := in.Text()
		if strings.TrimSpace(line) == "" {
			continue
		}
		var q, w, ref, a float64
		var prev, step int
		n, err := fmt.Sscan(line, &q, &w, &ref, &a, &prev, &step)
		if err != nil || n != 6 || len(strings.Fields(line)) != 6 {
			panic("esperava seis campos")
		}
		e := q - ref
		pi := float64(math.Pi)
		dwell := 0
		if math.Abs(e) <= pi/90 && math.Abs(w) <= 0.20 {
			dwell = prev + 1
		}
		fail := math.Abs(q) > pi/3
		success := dwell >= 15 && !fail
		terminated := success || fail
		truncated := step >= 200 && !terminated
		r := -(e*e + 0.03*w*w + 0.04*a*a) + 2*float64(flag(success)) - 2*float64(flag(fail))
		fmt.Fprintf(out, "%.12f %d %d %d %d %d\n", r, dwell, flag(success), flag(fail), flag(terminated), flag(truncated))
	}
	if err := in.Err(); err != nil {
		panic(err)
	}
}
