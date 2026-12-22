# Robótica do Zero #15: do PID ao Reinforcement Learning com Gymnasium

O braço chega perto do alvo, mas ainda está passando rápido demais. Conta como acerto? Neste laboratório, não. Ele precisa ficar na faixa por 15 leituras consecutivas. Esse detalhe muda o resultado: um controlador teve erro médio menor e, mesmo assim, completou menos episódios.

![Braço de uma junta, do controle ao RL](figuras/capa.png)

## 1. O que muda quando o braço vira um ambiente?

Nos capítulos de [PID](../09-pid-anti-windup/) e [MPC](../11-mpc/) escrevemos as regras que escolhem o torque. Em Reinforcement Learning (RL), usamos interações para ajustar uma política: uma regra que transforma o que ela observa em uma ação. O ambiente continua responsável por avançar a física, calcular a recompensa e informar se a tarefa acabou. O PID e o MPC entram aqui como duas referências fixas, sem treinamento.

O laboratório reaproveita o ombro vertical de um elo ativo de 30 cm. O desenho representa o alvo angular em cinza e o elo em movimento em azul ou amarelo. Com 30 cm, uma tolerância de ±2° no ombro corresponde a cerca de ±10,5 mm de arco na ponta: 0,30 × (2π/180) ≈ 0,01047 m.

![Ciclo: observação, ação e resposta do ambiente](figuras/ciclo.png)

A cada **10 ms**, o Gymnasium devolve a observação `[q, ω, q_alvo, permanência/15, passo/200]`. q e q_alvo estão em radianos, ω em rad/s. A ação é um número entre −1 e +1. O MuJoCo aplica **τ = 0,60 × ação** em N·m. O valor enviado é limitado a esse intervalo. Os controladores usam posição, velocidade e alvo; não recebem a massa extra, o amortecimento nem o tamanho do impulso. Para uma política aprendida, isso significa **observação parcial**: dois braços podem mostrar o mesmo ângulo e responder de forma diferente ao mesmo torque.

## 2. A primeira recompensa, na mão

Imagine uma ação de **+0,50**. Ela pede **+0,30 N·m**. Depois do passo, o sensor simulado informa q = 0,10 rad e ω = 0,40 rad/s. O alvo é q* = 0,20 rad.

- Erro: e = q* − q = +0,10 rad, a mesma convenção do episódio 9.
- Posição: e² = 0,0100.
- Velocidade: 0,03ω² = 0,0048.
- Ação normalizada: 0,04a² = 0,0100.
- Recompensa: **r = −(0,0100 + 0,0048 + 0,0100) = −0,0248**.

A penalidade de ação é uma escolha de projeto. Ela não mede energia em joules. O bônus de +2 entra quando **15 amostras seguidas** ficam em |e| ≤ 2° e |ω| ≤ 0,20 rad/s. Se uma leitura sai da banda, o contador volta a zero. Fora de ±60° o ambiente encerra por falha e aplica −2. As balizas são do exemplo simulado, não limites certificados para um braço físico.

```python
obs, info = env.reset(seed=15)
obs, reward, terminated, truncated, info = env.step([0.50])
if terminated or truncated:
    obs, info = env.reset()
```

### Do passo ao ensaio inteiro

Uma recompensa julga um passo. A política precisa pensar no ensaio, então somamos as recompensas dando menos peso às distantes. É o **retorno**:

```text
G = r₀ + γ·r₁ + γ²·r₂ + ...
```

Com γ = 0,9 e as recompensas −0,02, −0,01 e +2: G = −0,02 − 0,009 + 1,62 = **1,591**. O bônus do fim domina, mesmo descontado por dois passos. Com γ = 0,5, G cai para 0,475: quanto menor o γ, menos o futuro pesa na decisão de agora.

As peças desse problema têm nome, **processo de decisão de Markov** (MDP): estado, ação, regra que leva ao próximo estado, recompensa e γ. "De Markov" quer dizer que o estado atual basta para prever o próximo. Aqui a carga escondida quebra essa hipótese, e por isso falamos em observação parcial.

O **valor** de um estado é o retorno médio esperado a partir dele. Dá para estimá-lo sem esperar o fim: valor ≈ r + γ × (valor do próximo estado). Esse lado direito é o **alvo TD**, de *temporal difference*. **PPO** e **SAC** são dois algoritmos que ajustam a política com essas estimativas; o [T12](../../robotica-movel/r180/teoria/T12-ppo.ipynb) explica o PPO.

**`terminated`** indica que o braço cumpriu a tarefa ou saiu da faixa. **`truncated`** significa que o coletor encerrou o episódio depois de 200 passos, sem vitória nem falha. Se a tarefa termina exatamente no passo 200, este laboratório registra a terminação. Em um alvo TD, o corte artificial da coleta não é, por si só, motivo para zerar a estimativa do valor do estado seguinte. [Gymnasium: limites de tempo](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/).

## 3. Duas referências antes de treinar

O **PID** corrige o erro com compensação nominal de gravidade e congela a integral quando ela agravaria a saturação. O **MPC discreto** simula 25 combinações de dois blocos de torque, cada bloco com oito passos. Escolhe pelo custo de previsão e aplica só o primeiro comando. A próxima leitura reabre o planejamento. A grade tem apenas cinco níveis de torque por bloco, e o modelo interno não conhece a carga extra. O custo do planejador também não é a função de recompensa do ambiente.

![Comparação animada: PID e MPC no mesmo caso de teste](figuras/comparar.gif)

**Como comparar.** Congelamos ambos antes de rodar 48 casos seedados e pareados, com estados iniciais, alvos, cargas, atritos viscosos e impulsos iguais para os dois. Esses casos não foram usados para ajustar ganhos. O impulso é aplicado na décima primeira decisão se o braço ainda está ativo. Medimos sucesso, RMSE angular, integral ∫τ²dt em (N·m)²·s e P95 do tempo que a função de decisão leva no CPU. O cronômetro não inclui sensores, ROS 2, comunicação, nem avanço do MuJoCo.

## 4. O erro caiu. Por que o MPC perdeu mais episódios?

![Resultados das duas referências em 48 casos](figuras/resultados.png)

| Medida | PID | MPC discreto |
|---|---:|---:|
| Sucessos | **48/48** | 15/48 |
| Cortes por tempo | 0/48 | 33/48 |
| Saídas da faixa de ±60° | 0/48 | 0/48 |
| RMSE médio por episódio | 9,77° | **8,23°** |
| ∫τ²dt médio | **0,174** | 0,420 |
| Duração média | 0,63 s | 1,55 s |
| P95 da decisão no CPU, arredondado | **5 µs** | 184 µs |

O MPC da grade aproximou o braço do alvo, mas frequentemente não acumulou as 15 amostras estáveis necessárias. O vídeo mostra um desses casos. As durações variam: a trajetória de quem fica até o corte pode conter mais trechos quase parados, e ∫τ²dt cresce com o tempo de atuação. Por isso RMSE e esforço calculados até o fim de cada episódio **não** são comparações isoladas em horizonte fixo. E o resultado não é um veredito sobre MPC em geral: outra grade, outro modelo ou outro custo podem mudar a disputa.

**Conclusão:** começaria com o PID como referência deste braço. Antes de treinar PPO ou SAC, congelaria o critério, reservaria outro lote de teste e manteria os mesmos limites e perturbações. Compararia a política aprendida com os controladores em casos pareados, separando acerto, tempo, esforço e custo de decisão. Se a meta inclui reagir à carga não observada, vale testar histórico de observações e ações ou estimação de estado. Este capítulo cria o ambiente, mede as referências e faz a ponte com a [trilha de RL](https://github.com/vanedaltro/ml_rl_robotics/tree/main/rl-em-5-minutos). Ele não treina uma política e não valida Gazebo, ESP32 ou hardware físico.

[Ambiente, scripts, testes e animação no GitHub](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/15-ponte-para-rl) · [API Gymnasium](https://gymnasium.farama.org/api/env/) · [Dinâmica no MuJoCo](https://mujoco.readthedocs.io/en/stable/computation/index.html)
