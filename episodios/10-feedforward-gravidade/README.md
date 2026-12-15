# Robótica do Zero · 10 · Feedforward de gravidade

O mesmo braço do episódio 9 recebe um modelo de gravidade. Testamos o efeito de conhecer a massa correta e de exceder o limite do motor.

- [Artigo com fórmulas e contas à mão](artigo.md)
- [Post preparado para o LinkedIn](post-linkedin.md)
- [GIF](figuras/braco-feedforward.gif) · [Diagrama de torques](figuras/limite-de-torque.png) · [Gráfico](figuras/respostas.png)

## Rodar o laboratório

A referência analítica não depende de pacotes externos:

    python3 feedforward.py
    python3 -m unittest -v
    go run go/main.go
    rustc rust/main.rs -o /tmp/ff-rust && /tmp/ff-rust
    cc -std=c99 -Wall -Wextra -Werror c/main.c -lm -o /tmp/ff-c && /tmp/ff-c
    sh check.sh
    python3 feedforward.py --csv > dados.csv

O script de conferência executa cinco testes e compara as saídas de Python 3.10+, Go, Rust e C. As colunas da saída são: caso, ângulo ao final de 8 s (graus), torque de comando limitado ao final (N·m), e intervalos saturados dos 800 passos. O CSV registra o comando calculado **naquele estado** para o próximo intervalo. A última linha contém um diagnóstico, não um intervalo extra.

    pd_sem_carga          -12.353781  0.431228    7
    ff_sem_carga            0.000000  0.441450   11
    ff_40g_nao_prevista     -3.366610  0.558205   26
    ff_40g_modelada         0.000000  0.559170   29
    ff_100g_modelada      -35.328715  0.600000  800

## Simuladores

    python3 -m pip install 'mujoco==4.1.0' 'gymnasium==1.4.0'
    python3 lab_mujoco.py
    python3 lab_gymnasium.py
    python3 -m pip install pillow
    python3 gerar_figuras.py

O render das figuras requer DejaVu Sans. O teste MuJoCo é sem interface gráfica. O ambiente Gymnasium usa a dinâmica analítica; não envolve treino. Para Gazebo + ROS 2, veja o roteiro de tópicos e simulação no [episódio 9](../09-pid-anti-windup/gazebo-ros2.md): mantenha uma única fonte de torque, ajuste o centro de massa e a inércia no SDF e use tempo simulado. Não executei essa integração nem testei hardware neste capítulo.

### Núcleo portátil em C e C++20

Além dos exemplos em Python, Go e Rust, compare a mesma lógica com [C](c/main.c)
e [C++20](cpp/main.cpp). Na pasta do episódio, use os compiladores padrão:

```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o /tmp/robotica-c
c++ -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o /tmp/robotica-cpp
```

Para executar as verificações portáteis sem abrir simuladores, rode:

```sh
PORTABLE_ONLY=1 ./check.sh
```

Após compilar, execute `/tmp/robotica-c` ou `/tmp/robotica-cpp` sem argumentos.

## Captura do MuJoCo

![Braço com a pose final da compensação da gravidade](captura-mujoco.png)

Final do cenário com carga de 40 g modelada no feedforward. O simulador representa a carga pela massa e inércia do elo; ela não é desenhada como uma peça separada.

Para reproduzir, instale `mujoco` e `Pillow` e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

