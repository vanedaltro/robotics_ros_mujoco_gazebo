---
title: "1.12 · Autovalores, SVD e mínimos quadrados"
description: "Você mediu a velocidade do robô com quatro tensões diferentes. Os pontos quase formam uma reta, mas nenhuma reta passa pelos quatro. Qual delas você escolhe?"
---

Você mediu a velocidade do robô com quatro tensões diferentes. Os pontos quase formam uma reta, mas nenhuma reta passa pelos quatro. Qual delas você escolhe?

E outra: um sensor quase não enxerga certa direção. Você inverte a matriz mesmo assim, ela responde sem reclamar, e o comando sai cem vezes maior do que deveria. Como desconfiar **antes** de mandar para o motor?

As duas perguntas têm a mesma raiz: descobrir as direções em que uma matriz é forte, as em que é fraca e as que ela ignora.

**Antes de começar:** sistemas lineares, determinante, posto e núcleo, de [Matrizes e sistemas lineares](/matematica/matrizes/), exponencial, de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/), e gradiente, de [Várias variáveis](/matematica/varias-variaveis/).

## Direções que a matriz não entorta

Em geral, multiplicar por uma matriz gira e estica o vetor. Para algumas direções especiais, ela só estica:

$$
A\mathbf v=\lambda\mathbf v,\qquad \mathbf v\ne0.
$$

$\mathbf v$ é um **autovetor** e o número $\lambda$ (lambda) é seu **autovalor**, o fator de esticamento. Pegue

$$
A=\begin{bmatrix}-1&2\\0&-3\end{bmatrix}.
$$

Passe tudo para um lado: $(A-\lambda I)\mathbf v=0$. Se essa matriz tivesse inversa, a única resposta seria $\mathbf v=0$. Então ela não pode ter, e o determinante precisa ser zero:

$$
(-1-\lambda)(-3-\lambda)-0=0\quad\Longrightarrow\quad\lambda=-1\ \text{ou}\ \lambda=-3.
$$

Para $\lambda=-1$, $(A+I)\mathbf v=0$ dá $2v_2=0$: $\mathbf v_1=(1,0)$. Para $\lambda=-3$, $2v_1+2v_2=0$: $\mathbf v_2=(1,-1)$. Confira a segunda: $A(1,-1)=(-3,\,3)=-3\,(1,-1)$.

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

O NumPy entrega os autovetores em **colunas**, com módulo 1. O sinal pode vir trocado em relação ao seu, e continua certo.

### Para que serve: cada direção no seu ritmo

Suponha que o estado de um sistema evolua com $\dot{\mathbf x}=A\mathbf x$. Se ele começa sobre um autovetor, a taxa é $\lambda\mathbf x$, e a gente já sabe o que isso dá: $\mathbf x(t)=e^{\lambda t}\mathbf x(0)$. Não sai da direção, só cresce ou encolhe. Cada par desses é um **modo**.

Para outra partida, decomponha nos autovetores e deixe cada parte seguir seu caminho. De $\mathbf x(0)=(0,1)=\mathbf v_1-\mathbf v_2$:

$$
\mathbf x(t)=e^{-t}\begin{bmatrix}1\\0\end{bmatrix}-e^{-3t}\begin{bmatrix}1\\-1\end{bmatrix}.
$$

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

`expm(A*t)` é a exponencial de matriz, $I+At+(At)^2/2+\cdots$. Não é `np.exp`, que só aplica a exponencial em cada elemento.

![Dois modos: o de autovalor −3 some depressa e o de −1 fica por último. O ponto branco é a soma.](/midia/a02.png)

[Animação aos 30 segundos](/midia/hd-01-matematica.mp4). Guarde a regra: autovalor negativo, o modo morre; positivo, cresce e derruba o robô. Se houver $n$ autovetores independentes, colocados nas colunas de $V$, a matriz se escreve $A=V\Lambda V^{-1}$, com os autovalores na diagonal de $\Lambda$. Isso é **diagonalizar**.

Nem sempre dá. Uma rotação de 90° entorta todo vetor real, e seus autovalores são números complexos, aqueles em que se aceita a raiz de um número negativo. Por enquanto, guarde só o recado que eles dão: o sistema oscila. A explicação está em [Laplace](/fisica/laplace/). É o caso típico de uma massa presa a uma mola, assunto de [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

![Massa, mola e amortecedor: os autovalores deste sistema dizem se ele oscila e quanto demora a parar. A numeração na imagem é de uma edição anterior.](/midia/b14.png)

### O caso bem-comportado: matrizes simétricas

Se $A=A^T$, os autovalores são reais e dá para escolher autovetores perpendiculares entre si. Hessianas, matrizes de massa e covariâncias são assim. Nesse caso $\mathbf x^TA\mathbf x$, com $\mathbf x\neq0$, é sempre positivo exatamente quando todos os autovalores são positivos, e a matriz se chama **definida positiva**. É o "fundo de tigela" em números.

Por exemplo, $M=\begin{bmatrix}2&1\\1&2\end{bmatrix}$ tem autovalores 3 e 1, nas direções $(1,1)$ e $(1,-1)$. Tigela, sem dúvida.

## SVD: o raio X de qualquer matriz

Autovalores exigem matriz quadrada. Um sensor com 6 leituras e 3 incógnitas não tem. A **decomposição em valores singulares** funciona sempre:

$$
A=U\Sigma V^T.
$$

Leia da direita para a esquerda: gire (ou espelhe), estique em cada eixo, gire de novo. Os fatores de esticamento $\sigma_1\ge\sigma_2\ge\cdots\ge0$ são os **valores singulares**. Passe um círculo de raio 1 pela matriz e sai uma elipse, cujos semieixos são eles.

![O círculo vira elipse. Nesta imagem os semieixos medem 1,6 e 0,55, os ganhos máximo e mínimo.](/midia/a03.png)

Em três dimensões, o círculo é uma esfera e a elipse é um elipsoide. Percorra as três etapas.

<cena-3d nome="esfera-vira-elipsoide"></cena-3d>

De onde sai? $A^TA$ é simétrica e nunca dá valor negativo, porque $\mathbf x^TA^TA\mathbf x=\lVert A\mathbf x\rVert^2$. Logo tem autovetores perpendiculares $\mathbf v_i$ e autovalores $\lambda_i\ge0$. Tome $\sigma_i=\sqrt{\lambda_i}$ e, quando não for zero, $\mathbf u_i=A\mathbf v_i/\sigma_i$. Os $\mathbf u_i$ também saem perpendiculares e unitários:

$$
\mathbf u_i^T\mathbf u_j=\frac{\mathbf v_i^TA^TA\mathbf v_j}{\sigma_i\sigma_j}=\frac{\lambda_j\,\mathbf v_i^T\mathbf v_j}{\sigma_i\sigma_j}.
$$

Essa é a explicação. Na hora de calcular, use `np.linalg.svd`, porque montar $A^TA$ perde precisão.

### A direção fraca que estraga tudo

Para inverter, cada $\sigma_i$ vira $1/\sigma_i$. Um $\sigma$ de 0,00001 multiplica por cem mil tudo o que houver naquela direção, inclusive o ruído. A razão $\sigma_1/\sigma_n$ é o **número de condição**: quanto maior, menos confiável a solução. O determinante não serve para isso. $0{,}001\,I$ em duas dimensões tem determinante de um milionésimo e condição 1, perfeita.

A saída é a **pseudoinversa** com corte: inverta só os valores singulares que valem a pena e zere os outros.

```python
import numpy as np

A = np.array([[1.0, 0.0], [0.0, 1e-5]])
b = np.array([1.0, 0.001])

print("valores singulares:", np.linalg.svd(A, compute_uv=False))
print("condição:", round(np.linalg.cond(A)))
print("sem corte:", np.linalg.solve(A, b))
print("com corte:", np.linalg.pinv(A, rcond=1e-3) @ b)
```

```text
valores singulares: [1.e+00 1.e-05]
condição: 100000
sem corte: [  1. 100.]
com corte: [1. 0.]
```

Se aquele 0,001 for ruído, a solução "exata" pediu 100 à toa. A cortada aceita um resíduo de 0,001 e pede zero. O limiar é uma decisão de engenharia, baseada nas unidades e na incerteza dos dados. Se o 0,001 for sinal de verdade, você acabou de jogá-lo fora.

**Mude e preveja.** Com `rcond=1e-6`, o que a última linha imprime?

## Mínimos quadrados: a melhor reta que não passa por ninguém

Quatro medições, inventadas para o exemplo: tensões de 2, 4, 6 e 8 V, velocidades de 0,31; 0,72; 1,09 e 1,52 m/s. O modelo é $v=aV+c$. São quatro equações para duas incógnitas:

$$
\begin{bmatrix}2&1\\4&1\\6&1\\8&1\end{bmatrix}\begin{bmatrix}a\\c\end{bmatrix}\approx\begin{bmatrix}0{,}31\\0{,}72\\1{,}09\\1{,}52\end{bmatrix},\qquad A\mathbf x\approx\mathbf b.
$$

Não há solução exata. Escolha a que deixa menor a soma dos quadrados dos **resíduos** $\mathbf r=\mathbf b-A\mathbf x$.

![Os traços verticais são os resíduos. A reta ajustada minimiza a soma dos quadrados deles.](/midia/mat-minimos.png)

O custo é $J(\mathbf x)=\lVert A\mathbf x-\mathbf b\rVert^2$. De onde vem o gradiente? Chame de $e_i$ a linha $i$ de $A\mathbf x-\mathbf b$. O custo é $\sum e_i^2$. Pela regra da cadeia, a derivada em $x_j$ é $\sum_i 2e_iA_{ij}$: a coluna $j$ de $A$ vezes a lista de erros. Fazer isso para todas as colunas é multiplicar por $A^T$, e dá $2A^T(A\mathbf x-\mathbf b)$. Iguale a zero:

$$
A^TA\,\mathbf x=A^T\mathbf b.
$$

São as **equações normais**. Há uma leitura geométrica bonita em $A^T\mathbf r=0$: o resíduo é perpendicular a todas as colunas de $A$. É a mesma sobra da projeção de um vetor sobre uma reta. $A\mathbf x$ é a sombra de $\mathbf b$ sobre o que o modelo consegue produzir.

À mão: $A^TA=\begin{bmatrix}120&20\\20&4\end{bmatrix}$ e $A^T\mathbf b=(22{,}2;\ 3{,}64)$. Multiplique a segunda equação por 5 e subtraia da primeira: $20a=4$, $a=0{,}2$. Depois $4c=3{,}64-4$, $c=-0{,}09$.

```python
import numpy as np

tensao = np.array([2.0, 4.0, 6.0, 8.0])
velocidade = np.array([0.31, 0.72, 1.09, 1.52])
A = np.column_stack([tensao, np.ones(4)])

normal = np.linalg.solve(A.T @ A, A.T @ velocidade)
pronto, *_ = np.linalg.lstsq(A, velocidade, rcond=None)
residuo = velocidade - A @ pronto

print("equações normais:", normal.round(4))
print("lstsq:           ", pronto.round(4))
print("resíduo:", residuo.round(3))
print("perpendicular às colunas:", (A.T @ residuo).round(10) + 0.0)
```

```text
equações normais: [ 0.2  -0.09]
lstsq:            [ 0.2  -0.09]
resíduo: [ 0.    0.01 -0.02  0.01]
perpendicular às colunas: [0. 0.]
```

O intercepto negativo sugere uma zona morta: a reta só cruza zero em 0,45 V. O ajuste não prova isso, mas indica o que medir em seguida. A continuação está em [Identificação de parâmetros](/estimacao/identificacao/).

### QR, o jeito mais cuidadoso

As equações normais elevam o número de condição ao quadrado. Para evitar isso, troque as colunas de $A$ por outras perpendiculares e unitárias. Normalize a primeira. Da segunda, retire a projeção na primeira e normalize o que sobrou. O resultado é $A=QR$, com $Q^TQ=I$ e $R$ triangular, isto é, só com zeros abaixo da diagonal. Resolva $R\mathbf x=Q^T\mathbf b$ de baixo para cima: a última linha tem uma incógnita só; ache-a e vá subindo.

```python
import numpy as np

A = np.array([[1.0, 1.0], [0.0, 2.0], [1.0, 0.0]])
b = np.array([2.0, 3.0, 1.0])
Q, R = np.linalg.qr(A)
x = np.linalg.solve(R, Q.T @ b)
U, s, Vt = np.linalg.svd(A, full_matrices=False)
print("x:", x.round(4))
print("sigmas:", s.round(4))
print("SVD remonta A?", np.allclose(U @ np.diag(s) @ Vt, A))
```

```text
x: [0.7778 1.4444]
sigmas: [2.3028 1.3028]
SVD remonta A? True
```

`np.linalg.lstsq` já usa um método estável. Na dúvida, chame-o. O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) desenvolve essas decomposições em SymPy.

## Soluções de sobra

Agora o contrário: três motores para duas tarefas. Há infinitas soluções, e a pseudoinversa escolhe a de **menor norma**, o menor esforço. As outras se obtêm somando algo do núcleo, que não altera a tarefa. A matriz $N=I-A^+A$, em que $A^+$ é a pseudoinversa, projeta qualquer desejo nesse espaço livre:

```python
import numpy as np

A = np.array([[1.0, 0.0, 1.0], [0.0, 1.0, 1.0]])
b = np.array([2.0, 1.0])

minima = np.linalg.pinv(A) @ b
N = np.eye(3) - np.linalg.pinv(A) @ A
extra = N @ np.array([0.0, 0.0, 3.0])

print("mínima:", minima.round(6) + 0.0, "norma²:", round(minima @ minima, 6))
outra = minima + extra
print("outra: ", outra.round(6) + 0.0, "norma²:", round(outra @ outra, 6))
print("mesma tarefa?", np.allclose(A @ outra, b))
```

```text
mínima: [1. 0. 1.] norma²: 2.0
outra:  [ 0. -1.  2.] norma²: 5.0
mesma tarefa? True
```

A solução mínima é perpendicular ao núcleo, então, por Pitágoras, qualquer acréscimo aumenta a norma. Um braço com juntas de sobra usa essa liberdade para desviar o cotovelo sem mexer a mão.

## Onde isso falha

Elevar ao quadrado dá poder demais a quem erra muito. Uma única leitura absurda, daquelas em que o sensor enxergou o seu pé, puxa a reta inteira. Olhe os resíduos antes de acreditar nos parâmetros. E, se a condição depende de misturar metros com radianos, mude as unidades: o alarme pode ser só de escala.

## Treino rápido

1. Autovalores de $\operatorname{diag}(4,-2)$
2. Autovalores de $\begin{bmatrix}1&2\\2&1\end{bmatrix}$
3. O sistema $\dot{\mathbf x}=A\mathbf x$ com a matriz do item 2 é estável?
4. Valores singulares de $\operatorname{diag}(3,-2)$
5. Condição de $\operatorname{diag}(1;\ 0{,}001)$
6. Que constante melhor representa as leituras 2, 3 e 7, em mínimos quadrados?
7. $\begin{bmatrix}1&2\\2&5\end{bmatrix}$ é definida positiva?
8. O núcleo de $\begin{bmatrix}1&1\end{bmatrix}$
9. A solução de menor norma de $x+y=4$
10. Valores singulares de uma rotação

<details>
<summary>Respostas do treino</summary>

1. 4 e −2
2. $(1-\lambda)^2=4$, logo 3 e −1
3. Não: o modo de autovalor 3 cresce
4. 3 e 2, sempre sem sinal
5. 1000
6. A média, 4
7. Sim: determinante 1 e traço (soma da diagonal) 6, os dois autovalores são positivos
8. Múltiplos de $(1,-1)$
9. $(2,2)$
10. Todos iguais a 1: rotação não estica nada

</details>

## Exercícios

**1.** Um sistema tem autovalores −0,5 e −20 por segundo. Quanto tempo leva para praticamente parar? Qual dos dois decide?

<details>
<summary>Resposta 1</summary>

O mais lento decide. A constante de tempo é $1/0{,}5=2$ s, e cinco delas dão 10 s. O outro modo some em 0,25 s e ninguém percebe.

</details>

**2.** Mostre que, numa matriz $2\times2$, a soma dos autovalores é o traço e o produto é o determinante.

<details>
<summary>Resposta 2</summary>

$(a-\lambda)(d-\lambda)-bc=\lambda^2-(a+d)\lambda+(ad-bc)$. Um polinômio com raízes $\lambda_1,\lambda_2$ é $\lambda^2-(\lambda_1+\lambda_2)\lambda+\lambda_1\lambda_2$. Compare os coeficientes. Serve para checar contas de cabeça.

</details>

**3.** Acrescente às quatro medições uma leitura maluca: 10 V e 0 m/s. O que acontece com a reta? Como detectar?

<details>
<summary>Resposta 3</summary>

As equações normais ficam $220a+30c=22{,}2$ e $30a+5c=3{,}64$. Resolvendo, $a=0{,}009$ e $c=0{,}674$: a reta quase deita. Os resíduos deixam de ser centímetros por segundo e vão a quase 0,8 m/s. Investigue o ponto antes de descartá-lo, porque zero a 10 V pode ser um fio solto.

</details>

**4.** Ajuste $x(t)=x_0+v_0t+\tfrac12at^2$ a leituras de posição. Isso ainda é mínimos quadrados **lineares**? Monte uma linha da matriz.

<details>
<summary>Resposta 4</summary>

É. Linear se refere às incógnitas $x_0,v_0,a$, e não a $t$. Cada linha é $(1,\ t_i,\ t_i^2/2)$. Já $v_0e^{-t/\tau}$ não é linear em $\tau$: ou você tira o logaritmo, ou usa um método iterativo.

</details>

**5.** Com $A=\operatorname{diag}(1;\ 0{,}01)$ e $\mathbf b=(1;\ 0{,}05)$, em que a incerteza de cada leitura é 0,001, você cortaria o segundo valor singular?

<details>
<summary>Resposta 5</summary>

Não. A solução é $(1,\,5)$ e a incerteza da segunda componente é $0{,}001/0{,}01=0{,}1$, bem menor que 5. A direção é fraca, mas o sinal ainda aparece. Se a incerteza fosse 0,05, a componente seria $5\pm5$, e o corte faria sentido.

</details>

**Próximo:** [1.13 · Probabilidade e estatística para robôs](/matematica/probabilidade/)
