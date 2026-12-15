# Episódio 04 · Cinemática inversa

[Artigo com cálculo à mão, diagramas e GIF](artigo.md) · [Rascunho de post](post-linkedin.md)

## Execute deste diretório

```sh
python3 inversa.py 0.2598076211353316 0.35
python3 testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/ik2r
/tmp/ik2r
```

As três versões leem [alvos.csv](alvos.csv). Python também demonstra o filtro de limites. As entradas são metros; as funções usam radianos; o CLI mostra graus. Use Python 3.10 ou mais recente (zip com strict).

## Checar no MuJoCo

Com o repositório completo, já que o teste usa o XML do episódio 1:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install mujoco
python testar.py --mujoco
```

O modelo é posicionado nos ângulos encontrados e avaliado com mj_forward. O teste mede distância euclidiana entre alvo e site da ponta, não desempenho de um controlador. Para Gazebo + ROS 2 e Gymnasium, veja o [episódio 1](../01-elos-e-juntas/README.md). Não há resultado Gazebo nesta rodada.

## Regenerar as figuras

```sh
python -m pip install pillow
python assets/gerar_visuais.py
python assets/animar_alcance.py
```

As figuras usam as fontes DejaVu Sans. O GIF é um desenho da cinemática; os dois painéis mantêm ramos diferentes da mesma trajetória de alvo.
O GIF de alcance usa o mesmo solucionador para conferir a contagem em cada quadro.


## Experimente em C e C++

A partir da pasta deste episódio, compare as duas soluções da cinemática inversa, os limites de alcance e a verificação pela cinemática direta. As duas versões usam o mesmo cabeçalho com as equações (`geometria.h`) e os mesmos casos de referência; cada uma tem um programa executável próprio.

```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o /tmp/robo-04-c
/tmp/robo-04-c
c++ -std=c++17 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o /tmp/robo-04-cpp
/tmp/robo-04-cpp
```

Estes exemplos não precisam de MuJoCo ou Gazebo. A simulação, quando disponível no episódio, é um teste separado.
