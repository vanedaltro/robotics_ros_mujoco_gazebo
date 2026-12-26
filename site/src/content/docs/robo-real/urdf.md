---
title: "9.2 · URDF: a ficha do corpo do robô"
description: "O robô tinha mapa, laser e destino. Mesmo assim não saía do lugar. O culpado eram sete centímetros em um arquivo XML: ele estava com medo das próprias rodas."
---

O robô tinha mapa, laser e destino. Mesmo assim não saía do lugar. O culpado eram sete centímetros em um arquivo XML: ele estava com medo das próprias rodas.

Isso aconteceu escrevendo este curso, e você vai repetir aqui. O arquivo é o **URDF**, a ficha do corpo: quais peças existem, onde cada uma está presa e quanto pesa. Quase tudo no ROS 2 lê essa ficha. Se ela mente, todo mundo acredita.

**Antes de começar:** [ROS 2 e Gazebo](/robo-real/ros2-e-gazebo/) e [transformações](/robos-moveis/referenciais-no-plano/). O robô é a mesma base de lá, agora com um laser em cima.

## Elos e juntas, em árvore

O URDF só tem duas palavras importantes:

- **link**, o elo: uma peça rígida.
- **joint**, a junta: quem prende uma peça na outra, e como ela pode se mexer.

Cada peça tem **um** pai. Isso faz uma árvore, com uma raiz só:

```mermaid
flowchart TD
  F["base_footprint<br/>o ponto no chão"] -->|fixa| B["base_link<br/>o chassi"]
  B -->|gira| E["roda_esquerda"]
  B -->|gira| D["roda_direita"]
  B -->|fixa| A["apoio_frente"]
  B -->|fixa| T["apoio_tras"]
  B -->|fixa| L["laser"]
```

Por que um elo que é só um ponto no chão? Porque é ele que anda no mapa, que é plano. O chassi fica 10 cm acima.

Os tipos de junta que você mais vai usar:

| Tipo | Como se mexe | Onde |
| --- | --- | --- |
| `fixed` | não se mexe | laser, câmera |
| `continuous` | gira sem parar | roda |
| `revolute` | gira com limite | cotovelo |
| `prismatic` | desliza com limite | garra, elevador |

## Três respostas para "como é essa peça?"

Dentro de cada elo cabem três descrições, e cada uma tem o seu leitor:

- **`visual`**: o que aparece na tela. Pode ser bonito.
- **`collision`**: o que bate. Deve ser simples, porque é testado mil vezes por segundo.
- **`inertial`**: massa e inércia. É o que a física usa.

Um robô lindo com `inertial` errado voa pela sala na primeira simulação.

## Escreva uma roda, use duas

URDF puro é repetitivo: duas rodas são dois blocos iguais. O **xacro** resolve. É URDF com variáveis, contas e macros, e vira URDF comum na hora de usar.

```xml
<?xml version="1.0"?>
<robot name="base" xmlns:xacro="http://www.ros.org/wiki/xacro">
  <xacro:property name="raio" value="0.10"/>       <!-- da roda, em m -->
  <xacro:property name="bitola" value="0.40"/>     <!-- de uma roda à outra -->

  <!-- o ponto no chão embaixo do robô: é ele que anda no mapa -->
  <link name="base_footprint"/>
  <joint name="altura" type="fixed">
    <parent link="base_footprint"/> <child link="base_link"/>
    <origin xyz="0 0 ${raio}"/>
  </joint>

  <link name="base_link">
    <visual>   <geometry><box size="0.34 0.30 0.07"/></geometry> </visual>
    <collision><geometry><box size="0.34 0.30 0.07"/></geometry> </collision>
    <inertial>
      <mass value="3.0"/>
      <inertia ixx="${3/12*(0.30**2+0.07**2)}" iyy="${3/12*(0.34**2+0.07**2)}" izz="${3/12*(0.34**2+0.30**2)}" ixy="0" ixz="0" iyz="0"/>
    </inertial>
  </link>

  <!-- uma roda só, escrita uma vez e usada duas -->
  <xacro:macro name="roda" params="lado sinal">
    <link name="roda_${lado}">
      <visual>   <geometry><cylinder radius="${raio}" length="0.04"/></geometry> </visual>
      <collision><geometry><cylinder radius="${raio}" length="0.04"/></geometry> </collision>
      <inertial>
        <mass value="0.25"/>
        <inertia ixx="${0.25/12*(3*raio**2+0.04**2)}" iyy="${0.25/12*(3*raio**2+0.04**2)}" izz="${0.25/2*raio**2}" ixy="0" ixz="0" iyz="0"/>
      </inertial>
    </link>
    <joint name="eixo_${lado}" type="continuous">
      <parent link="base_link"/> <child link="roda_${lado}"/>
      <origin xyz="0 ${sinal*bitola/2} 0" rpy="${-pi/2} 0 0"/>
      <axis xyz="0 0 1"/>
    </joint>
  </xacro:macro>
  <xacro:roda lado="esquerda" sinal="1"/>
  <xacro:roda lado="direita" sinal="-1"/>

  <!-- dois apoios lisos, para não tombar -->
  <xacro:macro name="apoio" params="nome x">
    <link name="apoio_${nome}">
      <visual>   <geometry><sphere radius="0.02"/></geometry> </visual>
      <collision><geometry><sphere radius="0.02"/></geometry> </collision>
    </link>
    <joint name="fixa_${nome}" type="fixed">
      <parent link="base_link"/> <child link="apoio_${nome}"/>
      <origin xyz="${x} 0 -0.08"/>
    </joint>
    <gazebo reference="apoio_${nome}"> <mu1>0</mu1> <mu2>0</mu2> </gazebo>
  </xacro:macro>
  <xacro:apoio nome="frente" x="0.14"/>
  <xacro:apoio nome="tras" x="-0.14"/>

  <!-- o laser, 10 cm à frente do centro -->
  <link name="laser">
    <visual> <geometry><cylinder radius="0.035" length="0.04"/></geometry> </visual>
    <inertial> <mass value="0.1"/> <inertia ixx="0.0001" iyy="0.0001" izz="0.0001" ixy="0" ixz="0" iyz="0"/> </inertial>
  </link>
  <joint name="suporte_do_laser" type="fixed">
    <parent link="base_link"/> <child link="laser"/>
    <origin xyz="0.10 0 0.14"/>
  </joint>

  <!-- daqui para baixo, só o Gazebo lê -->
  <gazebo>
    <plugin filename="gz-sim-diff-drive-system" name="gz::sim::systems::DiffDrive">
      <left_joint>eixo_esquerda</left_joint> <right_joint>eixo_direita</right_joint>
      <wheel_separation>${bitola}</wheel_separation> <wheel_radius>${raio}</wheel_radius>
      <odom_publish_frequency>50</odom_publish_frequency>
      <topic>/cmd_vel</topic> <odom_topic>/odom</odom_topic> <tf_topic>/tf</tf_topic>
      <frame_id>odom</frame_id> <child_frame_id>base_footprint</child_frame_id>
    </plugin>
    <plugin filename="gz-sim-joint-state-publisher-system" name="gz::sim::systems::JointStatePublisher">
      <topic>/joint_states</topic>
    </plugin>
  </gazebo>
  <gazebo reference="laser">
    <sensor name="laser" type="gpu_lidar">
      <topic>/scan</topic> <gz_frame_id>laser</gz_frame_id> <update_rate>10</update_rate>
      <lidar>
        <scan><horizontal><samples>360</samples><min_angle>-3.1416</min_angle><max_angle>3.1416</max_angle></horizontal></scan>
        <range><min>0.12</min><max>8.0</max></range>
        <noise><type>gaussian</type><mean>0</mean><stddev>0.02</stddev></noise>
      </lidar>
    </sensor>
  </gazebo>
</robot>
```

Repare na inércia: a conta está escrita ali, com a massa e as medidas, em vez de um número copiado. Mudou o raio da roda? Muda tudo junto.

Confira antes de usar. Isto é saída de verdade:

```sh
xacro base.urdf.xacro > base.urdf
check_urdf base.urdf
```

```text
robot name is: base
---------- Successfully Parsed XML ---------------
root Link: base_footprint has 1 child(ren)
    child(1):  base_link
        child(1):  roda_direita
        child(2):  roda_esquerda
        child(3):  apoio_frente
        child(4):  apoio_tras
        child(5):  laser
```

## Onde está o laser?

O laser viu uma parede a 2 metros. Dois metros **do laser**, não do mapa. Para pôr a parede no mapa, é preciso somar a corrente inteira: do mapa ao robô, do robô ao chassi, do chassi ao laser.

**Na mão.** O robô está em $(1{,}6;\ 5{,}4)$, olhando para o leste. O laser fica 10 cm à frente e, no total, 24 cm acima do chão. Então ele está em $(1{,}7;\ 5{,}4;\ 0{,}24)$. Agora vire o robô para o norte, 90°. Os 10 cm da frente passam a apontar para o norte também:

$$
\begin{bmatrix}1{,}6\\5{,}4\end{bmatrix}+\begin{bmatrix}\cos90°&-\sin90°\\\sin90°&\cos90°\end{bmatrix}\begin{bmatrix}0{,}1\\0\end{bmatrix}=\begin{bmatrix}1{,}6\\5{,}5\end{bmatrix}
$$

No ROS 2, quem faz essa conta para todo mundo é o **TF**. O `robot_state_publisher` lê o URDF e publica a árvore. Aí qualquer programa pergunta "onde está o laser no mapa?":

```sh
ros2 run tf2_ros tf2_echo map laser
```

```text
At time 13.980000000
- Translation: [1.700, 5.400, 0.240]
- Rotation: in Quaternion (xyzw) [0.000, 0.000, 0.000, 1.000]
- Rotation: in RPY (radian) [0.000, -0.000, 0.000]
```

Bateu com a conta. É a mesma multiplicação de matrizes da [cinemática direta](/bracos/braco-de-dois-elos/), só que com nomes.

:::tip[Quando a árvore quebra]
O erro mais comum do ROS 2 é "não existe caminho entre `map` e `laser`". Rode `ros2 run tf2_tools view_frames`: ele desenha a árvore em PDF. Se aparecerem duas árvores separadas, falta alguém publicar a ligação entre elas.
:::

## O robô com medo das próprias rodas

Na primeira versão, o laser ficava 7 cm acima do centro do chassi. Dava 17 cm do chão. A roda tem 20 cm de altura. Faça a conta que eu não fiz.

O laser via as rodas. Em volta de ±110° as leituras saíam assim, em metros:

```text
atrás à direita:  0.24  0.23  0.22  0.21  0.20  0.21
atrás à esquerda: 0.20  0.19  0.23  0.23  0.24  0.23
```

O Nav2 fez o certo: obstáculo a 20 cm, dentro do raio do robô, **não ande**. O aviso no terminal era só este:

```text
[controller_server]: Failed to make progress
```

Nada sobre laser, nada sobre roda. A solução foi trocar `0.07` por `0.14`.

<cena-3d nome="laser-e-rodas"></cena-3d>

A lição: antes de culpar o algoritmo, **olhe as leituras cruas** e procure números menores que o seu próprio robô.

## Um arquivo, vários leitores

O Gazebo também lê URDF. O que é só dele vai dentro de `<gazebo>`: o motor das rodas, o sensor laser e o atrito dos apoios. Os outros programas ignoram essa parte.

O MuJoCo também lê, com uma surpresa:

```python
import mujoco

SOLTA = '<link name="mundo"/><joint name="solta" type="floating"><parent link="mundo"/><child link="base_footprint"/></joint></robot>'
texto = open("base.urdf").read()
for nome, urdf in [("como está", texto), ("com a base solta", texto.replace("</robot>", SOLTA))]:
    m = mujoco.MjModel.from_xml_string(urdf)
    print(f"{nome}: corpos {[m.body(i).name for i in range(1, m.nbody)]}, {m.nv} movimentos, {m.body_mass[1:].sum():.2f} kg")
```

```text
como está: corpos ['roda_esquerda', 'roda_direita'], 2 movimentos, 0.50 kg
com a base solta: corpos ['base_footprint', 'roda_esquerda', 'roda_direita'], 8 movimentos, 3.67 kg
```

No primeiro caso, o robô de 3,6 kg virou duas rodas de meio quilo. O MuJoCo **prende a raiz no mundo** e funde as peças fixas: para ele, é um braço parafusado no chão. Dando uma junta `floating` à raiz, aparecem os 8 movimentos: 6 do corpo solto e 2 das rodas. Os 70 g a mais são os apoios, que não têm massa no arquivo e ele calcula pelo volume.

| Formato | Quem usa | Bom em |
| --- | --- | --- |
| URDF | ROS 2, e quase todo mundo importa | descrever **um** robô em árvore |
| SDF | Gazebo | o mundo inteiro, com sensores |
| MJCF | MuJoCo | contato, tendões, atuadores |

## Onde isso falha

- **Só árvore.** Mecanismo fechado, como o de [quatro barras](/r180/pernas/), não cabe no URDF. Corte o laço em uma junta e feche no simulador.
- **Graus onde é radiano.** `rpy="0 0 90"` são 90 radianos. Ninguém reclama, e a câmera aponta para um lugar qualquer.
- **Milímetros onde é metro.** O CAD exporta em milímetros, e aparece um robô de 340 metros. Use `scale="0.001 0.001 0.001"` na malha.
- **Colisão com a malha do CAD.** Cem mil triângulos por peça, e a simulação engasga. Use caixas e cilindros.
- **Inércia inventada.** Vale para a física e também para o controle. O capítulo de [identificação](/estimacao/identificacao/) ajuda a medir.

## Experimento

Volte o laser para 7 cm, mas dê a ele a menor distância de 30 cm em `<range><min>`. Ele para de ver as rodas? E o que mais ele deixa de ver? Decida qual das duas correções você poria em um robô de verdade.

<details>

<summary>O que aconteceu aqui</summary>

Para de ver. O laser fica 10 cm à frente do eixo, e o centro de cada roda, 20 cm para o lado. A roda está toda a menos de 30 cm dele.

Mas ele também fica cego para qualquer coisa a menos de 30 cm, como uma perna. E a roda continua no caminho: atrás dela, o laser não enxerga nada.

Eu subiria o laser. Mudar o mínimo só esconde o problema.

</details>

## Treino rápido

1. Um robô tem 8 elos. Quantas juntas tem o URDF?
2. Que tipo de junta usa a câmera parafusada no chassi?
3. O chassi está a 10 cm do chão e o laser 14 cm acima dele. A que altura fica o laser?
4. Quem usa o `collision`: a tela ou a física?
5. Quanto é 90° em `rpy`?

<details>
<summary>Respostas do treino</summary>

1. 7: cada elo tem um pai, menos a raiz
2. `fixed`
3. 24 cm
4. A física
5. 1,5708

</details>

## Exercícios

**1.** O robô está em $(5;\ 3)$, virado 180°. Onde está o laser, que fica 10 cm à frente?

<details>
<summary>Resposta 1</summary>

$\cos180°=-1$: o laser está em $(4{,}9;\ 3)$. Meia volta, e a frente aponta para trás no mapa.

</details>

**2.** No mesmo instante, o laser vê uma parede a 2 m bem à frente. Onde ela está no mapa?

<details>
<summary>Resposta 2</summary>

A 2,1 m do centro do robô, na direção em que ele olha: $(5-2{,}1;\ 3)=(2{,}9;\ 3)$. Quem esquece os 10 cm erra a parede em 10 cm.

</details>

**3.** Por que girar o cilindro da roda em `rpy="${-pi/2} 0 0"`?

<details>
<summary>Resposta 3</summary>

O cilindro do URDF nasce em pé, com o eixo em $z$. Girando −90° em torno de $x$, o eixo deita e aponta para $+y$, que é a direção do eixo da roda. Com $+y$, girar positivo leva o robô para a frente.

</details>

**4.** Com o laser a 17 cm, qual é a largura da fatia de roda que ele enxerga, na altura dele?

<details>
<summary>Resposta 4</summary>

A 7 cm acima do centro da roda, a meia corda é $\sqrt{10^2-7^2}\approx7{,}1$ cm. São 14 cm de roda, de cada lado.

</details>

**5.** Acrescente uma câmera 5 cm à frente do laser, na mesma altura, inclinada 20° para baixo. Escreva a junta.

<details>
<summary>Resposta 5</summary>

```xml
<joint name="suporte_da_camera" type="fixed">
  <parent link="laser"/> <child link="camera"/>
  <origin xyz="0.05 0 0" rpy="0 ${20*pi/180} 0"/>
</joint>
```

Girar positivo em $y$ abaixa o nariz. Confira com `tf2_echo`, não com a fé.

</details>

## Para ir mais fundo

- [Montar o URDF para o Nav2](https://github.com/ros-navigation/docs.nav2.org/blob/rolling/docs/configuration_and_development/first_time_robot_setup_guide/urdf/setup_urdf.md), na documentação oficial.
- O pacote completo deste capítulo e do próximo: [minha-base-nav2.zip](/midia/minha-base-nav2.zip).

**Próximo:** [9.3 · Nav2: sozinho até a cozinha](/robo-real/nav2/)
