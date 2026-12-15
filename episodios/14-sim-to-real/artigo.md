# Robótica do Zero #14: Sim-to-Real, o que muda quando o robô sai do simulador?

O braço virtual chegou ao ângulo certo. O braço na bancada, com o mesmo código, ficou para baixo ou começou a oscilar. Antes de mexer no PID, faça três perguntas: entrou peso na ponta? Quanto tempo a leitura demora para chegar? O motor consegue aplicar o torque que o software pediu?

**Sim-to-Real** é transferir um controlador ou uma política desenvolvida em simulação para um sistema físico e medir se ela cumpre a mesma tarefa dentro de critérios definidos. O *reality gap* é a diferença entre o comportamento previsto e o observado. Ele pode vir da física, do sensor, do relógio ou do acionamento. A mesma ideia vale para PD, PID, MPC e Reinforcement Learning. Neste laboratório usamos PD + compensação da gravidade para isolar o problema, sem treino de rede neural.

## 1. Da simulação à bancada

O caminho é medir, modelar, testar em cenários separados e só então transferir.

![Quatro etapas: medir, modelar, validar e transferir. O laboratório para no terceiro passo.](figuras/caminho.png)

| Diferença | O que fazer no simulador | O que mediria na bancada |
| --- | --- | --- |
| Peso na ponta e centro de massa | Alterar torque gravitacional e inércia juntos | Pesar a carga e medir a distância ao pivô |
| Atrito e amortecimento | Variar resistência ao movimento | Medir decaimento e torque de partida, em ensaio seguro |
| Atraso e leitura enviesada | Entregar amostras anteriores e adicionar erro | Registrar aquisição, recepção e aplicação com relógios comparáveis, ou observar o sinal com instrumento |
| Acionamento saturado | Limitar o comando e variar a eficiência | Medir limites de torque/corrente com instrumentação apropriada |

Uma ordem prática: identificar primeiro o que dá para medir; variar o que resta de forma plausível; separar casos usados no ajuste dos casos de avaliação. **Identificação de sistema** estima parâmetros a partir de dados; **domain randomization** treina ou ajusta com uma família de ambientes, não com um único mundo. Aqui as faixas são didáticas, não estimativas de um braço real. A avaliação no MuJoCo troca o motor de física, mas continua sendo *sim-to-sim*. Uma placa real recebendo dados simulados seria *hardware-in-the-loop*: útil para testar integração e prazos, sem provar que o braço se move como previsto.

## 2. A conta na mão: 60 gramas já mudam tudo

O elo tem 0,30 m, massa de 0,30 kg e centro de massa a 0,15 m. A referência q = 0 é o braço horizontal. O peso do elo exige 0,30 × 9,81 × 0,15 = 0,44145 N·m para ficar parado. Se colocarmos **60 g na ponta**, a carga acrescenta 0,060 × 9,81 × 0,30 = 0,17658 N·m:

**τ para sustentar = 0,44145 + 0,17658 = 0,61803 N·m.**

No modelo ideal, à velocidade zero, isso já passa do limite de **0,60 N·m**, mesmo sem perda no acionamento. Não adianta aumentar o ganho: falta torque. A inércia também muda: J vai de 0,009 para 0,009 + 0,060 × 0,30² = **0,0144 kg·m²**. Isso muda a aceleração para um mesmo torque líquido.

Agora inclua o sensor: a 100 Hz, cada passo dura 10 ms. Se o atraso for de três amostras, o controlador recebe em k a leitura feita em k−3, ou 30 ms atrás. Um ganho mais agressivo pode reagir com força a um erro que já mudou de sinal. No laboratório atrasamos posição e velocidade, adicionamos viés e uma perturbação periódica à posição e mantemos o cálculo do erro de avaliação no estado verdadeiro da simulação. A perturbação periódica é reproduzível; não representa todo ruído de um sensor.

A animação põe três braços lado a lado: o ideal, o perturbado com ajuste nominal e o mesmo perturbado com ajuste randomizado.

![Animação de três braços simulados com mira, ângulo, torque e indicador de saturação.](figuras/sim-to-real.gif)

## 3. O mini-experimento reproduzível

Mantivemos a tarefa: mover o mesmo ombro para aproximadamente +13,75° e depois −9,17°. Cada execução usa 220 passos de 10 ms (2,2 s). Para os dois controladores, buscamos a mesma grade de 150 combinações de Kp, Kd e escala do feedforward, escolhendo o menor RMSE angular médio:

- **Ajuste nominal**: 16 estados iniciais, sem variação da dinâmica.
- **Ajuste randomizado**: 48 cenários com carga de 0 a 75 g, 0 a 40 ms de atraso, perdas, atrito e erro de leitura. São faixas sintéticas.
- **Teste separado e pareado**: 24 casos nominais, 64 reservados com as mesmas faixas mas outras combinações, e 24 cenários fora dessas faixas. Cada par recebe a mesma planta e perturbações, e os testes não escolhem os ganhos. O stress combina 130–160 g, atraso de 50–70 ms e acionamento mais fraco.

O melhor ponto da grade nominal foi **Kp 4,00; Kd 0,25; feedforward ×0,90**. O ajuste randomizado escolheu **Kp 1,00; Kd 0,18; feedforward ×1,12**. Isso não significa que reduzir Kp sempre ajuda; foi o resultado deste sistema, desta grade e deste objetivo.

O código Python gera as amostras, ajusta os ganhos e roda MuJoCo + Gymnasium. Python, C, Go e Rust executam o mesmo modelo portátil e conferem o mesmo CSV. O MuJoCo usa seu atrito de junta; o modelo portátil aproxima atrito por uma tangente hiperbólica. Não esperamos igualdade bit a bit entre os motores de física.

## 4. Resultado: o ajuste robusto ganha onde foi projetado para ganhar

A figura compara o erro médio no cenário nominal, no teste reservado e no stress.

![Gráfico: o ajuste nominal vence no ideal, o randomizado reduz o erro no reservado e ambos falham no stress.](figuras/resultados.png)

| Métrica no modelo portátil | Ajuste nominal | Ajuste randomizado |
| --- | ---: | ---: |
| RMSE médio, mundo nominal | 6,05° | 8,54° |
| RMSE médio, 64 cenários reservados | 15,88° | 13,09° |
| P90 do RMSE, 64 cenários reservados | 24,45° | 21,53° |
| Passos saturados, 64 cenários reservados | 71,26% | 43,46% |
| Sucessos, 64 cenários reservados | 37/64 | 37/64 |
| Sucessos, 24 cenários de stress | 0/24 | 0/24 |

Sucesso significa ficar dentro de **±5° durante os 30 passos finais**, não apenas cruzar o alvo. O RMSE mede o erro durante a tarefa toda. Por isso conseguimos melhorar o erro médio em **17,6%** no reservado sem aumentar o número de sucessos. No MuJoCo a tendência se repetiu: **15,92° → 13,11°** de RMSE no reservado e **38/64** sucessos para cada ajuste. No stress extremo, ambas as versões ficaram em **0/24** nos dois motores de física.

**Conclusão:** variar a dinâmica no ajuste ajudou a depender menos do mundo ideal. O preço foi mais erro no nominal, e o limite físico continuou existindo. Antes de levar o programa ao ESP32 e autorizar movimento, eu mediria inércia, atraso e torque disponível, ajustaria as faixas com essas medidas e definiria critérios de teste antes de ligar a malha. Aqui nenhuma transferência para robô real foi executada.

- [Código, diagramas, animação e testes](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/14-sim-to-real)
- [Peng et al., Sim-to-Real Transfer of Robotic Control with Dynamics Randomization](https://arxiv.org/abs/1710.06537)
- [Documentação de modelagem do MuJoCo](https://mujoco.readthedocs.io/en/latest/modeling.html)
