---
title: "11.10 · MoveIt: o braço que não bate na mesa"
description: "Tem uma parede entre o braço e a bandeja. A reta bate. Aqui o robô acha outro caminho sorteando posturas, e você descobre por que um plano aprovado ainda pode raspar na quina."
---

Tem uma parede no meio da mesa. O braço está de um lado, a bandeja está do outro. A [cinemática inversa](/bracos/cinematica-inversa/) diz onde as juntas começam e onde terminam. E no meio?

Se você só interpolar as juntas, ele passa a mão na parede. Com força.

No [projeto do braço que vê](/visao/projeto-braco-que-ve/), eu escapei disso subindo a mão antes de andar. Funciona enquanto alguém pensa em cada obstáculo. Hoje o robô vai achar o caminho sozinho. Primeiro à mão, com duas juntas. Depois com o **MoveIt**, o planejador de braços do ROS 2.

**Antes de começar:** [cinemática inversa](/bracos/cinematica-inversa/), [planejamento de caminho](/robos-moveis/planejamento/) e [URDF](/robo-real/urdf/).

:::note[O que foi executado]
O `rrt.py` em Python e o MoveIt no ROS 2 Jazzy, em Ubuntu 24.04. Os planos do MoveIt foram conferidos por fora e tocados no MuJoCo. A ligação com os motores de um braço real, pelo `ros2_control`, não foi testada. Está tudo em [braco-moveit.zip](/midia/braco-moveit.zip).
:::

## Uma postura é um ponto

Um braço de duas juntas tem dois números: ombro e cotovelo. Então cada postura cabe em **um ponto** de um mapa. O braço inteiro, com cotovelo e tudo, vira um pontinho.

E o obstáculo? Pinte de cinza todas as posturas em que alguma parte do braço encosta nele. A lata redonda da mesa vira uma mancha torta, que ninguém desenharia de cabeça.

<cena-3d nome="postura-vira-ponto"></cena-3d>

É o **espaço de configuração** do [planejamento de caminho](/robos-moveis/planejamento/), agora com ângulos no lugar de $x$ e $y$. Nele, planejar um braço é o mesmo que atravessar uma casa: ande de um ponto a outro sem pisar no cinza. Nesta mesa, 32% das posturas são proibidas, e a reta entre a partida e a meta passa por elas.

Então é só usar [Dijkstra](/robos-moveis/planejamento/)? Com duas juntas, dá. Com seis juntas e 100 divisões em cada uma, são $100^6=10^{12}$ quadradinhos. Um trilhão. Não cabe nem o mapa.

## Não dá para olhar tudo? Sorteie

A ideia da **RRT**, a árvore aleatória de exploração rápida, é quase uma provocação: não desenhe o mapa. Só pergunte "esta postura bate?" quando precisar.

1. Sorteie uma postura qualquer.
2. Ache o galho da árvore mais perto dela.
3. Dê um passinho do galho até lá.
4. Bateu? Esqueça e sorteie outra. Passou? É um galho novo.

**Na mão.** Galho em $(-20°,\ 40°)$, sorteio em $(40°,\ 120°)$, passo de 6°. A diferença é $(60,\ 80)$, com tamanho 100. O passo anda $6/100$ dela: $(3{,}6;\ 4{,}8)$. Galho novo em $(-16{,}4°;\ 44{,}8°)$.

De vez em quando, uma em cada dez, o "sorteio" é a própria meta. Sem isso, a árvore se espalha bonita e não chega.

<cena-3d nome="arvore-sorteia-caminho"></cena-3d>

```python
def reta_livre(a, b):
    """Confere de grau em grau. Olhar só as pontas da reta deixa passar parede fina."""
    n = max(2, int(np.ceil(np.abs(b - a).max() / np.radians(1))) + 1)
    return all(livre(a + s * (b - a)) for s in np.linspace(0, 1, n))

def rrt(sorte, maximo=5000, mira=0.1):
    """Cresce uma árvore a partir da partida até encostar na meta."""
    nos, pai = [PARTIDA], [-1]
    for _ in range(maximo):
        alvo = META if sorte.random() < mira else sorte.uniform([-np.pi, -np.radians(150)], [np.pi, np.radians(150)])
        k = int(np.argmin(np.linalg.norm(np.array(nos) - alvo, axis=1)))            # 1. quem está mais perto do sorteado?
        falta = alvo - nos[k]
        novo = nos[k] + falta * min(1, PASSO / np.linalg.norm(falta))               # 2. dê um passinho para lá
        if not reta_livre(nos[k], novo):                                            # 3. bateu? esquece e sorteia outro
            continue
        nos.append(novo)
        pai.append(k)
        if np.linalg.norm(novo - META) < PASSO and reta_livre(novo, META):
            caminho = [META]
            k = len(nos) - 1
            while k >= 0:
                caminho.append(nos[k])
                k = pai[k]
            return np.array(caminho[::-1]), np.array(nos), np.array(pai)
    return None, np.array(nos), np.array(pai)
```

<details>
<summary>rrt.py, completo</summary>

```python
"""Um braço de duas juntas, visto de cima, que precisa passar entre obstáculos. O planejador só sorteia."""
import numpy as np

L1, L2, RAIO = 0.30, 0.30, 0.03                                                     # elos e meia grossura do braço (m)
OBSTACULOS = np.array([[0.36, 0.20, 0.07], [-0.02, 0.42, 0.07], [0.10, -0.30, 0.08]])   # x, y, raio (m)
PARTIDA, META = np.radians([-20.0, 40.0]), np.radians([95.0, 50.0])
PASSO = np.radians(6)

def braco(q):
    """Ombro, cotovelo e ponta."""
    cotovelo = L1 * np.array([np.cos(q[0]), np.sin(q[0])])
    return np.array([[0, 0], cotovelo, cotovelo + L2 * np.array([np.cos(q.sum()), np.sin(q.sum())])])

def livre(q):
    """O braço INTEIRO está longe de tudo? Não só a ponta."""
    if abs(q[0]) > np.pi or abs(q[1]) > np.radians(150):
        return False
    p = braco(q)
    for a, b in zip(p[:-1], p[1:]):
        s = np.clip((OBSTACULOS[:, :2] - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
        perto = a + s[:, None] * (b - a)
        if (np.linalg.norm(OBSTACULOS[:, :2] - perto, axis=1) < OBSTACULOS[:, 2] + RAIO).any():
            return False
    return True

def reta_livre(a, b):
    """Confere de grau em grau. Olhar só as pontas da reta deixa passar parede fina."""
    n = max(2, int(np.ceil(np.abs(b - a).max() / np.radians(1))) + 1)
    return all(livre(a + s * (b - a)) for s in np.linspace(0, 1, n))

def rrt(sorte, maximo=5000, mira=0.1):
    """Cresce uma árvore a partir da partida até encostar na meta."""
    nos, pai = [PARTIDA], [-1]
    for _ in range(maximo):
        alvo = META if sorte.random() < mira else sorte.uniform([-np.pi, -np.radians(150)], [np.pi, np.radians(150)])
        k = int(np.argmin(np.linalg.norm(np.array(nos) - alvo, axis=1)))            # 1. quem está mais perto do sorteado?
        falta = alvo - nos[k]
        novo = nos[k] + falta * min(1, PASSO / np.linalg.norm(falta))               # 2. dê um passinho para lá
        if not reta_livre(nos[k], novo):                                            # 3. bateu? esquece e sorteia outro
            continue
        nos.append(novo)
        pai.append(k)
        if np.linalg.norm(novo - META) < PASSO and reta_livre(novo, META):
            caminho = [META]
            k = len(nos) - 1
            while k >= 0:
                caminho.append(nos[k])
                k = pai[k]
            return np.array(caminho[::-1]), np.array(nos), np.array(pai)
    return None, np.array(nos), np.array(pai)

def cortar(caminho, sorte, vezes=200):
    """Escolhe dois pontos do caminho. Dá para ir direto? Então corte o que está no meio."""
    c = list(caminho)
    for _ in range(vezes):
        i, j = sorted(sorte.integers(0, len(c), 2))
        if j - i > 1 and reta_livre(c[i], c[j]):
            c[i + 1:j] = []
    return np.array(c)

tamanho = lambda c: np.degrees(np.linalg.norm(np.diff(c, axis=0), axis=1).sum())

if __name__ == "__main__":
    print("a reta nas juntas está livre?", reta_livre(PARTIDA, META))
    a = np.radians(np.arange(-180, 180, 3.0) + 1.5)
    b = np.radians(np.arange(-150, 150, 3.0) + 1.5)
    print(f"posturas proibidas: {100 * np.mean([not livre(np.array([i, j])) for i in a for j in b]):.0f}%")
    print("semente  galhos  caminho cru  depois de cortar")
    for semente in range(5):
        sorte = np.random.default_rng(semente)
        caminho, nos, _ = rrt(sorte)
        if caminho is None:
            print(f"{semente:7d}  {len(nos):6d}  não achou a tempo")
            continue
        print(f"{semente:7d}  {len(nos):6d}  {tamanho(caminho):8.0f} graus  {tamanho(cortar(caminho, sorte)):8.0f} graus")
    ok = [rrt(np.random.default_rng(s)) for s in range(100, 200)]
    print(f"em 100 sorteios: achou {sum(c is not None for c, *_ in ok)}, galhos entre {min(len(n) for _, n, _ in ok)} e {max(len(n) for _, n, _ in ok)}")
```

</details>

```text
a reta nas juntas está livre? False
posturas proibidas: 32%
semente  galhos  caminho cru  depois de cortar
      0     265       333 graus       270 graus
      1     264       301 graus       254 graus
      2     342       293 graus       253 graus
      3     268       339 graus       259 graus
      4     292       317 graus       278 graus
em 100 sorteios: achou 100, galhos entre 173 e 621
```

O caminho cru anda feito bêbado, porque nasceu de sorteio. O remédio é o **atalho**: escolha dois pontos do caminho, e se der para ir direto, corte o que está no meio. Aqui tirou de 12% a 24% do comprimento.

Repare também em `reta_livre`, que confere de grau em grau. Guarde esse detalhe. Ele vai voltar.

:::tip[Ela sabe dizer que não existe caminho?]
Não. Se existe, a chance de a RRT achar cresce para 100% conforme ela sorteia. Se não existe, ela sorteia para sempre. Por isso todo planejador desses tem um limite de tempo, e "não achei" quer dizer só isso: não achei **a tempo**.
:::

## O que o MoveIt faz por você

O planejador padrão dele é a **RRT-Connect**: duas árvores, uma na partida e outra na meta, uma crescendo na direção da outra. Em volta dela vem o resto do trabalho:

```mermaid
flowchart LR
  U["URDF<br/>o corpo"] --> C["cena<br/>robô + mesa + parede"]
  S["SRDF<br/>quem pode encostar em quem"] --> C
  C --> O["OMPL<br/>RRT-Connect"]
  M["meta"] --> O
  O -->|"caminho"| T["tempo<br/>limites de junta"]
  T --> V["conferir<br/>de novo"]
  V -->|"trajetória"| R["controlador"]
```

A caixa do tempo é o assunto das [trajetórias suaves](/bracos/trajetorias/): o caminho diz por onde, e ela diz quando, respeitando a velocidade e a aceleração de cada junta.

## Apresente o braço

O braço é o de cinco juntas do [11.7](/visao/projeto-braco-que-ve/), agora em [URDF](/robo-real/urdf/). A novidade é o **SRDF**, que conta o que o URDF não sabe:

```xml
<?xml version="1.0"?>
<robot name="braco">
  <group name="braco"> <chain base_link="base" tip_link="ponta"/> </group>
  <disable_collisions link1="base"  link2="torre" reason="Adjacent"/>
  <disable_collisions link1="torre" link2="elo1"  reason="Adjacent"/>
  <disable_collisions link1="elo1"  link2="elo2"  reason="Adjacent"/>
  <disable_collisions link1="elo2"  link2="pulso" reason="Adjacent"/>
  <disable_collisions link1="pulso" link2="mao"   reason="Adjacent"/>
  <disable_collisions link1="elo2"  link2="mao"   reason="Never"/>
</robot>
```

O `group` diz quais juntas planejam juntas. Os `disable_collisions` são obrigatórios: elos vizinhos se encostam na junta, e sem essas linhas toda postura "bate" e nada é planejado.

Os outros arquivos são curtos. Este é o que vai dar assunto:

```yaml
planning_plugins: [ompl_interface/OMPLPlanner]
request_adapters:
  - default_planning_request_adapters/ResolveConstraintFrames
  - default_planning_request_adapters/ValidateWorkspaceBounds
  - default_planning_request_adapters/CheckStartStateBounds
  - default_planning_request_adapters/CheckStartStateCollision
response_adapters:
  - default_planning_response_adapters/AddTimeOptimalParameterization
  - default_planning_response_adapters/ValidateSolution
braco:
  planner_configs: [RRTConnect]
  longest_valid_segment_fraction: 0.002
```

<details>
<summary>Os outros: URDF, limites, cinemática e moveit_cpp</summary>

`config/braco.urdf.xacro`

```xml
<?xml version="1.0"?>
<robot name="braco" xmlns:xacro="http://www.ros.org/wiki/xacro">
  <xacro:macro name="forma" params="nome *lugar *corpo massa">
    <link name="${nome}">
      <visual> <xacro:insert_block name="lugar"/> <geometry><xacro:insert_block name="corpo"/></geometry> </visual>
      <collision> <xacro:insert_block name="lugar"/> <geometry><xacro:insert_block name="corpo"/></geometry> </collision>
      <inertial> <xacro:insert_block name="lugar"/> <mass value="${massa}"/> <inertia ixx="0.005" iyy="0.005" izz="0.005" ixy="0" ixz="0" iyz="0"/> </inertial>
    </link>
  </xacro:macro>
  <xacro:macro name="gira" params="nome pai filho x z eixo de ate">
    <joint name="${nome}" type="revolute">
      <parent link="${pai}"/> <child link="${filho}"/>
      <origin xyz="${x} 0 ${z}"/> <axis xyz="${eixo}"/>
      <limit lower="${de}" upper="${ate}" velocity="1.5" effort="50"/>
    </joint>
  </xacro:macro>

  <link name="mundo"/>
  <joint name="parafusos" type="fixed"> <parent link="mundo"/> <child link="base"/> </joint>
  <xacro:forma nome="base" massa="2.0">      <origin xyz="0 0 0.10"/>                      <cylinder radius="0.05" length="0.20"/>  </xacro:forma>
  <xacro:forma nome="torre" massa="0.5">     <origin xyz="0 0 0.0"/>                       <cylinder radius="0.04" length="0.08"/>  </xacro:forma>
  <xacro:forma nome="elo1" massa="1.0">      <origin xyz="0.15 0 0" rpy="0 ${pi/2} 0"/>    <cylinder radius="0.025" length="0.30"/> </xacro:forma>
  <xacro:forma nome="elo2" massa="0.7">      <origin xyz="0.15 0 0" rpy="0 ${pi/2} 0"/>    <cylinder radius="0.02" length="0.30"/>  </xacro:forma>
  <xacro:forma nome="pulso" massa="0.2">     <origin xyz="0.035 0 0" rpy="0 ${pi/2} 0"/>   <cylinder radius="0.015" length="0.07"/> </xacro:forma>
  <xacro:forma nome="mao" massa="0.16">      <origin xyz="0.025 0 0"/>                     <box size="0.07 0.10 0.03"/>             </xacro:forma>
  <link name="ponta"/>

  <xacro:gira nome="giro"     pai="base"  filho="torre" x="0"    z="0.25" eixo="0 0 1" de="-3.1" ate="3.1"/>
  <xacro:gira nome="ombro"    pai="torre" filho="elo1"  x="0"    z="0"    eixo="0 1 0" de="-2.8" ate="0.5"/>
  <xacro:gira nome="cotovelo" pai="elo1"  filho="elo2"  x="0.30" z="0"    eixo="0 1 0" de="0.0"  ate="2.6"/>
  <xacro:gira nome="punho"    pai="elo2"  filho="pulso" x="0.30" z="0"    eixo="0 1 0" de="-1.8" ate="2.4"/>
  <xacro:gira nome="rolagem"  pai="pulso" filho="mao"   x="0.08" z="0"    eixo="1 0 0" de="-1.7" ate="1.7"/>
  <joint name="fim" type="fixed"> <parent link="mao"/> <child link="ponta"/> <origin xyz="0.06 0 0"/> </joint>
</robot>
```

`config/joint_limits.yaml`

```yaml
default_velocity_scaling_factor: 1.0
default_acceleration_scaling_factor: 1.0
joint_limits:
  giro:     {has_velocity_limits: true, max_velocity: 1.5, has_acceleration_limits: true, max_acceleration: 3.0}
  ombro:    {has_velocity_limits: true, max_velocity: 1.5, has_acceleration_limits: true, max_acceleration: 3.0}
  cotovelo: {has_velocity_limits: true, max_velocity: 1.5, has_acceleration_limits: true, max_acceleration: 3.0}
  punho:    {has_velocity_limits: true, max_velocity: 1.5, has_acceleration_limits: true, max_acceleration: 3.0}
  rolagem:  {has_velocity_limits: true, max_velocity: 1.5, has_acceleration_limits: true, max_acceleration: 3.0}
default_robot_padding: 0.01        # engorda todo elo em 1 cm
```

`config/kinematics.yaml`

```yaml
braco:
  kinematics_solver: kdl_kinematics_plugin/KDLKinematicsPlugin
  kinematics_solver_search_resolution: 0.005
  kinematics_solver_timeout: 0.05
```

`config/moveit_cpp.yaml`

```yaml
planning_scene_monitor_options:
  name: "planning_scene_monitor"
  robot_description: "robot_description"
  joint_state_topic: "/joint_states"
  attached_collision_object_topic: "/planning_scene_monitor"
  publish_planning_scene_topic: "/publish_planning_scene"
  monitored_planning_scene_topic: "/monitored_planning_scene"
  wait_for_initial_state_timeout: 0.0

planning_pipelines:
  pipeline_names: ["ompl"]

plan_request_params:
  planning_attempts: 1
  planning_pipeline: ompl
  planner_id: RRTConnect
  planning_time: 2.0
  max_velocity_scaling_factor: 0.5
  max_acceleration_scaling_factor: 0.5
```

</details>

## Ponha a parede e peça o plano

```python
class Planejador:
    def __init__(self):
        config = (MoveItConfigsBuilder("braco", package_name="braco_moveit")
                  .planning_pipelines(pipelines=["ompl"])
                  .moveit_cpp(file_path="config/moveit_cpp.yaml")
                  .to_moveit_configs())
        self.moveit = MoveItPy(node_name="planejador", config_dict=config.to_dict())
        self.grupo = self.moveit.get_planning_component("braco")
        self.cena = self.moveit.get_planning_scene_monitor()

    def estado(self, q):
        e = RobotState(self.moveit.get_robot_model())
        e.set_joint_group_positions("braco", q)
        e.update()
        return e

    def por(self, *caixas):
        with self.cena.read_write() as c:
            for x in caixas:
                c.apply_collision_object(caixa(*x))
            c.current_state.update()

    def segurar(self, tamanho):
        """Prende uma caixa na mão. A partir daqui ela faz parte do robô."""
        a = AttachedCollisionObject(link_name="mao", touch_links=["mao", "pulso"])
        a.object = caixa("carga", (0.06 + tamanho[0] / 2 - 0.02, 0, 0), tamanho, "mao")
        with self.cena.read_write() as c:
            c.process_attached_collision_object(a)
            c.current_state.update()

    def bate(self, q):
        with self.cena.read_write() as c:
            c.current_state.set_joint_group_positions("braco", q)
            c.current_state.update()
            return c.is_state_colliding("braco")

    def planejar(self, de, ate):
        with self.cena.read_write() as c:                          # parte do estado da cena, para a carga ir junto
            c.current_state.set_joint_group_positions("braco", de)
            c.current_state.update()
        self.grupo.set_start_state_to_current_state()
        self.grupo.set_goal_state(robot_state=self.estado(ate))
        inicio = time.perf_counter()
        r = self.grupo.plan()
        gasto = time.perf_counter() - inicio
        if not r:
            return None, gasto
        pontos = r.trajectory.get_robot_trajectory_msg().joint_trajectory.points
        t = [p.time_from_start.sec + p.time_from_start.nanosec * 1e-9 for p in pontos]
        return np.column_stack([t, [p.positions for p in pontos]]), gasto
```

<details>
<summary>planejar.py, completo</summary>

```python
"""Levar o copo de uma bandeja para a outra sem bater na parede do meio."""
import json
import sys
import time
import numpy as np
from geometry_msgs.msg import Pose
from moveit.core.robot_state import RobotState
from moveit.planning import MoveItPy
from moveit_configs_utils import MoveItConfigsBuilder
from moveit_msgs.msg import AttachedCollisionObject, CollisionObject
from shape_msgs.msg import SolidPrimitive

L1, L2, PULSO, BASE = 0.30, 0.30, 0.14, 0.25
MESA = ("mesa", (0.35, 0, -0.03), (1.0, 1.4, 0.05))                # nome, centro, tamanho (m)
PAREDE = ("parede", (0.38, 0, 0.175), (0.50, 0.04, 0.35))

def juntas(x, y, z):
    """A cinemática inversa do projeto 11.7: garra apontando para baixo."""
    r, h = np.hypot(x, y), z + PULSO - BASE
    dobra = np.arccos((r * r + h * h - L1 ** 2 - L2 ** 2) / (2 * L1 * L2))
    ombro = -np.arctan2(h, r) - np.arctan2(L2 * np.sin(dobra), L1 + L2 * np.cos(dobra))
    return np.array([np.arctan2(y, x), ombro, dobra, np.pi / 2 - ombro - dobra, 0.0])

def caixa(nome, centro, tamanho, quadro="base"):
    c = CollisionObject(id=nome, operation=CollisionObject.ADD)
    c.header.frame_id = quadro
    c.primitives = [SolidPrimitive(type=SolidPrimitive.BOX, dimensions=[float(v) for v in tamanho])]
    p = Pose()
    p.position.x, p.position.y, p.position.z = (float(v) for v in centro)
    p.orientation.w = 1.0
    c.primitive_poses = [p]
    return c

class Planejador:
    def __init__(self):
        config = (MoveItConfigsBuilder("braco", package_name="braco_moveit")
                  .planning_pipelines(pipelines=["ompl"])
                  .moveit_cpp(file_path="config/moveit_cpp.yaml")
                  .to_moveit_configs())
        self.moveit = MoveItPy(node_name="planejador", config_dict=config.to_dict())
        self.grupo = self.moveit.get_planning_component("braco")
        self.cena = self.moveit.get_planning_scene_monitor()

    def estado(self, q):
        e = RobotState(self.moveit.get_robot_model())
        e.set_joint_group_positions("braco", q)
        e.update()
        return e

    def por(self, *caixas):
        with self.cena.read_write() as c:
            for x in caixas:
                c.apply_collision_object(caixa(*x))
            c.current_state.update()

    def segurar(self, tamanho):
        """Prende uma caixa na mão. A partir daqui ela faz parte do robô."""
        a = AttachedCollisionObject(link_name="mao", touch_links=["mao", "pulso"])
        a.object = caixa("carga", (0.06 + tamanho[0] / 2 - 0.02, 0, 0), tamanho, "mao")
        with self.cena.read_write() as c:
            c.process_attached_collision_object(a)
            c.current_state.update()

    def bate(self, q):
        with self.cena.read_write() as c:
            c.current_state.set_joint_group_positions("braco", q)
            c.current_state.update()
            return c.is_state_colliding("braco")

    def planejar(self, de, ate):
        with self.cena.read_write() as c:                          # parte do estado da cena, para a carga ir junto
            c.current_state.set_joint_group_positions("braco", de)
            c.current_state.update()
        self.grupo.set_start_state_to_current_state()
        self.grupo.set_goal_state(robot_state=self.estado(ate))
        inicio = time.perf_counter()
        r = self.grupo.plan()
        gasto = time.perf_counter() - inicio
        if not r:
            return None, gasto
        pontos = r.trajectory.get_robot_trajectory_msg().joint_trajectory.points
        t = [p.time_from_start.sec + p.time_from_start.nanosec * 1e-9 for p in pontos]
        return np.column_stack([t, [p.positions for p in pontos]]), gasto

    def melhor(self, de, ate, vezes=8):
        """O sorteio às vezes passeia. Planeje algumas vezes e fique com o mais rápido."""
        planos = [c for c, _ in (self.planejar(de, ate) for _ in range(vezes)) if c is not None]
        return min(planos, key=lambda c: c[-1, 0]) if planos else None

def main():
    p, saida = Planejador(), {}
    A, B = juntas(0.35, 0.28, 0.10), juntas(0.35, -0.28, 0.10)
    etapas = [("mesa vazia", lambda: p.por(MESA)), ("com a parede", lambda: p.por(PAREDE)), ("levando uma peça comprida", lambda: p.segurar((0.10, 0.03, 0.03)))]
    for nome, preparar in etapas:
        preparar()
        reta = any(p.bate(A + s * (B - A)) for s in np.linspace(0, 1, 101))
        planos = [p.planejar(A, B) for _ in range(20)]
        ok = [c for c, _ in planos if c is not None]
        tempos = [c[-1, 0] for c in ok]
        print(f"{nome}: a reta {'bate' if reta else 'passa'}, achou {len(ok)} de 20 em {1000 * np.median([g for _, g in planos]):.0f} ms, "
              f"movimento de {min(tempos):.1f} a {max(tempos):.1f} s, melhor de 8: {p.melhor(A, B)[-1, 0]:.1f} s", flush=True)
        saida[nome] = [c.round(4).tolist() for c in ok]
    dentro = p.melhor(A, juntas(0.35, 0.0, 0.10), vezes=1)
    print("meta dentro da parede:", "sem plano" if dentro is None else "achou?!", flush=True)
    if len(sys.argv) > 1:
        json.dump(saida, open(sys.argv[1], "w"))

if __name__ == "__main__":
    main()
```

</details>

```bash
sudo apt install ros-jazzy-moveit ros-jazzy-moveit-py
cd braco-moveit/ws && colcon build && source install/setup.bash
ros2 run braco_moveit planejar planos.json
```

```text
mesa vazia: a reta passa, achou 20 de 20 em 5 ms, movimento de 2.3 a 2.3 s, melhor de 8: 2.3 s
com a parede: a reta bate, achou 20 de 20 em 19 ms, movimento de 2.8 a 5.8 s, melhor de 8: 2.8 s
levando uma peça comprida: a reta bate, achou 20 de 20 em 21 ms, movimento de 2.8 a 6.2 s, melhor de 8: 2.9 s
meta dentro da parede: sem plano
```

Sem parede, ele vai direto. Com a parede, acha um desvio em uns 20 milésimos de segundo. E a meta dentro da parede é recusada, como deve ser.

Olhe os tempos de movimento: de 2,8 a 5,8 segundos, para o mesmo pedido. É sorteio, lembra? Tem dia que ele passeia. O planejamento é barato e o movimento é caro, então planeje oito vezes e fique com o melhor.

<cena-3d nome="por-cima-da-parede"></cena-3d>

## Aprovado, e raspou na quina

Eu não acreditei no "achou" e conferi por fora: cobri o braço de pontos e medi a distância de cada um até a parede, de meio em meio grau. Com o arquivo padrão, olha o que apareceu:

| Configuração | Achou | Raspam na parede | Menor folga |
| --- | --- | --- | --- |
| Padrão, `0.01` e sem folga | 13 de 20 | **4** | 2,9 mm **dentro** |
| Passo menor, `0.002` | 20 de 20 | 0 | 0,0 mm |
| Passo menor e 1 cm de folga | 19 de 20 | 0 | 10,7 mm |

Quatro planos **aprovados** entram na parede. É aquele detalhe do `reta_livre`. O planejador não olha o caminho todo, olha de tanto em tanto, e `longest_valid_segment_fraction` é o tamanho desse passo. No padrão, são vários graus de junta por conferida. Com o braço esticado a 60 cm, cinco graus na base já são 5 cm de mão. A parede tem 4.

Isso explica até as 7 falhas da primeira linha. O MoveIt confere o plano pronto mais uma vez, percebe a batida em alguns e joga fora. Nos outros quatro, a segunda conferida também pulou a quina.

### E 0,0 mm está bom?

No papel, está. Toquei os mesmos planos no braço do 11.7, no MuJoCo, com motores que atrasam até 6,4° atrás do plano:

| Planos | Folga no papel | Folga no braço | Batem |
| --- | --- | --- | --- |
| Sem folga | 0,0 mm | 1,0 mm dentro | 4 de 20 |
| Com 1 cm | 10,7 mm | 10,7 mm | 0 de 19 |

O caminho mais curto passa rente à quina, e motor nenhum segue o plano com perfeição. O `default_robot_padding: 0.01` engorda todos os elos em 1 cm, igual à gordura da parede no [Nav2](/robo-real/nav2/). Quanto pôr? Meça o maior erro do seu braço e some a incerteza de onde está a parede.

## O que está na mão também é braço

O braço pegou uma peça de 10 cm e ela sobra 8 cm para baixo dos dedos. O planejador sabe disso? Só se você contar.

Tocando os planos da mão vazia com a peça na mão, **7 de 20** batem, e a peça chega a atravessar a parede. Contando, nenhum de 20 bate, com 11,5 mm de folga no pior caso.

Contar é a função `segurar`: um `AttachedCollisionObject`. A partir dali, a peça é parte do robô. O `touch_links` diz em quem ela pode encostar, que são os dedos que a seguram. Ao soltar, desfaça, senão o robô segue desviando com uma peça imaginária.

## "Sem solução", e a pose parecia ótima

Dá para pedir a meta como uma pose da ponta, e o MoveIt resolve a cinemática inversa sozinho:

```python
estado.set_from_ik("braco", pose, "ponta", 0.1)      # True se achou
```

Pedi 50 poses com a mão para baixo: achou 50. Depois inclinei as mesmas 50 em 20° para o lado: achou **zero**.

Não é defeito. Uma pose tem seis números, três de lugar e três de rotação, e este braço tem cinco juntas. Falta uma. Ele não consegue inclinar a mão de lado, e nenhum ajuste no arquivo resolve. Com menos de seis juntas, calcule as juntas você mesmo, como a função `juntas` faz, ou ligue `position_only_ik: true` e abra mão de escolher a rotação.

## Onde isso falha

- **O que não está na cena não existe.** O MoveIt só desvia do que você contou. Fio, mangueira, a caneca de alguém: ou a câmera avisa, ou ele passa por dentro.
- **O plano envelhece.** Ele foi feito para a mesa de um segundo atrás. Se algo se mexeu, planeje de novo.
- **Passagem estreita.** O sorteio raramente cai em um corredor fino do mapa. Dê mais tempo ou crie um ponto intermediário.
- **Folga demais.** Engorde o robô em 5 cm e ele não consegue mais chegar perto da peça que precisa pegar.
- **O caminho muda toda vez.** Para a pega final, os últimos centímetros, use uma reta. Ninguém quer criatividade a 2 cm do copo.

:::caution[No braço de verdade]
Rode o primeiro plano a 10% da velocidade, com a mão no botão de emergência e ninguém ao alcance. Planejar sem colisão não substitui o limite de força. Isso é assunto da [impedância](/visao/impedancia/).
:::

## Experimento

No `rrt.py`, troque `mira=0.1` por `0` e depois por `0.9`. Quantos galhos cada uma gasta? Preveja antes: o que acontece com quem só olha para a meta quando tem uma parede na frente?

<details>
<summary>O que deu aqui</summary>

Dez sorteios de cada, com limite de 3000 tentativas. Com `0`, 9 acharam, com uns 875 galhos: ela acha sem querer. Com `0.1`, as 10, com uns 270. Com `0.9`, **nenhuma**: ela passa o tempo dando com a cara na parede.

</details>

## Treino rápido

1. No espaço de configuração, um braço de seis juntas é um ponto com quantos números?
2. A RRT não achou caminho em 2 segundos. Isso prova que não existe?
3. Qual arquivo diz que o cotovelo pode encostar no braço?
4. O robô soltou a peça e segue fazendo desvios largos. O que você esqueceu?
5. O que é mais caro para o robô: planejar oito vezes ou se mover por mais dois segundos?

<details>
<summary>Respostas do treino</summary>

1. Seis
2. Não. Só que não achou a tempo
3. O SRDF, com `disable_collisions`
4. De tirar a peça da mão na cena
5. Mover. Oito planos de 20 ms dão 0,16 s

</details>

## Exercícios

**1.** Um braço de cinco juntas, com 50 divisões por junta, tem quantos quadradinhos? Conferindo 100 mil posturas por segundo, quanto tempo para visitar todos?

<details>
<summary>Resposta 1</summary>

$50^5=312{,}5$ milhões. A 100 mil por segundo, 3125 s: 52 minutos, para uma única parede.

</details>

**2.** Galho em $(10°,\ 0°)$, sorteio em $(10°,\ -90°)$, passo de 6°. Onde nasce o galho novo?

<details>
<summary>Resposta 2</summary>

A diferença é $(0,\ -90)$, com tamanho 90. O passo é $6/90$ dela: $(0,\ -6)$. Galho em $(10°,\ -6°)$.

</details>

**3.** O braço está esticado, com a mão a 60 cm do eixo da base. A parede tem 4 cm de espessura, e a mão é um ponto. De quantos em quantos graus da base você precisa conferir para nunca pular a parede inteira?

<details>
<summary>Resposta 3</summary>

$0{,}04/0{,}60=0{,}067$ rad, ou 3,8°. Isso só garante que ele não pule a parede **toda**. Para não cortar a quina por poucos milímetros, confira bem mais fino e ponha folga.

</details>

**4.** Seu braço erra até 2° em cada junta, e a mão fica a 60 cm da base. Só pelo erro da base, quanta folga você põe?

<details>
<summary>Resposta 4</summary>

$0{,}60\times0{,}035=0{,}021$ m: pelo menos 2,1 cm. As outras juntas somam mais. Se não couber, melhore o controle antes de apertar a folga.

</details>

**5.** Por que o atalho da RRT precisa conferir a reta entre os dois pontos, se os dois já são livres?

<details>
<summary>Resposta 5</summary>

Porque o meio não foi conferido. O caminho torto existe justamente porque algumas retas batem. Sem a conferida, o atalho devolveria a reta pela parede.

</details>

## Para ir mais fundo

- [Documentação do MoveIt](https://moveit.picknik.ai/main/index.html), com o tutorial da [interface em Python](https://moveit.picknik.ai/main/doc/examples/motion_planning_python_api/motion_planning_python_api_tutorial.html).
- [Configuração da cinemática](https://moveit.picknik.ai/main/doc/examples/kinematics_configuration/kinematics_configuration_tutorial.html), com o `position_only_ik`.

**Próximo:** [P1 · Dinâmica centroidal e ZMP](/pernas-avancado/zmp/)
