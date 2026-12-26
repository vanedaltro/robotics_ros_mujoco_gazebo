# Robótica do Zero: do papel ao robô

**Um curso aberto de robótica, em português do Brasil.** Começa em uma conta de fração e chega a uma rede neural que mantém um robô em pé. Tem conta à mão, animação 3D para mexer, simulação e código para a placa.

### [Abrir o livro no navegador](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/)

Mais de 190 capítulos e mais de 300 cenas interativas. Não precisa instalar nada.

[![O R180 percorre um quadrado e muda a altura das pernas no MuJoCo](robotica-movel/r180/imagens/mujoco-passeio.gif)](robotica-movel/r180/README.md)

*Este é o R180, o robô que acompanha boa parte do curso. Sem controle, ele cai em uma fração de segundo.*

## O que tem aqui

O repositório tem cinco partes. O livro é a porta de entrada, e as outras são a oficina.

```mermaid
flowchart TB
  L["O livro<br/>site/"]
  E["Robótica do Zero<br/>episodios/<br/>um braço, 15 episódios"]
  M["Robótica Móvel<br/>robotica-movel/<br/>rodas, pernas e o R180"]
  X["Código para a placa<br/>exemplos/<br/>C++ no ESP32"]
  T["Teoria de apoio<br/>teoria/<br/>6 cadernos"]
  E -->|"continua em"| M
  T -.->|"tira dúvidas"| E
  T -.->|"tira dúvidas"| M
  L -->|"braços e controle"| E
  L -->|"robôs móveis, R180 e RL"| M
  L -->|"robô real"| X
```

| Você quer | Vá para |
|---|---|
| aprender do começo, em ordem | [o livro](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/comece/) |
| ver a mesma conta em Python, C, C++, Go e Rust | [`episodios/`](#robótica-do-zero-15-episódios-com-um-braço) |
| simular robôs com rodas e treinar uma política | [`robotica-movel/`](robotica-movel/README.md) |
| gravar um programa no ESP32 | [`exemplos/`](#código-para-o-esp32) |
| tirar uma dúvida de teoria em um caderno | [`teoria/`](teoria/README.md) |

## O livro

Quase todo capítulo começa com um robô fazendo besteira e uma pergunta. Depois vêm a conta, a cena para mexer, o programa e os exercícios com resposta.

| | |
|---|---|
| [![Braço montado com elos e juntas](site/imagens/monte-um-robo.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/bracos/monte-um-robo/)<br/>**Monte um robô** e veja os graus de liberdade | [![Caminho entre paredes achado pelo A*](site/imagens/a-estrela.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robos-moveis/planejamento/)<br/>**Ache o caminho** com o A* |
| [![Robô em um mapa com os raios do sensor](site/imagens/robo-perdido.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/estimacao/particulas/)<br/>**Ajude um robô perdido** a descobrir onde está | [![Peças do R180 separadas](site/imagens/r180-pecas.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/r180/conheca-o-r180/)<br/>**Desmonte o R180** peça por peça |
| [![Dois quadrúpedes andam sobre blocos](site/imagens/prova-do-quadrupede.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/rl/quadrupede/)<br/>**Compare dois quadrúpedes** treinados de jeitos diferentes | [![Braço separa copos e caixas usando uma câmera](site/imagens/braco-arruma-a-mesa.png)](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/visao/projeto-braco-que-ve/)<br/>**Arrume a mesa** com um braço que vê |

### O caminho

```mermaid
flowchart TB
  P1["1 · Matemática do zero"] --> P2["2 · Física do movimento"]
  P2 --> P3["3 · Robôs móveis"]
  P2 --> P4["4 · Braços e dinâmica"]
  P2 --> P5["5 · Controle"]
  P3 --> P6["6 · Sensores e estimação"]
  P5 --> P7["7 · R180"]
  P6 --> P7
  P7 --> P8["8 · Aprendizagem por reforço"]
  P5 --> P9["9 · Robô real"]
  P6 --> P9
  P4 --> P10["10 · Projetos"]
  P6 --> P10
  P9 --> P10
  P4 --> P11["11 · Visão e manipulação"]
```

| Parte | A pergunta que ela responde |
|---|---|
| [1 · Matemática do zero](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/matematica/) | Que contas descrevem um robô se mexendo? |
| [2 · Física do movimento](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/fisica/) | Por que ele acelera, escorrega e para? |
| [3 · Robôs móveis](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robos-moveis/) | Girei as rodas. Onde fui parar? |
| [4 · Braços, pernas e dinâmica](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/bracos/) | Que torque leva a ponta do braço até ali? |
| [5 · Controle](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/controle/) | Como fazer o robô obedecer sem oscilar? |
| [6 · Sensores e estimação](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/estimacao/) | Em qual sensor eu acredito, e quanto? |
| [7 · R180](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/r180/) | Como juntar tudo em um robô que quer cair? |
| [8 · Aprendizagem por reforço](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/rl/) | E se o robô aprender sozinho? |
| [9 · Do modelo ao robô real](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robo-real/) | Funcionou na simulação. E agora? |
| [10 · Projetos](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/projetos/) | Consigo montar um do começo ao fim? |
| [11 · Visão e manipulação](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/visao/) | Como o robô acha um objeto e pega? |

Há ainda três trilhas opcionais: [pernas e corpo inteiro](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/pernas-avancado/), [drones e aviões](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/voo/) e [aprofundamentos](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/aprofundamentos/). Travou em uma sigla? Use o [glossário](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/apendices/glossario/).

### Por onde eu começo?

```mermaid
flowchart LR
  Q{"O que você<br/>já sabe?"}
  Q -->|"esqueci a matemática"| A["Parte 1"]
  Q -->|"sei cálculo"| B["Parte 2"]
  Q -->|"quero controle"| C["Parte 5"]
  Q -->|"vim pelo RL"| D["Parte 8"]
  Q -->|"quero montar um"| F["9.22 e depois 10.7"]
  Q -->|"só quero ver o robô"| G["7.2 · Conheça o R180"]
```

## A ideia que se repete em tudo

Do motor de uma roda à rede neural, o curso volta sempre a este desenho. Mude o miolo e você muda de capítulo.

```mermaid
flowchart LR
  P["o que eu quero"] --> C["controle<br/>PID, LQR, MPC ou rede"]
  C --> M["motores"] --> R["robô"]
  R --> S["sensores<br/>encoder, IMU, câmera"]
  S --> E["estimativa<br/>odometria, Kalman, SLAM"]
  E --> C
```

## Robótica do Zero: 15 episódios com um braço

A série que começou o repositório. O mesmo braço de dois elos vai da trigonometria até um ambiente de aprendizagem por reforço. Cada episódio tem artigo, figuras e código em **Python, Go, Rust, C e C++**.

| Bloco | Episódios |
|---|---|
| **1 · Onde está a ponta?** | [01 Elos e juntas](episodios/01-elos-e-juntas/README.md) · [02 Frames e matrizes](episodios/02-frames-e-matrizes/README.md) · [2.5 Braço 3D com três juntas](episodios/02.5-braco-3r/README.md) · [03 Cinemática direta](episodios/03-cinematica-direta/README.md) · [04 Cinemática inversa](episodios/04-cinematica-inversa/README.md) · [05 Jacobiano](episodios/05-jacobiano/README.md) |
| **2 · Como o braço se move?** | [06 Trajetórias](episodios/06-trajetorias/README.md) · [07 Dinâmica e torque](episodios/07-dinamica-torque/README.md) · [08 Encoders e velocidade](episodios/08-encoders-e-velocidade/README.md) · [8.5 Kalman e EKF](episodios/08-5-kalman/README.md) · [09 PID e anti-windup](episodios/09-pid-anti-windup/README.md) · [10 Feedforward de gravidade](episodios/10-feedforward-gravidade/README.md) · [10.5 Espaço de estado](episodios/10-5-espaco-de-estado/README.md) · [11 MPC](episodios/11-mpc/README.md) |
| **3 · Como integrar?** | [12 ROS 2 e Gazebo](episodios/12-ros2-gazebo/README.md) · [13 ESP32, PWM e watchdog](episodios/13-esp32-pwm-watchdog/README.md) · [14 Sim-to-Real](episodios/14-sim-to-real/README.md) · [15 Ponte para RL](episodios/15-ponte-para-rl/README.md) |

Os programas comparam o cálculo ou a lógica central nas cinco linguagens. Nem toda versão conversa com um simulador ou com uma placa.

## Robótica Móvel: agora a base anda

São 13 episódios. Os sete primeiros passam por força, atrito, espaço de estados e quatro tipos de base. Os seis últimos são do [R180](robotica-movel/r180/README.md), com CAD, simulação, testes e 27 cadernos.

![Quatro bases em movimento: diferencial, Ackermann, Mecanum e duas rodas com pernas](robotica-movel/artigos/assets/quatro-bases.gif)

```mermaid
flowchart LR
  F["01 a 03<br/>força, atrito<br/>e estados"] --> B["04 a 06<br/>diferencial,<br/>Ackermann, Mecanum"]
  B --> P["07<br/>duas rodas<br/>com pernas"]
  P --> C["08 a 10 · R180<br/>PID, EKF,<br/>LQR e MPC"]
  C --> R["11 a 13 · R180<br/>PPO, pernas e<br/>uma rede para tudo"]
```

O roteiro completo está no [README da trilha](robotica-movel/README.md).

## Código para o ESP32

| Pasta | O que faz | Onde já rodou |
|---|---|---|
| [`cpp-esp32`](exemplos/cpp-esp32/README.md) | controle de um motor: encoder, PID, tarefas, máquina de estados e watchdog | teste no computador; compila para a placa |
| [`yolo-esp32`](exemplos/yolo-esp32/README.md) | acha pessoas com um YOLO de 8 bits, usando a câmera do computador | em um ESP32 de verdade |
| [`robo-de-duas-rodas`](exemplos/robo-de-duas-rodas/README.md) | o robô do último projeto do livro: odometria, calibração com trena e proteção contra fio solto | teste no computador; compila para a placa |

Antes de ligar uma bateria, leia [Bateria, fusível e botão](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robo-real/bateria-e-seguranca/).

## Rodar no seu computador

**O livro**, com Node.js:

```bash
cd site
npm install
npm run dev        # http://localhost:4321
```

**Os episódios nas cinco linguagens**, no Linux ou no macOS, com Python 3, Go, Rust e compiladores de C17 e C++20:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r episodios/15-ponte-para-rl/requirements.txt
bash scripts/verificar-linguagens.sh
```

O script usa dados de referência e MuJoCo. Não pede ESP32, ROS 2 nem Gazebo, e não treina nenhuma rede.

**O R180**: siga [Instalar](robotica-movel/r180/README.md#instalar).

**ROS 2 Jazzy e Gazebo Harmonic**: comece pelos episódios [1](episodios/01-elos-e-juntas/README.md#gazebo-harmonic--ros-2-jazzy) e [12](episodios/12-ros2-gazebo/README.md#integração-com-ros-2-jazzy-e-gazebo-harmonic). Os testes rodam em Ubuntu, sem janela, no [GitHub Actions](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions).

## O mapa das pastas

```text
.
├── site/             o livro: capítulos, cenas em Three.js e testes
├── episodios/        Robótica do Zero: 15 episódios e 3 extras
├── robotica-movel/   Robótica Móvel: 13 episódios
│   └── r180/         CAD, simulação, políticas treinadas, testes e teoria
├── exemplos/         programas em C++ para o ESP32
├── teoria/           6 cadernos de apoio
├── scripts/          testes das linguagens e capturas dos simuladores
└── .github/          testes no Gazebo e publicação do livro
```

Quem edita um capítulo publica assim:

```mermaid
flowchart LR
  A["capítulo em Markdown<br/>e cena em Three.js"] --> B["pull request"]
  B --> C["constrói e confere<br/>links, fórmulas e cenas"]
  C --> D["merge na main"] --> E["livro no ar"]
```

Como escrever um capítulo está em [`site/README.md`](site/README.md). Como fazer uma cena, em [`site/CENAS.md`](site/CENAS.md).

## O que é simulação e o que é real

- **O R180 existe em CAD e no MuJoCo.** Massas, servo e atrito são estimativas, e ele ainda não foi testado em hardware.
- **O robô de duas rodas do projeto 10.7 ainda não foi montado.** O programa compila e passa nos testes contra um robô simulado.
- **O YOLO rodou na placa**, com a câmera do computador mandando as fotos.
- **Animação didática não é captura de simulador.** Nos episódios, a legenda diz qual é qual.

## Créditos

Textos, figuras, vídeos e CAD do R180: Leonardo Araujo dos Santos. O CAD está sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
