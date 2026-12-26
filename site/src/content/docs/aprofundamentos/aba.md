---
title: "X4 · ABA: dinâmica direta recursiva"
description: "Empurre uma haste de 1 kg de lado, segurando pela ponta. Ela parece ter 1 kg? Não: parece ter 250 gramas. Ela gira, foge do empurrão e quase não resiste."
---

Empurre uma haste de 1 kg de lado, segurando pela ponta. Ela parece ter 1 kg? Não: parece ter **250 gramas**. Ela gira, foge do empurrão e quase não resiste.

Esse efeito é a chave do ABA, o algoritmo que calcula as acelerações de um robô inteiro sem montar a matriz de massa.

**Antes de começar:** [CRBA: matriz de massa recursiva](/aprofundamentos/crba/). Usamos a mesma haste, o mesmo vetor (giro, vx, vy) e a mesma matriz $X$ de lá.

## De onde saem os 250 gramas

Aplique uma força $f$ na ponta da haste de 1 m, perpendicular a ela. Duas coisas acontecem:

* o centro acelera $f/m=f$;
* a haste gira com $\alpha=\dfrac{f\times0{,}5}{1/12}=6f$.

A ponta acelera a soma: $f+0{,}5\times6f=4f$. Força dividida por aceleração dá 1/4 kg. Se a haste estivesse soldada em algo que a impedisse de girar, a ponta sentiria o quilo inteiro.

Um elo preso por uma junta **solta** pesa menos para o pai do que o mesmo elo com a junta **travada**. O CRBA soma os elos travados. O ABA, *articulated body algorithm*, soma os elos soltos.

O mesmo empurrão nas duas hastes. Gire a direção dele e veja quando soltar a junta deixa de fazer diferença.

<cena-3d nome="junta-solta-ou-travada"></cena-3d>

## Eliminar uma junta

Chame de $\mathcal I^A$ a inércia que a junta $i$ sente, $a_0$ a aceleração que chega do pai e $p$ os esforços que não dependem de aceleração (gravidade não, essa a gente resolve com um truque). A aceleração do elo é a do pai mais a da junta, $a_0+S\ddot q$. O esforço necessário é

$$
F=\mathcal I^A(a_0+S\ddot q)+p
$$

Mas o motor só fornece o torque $\tau=S^TF$. Isole $\ddot q$ com três abreviaturas, $U=\mathcal I^AS$, $D=S^TU$ e $u=\tau-S^Tp$:

$$
\ddot q=\frac{u-U^Ta_0}{D}
$$

Ponha de volta em $F$. O coeficiente de $a_0$ é a inércia que o pai enxerga:

$$
\mathcal I^a=\mathcal I^A-\frac{UU^T}{D}
$$

O resto, que não multiplica $a_0$, também sobe para o pai: $p^a=p+\mathcal I^ac+Uu/D$. O $c$ é a aceleração que aparece só porque o elo já está girando; com o robô parado, $c=0$. No código, $p^a$ é `p_solta`.

A parte subtraída é o que a junta "cede". Confira com a haste:

```python
import numpy as np

I = np.array([[1/3, 0, 1/2], [0, 1, 0], [1/2, 0, 1]])
S = np.array([1.0, 0.0, 0.0])
U = I @ S
D = S @ U
I_solta = I - np.outer(U, U) / D
print("com a junta travada:\n", I.round(4))
print("com a junta solta:\n", I_solta.round(4) + 0.0)
a_pai = np.array([0.2, -0.1, 0.3])
torque = 0.4
qdd = (torque - U @ a_pai) / D
print("aceleração da junta:", round(qdd, 4), " torque conferido:", round(S @ I @ (a_pai + S * qdd), 4))
```

```text
com a junta travada:
 [[0.3333 0.     0.5   ]
 [0.     1.     0.    ]
 [0.5    0.     1.    ]]
com a junta solta:
 [[0.   0.   0.  ]
 [0.   1.   0.  ]
 [0.   0.   0.25]]
aceleração da junta: 0.55  torque conferido: 0.4
```

Lá estão os 0,25 kg de lado, e 1 kg inteiro ao longo da haste, onde girar não ajuda. A primeira linha é zero: o pai pode girar à vontade sem sentir nada, porque a junta absorve. A haste continua com a massa que sempre teve; quem mudou foi o que o pai percebe.

### O braço de dois elos, à mão

Esticado, sem gravidade, com 1 N·m só na primeira junta. A primeira haste contribui com 1/3. A segunda, solta, vale 0,25 kg na ponta da primeira, a 1 m: mais 0,25. Total 0,5833 kg·m², e a aceleração é 1/0,5833 = **1,714 rad/s²**.

Pela matriz de massa do capítulo anterior, eliminar a segunda linha dá $2{,}6667-0{,}8333^2/0{,}3333=0{,}5833$. O mesmo número. O ABA é a eliminação de Gauss disfarçada de física, feita sem escrever a matriz.

![O ABA elimina juntas da ponta até a base](/midia/d14.png)

*Cada junta livre altera a inércia transmitida ao pai. A pose fica fixa durante o cálculo. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Multicorpos, a partir de 01:00](/midia/hd-02-multicorpos.mp4)

## Três passagens

```mermaid
flowchart LR
  A["1. Base à ponta: velocidades"] --> B["2. Ponta à base: elimina juntas"]
  B --> C["3. Base à ponta: acelerações"]
```

O truque da gravidade: em vez de somar o peso de cada elo, finja que a base acelera **para cima** a 9,81 m/s². Dentro de um elevador acelerando, é impossível notar a diferença.

![As acelerações são recuperadas da base até a ponta](/midia/d15.png)

*A última passagem recupera as acelerações que a segunda eliminou. A numeração na imagem é de uma edição anterior.*

O programa é completo e tem um fiscal exigente. Sorteia posturas, velocidades e acelerações. Newton–Euler calcula os torques. O ABA recebe só os torques e precisa devolver as acelerações sorteadas.

```python
import numpy as np

S = np.array([1.0, 0.0, 0.0])                    # a junta só gira: [giro, vx, vy]
I_elo = np.array([[1/3, 0, 1/2],
                  [0,   1, 0],
                  [1/2, 0, 1]])                  # haste de 1 kg e 1 m, vista da ponta de trás

def transporte(angulo, comprimento):
    """Leva a velocidade do referencial do pai ao do filho."""
    c, s = np.cos(angulo), np.sin(angulo)
    return np.array([[1, 0, 0],
                     [s * comprimento, c, s],
                     [c * comprimento, -s, c]])

def cadeia(q):
    return [transporte(angulo, 1.0 if i > 0 else 0.0) for i, angulo in enumerate(q)]

def crba(q):
    n = len(q)
    X = cadeia(q)
    composta = [I_elo.copy() for _ in range(n)]
    M = np.zeros((n, n))
    for i in reversed(range(n)):
        forca = composta[i] @ S                  # esforço para acelerar só a junta i
        M[i, i] = S @ forca
        for j in range(i, 0, -1):                # desce até a base
            forca = X[j].T @ forca
            M[i, j - 1] = M[j - 1, i] = S @ forca
        if i > 0:                                # entrega a inércia ao pai
            composta[i - 1] += X[i].T @ composta[i] @ X[i]
    return M

def produto_vetorial(v):
    w, x, y = v
    return np.array([[0, 0, 0], [y, 0, -w], [-x, w, 0]])

def ida(q, dq):
    """Da base à ponta: velocidade, viés da junta e viés da força de cada elo."""
    X = cadeia(q)
    v = np.zeros(3)
    vies_junta, vies_forca = [], []
    for Xi, taxa in zip(X, dq):
        v = Xi @ v + S * taxa
        vies_junta.append(produto_vetorial(v) @ (S * taxa))
        vies_forca.append(-produto_vetorial(v).T @ I_elo @ v)
    return X, vies_junta, vies_forca

GRAVIDADE = np.array([0.0, 0.0, 9.81])       # base "acelerando para cima"

def newton_euler(q, dq, ddq):
    X, c, p = ida(q, dq)
    n = len(q)
    a = GRAVIDADE
    torque = np.zeros(n)
    for i in range(n):
        a = X[i] @ a + c[i] + S * ddq[i]
        p[i] = p[i] + I_elo @ a
    for i in reversed(range(n)):
        torque[i] = S @ p[i]
        if i > 0:
            p[i - 1] = p[i - 1] + X[i].T @ p[i]
    return torque

def aba(q, dq, torque):
    n = len(q)
    X, c, p = ida(q, dq)                      # passagem 1: velocidades
    I_art = [I_elo.copy() for _ in range(n)]
    U, D, u = np.zeros((n, 3)), np.zeros(n), np.zeros(n)
    for i in reversed(range(n)):              # passagem 2: da ponta à base
        U[i] = I_art[i] @ S
        D[i] = S @ U[i]
        u[i] = torque[i] - S @ p[i]
        if i > 0:
            I_solta = I_art[i] - np.outer(U[i], U[i]) / D[i]
            p_solta = p[i] + I_solta @ c[i] + U[i] * u[i] / D[i]
            I_art[i - 1] += X[i].T @ I_solta @ X[i]
            p[i - 1] = p[i - 1] + X[i].T @ p_solta
    a = GRAVIDADE
    ddq = np.zeros(n)
    for i in range(n):                        # passagem 3: da base à ponta
        a = X[i] @ a + c[i]
        ddq[i] = (u[i] - U[i] @ a) / D[i]
        a = a + S * ddq[i]
    return ddq

sorteio = np.random.default_rng(72)
pior = 0.0
for n in [2, 3, 6]:
    for _ in range(20):
        q, dq, ddq = sorteio.normal(size=(3, n))
        torque = newton_euler(q, dq, ddq)
        pior = max(pior, abs(aba(q, dq, torque) - ddq).max())
        vies = newton_euler(q, dq, np.zeros(n))
        pior = max(pior, abs(crba(q) @ ddq + vies - torque).max())
print("60 casos, maior erro:", f"{pior:.1e}")
```

```text
60 casos, maior erro: 1.3e-13
```

Três algoritmos, uma resposta. Os vieses em `ida` guardam os efeitos de velocidade: o elo gira, e o que era "para a frente" muda de direção.

## Vale a pena?

Junte ao final do mesmo arquivo:

```python
from timeit import timeit

for n in [3, 12, 24, 48]:
    q, dq, torque = np.linspace(0.05, 0.2, n), np.full(n, 0.1), np.zeros(n)
    def pela_matriz():
        return np.linalg.solve(crba(q), torque - newton_euler(q, dq, np.zeros(n)))
    t_aba = min(timeit(lambda: aba(q, dq, torque), number=20) for _ in range(5)) * 50
    t_matriz = min(timeit(pela_matriz, number=20) for _ in range(5)) * 50
    print(f"{n:2d} juntas: ABA {t_aba:.2f} ms, CRBA com sistema linear {t_matriz:.2f} ms")
```

```text
 3 juntas: ABA 0.06 ms, CRBA com sistema linear 0.06 ms
12 juntas: ABA 0.24 ms, CRBA com sistema linear 0.34 ms
24 juntas: ABA 0.50 ms, CRBA com sistema linear 0.79 ms
48 juntas: ABA 0.98 ms, CRBA com sistema linear 2.45 ms
```

Os tempos são de um computador só, em Python puro. Os seus serão outros. O que importa é a forma: de 24 para 48 juntas, o ABA dobra e o outro triplica. O custo do ABA cresce em linha reta com o número de juntas.

| Preciso de | Use |
| --- | --- |
| Torques, dadas as acelerações | Newton–Euler |
| A matriz de massa, para controle ou contato | CRBA |
| Só as acelerações, para simular | ABA |

**Experimente:** troque `GRAVIDADE` por `np.zeros(3)` e chame `aba(np.zeros(2), np.zeros(2), np.array([1.0, 0.0]))`: duas juntas esticadas e paradas, 1 N·m na primeira. A primeira aceleração deve sair 1,714 rad/s².

## Onde isso falha

O $D$ aparece no denominador. Um elo final sem inércia em torno da junta zera $D$ e o programa explode. E esta versão vale para cadeias abertas. Um mecanismo fechado, como o de quatro barras, ou um pé no chão pede os vínculos de [Vínculos, reações e forças de contato](/bracos/vinculos/) por cima. O ABA ajuda aí também: aplique uma força de teste no contato, rode, subtraia a resposta livre e você tem uma coluna de $M^{-1}J^T$ sem inverter nada.

## Treino rápido

1. Uma haste de 4 kg está solta por uma ponta. Quanto ela parece pesar quando você empurra essa ponta de lado?
2. E se você empurrar ao longo da haste?
3. O que o ABA devolve: torques, matriz ou acelerações?
4. Para que fingir que a base acelera para cima?
5. Você precisa da matriz de massa para um controle por torque calculado. ABA ou CRBA?

<details>

<summary>Respostas do treino</summary>

1. 1 kg: um quarto da massa.
2. Os 4 kg inteiros. Nessa direção ela não consegue fugir girando.
3. As acelerações, sem montar a matriz.
4. Para a gravidade entrar em todos os elos de uma vez, sem somar peso por peso.
5. CRBA. O ABA não monta a matriz.

</details>

## Exercícios

**1.** Uma haste de 3 kg e 2 m, com a junta solta em uma ponta. Que massa o pai sente de lado?

**2.** Ache a aceleração da **segunda** junta no braço esticado com 1 N·m só na primeira.

**3.** Uma haste solta na horizontal, presa por uma ponta. Com que aceleração angular ela começa a cair? Use a fórmula do ABA com o truque da gravidade.

**4.** Quando compensa montar $M$, mesmo com o ABA disponível?

<details>
<summary>Resposta 1</summary>

Centro: f/3. Giro: f × 1/(3 × 4/12) = f. A ponta acelera f/3 + 1 × f = 4f/3. Massa sentida: 0,75 kg, um quarto da massa, como antes. O comprimento não importa.

</details>

<details>
<summary>Resposta 2</summary>

A ponta do primeiro elo acelera 1,714 m/s² de lado, e o giro herdado é 1,714 rad/s². Então Uᵀa₀ = 1,714/3 + 1,714/2 = 1,4286, e a aceleração é −1,4286/(1/3) = −4,286 rad/s². O cotovelo dobra para trás.

</details>

<details>
<summary>Resposta 3</summary>

a₀ = (0; 0; 9,81) e Uᵀa₀ = 9,81/2 = 4,905. Com torque zero, a aceleração é −4,905/(1/3) = −14,7 rad/s², igual a 3g/(2L).

</details>

<details>
<summary>Resposta 4</summary>

Quando você precisa de M para outra coisa: torque calculado, massa aparente na ponta, vínculos ou otimização de corpo inteiro. E em robôs pequenos, onde os dois empatam.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [X5 · Trajetórias linearizadas e sistemas híbridos](/aprofundamentos/sistemas-hibridos/)
