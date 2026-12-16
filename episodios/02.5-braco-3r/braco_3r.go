package main

import (
	"fmt"
	"math"
	"os"
	"strconv"
)

type mat4 [4][4]float64
func mul(a, b mat4) (out mat4) {
	for i := range out {
		for j := range out[i] {
			for k := range b { out[i][j] += a[i][k]*b[k][j] }
		}
	}
	return
}
func pitchLink(q, length float64) mat4 {
	s,c := math.Sincos(q)
	return mat4{{c,0,-s,length*c},{0,1,0,0},{s,0,c,length*s},{0,0,0,1}}
}
func main() {
	if len(os.Args) != 4 {os.Exit(2)}
	var q [3]float64
	for i, arg := range os.Args[1:] {
		deg,err := strconv.ParseFloat(arg,64)
		if err != nil {fmt.Fprintln(os.Stderr,err);os.Exit(2)}
		q[i] = deg*math.Pi/180
	}
	s,c := math.Sincos(q[0])
	a1 := mat4{{c,-s,0,0},{s,c,0,0},{0,0,1,.10},{0,0,0,1}}
	for _, row := range mul(mul(a1,pitchLink(q[1],.30)),pitchLink(q[2],.20)) {
		fmt.Printf("%.12f %.12f %.12f %.12f\n",row[0],row[1],row[2],row[3])
	}
}
