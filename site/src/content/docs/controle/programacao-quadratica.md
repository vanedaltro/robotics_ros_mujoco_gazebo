---
title: "5.12 · Restrições e programação quadrática"
description: "Dois motores empurram a mesma caixa. Você precisa de 8 N no total. O motor 1 é econômico e aguenta até 4 N. O motor 2 gasta o dobro e aguenta até 5 N. Quanto cada um…"
---

Dois motores empurram a mesma caixa. Você precisa de 8 N no total. O motor 1 é econômico e aguenta até 4 N. O motor 2 gasta o dobro e aguenta até 5 N. Quanto cada um faz?

Se a resposta fosse só "o mais barato faz tudo", ele queimaria. Aqui o mínimo que a derivada encontra pode estar em um lugar proibido, e a gente precisa de uma técnica nova para conviver com limites.

**Antes de começar:** [Otimização: gradiente, Newton e Gauss–Newton](/controle/otimizacao/) e [Matrizes e sistemas lineares](/matematica/matrizes/).

## Resolver na mão, primeiro sem limites

Seja $F_1$ e $F_2$ as forças em N, com custo $F_1^2+2F_2^2$ e soma igual à demanda $d$. A igualdade já elimina uma incógnita: $F_2=d-F_1$. Sobra

$$
F_1^2+2(d-F_1)^2
$$

Derive e iguale a zero: $2F_1-4(d-F_1)=0$, então $F_1=\tfrac23d$ e $F_2=\tfrac13d$. O motor barato leva dois terços. Com $d=3$ N, são 2 e 1 N. Tudo certo.

Agora $d=8$ N. A conta dá $F_1=5{,}33$ N, e o motor 1 só vai até 4. Como o custo cresce quanto mais a gente se afasta de 5,33, o melhor ponto permitido é o mais perto dele: encostado no limite. $F_1=4$ e $F_2=4$ N.

Em que demanda o motor 1 satura? Quando $\tfrac23d=4$, ou $d=6$ N. E o máximo que a dupla entrega é 4 + 5 = 9 N. Pedir 10 não é caro, é **impossível**.

![O segmento de divisões permitidas entre os dois motores](/midia/d32.png)

*Eixo horizontal F₁, eixo vertical F₂ (o índice não aparece no desenho). Cada ponto do segmento é uma divisão permitida. A numeração na imagem é de uma edição anterior.*

```python
from scipy.optimize import minimize

def repartir(demanda):
    if not 0 <= demanda <= 9:
        return None
    custo = lambda f: f[0]**2 + 2 * f[1]**2
    soma = {"type": "eq", "fun": lambda f: f[0] + f[1] - demanda}
    resultado = minimize(custo, [demanda / 2, demanda / 2], method="SLSQP",
                         bounds=[(0, 4), (0, 5)], constraints=soma,
                         options={"ftol": 1e-11})
    return resultado.x.round(3)

for demanda in [3, 6, 8, 10]:
    print(demanda, "N ->", repartir(demanda))
```

```text
3 N -> [2. 1.]
6 N -> [4. 2.]
8 N -> [4. 4.]
10 N -> None
```

![O motor 1 recebe dois terços até saturar em 4 N](/midia/d33.png)

*Procure o cotovelo em d = 6 N. Dali em diante, o motor 2 absorve todo o aumento. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Trajetórias, trecho de 00:30 a 01:00](/midia/hd-04-trajetorias.mp4)

No mapa, a área verde é o que os motores aguentam e a reta amarela são as divisões que somam a demanda. Na curva laranja, o custo é sempre o mesmo. Com folga, a melhor resposta é onde ela encosta na reta. A bolinha cinza é essa resposta sem limites: quando ela sai da área, vale o ponto permitido mais perto dela.

<cena-3d nome="repartir-a-forca"></cena-3d>

## A forma geral: programa quadrático

Custo quadrático e restrições em linha reta formam um **programa quadrático**, ou QP (do inglês *quadratic program*):

$$
\min_z\ \tfrac12z^THz+g^Tz\qquad\text{com}\qquad Az=b,\quad Gz\le c
$$

$z$ reúne as decisões. $H$ e $g$ descrevem o custo, $Az=b$ são as igualdades e $Gz\le c$ as desigualdades. No nosso caso, $z=(F_1,F_2)$, $H=\mathrm{diag}(2,4)$, $g=0$, a igualdade é $F_1+F_2=d$ e os limites são as desigualdades.

Muita coisa em robótica cai nesse molde. Seguir uma tarefa $Jz\approx r$ gastando pouco significa minimizar $\|Jz-r\|^2+\epsilon\|z\|^2$. Abra o quadrado e você acha $H=2(J^TJ+\epsilon I)$ e $g=-2J^Tr$. Antes de escolher pesos, ponha tudo em unidades comparáveis.

### Convexo: um vale só

Um conjunto é **convexo** quando a linha reta entre dois pontos dele fica toda dentro. Um disco é. Uma lua crescente não é. Uma função é convexa quando a corda entre dois pontos do gráfico nunca passa por baixo dele, como em uma tigela.

Para a quadrática, basta que $H$ não tenha autovalor negativo. Aí todo mínimo local é o mínimo global. É o motivo de tanta gente gostar de QP: se o solver chegou, chegou no lugar certo.

## O preço de um limite

Como saber se um ponto encostado no limite é mesmo o ótimo? Pense em forças. O custo empurra a solução morro abaixo. A parede, se estiver encostada, empurra de volta. No ótimo, os empurrões se cancelam.

Dê um número à força de cada parede: $\lambda$ para igualdades e $\mu$ para desigualdades. São os **multiplicadores**. (Não confunda este $\lambda$ com o do Levenberg–Marquardt.) As condições de **Karush–Kuhn–Tucker**, ou KKT, dizem:

$$
Hz+g+A^T\lambda+G^T\mu=0,\qquad Az=b,\qquad Gz\le c,\qquad \mu\ge0,\qquad \mu_i\,(Gz-c)_i=0
$$

Em palavras: os empurrões se equilibram; as regras são cumpridas; parede só empurra, não puxa; e parede sem contato não empurra. Se isso lembra uma roda apoiada no chão, não é coincidência: a matemática de [Vínculos, reações e forças de contato](/bracos/vinculos/) é a mesma.

Confira com $d=8$. Em (4, 4), o motor 2 está livre: $4F_2+\lambda=0$ dá $\lambda=-16$. O motor 1 está no limite: $2F_1+\lambda+\mu_1=0$ dá $\mu_1=16-8=8$. Deu positivo, então é ótimo.

O 8 tem utilidade prática: é quanto o custo cairia por newton a mais no limite do motor 1. Com limite de 4,1 N, o custo iria de 48 para 4,1² + 2·3,9² = 47,23. Queda de 0,77, perto de 8 × 0,1. O multiplicador diz qual motor vale a pena trocar.

## Como repartir cem newtons

Um robô pesa 100 N e se apoia em dois pés, em −0,2 e +0,2 m. Cada perna aguenta 85 N. Até onde dá para deslocar o **centro de pressão** $p$, o ponto em que o chão empurra na média?

Soma e momento dão duas equações: $N_1+N_2=100$ e $0{,}2(N_2-N_1)=100p$. Resolva:

$$
N_1=50-250p,\qquad N_2=50+250p
$$

A perna direita chega a 85 N em $p=0{,}14$ m. Então o robô só usa de −0,14 a 0,14 m, embora os pés estejam a 0,2 m. **O desenho no chão promete mais do que as pernas cumprem.**

![A força migra para o apoio direito à medida que o centro de pressão avança](/midia/p51.png)

*A soma das duas curvas é sempre 100 N.*

▶ [Animação 2D · repartir cem newtons, 8 s](/midia/p51.mp4)

Um solver de QP dedicado, aqui o CVXPY com CLARABEL (`pip install cvxpy`), avisa quando não há resposta:

```python
import cvxpy as cp

N = cp.Variable(2)                       # forças nos pés, em N
for p in [0.0, 0.10, 0.16]:              # centro de pressão, em m
    restricoes = [cp.sum(N) == 100,
                  0.2 * (N[1] - N[0]) == 100 * p,
                  N >= 0,
                  N <= 85]
    problema = cp.Problem(cp.Minimize(cp.sum_squares(N)), restricoes)
    problema.solve(solver="CLARABEL")
    print(p, problema.status, None if N.value is None else N.value.round(2))
```

```text
0.0 optimal [50. 50.]
0.1 optimal [25. 75.]
0.16 infeasible None
```

`infeasible` não é defeito do programa. É informação física: esse movimento não existe com essas pernas. Trate esse caso no código, porque um dia ele vai aparecer com o robô ligado.

Com dois pés, as duas igualdades já decidem tudo e o custo não tem o que escolher. Com quatro pés sobra liberdade, e aí o custo serve para poupar as pernas ou ficar longe dos limites.

**Experimente:** aumente o limite para 95 N. Qual é o novo alcance do centro de pressão? Faça a conta antes.

<details>

<summary>O que aconteceu aqui</summary>

No limite, um pé leva 95 N e o outro 5 N. A diferença é 90 N, e $p=0{,}2\cdot90/100=0{,}18$ m. Antes, com 85 N, parava em 0,14 m. Agora os 16 cm cabem.

</details>

## E se a decisão for um movimento inteiro?

Dá para pôr nas incógnitas todos os estados e comandos de uma trajetória, e exigir que a física valha entre um instante e o seguinte. Uma forma é a **colocação trapezoidal**: para $\dot x=f(x,u)$ e passo $h$,

$$
x_{k+1}-x_k-\frac h2\left[f(x_k,u_k)+f(x_{k+1},u_{k+1})\right]=0
$$

É a regra do trapézio das integrais, virada restrição. Se $f$ for linear, continua sendo um QP. Se não, vira um problema não linear, como em [Controle ótimo e MPC não linear](/controle/mpc-nao-linear/). Depois de resolver, simule com passo menor: entre dois instantes, o robô pode atravessar uma parede sem que nenhuma restrição perceba.

## Onde isso falha

Restrição precisa ser reta para caber no QP. O atrito em 3D, $\sqrt{F_x^2+F_y^2}\le\mu N$ (este $\mu$ é o coeficiente de atrito, não o multiplicador), é um cone. Troca-se o cone por uma pirâmide, com alguma perda, ou usa-se um solver de cones.

## Treino rápido

1. Demanda de 1,5 N nos motores da abertura. Quanto faz cada um?
2. E de 7 N?
3. A parede não está encostada. Quanto vale o multiplicador?
4. O solver respondeu `infeasible`. É defeito do programa?
5. H tem autovalores 2 e 0,5. O problema é convexo?

<details>

<summary>Respostas do treino</summary>

1. 1 N e 0,5 N.
2. 4 N e 3 N. O motor 1 já está no limite.
3. Zero.
4. Não. O pedido não cabe nos limites.
5. Sim. Nenhum é negativo.

</details>

## Exercícios

**1.** Reparta 4,5 N entre os dois motores da abertura.

**2.** O limite do motor 1 sobe para 5 N. Em que demanda ele satura? Qual a nova demanda máxima?

**3.** Minimize $(x-3)^2$ com $x\le1$. Ache $x$ e o multiplicador $\mu$ pelas condições KKT.

**4.** No robô de dois pés, peça $p=0{,}16$ m. Qual restrição falha, e por quanto? Mudar os pesos do custo resolve?

**5.** A função $x^2-y^2$ é convexa? O que aconteceria com um QP que a usasse, sem limites?

<details>
<summary>Resposta 1</summary>

F₁ = 3 N e F₂ = 1,5 N. Nenhum limite é atingido.

</details>

<details>
<summary>Resposta 2</summary>

Satura quando 2d/3 = 5, ou d = 7,5 N. A demanda máxima passa a 10 N.

</details>

<details>
<summary>Resposta 3</summary>

O mínimo livre é 3, proibido. O melhor é x = 1. A condição 2(x − 3) + μ = 0 dá μ = 4, positivo, como deve ser.

</details>

<details>
<summary>Resposta 4</summary>

N₂ = 50 + 250 × 0,16 = 90 N, 5 N acima do limite. Peso nenhum resolve, porque o custo só escolhe entre opções permitidas e aqui não há opção. É preciso mudar a tarefa, o apoio ou o motor.

</details>

<details>
<summary>Resposta 5</summary>

Não. H = diag(2, −2) tem um autovalor negativo. Andando em y, o custo cai para sempre: não existe mínimo.

</details>

**Material para baixar:** [Controle-46-60.zip](/midia/controle-46-60.zip) traz o laboratório da repartição de forças (siga o LEIA-ME.md). [Derivacoes.ipynb](/midia/derivacoes.ipynb) reúne verificações.

**Próximo:** [5.13 · MPC: planejar, agir, replanejar](/controle/mpc/)
