---
title: "X3 · CRBA: matriz de massa recursiva"
description: "Para o braço de dois elos, a matriz de massa saiu de uma página de contas. Para um humanoide de 30 juntas, seriam semanas. O MuJoCo faz isso a cada milésimo de…"
---

Para o braço de dois elos, a matriz de massa saiu de uma página de contas. Para um humanoide de 30 juntas, seriam semanas. O MuJoCo faz isso a cada milésimo de segundo. Qual é o truque?

Ele não deriva energia nenhuma. Ele junta os elos da ponta para a base, como quem empilha caixas, e pergunta a cada junta: "quanto custa acelerar só você?"

**Antes de começar:** [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/), [Newton–Euler e validação](/bracos/newton-euler/) e [Matrizes e sistemas lineares](/matematica/matrizes/).

## O significado de uma coluna

Com o robô parado e sem gravidade, $\tau=M\ddot q$. Acelere só a junta 2, com 1 rad/s². O produto devolve a coluna 2 de $M$: os torques que **todas** as juntas precisam fazer para que só aquela se mova.

Duas hastes de 1 kg e 1 m, esticadas:

* **Acelere só a junta 2.** Só a segunda haste gira, em torno da ponta dela. A inércia é $mL^2/3=1/3$. Então $M_{22}=0{,}333$. O centro dela acelera a 0,5 m/s², o que pede 0,5 N. Essa força passa a 1 m da base e a junta 1 precisa fornecer $1/3+0{,}5\times1=0{,}833$. É $M_{12}$.
* **Acelere só a junta 1.** As duas hastes giram juntas, como uma só de 2 m e 2 kg: $2\times2^2/3=2{,}667$. É $M_{11}$.

Note que para $M_{11}$ tratamos a junta 2 como **soldada**. Somar as inércias de tudo que vem depois de uma junta, com as juntas travadas, é a ideia do **CRBA**, o algoritmo dos corpos rígidos compostos.

Agora com três hastes. Tudo o que está em turquesa se move como uma peça só, e os torques em laranja são a coluna da matriz.

<cena-3d nome="acelere-so-uma"></cena-3d>

![A matriz de massa muda com a pose](/midia/d13.png)

*O segundo elo dobra e a inércia sentida pela primeira junta cai. A terceira junta gira ao contrário, com metade do ângulo. A numeração na imagem é de uma edição anterior.*

## Um vetor que carrega giro e velocidade

Para o computador, convém juntar giro e translação. No plano, a **velocidade espacial** de um elo é $V=(\omega,v_x,v_y)$, com a velocidade medida na junta de trás do elo e nos eixos do próprio elo. O **esforço** é $F=(n,f_x,f_y)$, torque e força. O produto $F^TV$ é potência, em W.

Qual é a inércia nessa linguagem? O centro da haste está a 0,5 m da junta, então a velocidade lateral dele é $v_y+\omega/2$. Com inércia central 1/12:

$$
T=\tfrac12\cdot\tfrac1{12}\omega^2+\tfrac12v_x^2+\tfrac12\left(v_y+\tfrac\omega2\right)^2
=\tfrac12\left(\tfrac13\omega^2+\omega v_y+v_x^2+v_y^2\right)
$$

Escreva como $\tfrac12V^T\mathcal I\,V$ e leia os coeficientes:

$$
\mathcal I=\begin{bmatrix}1/3&0&1/2\\0&1&0\\1/2&0&1\end{bmatrix}
$$

O 1/3 é a inércia em torno da junta. O 1/2 é $m\times0{,}5$: girar em torno da junta também empurra o centro de lado. Em 3D, com $C$ a matriz do produto vetorial pela posição do centro, a mesma conta dá

$$
\mathcal I=\begin{bmatrix}I_C+mC^TC&mC\\mC^T&mI_3\end{bmatrix}
$$

## Passar de um elo para o outro

Uma matriz $X$ leva a velocidade do pai ao referencial do filho, com a junta travada. Ela soma a velocidade causada pelo giro do pai e gira os eixos.

E o esforço, na volta? A potência não pode depender de quem a mede: $F_f^T(XV_p)=(X^TF_f)^TV_p$. Logo, **velocidade vai com** $X$**, esforço volta com** $X^T$. Aplicando à energia, a inércia do filho vista pelo pai é $X^T\mathcal I X$.

A receita, da ponta à base:

1. $F=\mathcal I^c_iS$: esforço para acelerar só a junta $i$, com tudo depois dela soldado. $S=(1,0,0)$ diz que a junta só gira.
2. $M_{ii}=S^TF$. Desça com $F\leftarrow X^TF$ e preencha $M_{i,i-1}$, $M_{i,i-2}$…
3. Entregue a inércia ao pai: $\mathcal I^c_p\leftarrow\mathcal I^c_p+X^T\mathcal I^c_iX$.

![As inércias são reunidas da ponta até a base](/midia/d12.png)

*As setas mostram a ordem do cálculo. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Multicorpos, a partir de 00:30](/midia/hd-02-multicorpos.mp4)

## Código, com um fiscal

O fiscal é a fórmula da energia, $M=\sum J_i^T\mathcal I_iJ_i$, com o Jacobiano de cada elo. Outro caminho, mesma resposta.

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

def por_energia(q):
    n = len(q)
    J = np.zeros((3, n))
    M = np.zeros((n, n))
    for i, X in enumerate(cadeia(q)):
        J = X @ J
        J[:, i] += S
        M += J.T @ I_elo @ J
    return M

print("esticado:\n", crba([0, 0]).round(4))
print("dobrado a 90°:\n", crba([0, np.pi / 2]).round(4))
q = np.array([0.3, -0.7, 0.4])
print("três elos:\n", crba(q).round(5))
print("maior diferença para o método da energia:", f"{abs(crba(q) - por_energia(q)).max():.1e}")
print("autovalores:", np.linalg.eigvalsh(crba(q)).round(4))
```

```text
esticado:
 [[2.6667 0.8333]
 [0.8333 0.3333]]
dobrado a 90°:
 [[1.6667 0.3333]
 [0.3333 0.3333]]
três elos:
 [[8.17092 4.21266 1.27153]
 [4.21266 2.58773 0.79386]
 [1.27153 0.79386 0.33333]]
maior diferença para o método da energia: 8.9e-16
autovalores: [ 0.0785  0.3636 10.6499]
```

A primeira matriz é a que fizemos à mão. Dobrar o cotovelo a 90° tira 1 kg·m² da primeira junta: patinadora fecha os braços, gira mais fácil.

Os autovalores são todos positivos, e têm de ser: $\tfrac12v^TMv$ é energia cinética. Um autovalor negativo ou zero denuncia erro no código ou elo sem massa.

**Experimente:** gire só a primeira junta, de 0 a 90°. Que elementos de $M$ mudam? Explique antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Nenhum. Girar a base vira o braço inteiro, sem mudar a distância entre as peças. Com o cotovelo a 0,5 rad, $M$ é a mesma com a base a 0 ou a 90°: 2,544, 0,772 e 0,333. O que muda $M$ é dobrar as juntas que vêm depois.

</details>

## Onde isso falha

O laço interno desce até a base para cada junta. Em uma corrente comprida, o trabalho cresce com o quadrado do número de juntas, e resolver o sistema depois cresce com o cubo. Em um robô com várias pernas curtas isso quase não incomoda. Para cadeias longas, existe um caminho que nem monta a matriz: [ABA: dinâmica direta recursiva](/aprofundamentos/aba/).

Também não há gravidade nem termos de velocidade aqui. O CRBA dá só $M$. O resto vem de Newton–Euler.

## Treino rápido

1. O que a coluna 3 da matriz de massa conta?
2. Para achar $M_{11}$, a junta 2 fica solta ou soldada?
3. Por que uma junta parada precisa fazer torque quando outra acelera?
4. O braço dobra o cotovelo. $M_{11}$ sobe ou desce?
5. O programa devolveu um autovalor negativo. O que você faz?

<details>

<summary>Respostas do treino</summary>

1. Os torques de todas as juntas para acelerar só a junta 3, com 1 rad/s².
2. Soldada. As inércias de tudo o que vem depois se somam.
3. Porque a peça acelerada empurra a vizinha. Sem esse torque, a junta parada sairia do lugar.
4. Desce: a massa chega mais perto da base.
5. Procura o erro. Energia cinética não pode ser negativa.

</details>

## Exercícios

**1.** Com o cotovelo a 90°, ache $M_{11}$ e $M_{12}$ à mão. Confira com o programa.

**2.** Dobrado a 180°, a segunda haste volta sobre a primeira. Qual é $M_{11}$? Previsão antes da conta.

**3.** Escreva $\mathcal I$ para uma massa pontual de 2 kg a 0,5 m da junta.

**4.** Por que $M$ não depende da primeira junta em uma cadeia de base fixa?

<details>
<summary>Resposta 1</summary>

O centro da segunda haste fica a √(1 + 0,25) m da base. M₁₁ = 1/3 + 1/12 + 1,25 = 1,6667. Para M₁₂, acelerar a junta 2 pede 0,5 N na direção do primeiro elo. Essa força não tem braço em relação à base, então sobra só 1/3.

</details>

<details>
<summary>Resposta 2</summary>

O centro da segunda haste fica a 0,5 m da base: 1/3 + 1/12 + 0,25 = 0,6667. Um quarto do valor esticado.

</details>

<details>
<summary>Resposta 3</summary>

mL² = 0,5 e mL = 1. A matriz é $\begin{bmatrix}0{,}5&0&1\\0&2&0\\1&0&2\end{bmatrix}$. Um dos autovalores é zero: girar em torno da própria massa não custa energia. Por isso elos reais têm inércia central.

</details>

<details>
<summary>Resposta 4</summary>

Girar o robô inteiro em torno da base não muda a posição de um elo em relação ao outro. A energia cinética para as mesmas taxas é a mesma. Já a gravidade depende dela, mas não está em M.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [X4 · ABA: dinâmica direta recursiva](/aprofundamentos/aba/)
