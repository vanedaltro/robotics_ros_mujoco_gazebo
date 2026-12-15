# Episódio 1 · Elos, juntas e graus de liberdade

**[Leia o artigo completo](artigo.md)** · **[Post para LinkedIn](post-linkedin.md)**

![Braço de dois elos mostrando ombro, cotovelo, os eixos X e Y e a ponta](assets/01-anatomia.svg)

O mesmo braço de dois elos de 30 cm e 20 cm será usado no restante do Bloco 1. Este episódio usa poses, sem treinar políticas nem simular um controlador em MuJoCo.

## Captura do Gazebo

![Braço de dois elos visto pela câmera do Gazebo, na pose inicial](gazebo/captura.png)

Os dois elos aparecem alinhados na pose inicial. A esfera laranja marca a ponta do braço. A câmera do **Gazebo Harmonic 8.15.0** gravou esta vista; ela não é um print da interface nem uma imagem do MuJoCo.

Para reproduzir, com Jazzy e Harmonic ativos, execute na raiz do repositório:

```sh
python3 scripts/capturar-gazebo.py 01 --saida /tmp/capturas-gazebo
```

## Captura do MuJoCo

![Braço reto e braço com cotovelo a 90 graus](assets/mujoco.png)

À esquerda, q₁ = 0° e q₂ = 0°, com a ponta em (50, 0) cm. À direita, q₁ = 0° e q₂ = 90°, com a ponta em (30, 20) cm. A esfera laranja marca o site `ponta`.

São poses renderizadas pelo MuJoCo após `mj_forward`, sem simular o movimento entre elas. Para gerar novamente as capturas dos episódios 1 a 5, execute da raiz com MuJoCo instalado:

```bash
MUJOCO_GL=egl python scripts/capturar-geometria-mujoco.py
```

## Rode o laboratório

A partir deste diretório, com Python 3.12:

```bash
python python/arm.py
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python python/lab_mujoco.py

go run go/main.go poses.csv
cargo run --manifest-path rust/Cargo.toml
```

No Windows, o comando de ativação do ambiente é diferente. Os verificadores Go e Rust não precisam de MuJoCo; ambos leem os casos de [poses.csv](poses.csv).

### Gazebo Harmonic + ROS 2 Jazzy

O teste automatizado usa a ponte para mandar ângulos ao Gazebo e ler de volta as duas juntas. A ponta é calculada a partir dessas leituras, não medida separadamente. Com Jazzy + Harmonic ativos, execute **na raiz do repositório**:

```sh
source /opt/ros/jazzy/setup.bash
python3 scripts/verificar-gazebo.py 01
```

Consulte o [resultado no GitHub Actions](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/workflows/gazebo.yml) para a validação ao vivo.


Use [a instalação oficial do par Jazzy/Harmonic](https://gazebosim.org/docs/harmonic/ros_installation/) em Ubuntu 24.04, incluindo `ros_gz_bridge`. Em três terminais abertos neste diretório:

```bash
# 1. Gazebo. -r inicia a simulação sem ficar pausada.
gz sim -r gazebo/world.sdf
```

```bash
# 2. Bridge entre tópicos Gazebo e ROS 2.
source /opt/ros/jazzy/setup.bash
ros2 run ros_gz_bridge parameter_bridge --ros-args -p config_file:="$PWD/gazebo/bridge.yaml"
```

```bash
# 3. Publique a posição desejada em radianos e leia o estado após assentar.
source /opt/ros/jazzy/setup.bash
ros2 topic pub --once /braco/ombro std_msgs/msg/Float64 '{data: 0.0}'
ros2 topic pub --once /braco/cotovelo std_msgs/msg/Float64 '{data: 1.5707963267948966}'
python3 gazebo/ler_pose.py
```

Olhe o braço de cima para ver o plano XY e repita com zero e menos π/2. A bola laranja é a ponta. Se as juntas ainda estiverem se movendo, leia de novo; `ros2 topic hz /braco/juntas` ajuda a verificar se há mensagens. O leitor calcula a ponta **a partir dos ângulos recebidos**; isso não é uma medição independente da pose da ponta pelo Gazebo. Os ganhos do controlador embutido são apenas de demonstração, não uma sintonia medida.

## Resultados

- MuJoCo 4.1.0 + Gymnasium 1.4.0: 5/5 posições conferidas a partir do site `ponta`, erro euclidiano máximo **5,551 × 10⁻¹⁷ m** frente à tabela. O verificador de API do Gymnasium também passou. É erro numérico de geometria, não precisão de posicionamento de um braço real.
- Python 3.12, Go 1.25.4 e Rust 1.92.0: todos os verificadores passaram as 5 poses do mesmo CSV.
- Gazebo/ROS 2: modelos, bridge e roteiro incluídos. O SDF foi validado com `gz sdf -k`; o teste ao vivo tem resultado separado no GitHub Actions. Não é um benchmark entre simuladores.

Referências: [Modern Robotics: graus de liberdade](https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-2-degrees-of-freedom-of-a-robot/), [referência de MJCF](https://mujoco.readthedocs.io/en/stable/XMLreference.html), [API Gymnasium](https://gymnasium.farama.org/api/env/) e [ponte ros_gz_bridge](https://docs.ros.org/en/jazzy/p/ros_gz_bridge/).


## Experimente em C e C++

A partir da pasta deste episódio, compare projeção trigonométrica dos elos em cinco poses. As duas versões usam o mesmo cabeçalho com as equações (`geometria.h`) e os mesmos casos de referência; cada uma tem um programa executável próprio.

```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o /tmp/robo-01-c
/tmp/robo-01-c
c++ -std=c++17 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o /tmp/robo-01-cpp
/tmp/robo-01-cpp
```

Estes exemplos não precisam de MuJoCo ou Gazebo. A simulação, quando disponível no episódio, é um teste separado.
