# Robótica do Zero #9: PID e anti-windup quando o motor chega ao limite

![Braço de um elo e picos de ultrapassagem com e sem anti-windup](figuras/capa.png)

No [episódio 7](../07-dinamica-torque/README.md), calculamos o torque para segurar um braço. No [8](../08-encoders-e-velocidade/README.md) e no [extra 8.5](../08-5-kalman/README.md), estimamos posição e velocidade. Agora fechamos a malha: com uma meta e duas medições, quanto torque mandamos para a junta?

Imagine que o braço comece 30° abaixo da horizontal. O controlador pede 1,10 N·m, mas o motor só entrega 0,60. Parece suficiente cortar o pedido no limite. Só que, enquanto o braço ainda está longe, a parcela integral pode continuar crescendo. Quando o braço chega perto da meta, parte daquele esforço acumulado continua empurrando a junta. Esse acúmulo é o *integrator windup*.

## 1. Da junta ao código

Use um elo uniforme de massa m = 0,30 kg e comprimento L = 0,30 m. A junta gira no plano xy em torno de +z, com ângulo q = 0 quando o elo aponta para +x. O centro de massa fica em L/2. O peso aponta para −y: seu braço de alavanca horizontal é (L/2)·cos(q), por isso o torque gravitacional é −mg(L/2)·cos(q).

Para uma barra fina em torno da ponta, J = mL²/3 = 0,009 kg·m². Com amortecimento b = 0,02 N·m·s/rad:

    e = q_alvo − q
    P = Kp·e
    ΔI = Ki·e·Δt
    D = −Kd·ω
    pedido = P + I + D
    τ = limitar(pedido, −0,60, +0,60)
    J·aceleração = τ − mg(L/2)·cos(q) − b·ω

O código guarda I em N·m, já com Ki aplicado. Kp, Ki e Kd valem 2, 10 e 0,25 nas unidades compatíveis com radianos, segundos e torque. São escolhas didáticas, não ganhos para instalar num robô. D usa a derivada da **medição** para evitar que um salto na referência entre diretamente no termo derivativo. Ruído na medição ainda pode afetá-lo.

![Diagrama do PID: medir, calcular, limitar e aplicar, com a decisão do integrador](figuras/fluxo-pid.png)

### O que cada parcela faz, e de onde saem os ganhos

- **P** é uma mola presa à meta. Mais P puxa mais forte e responde mais rápido, mas tende a passar do ponto.
- **D** é o amortecedor. Freia proporcionalmente à velocidade.
- **I** soma o erro que insiste. É quem sustenta o peso sem precisar de erro. Demais, atrasa a resposta e balança.

Sem I e com o peso compensado, a junta obedece a J·ë + (Kd + b)·ė + Kp·e = 0, igual a uma mola com amortecedor. Dois números resumem essa equação:

```text
rapidez        ωₙ = √(Kp/J)             = √(2/0,009)          ≈ 14,9 rad/s
amortecimento  ζ  = (Kd + b)/(2√(Kp·J)) = 0,27/(2√(2·0,009))  ≈ 1,01
```

Com ζ < 1 a junta oscila, e com ζ = 1 chega o mais rápido possível sem passar. **Para escolher ganhos**, faça o caminho inverso: decida ωₙ e ζ, calcule Kp = J·ωₙ² e Kd = 2ζ√(Kp·J) − b, e só depois suba Ki aos poucos. A ultrapassagem que veremos abaixo nasce do I. No mesmo ensaio, só P e D com o peso compensado não passam da meta. Com o I e um motor sem limite, a junta passa 4,7°. Com o limite de 0,60 N·m, passa 7,5°.

O laço abaixo atualiza a velocidade e depois usa a velocidade **nova** na posição. Esse método se chama Euler semi-implícito. O caderno [Estabilidade](../../teoria/03-estabilidade.ipynb) compara com os outros.

## 2. Os primeiros 10 ms, à mão

1. A meta é 0 rad. A junta começa em q = −π/6 rad e ω = 0. Logo e ≈ 0,5236 rad, P ≈ 1,0472 N·m e D = 0.
2. Em Δt = 0,01 s, o I proposto cresce 10 × 0,5236 × 0,01 ≈ **0,05236 N·m**. Sem proteção, o pedido fica 1,09956 N·m. Com proteção, I fica zero e o pedido efetivo fica 1,04720 N·m. Os dois motores aplicam **o mesmo 0,60 N·m**.
3. A gravidade puxa com módulo 0,44145·cos(−π/6) ≈ 0,38231 N·m e ainda não há amortecimento. Assim, a aceleração é (0,60 − 0,38231)/0,009 ≈ **24,19 rad/s²**.
4. Atualize primeiro ω, depois q: ω₁ = 0,24188 rad/s e q₁ ≈ −0,52118 rad. Aplique a conta mais uma vez. Aos 20 ms, ainda são 0,60 N·m de torque nos dois testes, mas I já vale **0,10448 N·m** sem proteção e **zero** com proteção.

## 3. Anti-windup por integração condicional

O código calcula primeiro o pedido com o I proposto. Se ultrapassa +0,60 e ΔI é positivo, ou cai abaixo de −0,60 e ΔI é negativo, não acumule. Se o erro muda de sinal e ΔI ajuda a trazer o pedido de volta, permita a atualização.

~~~python
erro = alvo - q
base = kp * erro - kd * omega
delta_i = ki * erro * dt
tentativa = base + integral + delta_i

fora_para_cima = tentativa > limite and delta_i > 0
fora_para_baixo = tentativa < -limite and delta_i < 0
if not (fora_para_cima or fora_para_baixo):
    integral += delta_i

torque = max(-limite, min(limite, base + integral))
~~~

Limitar só o torque protege o comando; controlar a integração evita acumular pedido inútil. Neste laboratório o limite está no próprio software. Na prática, se o drive aplica um limite diferente (corrente, temperatura, alimentação ou outra malha), o controlador precisa conhecer o torque realmente disponível. Outra opção é *back-calculation*, que devolve ao integrador a diferença entre o comando pedido e o efetivamente aplicado. [Referência de clamping e back-calculation](https://www.mathworks.com/help/simulink/slref/anti-windup-control-using-a-pid-controller.html).

## 4. O resultado: mesmo motor, menos ultrapassagem

![Comparação do ângulo e do torque aplicado ao longo do tempo](figuras/resultado.png)

![GIF: os dois braços se movem com ângulo e parcela integral atualizados lado a lado](figuras/braco-pid.gif)

| Métrica | PID com limite no torque | Mesmo PID + anti-windup |
|---|---:|---:|
| Pico acima de 0° | 7,53° | 3,16° |
| Tempo para entrar e ficar em ±0,60° até 8 s | 1,12 s | 0,83 s |
| Intervalos de 10 ms com pedido saturado | 14 | 7 |
| Torque final | 0,44145 N·m | 0,44145 N·m |

A ultrapassagem caiu **58% neste experimento**, com os mesmos ganhos e o mesmo limite. Os dois terminam com o mesmo torque porque, na horizontal, precisam equilibrar mgL/2. Esse resultado não demonstra que a proteção sempre melhora todas as métricas. Mudanças no movimento, no atraso, na faixa do motor e nos ganhos podem alterar a comparação.

## 5. Validação em código e em simulação

- **Python, Go, Rust e C:** mesmas métricas com a precisão impressa. Cinco testes em Python cobrem saturação para os dois lados, descarga do integral, comportamento sem saturação, equilíbrio e resposta do degrau.
- **MuJoCo 4.1.0:** o [MJCF](braco.xml) usa a mesma geometria, inércia e amortecimento, motor com gear 1 e limite ±0,60. O [script headless](lab_mujoco.py) reproduziu as duas trajetórias com diferença angular máxima de 8,33 × 10⁻¹⁷ rad. Como os integradores foram alinhados de propósito, isso verifica a implementação do mesmo modelo, não a fidelidade a um braço real. [Referência MJCF](https://mujoco.readthedocs.io/en/stable/XMLreference.html#actuator-motor).
- **Gymnasium:** o [ambiente](lab_gymnasium.py) recebe torque como ação e devolve [q, ω] como observação. Rodei o validador de ambiente e conferi 1.600 transições. O motor deste ambiente é o modelo analítico; não treinamos um agente.
- **Gazebo + ROS 2:** o [roteiro de integração](gazebo-ros2.md) explica os tópicos de joint state, esforço e relógio de simulação. Ainda não executei esse caminho. Também não simulei ruído de encoder ou testei hardware neste episódio.

**O que levar para o próximo episódio:** se o motor satura, compare o torque que você pediu, o que ele de fato entregou e o estado do integrador. Na sequência, podemos usar a gravidade que já sabemos calcular: em vez de esperar todo o esforço nascer do erro, adiantar parte dele com *feedforward*.

[Código e comandos para reproduzir](README.md)
