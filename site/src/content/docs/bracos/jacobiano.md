---
title: "4.5 · Jacobiano e singularidades"
description: "Estique o braço todo para a frente, cotovelo travado. Agora tente empurrar a mão mais um pouquinho para a frente, sem mexer o tronco. Não vai. Os músculos funcionam,…"
---

Estique o braço todo para a frente, cotovelo travado. Agora tente empurrar a mão mais um pouquinho para a frente, sem mexer o tronco. Não vai. Os músculos funcionam, as juntas giram, mas aquela direção simplesmente sumiu.

**Que velocidade cada motor dá para a ponta?** O **Jacobiano** é a tabela que responde: uma coluna por junta. Quando as colunas ficam alinhadas, o robô perde uma direção de movimento. Isso é uma **singularidade**, e perto dela um controlador ingênuo manda os motores girarem feito loucos.

**Antes de começar:** a [cinemática direta](/bracos/braco-de-dois-elos/) (mesmos ângulos: $a$ da horizontal, $b$ do prolongamento do primeiro elo), [derivadas parciais](/matematica/varias-variaveis/) e, para as elipses, [valores singulares](/matematica/minimos-quadrados/).

## Uma junta de cada vez

Trave o cotovelo e gire só o ombro a 1 rad/s. O braço inteiro vira uma peça rígida e a ponta anda em um círculo em volta do ombro. A velocidade dela é perpendicular à linha ombro–ponta e vale o comprimento dessa linha. Se a ponta está em $(x,y)$, girar esse vetor de 90° dá $(-y,x)$. É a **primeira coluna**.

![Primeira coluna: só a primeira junta gira, e a seta é perpendicular à linha que vem da base. A numeração na imagem é de uma edição anterior.](/midia/a09.png)

Agora trave o ombro e gire só o cotovelo. O centro do círculo passa a ser o cotovelo. Mesma regra, outro raio. É a **segunda coluna**.

![Segunda coluna: só a segunda junta gira, e o raio começa no cotovelo. A numeração na imagem é de uma edição anterior.](/midia/a10.png)

Se as duas giram juntas, as velocidades se somam, cada uma multiplicada pela taxa da sua junta:

![As duas parcelas coloridas e, em branco, a soma. A numeração na imagem é de uma edição anterior.](/midia/a11.png)

$$
\begin{bmatrix}\dot x\\\dot y\end{bmatrix}=J\begin{bmatrix}\dot a\\\dot b\end{bmatrix}
$$

As três cenas estão em [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4), em **00:15**, **00:30** e **00:45**.

## Na mão, com o braço em L

Elos de 1 m, ombro a 0°, cotovelo a 90°. O cotovelo está em (1, 0) e a ponta em (1, 1).

Primeira coluna: do ombro à ponta é (1, 1); girado de 90°, **(−1, 1)**. Segunda: do cotovelo à ponta é (0, 1); girado de 90°, **(−1, 0)**. Com taxas de 0,2 e −0,1 rad/s:

$$
0{,}2\,(-1,1)-0{,}1\,(-1,0)=(-0{,}1;\;0{,}2)\ \text{m/s}
$$

## A mesma coisa derivando

Quem prefere cálculo chega ao mesmo lugar. Derive a posição da ponta em relação a cada ângulo:

$$
J=\begin{bmatrix}\dfrac{\partial x}{\partial a}&\dfrac{\partial x}{\partial b}\\[2mm]\dfrac{\partial y}{\partial a}&\dfrac{\partial y}{\partial b}\end{bmatrix}
=\begin{bmatrix}-l_1\operatorname{sen}a-l_2\operatorname{sen}(a+b)&-l_2\operatorname{sen}(a+b)\\l_1\cos a+l_2\cos(a+b)&l_2\cos(a+b)\end{bmatrix}
$$

A primeira coluna é $(-y,x)$, como no desenho. Dois caminhos, uma resposta.

## Como desconfiar do seu Jacobiano

Não confie na derivada que você fez às onze da noite. Mova as juntas um passinho para a frente e um para trás, use a cinemática direta e divida pelo tempo. Isso é uma **diferença finita**, e ela não sabe nada sobre a sua álgebra.

```python
import numpy as np

def ponta(q):
    a, b = q
    return np.array([np.cos(a) + np.cos(a + b), np.sin(a) + np.sin(a + b)])

def jacobiano(q):
    a, b = q
    coluna_ombro = [-np.sin(a) - np.sin(a + b), np.cos(a) + np.cos(a + b)]
    coluna_cotovelo = [-np.sin(a + b), np.cos(a + b)]
    return np.column_stack([coluna_ombro, coluna_cotovelo])

q = np.array([0.0, np.pi / 2])
taxas = np.array([0.2, -0.1])       # rad/s
h = 1e-5
medida = (ponta(q + h * taxas) - ponta(q - h * taxas)) / (2 * h)

print("J =\n", jacobiano(q).round(6))
print("pela fórmula:       ", (jacobiano(q) @ taxas).round(6), "m/s")
print("por diferença finita:", medida.round(6), "m/s")
print("colunas trocadas:   ", (jacobiano(q)[:, ::-1] @ taxas).round(6), "m/s")
```

Saída:

```
J =
 [[-1. -1.]
 [ 1.  0.]]
pela fórmula:        [-0.1  0.2] m/s
por diferença finita: [-0.1  0.2] m/s
colunas trocadas:    [-0.1 -0.1] m/s
```

A última linha mostra o erro mais comum: ombro e cotovelo trocados. O teste pega porque usamos taxas diferentes. Com 0,1 e 0,1, a troca passaria despercebida. Moral: teste com números assimétricos.

## O braço esticado perde uma direção

Estique o cotovelo, $a=b=0$. As colunas viram (0, 2) e (0, 1). As duas apontam para cima! Nenhuma combinação delas produz movimento para a direita. Dá para subir, dá para descer, e só.

![Com o joelho esticado, as setas das duas juntas ficam paralelas. A numeração na imagem é de uma edição anterior.](/midia/b26.png)

A cena está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **10:00**. O determinante mede exatamente isso: ele é zero quando as colunas são paralelas.

```python
import sympy as sp

a, b, l1, l2 = sp.symbols("a b l1 l2")
p = sp.Matrix([l1 * sp.cos(a) + l2 * sp.cos(a + b), l1 * sp.sin(a) + l2 * sp.sin(a + b)])
J = p.jacobian([a, b])
print(sp.trigsimp(J.det()))
```

Saída:

```
l1*l2*sin(b)
```

O ombro não aparece: girar o braço inteiro não cria nem resolve singularidade. Só o cotovelo importa, e o determinante zera em $b=0$ (esticado) e $b=180°$ (dobrado por completo).

## Uma elipse diz tudo

Dê às juntas todas as taxas possíveis com $\dot a^2+\dot b^2=1$, um círculo. O Jacobiano transforma esse círculo em uma **elipse** de velocidades da ponta. Elipse gorda: o braço se mexe bem para todo lado. Elipse magra: há uma direção ruim. Elipse achatada em um risco: singularidade.

![As setas são as duas colunas; o contorno verde reúne todas as velocidades possíveis com taxas de tamanho 1.](/midia/elipses-de-velocidade.png)

Os semieixos são os **valores singulares** de $J$. O menor deles, $\sigma_{\min}$, diz quanto a ponta anda, na pior direção, para cada rad/s das juntas.

![A elipse fecha conforme a perna estica. A numeração na imagem é de uma edição anterior.](/midia/a12.png)

Para ver a elipse se fechando, abra [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4) em **01:00** ou [Movimento.mp4](/midia/movimento.mp4) em **00:15**.

![Colunas e elipse na mesma cena: o determinante aparece no rodapé. A numeração na imagem é de uma edição anterior.](/midia/experimento-2.png)

Estique o cotovelo devagar e fique de olho na elipse:

<cena-3d nome="elipse-do-jacobiano"></cena-3d>

## O que acontece se você insistir

Peça 1 m/s para a direita com o braço quase esticado. Inverter o Jacobiano dá as taxas das juntas, mas divide por $\sigma_{\min}$, que está indo a zero. As taxas explodem.

O remédio é aceitar um pouco de erro. Em vez de exigir a velocidade exata $v_d$, minimize duas coisas ao mesmo tempo, o erro e o esforço:

$$
\|J\dot q-v_d\|^2+\lambda^2\|\dot q\|^2
$$

$\dot q$ é o vetor das duas taxas e $\lambda$ diz quanto o esforço incomoda. Derive em relação a $\dot q$ e iguale a zero: $2J^T(J\dot q-v_d)+2\lambda^2\dot q=0$. Rearrumando:

$$
(J^TJ+\lambda^2I)\,\dot q=J^Tv_d
$$

Esse método se chama **mínimos quadrados amortecidos**. Em cada direção da elipse, o ganho $1/\sigma$ vira $\sigma/(\sigma^2+\lambda^2)$. Com $\sigma$ grande, quase nada muda. Com $\sigma$ perto de zero, em vez de explodir, ele desliga.

![A seta cheia é o pedido; a laranja é o que o método amortecido entrega. A numeração na imagem é de uma edição anterior.](/midia/a13.png)

```python
pedido = np.array([1.0, 0.0])       # 1 m/s para a direita
lam = 0.2

print("   b     sigma mín   taxas livres   taxas amortecidas   erro amortecido")
for b in (1, 0.3, 0.03, 0.003, 0):
    J = jacobiano([-b / 2, b])
    livres = np.linalg.pinv(J) @ pedido
    amortecidas = np.linalg.solve(J.T @ J + lam**2 * np.eye(2), J.T @ pedido)
    sigma = np.linalg.svd(J)[1][-1]
    erro = np.linalg.norm(J @ amortecidas - pedido)
    print(f"{b:6}   {sigma:8.4f}   {np.linalg.norm(livres):10.2f}   {np.linalg.norm(amortecidas):14.3f}   {erro:16.4f}")
```

Saída, com o tamanho do vetor das duas taxas em rad/s e o erro em m/s:

```
   b     sigma mín   taxas livres   taxas amortecidas   erro amortecido
     1     0.4261         2.33            1.911             0.1793
   0.3     0.1336         7.48            2.308             0.6911
  0.03     0.0134        74.54            0.334             0.9955
 0.003     0.0013       745.36            0.034             1.0000
     0     0.0000         0.00            0.000             1.0000
```

Com 0,003 rad de dobra, a inversa pura pede 745 rad/s, juntando as duas juntas por Pitágoras. Só o cotovelo leva 667 rad/s, mais de 6.000 rpm. O amortecimento limita as taxas, mas olhe a última coluna: a ponta praticamente não obedece. Ele protege o motor; não devolve a direção que a geometria tirou.

Na última linha, a pseudoinversa (`pinv`) responde zero. Ela reconhece que aquela direção não existe e desiste. Um passo antes, com $b$ = 0,003, ela não desistiu. É essa vizinhança que quebra robôs.

**Mude e preveja:** troque o pedido por (0, 1), para cima. As taxas ainda explodem perto de $b=0$?

<details>

<summary>O que aconteceu aqui</summary>

Não. A maior taxa livre fica entre 0,45 e 0,57 rad/s em todas as linhas, até com $b=0$.

O braço esticado só perde uma direção, a do próprio comprimento. Para cima ele continua andando muito bem.

</details>

## Um Jacobiano, três sotaques

Pode pular na primeira leitura e voltar depois de [Rotações em 3D](/bracos/rotacoes-3d/). Aqui a velocidade angular $\omega$ vira um vetor: a direção é o eixo do giro e o tamanho são os rad/s.

Quando for ler sobre braços em 3D, você vai encontrar três versões. Todas descrevem o mesmo movimento; muda quem conta a história.

O **geométrico** dá a velocidade da ponta e a velocidade angular, nos eixos do chão. Para uma junta que gira em torno do eixo $z_i$, passando pelo ponto $o_i$, a coluna é

$$
\begin{bmatrix}z_i\times(p-o_i)\\z_i\end{bmatrix}
$$

É o nosso "raio girado de 90°", agora com produto vetorial.

![No espaço: a seta de velocidade é perpendicular ao eixo da junta e ao raio. A numeração na imagem é de uma edição anterior.](/midia/a15.png)

A cena está em [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4), em **01:45**.

O **corporal** dá a velocidade da ponta nos eixos da ferramenta: é o que sente um sensor preso na garra. O **espacial** dá a velocidade do ponto do corpo rígido, estendido na imaginação, que está passando pela origem do mundo. Esse último é estranho, mas facilita contas: para recuperar a ponta, some $\omega\times p$.

```python
q = np.array([0.45, -0.90])
taxas = np.array([0.4, -0.25])
z = np.array([0.0, 0.0, 1.0])
ombro = np.zeros(3)
cotovelo = np.array([np.cos(q[0]), np.sin(q[0]), 0.0])
p = np.append(ponta(q), 0.0)

geometrico = np.column_stack([np.append(np.cross(z, p - o), z) for o in (ombro, cotovelo)])
espacial = np.column_stack([np.append(-np.cross(z, o), z) for o in (ombro, cotovelo)])

velocidade = (geometrico @ taxas)[:3]
giro = (geometrico @ taxas)[3:]
v_origem = (espacial @ taxas)[:3]
c, s = np.cos(q.sum()), np.sin(q.sum())
R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

print("geométrico, ponta nos eixos do chão:      ", velocidade.round(4))
print("corporal, ponta nos eixos da ferramenta:  ", (R.T @ velocidade).round(4))
print("espacial, corpo estendido passando na origem:", v_origem.round(4))
print("espacial + ω × p recupera a ponta:         ", (v_origem + np.cross(giro, p)).round(4))
```

Saída:

```
geométrico, ponta nos eixos do chão:       [-0.1087  0.4952  0.    ]
corporal, ponta nos eixos da ferramenta:   [-0.3133  0.3986  0.    ]
espacial, corpo estendido passando na origem: [-0.1087  0.2251  0.    ]
espacial + ω × p recupera a ponta:          [-0.1087  0.4952  0.    ]
```

Se duas bibliotecas derem Jacobianos diferentes para o mesmo braço, desconfie do sotaque antes de desconfiar do código. Confira também a ordem: algumas põem a parte angular primeiro.

Existe ainda o **analítico**, que deriva ângulos de Euler em vez de dar a velocidade angular física. Ele aparece com [as rotações em 3D](/bracos/rotacoes-3d/).

## Onde isso falha

O Jacobiano vale para **esta** postura e **este** instante. Meio segundo depois, com outros ângulos, é outra matriz. Usá-lo para um deslocamento grande equivale a seguir a tangente achando que é a curva. Recalcule a cada passo.

## Treino rápido

1. Elos de 1 m, a = b = 0. Quais as colunas do Jacobiano?
2. Elos de 1 m e cotovelo a 90°. Quanto vale o determinante?
3. a = 40° e b = 0. O braço está singular?
4. A ponta está a 0,6 m do ombro, que gira a 0,5 rad/s. Qual a velocidade dela?
5. O amortecimento devolve a direção perdida?

<details>

<summary>Respostas do treino</summary>

1. (0, 2) e (0, 1), as duas para cima.
2. sen 90° = 1.
3. Sim. Só o cotovelo importa, e ele está esticado.
4. 0,3 m/s, perpendicular à linha ombro–ponta.
5. Não. Ele só impede que os motores disparem.

</details>

## Exercícios

**1.** No braço em L (0° e 90°, elos de 1 m), quais taxas levam a ponta para cima a 0,1 m/s, sem andar de lado?

**2.** Perto do braço esticado, com $b$ pequeno na postura simétrica do teste ($a=-b/2$), as taxas livres têm tamanho aproximado $\sqrt5/b$. Seu motor chega a 10 rad/s. Até que dobra dá para confiar na inversa pura a 1 m/s?

**3.** Com $\lambda$ = 0,2, compare o ganho amortecido para $\sigma$ = 1, 0,2 e 0,01.

**4.** Mostre no papel que $\det J=l_1l_2\operatorname{sen}b$.

**5.** O braço esticado está singular para velocidade. Ele também fica sem inércia? (Pense antes de abrir.)

<details>

<summary>Resposta 1</summary>

Combine as colunas: ȧ(−1, 1) + ḃ(−1, 0) = (0; 0,1). A segunda linha dá ȧ = **0,1 rad/s** e a primeira, ḃ = **−0,1 rad/s**.

</details>

<details>

<summary>Resposta 2</summary>

√5/β = 10 dá β ≈ 0,22 rad, uns **13°**. Como as duas taxas dividem esse tamanho, na prática cada motor recebe um pouco menos; trate como margem.

</details>

<details>

<summary>Resposta 3</summary>

σ/(σ² + 0,04): **0,96**, **2,5** e **0,25**. Sem amortecimento seriam 1, 5 e 100. O ganho máximo é 1/(2λ), em σ = λ.

</details>

<details>

<summary>Resposta 4</summary>

Multiplicando em cruz, os termos com l₂² se cancelam. Sobra l₁l₂[sen(a+b) cos a − cos(a+b) sen a], que é o seno da diferença: l₁l₂ sen b.

</details>

<details>

<summary>Resposta 5</summary>

Não. As massas continuam lá e a matriz de massa continua invertível. Perder uma direção na ponta é problema de geometria, não de dinâmica. A comparação está em [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/).

</details>

As contas simbólicas também estão em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [4.6 · Rotações em 3D](/bracos/rotacoes-3d/)
