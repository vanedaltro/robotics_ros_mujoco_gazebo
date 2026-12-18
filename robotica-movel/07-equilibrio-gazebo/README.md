# Episódio 7 no Gazebo: ficou em pé, mas parou?

Bancada sagital para comparar três respostas ao mesmo desvio de **0,05 rad
(2,86°)**, a partir de repouso: sem comando, PD que vê só inclinação e
velocidade angular, e LQR que também vê posição e velocidade da base. A referência
é voltar ao ponto de partida e ficar em pé, sem velocidade. Não é um empurrão
simulado; o modelo começa inclinado.

## O que foi aproximado

- Duas rodas físicas de raio 5 cm com eixo +y e superfícies em contato.
  Cada perna tem dois elos de 12 cm, mantidos retos na mesma postura; nesta
  bancada os elos são geometria rígida agregada ao tronco (não têm motores).
- As guias deixam livres o avanço x, a altura z e a inclinação θ; não há dinâmica
  lateral, esterço ou rolagem. Os dois motores aplicam o **mesmo torque**,
  entre −0,7 e +0,7 N·m **por roda**. Não há limitador artificial de velocidade
  nem comando direto de aceleração.
- A realimentação lê a pose de referência do simulador e estima velocidades
  por diferenças entre amostras a 1 ms. Não é uma IMU nem um estimador para
  equipamento físico. A simulação não testa ROS 2, sensores ou marcha.

## Da dinâmica ideal aos ganhos

Se x é a posição do eixo, θ a inclinação à frente, H = ∑mᵢzᵢ o primeiro
momento de massa do corpo e J sua inércia no eixo, a linearização ideal
próxima da vertical com rolamento puro dá:

```text
[ M  H ] [ ẍ ]   [     2τ/r      ]
[ H  J ] [ θ̈ ] = [ H·g·θ − 2τ ]
```

O termo −2τ é a reação dos motores no corpo. M inclui a massa total mais a
inércia de rotação das rodas refletida em x. O projeto ideal não reproduz
deformações, escorregamento, perdas, nem a guia vertical. O LQR em
`RodarLab.cc` sai de `ganhos.py`: discretização a 1 ms, Q = diag(4, 1, 45, 2)
e R = 5. O ganho é para **torque**, não o LQR em m/s² do laboratório analítico.

**Calibração do PD.** O primeiro ensaio físico usou o PD nominal de
`ganhos.py` (kp ≈ 0,539; kd ≈ 0,030). O primeiro passo sem realimentação deu
θ̈ ≈ +8,50 rad/s², enquanto o mesmo início com 0,027 N·m por roda ainda deu
θ̈ ≈ +2,03 rad/s². O ganho nominal não conseguiu conter a inclinação: o PD
terminou a 81,20°, e o teste rejeitou o ensaio. A segunda rodada usa
**τ = 3θ + 0,30θ̇**, os mesmos ganhos angulares do laboratório MuJoCo, sem
acrescentar posição ou velocidade à realimentação. A checagem do resultado
continua a mesma. Veja a [primeira execução e seus CSVs](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50218531033).

```bash
# Opcional para refazer o projeto dos ganhos:
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install numpy scipy
python3 ganhos.py
```

## Reproduzir o ensaio físico

No Ubuntu 24.04 com Gazebo Harmonic (gz-sim8, gz-plugin2), instale os headers
de desenvolvimento, CMake, um compilador C++17 e Python 3. A configuração
Jazzy usada no workflow é uma forma de obter o Gazebo; nenhum nó ROS 2 é
usado por este ensaio.

```bash
# A partir da raiz do repositório:
source /opt/ros/jazzy/setup.bash  # se instalado pelo caminho da CI
bash robotica-movel/07-equilibrio-gazebo/executar.sh /tmp/ep07-gazebo
```

Cada caso reinicia o mundo por 5 s simulados. Primeiro examine `resumo.json`:
o PD ficar em pé pode não bastar; a coluna de deslocamento final deve ser
interpretada junto da inclinação, velocidade média dos últimos 100 ms,
excursão máxima e número de comandos recortados. Os CSVs registram x, y, z,
inclinação, velocidades, rotação relativa de cada roda e torque antes/depois
do recorte. A diferença final entre odometria das rodas e posição mundial é
diagnóstico do pressuposto de rolamento, não medida direta da força no contato.

Os testes Python validam o formato, os eixos e os critérios com amostras
sintéticas; **não são resultados do Gazebo**. Os resultados físicos só vêm
dos CSVs gerados pelo Gazebo Harmonic. Nenhum resultado deste laboratório
valida hardware nem garante estabilidade para outra configuração de pernas.

## Câmera lateral

Com EGL, OGRE2 e FFmpeg disponíveis, execute também:

```bash
python3 robotica-movel/07-equilibrio-gazebo/capturar.py --saida /tmp/camera-ep07
```

O script ativa o sensor do próprio Gazebo, guarda os quadros originais,
confere o movimento e monta o vídeo e GIF comparativos. A faixa amarela
marca x = 0 e as marcas seguintes estão a 10 cm. O enquadramento é fixo:
se uma base sair da imagem, o CSV continua sendo a referência.


## Resultados verificados do reteste

| Gazebo Harmonic após 5 s | Posição x | Velocidade média nos últimos 100 ms | Inclinação final |
| --- | ---: | ---: | ---: |
| PD só de inclinação | +25,43 cm | +5,41 cm/s | +0,0040° |
| LQR projetado para torque | −0,038 cm | +0,107 cm/s | −0,0086° |

Pico de deslocamento no LQR: 3,20 cm. Nenhum controlador saturou após o ajuste
do PD. Simulação sem controle: pico de 92,44°. Foram 5.000 passos físicos por caso;
a câmera registrou 76 quadros distintos por controlador em uma execução separada.

![Captura da bancada Gazebo comparando o PD com o LQR](gazebo-ep07-pd-lqr.png)

![Gravação da câmera do Gazebo, com a linha amarela marcando a origem](gazebo-ep07-pd-lqr.gif)

[Execução da física](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50218936132) · [Execução da câmera e MP4](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50218936128).
