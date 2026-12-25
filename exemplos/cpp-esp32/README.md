# Controle de motor em C++ no ESP32

O programa do capítulo [9.11 · Várias tarefas](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robo-real/cpp-tarefas/): encoder por interrupção, PID a 100 Hz em uma tarefa própria, pedidos e relatos por caixa de correio, máquina de estados e watchdog.

## Testar no computador, sem placa

```bash
g++ -std=c++20 -Wall -Wextra teste.cpp -o teste
./teste
```

O PID segue 36,8 rad/s, aguenta a troca de carga em 1,2 s e tranca a falha quando o encoder some em 2,4 s.

## Gravar no ESP32

Gravar **substitui** o programa que está na placa.

```bash
pio run -d placa -t upload
pio device monitor -d placa
```

| Pino | Ligação |
|---|---|
| 32, 33 | fios A e B do encoder, em 3,3 V |
| 25 | força da ponte H, PWM de 20 kHz |
| 26 | sentido da ponte H |

No monitor: `v 20` gira a 20 rad/s, `p` para e `r` rearma depois de uma falha.

O programa **compila** para o ESP32, e a conta passa no teste do computador. Ele ainda não rodou com um motor de verdade. Comece com a roda no ar e a corrente da fonte limitada. Mude `RAD_POR_CONTAGEM` para o seu encoder.
