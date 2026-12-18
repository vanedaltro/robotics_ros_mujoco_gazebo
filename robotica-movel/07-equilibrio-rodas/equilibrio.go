package main

import (
	"fmt"
	"math"
)

type estado [4]float64

var ad = [4]estado{
	{1, 0.01, 0, 0}, {0, 1, 0, 0},
	{0, 0, 1.0009811604039902, 0.010003270320802},
	{0, 0, 0.1962641636941349, 1.0009811604039902},
}
var bd = estado{0.00005, 0.01, -0.00010001635106932748, -0.020006540641603971}
var ganho = estado{-4.148307177226197, -5.840857851153263, -45.06178999466296, -10.110966246156034}

func dot(a, b estado) float64 {
	var value float64
	for i := range a {
		value += a[i] * b[i]
	}
	return value
}

func main() {
	fmt.Println("caso,k,t_s,x_m,v_m_s,theta_rad,omega_rad_s,u_m_s2,saturou")
	for _, caso := range []string{"sem_controle", "pd", "lqr"} {
		s := estado{0, 0, 0.05, 0}
		for k := 0; k <= 500; k++ {
			fmt.Printf("%s,%d,%.2f,%.12f,%.12f,%.12f,%.12f,", caso, k, 0.01*float64(k), s[0], s[1], s[2], s[3])
			if k == 500 || math.Abs(s[2]) >= math.Pi/12 {
				fmt.Println(",")
				break
			}
			var raw float64
			switch caso {
			case "pd":
				raw = 18*s[2] + 3*s[3]
			case "lqr":
				raw = -dot(ganho, s)
			}
			u := math.Max(-2, math.Min(raw, 2))
			clip := 0
			if u != raw {
				clip = 1
			}
			fmt.Printf("%.12f,%d\n", u, clip)
			var next estado
			for i := range s {
				next[i] = dot(ad[i], s) + bd[i]*u
			}
			s = next
		}
	}
}
