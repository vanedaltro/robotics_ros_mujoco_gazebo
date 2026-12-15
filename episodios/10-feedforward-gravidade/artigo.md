# Robótica do Zero #10: feedforward para compensar a gravidade

![Diagrama de um elo horizontal com pivô, centro de massa a 15 cm e carga a 30 cm](figuras/capa.png)

No [episódio 9](../09-pid-anti-windup/README.md), limitamos o torque e evitamos que o integral continuasse crescendo quando o motor saturava. Agora imagine o braço parado, já na horizontal e sem erro. Um PD puro manda **zero torque**. A gravidade, porém, está puxando. Se já sabemos quanto a barra pesa e onde está seu centro de massa, por que esperar ela cair?

A compensação gravitacional usa o modelo para calcular quanto torque equilibraria a junta na posição medida e soma esse valor ao feedback. O feedback ainda corrige movimento, erros do modelo e perturbações. Aqui o termo de compensação usa o ângulo **medido**; não é necessário conhecer o ângulo futuro.

## 1. Do desenho à fórmula

A barra uniforme tem massa m = 0,30 kg e comprimento L = 0,30 m. O centro de massa está a L/2 = 0,15 m do pivô. A carga de massa mₚ está na ponta, a L = 0,30 m. O ângulo q vale zero quando o braço aponta para +x e é positivo no sentido anti-horário. O peso aponta para −y. Portanto, só a distância horizontal até a linha do peso gera momento: r·cos(q).

    torque da gravidade = −g·(m·L/2 + mₚ·L)·cos(q)
    compensação         = +g·(m·L/2 + m̂ₚ·L)·cos(q)
    J                   = m·L²/3 + mₚ·L²

A massa real mₚ determina a física. A massa estimada m̂ₚ determina o que o controlador manda. Manter essas variáveis separadas é o que permite testar erro no modelo. A carga pontual entra também na inércia J, com a distância ao quadrado.

### As primeiras contas, à mão

- **Sem carga:** 0,30 × 9,81 × 0,15 = **0,44145 N·m** para manter a horizontal. Se começar parado em q = 0, o PD puro manda 0. Com J = 0,009 kg·m², a aceleração inicial é −49,05 rad/s². No passo de 10 ms com Euler semi-implícito, ω₁ = −0,4905 rad/s e q₁ ≈ **−0,281°**. Com compensação precisa e sem saturar, a aceleração é zero nesse estado inicial.
- **Com 40 g:** a carga acrescenta 0,040 × 9,81 × 0,30 = **0,11772 N·m**. O total necessário é **0,55917 N·m**, abaixo do limite de 0,60.
- **Com 100 g:** a carga acrescenta **0,29430 N·m**. O total é **0,73575 N·m**. Faltam 0,13575 N·m: nem PD, nem PID, nem um modelo perfeito conseguem sustentar aquele alvo com esse limite.

![Gráfico de torque para 0, 40 e 100 g; somente 100 g ultrapassa a linha de 0,60 N·m](figuras/limite-de-torque.png)

No modelo ideal, a carga pontual que esgota o torque na horizontal é (0,60 − 0,44145)/(9,81 × 0,30) ≈ **53,9 g**. Isso é um limite estático de um exercício, não uma capacidade nominal de carga: não deixa margem para acelerar, rejeitar perturbações ou aquecer o motor.

## 2. Onde entra no código

~~~python
pd = kp * (alvo - q) - kd * omega
ff = g * (m * L / 2 + massa_estimada * L) * math.cos(q)
pedido = pd + ff
aplicado = max(-limite, min(limite, pedido))
~~~

Some as parcelas **antes** de limitar. Se voltar a usar o PID do episódio 9, a decisão do anti-windup deve olhar o pedido **total** (incluindo feedforward e o I proposto), não só a parcela do PID. Neste laboratório usamos PD sem integral de propósito: a comparação deixa visível o erro que sobra quando o modelo da carga está errado.

## 3. O que mudou com o mesmo PD?

Todos começam a −30°, com alvo 0°, Kp = 2, Kd = 0,25, período de 10 ms e limite de ±0,60 N·m. A diferença é se há carga e se o modelo conhece essa carga. O erro abaixo é o **ângulo final em relação ao alvo**, aos 8 s, não o pico da resposta.

| Cenário | Ângulo final | Torque final | Intervalos saturados |
|---|---:|---:|---:|
| PD, sem carga | −12,35° | 0,43123 N·m | 7/800 |
| PD + feedforward, sem carga | 0,00° | 0,44145 N·m | 11/800 |
| PD + feedforward, 40 g não previstos | −3,37° | 0,55820 N·m | 26/800 |
| PD + feedforward, 40 g modelados | 0,00° | 0,55917 N·m | 29/800 |
| PD + feedforward, 100 g modelados | −35,33° | 0,60000 N·m | 800/800 |

![O mesmo alvo com PD sem carga, com compensação sem carga e com compensação com 100 g](figuras/respostas.png)

![Animação do braço: ângulo e torque aplicado mudam ao longo do tempo em três cenários](figuras/braco-feedforward.gif)

Com os 40 g desconhecidos, o braço leva uma diferença de posição para que o P produza a parcela que o modelo esqueceu. Com 100 g, ele não sustenta o alvo e cai para uma posição mais baixa, onde o braço de alavanca horizontal é menor. O valor previsto pela condição 0,73575·cos(q) = 0,60, no lado negativo, é aproximadamente −35,36°. Sem carga, a compensação zera o erro final no modelo, mas de **7 para 11** intervalos de saturação: acertar a posição final não quer dizer economizar torque em todo instante.

## 4. Do modelo para o simulador

- **Python, Go, Rust e C:** mesmas tabelas na precisão impressa. Cinco testes cobrem conta estática, equilíbrio, erro de carga e limite.
- **MuJoCo 4.1.0:** mesmo motor e mesmas condições; as cinco trajetórias conferiram com o modelo analítico a até **6,66 × 10⁻¹⁶ rad**. Isso verifica a implementação com a física e o integrador alinhados, não desempenho em hardware. [Referência do motor MJCF](https://mujoco.readthedocs.io/en/stable/XMLreference.html#actuator-motor).
- **Gymnasium 1.4.0:** o ambiente analítico passou no validador e as **4.000 transições** foram conferidas. Não houve treino. Em **Gazebo + ROS 2**, o roteiro segue o [episódio 9](../09-pid-anti-windup/gazebo-ros2.md), mas não foi executado aqui.

**Daqui para um braço de dois elos:** o cálculo fica vetorial, τ = Kp·(qₐ − q) − Kd·q̇ + ĝ(q). Para o plano vertical, com q₂ relativo ao primeiro elo e payload na ponta, o termo da segunda junta é g·(m₂c₂ + mₚL₂)·cos(q₁+q₂). No ombro, some esse termo a g·[m₁c₁ + (m₂+mₚ)L₁]·cos(q₁). c₁ e c₂ são as distâncias de cada junta ao centro de massa do respectivo elo. Cada junta tem seu próprio limite; o laboratório deste episódio testa apenas um elo.

[Instruções e código em quatro linguagens](README.md)
