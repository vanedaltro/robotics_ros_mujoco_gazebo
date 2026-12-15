# Bloco 2 · Episódio 06 · Trajetórias

[Artigo, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Rode neste diretório

```sh
python3 trajetoria.py
python3 testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/traj2r
/tmp/traj2r
cc -std=c17 -Wall -Wextra c/main.c -lm -o /tmp/robotica-c && /tmp/robotica-c
c++ -std=c++20 -Wall -Wextra cpp/main.cpp -o /tmp/robotica-cpp && /tmp/robotica-cpp
```

Os exemplos em C e C++ usam o mesmo núcleo numérico em `c/core.h` e têm leitores de CSV próprios.

Python calcula referências em juntas, reta em XY via IK e duração mínima para o segmento de juntas. Go, Rust, C e C++ implementam e conferem os mesmos perfis cúbico e quíntico por meio de perfis.csv. O código Python usa a biblioteca padrão (Python 3.10+).

## Checagem geométrica no MuJoCo

No repositório completo, com o modelo do episódio 1:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install mujoco
python testar.py --mujoco
```

O teste usa mj_forward e compara a posição da ponta para 101 poses de cada caminho. Não mede seguimento, torque, colisões ou controle em tempo real. Não foi executado no Gazebo.

## Regenerar os visuais

```sh
python -m pip install pillow
python assets/gerar_visuais.py
```

O gerador usa fontes DejaVu Sans, e o GIF é uma ilustração analítica, não uma gravação física.

## Captura do MuJoCo

![Braço de dois elos no ponto médio da trajetória retilínea](captura-mujoco.png)

A pose é a referência de cinemática inversa no meio da reta em XY (t = 1 s), não um teste de seguimento de trajetória.

Para reproduzir, instale `mujoco` e `Pillow` e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

