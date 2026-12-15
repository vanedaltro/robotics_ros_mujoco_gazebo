# Robótica do Zero #12 · ROS 2 e Gazebo: do sensor ao motor

[Artigo](artigo.md) · [Post](post-linkedin.md) · [Traço do MuJoCo](traco.csv)

![Interrupção de mensagens simulada: posição, modo do controlador e torque ao longo do tempo.](figuras/watchdog.gif)

## Laboratório portátil (testado)

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
bash check.sh
```

O replay em Python, Go e Rust recebe CSV **sem cabeçalho**, com cinco colunas: instante local monotônico (ms), tempo ROS (ms), timestamp da origem (ms, ou vazio para nenhum pacote), posição em radianos, velocidade em rad/s. O fixture inclui amostra fora de ordem, vencimento e regressão do relógio. O watchdog do replay e o do nó ROS compartilham a mesma semântica; as portas Go e Rust só reproduzem o contrato offline, não são nós DDS. `lab_mujoco.py` roda três variantes da interrupção; `gerar_figuras.py` recria as imagens em Linux com Pillow e fontes DejaVu.

## Integração com ROS 2 Jazzy e Gazebo Harmonic

O xacro foi expandido, a referência ao YAML conferida, e o Gazebo validou tanto a bancada quanto o modelo convertido para SDF. O teste ao vivo tem resultado separado no [GitHub Actions](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/workflows/gazebo.yml). Para repetir o teste sem janela em uma instalação Jazzy/Harmonic, execute **na raiz do repositório**:

```sh
source /opt/ros/jazzy/setup.bash
python3 scripts/verificar-gazebo.py 12
```

O Controller Manager precisa receber `/robot_description` antes de carregar as interfaces. No roteiro manual, quem publica essa descrição é o `robot_state_publisher`.

Na [execução do GitHub Actions](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49602231659/job/152748392860), o teste confirmou a comunicação ponta a ponta: relógio, leitura do ombro, esforço de até 0,60 N·m, comando zero na pausa e retomada após a simulação voltar. Isso verifica o nó e as mensagens no simulador, não uma parada de segurança física.

Ele checa o avanço de `/clock`, a publicação da junta e de esforço, e se o nó que continua rodando publica zero durante uma pausa do simulador e volta a comandar após a retomada. Não é teste de segurança de hardware.

Use Ubuntu 24.04, com [ROS Jazzy instalado](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html). No Apple Silicon, confira se a VM oferece suporte gráfico caso use GUI; o servidor Gazebo roda sem GUI. Não use um venv que esconda o `rclpy` do sistema no terminal ROS. Execute os comandos sempre a partir desta pasta e carregue `source /opt/ros/jazzy/setup.bash` em cada terminal.

```sh
sudo apt install ros-jazzy-ros-gz ros-jazzy-gz-ros2-control \
  ros-jazzy-ros2-controllers ros-jazzy-robot-state-publisher ros-jazzy-xacro

ros2 run xacro xacro gazebo/braco.urdf.xacro \
  controllers_file:="$(pwd)/gazebo/controllers.yaml" > /tmp/ep12-braco.urdf

# Terminal 1: servidor de física, gravidade apontando para -Y
gz sim -s -r gazebo/bancada.sdf
```

Em outro terminal, veja qual tópico Gazebo realmente publica:

```sh
gz topic -l
# Terminal 2, se aparecer /world/bancada/clock:
ros2 run ros_gz_bridge parameter_bridge \
  '/world/bancada/clock@rosgraph_msgs/msg/Clock[gz.msgs.Clock' \
  --ros-args -r /world/bancada/clock:=/clock
# Se aparecer /clock em vez do tópico acima, use apenas:
# ros2 run ros_gz_bridge parameter_bridge '/clock@rosgraph_msgs/msg/Clock[gz.msgs.Clock'
```

A notação com `[` é unidirecional, Gazebo → ROS. Não deixe duas fontes alimentarem `/clock`. Confirme que `ros2 topic echo /clock --once` mostra um valor. O plugin `gz_ros2_control` já transporta estados e esforços entre Gazebo e ROS: **não crie uma segunda bridge para as mesmas juntas**.

```sh
# Terminal 3: publicar a descrição antes de iniciar os controladores
ros2 run robot_state_publisher robot_state_publisher /tmp/ep12-braco.urdf \
  --ros-args -p use_sim_time:=true

# Terminal 4: criar a entidade e iniciar os controladores, em ordem
ros2 run ros_gz_sim create -world bancada -name braco -file /tmp/ep12-braco.urdf
ros2 run controller_manager spawner joint_state_broadcaster -c /controller_manager
ros2 run controller_manager spawner esforco -c /controller_manager
ros2 control list_controllers -c /controller_manager
ros2 topic echo /joint_states sensor_msgs/msg/JointState --once --qos-reliability best_effort
ros2 topic info /esforco/commands -v

# Terminal 5: nó de controle usando o relógio da simulação para avaliar timestamps
/usr/bin/python3 ros_node.py --ros-args -p use_sim_time:=true
```

O braço não tem apoio de chão, e pode cair no simulador antes de a malha iniciar. Para comparar uma condição inicial fixa, encarregue-se de restabelecer a pose antes do ensaio; não trate a inicialização manual como o benchmark medido. Espere `joint_state_broadcaster` e `esforco` ativos e `ombro` com posição e velocidade finitas. Use `gz sim -g` em ambiente gráfico se quiser visualizar. Se rebobinar o relógio, reinicie o nó para limpar o estado de ordenação.

**Limites importantes:** a entrada `Float64MultiArray` do controlador de esforço **não tem timestamp**. O watchdog deste exemplo só funciona enquanto **o processo Python continua executando e o comando chega ao consumidor**. Não há promessa de torque zero se o processo cair ou se o canal de comandos falhar. Em simulação, desative o controlador para parar experimentos (`ros2 control set_controller_state esforco inactive` com o manager padrão). Num braço físico, cortar torque pode causar queda; precisa de intertravamento, parada avaliada para a mecânica e watchdog independente junto ao acionamento. Não levar este código diretamente ao hardware.

Referências: [gz_ros2_control](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html), [controlador de esforço](https://control.ros.org/jazzy/doc/ros2_controllers/effort_controllers/doc/userdoc.html), [bridge ROS/Gazebo](https://gazebosim.org/docs/harmonic/ros2_integration/).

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

Alimente os dois binários com `< fixture.csv`. O replay confere o controlador e o
watchdog, não executa ROS 2, Gazebo nem hardware.

## Captura do Gazebo

![Modelo do braço de um elo na bancada, visto pela câmera do Gazebo](gazebo/captura.png)

A imagem mostra, em repouso, a junta do ombro e o elo da bancada gerados do xacro do episódio. Ela não mostra o watchdog em ação. A câmera do **Gazebo Harmonic 8.15.0** gravou esta vista; ela não é um print da interface nem uma imagem do MuJoCo.

Para reproduzir, com Jazzy e Harmonic ativos, execute na raiz do repositório:

```sh
python3 scripts/capturar-gazebo.py 12 --saida /tmp/capturas-gazebo
```

## Captura do MuJoCo

![Braço do cenário do watchdog aos 270 ms, reconstruído do registro do laboratório no MuJoCo; esta imagem não é uma captura do Gazebo.](figuras/mujoco-captura.png)

Braço do cenário do watchdog aos 270 ms, reconstruído do registro do laboratório no MuJoCo; esta imagem não é uma captura do Gazebo.

Para gerar novamente, na pasta do episódio com as dependências do laboratório:

```bash
MUJOCO_GL=egl python capturar_mujoco.py
```

O comando acima usa EGL para renderização sem janela no Linux.
