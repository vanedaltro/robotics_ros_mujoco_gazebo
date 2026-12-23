---
title: "Atlas 3D · 6 · Jacobiano"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [02 Jacobiano · 00:00](/midia/hd-02-jacobiano.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Da junta à posição

Os dois elos medem 1 m. O ângulo b é relativo ao primeiro elo. A curva registra onde a ponta passa quando o joelho gira.

![primeiro elo · segundo elo](/midia/a08.png)

$$
p=\ell_1 e(a)+\ell_2 e(a+b)
$$

$$
e(q)=(\cos q,\sin q)^T
$$

### 00:15 · Primeira coluna do Jacobiano

Trave o joelho e mova o quadril. A ponta gira em torno da base. A seta é a velocidade para uma taxa de 1 rad/s no quadril.

![raio desde a base · coluna 1](/midia/a09.png)

$$
J_1=\partial p/\partial a
$$

$$
J_1=(-p_y,p_x)^T
$$

### 00:30 · Segunda coluna do Jacobiano

Agora trave a base. A ponta gira ao redor do joelho. A segunda coluna depende do braço entre a segunda junta e a ponta.

![raio desde a junta · coluna 2](/midia/a10.png)

$$
J_2=\partial p/\partial b
$$

$$
J_2=\ell_2 e'(a+b)
$$

### 00:45 · Some as contribuições

As setas coloridas mostram as parcelas de velocidade na mesma escala. A branca é a soma. As taxas podem ter sinais diferentes.

![parcela do quadril · parcela do joelho](/midia/a11.png)

$$
J=[J_1\quad J_2]
$$

$$
\dot p=J_1\dot a+J_2\dot b
$$

### 01:00 · Manipulabilidade e singularidade

A elipse contém as velocidades da ponta para taxas unitárias. Quando a perna estica, a elipse vira um segmento e perde uma direção.

![elos · elipse de velocidades](/midia/a12.png)

$$
\det J=\ell_1\ell_2\sin b
$$

$$
\Vert\dot q\Vert=1\ \Rightarrow\ \dot p=J\dot q
$$

### 01:15 · A inversa perto da singularidade

Peça movimento para a direita. Com o joelho quase reto, a pseudoinversa exige taxas altas. O amortecimento limita as taxas e aceita erro.

![pedido · velocidade amortecida](/midia/a13.png)

$$
\dot q=J^+v_d
$$

$$
\dot q_\lambda=J^T(JJ^T+\lambda^2I)^{-1}v_d
$$

### 01:30 · Da força ao torque

Aplique uma força vertical de 10 N na ponta. A distância horizontal ao eixo determina o torque. O trabalho virtual explica a transposta.

![braço horizontal · força aplicada](/midia/a14.png)

$$
\tau=J^TF
$$

$$
F^T\dot p=\tau^T\dot q
$$

### 01:45 · Jacobiano no espaço

Para uma junta rotativa, a coluna linear é perpendicular ao eixo e ao raio. A parte angular é o próprio eixo. Ambas estão no referencial do mundo.

![eixo de rotação · velocidade da ponta](/midia/a15.png)

$$
J_{v,i}=z_i\times(p-o_i)
$$

$$
J_{\omega,i}=z_i
$$
