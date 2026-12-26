---
title: "4.6 · Rotações em 3D"
description: "Dois drones apontam o nariz para o norte. Um está inclinado para a direita, o outro para a esquerda. Mesmo rumo, e um acelera para o leste enquanto o outro foge para…"
---

Dois drones apontam o nariz para o norte. Um está inclinado para a direita, o outro para a esquerda. Mesmo rumo, e um acelera para o leste enquanto o outro foge para o oeste. Como pode?

Porque no espaço o rumo é só um pedaço da história. No chão, um ângulo bastava para dizer para onde o robô apontava. No ar, você precisa dizer para onde apontam **os três eixos** do corpo. Isso se chama atitude, e este capítulo mostra como guardá-la em uma matriz, como compor giros e por que três ângulos às vezes travam.

**Antes de começar:** [matrizes](/matematica/matrizes/), [seno e cosseno](/matematica/triangulos-e-angulos/) e [referenciais no plano](/robos-moveis/referenciais-no-plano/). Eixos deste capítulo: x à frente, y à esquerda, z para cima.

## Uma matriz que gira coisas

Pegue a seta que aponta para a frente, $(1, 0, 0)$, e gire 90° em torno do eixo vertical z. Ela passa a apontar para a esquerda: $(0, 1, 0)$. A seta que apontava para a esquerda vai parar atrás: $(-1, 0, 0)$. A que apontava para cima nem se mexe.

Agora escreva os três resultados lado a lado, em colunas:

$$
R_z(90°)=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix}
$$

Pronto, essa é a matriz de rotação. Guarde a leitura, porque ela resolve metade das dúvidas: **cada coluna de R é um eixo do corpo, escrito nas coordenadas do mundo**. A primeira coluna diz para onde foi o nariz, a segunda para onde foi o lado esquerdo, a terceira para onde foi o teto.

Para um ângulo qualquer, o seno e o cosseno do [círculo](/matematica/triangulos-e-angulos/) entram no lugar dos zeros e uns. Os três giros básicos são:

$$
R_x(\phi)=\begin{bmatrix}1&0&0\\0&\cos\phi&-\sin\phi\\0&\sin\phi&\cos\phi\end{bmatrix}
$$

$$
R_y(\theta)=\begin{bmatrix}\cos\theta&0&\sin\theta\\0&1&0\\-\sin\theta&0&\cos\theta\end{bmatrix}
$$

$$
R_z(\psi)=\begin{bmatrix}\cos\psi&-\sin\psi&0\\\sin\psi&\cos\psi&0\\0&0&1\end{bmatrix}
$$

O giro em torno de x é a **rolagem** φ (o drone inclina para um lado). Em torno de y é a **arfagem** θ, ou pitch (o nariz desce quando θ é positivo e sobe quando é negativo). Em torno de z é a **guinada** ψ (o rumo). Os ângulos são medidos em radianos nas contas.

Bora conferir a conta do começo:

```python
import numpy as np

def rot_x(angulo):
    c, s = np.cos(angulo), np.sin(angulo)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def rot_y(angulo):
    c, s = np.cos(angulo), np.sin(angulo)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

def rot_z(angulo):
    c, s = np.cos(angulo), np.sin(angulo)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

np.set_printoptions(precision=3, suppress=True)
frente = np.array([1, 0, 0])
print(rot_z(np.deg2rad(90)) @ frente)
```

```text
[0. 1. 0.]
```

Os próximos blocos continuam no mesmo arquivo.

## Como saber se uma matriz é mesmo uma rotação?

Um corpo rígido não estica quando gira. Então o comprimento de qualquer vetor tem de sobreviver: $\|Rx\|=\|x\|$. Eleve ao quadrado e use $\|x\|^2=x^Tx$:

$$
(Rx)^T(Rx)=x^TR^TRx=x^Tx\quad\text{para todo }x
$$

Isso só acontece se $R^TR=I$, a identidade. De brinde, a inversa de R é a transposta. Desfazer uma rotação custa trocar linhas por colunas.

Mas falta um teste. O espelho também preserva comprimentos, e nenhum robô vira a própria imagem no espelho ao girar. O determinante separa os dois casos: +1 para rotação, −1 para reflexão.

```python
def eh_rotacao(R):
    preserva_comprimento = np.allclose(R.T @ R, np.eye(3))
    preserva_mao = np.isclose(np.linalg.det(R), 1)
    return bool(preserva_comprimento), bool(preserva_mao)

espelho = np.diag([1, 1, -1])
print("rotação:", eh_rotacao(rot_y(0.7)))
print("espelho:", eh_rotacao(espelho))
```

```text
rotação: (True, True)
espelho: (True, False)
```

O espelho passa no primeiro teste e só cai no segundo. Se você tirar a verificação do determinante, esse defeito entra no robô sem fazer barulho.

O conjunto de todas as matrizes que passam nos dois testes tem nome: **SO(3)**. É só um apelido curto para "rotações em três dimensões".

![Três eixos do corpo girando juntos em torno do eixo branco inclinado. Os ângulos entre as setas não mudam.](/midia/a32.png)

Veja o giro no vídeo [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), de 00:00 a 00:15.

## A ordem importa?

Importa. Aponte uma caneta para cima e faça dois giros de 90°, um em torno de y e outro em torno de x, com os eixos parados na sala.

Primeiro y, depois x: a caneta tomba para a frente, $(1,0,0)$. Aí você gira em torno de x, que é justamente a direção dela, e nada muda. Termina apontando para a frente.

Primeiro x, depois y: a caneta tomba para a direita, $(0,-1,0)$. O giro em torno de y não mexe mais nela. Termina apontando para a direita.

Na conta, a matriz da direita age primeiro, porque é ela que encosta no vetor:

```python
quarto = np.deg2rad(90)
cima = np.array([0, 0, 1])
print("Y, depois X:", rot_x(quarto) @ rot_y(quarto) @ cima)
print("X, depois Y:", rot_y(quarto) @ rot_x(quarto) @ cima)
```

```text
Y, depois X: [ 1. -0.  0.]
X, depois Y: [ 0. -1.  0.]
```

![As duas ordens levam a mesma seta vertical a lugares diferentes. A numeração na imagem é de uma edição anterior.](/midia/b37.png)

A animação está no vídeo [Robótica em Manim](/midia/robotica-manim.mp4), em 14:24.

Para ângulos pequenos a diferença quase some. Ela é proporcional ao **produto** dos dois ângulos: com 0,01 rad em cada giro, o erro de trocar a ordem fica perto de 0,0001. Por isso a gente pode somar pequenas rotações sem culpa, e não pode somar as grandes.

## Três ângulos para descrever tudo

Nove números para uma orientação é muito. A saída mais comum é descrever a atitude com rolagem, arfagem e guinada, nesta ordem de composição:

$$
R=R_z(\psi)\,R_y(\theta)\,R_x(\phi)
$$

Essa R leva um vetor escrito nos eixos do corpo para os eixos do mundo. Os três ângulos se chamam **ângulos de Euler**, e esta escolha é conhecida como ZYX. Existem outras. Quando alguém entregar três ângulos sem dizer a ordem, pergunte antes de usar.

### O giroscópio não mede a derivada desses ângulos

Esse tropeço é clássico. O giroscópio, preso ao corpo, mede a velocidade angular nos eixos do corpo, $(p, q, r)$ em rad/s. Já $\dot\phi,\dot\theta,\dot\psi$ são taxas em torno de três eixos diferentes, cada um de uma etapa da composição. Para somar, precisamos escrever os três no corpo.

Leia a composição da esquerda para a direita, girando sempre em torno dos eixos do próprio corpo: guinada, depois arfagem, depois rolagem. (Com eixos parados na sala, a leitura é a contrária.) Nessa sequência, a rolagem é o último giro, e seu eixo já é o x do corpo.

1. A rolagem, então, entra direto: $\dot\phi\,(1,0,0)$.
2. A arfagem gira em torno do y de antes da rolagem. Traga esse eixo para o corpo desfazendo a rolagem: $R_x^T(0,1,0)=(0,\cos\phi,-\sin\phi)$.
3. A guinada gira em torno do z do mundo. Desfaça a arfagem e depois a rolagem: $R_x^TR_y^T(0,0,1)=(-\sin\theta,\ \sin\phi\cos\theta,\ \cos\phi\cos\theta)$.

Cada vetor vira uma coluna:

$$
\begin{bmatrix}p\\q\\r\end{bmatrix}=\begin{bmatrix}1&0&-\sin\theta\\0&\cos\phi&\sin\phi\cos\theta\\0&-\sin\phi&\cos\phi\cos\theta\end{bmatrix}\begin{bmatrix}\dot\phi\\\dot\theta\\\dot\psi\end{bmatrix}
$$

Exemplo: nivelado de lado (φ = 0), nariz 30° para baixo (θ = 30°) e guinando a 1 rad/s. A terceira coluna dá $(-0{,}5,\ 0,\ 0{,}866)$ rad/s. O giroscópio acusa rolagem mesmo com $\dot\phi=0$. Ele não está mentindo: está em outro sistema de eixos.

## Por que o nariz a 90° trava a conta?

O que a gente quer no robô é o caminho contrário: do giroscópio para as taxas dos ângulos. Isso exige inverter a matriz, e o determinante dela é $\cos\theta$. Com o nariz apontado para o chão, θ = 90° (ou para o céu, θ = −90°), o determinante é zero e a inversa não existe.

Vamos chegar perto, com um giro inocente de 0,1 rad/s no eixo z do corpo:

```python
def taxas_do_corpo(phi, theta):
    return np.array([
        [1, 0, -np.sin(theta)],
        [0, np.cos(phi), np.sin(phi) * np.cos(theta)],
        [0, -np.sin(phi), np.cos(phi) * np.cos(theta)],
    ])

omega = np.array([0, 0, 0.1])
for graus in [0, 60, 85, 89, 89.9]:
    W = taxas_do_corpo(0, np.deg2rad(graus))
    print(graus, np.linalg.solve(W, omega))
```

```text
0 [0.  0.  0.1]
60 [0.173 0.    0.2  ]
85 [1.143 0.    1.147]
89 [5.729 0.    5.73 ]
89.9 [57.296  0.    57.296]
```

O corpo gira devagarinho e a conta pede 57 rad/s de rolagem e de guinada. O que aconteceu é que, a 90°, os eixos de rolagem e guinada ficam na mesma reta. Aumentar um e aumentar o outro produzem o mesmo efeito com sinal trocado, e o programa não tem como decidir quanto foi de cada.

![Perto de 90° de arfagem, os eixos de rolagem e guinada caem na mesma reta, em sentidos opostos. A numeração na imagem é de uma edição anterior.](/midia/b38.png)

Leve a arfagem a 90° e tente separar rolagem de guinada:

<cena-3d nome="trava-de-cardan"></cena-3d>

Isso se chama **singularidade de Euler**, ou *gimbal lock*. Vídeo: [Robótica em Manim](/midia/robotica-manim.mp4), em 14:48.

O robô perdeu alguma liberdade? Não. Ele continua girando para onde quiser. Quem quebrou foi a descrição com três ângulos. A saída é usar a matriz inteira ou os [quatérnios](/bracos/quaternios/), que ficam para mais adiante.

## Girar e deslocar ao mesmo tempo

Um sensor preso no chassi está em $p_B$, medido a partir do centro do robô. Onde ele está no mapa? Gire e depois some a posição do robô, d:

$$
p_W=R\,p_B+d,\qquad p_B=R^T(p_W-d)
$$

A segunda fórmula é só a primeira desfeita, na ordem inversa. Dá para guardar R e d em uma única matriz 4×4, colocando um 1 no fim do vetor:

$$
T=\begin{bmatrix}R&d\\0&1\end{bmatrix},\qquad T_1T_2=\begin{bmatrix}R_1R_2&R_1d_2+d_1\\0&1\end{bmatrix}
$$

O truque do último número é útil: 1 para **ponto**, 0 para **direção**. Um ponto muda de lugar quando o robô anda. A direção "para a frente" só gira.

```python
def pose(R, p):
    T = np.eye(4)
    T[:3, :3] = R
    T[:3, 3] = p
    return T

T = pose(rot_z(quarto), [1, 2, 0.5])
ponto = np.array([1, 0, 0, 1])
direcao = np.array([1, 0, 0, 0])
print("ponto:", T @ ponto)
print("direção:", T @ direcao)
print("ida e volta:", np.linalg.inv(T) @ T @ ponto)
```

```text
ponto: [1.  3.  0.5 1. ]
direção: [0. 1. 0. 0.]
ida e volta: [1. 0. 0. 1.]
```

![O sensor (laranja) fica sempre a 1 m da origem do chassi, enquanto o mapa vê os dois se moverem.](/midia/a33.png)

O conjunto dessas matrizes 4×4 se chama **SE(3)**, "movimentos rígidos em três dimensões". A cena está em [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), de 00:15 a 00:30.

## Aprofundamento: girar em torno de um eixo qualquer

Pode pular na primeira leitura. Você vai querer voltar quando chegar em [estimação de atitude](/estimacao/atitude/) ou no [controle geométrico](/voo/atitude-geometrica/).

### A velocidade de um corpo que gira

Um ponto x de um corpo com velocidade angular ω se move com velocidade $\omega\times x$. O [produto vetorial](/matematica/vetores/) por um vetor fixo também é uma matriz:

$$
[\omega]_\times=\begin{bmatrix}0&-\omega_z&\omega_y\\\omega_z&0&-\omega_x\\-\omega_y&\omega_x&0\end{bmatrix}
$$

Trocar linhas por colunas troca o sinal dela, e por isso se chama antissimétrica. Não é coincidência. Derive $R^TR=I$ no tempo: $\dot R^TR+R^T\dot R=0$. Ou seja, $R^T\dot R$ somada à própria transposta dá zero. Essa matriz é $[\omega]_\times$ com ω medido no corpo, e daí sai a equação que todo filtro de atitude integra:

$$
\dot R=R\,[\omega]_\times
$$

### A fórmula de Rodrigues

Com velocidade constante de 1 rad/s em torno do eixo unitário n, a solução é a exponencial da matriz, igual à [exponencial comum](/matematica/exponencial-e-taylor/), só que com potências de $\Omega=[n]_\times$:

$$
e^{\theta\Omega}=I+\theta\Omega+\tfrac{\theta^2}{2!}\Omega^2+\tfrac{\theta^3}{3!}\Omega^3+\cdots
$$

Parece infinito, mas $\Omega^3=-\Omega$: fazer o produto vetorial três vezes devolve o original com sinal trocado. Então só sobram Ω e Ω². Junte os termos ímpares e os pares. Os coeficientes são as séries do seno e de um menos o cosseno:

$$
R=I+\sin\theta\,\Omega+(1-\cos\theta)\,\Omega^2
$$

Para o caminho de volta, repare que o traço (a soma da diagonal) vale $1+2\cos\theta$ e que só o termo do seno é antissimétrico:

$$
\theta=\arccos\frac{\mathrm{tr}(R)-1}{2},\qquad \Omega=\frac{R-R^T}{2\sin\theta}
$$

Essa volta falha em dois pontos. Perto de θ = 0 qualquer eixo serve, e a divisão por quase zero amplifica arredondamento: use a série. Em θ = 180° o seno também zera: tire o eixo do autovetor de autovalor 1.

```python
from scipy.linalg import expm

def cruz(w):
    x, y, z = w
    return np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])

eixo = np.array([1, 2, 2]) / 3
angulo = 1.1
Omega = cruz(eixo)
rodrigues = np.eye(3) + np.sin(angulo) * Omega + (1 - np.cos(angulo)) * Omega @ Omega
print("Rodrigues = exponencial:", np.allclose(rodrigues, expm(angulo * Omega)))

angulo_de_volta = np.arccos((np.trace(rodrigues) - 1) / 2)
Omega_de_volta = (rodrigues - rodrigues.T) / (2 * np.sin(angulo_de_volta))
eixo_de_volta = Omega_de_volta[[2, 0, 1], [1, 2, 0]]
print("ângulo e eixo recuperados:", angulo_de_volta.round(3), eixo_de_volta)
```

```text
Rodrigues = exponencial: True
ângulo e eixo recuperados: 1.1 [0.333 0.667 0.667]
```

### Parafuso: girar e avançar

O mesmo truque vale para a matriz 4×4. Junte velocidade angular ω e velocidade linear v em um gerador com última linha nula. O par (ω, v) se chama **twist**. A translação acumulada é

$$
d=\left(\theta I+(1-\cos\theta)\Omega+(\theta-\sin\theta)\Omega^2\right)v
$$

Para um eixo que passa pelo ponto a e avança h metros por radiano, $v=-\omega\times a+h\omega$. Com h = 0 temos uma dobradiça. Se não há rotação, o movimento é só $d=v\theta$. Um quarto de volta com a = (1, 0, 0) e h = 0,1 m/rad:

```python
giro = np.array([0, 0, 1])
ponto_no_eixo = np.array([1, 0, 0])
avanco = 0.1
v = -np.cross(giro, ponto_no_eixo) + avanco * giro

gerador = np.zeros((4, 4))
gerador[:3, :3] = cruz(giro)
gerador[:3, 3] = v
print(expm(gerador * np.pi / 2) @ [1, 0, 0, 1])
print(expm(gerador * np.pi / 2) @ [0, 0, 0, 1])
```

```text
[1.    0.    0.157 1.   ]
[ 1.    -1.     0.157  1.   ]
```

O ponto que está no eixo só sobe 0,157 m. A origem gira em volta dele e sobe junto, desenhando uma hélice. O livro [Modern Robotics](https://modernrobotics.northwestern.edu/nu-gm-book-resource/3-3-3-exponential-coordinates-of-rigid-body-motion/) desenvolve essa ideia para braços inteiros.

### Mudar o twist de referencial

A parte linear v do twist é a velocidade do ponto que está na **origem** dos eixos. Se a origem muda, v muda também. Para $p'=Rp+d$, exija que a velocidade do mesmo ponto físico seja igual nas duas contas. Sobra um termo com d:

$$
\begin{bmatrix}\omega'\\v'\end{bmatrix}=\begin{bmatrix}R&0\\{[d]}_\times R&R\end{bmatrix}\begin{bmatrix}\omega\\v\end{bmatrix}
$$

Essa matriz 6×6 se chama **adjunta**. O teste calcula a velocidade do ponto pelos dois caminhos:

```python
R = expm(cruz([0.2, 0, 0.4]))
d = np.array([0.5, -1, 0])
omega_b, v_b, p = np.array([0.1, 0.2, 2]), np.array([1, 0, 0]), np.array([0, 0.5, 0.1])

omega_w = R @ omega_b
v_w = R @ v_b + np.cross(d, omega_w)
por_dentro = R @ (np.cross(omega_b, p) + v_b)
por_fora = np.cross(omega_w, R @ p + d) + v_w
print(por_dentro, por_fora)
```

```text
[ 0.024 -0.011  0.048] [ 0.024 -0.011  0.048]
```

Tire o `np.cross(d, omega_w)` e as contas deixam de bater. O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) traz esta verificação e outras do livro.

## Mude e preveja

Troque os 90° do experimento da caneta por 1°. Antes de rodar, chute: as duas ordens vão dar resultados muito diferentes? Depois tente 180° nos dois giros e explique por que as respostas coincidem.

<details>

<summary>O que aconteceu aqui</summary>

Com 1°, as duas ordens dão `[0.017 -0.017 1.]`, iguais até a terceira casa. Giro pequeno quase não liga para a ordem. É por isso que dá para somar velocidades angulares como vetores.

Com 180° nos dois, a caneta volta a apontar para cima nas duas ordens. Cada giro vira a caneta de ponta-cabeça, e duas viradas se cancelam. No robô inteiro, os dois juntos equivalem a meia-volta em torno de Z.

</details>

## Onde isso falha

Multiplicar rotações milhares de vezes acumula arredondamento, e a matriz vai deixando de ser rotação: as colunas esticam e perdem os 90° entre si. Em um robô que integra atitude por horas, é preciso reortogonalizar R de tempos em tempos. Com quatérnios isso custa uma divisão.

## Treino rápido

1. Gire (0, 1, 0) em 90° em torno de z. Para onde vai?
2. Como desfazer uma rotação sem calcular inversa?
3. A matriz preserva comprimentos e tem determinante −1. O que é?
4. Dois giros em torno do mesmo eixo. A ordem importa?
5. Em rolagem, arfagem e guinada, qual ângulo trava a conta?

<details>

<summary>Respostas do treino</summary>

1. Para (−1, 0, 0).
2. Usando a transposta.
3. Um espelho.
4. Não. Os ângulos só se somam.
5. A arfagem em ±90°.

</details>

## Exercícios

**1.** Gire o vetor $(2, 0, 0)$ em 30° em torno de z. Faça à mão antes de usar o código.

<details>
<summary>Resposta 1</summary>

$(2\cos 30°,\ 2\sin 30°,\ 0)=(1{,}732,\ 1,\ 0)$. O comprimento continua 2.

</details>

**2.** A atitude de um robô é $R=R_z(90°)R_y(90°)$. Para onde aponta o nariz dele?

<details>
<summary>Resposta 2</summary>

O nariz é a primeira coluna, $R(1,0,0)$. O giro em y leva $(1,0,0)$ para $(0,0,-1)$: arfagem positiva, com z para cima, abaixa o nariz. O giro em z não mexe nessa seta. O nariz aponta para o chão.

</details>

**3.** Uma matriz tem $R^TR=I$ e determinante −1. Ela pode sair do sensor de atitude de um robô de verdade?

<details>
<summary>Resposta 3</summary>

Não. Ela preserva comprimentos, mas espelha. Procure um eixo com sinal trocado ou uma conversão entre sistemas de mão direita e mão esquerda.

</details>

**4.** Com φ = 0 e θ = 60°, o giroscópio mede (0, 0, 0,1) rad/s. Calcule $\dot\psi$ e $\dot\phi$ à mão.

<details>
<summary>Resposta 4</summary>

A terceira linha dá $0{,}1=\cos 60°\,\dot\psi$, logo $\dot\psi=0{,}2$ rad/s. A primeira dá $0=\dot\phi-\sin 60°\,\dot\psi$, logo $\dot\phi=0{,}173$ rad/s. É a segunda linha da saída do código.

</details>

**5.** A direção "para cima" do corpo é $b=R(0,0,1)$. Perto do nivelado e com guinada zero, como b muda com cada ângulo?

<details>
<summary>Resposta 5</summary>

Multiplicando as três matrizes com ψ = 0, $b=(\sin\theta\cos\phi,\ -\sin\phi,\ \cos\theta\cos\phi)$. Para ângulos pequenos, $b\approx(\theta,-\phi,1)$. Arfagem positiva joga b para a frente, rolagem positiva joga b para a direita e a guinada não faz nada. É assim que um [quadricóptero](/voo/dinamica-do-drone/) escolhe para onde acelerar.

</details>

**6.** Você guardou o mapa de um sensor com $p_W=Rp_B+d$ e quer voltar. Um colega escreveu $p_B=R^Tp_W-d$. Onde está o erro?

<details>
<summary>Resposta 6</summary>

A ordem. Primeiro se tira o deslocamento, depois se desfaz o giro: $p_B=R^T(p_W-d)=R^Tp_W-R^Td$. O colega esqueceu de girar d.

</details>

**Próximo:** [4.7 · Braço 3R e Denavit–Hartenberg](/bracos/denavit-hartenberg/)
