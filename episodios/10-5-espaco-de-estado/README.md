# Episódio 10.5 · Do torque à ponta do braço com espaço de estado

[Artigo completo com equações](artigo.md) · [Texto do post para LinkedIn](post-linkedin.md)

![Dois braços partem de zero graus, com velocidades opostas.](figuras/dois-estados.gif)

O laboratório separa a dinâmica de **um elo vertical** da cinemática de **um braço planar de dois elos**. A derivação do artigo começa com lápis e papel, mostra as matrizes A, B, C e D e explica quando a aproximação do Jacobiano funciona.

## Rodar localmente

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
bash check.sh  # usa Python, Go e rustc; CPU e sem janela
```

- `python lab.py`: resultados do modelo linear e não linear, Jacobiano 2R e polos locais.
- `python lab_mujoco.py`: compara a dinâmica de uma junta e estima A/B por diferenças centrais no simulador.
- `python lab_gymnasium.py`: ambiente didático com estado completo ou leitura do encoder. Sem treino ou avaliação de políticas.
- `go run go/main.go`: calcula o mesmo fixture numérico sem dependências.
- `rustc --edition=2021 rust/main.rs -o /tmp/estado-ep105 && /tmp/estado-ep105`: calcula o mesmo fixture.
- `python gerar_figuras.py`: recria os PNGs e o GIF no Linux com fontes DejaVu Sans instaladas; requer Pillow.

A linha comparada pelo script inclui ângulo de cada braço no primeiro passo (graus) e erro do Jacobiano para duas perturbações (milímetros). Os quatro valores são impressos com nove casas decimais. A tolerância independente de validação dos Jacobianos no MuJoCo é 10⁻⁹; unidade de cada entrada depende do coeficiente.

## Como levar a experiência a Gazebo + ROS 2

Em ROS 2 Jazzy com Gazebo Harmonic, modele um elo com as mesmas propriedades de massa, inércia, amortecimento, pivô e gravidade; nomeie a junta `ombro`. Use uma interface de **esforço** com limite ±0,60 N·m, não uma interface de posição com servo embutido. Passe a posição e a velocidade inicial da junta separadamente para os dois ensaios, aplique 0,44145 N·m e registre posição/velocidade com os timestamps de simulação a partir do primeiro passo. Confira os sinais da gravidade e do eixo antes de comparar as curvas. Para o modo encoder, descarte a velocidade observada, não a velocidade interna da planta. Use o passo efetivamente observado e a integração do motor escolhido: não espere igualdade numérica passo a passo com outro motor de física. [Documentação do gz_ros2_control](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html).

Esse roteiro **não foi executado** no Gazebo. Nenhum teste em braço físico.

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

Os executáveis compartilham o [núcleo numérico portátil](c/nucleo.h); cada compilador compila esse código nativamente.

Após compilar, execute `/tmp/robotica-c` ou `/tmp/robotica-cpp` sem argumentos.

## Captura do MuJoCo

![Braço de um elo após 25 passos da dinâmica](captura-mujoco.png)

Quadro da evolução de um dos estados do teste (q inicial = 0 rad, ω inicial = 0,6 rad/s, torque incremental zero). A barra é o modelo não linear do MuJoCo, não uma visualização da matriz A.

Para reproduzir, instale `mujoco` e `Pillow` e rode `python capturar_mujoco.py` nesta pasta. Em Linux sem janela, use `MUJOCO_GL=egl python capturar_mujoco.py`.

