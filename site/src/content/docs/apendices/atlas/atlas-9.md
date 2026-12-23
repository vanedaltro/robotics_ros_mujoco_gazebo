---
title: "Atlas 3D · 9 · Rotações e motores"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [05 Corpos Rigidos · 00:00](/midia/hd-05-corpos-rigidos.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Rotações em SO(3)

Uma rotação rígida preserva ângulos e comprimentos. Gire o triedro ao redor do eixo oblíquo branco e observe as três direções.

![eixo x local · eixo y local](/midia/a32.png)

$$
R^TR=I\quad\det R=1
$$

$$
R=\exp([\omega]_\times t)
$$

### 00:15 · Movimento rígido em SE(3)

O sensor permanece a uma distância fixa da origem do chassi. O mapa vê uma rotação e uma translação. A inversa devolve as coordenadas locais.

![origem móvel · sensor](/midia/a33.png)

$$
p_W=R p_B+d
$$

$$
p_B=R^T(p_W-d)
$$

### 00:30 · Eixos paralelos

Desloque o eixo de giro de uma barra uniforme do centro para a ponta. A barra tem 1 kg e 2 m. A massa permanece constante.

![centro de massa · eixo de giro](/midia/a34.png)

$$
I_O=I_G+m d^2
$$

$$
I_G=\frac{1}{12}mL^2
$$

### 00:45 · Tensor e precessão

Num corpo simétrico livre, o momento angular fica fixo no espaço. O eixo de simetria precessa quando não está alinhado a ele.

![momento angular · eixo do corpo](/midia/a35.png)

$$
H=I\omega
$$

$$
I\dot\omega=\tau-\omega\times I\omega
$$

### 01:00 · Motor e transmissão

Uma redução de 4 para 1 diminui a velocidade e aumenta o torque útil. O rendimento de 90% reduz a potência entregue.

![entrada · saída](/midia/a36.png)

$$
\tau_o=\eta N\tau_m
$$

$$
\omega_o=\omega_m/N
$$

### 01:15 · Folga na inversão

Ao inverter o movimento, a saída fica parada até tocar a face oposta da engrenagem. O modelo mostra a folga sem elasticidade.

![entrada reduzida · saída](/midia/a37.png)

$$
\delta=\theta_{in}/N-\theta_{out}
$$

$$
-b\leq\delta\leq b
$$

### 01:30 · Limites elétricos de um BLDC

Modelo equivalente em regime permanente. Com tensão limitada, a força contraeletromotriz reduz a corrente disponível em alta rotação.

![limite de corrente · torque disponível](/midia/a38.png)

$$
\tau\approx k_t i_q
$$

$$
V\approx Ri_q+k_e\omega
$$

### 01:45 · Potência no rotor

Um rotor ideal em condições fixas exige oito vezes mais potência de eixo ao dobrar a rotação. A energia elétrica também depende do rendimento.

![empuxo · potência relativa](/midia/a39.png)

$$
T=k_f\Omega^2\quad Q=k_m\Omega^2
$$

$$
P=Q\Omega=k_m\Omega^3
$$
