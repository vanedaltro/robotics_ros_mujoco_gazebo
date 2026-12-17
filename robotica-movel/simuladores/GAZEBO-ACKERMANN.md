# Ackermann no Gazebo Harmonic

Modelo provisório, ainda não executado. Raio de roda de 5 cm, entre-eixos de 60 cm, bitola de 30 cm. Direção nas duas rodas dianteiras e tração nas duas traseiras. O plugin [AckermannSteering](https://gazebosim.org/api/sim/8/classgz_1_1sim_1_1systems_1_1AckermannSteering.html) recebe a velocidade e atua nas juntas das rodas sem escrever a pose do chassi.

```sh
gz sdf -k ackermann.sdf
gz sim -r ackermann.sdf
```

Em outro terminal, publique `gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.2} angular: {z: 0.19245}'`. Leia a pose mundial de `base_ackermann` em `gz topic -e -t /world/ackermann/pose/info`. Use o relógio da simulação para cronometrar, e compare a posição do centro do eixo traseiro, não a odometria interna do plugin. O alvo ideal para 3 segundos é (0,5672; 0,1684) m e 33,08°; isso não é um resultado medido.
