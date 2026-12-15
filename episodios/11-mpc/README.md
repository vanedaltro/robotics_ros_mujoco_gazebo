# Robótica do Zero #11 · MPC no braço robótico

[Artigo com conta à mão, diagramas e resultados](artigo.md) · [Post para LinkedIn](post-linkedin.md) · [Dados da execução medida](resultados.json)

![GIF: o braço se move, a leitura muda e o controlador troca o segundo comando.](figuras/replanejar.gif)

## Rodar

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
bash check.sh
python lab_mujoco.py --repeat 20 --json /tmp/medicao-mpc.json
```

O script usa `go` e `rustc` no PATH; para sobrescrever, use `GO=...`, `RUSTC=...` ou `PYTHON=...`. O laboratório em Python mede o **tempo da função de decisão**, sem renderizar, e repete cada cenário. `resultados.json` preserva uma execução em CPU AMD EPYC 9V74 (Linux virtualizado; não é garantia de prazo). O MuJoCo usa passo de 10 ms, Euler semi-implícito e amortecimento implícito desativado para comparar com a integração manual. O Gymnasium expõe o mesmo experimento em reset/step com estado completo; o objetivo é controle, sem treinamento de RL. Go e Rust fazem busca enumerativa (mesmo custo e candidatos), sem dependências, para os exemplos numéricos e as contagens de violação/contingência.

## Como levar a comparação ao ROS 2 e ao Gazebo

Em Jazzy + Harmonic, configure a mesma geometria, inércia, massa, gravidade no plano e amortecimento. Exponha esforço com `gz_ros2_control`, e não um servo interno por posição. Limite o torque e faça a leitura do `JointState` com timestamps da simulação. Aplique cada candidato à mesma comparação entre controladores, use o mesmo relógio e injete a mesma mudança de velocidade (ou use um impulso físico calibrado). Registre atrasos entre aquisição e comando e contabilize prazos perdidos antes de falar em tempo real. Em uma bancada real, estime atraso, atrito e parada a partir da planta medida, com proteções independentes. O trecho de Gazebo é um roteiro, não um teste executado. Não há validação para uso em hardware.

[Documentação oficial do gz_ros2_control](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html)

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

![Ombro do braço no MuJoCo após o impulso, com controle MPC (passo 45).](figuras/mujoco-captura.png)

Ombro do braço no MuJoCo após o impulso, com controle MPC (passo 45).

Para gerar novamente, na pasta do episódio com as dependências do laboratório:

```bash
MUJOCO_GL=egl python capturar_mujoco.py
```

O comando acima usa EGL para renderização sem janela no Linux.
