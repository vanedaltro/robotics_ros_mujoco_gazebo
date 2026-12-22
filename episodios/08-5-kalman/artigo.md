# Robótica do Zero #8.5: Kalman Filter e Extended Kalman Filter

O [episódio 8](../08-encoders-e-velocidade/artigo.md) mostrou por que 4095 → 2 são três contagens, e não uma volta para trás. Agora: se o pacote sumir, como estimar onde a junta está? E se o sensor devolver uma direção em vez de um ângulo?

![Diagrama animado: a previsão segue nas faixas sem leitura](prever-e-corrigir.svg)

## Antes das matrizes: duas opiniões e uma média

Sua previsão diz 10°, com variância 4. O sensor diz 12°, com variância 1. Em quem confiar? Nos dois, na proporção da certeza de cada um:

```text
K = 4 / (4 + 1) = 0,8              quanto ouvir o sensor
nova estimativa = 10 + 0,8 × (12 − 10) = 11,6°
nova variância  = (1 − 0,8) × 4 = 0,8
```

A resposta fica mais perto de quem erra menos, e a variância final é menor que as duas. O filtro repete isso a cada leitura, com vetores:

| Símbolo | O que é |
|---|---|
| x, P | a estimativa e a incerteza dela |
| F, Q | como o estado avança, e a incerteza que o avanço acrescenta |
| z, H, R | a leitura, o que ela enxerga do estado, e a incerteza dela |
| r, S | a surpresa (leitura menos previsão) e o tamanho esperado dela |
| K | quanto da surpresa vira correção |

O [T08](../../robotica-movel/r180/teoria/T08-kalman.ipynb) constrói o filtro passo a passo, com gráficos.

## 1. Kalman linear: posição e velocidade a partir de posição

O vetor de estado é `x = [θ, ω]ᵀ`. Em Δt segundos, suponha velocidade aproximadamente constante: `θ⁻ = θ + Δt·ω`, `ω⁻ = ω`. Isso é `x⁻ = F x`, com F = [[1, Δt], [0, 1]]. H = [1, 0] seleciona a primeira coordenada. P contém incertezas de θ e ω e sua covariância. Recalcule F e Q com o tempo **real** de aquisição:

```text
Q = s · [[Δt³/3, Δt²/2], [Δt²/2, Δt]]
P⁻ = F P Fᵀ + Q
r = z − H x⁻
S = H P⁻ Hᵀ + R
K = P⁻ Hᵀ / S
x = x⁻ + K r
P = (I − KH) P⁻ (I − KH)ᵀ + K R Kᵀ
```

Este Q vem de aceleração branca contínua, com densidade espectral s em rad²/s³. R é a variância da medição angular, em rad². Se não chegar uma leitura, guarde x⁻ e P⁻. Nunca invente z=0. Com encoder circular, faça unwrap com a hipótese do episódio 8 ou use o resíduo local `atan2(sin(z−θ⁻), cos(z−θ⁻))`. A correção com wrap usa uma aproximação local e não identifica qual volta o braço deu numa interrupção longa.

**À mão.** Comece com θ = 0,20 rad, ω = 1 rad/s, Δt = 0,10 s, P = diag(0,04, 0,09), Q=0 só neste cálculo. Chega z=0,42 rad, R=0,01. A previsão é θ⁻ = 0,30 e ω⁻ = 1. P⁻ tem diagonal 0,0409 e 0,09 e fora da diagonal 0,009. Logo r=0,12, S=0,0509 e K ≈ [0,804, 0,177]ᵀ. Depois da atualização: θ≈0,3964 rad e ω≈1,0212 rad/s. A velocidade mudou porque a previsão criou uma covariância entre θ e ω, embora o encoder não meça ω.

## 2. Extended Kalman Filter: quando a leitura não é uma reta

![Diagrama lado a lado: H constante no KF e Jacobiana dependente da posição no EKF.](kf-e-ekf.svg)

Se a leitura é um sinal/projeção, por exemplo y = sen(θ), a previsão do sensor é h(x⁻)=sen(θ⁻). A matriz H vira a **Jacobiana** de h no estado previsto: `[cos(θ⁻), 0]`. Para y = cos(θ), use `[−sen(θ⁻), 0]`. A dinâmica continua linear aqui. O EKF também pode linearizar uma dinâmica não linear: substitua F pela Jacobiana de f e avance o estado com f, não com F x.

**À mão.** Com a mesma previsão θ⁻=0,30, um canal seno espera sen(0,30)≈0,2955. Se y=0,410, o resíduo é 0,1145 e H começa com cos(0,30)≈0,9553. Com R=0,01 **na unidade do canal ao quadrado**, S≈0,04733, Kθ≈0,826 e θ atualizado≈0,3945 rad. Perto de π/2, a derivada do seno vai a zero e o canal quase não informa o ângulo naquele instante; o cosseno complementa. Um EKF é local: um estado inicial muito errado pode levar a uma correção ruim.

## 3. Como simplificar sem perder a ideia

- **Sensor mede posição:** use o KF de dois estados; não coloque EKF só porque o robô tem cinemática não linear se a dinâmica local e a leitura já servem.
- **Uma medição de cada vez:** S é escalar e P simétrica cabe em três números (Pθθ, Pθω, Pωω). O código usa a forma de Joseph; ajuda a preservar simetria e não negatividade numérica. O EKF do exercício atualiza seno e cosseno em sequência e recalcula a Jacobiana antes do segundo canal. Em sensores com canais correlacionados, use R completa na atualização conjunta.
- **Ganho fixo α–β:** com Δt e ruído quase constantes, pode usar `θ+=α·r`, `ω+=β·r/Δt`, depois da previsão. Mais leve e útil num microcontrolador, mas sem P para indicar incerteza e sem ajuste automático quando o período ou o ruído muda. Não use um único ganho arbitrário como substituto de uma comparação medida.
- **Uma variável só:** se interessa somente a posição de uma junta parada, um KF escalar ou média exponencial pode bastar. Isso não estima velocidade nem extrapola bem o movimento.

## 4. Laboratório e conclusões

Os quatro códigos usam a mesma referência de 120 passos, Δt alternando 50 e 80 ms, perturbação determinística e duas leituras ausentes em cada grupo de nove. A implementação de referência em JavaScript, usada para obter os valores esperados, encontrou RMSE de posição **0,039350 rad (2,255°)** para KF com resíduo circular e **0,039314 rad (2,252°)** para EKF local. Não é comparação estatística: os canais seno e cosseno foram **sintetizados do mesmo ângulo perturbado** e são correlacionados. O R diagonal é uma aproximação didática; não use a P resultante como incerteza calibrada. Neste caso não há ganho material de posição que justifique trocar uma leitura angular direta por dois canais sintéticos. O KF mais simples é minha escolha para aquele encoder; o EKF faz sentido quando a medição disponível é genuinamente não linear.

Modelo analítico, sem simulação de dinâmica ou validação de hardware. Para MuJoCo ou Gazebo, reutilize o pipeline de encoder e timestamps do episódio 8. No Gazebo, mantenha `JointStatePublisher`/bridge como referência ideal e aplique o mesmo modelo de perturbação num nó intermediário. No MuJoCo, derive a leitura do sensor de junta e injete a perturbação fora do motor de física. Em ambos, o filtro recebe apenas o sensor virtual, e a referência ideal só pontua o erro.

[Python](kalman.py) · [Go](go/main.go) · [Rust](rust/main.rs) · [C](c/main.c) · [Como executar](README.md)
