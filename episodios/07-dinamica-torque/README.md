# Bloco 2 · Episódio 07 · Dinâmica, gravidade e torque

[Artigo com a conta à mão, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Rodar neste diretório

```sh
python3 dinamica.py
python3 testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/din2r
/tmp/din2r
cc -std=c17 -Wall -Wextra c/main.c -lm -o /tmp/robotica-c && /tmp/robotica-c
c++ -std=c++20 -Wall -Wextra cpp/main.cpp -o /tmp/robotica-cpp && /tmp/robotica-cpp
```

Os exemplos em C e C++ usam o mesmo núcleo numérico em `c/core.h` e têm leitores de CSV próprios.

Python (3.10+), Go, Rust, C e C++ conferem os mesmos seis casos de casos.csv. Python também avalia a trajetória quíntica do episódio anterior. Ângulos em radianos e torque em N·m nas funções; o CSV dá os ângulos iniciais em graus.

## Conferir com MuJoCo

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install mujoco
python testar.py --mujoco
```

O MJCF usa gravidade em −y e explicita massas e inércias; é um modelo próprio para este episódio. As geometrias são só ilustrativas e não colidem. O teste remove o corpo da carga para modelar o braço descarregado. As 202 amostras não avançam o tempo; não há simulação de seguimento ou de atuadores. Gazebo + ROS 2 não foi executado.

## Regenerar as figuras

```sh
python -m pip install pillow
python assets/gerar_visuais.py
```

O gerador usa DejaVu Sans. As curvas e o GIF são analíticos, sem gravação de hardware.

## Captura do MuJoCo

![Braço no plano vertical com carga de 100 g na ponta](captura-mujoco.png)

O modelo inclui 100 g na ponta. A pose ilustra a alavanca sob gravidade; a imagem não mede torque.

Para reproduzir, instale `mujoco` e `Pillow` e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

