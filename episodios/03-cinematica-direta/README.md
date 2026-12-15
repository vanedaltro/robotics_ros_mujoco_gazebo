# Episódio 03 · Cinemática direta

[Artigo, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Captura do MuJoCo

![Cinemática direta com o frame do site da ponta](assets/mujoco.png)

À esquerda, juntas em (30°, 60°); à direita, em (0°, 90°). Ambas têm a mesma orientação no plano (90°), mas não a mesma posição. A câmera inclinada mostra os eixos do frame da ponta. O modelo continua planar: a torção DH fora do plano é um teste algébrico separado.

São poses renderizadas pelo MuJoCo após `mj_forward`, sem simular o movimento entre elas. Para gerar novamente as capturas dos episódios 1 a 5, execute da raiz com MuJoCo instalado:

```bash
MUJOCO_GL=egl python scripts/capturar-geometria-mujoco.py
```

## Rodar a partir deste diretório

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install numpy
python cinematica.py
python testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/fk-2r
/tmp/fk-2r
```

As três versões usam [poses.csv](poses.csv). Posições em metros, entradas do CSV em graus, funções trigonométricas em radianos. O teste NumPy inclui ainda uma torção 3D de 90°.

## Conferir posição e orientação no MuJoCo

Com o repositório completo, pois este teste usa o modelo do episódio 1:

```sh
python -m pip install mujoco
python testar.py --mujoco
```

As poses são configuradas pelo nome das juntas. O teste usa tolerância absoluta de 1e−10 m para posição e 1e−10 para cada elemento da matriz de orientação. Para Gymnasium ou o roteiro Gazebo + ROS 2 veja o [episódio 1](../01-elos-e-juntas/README.md). Este teste não executa Gazebo.

## Regenerar os visuais

```sh
python -m pip install pillow
python assets/gerar_visuais.py
python assets/gerar_dh_3d.py
```

O script usa as fontes DejaVu Sans regular e bold. O GIF dura 8,4 s e mostra cinemática analítica, sem renderização de um simulador.

O segundo gerador projeta os quatro passos do DH clássico em 3D e destaca as células da matriz em cada etapa.


## Experimente em C e C++

A partir da pasta deste episódio, compare cinemática direta com matrizes 4×4 e um caso Denavit–Hartenberg com torção fora do plano. As duas versões usam o mesmo cabeçalho com as equações (`geometria.h`) e os mesmos casos de referência; cada uma tem um programa executável próprio.

```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o /tmp/robo-03-c
/tmp/robo-03-c
c++ -std=c++17 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o /tmp/robo-03-cpp
/tmp/robo-03-cpp
```

Estes exemplos não precisam de MuJoCo ou Gazebo. A simulação, quando disponível no episódio, é um teste separado.
