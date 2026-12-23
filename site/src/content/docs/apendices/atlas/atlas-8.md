---
title: "Atlas 3D · 8 · Contato"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [04 Contato · 00:00](/midia/hd-04-contato.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Rolamento como restrição

A roda pode avançar e mudar de direção. A restrição lateral é não holonômica. O movimento instantâneo aponta na tangente.

![direção permitida · direção lateral](/midia/a24.png)

$$
v=r\omega
$$

$$
v_\perp=-\dot x\sin\theta+\dot y\cos\theta=0
$$

### 00:15 · Uma restrição de posição

O pêndulo está preso a uma circunferência. Esta restrição é holonômica. Ao derivar, obtemos uma condição sobre a velocidade.

![comprimento fixo · velocidade tangente](/midia/a25.png)

$$
g(q)=x^2+y^2-\ell^2=0
$$

$$
2x\dot x+2y\dot y=0
$$

### 00:30 · Polígono de suporte

Em equilíbrio estático, com gravidade e apoios planos, a projeção do centro de massa precisa ficar no polígono. Observe quando ela cruza a borda.

![apoios · projeção do centro](/midia/a26.png)

$$
p_G=(x_G,y_G)
$$

$$
p_G\in\mathrm{conv}\{p_1,\ldots,p_4\}
$$

### 00:45 · Centro de pressão

A distância entre apoios é 2 m. Transfira a carga entre eles sem mudar a soma das normais. O ponto branco é o centro de pressão.

![normal esquerda · normal direita](/midia/a27.png)

$$
x_{CoP}=\frac{x_1N_1+x_2N_2}{N_1+N_2}
$$

$$
N_1+N_2=mg
$$

### 01:00 · O ZMP durante a aceleração

Modelo de altura constante, piso plano e momento angular constante. Para acelerar à direita, o ponto de momento nulo se desloca para trás em relação ao centro.

![projeção do centro · ZMP calculado](/midia/a28.png)

$$
x_{ZMP}=x_G-\frac{z_G}{g}\ddot x_G
$$

$$
z_G=0{,}8\,\mathrm{m}
$$

### 01:15 · Cone de atrito em 3D

A força normal vale 10 N e o coeficiente é 0,5. A componente tangencial pode chegar a 5 N. Quando o vetor sai do cone, a aderência falha.

![limite de aderência · força solicitada](/midia/a29.png)

$$
\sqrt{F_x^2+F_y^2}\leq\mu N
$$

$$
N\geq0
$$

### 01:30 · Perda de contato

Durante o voo, a perna não consegue puxar o chão. O modelo muda de apoio para queda livre. A trajetória mostra a fase após a impulsão.

![piso · centro de massa](/midia/a30.png)

$$
N=m(g+\ddot z_G)
$$

$$
N=0\quad\Rightarrow\quad\ddot z_G=-g
$$

### 01:45 · Impacto sem tração lateral

Uma massa de 1 kg cai de 1 m e rebate com restituição 0,6. A colisão ideal muda a velocidade de uma vez e recupera 36% da altura.

![trajetória · massa](/midia/a31.png)

$$
v_n^+=-e v_n^-
$$

$$
P_n=m(v_n^+-v_n^-)
$$
