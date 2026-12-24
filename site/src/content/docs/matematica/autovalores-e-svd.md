---
title: "1.12 · Autovalores: as direções que a matriz não entorta"
description: "Empurre um robô e solte. Ele volta para o lugar, balança ou cai? A resposta está em dois ou três números escondidos na matriz. Aqui você aprende a achá-los."
---

Empurre um robô de leve e solte. Um volta para o lugar sem drama. Outro balança e para. O terceiro cai. Nenhum deles se importa muito com a força do seu dedo: quem decide são dois ou três números, escondidos na matriz que descreve o robô.

Esses números são os **autovalores**. O nome assusta mais que a ideia. Neste capítulo você acha os de uma matriz na mão, vê o que cada um faz e aprende a ler neles se um sistema volta, balança ou cai.

**Antes de começar:** produto de matriz por vetor e determinante, de [Matrizes e sistemas lineares](/matematica/matrizes/), e a exponencial, de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Quase todo vetor sai torto

Pegue esta matriz e vá passando vetores por ela:

$$
M=\begin{bmatrix}2&1\\1&2\end{bmatrix}
$$

| Entra | Sai | O que aconteceu |
| --- | --- | --- |
| $(1,\,0)$ | $(2,\,1)$ | esticou e **mudou de direção** |
| $(0,\,1)$ | $(1,\,2)$ | esticou e **mudou de direção** |
| $(1,\,1)$ | $(3,\,3)$ | ficou 3 vezes maior, na **mesma direção** |
| $(1,\,-1)$ | $(1,\,-1)$ | saiu igualzinho |

As duas últimas são especiais. Nelas, a matriz inteira se comporta como um número só: vezes 3 em uma, vezes 1 na outra.

Gire a seta e procure essas direções com a mão. Elas aparecem quando a seta que entra e a que sai ficam na mesma linha:

<cena-3d nome="seta-que-nao-entorta"></cena-3d>

Agora os nomes. Se $A$ multiplicada por $\mathbf v$ só estica $\mathbf v$,

$$
A\mathbf v=\lambda\mathbf v,\qquad \mathbf v\ne0,
$$

então $\mathbf v$ é um **autovetor** e o número $\lambda$ (lambda) é o **autovalor** dele, o fator de esticamento.

Duas coisas para não se confundir:

- **O tamanho do autovetor não importa.** $(1,1)$, $(5,5)$ e $(-2,-2)$ são a mesma direção, e todos ficam 3 vezes maiores.
- **O autovalor pode ser negativo.** Aí a seta vira para o lado oposto, mas continua na mesma linha.

## Como achar sem ficar girando seta

Tudo sai de uma pergunta: para quais valores de $\lambda$ existe um $\mathbf v$ diferente de zero com $A\mathbf v=\lambda\mathbf v$?

**Passo 1: leve tudo para um lado.** Como $\lambda\mathbf v$ é o mesmo que $\lambda I\mathbf v$, com $I$ a matriz identidade,

$$
(A-\lambda I)\,\mathbf v=0.
$$

**Passo 2: use o determinante.** Se a matriz $A-\lambda I$ tivesse inversa, bastaria multiplicar pelos dois lados e daria $\mathbf v=0$, que não serve. Então ela **não pode** ter inversa. E matriz sem inversa é matriz com determinante zero:

$$
\det(A-\lambda I)=0.
$$

Na nossa $M$, é só tirar $\lambda$ da diagonal:

$$
\det\begin{bmatrix}2-\lambda&1\\1&2-\lambda\end{bmatrix}=(2-\lambda)^2-1=0.
$$

Então $2-\lambda=1$ ou $2-\lambda=-1$. Dá $\lambda=1$ ou $\lambda=3$, os dois números da tabela.

**Passo 3: ache a direção de cada um.** Ponha o valor de volta. Com $\lambda=3$, a matriz $M-3I$ dá a equação $-v_1+v_2=0$, ou seja, $v_1=v_2$: a direção $(1,1)$. Com $\lambda=1$, dá $v_1+v_2=0$: a direção $(1,-1)$.

As duas linhas do sistema sempre dizem a mesma coisa, porque o determinante é zero. Não é erro seu: sobra uma direção inteira de respostas.

**Confira em cinco segundos.** Em matriz $2\times2$, a soma dos autovalores é a soma da diagonal, chamada **traço**, e o produto deles é o determinante. Aqui: $1+3=2+2$ e $1\times3=4-1$. Fechou.

### Outra, agora com números negativos

Esta matriz vai nos acompanhar até o fim do capítulo:

$$
A=\begin{bmatrix}-1&2\\0&-3\end{bmatrix}
$$

$$
\det(A-\lambda I)=(-1-\lambda)(-3-\lambda)-2\cdot0=0\quad\Longrightarrow\quad\lambda=-1\ \text{ou}\ \lambda=-3.
$$

- Para $\lambda=-1$: $(A+I)\mathbf v=0$ dá $2v_2=0$. Direção $\mathbf v_1=(1,0)$.
- Para $\lambda=-3$: $(A+3I)\mathbf v=0$ dá $2v_1+2v_2=0$. Direção $\mathbf v_2=(1,-1)$.

Confira a segunda: $A(1,-1)=(-1-2,\;3)=(-3,\,3)=-3\,(1,-1)$. Agora deixe o computador fazer:

```python
import numpy as np

A = np.array([[-1.0, 2.0], [0.0, -3.0]])
autovalores, autovetores = np.linalg.eig(A)
print("autovalores:", autovalores)
print("autovetores:")
print(autovetores.round(4))
v = autovetores[:, 1]
print("A v:     ", (A @ v).round(4))
print("lambda v:", (autovalores[1] * v).round(4))
```

```text
autovalores: [-1. -3.]
autovetores:
[[ 1.     -0.7071]
 [ 0.      0.7071]]
A v:      [ 2.1213 -2.1213]
lambda v: [ 2.1213 -2.1213]
```

O NumPy entrega os autovetores em **colunas**, todos com tamanho 1. O segundo saiu $(-0{,}7071;\ 0{,}7071)$ e o nosso era $(1,-1)$. É a mesma direção, encolhida e com o sinal trocado. Os dois estão certos.

## Para que serve: cada direção no seu ritmo

Até aqui, geometria. Agora o robô.

Muito sistema, perto do ponto de equilíbrio, obedece a $\dot{\mathbf x}=A\mathbf x$: a matriz olha onde o estado está e diz para onde ele vai. O ponto em cima é a derivada no tempo. O vetor $\mathbf x$ guarda o quanto o sistema saiu do lugar, por exemplo inclinação e velocidade.

Com um número só, você já conhece a resposta. Se $\dot x=\lambda x$, então $x(t)=e^{\lambda t}x(0)$: cresce ou encolhe sozinho.

Com uma matriz, os números se misturam. A menos que você comece **em cima de um autovetor**. Ali $A\mathbf x=\lambda\mathbf x$, e a velocidade aponta na própria linha do estado. Ele não tem como sair dela:

$$
\mathbf x(t)=e^{\lambda t}\,\mathbf x(0).
$$

A matriz virou um número outra vez. Cada par desses, uma direção com o seu ritmo, se chama **modo**.

### E se eu não começar em cima de um?

Escreva a partida como soma de autovetores e deixe cada parcela seguir o seu caminho. Partindo de $(0,1)$:

$$
\begin{bmatrix}0\\1\end{bmatrix}=\begin{bmatrix}1\\0\end{bmatrix}-\begin{bmatrix}1\\-1\end{bmatrix}=\mathbf v_1-\mathbf v_2.
$$

A parcela $\mathbf v_1$ encolhe com $e^{-t}$ e a $\mathbf v_2$, com $e^{-3t}$:

$$
\mathbf x(t)=e^{-t}\begin{bmatrix}1\\0\end{bmatrix}-e^{-3t}\begin{bmatrix}1\\-1\end{bmatrix}.
$$

Um segundo depois, com $e^{-1}=0{,}368$ e $e^{-3}=0{,}050$, o estado é $(0{,}318;\ 0{,}050)$. O modo de $-3$ quase sumiu. O que sobrou está quase deitado sobre $\mathbf v_1$: **o modo mais lento fica por último**, e é ele que diz quanto tempo você espera.

```python
import numpy as np
from scipy.linalg import expm

A = np.array([[-1.0, 2.0], [0.0, -3.0]])
x0 = np.array([0.0, 1.0])
t = 1.0

pelos_modos = np.array([np.exp(-t) - np.exp(-3 * t), np.exp(-3 * t)])
print("modos:", pelos_modos.round(5))
print("expm: ", (expm(A * t) @ x0).round(5))
```

```text
modos: [0.31809 0.04979]
expm:  [0.31809 0.04979]
```

`expm(A*t)` é a **exponencial de matriz**, a mesma série de Taylor com matriz no lugar do número: $I+At+(At)^2/2+\cdots$. Ela faz a conta dos modos por você. Cuidado: `np.exp` não serve, porque só aplica a exponencial em cada elemento.

![Dois modos: o de autovalor −3 some depressa e o de −1 fica por último. O ponto branco é a soma.](/midia/a02.png)

[Veja a animação, aos 30 segundos](/midia/hd-01-matematica.mp4).

### O sinal manda

Solte o estado em vários pontos e troque a matriz:

<cena-3d nome="modos-no-plano"></cena-3d>

| Autovalor | O modo | O robô |
| --- | --- | --- |
| negativo | encolhe | volta para o lugar |
| zero | fica parado | não volta nem foge |
| positivo | cresce | vai embora, ou cai |

Basta **um** positivo para o conjunto ser instável. Os outros modos podem estar encolhendo à vontade: o que cresce acaba ganhando.

O tamanho diz a pressa. Um modo de autovalor $-2$ por segundo tem constante de tempo $1/2$ s: a cada meio segundo, sobra 37% dele. Depois de cinco dessas, menos de 1%.

### Passo a passo, a régua muda

Um computador não vive em tempo contínuo. Ele calcula $\mathbf x_{k+1}=A\,\mathbf x_k$, uma vez por ciclo. Em cima de um autovetor, cada ciclo multiplica por $\lambda$, e depois de $k$ ciclos sobra $\lambda^k$. Agora o modo morre quando $|\lambda|<1$, e um $\lambda=-1{,}2$ cresce trocando de sinal. Guarde essa diferença para [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/).

## E quando nenhuma direção escapa?

Gire o plano 90°. A seta que entra apontando para a direita sai apontando para cima. Nenhuma fica na mesma linha. O que a conta diz?

$$
\det\begin{bmatrix}-\lambda&-1\\1&-\lambda\end{bmatrix}=\lambda^2+1=0.
$$

Nenhum número ao quadrado dá $-1$, entre os que você usou até hoje. Existe um tipo de número em que isso vale, o **complexo**, e ele chega com calma em [Laplace](/fisica/laplace/). Por enquanto guarde só o recado:

> Autovalor complexo quer dizer que o sistema **gira em torno do equilíbrio**, ou seja, oscila.

É o caso da massa presa à mola, que você encontra em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/). Na cena acima, escolha a matriz que balança: o estado dá voltas enquanto encolhe.

![Massa, mola e amortecedor: os autovalores deste sistema dizem se ele oscila e quanto demora a parar. A numeração na imagem é de uma edição anterior.](/midia/b14.png)

## O caso bem-comportado: matriz simétrica

Volte à tabela do começo. As direções $(1,1)$ e $(1,-1)$ são perpendiculares. Não foi sorte. $M$ é **simétrica**, isto é, igual à própria transposta, e toda matriz simétrica tem duas garantias:

- os autovalores são números reais, sem complexo;
- dá para escolher autovetores perpendiculares entre si.

Isso importa porque as matrizes simétricas aparecem o tempo todo: massa e inércia, incerteza de sensor, curvatura de uma função.

E ela responde a uma pergunta útil. Considere a função $f(\mathbf x)=\mathbf x^TM\mathbf x$, que entra com um vetor e sai com um número. Com $\mathbf x=(x,y)$, a nossa dá $2x^2+2xy+2y^2$. É uma tigela, com o fundo no zero? Aquele $2xy$ atrapalha a leitura.

Troque os eixos: chame de $a$ e $b$ o quanto $\mathbf x$ anda em cada autovetor, com os autovetores de tamanho 1. O termo misturado some e a função vira

$$
f=3a^2+1b^2.
$$

Confira com $\mathbf x=(1,1)$. Pela conta original, $2+2+2=6$. Nos eixos novos, ele está inteiro em cima do primeiro autovetor: $a=\sqrt2$, $b=0$ e $3a^2=6$. Igual.

Os coeficientes são os autovalores. Dois positivos, então $f>0$ em qualquer lugar fora do zero: é tigela. Uma matriz simétrica assim se chama **definida positiva**. Se um autovalor fosse negativo, haveria uma direção de descida, e a tigela viraria sela.

O teste vale sempre: simétrica com todos os autovalores positivos, tigela. Você vai usá-lo em energia, em custo e em incerteza.

## Guardar a matriz pelos modos

Ponha os autovetores nas colunas de uma matriz $V$ e os autovalores na diagonal de $\Lambda$ (lambda maiúsculo). Se há uma direção independente para cada dimensão,

$$
A=V\Lambda V^{-1}.
$$

Leia da direita para a esquerda, que é a ordem em que age sobre um vetor: $V^{-1}$ separa o vetor nos modos, $\Lambda$ estica cada um, e $V$ junta tudo de volta. Isso é **diagonalizar**. É o que fizemos na mão com $(0,1)$.

A vantagem aparece quando a conta se repete. Aplicar $A$ dez vezes é separar uma vez, elevar cada autovalor à décima e juntar.

## Onde isso falha

**Autovalor negativo garante o fim, não o meio.** Troque o 2 da nossa matriz por 10. Os autovalores continuam $-1$ e $-3$, e mesmo assim o estado cresce antes de sumir:

```python
import numpy as np
from scipy.linalg import expm

for mistura in (2.0, 10.0):
    A = np.array([[-1.0, mistura], [0.0, -3.0]])
    tamanhos = [np.linalg.norm(expm(A * t) @ [0.0, 1.0]) for t in np.linspace(0, 6, 601)]
    print(f"mistura {mistura:4.0f}: autovalores {np.linalg.eigvals(A)}   maior tamanho {max(tamanhos):.2f}   depois de 6 s {tamanhos[-1]:.3f}")
```

```text
mistura    2: autovalores [-1. -3.]   maior tamanho 1.00   depois de 6 s 0.002
mistura   10: autovalores [-1. -3.]   maior tamanho 1.93   depois de 6 s 0.012
```

Começou com tamanho 1 e quase dobrou no caminho. Os dois autovetores apontam para lados parecidos, e a soma escondia duas parcelas grandes que se cancelavam. Quando a rápida some, a outra aparece. Se no meio do caminho havia uma parede, o "estável" não ajudou.

**Às vezes faltam direções.** $\begin{bmatrix}1&1\\0&1\end{bmatrix}$ tem o autovalor 1 repetido e só uma direção, $(1,0)$. Não dá para diagonalizar. A `expm` funciona do mesmo jeito.

**Vale perto do equilíbrio.** Robô de verdade não é $\dot{\mathbf x}=A\mathbf x$. A matriz é uma aproximação em volta de um ponto. Longe dele, os autovalores não prometem nada.

## Treino rápido

1. Autovalores de $\operatorname{diag}(4,-2)$, a matriz com 4 e −2 na diagonal e zero no resto
2. $\begin{bmatrix}1&2\\2&1\end{bmatrix}$ vezes $(1,1)$. É autovetor? Com que autovalor?
3. O outro autovalor da matriz do item 2, só com o traço
4. O sistema $\dot{\mathbf x}=A\mathbf x$ com essa matriz é estável?
5. Autovalor $-4$ por segundo. Qual é a constante de tempo?
6. No computador, $\mathbf x_{k+1}=A\mathbf x_k$ com autovalores 0,9 e −0,5. O estado some?
7. $\begin{bmatrix}1&2\\2&5\end{bmatrix}$ é definida positiva?

<details>
<summary>Respostas do treino</summary>

1. 4 e −2: a matriz só estica os eixos
2. Dá $(3,3)$. Sim, com autovalor 3
3. O traço é 2, então o outro é $2-3=-1$
4. Não: o modo de autovalor 3 cresce
5. $1/4=0{,}25$ s
6. Sim: os dois têm módulo menor que 1
7. Sim: o determinante é 1 e o traço é 6. Produto e soma positivos, então os dois são positivos

</details>

## Exercícios

**1.** Ache os autovalores e as direções de $\begin{bmatrix}4&1\\2&3\end{bmatrix}$. Confira com o traço e o determinante.

<details>
<summary>Resposta 1</summary>

$(4-\lambda)(3-\lambda)-2=\lambda^2-7\lambda+10=0$, então $\lambda=5$ ou $\lambda=2$. Soma 7, produto 10: confere.

Para 5: $-v_1+v_2=0$, direção $(1,1)$. Para 2: $2v_1+v_2=0$, direção $(1,-2)$. Não são perpendiculares, e nem precisavam ser: a matriz não é simétrica.

</details>

**2.** Um sistema tem autovalores −0,5 e −20 por segundo. Quanto tempo leva para praticamente parar? Qual dos dois decide?

<details>
<summary>Resposta 2</summary>

O mais lento decide. A constante de tempo é $1/0{,}5=2$ s, e cinco delas dão 10 s. O outro modo some em 0,25 s e ninguém percebe.

</details>

**3.** Mostre que, numa matriz $2\times2$, a soma dos autovalores é o traço e o produto é o determinante.

<details>
<summary>Resposta 3</summary>

$(a-\lambda)(d-\lambda)-bc=\lambda^2-(a+d)\lambda+(ad-bc)$. Um polinômio com raízes $\lambda_1,\lambda_2$ é $\lambda^2-(\lambda_1+\lambda_2)\lambda+\lambda_1\lambda_2$. Compare os coeficientes.

</details>

**4.** Um corpo que cai para longe do equilíbrio obedece a $\ddot\varphi=9\varphi$. Com o estado $\mathbf x=(\varphi,\dot\varphi)$, a matriz é $\begin{bmatrix}0&1\\9&0\end{bmatrix}$. Ache os autovalores. Existe alguma partida, fora do zero, em que ele **não** cai?

<details>
<summary>Resposta 4</summary>

$\lambda^2-9=0$, então $\lambda=3$ e $\lambda=-3$. Um positivo: instável.

A direção de $-3$ é $(1,-3)$: inclinado para um lado, voltando com a velocidade exata. Partindo em cima dela, ele sobe e para em pé. Na prática, qualquer errinho põe um pouco do modo de $+3$, que cresce e derruba. É por isso que o robô precisa de controle.

</details>

**5.** Na matriz do exercício 4, o controle soma um termo e ela vira $\begin{bmatrix}0&1\\9-k&-d\end{bmatrix}$. Que valores de $k$ e $d$ põem os dois autovalores em $-3$?

<details>
<summary>Resposta 5</summary>

O traço é $-d$ e precisa dar $-6$: $d=6$. O determinante é $k-9$ e precisa dar $9$: $k=18$. Você acabou de projetar um controlador escolhendo autovalores. A [Parte 5](/controle/) faz isso com robôs inteiros.

</details>

**Próximo:** [1.13 · Mínimos quadrados e SVD](/matematica/minimos-quadrados/)
