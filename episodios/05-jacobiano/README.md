# Episódio 05 · Jacobiano, singularidades e IK numérica

[Artigo, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Captura do MuJoCo

![Braço esticado e braço dobrado no MuJoCo](assets/mujoco.png)

À esquerda, (0°, 0°): o braço está esticado, e uma variação pequena dos ângulos não gera deslocamento radial em primeira ordem. À direita, (30°, 60°): a postura não é singular.

São poses renderizadas pelo MuJoCo após `mj_forward`, sem simular o movimento entre elas. Para gerar novamente as capturas dos episódios 1 a 5, execute da raiz com MuJoCo instalado:

```bash
MUJOCO_GL=egl python scripts/capturar-geometria-mujoco.py
```

## Execute a partir deste diretório

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install numpy
python jacobiano.py
python testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/jac2r
/tmp/jac2r
```

As três versões usam [poses.csv](poses.csv), desenvolvem o Jacobiano 2×2, verificam as derivadas com diferenças finitas centrais e incluem um passo amortecido. A IK iterativa e a comparação de estratégias estão no Python.

## Conferir com o MuJoCo

Use o repositório completo, pois o teste lê o XML do episódio 1:
```sh
python -m pip install mujoco
python testar.py --mujoco
```

O teste compara apenas a parte translacional nos eixos x e y de mj_jacSite. Não avalia controle, limites físicos de velocidade ou integração Gazebo.

## Regenerar as figuras

```sh
python -m pip install pillow
python assets/gerar_visuais.py
```

As figuras usam as fontes DejaVu Sans. O GIF usa a geometria de J, não um vídeo de simulação.


## Experimente em C e C++

A partir da pasta deste episódio, compare o Jacobiano, diferenças finitas, singularidade e mínimos quadrados amortecidos. As duas versões usam o mesmo cabeçalho com as equações (`geometria.h`) e os mesmos casos de referência; cada uma tem um programa executável próprio.

```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o /tmp/robo-05-c
/tmp/robo-05-c
c++ -std=c++17 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o /tmp/robo-05-cpp
/tmp/robo-05-cpp
```

Estes exemplos não precisam de MuJoCo ou Gazebo. A simulação, quando disponível no episódio, é um teste separado.
