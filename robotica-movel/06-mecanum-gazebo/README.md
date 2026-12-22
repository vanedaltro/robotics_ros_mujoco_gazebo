# Episódio 6: plataforma Mecanum X no Gazebo Harmonic

O modelo tem 4 eixos motorizados e 48 roletes passivos, 12 por roda.
Os 52 movimentos são juntas físicas (não há plugin escrevendo a pose do chassi).
A origem do chassi está no centro dos eixos; +x frente, +y esquerda, +z para
cima. Os centros das rodas ficam em x = ±0,16 m, y = ±0,15 m. O centro de cada
rolete está a 0,046 m do eixo da roda e seu raio é 0,004 m, para raio nominal
de 0,050 m. O contato entre roletes e piso ainda depende das geometrias discretas.

O SDF inicial do [rascunho #7](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/pull/7)
tinha a inclinação de roletes espelhada relativa à matriz deste episódio.
Agora o segmento mais baixo de cada roda em repouso apresenta sinal de
inclinação em x/y de -, +, +, - na ordem FL, FR, RL, RR
(dianteira esquerda, dianteira direita, traseira esquerda, traseira direita).
A condição ideal sem movimento relativo na direção do eixo do rolete central
é (vx − Ω·yᵢ) ± (vy + Ω·xᵢ) = r·ωᵢ. Trocar as diagonais das rodas exige
atualizar a matriz e suas convenções; não basta renomear um deslocamento para o lado oposto.

## Executar

Com Gazebo Harmonic e cabeçalhos gz-sim8/gz-plugin2, CMake, C++17 e Python 3:
```sh
# Se estiver no contêiner ROS 2 Jazzy:
source /opt/ros/jazzy/setup.bash
bash robotica-movel/06-mecanum-gazebo/executar.sh ./saida-ep06
```

A execução headless usa o plugin didático MecanumLab, com referências de
velocidades das quatro rodas aplicadas às juntas. Não testa ponte ROS 2,
sensores físicos, controle nativo por tópicos ou motores reais.
Em cada caso, o chassi assenta por 0,5 s (rodas paradas) e recebe o comando por
2 s. São coletadas 2.001 linhas por cenário, incluindo a pose inicial e final
a cada 1 ms de tempo simulado. Os encoders simulados são independentes da
medição do movimento do chassi no mundo.

| Ensaio | ωFL, ωFR, ωRL, ωRR (rad/s) | Referência ideal em 2 s |
|---|---|---|
| Frente | +4, +4, +4, +4 | +0,40 m em x |
| Lateral | −4, +4, +4, −4 | +0,40 m em y |
| Giro | −1,86, +1,86, −1,86, +1,86 | +0,60 rad (34,38°) |

A verificação exige movimento no sentido correto e eixo principal dominante:
translação acima de 10 cm no eixo pedido, erro no outro eixo abaixo de
metade do principal e menos de 12° de giro; no modo giro, ângulo positivo de
pelo menos 10° e deslocamento abaixo de 10 cm. As rodas devem acompanhar a
referência em média a 0,35 rad/s; exige-se também altura plausível no chão.
São critérios de comportamento qualitativo, não certificação de precisão.
O JSON preserva posição, yaw e respectivos erros absolutos. Dados medidos
são resultados de simulação, não um teste em hardware.

## Resultado medido no CI

| Ensaio | Δx (cm) | Δy (cm) | Δyaw (°) | Resultado |
|---|---:|---:|---:|---|
| Frente | +43,78 | 0,00 | 0,00 | Passou |
| Lateral | −1,82 | +34,85 | −0,19 | Passou |
| Giro | −0,0024 | +0,0001 | +38,21 | Passou |

[Execução no GitHub Actions e telemetria](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50109638821).

![Câmera do Gazebo: reta, deslocamento lateral e giro, lado a lado](ep06-gazebo-replay.gif)

Na câmera, a guia azul indica +x e a verde, +y. [Execução da câmera e arquivos originais](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50112046341).

[Captura original do ensaio lateral](ep06-gazebo-lateral.png).

## Capturar vídeo

Com FFmpeg e suporte Ogre2/EGL (por exemplo Mesa no CI):
```sh
python3 robotica-movel/06-mecanum-gazebo/capturar.py --saida ./video-ep06
```
A câmera do próprio Gazebo grava os quadros PNG, codificados em GIF e MP4.
A guia azul é +x e a verde é +y; ambas são visuais sem colisão.
`--caso lateral` (ou `frente`/`giro`) captura apenas um movimento.
O teste numérico usa uma execução independente do renderizador. Um vídeo
que mostra movimento não significa por si só que o teste de isolamento passou.
