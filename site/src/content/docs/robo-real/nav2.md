---
title: "9.3 · Nav2: sozinho até a cozinha"
description: "Você digita “cozinha” e o robô vai. Sai do quarto, acha a porta, pega o corredor, desvia de uma caixa que ninguém avisou. Por dentro, são oito programas discutindo."
---

Você digita "cozinha" e o robô vai. Sai do quarto, acha a porta, pega o corredor, desvia de uma caixa que ninguém avisou. Por dentro, são vários programas discutindo quem manda.

O melhor é que você já conhece quase todos. O mapa, o [filtro de partículas](/estimacao/particulas/), o [planejamento de caminho](/robos-moveis/planejamento/), o controle que olha para a frente. O **Nav2** é quem junta tudo no ROS 2.

A casa é a mesma do filtro de partículas. O robô é o do capítulo anterior.

**Antes de começar:** [URDF](/robo-real/urdf/), [filtro de partículas](/estimacao/particulas/) e [planejamento de caminho](/robos-moveis/planejamento/).

:::note[Tudo aqui foi executado]
ROS 2 Jazzy, Nav2 e Gazebo Harmonic, em Ubuntu 24.04. Os números e as animações são gravações dessas corridas. O pacote está em [minha-base-nav2.zip](/midia/minha-base-nav2.zip).
:::

## Quem faz o quê

```mermaid
flowchart TD
  M["map_server<br/>o mapa da casa"] --> G["custo global<br/>a casa toda"]
  S["laser"] --> A["amcl<br/>onde estou?"]
  M --> A
  S --> G
  S --> L["custo local<br/>3 m em volta"]
  A --> P
  G --> P["planner_server<br/>por onde ir"]
  P -->|"/plan"| C["controller_server<br/>que velocidade agora"]
  L --> C
  C --> V["collision_monitor<br/>freia se for bater"]
  V -->|"/cmd_vel"| R["robô"]
  B["bt_navigator<br/>o chefe"] -.-> P
  B -.-> C
  B -.-> K["behavior_server<br/>gira, dá ré, espera"]
```

Repare nas duas velocidades. O planejador pensa na casa inteira, cerca de uma vez por segundo. O controlador só enxerga 3 metros em volta, mas decide 20 vezes por segundo. É gente que planeja a viagem e gente que segura o volante.

## A parede engorda, e a gordura tem preço

No [planejamento](/robos-moveis/planejamento/), a gente engordou a parede e o robô virou um ponto. O Nav2 faz isso e mais: perto da parede não é proibido, é **caro**. Cada quadradinho ganha um custo:

$$
\text{custo}(d)=\begin{cases}254 & \text{é parede}\\ 253 & d\le r\ \ \text{(o robô encosta)}\\ 252\,e^{-k(d-r)} & \text{até o fim da gordura}\\ 0 & \text{longe}\end{cases}
$$

$d$ é a distância até a parede, $r$ é o raio do robô e $k$ diz quão depressa o medo passa.

**Na mão.** Com $r=0{,}24$ e $k=3$: a 35 cm da parede, $252\,e^{-0{,}33}\approx181$. A 50 cm, $252\,e^{-0{,}78}\approx115$. O planejador soma o custo no caminho, com [Dijkstra](/robos-moveis/planejamento/), e prefere andar um pouco mais para passar longe da quina.

<cena-3d nome="mapa-de-custo"></cena-3d>

A cena usa essa fórmula. Comparada, quadradinho por quadradinho, com o mapa que o Nav2 publicou na nossa corrida, a diferença típica foi de 2 em 100.

E olhe a porta: tem 70 cm livres. A metade é 35, e o robô com raio de 34 já não passa, porque nenhum quadradinho cai exatamente no meio. Se o seu robô se recusa a passar por uma porta em que ele cabe, comece por aqui.

## Quem é dono de qual frame?

A posição do robô é a soma de duas partes:

$$
\underbrace{\text{map}\to\text{odom}}_{\text{AMCL, aos pulinhos}}\ +\ \underbrace{\text{odom}\to\text{base}}_{\text{rodas, sem parar}}
$$

A odometria é lisa, mas vai se perdendo. O AMCL sabe a verdade, mas corrige aos saltos. Então cada um publica a sua metade. O volante usa `odom`, para não dar um tranco a cada correção. O planejador usa `map`, para não se perder.

**Dois programas nunca publicam a mesma ligação.** Se o robô pisca entre dois lugares na tela, é isso.

## Três mudanças no arquivo de configuração

O Nav2 traz um arquivo pronto, com umas 400 linhas. Não escreva o seu do zero. Copie e mude o que é do seu robô:

```sh
cp /opt/ros/jazzy/share/nav2_bringup/params/nav2_params.yaml config/nav2.yaml
```

```yaml
amcl:
  ros__parameters:
    set_initial_pose: true                          # sem isto, ele espera você dizer onde está
    initial_pose: {x: 1.6, y: 5.4, z: 0.0, yaw: 0.0}
    laser_max_range: 8.0                            # o alcance do nosso laser

local_costmap:                                      # e o mesmo no global_costmap
  local_costmap:
    ros__parameters:
      robot_radius: 0.24
```

O mapa são dois arquivos: uma imagem em cinza, preta onde tem parede, e um YAML com a escala. Normalmente você desenha o mapa dirigindo o robô com um programa de [SLAM](/estimacao/slam/). Aqui ele sai da mesma lista de paredes do filtro de partículas, e o mundo do Gazebo também:

```python
"""Da mesma lista de paredes saem o mundo do Gazebo e o mapa do Nav2."""
import sys
from pathlib import Path
import numpy as np
from casa import PAREDES

pasta = Path(sys.argv[1])
GROSSURA, CELULA, MARGEM = 0.10, 0.05, 0.5                                          # m

modelos = ""
for i, (x1, y1, x2, y2) in enumerate(PAREDES):
    caixa = f"<geometry><box><size>{abs(x2 - x1) + GROSSURA:.2f} {abs(y2 - y1) + GROSSURA:.2f} 0.5</size></box></geometry>"
    modelos += (f'<link name="p{i}"><pose>{(x1 + x2) / 2:.2f} {(y1 + y2) / 2:.2f} 0.25 0 0 0</pose>'
                f'<collision name="c">{caixa}</collision><visual name="v">{caixa}</visual></link>\n')
sistemas = "".join(f'<plugin filename="gz-sim-{a}-system" name="gz::sim::systems::{b}">{c}</plugin>\n' for a, b, c in [
    ("physics", "Physics", ""), ("user-commands", "UserCommands", ""), ("scene-broadcaster", "SceneBroadcaster", ""),
    ("sensors", "Sensors", "<render_engine>ogre2</render_engine>")])
(pasta / "casa.sdf").write_text(f"""<?xml version="1.0"?>
<sdf version="1.8"><world name="casa">
<physics name="4ms" type="ignored"><max_step_size>0.004</max_step_size><real_time_factor>1.0</real_time_factor></physics>
{sistemas}<light type="directional" name="sol"><pose>0 0 10 0 0 0</pose><direction>-0.5 0.1 -0.9</direction></light>
<model name="chao"><static>true</static><link name="l">
<collision name="c"><geometry><plane><normal>0 0 1</normal><size>30 30</size></plane></geometry></collision>
<visual name="v"><geometry><plane><normal>0 0 1</normal><size>30 30</size></plane></geometry></visual></link></model>
<model name="paredes"><static>true</static>
{modelos}</model></world></sdf>""")

x, y = np.meshgrid(np.arange(-MARGEM, 10 + MARGEM, CELULA) + CELULA / 2, np.arange(-MARGEM, 6 + MARGEM, CELULA) + CELULA / 2)
cheio = np.zeros(x.shape, bool)
for x1, y1, x2, y2 in PAREDES:
    cheio |= ((x > min(x1, x2) - GROSSURA / 2) & (x < max(x1, x2) + GROSSURA / 2) & (y > min(y1, y2) - GROSSURA / 2) & (y < max(y1, y2) + GROSSURA / 2))
foto = np.where(cheio, 0, 254).astype(np.uint8)[::-1]                               # a imagem começa pela linha de cima
(pasta / "casa.pgm").write_bytes(b"P5\n%d %d\n255\n" % foto.shape[::-1] + foto.tobytes())
(pasta / "casa.yaml").write_text(f"image: casa.pgm\nmode: trinary\nresolution: {CELULA}\norigin: [{-MARGEM}, {-MARGEM}, 0]\nnegate: 0\noccupied_thresh: 0.65\nfree_thresh: 0.25\n")
print(f"{len(PAREDES)} paredes, mapa de {foto.shape[1]} x {foto.shape[0]} células, {100 * cheio.mean():.0f}% ocupadas")
```

## Ligar tudo

```python
import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import Command, LaunchConfiguration
from launch_ros.actions import Node
from launch_ros.parameter_descriptions import ParameterValue

def generate_launch_description():
    aqui = get_package_share_directory('minha_base')
    pasta = lambda pacote, arquivo: os.path.join(get_package_share_directory(pacote), 'launch', arquivo)
    incluir = lambda arquivo, **opcoes: IncludeLaunchDescription(PythonLaunchDescriptionSource(arquivo), launch_arguments=opcoes.items())
    corpo = ParameterValue(Command(['xacro ', os.path.join(aqui, 'base.urdf.xacro')]), value_type=str)
    relogio = {'use_sim_time': True}
    return LaunchDescription([
        DeclareLaunchArgument('gz', default_value='-r '),                           # '-r -s --headless-rendering ' roda sem janela
        incluir(pasta('ros_gz_sim', 'gz_sim.launch.py'), gz_args=[LaunchConfiguration('gz'), os.path.join(aqui, 'mapa', 'casa.sdf')]),
        Node(package='robot_state_publisher', executable='robot_state_publisher', parameters=[relogio, {'robot_description': corpo}]),
        Node(package='ros_gz_sim', executable='create', arguments=['-topic', 'robot_description', '-name', 'base', '-x', '1.6', '-y', '5.4', '-z', '0.02']),
        Node(package='ros_gz_bridge', executable='parameter_bridge', parameters=[relogio, {'config_file': os.path.join(aqui, 'ponte.yaml')}]),
        incluir(pasta('nav2_bringup', 'bringup_launch.py'), use_sim_time='True', autostart='True',
                map=os.path.join(aqui, 'mapa', 'casa.yaml'), params_file=os.path.join(aqui, 'config', 'nav2.yaml')),
    ])
```

A ponte ganha três linhas em relação ao [9.1](/robo-real/ros2-e-gazebo/): `/scan`, `/tf` e `/joint_states`. Estão no pacote.

## "Vá para a cozinha"

```python
"""Leva o robô até um cômodo da casa: ros2 run minha_base ir cozinha"""
import math
import sys

import rclpy
from geometry_msgs.msg import PoseStamped
from nav2_simple_commander.robot_navigator import BasicNavigator, TaskResult

COMODOS = {'quarto': (1.6, 5.2, -math.pi / 2), 'sala': (5.0, 4.8, math.pi / 2), 'cozinha': (8.4, 1.6, -math.pi / 2)}

def pose(nav, x, y, rumo):
    p = PoseStamped()
    p.header.frame_id = 'map'
    p.header.stamp = nav.get_clock().now().to_msg()
    p.pose.position.x, p.pose.position.y = x, y
    p.pose.orientation.z, p.pose.orientation.w = math.sin(rumo / 2), math.cos(rumo / 2)
    return p

def main():
    rclpy.init()
    nav = BasicNavigator()
    # Com o localizador padrão, 'amcl', esta espera mandaria o robô "acreditar" que está em (0, 0).
    nav.waitUntilNav2Active(localizer='map_server')
    destino = sys.argv[1] if len(sys.argv) > 1 else 'cozinha'
    nav.goToPose(pose(nav, *COMODOS[destino]))
    ultimo = 99.0
    while not nav.isTaskComplete():
        aviso = nav.getFeedback()
        if aviso and 0 < aviso.distance_remaining < ultimo - 1:
            ultimo = aviso.distance_remaining
            print(f'faltam {ultimo:.1f} m')
    print('cheguei!' if nav.getResult() == TaskResult.SUCCEEDED else 'não consegui')
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

```sh
ros2 launch minha_base casa.launch.py      # terminal 1
ros2 run minha_base ir cozinha             # terminal 2
```

```text
faltam 10.5 m
faltam 9.4 m
faltam 8.4 m
faltam 7.3 m
faltam 6.3 m
faltam 5.3 m
faltam 4.2 m
faltam 3.2 m
faltam 2.2 m
faltam 1.2 m
cheguei!
```

:::caution[Uma armadilha que me pegou]
Todo exemplo usa `waitUntilNav2Active()` sem nada. Só que, enquanto espera o AMCL, essa função **manda** uma posição inicial para ele, e o padrão é (0; 0). Se ela chega antes de o AMCL responder, passa por cima da que você configurou. O robô acordava achando que estava no canto da casa e desistia. Pior: às vezes funcionava. Ou você chama `setInitialPose` antes, ou espera por outro nó, como no código acima.
:::

## As corridas

Primeiro, o caminho livre, com o arquivo padrão e só aquelas três mudanças. O robô parou na cozinha. Mas onde cada um **achava** que ele estava?

| Quem | Erro na chegada |
| --- | --- |
| Só a odometria | 41 cm |
| Com o AMCL | 7 a 14 cm |

Bom. Só que, em sete tentativas, uma falhou, e por um motivo que vale ouro: **o corredor é liso**. Para o laser, um pedaço de corredor é igual ao seguinte, e ele não sabe dizer *quanto* o robô andou. O AMCL chegou na altura da porta 26 cm atrasado. O laser desenhou o batente fora do lugar, a porta "fechou" no mapa de custo, e o robô desistiu na frente de uma porta aberta.

O remédio foi ouvir o laser mais vezes e confiar mais nele:

```yaml
amcl:
  ros__parameters:
    max_beams: 120        # era 60
    sigma_hit: 0.1        # era 0.2, em metros
    update_min_d: 0.1     # corrige a cada 10 cm, e não 25
    update_min_a: 0.1
```

O erro no corredor caiu de 18–26 cm para 12–17 cm, e o da chegada, para 2 a 5 cm. Nas cinco corridas seguintes, chegou em todas. Cinco é pouco para prometer que nunca falha, mas a causa da falha diminuiu.

Com isso, mais dois testes. Uma **caixa** no meio do corredor, que não está no mapa, e a **porta da cozinha fechada**:

<cena-3d nome="do-quarto-a-cozinha"></cena-3d>

**A caixa.** O plano começa atravessando ela, porque o mapa não sabe de nada. Quando o laser a vê, o custo sobe ali e o próximo plano já desce 30 cm e passa ao lado. Ninguém programou "desvie de caixa".

**A porta.** O laser vê a porta fechada e o planejador responde "não existe caminho". Aí entra o chefe, que chama os reparos da lista: limpa os mapas, gira para olhar em volta, espera, dá ré. Tentou por uns 20 segundos e devolveu `não consegui`. É a resposta certa. Um robô que insiste é pior que um robô que avisa.

## O volante: duas mil tentativas por decisão

Quem segura o volante, na configuração padrão, chama **MPPI**. É primo do [MPC](/controle/mpc/): olha para a frente, escolhe, faz só o começo e olha de novo. A diferença é como ele escolhe. Em vez de resolver uma conta, ele **sorteia**.

A cada decisão, imagina 2.000 futuros, de 56 passos de 0,05 s. São 2,8 segundos à frente. Cada futuro ganha uma nota: seguiu o plano? passou perto da parede? andou de ré? Os melhores entram em uma média com mais peso, e dali sai o comando.

Já viu essa história? Sortear muitos, dar nota, ficar com os bons. É o filtro de partículas, trocando "onde estou" por "o que faço".

## Onde isso falha

- **O laser vê uma fatia.** A 24 cm do chão, ele não vê o pé da cadeira baixa, nem o tampo da mesa. O tampo pega o robô no pescoço. Use uma câmera de profundidade.
- **Vidro e espelho.** O laser atravessa um e acredita no outro. Marque no mapa como proibido.
- **Porta estreita.** Raio grande demais mais gordura demais fecha a passagem. Confira o raio antes de mexer em qualquer peso.
- **Gente andando.** O mapa de custo é uma foto do agora. Ele não sabe que a pessoa vai estar ali em um segundo. É o assunto do [próximo capítulo](/robo-real/gente-andando/).
- **Computador lento.** O volante quer 20 decisões por segundo. O aviso `Control loop missed its desired rate` quer dizer que não está conseguindo. Diminua o `batch_size`. No nosso teste, em um contêiner lento, também foi preciso subir `default_server_timeout`, do `bt_navigator`, de 20 para 200 ms: os servidores demoravam a responder e o chefe desistia deles.
- **Relógio trocado.** Um nó sem `use_sim_time` no meio dos outros, e o TF reclama de datas do futuro. Está no [9.1](/robo-real/ros2-e-gazebo/).

:::caution[No robô de verdade]
O `collision_monitor` é um programa no mesmo computador que pode travar. Ele ajuda, mas não é o seu botão de emergência. Comece com velocidade baixa, em uma área livre, com alguém na mão do botão que corta a potência.
:::

## Experimento

Troque `use_astar: false` por `true` no planejador. A rota muda? E o tempo de cálculo? Preveja com o que você viu em [planejamento de caminho](/robos-moveis/planejamento/), onde o A\* abria menos quadradinhos e achava a mesma distância.

## Treino rápido

1. Quem publica `odom → base_footprint`? E `map → odom`?
2. A 24 cm da parede, com raio de 24 cm, qual é o custo?
3. O robô para no meio do caminho. Qual servidor assume?
4. Quantos segundos o MPPI enxerga à frente com 40 passos de 0,1 s?
5. Uma caixa apareceu e não está no mapa. Quem a vê primeiro: o `map_server` ou o laser?

<details>
<summary>Respostas do treino</summary>

1. As rodas (aqui, o `DiffDrive`) e o AMCL
2. 253: ele encosta
3. O `behavior_server`, por ordem do `bt_navigator`
4. 4 segundos
5. O laser. O mapa é de ontem

</details>

## Exercícios

**1.** Com $r=0{,}24$ e $k=3$, a que distância o custo cai para a metade de 252?

<details>
<summary>Resposta 1</summary>

$e^{-3(d-0{,}24)}=0{,}5$, então $d-0{,}24=\ln2/3=0{,}231$. A 47 cm da parede.

</details>

**2.** O planejador cobra $50+0{,}8\times\text{custo}$ por quadradinho. Quantos quadradinhos livres valem o mesmo que um de custo 181?

<details>
<summary>Resposta 2</summary>

$50+144{,}8=194{,}8$, contra 50 de um livre: quase 3,9. Ele aceita andar quase quatro vezes mais para fugir daquele lugar.

</details>

**3.** No TF, o AMCL diz que o robô está em $(8{,}3;\ 1{,}8)$, e a odometria diz $(7{,}2;\ -3{,}7)$, com o frame `odom` sem giro. Onde está a origem de `odom` no mapa? O robô partiu de $(1{,}6;\ 5{,}4)$. Quanto a odometria se perdeu?

<details>
<summary>Resposta 3</summary>

Origem em $(8{,}3-7{,}2;\ 1{,}8+3{,}7)=(1{,}1;\ 5{,}5)$. Se a odometria fosse perfeita, seria $(1{,}6;\ 5{,}4)$. A diferença é o que o AMCL corrigiu: $\sqrt{0{,}5^2+0{,}1^2}\approx0{,}51$ m.

</details>

**4.** Por que o controlador usa o frame `odom`, se ele está errado?

<details>
<summary>Resposta 4</summary>

Porque ele está errado **devagar**. Em 3 segundos a odometria erra pouco e não dá saltos. No `map`, cada correção do AMCL pareceria um teletransporte, e o volante daria um tranco.

</details>

**5.** Seu robô é um retângulo de 60 por 40 cm. Qual o raio do círculo que o cobre? Ele passa na porta de 70 cm? O que fazer?

<details>
<summary>Resposta 5</summary>

$\sqrt{30^2+20^2}=36$ cm: o círculo tem 72 cm e não passa, embora o robô caiba de frente. Troque `robot_radius` por `footprint`, com os quatro cantos. Aí o rumo passa a importar.

</details>

## Para ir mais fundo

- [Documentação do Nav2](https://docs.nav2.org/), com um guia para o primeiro robô.
- [Parâmetros do AMCL](https://github.com/ros-navigation/docs.nav2.org/blob/rolling/docs/configuration_and_development/configuration_guide/others/configuring_amcl.md), agora que você sabe o que cada um faz.

**Próximo:** [9.4 · Gente andando: desviar do que se mexe](/robo-real/gente-andando/)
