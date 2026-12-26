---
title: "2.9 · Estado: a memória do sistema"
description: "Eu te mostro a foto de um pêndulo exatamente na vertical. Onde ele estará daqui a meio segundo?"
---

Eu te mostro a foto de um pêndulo exatamente na vertical. Onde ele estará daqui a meio segundo?

Não dá para saber. Ele pode estar parado, pode estar passando para a direita, pode estar voltando. A foto mostra a posição e esconde o resto. O que precisamos anotar, além da foto, para prever o futuro?

Essa anotação tem nome: **estado**.

**Antes de começar:** [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) , [Matrizes e sistemas lineares](/matematica/matrizes/) e [Autovalores](/matematica/autovalores-e-svd/).

## O mínimo que você precisa lembrar

O estado é o menor conjunto de números que, junto com o que você vai mandar daqui para a frente, permite prever o que acontece. O passado inteiro cabe nele. Se dois robôs iguais têm o mesmo estado e recebem os mesmos comandos, seguem o mesmo caminho, não importa como chegaram ali.

Para programador, é familiar: é o que você salva no arquivo para o jogo continuar de onde parou.

* Carrinho com massa: posição e velocidade.
* Motor: corrente e rotação.
* R180, o robô que se equilibra: posição, velocidade, inclinação e velocidade da inclinação.

Uma pista para achar o estado: procure onde o sistema guarda energia. Massa em movimento, mola esticada e corrente em bobina costumam render uma variável cada. Não entram coisas que dá para calcular a partir das outras, como a aceleração. Ela sai da segunda lei.

## Uma equação de segunda ordem vira duas de primeira

Nosso oscilador: $m\ddot q+b\dot q+kq=u$, em que $q$ é a posição e $u$ é a força que você comanda. Dê um nome à velocidade, $v=\dot q$, e isole a aceleração:

$$
\dot q=v,\qquad\dot v=-\frac kmq-\frac bmv+\frac1mu.
$$

Duas linhas, e nenhuma derivada segunda. Empilhe as duas variáveis em um vetor $x$ e as contas viram matriz.

Atenção à troca de letra: até o capítulo passado, $x$ era a posição. De agora em diante a posição é $q$, e $x$ é a pilha inteira, posição *e* velocidade.

$$
\underbrace{\begin{bmatrix}\dot q\\\dot v\end{bmatrix}}_{\dot x}=\underbrace{\begin{bmatrix}0&1\\-k/m&-b/m\end{bmatrix}}_{A}\underbrace{\begin{bmatrix}q\\v\end{bmatrix}}_{x}+\underbrace{\begin{bmatrix}0\\1/m\end{bmatrix}}_{B}u.
$$

Cada linha de $A$ é uma frase. A primeira diz "a posição muda conforme a velocidade". A segunda diz "a velocidade muda por causa da mola e do amortecedor". $B$ diz por onde o comando entra.

Falta dizer o que o sensor enxerga. Se ele mede só a posição:

$$
y=\underbrace{\begin{bmatrix}1&0\end{bmatrix}}_{C}x+\underbrace{[0]}_{D}u.
$$

Cuidado com a troca: $y$ é a **saída** medida, e $x$ é o estado. O sensor pode ver bem menos do que existe. Essas quatro matrizes formam o **espaço de estados**, e o livro inteiro vai usá-las.

**Na mão.** $m=2$ kg, $b=4$ N·s/m, $k=10$ N/m, posição 0,1 m, parado, sem comando:

$$
\dot x=\begin{bmatrix}0&1\\-5&-2\end{bmatrix}\begin{bmatrix}0{,}1\\0\end{bmatrix}=\begin{bmatrix}0\times0{,}1+1\times0\\-5\times0{,}1-2\times0\end{bmatrix}=\begin{bmatrix}0\\-0{,}5\end{bmatrix}.
$$

A posição ainda não muda, mas a velocidade já está ficando negativa. A mola começou a puxar.

```python
import numpy as np

m, b, k = 2.0, 4.0, 10.0
A = np.array([[0, 1], [-k / m, -b / m]])
B = np.array([[0], [1 / m]])
C = np.array([[1, 0]])
D = np.array([[0]])

x = np.array([0.1, 0.0])       # 10 cm, parado
u = np.array([0.0])            # sem força externa
print("derivada do estado:", A @ x + B @ u)
print("medida do sensor:  ", C @ x + D @ u)

equilibrio = np.linalg.solve(A, -B @ np.array([2.0]))
print("equilíbrio com 2 N:", equilibrio.round(6))
print("autovalores de A:  ", np.linalg.eigvals(A))
```

```
derivada do estado: [ 0.  -0.5]
medida do sensor:   [0.1]
equilíbrio com 2 N: [0.2 0. ]
autovalores de A:   [-1.+2.j -1.-2.j]
```

O **equilíbrio** é o estado em que nada mais muda: $Ax+Bu=0$. Com 2 N, a mola cede $2/10=0{,}2$ m e a velocidade é zero, como esperado.

E os [autovalores](/matematica/autovalores-e-svd/) de $A$ são as mesmas raízes $-1\pm2j$ do capítulo das equações diferenciais. Não é coincidência: $\det(\lambda I-A)=\lambda^2+\frac bm\lambda+\frac km$, a mesma equação do segundo grau. A personalidade do sistema mora na matriz.

A conta, com os números do exemplo:

$$
\det\begin{bmatrix}\lambda&-1\\5&\lambda+2\end{bmatrix}=\lambda(\lambda+2)+5=\lambda^2+2\lambda+5=0\quad\Rightarrow\quad\lambda=-1\pm2j.
$$

## O plano de fase: o mapa dos futuros

Desenhe a posição na horizontal e a velocidade na vertical. Cada estado é um ponto. O movimento é um caminho, e em cada ponto a matriz diz para onde ir: a seta é $Ax$.

![Espiral no plano de fase com o estado atual marcado](/midia/b15.png)

A horizontal é a posição e a vertical é a velocidade. A espiral corta a mesma posição várias vezes, sempre com velocidades diferentes. A foto do pêndulo mostraria todos esses pontos como iguais. As numerações nas imagens deste capítulo são de uma edição anterior. [Ver em 05:36 do filme](/midia/robotica-manim.mp4).

![Órbita vista de cima com uma seta indicando a direção local dada pela matriz](/midia/c26.png)

A seta laranja é $Ax$ naquele ponto. No quadro, $q=-0{,}12$ m e $v=-0{,}50$ m/s, então a seta é $(-0{,}50;\ -5\times(-0{,}12)-2\times(-0{,}50))=(-0{,}50;\ 1{,}60)$: ainda indo para trás, mas freando. [Ver em 00:30 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4).

Vamos provar que a foto não basta. Mesma posição, velocidades opostas:

```python
import numpy as np
from scipy.linalg import expm

A = np.array([[0, 1], [-5, -2]])
for x0 in ([0.1, 0.5], [0.1, -0.5]):
    x = expm(A * 0.2) @ np.array(x0)
    print(f"agora q = {x0[0]} m, v = {x0[1]:+.1f} m/s -> em 0,2 s: q = {x[0]:+.4f} m")
```

```
agora q = 0.1 m, v = +0.5 m/s -> em 0,2 s: q = +0.1711 m
agora q = 0.1 m, v = -0.5 m/s -> em 0,2 s: q = +0.0116 m
```

Iguais na foto, separados por 16 cm dois décimos de segundo depois.

Mude a velocidade escondida na foto e veja os dois futuros se separarem.

<cena-3d nome="retrato-de-fase"></cena-3d>

## O que é esse `expm`?

Você já viu essa função em [Autovalores](/matematica/autovalores-e-svd/). Relembrando: para um número só, $\dot x=ax$ tem solução $x(t)=e^{at}x_0$. Com matriz é igual:

$$
x(t)=e^{At}x_0,\qquad e^{At}=I+At+\frac{(At)^2}{2}+\frac{(At)^3}{6}+\dots
$$

É a série de Taylor da exponencial, com multiplicação de matrizes no lugar da de números. Derive termo a termo e aparece um $A$ na frente de tudo, exatamente o que a equação pede. (Não é a exponencial de cada elemento. `np.exp(A)` daria outra coisa. É `scipy.linalg.expm`.)

Olhe os dois primeiros termos: $I+Ah$ é um passo de Euler. Euler é a exponencial com preguiça.

### Com comando: o truque da matriz ampliada

*Pode pular na primeira leitura. Você vai precisar disto quando for pôr um controlador em um computador, na Parte 5.*

O computador do robô manda um comando, segura por $h$ segundos e manda outro. Durante o passo, $u$ é constante, isto é, $\dot u=0$. Então finja que $u$ é mais uma variável do estado e empilhe:

$$
\frac{d}{dt}\begin{bmatrix}x\\u\end{bmatrix}=\begin{bmatrix}A&B\\0&0\end{bmatrix}\begin{bmatrix}x\\u\end{bmatrix}.
$$

Uma única exponencial entrega as duas matrizes da versão em passos, $x_{n+1}=A_dx_n+B_du_n$, sem erro de integração. Teste com uma massa de 1 kg livre, $h=0{,}1$ s:

```python
import numpy as np
from scipy.linalg import expm

A = np.array([[0.0, 1.0], [0.0, 0.0]])
B = np.array([[0.0], [1.0]])
h = 0.1

ampliada = np.zeros((3, 3))
ampliada[:2, :2] = A
ampliada[:2, 2:] = B
exponencial = expm(h * ampliada)
print("Ad =", exponencial[:2, :2].tolist())
print("Bd =", exponencial[:2, 2:].round(6).tolist())
```

```
Ad = [[1.0, 0.1], [0.0, 1.0]]
Bd = [[0.005], [0.1]]
```

Reconhece? É $q+hv+\tfrac12h^2u$ e $v+hu$, as fórmulas de aceleração constante da escola. O tema continua em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/).

## Mexer na matriz com software

Se a matriz é a personalidade, dá para mudá-la sem trocar peça? Dá. Tire o amortecedor do nosso oscilador e mande o motor aplicar $u=-4v$, uma força contra a velocidade medida:

$$
m\dot v=-kq+u=-kq-4v.
$$

A massa não sabe se esse $-4v$ vem de um amortecedor de verdade ou de uma linha de código.

Olhe a matriz antes e depois. Só um número mudou, e foi uma linha de código que mudou:

$$
\begin{bmatrix}0&1\\-5&0\end{bmatrix}\ \longrightarrow\ \begin{bmatrix}0&1\\-5&-2\end{bmatrix}.
$$

O $-2$ é o ganho dividido pela massa, $-4/2$. Os autovalores saem de $\pm2{,}24j$, balanço eterno, para $-1\pm2j$, balanço que morre.

![Trajetória sem controle em verde girando e com realimentação em laranja caindo no centro](/midia/c31.png)

[Ver em 01:45 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4).

```python
import numpy as np

m, k = 2.0, 10.0
h = 0.001
for ganho in [0.0, 4.0]:
    q, v = 1.0, 0.0
    for _ in range(3200):
        u = -ganho * v                  # o motor imita um amortecedor
        v += h * (u - k * q) / m
        q += h * v
    energia = (m * v**2 + k * q**2) / 2
    print(f"ganho {ganho:.0f}: energia após 3,2 s = {energia:.3f} J")
```

```
ganho 0: energia após 3,2 s = 4.995 J
ganho 4: energia após 3,2 s = 0.009 J
```

(Os 5 mJ que faltam na primeira linha são do integrador, não da física.) Escolher ganhos para obter a matriz que você quer é a ideia central do controle moderno: [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/).

**Experimento.** Troque o ganho para −1 e preveja o que acontece com a energia. Depois, no código da foto, mude 0,2 s para 5 s: a velocidade inicial ainda importa?

<details>

<summary>O que aconteceu aqui</summary>

Com ganho −1, o motor empurra a favor do movimento. A energia sai de 5 J e chega a 22,3 J em 3,2 s.

Depois de 5 s, os dois começos dão −1,7 mm e +0,2 mm. A velocidade inicial quase não aparece mais: o amortecimento apagou a lembrança.

</details>

## Onde isso falha

O estado depende do modelo. Se o motor tem uma corrente lenta, ou o comando chega com atraso, posição e velocidade não bastam mais, e o que ficou de fora aparece como "comportamento estranho". A forma com $A$ e $B$ só vale para sistemas lineares; em geral temos $\dot x=f(x,u)$ e usamos matrizes perto de um ponto. E o estado raramente é medido inteiro: estimar o que falta é trabalho para a Parte 6.

As matrizes deste capítulo estão conferidas em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Treino rápido

Itens 2 e 3: massa de 1 kg, $k=4$ N/m, $b=1$ N·s/m, com estado $x=(q,\,v)$.

1. Que números formam o estado de um carrinho que anda em linha reta?
2. Escreva $A$
3. Calcule $\dot x$ em $x=(0{,}5;\ 0)$, sem comando
4. O sensor mede a posição em centímetros. Como fica $C$?
5. Os autovalores são $-2$ e $+1$. O sistema volta ao equilíbrio?

<details>
<summary>Respostas do treino</summary>

1. Posição e velocidade
2. $\begin{bmatrix}0&1\\-4&-1\end{bmatrix}$
3. $(0;\ -2)$: parado, mas a mola já puxa de volta
4. $\begin{bmatrix}100&0\end{bmatrix}$
5. Não. O $+1$ cresce, e um só basta para estragar

</details>

## Exercícios

**1.** Qual é o estado de um motor com as equações $L\dot i=V-Ri-k_e\omega$ e $J\dot\omega=k_ti-b\omega$? Escreva $A$ e $B$.

**2.** Para $m=1$ kg, $b=3$ N·s/m e $k=2$ N/m, escreva $A$ e calcule os autovalores. Oscila?

**3.** Com $A$ do texto e $x=(0;\ 1)$, calcule $\dot x$ e diga o que o robô está fazendo.

**4.** O sensor mede só a velocidade. Como fica $C$? Se ele marcar zero, você sabe onde o robô está?

**5.** Que valor de ganho em $u=-gv$ torna crítico o oscilador sem amortecedor de $m=2$ kg e $k=10$ N/m?

<details>

<summary>Resposta 1</summary>

Estado $x=(i,\omega)$ e entrada $V$. As matrizes são $A=\begin{bmatrix}-R/L&-k_e/L\\k_t/J&-b/J\end{bmatrix}$ e $B=\begin{bmatrix}1/L\\0\end{bmatrix}$. Se você também quiser o ângulo do eixo, o estado ganha uma terceira variável, com $\dot\theta=\omega$.

</details>

<details>

<summary>Resposta 2</summary>

$A=\begin{bmatrix}0&1\\-2&-3\end{bmatrix}$. $\lambda^2+3\lambda+2=0$ dá −1 e −2. Reais e negativos: volta sem oscilar.

</details>

<details>

<summary>Resposta 3</summary>

$\dot x=(1;\ -2)$. Está passando pelo equilíbrio a 1 m/s, sem força da mola, e o amortecedor o freia a 2 m/s².

</details>

<details>

<summary>Resposta 4</summary>

$C=\begin{bmatrix}0&1\end{bmatrix}$. Marcar zero em um instante não diz onde ele está: a espiral cruza velocidade zero em várias posições. Mas, olhando a leitura por um tempo e conhecendo $A$, dá para descobrir, porque a posição puxa a velocidade pela mola.

</details>

<details>

<summary>Resposta 5</summary>

$g=2\sqrt{km}=2\sqrt{20}=8{,}94$ N·s/m.

</details>

**Próximo:** [2.10 · Números complexos, Laplace e função de transferência](/fisica/laplace/)
