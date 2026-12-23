---
title: "Atlas 3D · 7 · Multicorpos"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [03 Multicorpos · 00:00](/midia/hd-03-multicorpos.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Defina os corpos

Duas massas de 1 kg ligadas por hastes sem massa de 1 m. Os ângulos começam na vertical para baixo. A segunda junta é relativa.

![massa 1 · massa 2](/midia/a16.png)

$$
q=(a,b)^T
$$

$$
p_1=e(a),\quad p_2=p_1+e(a+b)
$$

### 00:15 · Cada corpo contribui para T

A energia cinética soma as duas massas. O movimento da primeira junta também move a segunda massa. As setas mostram as velocidades em escala.

![velocidade 1 · velocidade 2](/midia/a17.png)

$$
v_i=J_i\dot q
$$

$$
T=\frac{1}{2}\dot q^TM(q)\dot q
$$

### 00:30 · A matriz de massa depende da pose

Dobre o segundo elo. O braço da segunda massa diminui e fica mais fácil girar a base com o joelho travado. Aqui M₂₂ vale 1.

![raio da primeira massa · raio da segunda](/midia/a18.png)

$$
M=\sum_i m_i J_i^T J_i
$$

$$
M_{11}=3+2\cos b\quad M_{12}=1+\cos b
$$

### 00:45 · Altura e gravidade

A energia potencial usa altura positiva para cima. Para manter a pose parada, os motores devem aplicar G. O torque gravitacional é −G.

![altura · peso](/midia/a19.png)

$$
V=-g[2\cos a+\cos(a+b)]
$$

$$
G(q)=\nabla_q V
$$

### 01:00 · Euler–Lagrange em ação

Solte o sistema sem torque e sem atrito. Energia potencial vira movimento. Confira a soma das energias, com zero potencial na posição mais baixa.

![primeira massa · segunda massa](/midia/a20.png)

$$
L=T-V
$$

$$
\frac{d}{dt}\frac{\partial L}{\partial\dot q_i}-\frac{\partial L}{\partial q_i}=Q_i
$$

### 01:15 · Coriolis e termos centrífugos

Imponha taxas constantes de 1 e 0,6 rad/s. A geometria muda. Mesmo sem aceleração das juntas, os termos de velocidade exigem torque.

![primeiro elo · segundo elo](/midia/a21.png)

$$
h_1=-\sin b\,(2\dot a\dot b+\dot b^2)
$$

$$
h_2=\sin b\,\dot a^2
$$

### 01:30 · Dinâmica inversa e direta

Calcule o torque para a trajetória desejada. Em seguida resolva o sistema linear para recuperar a aceleração. O erro mede a consistência da ida e volta.

![trajetória · ponta](/midia/a22.png)

$$
\tau=M\ddot q+h+G
$$

$$
\ddot q=M^{-1}(\tau-h-G)
$$

### 01:45 · Acople o contato

Neste apoio fixo, o chão exerce força na ponta. A base sobe e desce enquanto o joelho dobra. A velocidade do ponto de apoio é zero.

![base móvel · reação do apoio](/midia/a23.png)

$$
M\ddot q+h+G=B\tau+J_c^TF_c
$$

$$
J_c\dot q=0
$$
