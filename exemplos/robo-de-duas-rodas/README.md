# Robô de duas rodas com ESP32

O programa do projeto [10.7 · Monte o seu robô de verdade](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/projetos/projeto-robo-de-verdade/): PI de velocidade em cada roda, odometria, três missões, máquina de estados e proteção contra encoder solto, fio trocado, bateria fraca e botão de emergência.

Leia antes o capítulo [9.22 · Bateria, fusível e botão](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robo-real/bateria-e-seguranca/).

## Testar no computador, sem placa

```bash
g++ -std=c++20 -Wall -Wextra teste.cpp -o teste
./teste
```

O teste calibra um robô simulado, faz o quadrado e provoca cada defeito. Ele para com erro se algum resultado sair do esperado.

| Arquivo | O que faz |
|---|---|
| `placa/src/robo.hpp` | odometria, missão, defeitos e controle. Não depende da placa |
| `placa/src/main.cpp` | pinos, encoders, PWM, tensões, botão e tarefas |
| `placa/src/pid.hpp`, `maquina.hpp` | iguais aos de `../cpp-esp32` |
| `teste.cpp` | o robô simulado e os testes |

## Gravar no ESP32

Gravar **substitui** o programa que está na placa. Solte antes o fio de 5 V do regulador: uma fonte de cada vez.

```bash
pio run -d placa -t upload
pio device monitor -d placa
```

Os pinos estão no começo do `main.cpp`. As medidas do robô entram em `Robo robo({...})`, em metros.

No botão: um aperto faz a reta de 2 m, dois fazem dez voltas, três fazem o quadrado. Andando, um aperto para. Em falha, um aperto rearma, e o robô continua parado.

O programa **compila** para o ESP32 e passa no teste do computador. Ele ainda não rodou em um robô montado. Comece com as rodas no ar.
