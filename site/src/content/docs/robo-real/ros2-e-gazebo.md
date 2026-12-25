---
title: "9.1 · ROS 2 e Gazebo"
description: "Seu robô começou com um arquivo Python. Agora tem um para a câmera, um para o motor, um para o mapa, e eles precisam conversar. Você faz um arquivo gigante que…"
---

Seu robô começou com um arquivo Python. Agora tem um para a câmera, um para o motor, um para o mapa, e eles precisam conversar. Você faz um arquivo gigante que importa todo mundo? E quando a câmera trava, o motor trava junto?

O ROS 2 responde a essas perguntas. Cada parte vira um programa separado, e eles trocam mensagens com nome e formato combinados. O Gazebo entra como o robô de mentira: recebe os mesmos comandos e devolve as mesmas medidas que o de verdade.

:::note[Testado]
O pacote desta página foi compilado e executado como está escrito, em ROS 2 **Jazzy** com Gazebo **Harmonic**, sem janela. O robô parou em (0,96; 0,47), exatamente onde a conta em Python puro previa.
:::

**Antes de começar:** [Base diferencial](/robos-moveis/base-diferencial/), [Seguir uma curva](/controle/seguir-uma-curva/) e um terminal Linux sem medo. A base é a mesma de [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

## As cinco palavras

- **Nó:** um programa rodando, com uma função só.
- **Tópico:** um canal com nome, como `/cmd_vel`. Quem quer falar **publica**; quem quer ouvir **assina**. Um não sabe quem é o outro.
- **Mensagem:** o formato do que passa no canal. `Twist` leva velocidades; `Odometry` leva pose e velocidade.
- **Serviço e ação:** pergunta com resposta. Serviço é para coisa rápida ("zere o contador"); ação, para coisa demorada que pode ser cancelada ("vá até a cozinha").
- **Parâmetro:** um valor que você muda sem editar o código, como o ganho da malha.

No nosso exemplo, um nó chamado `piloto` leva o robô até um ponto:

```mermaid
flowchart LR
  P["nó piloto<br/>decide v e ω"] -->|"/cmd_vel (Twist)"| B["ponte<br/>ros_gz_bridge"]
  B -->|"/odom (Odometry)"| P
  B -->|"/clock"| P
  B <-->|"mensagens do Gazebo"| G["Gazebo<br/>base e chão"]
```

A **ponte** existe porque ROS e Gazebo falam línguas diferentes. Ela traduz tópico por tópico, e só os que você listar.

É a malha de controle de sempre, só que as setas viraram tópicos. No robô real, o `piloto` fica igual; troca-se a ponte e o Gazebo pelo programa que fala com os motores.

## Instalar

O par recomendado pela documentação para o Jazzy é o Gazebo Harmonic, em Ubuntu 24.04. Misturar outras versões costuma terminar em tarde perdida. Primeiro, configure o repositório do ROS seguindo o [guia oficial de instalação](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html). Depois:

```sh
sudo apt update
sudo apt install ros-jazzy-desktop ros-dev-tools ros-jazzy-ros-gz
source /opt/ros/jazzy/setup.bash
```

O `source` vale só para o terminal em que foi digitado. Esquecer dele em um dos terminais é a causa número um de "o ROS não acha meu pacote".

Teste a conversa entre dois terminais:

```sh
ros2 run demo_nodes_cpp talker      # terminal 1
ros2 run demo_nodes_py listener     # terminal 2
```

O segundo deve repetir as mensagens que o primeiro envia.

## O pacote

Crie uma pasta de trabalho e um pacote Python:

```sh
mkdir -p ~/ros2_ws/src && cd ~/ros2_ws/src
ros2 pkg create --build-type ament_python --license Apache-2.0 minha_base
```

No fim, ele vai ficar assim:

```text
minha_base/
  package.xml
  setup.py
  base.sdf            o robô e o mundo
  ponte.yaml          o que a ponte traduz
  simular.launch.py   liga tudo de uma vez
  minha_base/
    __init__.py
    lei.py            a conta, sem ROS
    piloto.py         o nó
```

## A conta primeiro, sem ROS

Separar a matemática do ROS é o melhor hábito deste capítulo. A lei vira uma função comum, que você testa em um segundo, sem simulador.

Para ir até um ponto: meça a distância e o ângulo até ele, gire proporcional ao erro de ângulo e avance proporcional à distância. Se o alvo está de lado, o cosseno do erro segura o avanço. Se está atrás, zera.

```python
# lei.py
import math

def rumo(qz, qw):
    """ângulo de guinada de um quaternion que só gira em z"""
    return 2 * math.atan2(qz, qw)

def ir_ate(x, y, psi, alvo_x, alvo_y, v_max=0.3, w_max=1.0):
    dx, dy = alvo_x - x, alvo_y - y
    dist = math.hypot(dx, dy)
    if dist < 0.05:
        return 0.0, 0.0
    erro = math.atan2(dy, dx) - psi
    erro = math.atan2(math.sin(erro), math.cos(erro))
    v = min(v_max, 0.8 * dist) * max(0.0, math.cos(erro))
    w = max(-w_max, min(w_max, 2.0 * erro))
    return v, w
```

A odometria traz a orientação em [quatérnio](/bracos/quaternios/). Num chão plano só $z$ e $w$ são diferentes de zero, e o rumo é $\psi = 2\operatorname{atan2}(q_z, q_w)$.

O teste usa a cinemática da base, com passo de 0,05 s:

```python
# testa_lei.py
import math
from lei import ir_ate, rumo

assert abs(rumo(math.sin(0.4), math.cos(0.4)) - 0.8) < 1e-12
for alvo in ((1.0, 0.5), (-1.0, 0.0), (0.0, -1.0)):
    x = y = psi = t = 0.0
    while t < 60:
        v, w = ir_ate(x, y, psi, *alvo)
        if v == w == 0:
            break
        x += 0.05*v*math.cos(psi); y += 0.05*v*math.sin(psi); psi += 0.05*w; t += 0.05
    print(f"alvo {alvo}: parou em ({x:.2f}, {y:.2f}) depois de {t:.1f} s")
```

Esta saída é de execução real:

```text
alvo (1.0, 0.5): parou em (0.96, 0.47) depois de 5.0 s
alvo (-1.0, 0.0): parou em (-0.95, 0.01) depois de 7.0 s
alvo (0.0, -1.0): parou em (0.01, -0.95) depois de 5.5 s
```

Ele para a 5 cm do alvo porque foi isso que a gente pediu no `if`.

## O nó

O nó só faz três coisas: guarda a última odometria, chama a lei 20 vezes por segundo e publica o comando.

```python
# piloto.py
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry

from minha_base.lei import ir_ate, rumo

class Piloto(Node):
    def __init__(self):
        super().__init__('piloto')
        self.alvo = (self.declare_parameter('x', 1.0).value,
                     self.declare_parameter('y', 0.5).value)
        self.odom = None
        self.chegou_em = None
        self.pub = self.create_publisher(Twist, 'cmd_vel', 10)
        self.create_subscription(Odometry, 'odom', self.ao_receber, 10)
        self.create_timer(0.05, self.decidir)          # 20 Hz

    def ao_receber(self, msg):
        self.odom = msg
        self.chegou_em = self.get_clock().now()

    def decidir(self):
        cmd = Twist()                                  # nasce com tudo em zero
        if self.odom is not None:
            idade = (self.get_clock().now() - self.chegou_em).nanoseconds * 1e-9
            if idade < 0.3:                            # odometria velha: fica parado
                p = self.odom.pose.pose
                psi = rumo(p.orientation.z, p.orientation.w)
                cmd.linear.x, cmd.angular.z = ir_ate(
                    p.position.x, p.position.y, psi, *self.alvo)
        self.pub.publish(cmd)

def main():
    rclpy.init()
    no = Piloto()
    try:
        rclpy.spin(no)
    except KeyboardInterrupt:
        pass
    finally:
        no.destroy_node()
        rclpy.try_shutdown()

if __name__ == '__main__':
    main()
```

Repare no `idade < 0.3`. Se a odometria parar de chegar, o robô para. Sem essa linha, ele seguiria com o último comando, cheio de confiança e sem olhos. O número 10 nas chamadas é o tamanho da fila de mensagens.

Corte a odometria no meio do caminho e veja a diferença que uma linha faz.

<cena-3d nome="piloto-sem-odometria"></cena-3d>

Em `setup.py`, registre o nó e mande instalar os arquivos extras:

```python
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name,
         ['package.xml', 'base.sdf', 'ponte.yaml', 'simular.launch.py']),
    ],
    entry_points={'console_scripts': ['piloto = minha_base.piloto:main']},
```

E em `package.xml`, declare o que o pacote usa:

```xml
  <exec_depend>rclpy</exec_depend>
  <exec_depend>geometry_msgs</exec_depend>
  <exec_depend>nav_msgs</exec_depend>
  <exec_depend>ros_gz_sim</exec_depend>
  <exec_depend>ros_gz_bridge</exec_depend>
```

## O robô e o mundo

O Gazebo lê **SDF**, outro XML. É a base do capítulo do MuJoCo: caixa de 3 kg, rodas de 10 cm de raio a 40 cm uma da outra, dois apoios lisos.

Duas diferenças em relação ao MJCF merecem atenção. Os ângulos aqui são em **radianos**. E cada peça precisa da sua inércia escrita, em kg·m². Para a caixa, $I_{zz} = \tfrac{3}{12}(0{,}34^2 + 0{,}30^2) = 0{,}0514$. Para a roda, em torno do eixo, $\tfrac12 \times 0{,}25 \times 0{,}1^2 = 0{,}00125$.

```xml
<?xml version="1.0"?>
<sdf version="1.8">
  <world name="oficina">
    <physics name="1ms" type="ignored">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1.0</real_time_factor>
    </physics>
    <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>
    <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>
    <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>

    <light type="directional" name="sol">
      <pose>0 0 10 0 0 0</pose>
      <direction>-0.5 0.1 -0.9</direction>
    </light>

    <model name="chao">
      <static>true</static>
      <link name="link">
        <collision name="c"><geometry><plane><normal>0 0 1</normal></plane></geometry></collision>
        <visual name="v"><geometry><plane><normal>0 0 1</normal><size>20 20</size></plane></geometry></visual>
      </link>
    </model>

    <model name="base" canonical_link="chassi">
      <pose>0 0 0.1 0 0 0</pose>
      <link name="chassi">
        <inertial>
          <mass>3.0</mass>
          <inertia><ixx>0.0237</ixx><iyy>0.0301</iyy><izz>0.0514</izz><ixy>0</ixy><ixz>0</ixz><iyz>0</iyz></inertia>
        </inertial>
        <visual name="v"><geometry><box><size>0.34 0.30 0.07</size></box></geometry></visual>
        <collision name="c"><geometry><box><size>0.34 0.30 0.07</size></box></geometry></collision>
        <collision name="apoio_frente">
          <pose>0.14 0 -0.08 0 0 0</pose>
          <geometry><sphere><radius>0.02</radius></sphere></geometry>
          <surface><friction><ode><mu>0</mu><mu2>0</mu2></ode></friction></surface>
        </collision>
        <collision name="apoio_tras">
          <pose>-0.14 0 -0.08 0 0 0</pose>
          <geometry><sphere><radius>0.02</radius></sphere></geometry>
          <surface><friction><ode><mu>0</mu><mu2>0</mu2></ode></friction></surface>
        </collision>
      </link>

      <link name="roda_esquerda">
        <pose relative_to="chassi">0 0.2 0 -1.5708 0 0</pose>
        <inertial>
          <mass>0.25</mass>
          <inertia><ixx>0.00066</ixx><iyy>0.00066</iyy><izz>0.00125</izz><ixy>0</ixy><ixz>0</ixz><iyz>0</iyz></inertia>
        </inertial>
        <visual name="v"><geometry><cylinder><radius>0.1</radius><length>0.04</length></cylinder></geometry></visual>
        <collision name="c"><geometry><cylinder><radius>0.1</radius><length>0.04</length></cylinder></geometry></collision>
      </link>
      <link name="roda_direita">
        <pose relative_to="chassi">0 -0.2 0 -1.5708 0 0</pose>
        <inertial>
          <mass>0.25</mass>
          <inertia><ixx>0.00066</ixx><iyy>0.00066</iyy><izz>0.00125</izz><ixy>0</ixy><ixz>0</ixz><iyz>0</iyz></inertia>
        </inertial>
        <visual name="v"><geometry><cylinder><radius>0.1</radius><length>0.04</length></cylinder></geometry></visual>
        <collision name="c"><geometry><cylinder><radius>0.1</radius><length>0.04</length></cylinder></geometry></collision>
      </link>

      <joint name="eixo_esquerdo" type="revolute">
        <parent>chassi</parent><child>roda_esquerda</child>
        <axis><xyz expressed_in="__model__">0 1 0</xyz></axis>
      </joint>
      <joint name="eixo_direito" type="revolute">
        <parent>chassi</parent><child>roda_direita</child>
        <axis><xyz expressed_in="__model__">0 1 0</xyz></axis>
      </joint>

      <plugin filename="gz-sim-diff-drive-system" name="gz::sim::systems::DiffDrive">
        <left_joint>eixo_esquerdo</left_joint>
        <right_joint>eixo_direito</right_joint>
        <wheel_separation>0.4</wheel_separation>
        <wheel_radius>0.1</wheel_radius>
        <odom_publish_frequency>50</odom_publish_frequency>
        <topic>cmd_vel</topic>
        <odom_topic>odom</odom_topic>
      </plugin>
    </model>
  </world>
</sdf>
```

O `DiffDrive`, lá no fim, faz o papel do firmware: recebe $v$ e $\omega$, calcula o giro de cada roda e publica a odometria. Se você não escolher os nomes dos tópicos, ele usa `/model/base/cmd_vel` e `/model/base/odometry`.

Quando você lista qualquer plugin no mundo, o Gazebo deixa de carregar os padrões. Por isso física, comandos e cena aparecem escritos. Sem o primeiro, o robô fica parado no ar, zen.

### Teste só o Gazebo

Antes de chamar o ROS, confirme que o robô anda:

```sh
gz sim -r base.sdf
# em outro terminal
gz topic -l
gz topic -t "/cmd_vel" -m gz.msgs.Twist -p "linear: {x: 0.3}, angular: {z: 0.5}"
gz topic -e -t /odom
```

Procure `/cmd_vel` e `/odom` na lista, e um círculo na tela. A conta: raio $v/\omega = 0{,}3/0{,}5 = 0{,}6$ m. Se ele andar de ré ou girar para o lado errado, o eixo de alguma roda está invertido.

## A ponte

Cada bloco do arquivo diz um tópico, os dois formatos e o sentido:

```yaml
- ros_topic_name: "/clock"
  gz_topic_name: "/clock"
  ros_type_name: "rosgraph_msgs/msg/Clock"
  gz_type_name: "gz.msgs.Clock"
  direction: GZ_TO_ROS
- ros_topic_name: "/odom"
  gz_topic_name: "/odom"
  ros_type_name: "nav_msgs/msg/Odometry"
  gz_type_name: "gz.msgs.Odometry"
  direction: GZ_TO_ROS
- ros_topic_name: "/cmd_vel"
  gz_topic_name: "/cmd_vel"
  ros_type_name: "geometry_msgs/msg/Twist"
  gz_type_name: "gz.msgs.Twist"
  direction: ROS_TO_GZ
```

Para um teste rápido, sem arquivo, a mesma ponte cabe na linha de comando. O símbolo do meio dá o sentido: `[` do Gazebo para o ROS, `]` do ROS para o Gazebo, `@` nos dois.

```sh
ros2 run ros_gz_bridge parameter_bridge "/clock@rosgraph_msgs/msg/Clock[gz.msgs.Clock"
```

## De que horas são?

O simulador tem relógio próprio. Se o computador é lento, um segundo simulado leva dois segundos de parede. Um nó que mede tempo pela parede calcularia velocidades pela metade e acharia que a odometria envelheceu.

A solução tem duas peças, e **as duas** são necessárias: a ponte publica `/clock`, e cada nó roda com `use_sim_time` verdadeiro. Se ligar o parâmetro e esquecer a ponte do `/clock`, o tempo do nó fica parado em zero e os temporizadores não disparam. O programa parece travado, e não dá erro nenhum.

No robô real, sem `/clock`, volte o parâmetro para falso.

## Ligar tudo de uma vez

```python
# simular.launch.py
import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch_ros.actions import Node

def generate_launch_description():
    aqui = get_package_share_directory('minha_base')
    gz = os.path.join(get_package_share_directory('ros_gz_sim'), 'launch', 'gz_sim.launch.py')
    return LaunchDescription([
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource(gz),
            launch_arguments={'gz_args': '-r ' + os.path.join(aqui, 'base.sdf')}.items()),
        Node(package='ros_gz_bridge', executable='parameter_bridge', output='screen',
             parameters=[{'config_file': os.path.join(aqui, 'ponte.yaml')}]),
        Node(package='minha_base', executable='piloto', output='screen',
             parameters=[{'use_sim_time': True, 'x': 1.0, 'y': 0.5}]),
    ])
```

Compile, carregue o ambiente e lance:

```sh
cd ~/ros2_ws
colcon build --packages-select minha_base
source install/setup.bash
ros2 launch minha_base simular.launch.py
```

O `-r` faz a simulação começar rodando. Sem ele, o Gazebo abre em pausa e o robô espera você apertar o play.

**Preveja:** pela conta sem ROS, em quanto tempo ele chega perto de (1; 0,5) m? A nossa deu 5 s. No Gazebo, a base tem massa e o `DiffDrive` tem dinâmica própria, então não espere o mesmo número.

## Quando não anda

Siga o caminho do sinal, um pedaço de cada vez:

| Pergunta | Comando | O que esperar |
| --- | --- | --- |
| Os nós estão vivos? | `ros2 node list` | `/piloto` e a ponte na lista |
| O comando sai? | `ros2 topic echo /cmd_vel` | velocidades mudando |
| A odometria chega? | `ros2 topic hz /odom` | perto de 50 Hz, se a simulação está em tempo real |
| Quem fala e quem ouve? | `ros2 topic info -v /cmd_vel` | um publicador e um assinante |
| O tempo corre? | `ros2 topic echo /clock` | números aumentando |
| O Gazebo recebeu? | `gz topic -e -t /cmd_vel` | o mesmo comando, do outro lado |

Os 50 Hz são no relógio do simulador. Em um computador lento chega menos: no teste desta página, em um contêiner, foram 21. A primeira linha estranha aponta o culpado. O `-v` também mostra a **qualidade de serviço** (QoS) de cada lado: se quem assina exige entrega confiável e quem publica não promete, as mensagens simplesmente não passam. Acontece bastante com sensores.

Para guardar um ensaio e repeti-lo sem o robô:

```sh
ros2 bag record -o ensaio /odom /cmd_vel /clock
ros2 bag info ensaio
ros2 bag play ensaio
```

## Onde isso falha

**Odometria de simulador é comportada demais.** O `DiffDrive` calcula a pose pelas rodas. Ela não tem o ruído, a folga e o raio errado do seu robô. E, como no piso liso de [Seguir uma curva](/controle/seguir-uma-curva/), ela não sabe quando a roda patina.

**ROS 2 em Linux comum não garante prazo.** A malha que segura um robô em pé não deve depender de um tópico chegar na hora. Deixe-a no microcontrolador e use o ROS para o que tolera algumas dezenas de milissegundos. Mais em [Tempo real, SIL e HIL](/robo-real/tempo-real/).

:::caution

Antes de ligar este nó num robô de verdade: rodas no ar, velocidade máxima baixa, botão de emergência que corta a potência e um cronometrador no firmware que zera os motores se o `/cmd_vel` parar de chegar. O teste de idade do `piloto` não protege contra a queda do próprio `piloto`.

:::

**Para consultar:** [Documentação do ROS 2 Jazzy](https://docs.ros.org/en/jazzy/) · [Documentação do Gazebo Harmonic](https://gazebosim.org/docs/harmonic/) · [ros\_gz](https://github.com/gazebosim/ros_gz/tree/jazzy). Como leitura complementar, com mais robôs em ROS, MuJoCo e Gazebo: [robotics\_ros\_mujoco\_gazebo](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo).

## Treino rápido

1. O nó da câmera travou. O do motor para junto?
2. "Vá até a cozinha" é serviço ou ação?
3. O robô recebe 0,4 m/s e 0,8 rad/s. Qual o raio do círculo?
4. Você ligou o `use_sim_time` e esqueceu a ponte do `/clock`. O que acontece?
5. O `piloto` caiu com o robô andando. O teste de idade salva?

<details>

<summary>Respostas do treino</summary>

1. Não. São programas separados. Ele só deixa de receber as mensagens da câmera.
2. Ação: demora e pode ser cancelada.
3. 0,4/0,8 = 0,5 m.
4. O tempo do nó fica em zero e os temporizadores não disparam. Nenhum erro aparece.
5. Não, porque ele mora dentro do `piloto`. Quem salva é o cronômetro no firmware.

</details>

## Exercícios

**1.** Você quer mandar a imagem de uma câmera do Gazebo para o ROS. Escreva o bloco da ponte, com o tópico `/camera`.

<details>

<summary>Resposta 1</summary>

```yaml
- ros_topic_name: "/camera"
  gz_topic_name: "/camera"
  ros_type_name: "sensor_msgs/msg/Image"
  gz_type_name: "gz.msgs.Image"
  direction: GZ_TO_ROS
```

</details>

**2.** O robô anda no `gz topic`, mas não com o `piloto`. O `ros2 topic echo /cmd_vel` mostra zeros o tempo todo. Cite duas causas.

<details>

<summary>Resposta 2</summary>

O nó está vivo e publica, então o problema vem antes. Ou a odometria não chega (`self.odom` continua vazio, ou velha), ou o robô já está a menos de 5 cm do alvo. Confira com `ros2 topic hz /odom`. E se o echo não mostrasse **nada**? Aí o temporizador não dispara: suspeite do `/clock`.

</details>

**3.** Sem abrir o Gazebo, mude a lei para o robô parar a 1 cm do alvo e teste. O que mais precisa mudar para ele não levar uma eternidade no final?

<details>

<summary>Resposta 3</summary>

Troque 0,05 por 0,01 no `if`. Como o avanço é proporcional à distância, a aproximação fica exponencial: ir de 5 cm a 1 cm leva $\ln 5/0{,}8 = 2$ s. Uma velocidade mínima perto do alvo encurta isso, mas, se for grande demais, o robô passa do ponto. Num robô real, confira também se a odometria tem precisão de 1 cm.

</details>

**4.** Ligue o `piloto` ao caminho circular de [Seguir uma curva](/controle/seguir-uma-curva/). Que arquivos mudam?

<details>

<summary>Resposta 4</summary>

Em `lei.py`, entram `referencia`, `erros` e `comando`. Em `piloto.py`, o `decidir` passa a calcular o tempo desde a primeira odometria com `self.get_clock()`, para respeitar o tempo simulado, e chama a lei nova. O SDF, a ponte e o launch ficam como estão. Teste a lei em Python puro antes.

</details>

**Próximo:** [9.2 · URDF: a ficha do corpo do robô](/robo-real/urdf/)
