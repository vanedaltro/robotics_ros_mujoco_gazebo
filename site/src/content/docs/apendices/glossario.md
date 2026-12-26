---
title: "Glossário: as siglas e as palavras"
description: "O texto diz que o EKF corrige a pose com a IMU e você travou em três palavras de uma vez. Cada termo do livro em uma frase, com o capítulo que o explica."
---

"O EKF corrige a pose com a IMU." Três palavras estranhas em uma frase só. Aqui cada uma vira uma linha, e o número ao lado leva ao capítulo que a explica de verdade.

São 120 termos. Para achar um deles, use a busca do navegador, com Ctrl+F ou ⌘F. Se o que travou você foi uma **letra** de fórmula, vá aos [símbolos e unidades](/apendices/simbolos/).

## A

| Termo | O que é | Capítulo |
|---|---|---|
| **A\*** | busca o caminho mais curto no mapa usando um palpite da distância que falta | [3.8](/robos-moveis/planejamento/) |
| **Ackermann** | direção de carro: cada roda da frente vira um ângulo diferente para as quatro rolarem sem arrastar | [3.5](/robos-moveis/ackermann/) |
| **ADC** | conversor analógico-digital: transforma uma tensão em número | [9.17](/robo-real/pinos-e-barramentos/) |
| **Amortecimento** | o que tira energia do movimento e faz a oscilação morrer | [2.2](/fisica/rampa-atrito-e-mola/) |
| **Anti-windup** | impede a integral do PID de acumular erro enquanto o motor já está no limite | [5.2](/controle/pid/) |
| **Árvore de comportamento** | jeito de organizar decisões em sequência e em plano B, sem um emaranhado de setas | [9.6](/robo-real/arvore-de-comportamento/) |
| **Atenção** | mecanismo em que cada pedaço da imagem ou da frase decide para quais outros olhar | [11.5](/visao/vision-transformer/) |
| **Atraso** | tempo entre o que aconteceu e a reação do comando. Come a estabilidade | [5.5](/controle/amostragem-e-atraso/) |
| **Autovalor** | quanto uma matriz estica uma direção que ela não gira. Num sistema, diz se ele acalma ou explode | [1.12](/matematica/autovalores-e-svd/) |

## B

| Termo | O que é | Capítulo |
|---|---|---|
| **Barreira (CBF)** | filtro que mexe no comando só o suficiente para o robô não sair da região segura | [5.16](/controle/barreiras/) |
| **Bitola** | distância entre as rodas da esquerda e da direita | [3.2](/robos-moveis/base-diferencial/) |
| **BMS** | placa que vigia as células de uma bateria e corta a saída no exagero | [9.22](/robo-real/bateria-e-seguranca/) |
| **Brushless** | motor sem escovas, de três fios. Quem troca a corrente de lugar é o circuito | [9.8](/robo-real/motor-brushless/) |

## C

| Termo | O que é | Capítulo |
|---|---|---|
| **CAN** | rede de dois fios em que a mensagem mais importante passa na frente | [9.20](/robo-real/can/) |
| **Centro de massa** | o ponto em que o peso todo parece estar | [2.4](/fisica/rotacao-e-torque/) |
| **Cinemática direta** | dos ângulos das juntas para a posição da ponta | [4.3](/bracos/braco-de-dois-elos/) |
| **Cinemática inversa** | da posição da ponta para os ângulos. Pode ter duas respostas, ou nenhuma | [4.4](/bracos/cinematica-inversa/) |
| **Cone de atrito** | as direções em que uma força empurra sem escorregar | [4.12](/bracos/vinculos/) |
| **Convolução** | passar o mesmo filtro pequeno pela imagem ou pelo sinal inteiro | [11.2](/visao/redes-convolucionais/) |
| **Covariância** | quanto duas incertezas andam juntas | [6.2](/estimacao/bayes-e-covariancia/) |
| **Crítico** | a rede que dá nota para a situação, enquanto a política escolhe a ação | [8.7](/rl/gradiente-de-politica/) |
| **Currículo** | treinar do fácil para o difícil | [8.15](/rl/memoria-e-curriculo/) |

## D

| Termo | O que é | Capítulo |
|---|---|---|
| **Denavit–Hartenberg (DH)** | receita de quatro números por junta para descrever um braço | [4.7](/bracos/denavit-hartenberg/) |
| **Deriva** | erro pequeno que se soma sem parar, como o do giroscópio | [6.3](/estimacao/imu/) |
| **Derivada** | a velocidade com que uma coisa muda | [1.7](/matematica/derivadas/) |
| **Desconto** | número entre 0 e 1 que faz a recompensa de amanhã valer menos que a de hoje | [8.2](/rl/mdp-e-retorno/) |
| **DQN** | Q-learning com uma rede neural no lugar da tabela | [8.6](/rl/dqn/) |

## E

| Termo | O que é | Capítulo |
|---|---|---|
| **EKF** | filtro de Kalman estendido: troca a curva por uma reta em volta da estimativa atual | [6.5](/estimacao/ekf/) |
| **Elo** | a peça rígida entre duas juntas | [4.1](/bracos/elos-e-juntas/) |
| **Encoder** | sensor que conta quanto o eixo girou | [9.17](/robo-real/pinos-e-barramentos/) |
| **Entropia** | quanto uma política ainda varia as escolhas. O SAC dá prêmio por ela | [8.9](/rl/sac/) |
| **Espaço de estados** | descrever o sistema por uma lista de números e a regra de como ela muda | [5.9](/controle/espaco-de-estados/) |
| **Estado** | o mínimo que você precisa saber agora para prever o que vem depois | [2.9](/fisica/estado/) |

## F

| Termo | O que é | Capítulo |
|---|---|---|
| **Feedforward** | o comando calculado antes de o erro aparecer | [5.3](/controle/feedforward/) |
| **FOC** | controle de campo orientado: faz o motor brushless obedecer em torque | [9.9](/robo-real/foc/) |
| **Força contraeletromotriz** | tensão que o motor gera ao girar e que segura a própria corrente | [9.7](/robo-real/motores-e-baterias/) |
| **Fourier** | separar um sinal nas frequências que o formam | [5.7](/controle/fourier/) |
| **Função de transferência** | a relação entre entrada e saída, escrita com a letra s | [2.10](/fisica/laplace/) |

## G

| Termo | O que é | Capítulo |
|---|---|---|
| **Gazebo** | simulador de robôs muito usado com ROS 2 | [9.1](/robo-real/ros2-e-gazebo/) |
| **GPIO** | pino de entrada ou saída comum da placa | [9.17](/robo-real/pinos-e-barramentos/) |
| **Gradiente** | a direção em que uma função de várias variáveis sobe mais depressa | [1.11](/matematica/varias-variaveis/) |
| **Graus de liberdade** | quantos números bastam para dizer a posição de tudo | [4.2](/bracos/monte-um-robo/) |
| **Gymnasium** | a tomada padrão entre um ambiente e um algoritmo de RL | [8.10](/rl/recompensa-e-ambiente/) |

## H

| Termo | O que é | Capítulo |
|---|---|---|
| **HIL e SIL** | testar o controle contra um robô simulado, com a placa de verdade (HIL) ou só com o programa (SIL) | [9.10](/robo-real/tempo-real/) |
| **Homogênea (matriz)** | matriz que guarda rotação e posição juntas | [3.1](/robos-moveis/referenciais-no-plano/) |

## I

| Termo | O que é | Capítulo |
|---|---|---|
| **I2C** | conversa de dois fios em que cada peça tem um endereço | [9.18](/robo-real/i2c-e-spi/) |
| **Identificação** | descobrir os números do modelo a partir de medidas | [6.7](/estimacao/identificacao/) |
| **Imitação** | aprender copiando demonstrações | [11.9](/visao/imitacao/) |
| **Impedância** | fazer o braço se comportar como uma mola com amortecedor ao encostar | [11.10](/visao/impedancia/) |
| **IMU** | chip com giroscópio e acelerômetro | [6.3](/estimacao/imu/) |
| **Inércia (momento de)** | a preguiça de um corpo para começar ou parar de girar | [2.4](/fisica/rotacao-e-torque/) |
| **Integral** | a soma de muitos pedacinhos | [1.10](/matematica/integrais/) |
| **IoU** | quanto duas caixas se sobrepõem, de 0 a 1 | [11.3](/visao/yolo/) |

## J

| Termo | O que é | Capítulo |
|---|---|---|
| **Jacobiano** | a matriz que leva a velocidade das juntas à velocidade da ponta | [4.5](/bracos/jacobiano/) |
| **Jerk** | a variação da aceleração. É o tranco | [4.16](/bracos/trajetorias/) |
| **Junta** | o encaixe que deixa um elo se mover em relação ao outro | [4.1](/bracos/elos-e-juntas/) |

## K

| Termo | O que é | Capítulo |
|---|---|---|
| **Kalman (filtro de)** | mistura previsão e medida, pesando cada uma pela confiança | [6.4](/estimacao/kalman/) |

## L

| Termo | O que é | Capítulo |
|---|---|---|
| **Lagrange** | achar as equações do movimento pela energia, sem desenhar cada força | [4.9](/bracos/lagrange/) |
| **Laplace** | transforma equação diferencial em álgebra | [2.10](/fisica/laplace/) |
| **Linearização** | trocar a curva pela reta que encosta nela, perto de um ponto | [5.9](/controle/espaco-de-estados/) |
| **LQG** | LQR usando a estimativa de um filtro de Kalman | [6.6](/estimacao/lqg/) |
| **LQR** | ganho que equilibra o erro e o esforço por um custo escolhido por você | [5.10](/controle/lqr/) |
| **Lyapunov (função de)** | uma espécie de energia que, se só diminui, prova que o sistema acalma | [5.15](/controle/lyapunov/) |

## M

| Termo | O que é | Capítulo |
|---|---|---|
| **Malha fechada** | medir, comparar, corrigir e medir de novo | [5.1](/controle/malha-de-controle/) |
| **Máquina de estados** | lista de momentos do robô e as regras para passar de um a outro | [9.5](/robo-real/maquina-de-estados/) |
| **Margem de fase** | quanto atraso a malha ainda aguenta antes de oscilar | [5.6](/controle/resposta-em-frequencia/) |
| **MDP** | processo de decisão de Markov: estados, ações, recompensas e chances | [8.2](/rl/mdp-e-retorno/) |
| **Mecanum** | roda com rolinhos inclinados que deixa o robô andar de lado | [3.6](/robos-moveis/mecanum/) |
| **Mínimos quadrados** | achar o ajuste com a menor soma dos erros ao quadrado | [1.13](/matematica/minimos-quadrados/) |
| **MJCF** | o arquivo XML que descreve um robô para o MuJoCo | [7.1](/robo-real/mujoco/) |
| **Modelo de mundo** | rede que aprende a prever o que acontece, para o robô treinar dentro dela | [8.18](/rl/modelos-de-mundo/) |
| **MoveIt** | programa do ROS que planeja o movimento de braços sem bater em nada | [11.11](/visao/moveit/) |
| **MPC** | planeja alguns passos à frente, executa o primeiro e planeja de novo | [5.13](/controle/mpc/) |
| **MuJoCo** | o simulador de física deste livro | [7.1](/robo-real/mujoco/) |

## N

| Termo | O que é | Capítulo |
|---|---|---|
| **Nav2** | a navegação do ROS 2: mapa, caminho e desvio | [9.3](/robo-real/nav2/) |
| **Newton–Euler** | dinâmica pelas forças e torques de cada elo, um por um | [4.11](/bracos/newton-euler/) |
| **NMS** | entre caixas repetidas do mesmo objeto, fica a melhor | [11.3](/visao/yolo/) |

## O

| Termo | O que é | Capítulo |
|---|---|---|
| **Observador** | calcula o que não se mede a partir do que se mede | [6.6](/estimacao/lqg/) |
| **Odometria** | estimar onde se está somando o que as rodas giraram | [3.3](/robos-moveis/odometria/) |

## P

| Termo | O que é | Capítulo |
|---|---|---|
| **Partículas (filtro de)** | muitos palpites de posição; sobrevivem os que combinam com o sensor | [6.9](/estimacao/particulas/) |
| **PCNT** | contador de pulsos do ESP32, que trabalha sem o processador | [9.17](/robo-real/pinos-e-barramentos/) |
| **PID** | corrige pelo erro de agora, pelo acumulado e pela tendência | [5.2](/controle/pid/) |
| **Pitch, roll e yaw** | inclinar para a frente, tombar de lado e girar o rumo. Em português: arfagem, rolagem e guinada | [4.6](/bracos/rotacoes-3d/) |
| **Política** | a regra que escolhe a ação em cada estado | [8.2](/rl/mdp-e-retorno/) |
| **Polo** | número que diz com que pressa, e com quanta oscilação, um sistema responde | [5.9](/controle/espaco-de-estados/) |
| **Ponte H** | quatro chaves que deixam o motor girar para os dois lados | [9.17](/robo-real/pinos-e-barramentos/) |
| **Pose** | posição e orientação juntas | [3.1](/robos-moveis/referenciais-no-plano/) |
| **PPO** | algoritmo de RL que melhora a política em passos curtos, com um limite de mudança | [8.8](/rl/ppo/) |
| **Programação quadrática (QP)** | achar o melhor comando com custo quadrático e limites retos | [5.12](/controle/programacao-quadratica/) |
| **PWM** | ligar e desligar tão rápido que o motor sente só a média | [9.14](/robo-real/microcontrolador/) |

## Q

| Termo | O que é | Capítulo |
|---|---|---|
| **Q-learning** | aprender quanto vale cada ação em cada estado, sem modelo | [8.4](/rl/q-learning/) |
| **Quantização** | guardar os números da rede em 8 bits, para caber no chip | [9.15](/robo-real/quantizacao/) |
| **Quatérnio** | quatro números que guardam uma rotação 3D sem travar | [4.14](/bracos/quaternios/) |

## R

| Termo | O que é | Capítulo |
|---|---|---|
| **Recompensa** | a nota que o ambiente dá a cada passo | [8.10](/rl/recompensa-e-ambiente/) |
| **Redução** | engrenagens que trocam velocidade por torque | [9.7](/robo-real/motores-e-baterias/) |
| **Referencial** | de onde se mede: do mundo, do robô ou da câmera | [3.1](/robos-moveis/referenciais-no-plano/) |
| **RK4** | método que calcula quatro inclinações por passo e erra muito menos que Euler | [2.8](/fisica/simulacao-numerica/) |
| **RL** | aprendizagem por reforço: aprender por tentativa, erro e nota | [8.1](/rl/do-controle-ao-aprendizado/) |
| **RL offline** | aprender só com dados já gravados | [8.17](/rl/offline/) |
| **ROS 2** | conjunto de programas e regras para as partes do robô conversarem | [9.1](/robo-real/ros2-e-gazebo/) |

## S

| Termo | O que é | Capítulo |
|---|---|---|
| **SAC** | algoritmo de RL que busca recompensa e variedade ao mesmo tempo | [8.9](/rl/sac/) |
| **Saturação** | o motor chegou ao limite e não dá mais, por mais que você peça | [5.2](/controle/pid/) |
| **Sim-to-real** | levar para o robô de verdade o que foi aprendido na simulação | [8.11](/rl/sim-to-real/) |
| **Singularidade** | posição em que o braço perde uma direção de movimento | [4.5](/bracos/jacobiano/) |
| **SLAM** | fazer o mapa e se achar nele ao mesmo tempo | [6.10](/estimacao/slam/) |
| **Sorteio de domínio** | treinar em muitas simulações diferentes para aguentar a realidade | [8.11](/rl/sim-to-real/) |
| **SPI** | conversa rápida com um fio de escolha por peça | [9.18](/robo-real/i2c-e-spi/) |
| **Subatuado** | tem menos motores que movimentos possíveis, como o R180 | [X2](/aprofundamentos/multicorpos/) |
| **SVD** | separa uma matriz em girar, esticar e girar | [1.13](/matematica/minimos-quadrados/) |

## T

| Termo | O que é | Capítulo |
|---|---|---|
| **Taylor** | trocar uma função complicada por uma soma simples perto de um ponto | [1.9](/matematica/exponencial-e-taylor/) |
| **Torque** | a força que gira: força vezes a distância até o eixo | [2.4](/fisica/rotacao-e-torque/) |
| **Torque calculado** | usar o modelo do braço para cancelar o peso e a inércia, e deixar o PD só com o resto | [5.3](/controle/feedforward/) |
| **Transformer** | rede feita de camadas de atenção | [11.5](/visao/vision-transformer/) |

## U

| Termo | O que é | Capítulo |
|---|---|---|
| **UART** | conversa simples de dois fios entre duas placas | [9.19](/robo-real/mensagem-inteira/) |
| **URDF** | o arquivo que descreve elos e juntas para o ROS | [9.2](/robo-real/urdf/) |

## V

| Termo | O que é | Capítulo |
|---|---|---|
| **Vínculo** | uma ligação que proíbe algum movimento e cobra uma força por isso | [4.12](/bracos/vinculos/) |
| **VTOL** | aeronave que sobe na vertical e voa como avião | [V17](/voo/vtol/) |

## W

| Termo | O que é | Capítulo |
|---|---|---|
| **Watchdog** | cronômetro que reinicia a placa se o programa parar de dar sinal | [9.14](/robo-real/microcontrolador/) |

## Y

| Termo | O que é | Capítulo |
|---|---|---|
| **YOLO** | rede que acha os objetos da imagem em uma passada só | [11.3](/visao/yolo/) |

## Z

| Termo | O que é | Capítulo |
|---|---|---|
| **ZMP** | o ponto do chão em que a força do pé se equilibra. Saiu da sola, o robô tomba | [P1](/pernas-avancado/zmp/) |

**Próximo:** [Z3 · Caderno de verificação](/apendices/verificacao/)
