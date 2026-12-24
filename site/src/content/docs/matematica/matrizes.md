---
title: "1.5 · Matrizes e sistemas lineares"
description: "Você quer que o robô faça 3 N para a frente e 4 N para o lado. Só que ele não tem um botão \"3 N para a frente\". Tem dois atuadores tortos, e cada um mexe em mais de…"
---

Você quer que o robô faça 3 N para a frente e 4 N para o lado. Só que ele não tem um botão "3 N para a frente". Tem dois atuadores tortos, e cada um mexe em mais de uma direção. Que comando mandar para cada um?

Essa pergunta aparece em roda, braço, drone e perna. A ferramenta que responde é a matriz, que no fundo é uma tabela dizendo quanto cada comando contribui para cada resultado.

**Antes de começar:** soma de vetores e produto escalar, de [Vetores](/matematica/vetores/), e isolar incógnitas, de [Números, unidades e álgebra](/matematica/numeros-e-algebra/).

## Uma tabela que faz conta

O primeiro atuador, com comando 1, produz a força $(1,0)$. O segundo, com comando 1, produz $(1,2)$: empurra para a frente e para o lado ao mesmo tempo. Com comandos $u_1$ e $u_2$, some as contribuições:

$$
u_1\begin{bmatrix}1\\0\end{bmatrix}+u_2\begin{bmatrix}1\\2\end{bmatrix}=\begin{bmatrix}u_1+u_2\\2u_2\end{bmatrix}.
$$

Coloque as duas setas lado a lado e você tem uma **matriz**:

$$
B=\begin{bmatrix}1&1\\0&2\end{bmatrix},\qquad \mathbf F=B\mathbf u.
$$

Dá para ler $B\mathbf u$ de dois jeitos, e os dois valem ouro.

- **Por colunas:** o resultado é uma mistura das colunas. A coluna 1 é "o que acontece se só o atuador 1 ligar".
- **Por linhas:** cada componente do resultado é o produto escalar de uma linha com $\mathbf u$. A linha 1 é a receita da força para a frente.

Teste os dois com $\mathbf u=(2,\,1)$. Por colunas: $2\,(1,0)+1\,(1,2)=(3,\,2)$. Por linhas: a primeira dá $1\times2+1\times1=3$ e a segunda, $0\times2+2\times1=2$. Mesma força, $(3,2)$ N.

Uma matriz $m\times n$ tem $m$ linhas e $n$ colunas: recebe $n$ números e devolve $m$. No NumPy, `shape` diz isso, e metade dos erros de matriz se resolve imprimindo o `shape`.

## Descobrir o comando

Queremos $\mathbf F=(3,4)$ N:

$$
\begin{cases}u_1+u_2=3\\2u_2=4\end{cases}
$$

A segunda linha tem uma incógnita só: $u_2=2$. Volte para a primeira: $u_1=3-2=1$. Comando $(1,2)$, pronto.

Agora tente achar o comando na mão. Comece por $u_2$: só ele mexe para o lado.

<cena-3d nome="mistura-das-setas"></cena-3d>

Essa facilidade tem motivo: há um zero no canto de baixo. O **método de Gauss** consiste em fabricar esse zero. Veja num sistema sem ele:

$$
\begin{cases}2x+y=3\\x+2y=0\end{cases}
$$

Subtraia da segunda linha metade da primeira. O $x$ some: $(2-\tfrac12)y=0-\tfrac32$, isto é, $1{,}5y=-1{,}5$ e $y=-1$. Substitua: $2x-1=3$, $x=2$. Confira na segunda linha original: $2+2(-1)=0$. Fechou.

Pode somar a uma linha um múltiplo de outra, trocar linhas de lugar e multiplicar uma linha por um número diferente de zero. Nada disso muda a solução. É assim, com alguns cuidados numéricos, que o computador resolve.

```python
import numpy as np

B = np.array([[1.0, 1.0], [0.0, 2.0]])
alvo = np.array([3.0, 4.0])

comando = np.linalg.solve(B, alvo)
print("comando:", comando)
print("conferindo:", B @ comando)
print("determinante:", np.linalg.det(B), "posto:", np.linalg.matrix_rank(B))
```

```text
comando: [1. 2.]
conferindo: [3. 4.]
determinante: 2.0 posto: 2
```

Sempre faça a linha "conferindo". Resolver é difícil, verificar é uma multiplicação.

**Mude e preveja.** Peça $(-1,\,4)$ N. Um dos comandos vai sair negativo. Qual? A conta dá $(-3,\,2)$. Se os atuadores forem propulsores que só empurram, essa força é impossível, por mais que a matriz responda feliz.

## Uma matriz depois da outra

Primeiro gire, depois estique. São duas funções compostas, e o produto de matrizes é uma única matriz que faz as duas. Em $AB$, a da direita age primeiro, como em `a(b(x))`.

A receita segue daí: a coluna $j$ de $AB$ é $A$ aplicada à coluna $j$ de $B$. Ou, posição por posição, linha de $A$ com coluna de $B$:

$$
\begin{bmatrix}1&2\\3&4\end{bmatrix}\begin{bmatrix}0&1\\1&0\end{bmatrix}
=\begin{bmatrix}1\cdot0+2\cdot1&1\cdot1+2\cdot0\\3\cdot0+4\cdot1&3\cdot1+4\cdot0\end{bmatrix}
=\begin{bmatrix}2&1\\4&3\end{bmatrix}.
$$

Os tamanhos precisam encaixar: $(m\times n)(n\times p)$ dá $m\times p$. E a ordem importa. Troque as duas de lugar e o produto é $\begin{bmatrix}3&4\\1&2\end{bmatrix}$: em vez de trocar colunas, trocou linhas.

### A matriz que gira

Gire o plano de $\theta$ no sentido anti-horário. O vetor $(1,0)$ vai para $(\cos\theta,\operatorname{sen}\theta)$. O vetor $(0,1)$ vai para $(-\operatorname{sen}\theta,\cos\theta)$. Por quê? Girar um ponto $(x,y)$ de 90° o leva a $(-y,x)$: teste com $(1,0)$, que vai para $(0,1)$. O segundo vetor está sempre 90° adiante do primeiro, então basta fazer isso com $(\cos\theta,\operatorname{sen}\theta)$. Lendo por colunas, a matriz já está pronta:

$$
R(\theta)=\begin{bmatrix}\cos\theta&-\operatorname{sen}\theta\\\operatorname{sen}\theta&\cos\theta\end{bmatrix}.
$$

Com 30° e o ponto $(2,0)$, sai $(2\times0{,}866,\ 2\times0{,}5)=(1{,}73,\ 1)$. É o robô torto do capítulo 1.3.

Girar $\beta$ e depois $\alpha$ é girar $\alpha+\beta$. Multiplique $R(\alpha)R(\beta)$ e olhe a primeira coluna: $\cos\alpha\cos\beta-\operatorname{sen}\alpha\operatorname{sen}\beta$ e $\operatorname{sen}\alpha\cos\beta+\cos\alpha\operatorname{sen}\beta$. São as fórmulas de soma de ângulos, de graça.

```python
import numpy as np

def rotacao(graus):
    a = np.radians(graus)
    return np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])

ponto = np.array([2.0, 0.0])
estica = np.array([[1.0, 0.0], [0.0, 3.0]])

print("gira e estica:", (estica @ rotacao(90) @ ponto).round(3))
print("estica e gira:", (rotacao(90) @ estica @ ponto).round(3))
print("30 + 60 = 90?", np.allclose(rotacao(30) @ rotacao(60), rotacao(90)))
print("transposta desfaz?", np.allclose(rotacao(30).T @ rotacao(30), np.eye(2)))
```

```text
gira e estica: [0. 6.]
estica e gira: [0. 2.]
30 + 60 = 90? True
transposta desfaz? True
```

Mesmas duas operações, resultados diferentes. A ordem não é detalhe.

<cena-3d nome="gira-ou-estica-primeiro"></cena-3d>

## Desfazer: identidade, transposta e inversa

A **identidade** $I$ tem 1 na diagonal e 0 no resto. Ela não muda nada: $I\mathbf x=\mathbf x$.

A **transposta** $A^T$ troca linhas por colunas. A regra para o produto inverte a ordem: $(AB)^T=B^TA^T$. Com ela, o produto escalar vira $\mathbf a^T\mathbf b$.

A **inversa** $A^{-1}$ desfaz: $A^{-1}A=I$. Para uma $2\times2$,

$$
\begin{bmatrix}a&b\\c&d\end{bmatrix}^{-1}=\frac1{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}.
$$

Nos nossos atuadores, $a=1$, $b=1$, $c=0$ e $d=2$. Então $ad-bc=2$ e

$$
B^{-1}\begin{bmatrix}3\\4\end{bmatrix}=\frac12\begin{bmatrix}2&-1\\0&1\end{bmatrix}\begin{bmatrix}3\\4\end{bmatrix}=\frac12\begin{bmatrix}2\\4\end{bmatrix}=\begin{bmatrix}1\\2\end{bmatrix}.
$$

É o mesmo comando que Gauss achou.

Multiplique as duas e veja a identidade aparecer. No caso da rotação, desfazer é girar $-\theta$, e isso coincide com a transposta: $R^{-1}=R^T$. Vale sempre que as colunas são unitárias e perpendiculares entre si.

No código, prefira `solve(A, b)` a `inv(A) @ b`. É mais rápido e perde menos precisão.

## O número que avisa do desastre

O valor $ad-bc$ se chama **determinante**. Ele é a área do paralelogramo formado pelas colunas, com sinal. Nos atuadores, as setas $(1,0)$ e $(1,2)$ formam um paralelogramo de base 1 e altura 2: área 2, e $ad-bc=1\times2-1\times0=2$. Uma matriz de determinante 2 dobra todas as áreas. Se for negativo, ela também espelha o plano.

E se for zero? As colunas estão na mesma linha, e o plano inteiro foi esmagado nela. Não dá para desfazer, porque pontos diferentes caíram no mesmo lugar.

![Com k chegando a zero, a segunda coluna some e a grade perde uma dimensão. Aqui o determinante é o próprio k.](/midia/a01.png)

[O filme mostra essa compressão aos 15 segundos](/midia/hd-01-matematica.mp4). A mesma ideia num quadrado:

![Ao levar k de 1 a 0, o quadrado vira um segmento. A numeração na imagem é de uma edição anterior.](/midia/b13.png)

[Trecho aos 04:48](/midia/robotica-manim.mp4).

Agora com altura, para o determinante virar volume. A matriz começa igual à dos atuadores, com colunas $(1,0)$ e $(1,2)$.

<cena-3d nome="matriz-no-cubo"></cena-3d>

O **posto** conta quantas direções independentes a matriz alcança. Se dois propulsores apontam para o mesmo lado, $B=\begin{bmatrix}1&1\\0&0\end{bmatrix}$ tem duas colunas e posto 1: nunca haverá força lateral. Em compensação, o comando $(-1,1)$ não produz nada, porque um cancela o outro. Os comandos que somem assim formam o **núcleo** da matriz. Num robô com atuadores de sobra, o núcleo é a folga que se usa para poupar motor ou desviar de obstáculo.

Posto cheio não é o fim da história. Com determinante 0,001 a matriz é invertível no papel, mas pode pedir comandos gigantes. A medida certa desse perigo está em [Mínimos quadrados e SVD](/matematica/minimos-quadrados/).

## O mesmo vetor, outras coordenadas

Uma **base** é um conjunto de setas que serve de régua: todo vetor do plano se escreve de um único jeito como mistura delas. O vetor não muda quando você troca de régua, só os números mudam.

![O vetor branco fica parado enquanto a base gira. As duas projeções mudam e o comprimento, não.](/midia/a00.png)

[A animação está no começo do filme](/midia/hd-01-matematica.mp4).

Com base de setas unitárias e perpendiculares (**ortonormal**), cada coordenada é um produto escalar.

O resto desta seção é um extra. Na primeira leitura, pode pular: nada adiante depende dele.

Com base torta, isso falha. Nossos atuadores são exatamente uma base torta: colunas $(1,0)$ e $(1,2)$. Para $\mathbf p=(3,4)$, os produtos escalares com elas são 3 e 11, mas os coeficientes certos são 1 e 2.

O conserto sai em uma linha. De $\mathbf p=B\mathbf c$, multiplique por $B^T$: $B^T\mathbf p=(B^TB)\mathbf c$. Logo

$$
\mathbf c=(B^TB)^{-1}B^T\mathbf p.
$$

$B^TB$ guarda os produtos escalares das colunas entre si e se chama matriz de Gram. Se a base é ortonormal, ela é a identidade e volta a regra simples. As linhas de $(B^TB)^{-1}B^T$ formam a **base dual**, a régua que lê os coeficientes corretos.

```python
import sympy as sp

B = sp.Matrix([[1, 1], [0, 2]])
p = sp.Matrix([3, 4])

coeficientes = B.LUsolve(p)
projecoes = B.T * p
base_dual = (B.T * B).inv() * B.T

print("coeficientes:", list(coeficientes))
print("projeções:", list(projecoes))
print("base dual:", base_dual.tolist())
print("confere?", base_dual * p == coeficientes)

degenerada = sp.Matrix([[1, 1], [0, 0]])
print("posto:", degenerada.rank(), "núcleo:", list(degenerada.nullspace()[0]))
```

```text
coeficientes: [1, 2]
projeções: [3, 11]
base dual: [[1, -1/2], [0, 1/2]]
confere? True
posto: 1 núcleo: [-1, 1]
```

O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) traz mais contas de matrizes em SymPy.

## Quatro rotores, uma matriz

Um drone de 1,2 kg tem quatro rotores em cruz, a 0,2 m do centro. O controlador decide o empuxo total e três torques. Quem traduz para força em cada rotor? Você já sabe: monte a tabela "o que cada rotor faz" e resolva.

No código, as colunas são os rotores, nesta ordem: 1 dianteiro, 2 esquerdo, 3 traseiro, 4 direito. As linhas são o que se quer: empuxo, rolagem (tombar de lado), arfagem (baixar ou levantar o nariz) e guinada (girar sobre si).

Todos somam no empuxo. Os rotores esquerdo e direito giram o drone para os lados, com braço de 0,2 m. O dianteiro e o traseiro o inclinam para a frente e para trás. E o arrasto das hélices gira o corpo, com sinais alternados, 0,015 N·m por newton de empuxo.

```python
import numpy as np

massa, g = 1.2, 9.81
braco, c = 0.2, 0.015
mistura = np.array([
    [1, 1, 1, 1],
    [0, braco, 0, -braco],
    [-braco, 0, braco, 0],
    [c, -c, c, -c],
])
pairar = np.array([massa * g, 0, 0, 0])
rolar = np.array([massa * g, 0.1, 0, 0])

print("pairar:", np.linalg.solve(mistura, pairar).round(3))
print("rolar:", np.linalg.solve(mistura, rolar).round(3))
```

```text
pairar: [2.943 2.943 2.943 2.943]
rolar: [2.943 3.193 2.943 2.693]
```

Para pairar, um quarto do peso em cada rotor. Para rolar com 0,1 N·m, um lado ganha 0,25 N e o outro perde o mesmo tanto, sem alterar o total. Se o empuxo de um rotor segue $k\omega^2$ com $k=10^{-5}$ N·s², pairar pede $\omega=\sqrt{2{,}943/10^{-5}}\approx542{,}5$ rad/s. O assunto continua em [Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/).

## Onde isso falha

Matriz só descreve efeitos que se somam e que dobram quando o comando dobra. Peça 40 V a um motor de 12 V e a tabela promete o que o hardware não cumpre. Ela também não sabe que rotor não puxa para baixo. Depois de resolver, compare cada comando com seu limite. Cortar o excesso no fim muda a direção do resultado, e às vezes é melhor pedir uma força menor na direção certa.

## Treino rápido

Use $A=\begin{bmatrix}2&1\\1&3\end{bmatrix}$, $C=\begin{bmatrix}0&-1\\1&0\end{bmatrix}$ e $\mathbf x=(1,\,2)$.

1. $A\mathbf x$
2. $C\mathbf x$, e o que $C$ faz com o plano?
3. $AC$
4. $CA$
5. $\det A$
6. $A^{-1}$
7. Resolva $A\mathbf y=(3,\,4)$
8. Que tamanho tem o produto de uma $3\times2$ por uma $2\times5$?
9. Para que $k$ a matriz $\begin{bmatrix}2&4\\1&k\end{bmatrix}$ perde posto?
10. $C^4$, sem multiplicar

<details>
<summary>Respostas do treino</summary>

1. $(4,\,7)$
2. $(-2,\,1)$; gira 90° no sentido anti-horário
3. $\begin{bmatrix}1&-2\\3&-1\end{bmatrix}$
4. $\begin{bmatrix}-1&-3\\2&1\end{bmatrix}$
5. 5
6. $\tfrac15\begin{bmatrix}3&-1\\-1&2\end{bmatrix}$
7. $(1,\,1)$
8. $3\times5$
9. $2k-4=0$, logo $k=2$
10. A identidade: quatro giros de 90° dão uma volta

</details>

## Exercícios

**1.** Num sistema acoplado, $M=\begin{bmatrix}2&1\\1&2\end{bmatrix}$ kg e $\mathbf F=(3,0)$ N. Resolva $M\mathbf a=\mathbf F$. Por que a segunda aceleração não é zero, se a segunda força é?

<details>
<summary>Resposta 1</summary>

É o sistema resolvido no texto: $\mathbf a=(2,-1)$ m/s². Os termos fora da diagonal acoplam os dois movimentos. Acelerar o primeiro arrasta o segundo, e sem força para segurá-lo ele reage no sentido contrário.

</details>

**2.** Um robô de duas rodas tem $v=\tfrac r2(\omega_D+\omega_E)$ e $\omega=\tfrac rd(\omega_D-\omega_E)$, com raio $r=0{,}1$ m e distância entre rodas $d=0{,}4$ m. Escreva a matriz e encontre as velocidades das rodas para $v=0{,}5$ m/s e $\omega=1$ rad/s.

<details>
<summary>Resposta 2</summary>

$\begin{bmatrix}0{,}05&0{,}05\\0{,}25&-0{,}25\end{bmatrix}$. As equações viram $\omega_D+\omega_E=10$ e $\omega_D-\omega_E=4$. Somando: $\omega_D=7$ e $\omega_E=3$ rad/s. A roda direita gira mais e o robô vira para a esquerda. De onde vêm as duas fórmulas está em [Base diferencial: duas rodas, uma curva](/robos-moveis/base-diferencial/).

</details>

**3.** Escreva um exemplo de $A\ne0$ e $B\ne0$ com $AB=0$. O que isso diz sobre "cortar $A$ dos dois lados"?

<details>
<summary>Resposta 3</summary>

$A=\begin{bmatrix}1&0\\0&0\end{bmatrix}$ e $B=\begin{bmatrix}0&0\\0&1\end{bmatrix}$. Uma apaga o que a outra deixa passar. Por isso, com matrizes quadradas, $AB=AC$ só permite concluir $B=C$ quando $A$ tem inversa.

</details>

**4.** No drone, o rotor 2 quebra. Remova a segunda coluna de `mistura`. Ainda dá para escolher as quatro grandezas livremente?

<details>
<summary>Resposta 4</summary>

Não. Três colunas têm posto no máximo 3, para quatro exigências. É preciso abrir mão de uma, e a guinada, o giro em torno do eixo vertical, costuma ser a sacrificada: o drone desce girando. As três equações que restam ainda precisam de uma solução sem empuxo negativo.

</details>

**5.** Programe `gauss_2x2(A, b)` com eliminação e compare com `np.linalg.solve`. O que fazer quando o elemento $a_{11}$ é zero?

<details>
<summary>Resposta 5</summary>

Calcule `f = A[1,0] / A[0,0]`, subtraia da segunda linha `f` vezes a primeira, ache a segunda incógnita e volte. Com $a_{11}=0$, troque as linhas de lugar antes. Se os dois elementos da coluna forem zero, a matriz não tem inversa.

</details>

**Próximo:** [1.6 · Limites: chegar perto sem encostar](/matematica/limites/)
