---
title: "2.11 · Equações de movimento: Newton e Lagrange"
description: "Um peso de 2 kg pende de um fio, e o fio puxa um carrinho de 3 kg. Com que força? \"19,6 N, o peso dele\", quase todo mundo responde. Se fosse, ele não cairia."
---

Um peso de 2 kg pende de um fio, e o fio puxa um carrinho de 3 kg. Com que força? "19,6 N, o peso dele", quase todo mundo responde. Se fosse, a força para cima empataria com a gravidade, e o peso não cairia.

A resposta certa sai de uma **equação de movimento**. E há dois jeitos de chegar nela. Newton pergunta "quem empurra quem?". Lagrange pergunta "quanta energia tem?". Aqui a gente resolve os **mesmos** problemas dos dois jeitos, um ao lado do outro, até você saber qual pegar.

**Antes de começar:** [leis de Newton](/fisica/leis-de-newton/), [energia](/fisica/energia-e-impulso/), [estado](/fisica/estado/) e [derivada parcial](/matematica/varias-variaveis/).

## O que é uma equação de movimento?

É uma regra que responde: **do jeito que o sistema está agora, qual é a aceleração?**

Para uma bola solta, $\ddot y=-9{,}81$ m/s², e só. Para uma mola, $\ddot x=-\frac km x$: a aceleração depende de onde a massa está. (Dois pontos em cima da letra querem dizer aceleração; um ponto, velocidade.)

Por que tanto interesse na aceleração? Porque com ela o computador faz o resto: soma aceleração e acha velocidade, soma velocidade e acha posição. Foi o que você fez em [Simulação numérica](/fisica/simulacao-numerica/). Todo simulador de robô, do nosso ao MuJoCo, é isto: uma equação de movimento e um laço.

Então o trabalho difícil é um só: **achar a equação**.

## O jeito de Newton

1. **Separe** os corpos. Corte os fios e as juntas com uma tesoura imaginária.
2. **Desenhe** as forças em cada um. Todo fio cortado vira uma força.
3. **Escreva** força = massa × aceleração, corpo por corpo.
4. **Ligue** os corpos: o fio não estica, então os dois andam juntos.
5. **Elimine** as forças que você não conhece.

No carrinho com o peso pendurado, a mesa é lisa e a polia é leve. Chame de $S$ a tração no fio e de $a$ a aceleração. O fio não estica, então $a$ é a mesma para os dois.

| Corpo | Forças | Newton |
| --- | --- | --- |
| carrinho, 3 kg | $S$ para a frente | $3a=S$ |
| peso, 2 kg | 19,62 N para baixo, $S$ para cima | $2a=19{,}62-S$ |

Some as duas linhas. O $S$ aparece com sinais contrários e some: $5a=19{,}62$, ou $a=3{,}92$ m/s². Volte na primeira: $S=3\times3{,}92=11{,}8$ N.

A tração é bem menor que o peso. Os 7,8 N que sobram são o que faz o peso cair.

```python
import numpy as np

M, m, g = 3.0, 2.0, 9.81                   # carrinho e peso (kg), gravidade (m/s²)

# Incógnitas: aceleração a e tração S
#   carrinho:  M a - S = 0
#   peso:      m a + S = m g
matriz = np.array([[M, -1.0], [m, 1.0]])
a, S = np.linalg.solve(matriz, [0.0, m * g])
print(f"aceleração {a:.2f} m/s², tração {S:.2f} N, peso pendurado {m * g:.2f} N")
```

```text
aceleração 3.92 m/s², tração 11.77 N, peso pendurado 19.62 N
```

<cena-3d nome="carrinho-e-peso"></cena-3d>

Com letras, a mesma conta dá $a=\dfrac{m\,g}{M+m}$, com $M$ do carrinho e $m$ do peso. Leia: só o peso pendurado puxa, mas os dois têm de ser acelerados.

## E se a gente derivasse a energia?

Olhe o problema de novo sem cortar fio nenhum. O conjunto troca altura por velocidade. Se ele andou $x$:

- energia de movimento: $\tfrac12(3+2)\,v^2=2{,}5\,v^2$, porque os dois andam à mesma velocidade;
- energia de altura: $-19{,}62\,x$, porque o peso desceu $x$.

Sem atrito, a soma $E=2{,}5v^2-19{,}62x$ não muda. Se não muda, a derivada dela é zero. Lembre que a derivada de $v$ é $a$ e a de $x$ é $v$:

$$
5\,v\,a-19{,}62\,v=0\quad\Longrightarrow\quad a=\frac{19{,}62}{5}=3{,}92\ \text{m/s²}
$$

A mesma resposta, e a tração **nem apareceu**. Ela puxa um corpo e segura o outro na mesma medida: no total, não põe nem tira energia.

O truque tem um limite. Ele dá **uma** equação. Se o sistema se mexe de dois jeitos independentes, como um braço de duas juntas, precisamos de duas. É aí que entra Lagrange.

## O jeito de Lagrange

1. **Escolha as coordenadas**: o menor grupo de números que diz onde tudo está. Aqui basta $x$.
2. **Escreva a energia cinética** $T$, a do movimento.
3. **Escreva a energia potencial** $V$, a guardada em altura ou em mola.
4. **Faça** $L=T-V$. É menos mesmo.
5. **Para cada coordenada**, faça três contas:

| Conta | O que fazer | No carrinho |
| --- | --- | --- |
| A | derive $L$ na velocidade, com a posição congelada | $5v$ |
| B | derive o resultado no tempo | $5a$ |
| C | derive $L$ na posição, com a velocidade congelada | $19{,}62$ |

A equação é $B-C=0$. No carrinho, $L=2{,}5v^2+19{,}62x$, e sai $5a-19{,}62=0$. De novo.

Nos livros, as três contas vêm em uma linha só, com $q$ no lugar da coordenada:

$$
\underbrace{\frac{d}{dt}\,\overbrace{\frac{\partial L}{\partial\dot q}}^{A}}_{B}-\underbrace{\frac{\partial L}{\partial q}}_{C}=0
$$

$B$ é "quanto o movimento está mudando", e $C$ é "quem está puxando". É a segunda lei de Newton com outra roupa. Por que a roupa serve sempre, está em [Lagrange: a dinâmica pela energia](/bracos/lagrange/), na Parte 4. Por enquanto, use e confira.

## O pêndulo, dos dois jeitos

Uma bola de massa $m$ na ponta de uma haste leve de comprimento $\ell$. O ângulo $\theta$ é zero quando ela está pendurada, parada.

### Com Newton

Duas forças: a gravidade, para baixo, e a tração $S$, ao longo da haste. Separe em duas direções:

- **ao longo da haste**, a tração segura a bola e ainda a faz virar no círculo: $S-mg\cos\theta=m\ell\dot\theta^2$;
- **ao longo do arco**, só a gravidade tem uma parte: $m\ell\ddot\theta=-mg\operatorname{sen}\theta$.

O termo $m\ell\dot\theta^2$ é a força para dentro que todo giro pede. Você sente isso quando o carro faz a curva.

A segunda linha é a equação de movimento. A primeira serve para saber se a haste aguenta. Com 2 kg e 1 m, soltando de 60°, a tração começa em 9,8 N e passa por baixo com 39,2 N, o dobro do peso.

### Com Lagrange

A velocidade da bola é $\ell\dot\theta$, e a altura, em relação ao pino, é $-\ell\cos\theta$:

$$
L=\tfrac12m\ell^2\dot\theta^2+mg\ell\cos\theta
$$

- A: $m\ell^2\dot\theta$
- B: $m\ell^2\ddot\theta$
- C: $-mg\ell\operatorname{sen}\theta$

$B-C=0$ dá $m\ell^2\ddot\theta+mg\ell\operatorname{sen}\theta=0$. Divida por $m\ell^2$ e compare:

$$
\ddot\theta=-\frac g\ell\operatorname{sen}\theta
$$

Igual. E a tração sumiu outra vez. Por quê? Olhe as setas:

<cena-3d nome="haste-que-nao-trabalha"></cena-3d>

Força só muda a energia quando empurra **na direção** em que a coisa anda. A tração é sempre perpendicular ao movimento. Ela trabalha muito, no sentido comum da palavra, e zero no sentido da física.

:::tip[A regra para guardar]
Força que só **segura** (haste, fio, junta, chão sem escorregar) aparece em Newton e some em Lagrange.
:::

## Quando Lagrange ganha de lavada

Troque a haste por uma mola. Agora a bola balança **e** quica. É o começo da perna de um robô que salta. São duas coordenadas: o comprimento $r$ e o ângulo $\theta$.

**Energia cinética.** A bola tem duas velocidades perpendiculares: $\dot r$, ao longo da mola, e $r\dot\theta$, ao longo do arco.

$$
T=\tfrac12m\left(\dot r^2+r^2\dot\theta^2\right)
$$

**Energia potencial.** Altura mais mola. O comprimento da mola solta é $r_0$ e a rigidez é $k$:

$$
V=-mgr\cos\theta+\tfrac12k(r-r_0)^2
$$

Agora as três contas, uma vez para cada coordenada:

| | Para $r$ | Para $\theta$ |
| --- | --- | --- |
| A | $m\dot r$ | $mr^2\dot\theta$ |
| B | $m\ddot r$ | $mr^2\ddot\theta+2mr\dot r\dot\theta$ |
| C | $mr\dot\theta^2+mg\cos\theta-k(r-r_0)$ | $-mgr\operatorname{sen}\theta$ |

Cuidado com o B da direita. $r^2$ e $\dot\theta$ mudam **os dois**, então vale a [regra do produto](/matematica/regras-de-derivacao/). É o erro mais comum de todos.

$B-C=0$, dividido por $m$ (e por $r^2$ na segunda):

$$
\ddot r=r\dot\theta^2+g\cos\theta-\frac km(r-r_0),\qquad
\ddot\theta=-\frac{g\operatorname{sen}\theta+2\dot r\dot\theta}{r}
$$

Apareceram dois termos que ninguém convidou, e os dois têm nome:

- $r\dot\theta^2$, o **centrífugo**: girar estica a mola;
- $2\dot r\dot\theta$, o **de Coriolis**: encolher enquanto gira acelera o giro. É a patinadora que fecha os braços.

Com Newton, você precisaria deduzir os dois na mão, com vetores que giram. Aqui eles caíram da regra do produto.

O SymPy faz a parte chata:

```python
import sympy as sp

t = sp.symbols("t")
m, M, g, k, l, r0 = sp.symbols("m M g k ell r_0", positive=True)

def lagrange(T, V, q):
    """d/dt(dL/dv) - dL/dq, com L = T - V."""
    L, v = T - V, q.diff(t)
    return sp.simplify(L.diff(v).diff(t) - L.diff(q))

x, theta, r = (sp.Function(nome)(t) for nome in ("x", "theta", "r"))

carrinho = lagrange((M + m) * x.diff(t)**2 / 2, -m * g * x, x)
pendulo = lagrange(m * l**2 * theta.diff(t)**2 / 2, -m * g * l * sp.cos(theta), theta)

T = m * (r.diff(t)**2 + r**2 * theta.diff(t)**2) / 2
V = -m * g * r * sp.cos(theta) + k * (r - r0)**2 / 2
mola_r, mola_theta = lagrange(T, V, r), lagrange(T, V, theta)

for nome, equacao, q in [("carrinho", carrinho, x), ("pêndulo", pendulo, theta),
                         ("mola, r", mola_r, r), ("mola, theta", mola_theta, theta)]:
    print(f"{nome}: {sp.expand(sp.solve(equacao, q.diff(t, 2))[0])}")
```

```text
carrinho: g*m/(M + m)
pêndulo: -g*sin(theta(t))/ell
mola, r: g*cos(theta(t)) + k*r_0/m - k*r(t)/m + r(t)*Derivative(theta(t), t)**2
mola, theta: -g*sin(theta(t))/r(t) - 2*Derivative(r(t), t)*Derivative(theta(t), t)/r(t)
```

## Newton confere Lagrange

E se eu errei um sinal? Faça os dois programas brigarem. Em $x$ e $z$, Newton é fácil para esta bola: a mola puxa para o pino, a gravidade puxa para baixo. As coordenadas são outras, as contas são outras, e a física tem de ser a mesma.

```python
import numpy as np
from scipy.integrate import solve_ivp

m, k, r0, g = 1.0, 40.0, 1.0, 9.81         # kg, N/m, m, m/s²

def newton(t, estado):
    """Forças em x e z. A mola puxa na direção do pino."""
    x, z, vx, vz = estado
    r = np.hypot(x, z)
    puxao = k * (r - r0)
    return [vx, vz, -puxao * x / r / m, -puxao * z / r / m - g]

def lagrange(t, estado, com_giro=True):
    """As duas equações que saíram da energia."""
    r, theta, dr, dtheta = estado
    centrifugo = r * dtheta**2 if com_giro else 0
    coriolis = 2 * dr * dtheta if com_giro else 0
    return [dr, dtheta, centrifugo + g * np.cos(theta) - k / m * (r - r0),
            -(g * np.sin(theta) + coriolis) / r]

def energia(r, theta, dr, dtheta):
    return m * (dr**2 + (r * dtheta)**2) / 2 - m * g * r * np.cos(theta) + k * (r - r0)**2 / 2

r, theta = 1.2, np.radians(50)             # solta parado
tempo = np.linspace(0, 10, 2001)
ajuste = dict(t_eval=tempo, rtol=1e-10, atol=1e-12)
xz = solve_ivp(newton, (0, 10), [r * np.sin(theta), -r * np.cos(theta), 0, 0], **ajuste).y
polar = solve_ivp(lagrange, (0, 10), [r, theta, 0, 0], **ajuste).y
distancia = np.hypot(xz[0] - polar[0] * np.sin(polar[1]), xz[1] + polar[0] * np.cos(polar[1]))
print(f"maior distância entre Newton e Lagrange em 10 s: {distancia.max():.1e} m")

sem = solve_ivp(lagrange, (0, 10), [r, theta, 0, 0], args=(False,), **ajuste).y
for nome, y in [("completa", polar), ("sem os termos de giro", sem)]:
    E = energia(*y)
    print(f"{nome}: energia de {E.min():.2f} a {E.max():.2f} J")
```

```text
maior distância entre Newton e Lagrange em 10 s: 1.4e-09 m
completa: energia de -6.77 a -6.77 J
sem os termos de giro: energia de -6.84 a 92.67 J
```

Um milionésimo de milímetro depois de dez segundos. Dois caminhos que não se conhecem chegaram ao mesmo lugar.

A última linha é o que acontece quando alguém "simplifica" e joga fora os termos de giro. O programa roda feliz, sem erro nenhum, e a energia sai do nada: começa em −6,8 J e chega a 92,7 J.

<cena-3d nome="pendulo-de-mola"></cena-3d>

**Experimento.** Na cena, tire os termos e solte de 5°. A barra quase não sai do lugar. Por quê?

<details>
<summary>O que está acontecendo</summary>

De 5° o giro é lento, e os dois termos têm velocidade **vezes** velocidade: um número pequeno vezes outro pequeno. É por isso que a versão linear, perto do equilíbrio, pode esquecê-los. Longe dele, não.

</details>

## E o motor? E o atrito?

Motor põe energia, atrito tira. Nenhum dos dois cabe em $V$. Eles entram do lado direito, no lugar do zero:

$$
B-C=Q
$$

$Q$ é a força ou o torque que age **naquela** coordenada. Se a coordenada é um ângulo, $Q$ é torque. Ponha um motor $\tau$ e um atrito $b$ no pino do pêndulo:

$$
m\ell^2\ddot\theta+mg\ell\operatorname{sen}\theta=\tau-b\dot\theta
$$

Esta é a equação da junta de um robô. Da esquerda para a direita: inércia, gravidade, motor, atrito.

**Na mão.** Um braço leva 2 kg a 0,5 m do motor. Parado na horizontal, $\ddot\theta=\dot\theta=0$ e $\operatorname{sen}90^\circ=1$. O motor precisa de $2\times9{,}81\times0{,}5=9{,}81$ N·m só para não cair.

## Qual dos dois eu uso?

| Você quer | Use |
| --- | --- |
| saber se o fio, a haste ou o parafuso aguenta | Newton |
| saber se a roda vai patinar | Newton |
| a equação para simular ou controlar | Lagrange |
| um corpo só, forças conhecidas | Newton |
| várias peças ligadas por juntas | Lagrange |
| confiar no resultado | os dois |

Três testes que pegam quase todo erro:

1. **Unidade.** Coordenada em metros pede equação em N; em radianos, N·m.
2. **Caso bobo.** Zere o que complica. Sem peso pendurado, $m=0$, o carrinho não acelera. Confere?
3. **Energia.** Sem motor nem atrito, simule e olhe se ela fica parada.

## Onde isso falha

- **Coordenada a mais.** Se a roda não patina, $x$ e o ângulo dela não são independentes. Escolha um só.
- **Velocidade medida do lugar errado.** A energia cinética usa a velocidade em relação ao **chão**, e não ao carrinho que está andando.
- **Ângulo com o zero trocado.** Da vertical de baixo, $V=-mg\ell\cos\theta$. Da vertical de cima, o sinal vira. Desenhe antes.
- **Corpo com tamanho.** Uma barra que gira também guarda $\tfrac12I\dot\theta^2$. A bolinha não tem isso.

## Treino rápido

1. No carrinho com o peso, troque o carrinho por um de 8 kg. Qual é a aceleração?
2. Quantas coordenadas precisa um braço de três juntas, com a base presa?
3. $L=\tfrac12\cdot4\,\dot x^2-\tfrac12\cdot100\,x^2$. Qual é a equação de movimento?
4. A normal do chão aparece na equação de Lagrange de um carrinho em piso plano?
5. Sua simulação sem atrito ganha energia aos poucos. Quais são os dois suspeitos?

<details>
<summary>Respostas do treino</summary>

1. $19{,}62/10=1{,}96$ m/s²
2. Três, um ângulo por junta
3. $4\ddot x+100x=0$, ou $\ddot x=-25x$
4. Não. Ela só segura: é perpendicular ao movimento
5. Um termo errado na equação, ou o passo de tempo grande demais

</details>

## Exercícios

**1.** No carrinho de 3 kg com o peso de 2 kg, a mesa agora freia o carrinho com $b\,v$, e $b=4$ N·s/m. Escreva a equação e ache a velocidade final.

<details>
<summary>Resposta 1</summary>

O freio tira energia e entra em $Q=-bv$: $5a-19{,}62=-4v$. Na velocidade final, $a=0$ e $v=19{,}62/4=4{,}9$ m/s.

</details>

**2.** Pendure a bola na mola e deixe parar. Use a equação de $r$ para achar o comprimento. São 1 kg, 40 N/m e 1 m de mola solta.

<details>
<summary>Resposta 2</summary>

Parada e na vertical, $\dot\theta=0$, $\cos\theta=1$ e $\ddot r=0$: $9{,}81=40\,(r-1)$. Sai $r=1{,}245$ m.

</details>

**3.** Um colega chegou em $\ddot\theta=+\frac g\ell\operatorname{sen}\theta$ para o pêndulo pendurado. Sem refazer a conta, como você sabe que está errado? Que sistema tem essa equação?

<details>
<summary>Resposta 3</summary>

Com $\theta$ um pouco positivo, a aceleração seria positiva, e a bola se afastaria do repouso. Pêndulo pendurado volta. Essa é a equação do pêndulo de **cabeça para baixo**, com o ângulo medido da vertical de cima. Ele errou o sinal de $V$ ou o zero do ângulo.

</details>

**4.** Uma roda de massa $m$, raio $r$ e inércia $I$ rola sem patinar em piso plano, com um motor de torque $\tau$ na roda. Ache a equação por Lagrange, com a coordenada $x$.

<details>
<summary>Resposta 4</summary>

O giro é $\dot x/r$, então $T=\tfrac12\left(m+I/r^2\right)\dot x^2$ e $V=0$. Para um passinho $\Delta x$, a roda gira $\Delta x/r$ e o motor faz $\tau\,\Delta x/r$ de trabalho: $Q=\tau/r$. Sai $(m+I/r^2)\,\ddot x=\tau/r$. A inércia virou massa extra. Você vai reencontrar esta conta, por Newton, em [Como modelar](/fisica/como-modelar/).

</details>

**5.** No programa, troque a mola de 40 por 4000 N/m. A trajetória fica parecida com a de quem? E o que acontece com o tempo de cálculo?

<details>
<summary>Resposta 5</summary>

Parecida com a do pêndulo de haste, porque a mola quase não estica. O programa fica bem mais lento: a mola dura vibra rápido, e o integrador precisa de passos minúsculos. É por isso que, para uma peça rígida, vale mais a pena eliminar a coordenada do que fingir uma mola muito dura.

</details>

**Próximo:** [2.12 · Quadrotor por etapas: Newton e Lagrange](/fisica/quadrotor-por-etapas/)
