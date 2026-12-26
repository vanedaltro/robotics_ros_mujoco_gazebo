---
title: "1.13 · Mínimos quadrados e SVD"
description: "Você mediu a velocidade do robô com quatro tensões diferentes. Os pontos quase formam uma reta, mas nenhuma reta passa pelos quatro. Qual delas você escolhe, e quando dá para confiar?"
---

Você mediu a velocidade do robô com quatro tensões diferentes. Os pontos quase formam uma reta, mas nenhuma reta passa pelos quatro. Qual delas você escolhe?

E depois vem a pergunta que quase ninguém faz: dá para **confiar** nela? O computador sempre devolve uma resposta, inclusive quando os dados não dizem nada. Aqui você aprende a achar a melhor reta e a desconfiar dela na hora certa.

**Antes de começar:** [Matrizes e sistemas lineares](/matematica/matrizes/), gradiente, de [Várias variáveis](/matematica/varias-variaveis/), e, na segunda metade, [Autovalores](/matematica/autovalores-e-svd/).

## Quatro medidas, uma reta

As medidas, inventadas para o exemplo:

| Tensão (V) | 2 | 4 | 6 | 8 |
| --- | --- | --- | --- | --- |
| Velocidade (m/s) | 0,31 | 0,72 | 1,09 | 1,52 |

O modelo é $v=aV+c$, com duas incógnitas: a inclinação $a$ e o ponto de partida $c$.

Para cada ponto, a reta erra um pouco. Essa diferença, medido menos previsto, é o **resíduo**. Queremos os quatro pequenos. Somar direto não serve, porque um erro de $+1$ e outro de $-1$ dariam zero, como se a reta fosse perfeita. Então elevamos ao quadrado antes de somar:

$$
J=r_1^2+r_2^2+r_3^2+r_4^2.
$$

A melhor reta é a de menor $J$. Daí o nome, **mínimos quadrados**.

Na cena, cada quadrado é um quadrado de verdade, desenhado em cima do erro. Mexa na reta e tente deixar a área total a menor possível. Depois ligue a leitura maluca:

<cena-3d nome="quadrados-dos-erros"></cena-3d>

### Comece com uma incógnita só

Antes da reta, um caso menor. Você leu 2, 3 e 7 do mesmo sensor. Que número único $c$ representa melhor as três?

$$
J=(2-c)^2+(3-c)^2+(7-c)^2
$$

É uma parábola em $c$. No fundo dela a derivada é zero:

$$
-2(2-c)-2(3-c)-2(7-c)=0\quad\Longrightarrow\quad 3c=12\quad\Longrightarrow\quad c=4.
$$

Deu a **média**. Você faz mínimos quadrados desde a escola e ninguém tinha avisado.

## Agora a reta

Escreva as quatro equações que gostaríamos de ver valendo:

$$
\begin{bmatrix}2&1\\4&1\\6&1\\8&1\end{bmatrix}\begin{bmatrix}a\\c\end{bmatrix}\approx\begin{bmatrix}0{,}31\\0{,}72\\1{,}09\\1{,}52\end{bmatrix},\qquad A\mathbf x\approx\mathbf b.
$$

Cada linha de $A$ é uma medida, e cada coluna é uma incógnita. O $\approx$ está ali de propósito: são quatro equações para duas incógnitas, e não há solução exata.

O custo é $J=\lVert A\mathbf x-\mathbf b\rVert^2$, a soma dos quadrados das linhas. Agora faça como na média: derive e iguale a zero. Chame de $e_i$ a linha $i$ de $A\mathbf x-\mathbf b$. Ela contém $A_{i1}a+A_{i2}c$, então:

- a derivada de $\sum e_i^2$ em relação a $a$ é $2\sum e_iA_{i1}$: a **primeira coluna** vezes a lista de erros;
- em relação a $c$ é $2\sum e_iA_{i2}$: a **segunda coluna** vezes a mesma lista.

"Cada coluna vezes a lista" é exatamente o que faz a transposta $A^T$. As duas derivadas juntas são $2A^T(A\mathbf x-\mathbf b)$. Iguale a zero:

$$
A^TA\,\mathbf x=A^T\mathbf b.
$$

São as **equações normais**. O que era um sistema 4 × 2 sem solução virou um 2 × 2 com solução.

**Na mão.** Some os produtos das colunas:

$$
A^TA=\begin{bmatrix}120&20\\20&4\end{bmatrix},\qquad A^T\mathbf b=\begin{bmatrix}22{,}2\\3{,}64\end{bmatrix}.
$$

Multiplique a segunda equação por 5 e subtraia da primeira: $20a=4$, então $a=0{,}2$. Depois $4c=3{,}64-4$, então $c=-0{,}09$. Cada volt a mais rende 0,2 m/s.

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

O $c$ negativo sugere uma **zona morta**: pela reta, o robô só começa a andar com 0,45 V. O ajuste não prova isso, mas diz o que medir em seguida. A continuação está em [Identificação de parâmetros](/estimacao/identificacao/).

### A última linha: uma sombra

O programa mostrou que o resíduo é perpendicular às colunas de $A$. É o que $A^T\mathbf r=0$ diz, e tem um desenho por trás.

Junte tudo o que o modelo consegue produzir, com todos os $a$ e $c$ possíveis. É um plano, mas não no gráfico de velocidade por tensão: ele mora num espaço com um eixo por medida, quatro aqui. Não tente enxergar os quatro. Imagine três e a ideia é a mesma. As medidas $\mathbf b$ ficam fora dele. O ponto do plano mais perto de $\mathbf b$ é o pé da perpendicular, a sombra ao meio-dia. $A\mathbf x$ é essa sombra, e o resíduo é a altura que sobra.

![Os traços verticais são os resíduos. A reta ajustada minimiza a soma dos quadrados deles.](/midia/mat-minimos.png)

## A mesma conta, uma resposta em que não dá para confiar

Agora outra bancada. Mesmo robô, mas você mediu só entre 5,9 e 6,2 V. O sensor é o mesmo e erra 1 centímetro por segundo em duas leituras. Compare:

```python
import numpy as np

erro = np.array([-0.01, 0.0, 0.0, 0.01])                    # o mesmo errinho nos dois casos, em m/s
for tensao in (np.array([2.0, 4.0, 6.0, 8.0]), np.array([5.9, 6.0, 6.1, 6.2])):
    A = np.column_stack([tensao, np.ones(4)])
    velocidade = 0.2 * tensao - 0.09 + erro                 # a reta certa é a = 0,2 e c = -0,09
    a, c = np.linalg.lstsq(A, velocidade, rcond=None)[0]
    print(f"de {tensao[0]} a {tensao[-1]} V:  a = {a:.3f}   c = {c:.3f}")
```

```text
de 2.0 a 8.0 V:  a = 0.203   c = -0.105
de 5.9 a 6.2 V:  a = 0.260   c = -0.453
```

Com as tensões espalhadas, o errinho quase não fez diferença. Com as tensões amontoadas, a inclinação errou 30% e o $c$ ficou cinco vezes maior. E o programa não reclamou.

O motivo dá para ver sem conta: com pontos quase no mesmo lugar, a reta pode **balançar** em volta deles sem mudar quase nada nos resíduos. Existe uma combinação de $a$ e $c$ que os dados mal enxergam.

Quem acha essas direções fracas, em qualquer matriz, é a SVD.

## SVD: o raio X de qualquer matriz

No capítulo anterior procuramos direções que a matriz não entorta. Isso só existe em matriz quadrada, e a nossa $A$ tem 4 linhas e 2 colunas. A pergunta muda: em que direção ela estica **mais**, e em que direção estica **menos**?

Passe todos os vetores de tamanho 1 pela matriz. Em duas dimensões eles formam um círculo, e o que sai é uma elipse:

![O círculo vira elipse. Nesta imagem os semieixos medem 1,6 e 0,55, os ganhos máximo e mínimo.](/midia/a03.png)

Os semieixos da elipse são os **valores singulares**, escritos $\sigma_1\ge\sigma_2\ge\cdots\ge0$ (sigma). O maior diz o quanto a matriz amplifica na direção forte. O menor, na direção fraca.

Comece por uma fácil. $\operatorname{diag}(3,\,0{,}5)$ estica o eixo x por 3 e encolhe o y pela metade. Valores singulares: 3 e 0,5. Numa matriz qualquer acontece o mesmo, só que em eixos girados. Essa é a **decomposição em valores singulares**:

$$
A=U\Sigma V^T
$$

Leia da direita para a esquerda, que é a ordem em que age:

1. $V^T$ **gira** (ou espelha), pondo as direções especiais em cima dos eixos;
2. $\Sigma$ **estica** cada eixo pelo seu $\sigma$;
3. $U$ **gira** de novo, para a posição final.

Toda matriz faz só isso: gira, estica, gira. Em três dimensões, o círculo é uma esfera e a elipse é um elipsoide. Percorra as etapas:

<cena-3d nome="esfera-vira-elipsoide"></cena-3d>

<details>
<summary>De onde saem U, Σ e V?</summary>

Dos autovalores de $A^TA$. Ela é simétrica e nunca dá valor negativo, porque $\mathbf x^TA^TA\mathbf x=\lVert A\mathbf x\rVert^2$. Logo tem autovetores perpendiculares $\mathbf v_i$, com autovalores $\lambda_i\ge0$.

Tome $\sigma_i=\sqrt{\lambda_i}$ e, quando não for zero, $\mathbf u_i=A\mathbf v_i/\sigma_i$. Os $\mathbf u_i$ também saem perpendiculares e com tamanho 1:

$$
\mathbf u_i^T\mathbf u_j=\frac{\mathbf v_i^TA^TA\mathbf v_j}{\sigma_i\sigma_j}=\frac{\lambda_j\,\mathbf v_i^T\mathbf v_j}{\sigma_i\sigma_j}.
$$

Na hora de calcular, use `np.linalg.svd`, porque montar $A^TA$ perde precisão.

</details>

### O detector de encrenca

Resolver um sistema é andar para trás: o que a matriz multiplicou por $\sigma$, a solução divide por $\sigma$. Se um $\sigma$ é minúsculo, a divisão explode, e o ruído vai junto.

A razão entre o maior e o menor é o **número de condição**:

$$
\text{condição}=\frac{\sigma_1}{\sigma_n}
$$

Perto de 1, ótimo. Na casa das centenas ou milhares, desconfie. Nas nossas duas bancadas:

```python
import numpy as np

for tensao in ([2.0, 4.0, 6.0, 8.0], [5.9, 6.0, 6.1, 6.2]):
    A = np.column_stack([tensao, np.ones(4)])
    print(tensao, "  valores singulares", np.linalg.svd(A, compute_uv=False).round(3), "  condição", round(np.linalg.cond(A)))
```

```text
[2.0, 4.0, 6.0, 8.0]   valores singulares [11.106  0.805]   condição 14
[5.9, 6.0, 6.1, 6.2]   valores singulares [12.266  0.036]   condição 336
```

O segundo ensaio tem uma direção com ganho 0,036. Um erro ali volta multiplicado por $1/0{,}036\approx28$. Você descobriu isso **sem olhar uma única velocidade**: a condição depende só de como o ensaio foi planejado. Conserto? Espalhe as tensões.

O determinante não serve de alarme. $0{,}001\,I$ em duas dimensões tem determinante de um milionésimo e condição 1, perfeita.

### Às vezes é melhor não responder

E se não dá para medir de novo? A **pseudoinversa** com corte inverte só os valores singulares que valem a pena e zera os outros. Ela é escrita $A^+$.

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

Se aquele 0,001 for ruído, a solução "exata" pediu 100 à toa. A cortada aceita um resíduo de 0,001 e pede zero. Num robô, é a diferença entre um comando manso e um tranco. Se o 0,001 for sinal de verdade, você acabou de jogá-lo fora. O corte é uma decisão sua, baseada nas unidades e na incerteza dos dados.

**Mude e preveja.** Com `rcond=1e-6`, o que a última linha imprime?

<details>

<summary>O que aconteceu aqui</summary>

Volta a imprimir `[1, 100]`. Com o limite tão baixo, o NumPy aceita a direção fraca e confia nela por inteiro. O ruído volta junto.

</details>

## Soluções de sobra

Agora o contrário: três motores para duas tarefas. Há infinitas soluções, e a pseudoinversa escolhe a de **menor norma**, ou seja, o menor esforço.

As outras saem de somar algo do núcleo, aqueles vetores que a matriz leva a zero e que por isso não mexem na tarefa. A matriz $N=I-A^+A$ pega um desejo qualquer e deixa passar só essa parte livre:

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

A solução mínima é perpendicular ao núcleo. Então, por Pitágoras, qualquer acréscimo aumenta a norma. Um braço com juntas de sobra usa essa liberdade para desviar o cotovelo sem mexer a mão.

## Extra: QR, o jeito mais cuidadoso

Pode pular na primeira leitura. Na prática, `np.linalg.lstsq` já usa um método estável, e na dúvida é ele que você chama.

As equações normais elevam o número de condição ao quadrado: 336 vira mais de cem mil. Para evitar isso, troque as colunas de $A$ por outras perpendiculares e de tamanho 1. Normalize a primeira. Da segunda, retire a projeção na primeira e normalize o que sobrou. O resultado é $A=QR$, com $Q^TQ=I$ e $R$ **triangular**, isto é, só com zeros abaixo da diagonal.

Fica $R\mathbf x=Q^T\mathbf b$. A última linha tem uma incógnita só. Ache-a e vá subindo.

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

O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) desenvolve essas decomposições em SymPy.

## Onde isso falha

- **Uma leitura absurda manda em todas.** Elevar ao quadrado dá poder demais a quem erra muito. Aquele instante em que o sensor enxergou o seu pé puxa a reta inteira. Olhe os resíduos antes de acreditar nos parâmetros.
- **Resíduo pequeno não prova o modelo.** No ensaio amontoado os resíduos eram minúsculos e a inclinação estava errada.
- **A condição depende das unidades.** Se ela mistura metros com radianos, mude a escala das colunas antes de se assustar.

## Treino rápido

1. Que constante melhor representa as leituras 2, 3, 3 e 8?
2. Por que elevar o resíduo ao quadrado antes de somar?
3. Você tem 50 medidas e o modelo $v=aV+c$. Quantas linhas e colunas tem $A$?
4. Valores singulares de $\operatorname{diag}(3,-2)$
5. Condição de $\operatorname{diag}(1;\ 0{,}001)$
6. Valores singulares de uma rotação
7. O núcleo de $\begin{bmatrix}1&1\end{bmatrix}$
8. A solução de menor norma de $x+y=4$

<details>
<summary>Respostas do treino</summary>

1. A média, 4
2. Para um erro positivo não cancelar um negativo
3. 50 linhas e 2 colunas
4. 3 e 2, sempre sem sinal
5. 1000
6. Todos iguais a 1: rotação não estica nada
7. Múltiplos de $(1,-1)$
8. $(2,2)$

</details>

## Exercícios

**1.** Um modelo que passa pelo zero: $v=aV$, sem o $c$. Ache a fórmula do melhor $a$ e use com as quatro medidas.

<details>
<summary>Resposta 1</summary>

$J=\sum(v_i-aV_i)^2$. A derivada é $-2\sum V_i(v_i-aV_i)=0$, então $a=\dfrac{\sum V_iv_i}{\sum V_i^2}=\dfrac{22{,}2}{120}=0{,}185$. Menor que 0,2, porque a reta foi obrigada a passar pelo zero e ignorou a zona morta.

</details>

**2.** Acrescente às quatro medições uma leitura maluca: 10 V e 0 m/s. O que acontece com a reta? Como detectar?

<details>
<summary>Resposta 2</summary>

As equações normais ficam $220a+30c=22{,}2$ e $30a+5c=3{,}64$. Resolvendo, $a=0{,}009$ e $c=0{,}674$: a reta quase deita. Os resíduos deixam de ser centímetros por segundo e vão a quase 0,8 m/s. Investigue o ponto antes de descartá-lo, porque zero a 10 V pode ser um fio solto.

</details>

**3.** Ajuste $x(t)=x_0+v_0t+\tfrac12at^2$ a leituras de posição. Isso ainda é mínimos quadrados **lineares**? Monte uma linha da matriz.

<details>
<summary>Resposta 3</summary>

É. Linear se refere às incógnitas $x_0,v_0,a$, e não a $t$. Cada linha é $(1,\ t_i,\ t_i^2/2)$. Já $v_0e^{-t/\tau}$ não é linear em $\tau$: ou você tira o logaritmo, ou usa um método iterativo.

</details>

**4.** Com $A=\operatorname{diag}(1;\ 0{,}01)$ e $\mathbf b=(1;\ 0{,}05)$, em que a incerteza de cada leitura é 0,001, você cortaria o segundo valor singular?

<details>
<summary>Resposta 4</summary>

Não. A solução é $(1,\,5)$ e a incerteza da segunda componente é $0{,}001/0{,}01=0{,}1$, bem menor que 5. A direção é fraca, mas o sinal ainda aparece. Se a incerteza fosse 0,05, a componente seria $5\pm5$, e o corte faria sentido.

</details>

**Próximo:** [1.14 · Probabilidade e estatística para robôs](/matematica/probabilidade/)
