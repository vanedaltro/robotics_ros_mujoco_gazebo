package main

import "fmt"

func run(k, d float64) (x, v, q, w float64) {
    q = .05
    for i := 0; i < 2000; i++ {
        u := k*q + d*w
        v += .001*u
        w += .001*(9.81*q-u)/.5
        x += .001*v
        q += .001*w
    }
    return
}

func main() {
    for _, gain := range [][2]float64{{0, 0}, {18, 3}, {9, 3}} {
        fmt.Println(run(gain[0], gain[1]))
    }
}
