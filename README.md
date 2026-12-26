# Robótica do Zero: do papel ao robô

Uma série em português do Brasil sobre robótica clássica, com contas à mão, diagramas, animações e laboratórios. Começamos com o mesmo braço de dois elos e terminamos transformando um problema de controle em um ambiente de Reinforcement Learning.

## Continuação: Robótica Móvel do Zero

[Veja a nova trilha e os laboratórios de robótica móvel](robotica-movel/README.md): forças, contato, espaço de estados, diferencial, Ackermann, Mecanum e equilíbrio em duas rodas com pernas, antes de RL.

[![R180, o robô dos episódios 08 a 13, andando no MuJoCo](robotica-movel/r180/imagens/mujoco-passeio.gif)](robotica-movel/r180/README.md)

O robô da animação é o [R180](robotica-movel/r180/README.md), com CAD, simulação e cadernos nesta trilha.

## Curso no navegador

O [site do curso](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/) junta tudo em mais de 190 capítulos, da álgebra ao Reinforcement Learning, com mais de 300 cenas interativas. O código está em [site/](site/README.md).

## C++ no ESP32

[`exemplos/cpp-esp32`](exemplos/cpp-esp32) tem um controle de motor completo em C++: encoder, PID, tarefas, máquina de estados e watchdog. A conta é testada no computador, sem placa. Os capítulos 9.11 a 9.13 do curso explicam cada parte.

## Um robô de duas rodas de verdade

[`exemplos/robo-de-duas-rodas`](exemplos/robo-de-duas-rodas/README.md) é o firmware do último projeto do curso: controle de velocidade, odometria, calibração com trena e proteção contra fio trocado, encoder solto, bateria fraca e botão de emergência. A lógica é testada no computador contra um robô simulado.

## YOLO no ESP32

A pasta [exemplos/yolo-esp32](exemplos/yolo-esp32/README.md) tem um detector de pessoas em C++ que roda dentro de um ESP32 comum, com uma demo pela câmera do computador.

## O que você vai aprender

```mermaid
flowchart TD
  subgraph G["Bloco 1 · Onde está a ponta?"]
    E01["01 · Elos, juntas e trigonometria"] --> E02["02 · Frames e matrizes"]
    E02 --> E025["Extra 02.5 · Braço 3D com três juntas"]
    E025 --> E03["03 · Cinemática direta e Denavit–Hartenberg"]
    E03 --> E04["04 · Cinemática inversa e alcance"]
    E04 --> E05["05 · Jacobiano e singularidades"]
  end
  subgraph C["Bloco 2 · Como fazer o braço se mover?"]
    E06["06 · Trajetórias"] --> E07["07 · Dinâmica e torque"]
    E07 --> E08["08 · Encoders, ruído e velocidade"]
    E08 --> E09["09 · PID e anti-windup"]
    E08 -.-> E085["Extra 08.5 · Kalman e EKF"]
    E085 -.-> E09
    E09 --> E10["10 · Feedforward de gravidade"]
    E10 --> E105["Extra 10.5 · Espaço de estado"]
    E105 --> E11["11 · MPC"]
  end
  subgraph I["Bloco 3 · Como integrar e validar?"]
    E12["12 · ROS 2 e Gazebo"] --> E13["13 · ESP32, PWM e watchdog"]
    E13 --> E14["14 · Sim-to-Real"]
    E14 --> E15["15 · Gymnasium e ponte para RL"]
  end
  E05 --> E06
  E11 --> E12
```

## Faltou base?

A pasta [Teoria de apoio](teoria/README.md) tem seis cadernos com conta à mão, gráficos e animações: orientação em 3D, força e torque, estabilidade, odometria, seguir um caminho e aderência.

## Código nas cinco linguagens

Os **15 episódios e os três extras** têm exemplos executáveis em **Python, Go, Rust, C e C++**. Abra o README do episódio para ver o exercício, as entradas de teste e como rodar cada versão. Os exemplos comparam o cálculo ou a lógica central; nem toda versão é uma integração com simulador ou hardware.

- **Python:** cálculos, testes e integração com MuJoCo/Gymnasium nos capítulos que os usam.
- **Go e Rust:** cálculos e replays dos casos de referência.
- **C e C++:** cálculos e replays nativos, sem bindings de Python. O firmware do episódio 13 é em C; o exemplo em C++ roda no computador, não no ESP32.
- **ROS 2/Gazebo:** veja o roteiro do episódio 12. O replay offline não é um teste ao vivo de DDS ou dos nós ROS 2.

Para rodar as verificações no Linux ou macOS, use Python 3, Go, Rust, compiladores compatíveis com C17 e C++20:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r episodios/15-ponte-para-rl/requirements.txt
bash scripts/verificar-linguagens.sh
```

Os READMEs dos 15 episódios e dos extras 2.5 e 10.5 incluem imagens geradas pelo próprio renderizador do MuJoCo, com a pose ou o instante da simulação indicado na legenda. Elas são diferentes dos diagramas e GIFs didáticos. O extra 8.5 usa medições sintéticas para Kalman/EKF e não tem captura de simulador.

O script usa dados de referência e testes locais. Nos capítulos que fazem parte desse teste de simulação, ele roda MuJoCo/Gymnasium via Python. Não exige ESP32, ROS 2 ou Gazebo rodando e não treina uma política de RL.

## Gazebo Harmonic e ROS 2 Jazzy

Veja as capturas reais da câmera do Gazebo: [braço de dois elos no episódio 1](episodios/01-elos-e-juntas/README.md#captura-do-gazebo) e [bancada de uma junta no episódio 12](episodios/12-ros2-gazebo/README.md#captura-do-gazebo). São vistas estáticas dos modelos; os testes de integração são separados.

Os episódios [1](episodios/01-elos-e-juntas/README.md#gazebo-harmonic--ros-2-jazzy) e [12](episodios/12-ros2-gazebo/README.md#integração-com-ros-2-jazzy-e-gazebo-harmonic) são os laboratórios de integração. O primeiro verifica comandos e leituras das juntas; o segundo verifica relógio simulado, estado da junta, comando de esforço e pausa/retomada.

O Gazebo **8.16.0 (Harmonic)** validou os dois mundos SDF e a conversão do braço do episódio 12 de xacro/URDF para SDF. O ambiente de desenvolvimento bloqueou a descoberta de rede local. Para ver o resultado da execução integrada em Ubuntu, consulte o [teste no GitHub Actions](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/workflows/gazebo.yml). Os dois episódios passaram no [teste de integração em Ubuntu](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49602231659): o episódio 1 verificou o comando e a leitura de juntas e o episódio 12 verificou a pausa e a retomada do comando. O teste é sem janela gráfica; não cobre um robô físico.

## Bloco 1 · Geometria

1. [Elos, juntas e graus de liberdade: onde está a ponta do braço?](episodios/01-elos-e-juntas/README.md)
2. [Frames, rotações e matrizes](episodios/02-frames-e-matrizes/README.md)
   - [Extra 2.5: um braço 3D com três juntas](episodios/02.5-braco-3r/README.md)
3. [Cinemática direta: das juntas à ponta do braço](episodios/03-cinematica-direta/README.md)
4. [Cinemática inversa: dois cotovelos para o mesmo alvo](episodios/04-cinematica-inversa/README.md)
5. [Jacobiano: por que o braço esticado perde uma direção?](episodios/05-jacobiano/README.md)

## Bloco 2 · Trajetórias, dinâmica e controle

6. [Trajetórias: o caminho e o ritmo do movimento](episodios/06-trajetorias/README.md)
7. [Dinâmica, gravidade e torque no braço robótico](episodios/07-dinamica-torque/README.md)
8. [Encoders, ruído e velocidade](episodios/08-encoders-e-velocidade/README.md)
   - [Extra 8.5 · Kalman Filter e Extended Kalman Filter](episodios/08-5-kalman/README.md)
9. [PID e anti-windup: quando o motor chega ao limite](episodios/09-pid-anti-windup/README.md)
10. [Feedforward para compensar a gravidade](episodios/10-feedforward-gravidade/README.md)
    - Extra 10.5: [Espaço de estado e o Jacobiano](episodios/10-5-espaco-de-estado/README.md)
11. [MPC: controle preditivo no braço robótico](episodios/11-mpc/README.md)

## Bloco 3 · Integração e robótica embarcada

12. [ROS 2 e Gazebo: do sensor ao motor](episodios/12-ros2-gazebo/README.md)
13. [ESP32: do simulador ao PWM e watchdog](episodios/13-esp32-pwm-watchdog/README.md)
14. [Sim-to-Real e randomização da dinâmica](episodios/14-sim-to-real/README.md)
15. [Do PID ao Reinforcement Learning com Gymnasium](episodios/15-ponte-para-rl/README.md)
