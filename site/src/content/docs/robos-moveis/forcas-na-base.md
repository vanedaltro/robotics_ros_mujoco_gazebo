---
title: "3.4 · Forças na base e limite de aderência"
description: "Você dobra a tensão nos motores para o robô arrancar mais rápido. As rodas cantam, soltam um cheirinho de borracha, e o robô mal sai do lugar. O motor fez a parte…"
---

Você dobra a tensão nos motores para o robô arrancar mais rápido. As rodas cantam, soltam um cheirinho de borracha, e o robô mal sai do lugar. O motor fez a parte dele. Quem não fez foi o chão.

**Quanta força dá para usar?** Os torques das rodas viram forças no piso: a soma acelera o robô e a diferença faz virar. Mas o piso só aceita empurrão até um teto, $\mu N$. Passou disso, a roda patina.

Este capítulo usa [as leis de Newton](/fisica/leis-de-newton/), [torque e inércia](/fisica/rotacao-e-torque/), [atrito](/fisica/rampa-atrito-e-mola/) e a [base diferencial](/robos-moveis/base-diferencial/).

## Do torque à força

O motor torce a roda com um torque $\tau$, em N·m. A roda empurra o piso para trás, e o piso empurra a roda para a frente. Se a roda for leve, essa força vale $F=\tau/r$. Com 0,15 N·m em uma roda de 10 cm: 1,5 N.

Do lado direito, a força age a meia bitola do centro. Isso produz um torque no robô inteiro, o **momento de guinada**, $F_D\,d/2$, para a esquerda. A roda esquerda produz o mesmo no sentido contrário. Juntando:

$$
m\,\dot v=F_D+F_E=\frac{\tau_D+\tau_E}{r},\qquad
I_z\,\dot\omega=\frac d2(F_D-F_E)=\frac{d(\tau_D-\tau_E)}{2r}
$$

Aqui $m$ é a massa em kg e $I_z$ é a inércia do robô para girar em torno do eixo vertical, em kg·m². Estamos supondo o centro de massa no meio do eixo e rodas de inércia desprezível.

![À esquerda, mais força na roda direita vira o robô para a esquerda. À direita, o círculo de aderência de uma roda.](/midia/forcas-e-aderencia.png)

**Na mão:** robô de 8 kg, $I_z$ = 0,5 kg·m², $r$ = 0,1 m, $d$ = 0,4 m, torques de 0,15 e 0,10 N·m. Forças: 1,5 e 1,0 N. Aceleração: 2,5/8 = **0,3125 m/s²**. Momento: 0,2 × 0,5 = 0,1 N·m. Aceleração angular: 0,1/0,5 = **0,2 rad/s²**.

E se você tirar uma parcela de força da esquerda e passar para a direita? A soma não muda: a aceleração para a frente continua igual. Só o giro aumenta.

![A força passa de um lado para o outro: a soma é constante e o momento cresce. A numeração na imagem é de uma edição anterior.](/midia/b21.png)

A cena está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **08:00**.

## O modelo completo tem cinco números

Para simular, precisamos saber tudo o que o robô "lembra": onde está, para onde aponta e com que velocidades se move. São cinco: $x,\,y,\,\psi,\,v,\,\omega$. É o [estado](/fisica/estado/). Os torques são os comandos. Somando perdas proporcionais à velocidade, com coeficientes $b_v$ e $b_\omega$:

$$
\dot x=v\cos\psi,\quad \dot y=v\operatorname{sen}\psi,\quad \dot\psi=\omega,\quad
m\dot v=\frac{\tau_D+\tau_E}{r}-b_v v,\quad I_z\dot\omega=\frac{d(\tau_D-\tau_E)}{2r}-b_\omega\omega
$$

```python
import numpy as np
from scipy.integrate import solve_ivp

m, inercia = 8.0, 0.5       # massa (kg) e inércia de guinada (kg·m²)
r, d = 0.10, 0.40           # raio da roda e bitola (m)
b_v, b_w = 2.0, 0.3         # perdas: N·s/m no avanço, N·m·s no giro

def dinamica(t, estado, torque_dir, torque_esq):
    x, y, psi, v, w = estado
    forca = (torque_dir + torque_esq) / r - b_v * v
    momento = d * (torque_dir - torque_esq) / (2 * r) - b_w * w
    return [v * np.cos(psi), v * np.sin(psi), w, forca / m, momento / inercia]

for nome, torques in [("iguais", (0.10, 0.10)), ("opostos", (0.05, -0.05)), ("curva", (0.15, 0.10))]:
    partida = dinamica(0, np.zeros(5), *torques)
    fim = solve_ivp(dinamica, (0, 30), np.zeros(5), args=torques, rtol=1e-8).y[:, -1]
    print(f"{nome:8} partida: a = {partida[3]:.4f} m/s², α = {partida[4]:.2f} rad/s²   depois de 30 s: v = {fim[3]:.3f} m/s, ω = {fim[4]:.3f} rad/s")
```

Saída:

```
iguais   partida: a = 0.2500 m/s², α = 0.00 rad/s²   depois de 30 s: v = 0.999 m/s, ω = 0.000 rad/s
opostos  partida: a = 0.0000 m/s², α = 0.40 rad/s²   depois de 30 s: v = 0.000 m/s, ω = 0.667 rad/s
curva    partida: a = 0.3125 m/s², α = 0.20 rad/s²   depois de 30 s: v = 1.249 m/s, ω = 0.333 rad/s
```

Os dois primeiros casos são testes de sanidade que valem para qualquer simulador de base. Torques iguais: sem guinada. Opostos: sem avanço. Se falharem, há sinal trocado. Repare também que o robô não acelera para sempre: a velocidade para de crescer quando a perda empata com o empurrão, em $v=2/2=1$ m/s no primeiro caso.

**Mude e preveja:** dobre a massa. Muda a velocidade final, o tempo para chegar lá, ou os dois?

## O teto do chão

O contato só empurra: o piso não puxa o robô para baixo. Essa força perpendicular é a **normal**, $N$. O atrito, ao longo do piso, chega no máximo a

$$
\|F_t\|\le\mu N
$$

$\mu$ é o coeficiente de atrito, sem unidade, que depende do par borracha e piso. O traço duplo indica o tamanho do vetor: frente e lado **dividem** o mesmo orçamento. No desenho, a força de contato tem de ficar dentro de um círculo de raio $\mu N$. Se você somar a normal na vertical, o círculo vira um cone, o **cone de atrito**.

![A força total pode se inclinar até a borda do cone. Além dela, a roda desliza. A numeração na imagem é de uma edição anterior.](/midia/b34.png)

Veja a inclinação crescer em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **13:12**, e o contato em 3D em [HD-04-Contato.mp4](/midia/hd-04-contato.mp4).

Nosso robô de 8 kg tem parte do peso no rodízio. Suponha 80% nas rodas motrizes e $\mu$ = 0,6.

```python
g = 9.81
mu = 0.6                  # borracha em piso seco, valor de exemplo
fracao = 0.8              # parte do peso sobre as duas rodas motrizes

normal_por_roda = fracao * m * g / 2
forca_maxima = mu * normal_por_roda
torque_maximo = forca_maxima * r
print(f"normal por roda {normal_por_roda:.2f} N   força máxima {forca_maxima:.2f} N   torque máximo {torque_maximo:.3f} N·m")
print(f"maior aceleração em linha reta: {2 * forca_maxima / m:.2f} m/s²")
```

Saída:

```
normal por roda 31.39 N   força máxima 18.84 N   torque máximo 1.884 N·m
maior aceleração em linha reta: 4.71 m/s²
```

Motor que entrega 5 N·m nessa roda? Os 3 que sobram viram fumaça. Dobrar a normal dobra a força disponível, mas o ângulo do cone fica igual. Pôr peso em cima ajuda a tração, só que a massa também cresce: se todo o peso está nas motrizes, a aceleração máxima é $\mu g$ de qualquer jeito.

## A normal também muda

Quando o corpo do robô acelera para cima, o piso empurra mais do que o peso. Se um corpo de massa $m$ está sobre uma base de massa $M$ e sobe com aceleração $\ddot z$, Newton na vertical dá

$$
N=(M+m)g+m\ddot z
$$

Em um robô com pernas, a altura do corpo é $z=\ell\cos\theta$, em que $\ell$ é o comprimento da perna e $\theta$ a inclinação em relação à vertical. Os dois variam no tempo. Derivar uma vez, pela regra do produto, dá $\dot z=\dot\ell\cos\theta-\ell\dot\theta\operatorname{sen}\theta$. Derivar de novo:

$$
\ddot z=\ddot\ell\cos\theta-2\dot\ell\dot\theta\operatorname{sen}\theta-\ell\ddot\theta\operatorname{sen}\theta-\ell\dot\theta^2\cos\theta
$$

Esticar a perna para subir gera $\ddot z>0$ e dá aderência extra por um instante. Frear a subida tira. Se $N$ chegar a zero, a roda saiu do chão, e aí não há controle que segure. O robô de [Pernas articuladas e quatro barras](/r180/pernas/) lida com isso.

## Onde isso falha

O atrito real não é um número só. Ele muda com poeira, temperatura e velocidade de deslizamento, e pneus de borracha macia nem seguem essa lei direito. Use $\mu N$ para saber se o pedido é absurdo, não para prever a derrapagem com duas casas decimais. Para pneus em velocidade alta, continue em [Pneus e dinâmica lateral](/robos-moveis/pneus/); para terra e areia, em [Contato, pneus e terramecânica](/aprofundamentos/terramecanica/).

## Exercícios

**1.** Um robô de 5 kg, todo apoiado nas rodas motrizes, com $\mu$ = 0,6. O controle pede 31,81 N. Cabe?

**2.** No robô de 8 kg com perdas, qual a constante de tempo do avanço? Que velocidade ele tem depois de uma constante de tempo com torques de 0,10 N·m?

**3.** Uma roda já gasta 12 N para a frente e tem 18,8 N de aderência. Quanto sobra para o lado?

**4.** Um corpo de 4 kg sobre uma base de 1 kg freia a subida com $\ddot z$ = −2 m/s². Quanto vale a normal? E a força horizontal máxima com $\mu$ = 0,6?

**5.** Com que velocidade o robô consegue fazer uma curva de raio 0,5 m sem derrapar, com todo o peso nas rodas motrizes e $\mu$ = 0,6? (A aceleração para o centro é $v^2/R$.)

<details>

<summary>Resposta 1</summary>

Não. O teto é 0,6 × 5 × 9,81 = **29,43 N**. A roda patina.

</details>

<details>

<summary>Resposta 2</summary>

De m·v̇ = F − b_v·v sai a constante de tempo m/b_v = 8/2 = **4 s**. Nesse instante a velocidade é 63,2% da final: 0,632 m/s.

</details>

<details>

<summary>Resposta 3</summary>

Os dois lados formam um triângulo retângulo: √(18,8² − 12²) ≈ **14,5 N**. Não é 18,8 − 12.

</details>

<details>

<summary>Resposta 4</summary>

N = 5 × 9,81 + 4 × (−2) = 49,05 − 8 = **41,05 N**. Força máxima: 24,6 N, contra 29,4 N parado.

</details>

<details>

<summary>Resposta 5</summary>

É preciso v²/R ≤ μg. Logo v ≤ √(0,6 × 9,81 × 0,5) = **1,72 m/s**, se não houver aceleração para a frente ao mesmo tempo. O robô pode tombar antes disso; a conta não olha a altura do centro de massa.

</details>

**Próximo:** [3.5 · Direção Ackermann e modelo bicicleta](/robos-moveis/ackermann/)
