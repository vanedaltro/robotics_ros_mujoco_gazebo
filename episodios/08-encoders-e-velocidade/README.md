# Episódio 8 · Encoders, ruído e velocidade

[Artigo, diagramas e GIF](artigo.md) · [Texto do post](post-linkedin.md)

## Rode os mesmos dez casos em cinco linguagens

Na pasta do episódio:

```sh
python3 testar.py
go run go/main.go
rustc rust/main.rs -o /tmp/robotica-ep8
/tmp/robotica-ep8
cc -std=c17 -Wall -Wextra c/main.c -lm -o /tmp/robotica-c && /tmp/robotica-c
c++ -std=c++20 -Wall -Wextra cpp/main.cpp -o /tmp/robotica-cpp && /tmp/robotica-cpp
```

Os exemplos em C e C++ usam o mesmo núcleo numérico em `c/core.h` e têm leitores de CSV próprios.

## Laboratório com sensores simulados

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install 'mujoco==4.1.0' 'gymnasium==1.4.0' numpy
python laboratorio.py
```

O laboratório roda sem janela gráfica. Ele usa estados prescritos, mede erro de estimativa no fim da janela e não verifica controle em malha fechada. As duas figuras podem ser regeneradas com `python -m pip install Pillow` e `python desenhar.py`. O desenho amplia o movimento angular.

## Captura do MuJoCo

![Braço do laboratório de encoder no passo 40](captura-mujoco.png)

Quadro em t = 0,40 s do ambiente de referência prescrita. O ruído e a quantização afetam a leitura do encoder, não a geometria que aparece na imagem.

Para reproduzir, instale `mujoco` e `Pillow` (e `gymnasium` para este ambiente) e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

