# Robótica do Zero · 09 · PID e anti-windup

O braço parte de −30° e deve parar na horizontal. Dois controladores com os mesmos ganhos recebem o mesmo limite de torque. Apenas um protege o integrador quando o motor satura.

- [Artigo completo, equações e cálculo à mão](artigo.md)
- [Post preparado para LinkedIn](post-linkedin.md)
- [GIF de 49 quadros](figuras/braco-pid.gif) · [Capa](figuras/capa.png) · [Diagrama](figuras/fluxo-pid.png) · [Gráfico](figuras/resultado.png)
- [Integração sugerida Gazebo + ROS 2](gazebo-ros2.md), não executada neste laboratório

## Rodar

Python, Go, Rust, C e C++, sem bibliotecas externas para o modelo analítico:

    python3 pid.py
    python3 -m unittest -v
    go run go/main.go
    rustc rust/main.rs -o /tmp/pid-rust && /tmp/pid-rust
    cc -std=c99 -Wall -Wextra -Werror c/main.c -o /tmp/pid-c -lm && /tmp/pid-c
    c++ -std=c++20 -Wall -Wextra cpp/main.cpp -o /tmp/pid-cpp && /tmp/pid-cpp
    sh check.sh

O script roda cinco testes e compara as saídas das cinco linguagens. A saída tem, nesta ordem, modo, ultrapassagem em graus, tempo de acomodação em segundos, número de intervalos saturados e torque final em N·m:

    pid 7.532136 1.12 14 0.441450
    anti-windup 3.161805 0.83 7 0.441450

A acomodação é a primeira amostra a partir da qual as amostras restantes ficam a até ±0,60° do alvo, até 8 s. A saída CSV tem os estados ao **final** do intervalo e os comandos usados **durante** o intervalo.

    python3 pid.py --csv > dados.csv
    python3 -m pip install 'mujoco==4.1.0' 'gymnasium==1.4.0'
    python3 lab_mujoco.py
    python3 lab_gymnasium.py
    python3 -m pip install pillow
    python3 gerar_figuras.py

Para gerar as figuras, o Pillow precisa encontrar DejaVu Sans (no Linux, geralmente o pacote fonts-dejavu-core). MuJoCo roda sem janela; as 1.600 transições em Gymnasium usam a dinâmica analítica, não o MuJoCo. Em ambos os casos o controlador lê o estado ideal, sem ruído. Não há validação em hardware.

## Captura do MuJoCo

![Braço de um elo com PID anti-windup em t = 0,40 s](captura-mujoco.png)

Quadro do teste em malha fechada com anti-windup (t = 0,40 s), antes da acomodação. A saturação é medida pelo código, não pela imagem.

Para reproduzir, instale `mujoco` e `Pillow` e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

