---
title: "V4 · Controle geométrico de atitude"
description: "O drone aponta para 179°. Você quer que ele aponte para −179°. São dois graus de diferença. O controlador subtrai os números, encontra 358 e começa uma volta quase…"
---

O drone aponta para 179°. Você quer que ele aponte para −179°. São dois graus de diferença. O controlador subtrai os números, encontra 358 e começa uma volta quase completa com toda a elegância.

O defeito não é do drone, é de tratar orientação como se fosse número na reta. Aqui a gente calcula o erro entre duas orientações direto com as matrizes de rotação, sem ângulos de Euler, e prova que a correção gasta energia até parar.

**Antes de começar:** [rotações em 3D](/bracos/rotacoes-3d/), [corpo rígido](/bracos/corpo-rigido/), [Lyapunov](/controle/lyapunov/) e o [voo pairado](/voo/controle-do-pairado/).

## O erro é uma rotação

Chame de $R$ a orientação atual e de $R_d$ a desejada. As duas levam vetores do corpo para o mundo. A rotação que falta entre elas é

$$
Q=R_d^{\mathsf T}R
$$

Se $Q$ é a identidade, acabou. Se não, ela é um giro de ângulo $\theta$ em torno de um eixo $n$. Um exemplo no lápis, girando $\theta$ em torno de z:

$$
Q=\begin{bmatrix}\cos\theta&-\text{sen}\,\theta&0\\\text{sen}\,\theta&\cos\theta&0\\0&0&1\end{bmatrix},\qquad
Q-Q^{\mathsf T}=\begin{bmatrix}0&-2\,\text{sen}\,\theta&0\\2\,\text{sen}\,\theta&0&0\\0&0&0\end{bmatrix}
$$

O $\text{sen}\,\theta$ ficou guardado na posição do eixo z. Vale para qualquer eixo. Daí saem duas medidas:

$$
e_R=\tfrac12\,(Q-Q^{\mathsf T})^\vee=\text{sen}\,\theta\;n,\qquad
\Psi=\tfrac12\,\text{tr}(I-Q)=1-\cos\theta
$$

O símbolo $\vee$ (*vee*) só lê os três números escondidos na matriz antissimétrica. O traço, tr, é a soma da diagonal. O vetor $e_R$ diz para que lado corrigir. O escalar $\Psi$ diz quão longe você está: 0 no alvo, 2 de cabeça para baixo.

![Tríade ortogonal girando sobre um eixo fixo.](/midia/t53.png)

[Vídeo 3D · Girar sem ângulos de Euler](/midia/t53.mp4)

### A pegadinha dos 180°

Olhe os dois juntos:

| Ângulo | $\lVert e_R\rVert$ | $\Psi$ |
|---|---|---|
| 30° | 0,500 | 0,134 |
| 90° | 1,000 | 1,000 |
| 150° | 0,500 | 1,866 |
| 180° | 0,000 | 2,000 |

A 150° o vetor de correção tem o mesmo tamanho que a 30°. E a 180° ele é zero, com o drone de cabeça para baixo. O controlador olha para o erro máximo e diz "tudo certo por aqui". Por isso registre sempre $\Psi$ ou o ângulo, nunca só $e_R$.

## O torque, e por que ele funciona

Para uma referência parada, com $\omega$ a velocidade angular no corpo (rad/s) e $J$ a inércia:

$$
\tau=-k_Re_R-k_\omega\,\omega+\omega\times J\omega
$$

Uma mola, um amortecedor e um termo que cancela o acoplamento giroscópico. Para provar, use a energia

$$
V=k_R\Psi+\tfrac12\,\omega^{\mathsf T}J\omega
$$

Precisamos de $\dot\Psi$. No giro em torno de um eixo fixo é direto: $\Psi=1-\cos\theta$, então $\dot\Psi=\text{sen}\,\theta\,\dot\theta$, que é $e_R\cdot\omega$. No caso geral dá o mesmo, usando $\dot Q=Q[\omega]_\times$. Substitua a dinâmica $J\dot\omega=\tau-\omega\times J\omega$:

$$
\dot V=k_R\,e_R\cdot\omega+\omega\cdot(-k_Re_R-k_\omega\,\omega)=-k_\omega\lVert\omega\rVert^2
$$

A energia só desce. E o ponto ruim, a 180°, tem $V=2k_R$. Quem começa com menos energia que isso nunca chega lá.

```python
import numpy as np
from scipy.spatial.transform import Rotation

np.set_printoptions(suppress=True)
J = np.diag([0.12, 0.15, 0.19])          # kg·m²
K_R, K_W = 3.0, 1.2                      # N·m/rad, N·m·s/rad
h = 0.005                                # s

def erro_geometrico(Q):
    """Parte antissimétrica de Q, lida como vetor: eixo vezes seno do ângulo."""
    E = (Q - Q.T) / 2
    return np.array([E[2, 1], E[0, 2], E[1, 0]])

def simular(vetor_inicial, duracao=3.0):
    R = Rotation.from_rotvec(vetor_inicial)       # referência: identidade
    giro = np.zeros(3)
    angulos = []
    for _ in range(round(duracao / h)):
        angulos.append(np.degrees(R.magnitude()))
        e = erro_geometrico(R.as_matrix())
        torque = -K_R * e - K_W * giro + np.cross(giro, J @ giro)
        giro = giro + h * np.linalg.solve(J, torque - np.cross(giro, J @ giro))
        R = R * Rotation.from_rotvec(h * giro)
    return np.array(angulos), R

angulos, R = simular([1.0, -0.4, 0.25])
print("a cada 0,5 s:", angulos[::100].round(2), "graus")
print("R continua rotação?", np.allclose(R.as_matrix().T @ R.as_matrix(), np.eye(3)))

for graus in (30, 90, 150, 179.9):
    e = erro_geometrico(Rotation.from_rotvec([np.radians(graus), 0, 0]).as_matrix())
    angulos, _ = simular([np.radians(graus), 0, 0])
    print(f"{graus:5.1f} graus: |e_R| = {np.linalg.norm(e):.3f}, custo {1 - np.cos(np.radians(graus)):.3f}, "
          f"após 3 s {angulos[-1]:.2f} graus")
```

```
a cada 0,5 s: [63.35 21.95  3.37  0.45  0.07  0.01] graus
R continua rotação? True
 30.0 graus: |e_R| = 0.500, custo 0.134, após 3 s 0.00 graus
 90.0 graus: |e_R| = 1.000, custo 1.000, após 3 s 0.00 graus
150.0 graus: |e_R| = 0.500, custo 1.866, após 3 s 0.02 graus
179.9 graus: |e_R| = 0.002, custo 2.000, após 3 s 137.83 graus
```

De 63° a quase zero em 2,5 segundos, e $R$ continuou sendo uma rotação de verdade, porque o programa compõe giros em vez de somar matrizes. A última linha mostra a pegadinha viva: solto a 179,9°, três segundos depois ele ainda está a 138°. Sai dali, mas com muita preguiça.

Solte o drone de vários ângulos e compare o tamanho da seta com o tamanho do problema.

<cena-3d nome="erro-de-atitude"></cena-3d>

![Verde mostra o ângulo em radianos. Laranja mostra a norma do erro geométrico.](/midia/p53.png)

[Vídeo 2D · Ângulo e erro geométrico](/midia/p53.mp4) · código no bloco 53 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

**Experimento.** Comece a 90° com `K_W = 0.2`. Preveja: ele passa do alvo? Quantas vezes?

<details>

<summary>O que aconteceu aqui</summary>

Passa, e muito. Ele cruza o zero em 0,42 s e vai até 48° do outro lado. Depois volta a 27°, a 16°, a 9°. São cinco cruzamentos em 3 s, cada balanço com uns 58% do anterior. Com `K_W = 1.2` ele não passa nenhuma vez. A mola é a mesma; o que mudou foi o amortecedor.

</details>

## De "vá para lá" a "incline assim"

Um drone comum só empurra na direção do próprio eixo vertical. Para ir para a frente, ele inclina. Perto do pairado, a aceleração horizontal é quase $g$ vezes a inclinação.

![Perto do pairado, a aceleração horizontal é aproximadamente g vezes o ângulo de inclinação. A numeração na imagem é de uma edição anterior.](/midia/b45.png)

Para qualquer inclinação, a construção é geométrica. Com z para cima, a força pedida no mundo é peso, mais aceleração desejada, menos correções dos erros de posição $e_x$ e de velocidade $e_v$:

$$
F_d=m(a_d+g\,e_3)-K_xe_x-K_ve_v
$$

O eixo vertical do drone, $b_3$, tem de apontar para $F_d$. Falta dizer para onde olha o nariz: escolha uma direção horizontal $c_1$. Dois produtos vetoriais completam os eixos: $b_2$ é $b_3\times c_1$ normalizado, e $b_1=b_2\times b_3$.

```python
import numpy as np

def atitude_desejada(forca, rumo):
    """Rotação cujo eixo z aponta para a força pedida (z para cima)."""
    b3 = forca / np.linalg.norm(forca)
    c1 = np.array([np.cos(rumo), np.sin(rumo), 0])      # para onde o nariz deve olhar
    b2 = np.cross(b3, c1)
    b2 = b2 / np.linalg.norm(b2)
    b1 = np.cross(b2, b3)
    return np.column_stack([b1, b2, b3])

m, g = 1.2, 9.81
R = atitude_desejada(m * np.array([1.0, 0, g]), rumo=0.0)     # quero 1 m/s² para a frente
print(R.round(3))
print("inclinação:", np.degrees(np.arccos(R[2, 2])).round(2), "graus")
```

```
[[ 0.995  0.     0.101]
 [ 0.     1.     0.   ]
 [-0.101  0.     0.995]]
inclinação: 5.82 graus
```

Bate com a conta de bolso: $1/9{,}81=0{,}102$ rad, ou 5,8°.

O empuxo que se manda aos motores é a parte de $F_d$ que cai no eixo **atual** do drone, $F_d\cdot Re_3$, e não o tamanho de $F_d$. Enquanto ele ainda está inclinando, empurrar com tudo o levaria para o lado errado.

### Quando a referência também gira

Se $R_d$ muda com o tempo, compare velocidades angulares no mesmo referencial. A desejada, $\omega_d$, está nos eixos do alvo; leve-a para os do corpo:

$$
e_\omega=\omega-R^{\mathsf T}R_d\,\omega_d
$$

Use $e_\omega$ no lugar de $\omega$ no amortecimento e some ao torque a antecipação

$$
J\left(R^{\mathsf T}R_d\,\dot\omega_d-\omega\times R^{\mathsf T}R_d\,\omega_d\right)
$$

Ela é $J$ vezes a derivada da parcela transportada.

A fonte clássica é [Lee, Leok e McClamroch, *Geometric tracking control of a quadrotor UAV on SE(3)*](https://arxiv.org/abs/1003.2005).

## Onde isso falha

A prova supõe motores sem limite. Um giro de 150° com torque saturado pode perder altura antes de se endireitar. E a construção dos eixos quebra se $F_d$ apontar na mesma direção de $c_1$: aí o produto vetorial é zero, e você precisa de outra direção auxiliar.

## Treino rápido

1. O drone aponta para 179° e o alvo é −179°. Quantos graus faltam?
2. O que acontece com $e_R$ quando o drone está de cabeça para baixo?
3. Que número você registra para saber se ele está longe de verdade?
4. Na prova, para onde vai a energia?
5. O drone ainda está inclinando para a atitude pedida. Por que não mandar já o empuxo inteiro?

<details>

<summary>Respostas do treino</summary>

1. Dois. Quem responde 358 está tratando ângulo como número na reta.
2. Zera, porque $\operatorname{sen}180°=0$. A correção some justo no pior ponto.
3. $\Psi$, ou o próprio ângulo.
4. O termo $-k_\omega\omega$ gasta. Enquanto houver giro, ela cai.
5. Porque ele empurraria para onde o corpo aponta agora, que ainda é o lado errado.

</details>

## Exercícios

**1.** Calcule $e_R$ e $\Psi$ para um giro de 60° em torno de x.

<details>

<summary>Resposta 1</summary>

e_R = (0,866; 0; 0) e Ψ = 1 − 0,5 = 0,5.

</details>

**2.** Um gráfico mostra |e_R| = 0,5. O drone está a 30° ou a 150°?

<details>

<summary>Resposta 2</summary>

Não dá para saber. O custo resolve: 0,134 para 30° e 1,866 para 150°.

</details>

**3.** Com $k_R=3$ e partindo de 90°, qual a maior energia de rotação inicial que ainda garante não chegar a 180°?

<details>

<summary>Resposta 3</summary>

V tem de ficar abaixo de 2 × 3 = 6. A parte de orientação já vale 3 × 1 = 3. Sobram menos de 3 J para a rotação.

</details>

**4.** Peça 9,81 m/s² para a frente em `atitude_desejada`. Qual a inclinação e quanto cresce o empuxo?

<details>

<summary>Resposta 4</summary>

45°, e o empuxo vai a √2 vezes o peso, 41% a mais. Se os motores não tiverem essa folga, o drone desce.

</details>

**Próximo:** [V5 · Trajetórias de mínimo snap](/voo/minimo-snap/)
