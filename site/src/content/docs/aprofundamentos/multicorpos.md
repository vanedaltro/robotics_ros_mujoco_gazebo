---
title: "X2 · Base flutuante e subatuação"
description: "Um gato cai de costas e aterrissa em pé. Não havia nada para empurrar no ar. Um robô que salta tem o mesmo problema: motores nas juntas, nenhum apoio. O que ele ainda…"
---

Um gato cai de costas e aterrissa em pé. Não havia nada para empurrar no ar. Um robô que salta tem o mesmo problema: motores nas juntas, nenhum apoio. O que ele ainda controla durante o voo, e o que já está decidido?

**Antes de começar:** [Newton–Euler e validação](/bracos/newton-euler/) e [Vínculos, reações e forças de contato](/bracos/vinculos/).

## Conte liberdades e motores

Um braço parafusado no chão tem uma velocidade por junta e um motor por junta. Empate. Solte a base e a conta muda. No plano, ela pode andar em $x$, em $z$ e girar: três velocidades sem motor. No espaço, são seis.

Escreva a dinâmica com $v$ reunindo as velocidades da base e das juntas:

$$
M\dot v+h=B\tau+J_c^T\lambda,\qquad B=\begin{bmatrix}0\\I\end{bmatrix}
$$

$h$ junta gravidade e termos de velocidade, e $J_c^T\lambda$ é a força dos contatos. Os zeros em $B$ são a notícia do capítulo: nenhum motor empurra a base. O **posto** de $B$ diz quantas acelerações você escolhe independentemente. Se é menor que o número de velocidades, o robô é **subatuado**.

```python
import numpy as np

def contar(juntas, espacial):
    base = 6 if espacial else 3
    velocidades = base + juntas
    B = np.vstack([np.zeros((base, juntas)), np.eye(juntas)])
    return velocidades, np.linalg.matrix_rank(B)

for nome, juntas, espacial in [("perna no plano, 1 junta", 1, False),
                               ("bípede com 12 juntas", 12, True),
                               ("quadrúpede com 12 juntas", 12, True)]:
    velocidades, posto = contar(juntas, espacial)
    print(f"{nome}: {velocidades} velocidades, {posto} motores, faltam {velocidades - posto}")
```

```text
perna no plano, 1 junta: 4 velocidades, 1 motores, faltam 3
bípede com 12 juntas: 18 velocidades, 12 motores, faltam 6
quadrúpede com 12 juntas: 18 velocidades, 12 motores, faltam 6
```

Faltam sempre as da base. No chão, os contatos fornecem o que falta. No ar, ninguém.

:::note

Você pode encontrar um 19 no lugar de 18. O quatérnio guarda a orientação com quatro números, mas eles têm de ter norma 1. Então são 7 números de posição da base para 6 velocidades.

:::

Cuidado para não exagerar: subatuado não quer dizer incontrolável. Um pêndulo invertido sobre um carrinho tem um motor e duas liberdades, e você já o equilibrou. Falta controle **instantâneo**, não controle ao longo do tempo.

![Um corpo livre no plano com uma junta](/midia/d10.png)

*Três coordenadas da base e uma da junta, com um único motor interno. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Multicorpos, a partir de 00:00](/midia/hd-02-multicorpos.mp4).*

## O que já está decidido no salto

Some a segunda lei de Newton de todos os corpos. As forças entre eles vêm em pares opostos e somem. Sobra a gravidade:

$$
\sum_i m_i\ddot p_i=\left(\sum_i m_i\right)\vec g\quad\Rightarrow\quad \ddot p_G=\vec g
$$

O centro de massa $p_G$ segue uma parábola, façam os motores o que fizerem. No instante em que o pé sai do chão, o lugar do pouso do centro de massa já está escrito.

Confira com duas massas, de 2 e 1 kg, nas pontas de uma haste de 0,6 m que gira a 4 rad/s. Os corpos fazem laços, mas a média $(2p_1+p_2)/3$ não:

```python
import numpy as np

t = 0.5
centro = np.array([t, 2.5 - 4.905 * t**2])
haste = 0.6 * np.array([np.cos(4 * t), np.sin(4 * t)])
p1, p2 = centro - haste / 3, centro + 2 * haste / 3        # massas de 2 kg e 1 kg
print("p1:", p1.round(3), " p2:", p2.round(3))
print("média ponderada:", ((2 * p1 + p2) / 3).round(3), " parábola:", centro.round(3))
```

```text
p1: [0.583 1.092]  p2: [0.334 1.637]
média ponderada: [0.5   1.274]  parábola: [0.5   1.274]
```

Por que $-1/3$ e $+2/3$? Para que $2\times(-1/3)+1\times(2/3)=0$. A massa maior fica mais perto do centro.

![O centro de massa segue a parábola enquanto o conjunto gira](/midia/d11.png)

*A perspectiva destaca a rotação no plano. A numeração na imagem é de uma edição anterior.*

## O que ainda dá para mudar: a pose

O momento angular em torno do centro também fica constante, porque a gravidade não tem torque ali. Se era zero, continua zero. Mas zero não quer dizer parado. Se a perna gira para um lado, o corpo gira para o outro:

$$
I_{\text{corpo}}\,\omega_{\text{corpo}}+I_{\text{perna}}\,\omega_{\text{perna}}=0
$$

Essa é a versão simples, de dois corpos que giram sobre o mesmo eixo, cada um com seu centro nele. Perna com metade da inércia gira o dobro.

Agora o caso completo: um corpo de 3 kg e uma perna de 1 kg, barras de 0,6 m presas por uma junta na ponta, lançados a 1 m/s. A junta tem um motor. Cada barra é tratada como solta, com três coordenadas, e a junta entra como vínculo, com a receita de [Vínculos, reações e forças de contato](/bracos/vinculos/).

```python
import numpy as np

g = 9.81
massa = np.array([3.0, 1.0])                 # corpo e perna (kg)
comprimento = np.array([0.6, 0.6])           # m
inercia = massa * comprimento**2 / 12        # kg·m²
M = np.diag([massa[0], massa[0], inercia[0], massa[1], massa[1], inercia[1]])

def direcao(angulo):
    return np.array([np.cos(angulo), np.sin(angulo)])

def aceleracao(q, v, torque):
    # estado: x, z, ângulo de cada barra. A junta liga o fim da 1 ao começo da 2.
    meio = comprimento / 2
    d1, d2 = direcao(q[2]), direcao(q[5])
    n1, n2 = np.array([-d1[1], d1[0]]), np.array([-d2[1], d2[0]])
    J = np.zeros((2, 6))
    J[:, 0:2], J[:, 2] = np.eye(2), meio[0] * n1
    J[:, 3:5], J[:, 5] = -np.eye(2), meio[1] * n2
    dJv = -meio[0] * d1 * v[2]**2 - meio[1] * d2 * v[5]**2
    forcas = np.array([0, -massa[0] * g, -torque, 0, -massa[1] * g, torque])
    sistema = np.block([[M, -J.T], [J, np.zeros((2, 2))]])
    return np.linalg.solve(sistema, np.r_[forcas, -dJv])[:6]

def simular(motor, h=0.001, T=0.7):
    q = np.array([0.0, 2.5, 0.0, 0.6, 2.5, 0.0])
    v = np.array([1.0, 0, 0, 1.0, 0, 0])
    f = lambda t, q, v: (v, aceleracao(q, v, motor(t)))
    for k in range(round(T / h)):
        t = k * h
        a1, b1 = f(t, q, v)
        a2, b2 = f(t + h / 2, q + h / 2 * a1, v + h / 2 * b1)
        a3, b3 = f(t + h / 2, q + h / 2 * a2, v + h / 2 * b2)
        a4, b4 = f(t + h, q + h * a3, v + h * b3)
        q = q + h * (a1 + 2 * a2 + 2 * a3 + a4) / 6
        v = v + h * (b1 + 2 * b2 + 2 * b3 + b4) / 6
    return q, v

for nome, motor in [("motor desligado", lambda t: 0.0),
                    ("motor ligado", lambda t: 0.3 * np.sin(2 * np.pi * t / 0.7))]:
    q, v = simular(motor)
    p = q.reshape(2, 3)[:, :2]
    u = v.reshape(2, 3)[:, :2]
    centro, v_centro = massa @ p / massa.sum(), massa @ u / massa.sum()
    r, w = p - centro, u - v_centro
    H = inercia @ v[[2, 5]] + massa @ (r[:, 0] * w[:, 1] - r[:, 1] * w[:, 0])
    print(f"{nome}: centro {centro.round(4)}, corpo {np.degrees(q[2]):.1f}°, perna {np.degrees(q[5]):.1f}°, momento angular {H:.1e}")
print("parábola:", np.array([0.15 + 0.7, 2.5 - g * 0.7**2 / 2]).round(4))
```

```text
motor desligado: centro [0.85   0.0966], corpo 0.0°, perna -0.0°, momento angular -6.9e-17
motor ligado: centro [0.85   0.0966], corpo -20.0°, perna 27.7°, momento angular 1.3e-13
parábola: [0.85   0.0966]
```

O motor girou o corpo 20° e a perna 28°, em sentidos opostos. O centro de massa caiu no **mesmo ponto**, com quatro casas decimais. O momento angular ficou em zero, a menos do arredondamento.

Aumente o motor, dê um giro na partida e tente tirar o centro da parábola. Boa sorte.

<cena-3d nome="gato-no-ar"></cena-3d>

Com uma junta só, voltar a perna desfaz o giro do corpo. Com mais juntas, dá para fechar um ciclo de forma e terminar virado. É o truque do gato: encolhe as patas da frente e estica as de trás, gira, e depois troca.

**Experimente:** dê velocidade angular inicial igual às duas barras, com os centros se movendo de acordo. O que o motor consegue mudar agora: o momento angular ou só a velocidade de cada barra?

<details>

<summary>O que aconteceu aqui</summary>

Só a velocidade de cada barra. Com 2 rad/s na partida, o momento angular é 0,78 kg·m²/s no começo e no fim, com ou sem motor. Sem motor, as duas barras chegam ao fim a 2 rad/s. Com o motor do exemplo, o corpo chega a 2,84 e a perna a 0,98.

É por isso que o ginasta não consegue parar de girar no ar. Ele só abre ou fecha o corpo, para girar mais devagar ou mais depressa.

</details>

## Onde isso falha

A parábola supõe gravidade uniforme e ar que não atrapalha. Em drones e aviões, o ar é o ponto principal. E o momento angular fixo vale **no voo**. No chão, os contatos o mudam à vontade, dentro do atrito e do apoio, como em [Dinâmica centroidal e ZMP](/pernas-avancado/zmp/).

## Treino rápido

1. Um robô voador no espaço tem 4 juntas motorizadas. Quantas velocidades ele tem? Quantas ficam sem motor?
2. O robô já saiu do chão. Mexendo as pernas, ele muda onde o centro de massa vai cair?
3. O momento angular é zero no salto. O corpo pode girar?
4. Subatuado quer dizer incontrolável?
5. De onde vêm as forças que faltam quando o robô está em pé?

<details>

<summary>Respostas do treino</summary>

1. 6 + 4 = 10 velocidades. Ficam 6 sem motor, as da base.
2. Não. O centro segue a parábola da partida.
3. Pode, se outra parte girar ao contrário. A soma continua zero.
4. Não. O pêndulo no carrinho é subatuado e você já o equilibrou. Falta controle instantâneo.
5. Do chão, pelos contatos.

</details>

## Exercícios

**1.** Um humanoide tem 28 juntas motorizadas. Quantas velocidades e quantas entradas ele tem no espaço? E no plano, se só 10 juntas se movem?

**2.** Um robô de 20 kg sai do chão com o centro subindo a 2 m/s. Quanto tempo voa, se pousar com o centro na mesma altura? Encolher as pernas aumenta esse tempo?

**3.** Corpo com inércia 0,30 kg·m² e volante com 0,02 kg·m², no mesmo eixo. Quantas voltas do volante giram o corpo 30°?

**4.** Por que um único motor não consegue impor quatro acelerações, mesmo que o motor seja muito forte?

<details>
<summary>Resposta 1</summary>

No espaço, 6 + 28 = 34 velocidades e 28 entradas. No plano, 3 + 10 = 13 velocidades e 10 entradas.

</details>

<details>
<summary>Resposta 2</summary>

2v/g = 0,408 s. A parábola do centro não muda. Mas, com as pernas encolhidas, os pés ficam mais altos em relação ao centro e tocam o chão depois. É assim que se passa por cima de um degrau.

</details>

<details>
<summary>Resposta 3</summary>

O volante gira 0,30/0,02 = 15 vezes mais, em sentido contrário: 450°, ou 1,25 volta.

</details>

<details>
<summary>Resposta 4</summary>

As acelerações possíveis são a aceleração livre mais um múltiplo de M⁻¹B, que tem uma coluna. São os pontos de uma reta em um espaço de quatro dimensões. Mais força leva mais longe na mesma reta, mas não sai dela.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [X3 · CRBA: matriz de massa recursiva](/aprofundamentos/crba/)
