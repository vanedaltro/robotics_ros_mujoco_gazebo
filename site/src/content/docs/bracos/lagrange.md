---
title: "4.9 · Lagrange: a dinâmica pela energia"
description: "Equilibre uma vassoura na palma da mão. Quando ela tomba, a mão sente um empurrão para o lado contrário. Para achar as equações disso com Newton, você precisa das…"
---

Equilibre uma vassoura na palma da mão. Quando ela tomba, a mão sente um empurrão para o lado contrário. Para achar as equações disso com Newton, você precisa das forças que a mão e a vassoura trocam a cada instante. Só que ninguém sabe quanto elas valem antes de resolver o problema.

**Dá para achar a equação de movimento sem calcular essas forças internas?** Dá. Em vez de perguntar "quem empurra quem?", a receita de Lagrange pergunta "quanta energia tem?". Escreva a energia, derive, pronto. As forças que só seguram as peças juntas nem aparecem.

Se você passou por [Equações de movimento](/fisica/equacoes-de-movimento/), já usou a receita. As três primeiras contas são aquecimento. O que entra de novo é o **porquê** de ela funcionar, o carrinho com haste, que é o avô do R180, e o caminho mais econômico.

**Antes de começar:** [equações de movimento](/fisica/equacoes-de-movimento/), [regras de derivação](/matematica/regras-de-derivacao/), [derivada parcial](/matematica/varias-variaveis/), [energia](/fisica/energia-e-impulso/) e [inércia de rotação](/fisica/rotacao-e-torque/).

![Os quatro sistemas e o que medimos em cada um. Repare: o ângulo do pêndulo parte da vertical de baixo; o do carrinho, da vertical de cima.](/midia/quatro-sistemas.png)

## A receita, antes da explicação

1. **Escolha as coordenadas**: os números que, sozinhos, dizem onde tudo está. Chamamos cada um de $q$, uma **coordenada generalizada**. Pode ser um comprimento ou um ângulo.
2. **Escreva a energia cinética** $T$, a do movimento.
3. **Escreva a energia potencial** $V$, a guardada na altura ou na mola.
4. **Monte o lagrangiano** $L=T-V$. É menos mesmo; daqui a pouco você vê por quê.
5. Para cada coordenada, faça

$$
\frac{d}{dt}\frac{\partial L}{\partial\dot q}-\frac{\partial L}{\partial q}=0
$$

O passo 5 assusta, mas são três operações em fila. Derive $L$ em relação à **velocidade**, tratando a posição como constante. Derive o resultado no **tempo**. Subtraia a derivada de $L$ em relação à **posição**, tratando a velocidade como constante.

Vamos ver se funciona onde já sabemos a resposta.

## Primeiro teste: uma bola no ar

A coordenada é a altura $y$, em metros. A bola tem massa $m$.

$$
T=\tfrac12m\dot y^2,\qquad V=mgy,\qquad L=\tfrac12m\dot y^2-mgy
$$

Agora as três operações:

* em relação à velocidade: $\partial L/\partial\dot y=m\dot y$ (o termo $mgy$ não tem $\dot y$ e some);
* no tempo: $m\ddot y$;
* em relação à posição: $\partial L/\partial y=-mg$.

Subtraindo: $m\ddot y-(-mg)=0$, ou $\ddot y=-g$. É a queda livre. Repare no primeiro item: $m\dot y$ é a quantidade de movimento. A receita está dizendo "a taxa de variação do momento é a força". É Newton de roupa nova.

## Segundo teste: um bloco na mola

A coordenada é o alongamento $x$, zero com a mola em repouso. A rigidez é $k$, em N/m. Não há atrito.

$$
L=\tfrac12m\dot x^2-\tfrac12kx^2
$$

Derivando na velocidade e no tempo, $m\ddot x$. Derivando na posição, $-kx$. Resultado: $m\ddot x+kx=0$. A mesma equação de [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/), sem desenhar força nenhuma.

Até aqui foi muito barulho para pouca novidade. O ganho aparece quando há uma haste.

## O pêndulo: a força que some

Uma massa $m$ pendurada em uma haste leve de comprimento $\ell$. O ângulo $\theta$ parte da **vertical de baixo**.

Por Newton, há duas forças: o peso, que conhecemos, e a tração da haste, que não. A tração vale o que for preciso para a haste não esticar. Soltando de 60°, ela vai de metade do peso, no início, ao dobro do peso, no ponto mais baixo. Você calcula tudo isso... para depois jogar fora, porque só queria o ângulo.

Por Lagrange, a massa anda em um arco com velocidade $\ell\dot\theta$ e está a uma altura $-\ell\cos\theta$ em relação ao pino:

$$
T=\tfrac12m\ell^2\dot\theta^2,\qquad V=-mg\ell\cos\theta,\qquad L=\tfrac12m\ell^2\dot\theta^2+mg\ell\cos\theta
$$

* na velocidade: $m\ell^2\dot\theta$;
* no tempo: $m\ell^2\ddot\theta$;
* na posição: $-mg\ell\operatorname{sen}\theta$, porque a derivada do cosseno é menos seno.

$$
m\ell^2\ddot\theta+mg\ell\operatorname{sen}\theta=0\quad\Longrightarrow\quad\ddot\theta=-\frac g\ell\operatorname{sen}\theta
$$

A tração não apareceu em momento algum. O sinal faz sentido: ângulo positivo, aceleração negativa, a massa volta. E agora $m\ell^2$ é a inércia de rotação e $-mg\ell\operatorname{sen}\theta$ é um **torque**. Como a coordenada é um ângulo, a equação saiu em N·m sozinha.

![Embaixo, o pêndulo está mais rápido e mais baixo: toda a energia é cinética. Nos extremos, ele para e volta. A numeração na imagem é de uma edição anterior.](/midia/b28.png)

Assista em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **10:48**.

A receita cabe em uma função curta. O SymPy faz as três derivadas:

```python
import sympy as sp

t = sp.symbols("t")
m, g, k, l, M, I = sp.symbols("m g k ell M I", positive=True)

def euler_lagrange(T, V, coordenada):
    """d/dt(dL/dv) - dL/dq, com L = T - V."""
    L = T - V
    velocidade = coordenada.diff(t)
    return sp.simplify(L.diff(velocidade).diff(t) - L.diff(coordenada))

y = sp.Function("y")(t)
bola = euler_lagrange(m * y.diff(t)**2 / 2, m * g * y, y)

x = sp.Function("x")(t)
mola = euler_lagrange(m * x.diff(t)**2 / 2, k * x**2 / 2, x)

theta = sp.Function("theta")(t)
pendulo = euler_lagrange(m * l**2 * theta.diff(t)**2 / 2, -m * g * l * sp.cos(theta), theta)

for nome, coordenada, equacao in [("bola", y, bola), ("mola", x, mola), ("pêndulo", theta, pendulo)]:
    aceleracao = sp.solve(equacao, coordenada.diff(t, 2))[0]
    print(f"{nome}: aceleração = {aceleracao}")
```

Saída:

```
bola: aceleração = -g
mola: aceleração = -k*x(t)/m
pêndulo: aceleração = -g*sin(theta(t))/ell
```

## Por que isso funciona?

Esta seção é a mais abstrata do capítulo. Na primeira leitura, leia os dois próximos parágrafos e pule para o carrinho com haste.

Calma, não é mágica. É a segunda lei de Newton olhada **só na direção em que o sistema pode se mexer**.

Se $\theta$ aumenta um tiquinho, a massa anda na direção $\partial\mathbf r/\partial\theta$, tangente ao arco. ($\mathbf r$ é a posição da massa.) A tração aponta ao longo da haste, perpendicular a isso. É o [trabalho virtual](/bracos/forca-nas-juntas/) do capítulo anterior: a tração não trabalha em nenhum movimento permitido. Então façamos três passos.

**Passo 1: projetar.** Newton diz $m\ddot{\mathbf r}=\mathbf F+\mathbf S$, com $\mathbf F$ as forças conhecidas e $\mathbf S$ a tração. Multiplique escalarmente pela direção permitida. A tração morre:

$$
m\ddot{\mathbf r}\cdot\frac{\partial\mathbf r}{\partial q}=\mathbf F\cdot\frac{\partial\mathbf r}{\partial q}+\underbrace{\mathbf S\cdot\frac{\partial\mathbf r}{\partial q}}_{0}
$$

**Passo 2: o lado direito é energia potencial.** Peso e mola são forças que apontam para onde $V$ diminui. Pela regra da cadeia, $\mathbf F\cdot\partial\mathbf r/\partial q=-\partial V/\partial q$. Olha ele aí: é deste sinal de menos que vem o menos de $T-V$.

**Passo 3: o lado esquerdo é energia cinética.** A regra do produto, lida de trás para a frente, dá

$$
m\ddot{\mathbf r}\cdot\frac{\partial\mathbf r}{\partial q}=\frac{d}{dt}\left(m\dot{\mathbf r}\cdot\frac{\partial\mathbf r}{\partial q}\right)-m\dot{\mathbf r}\cdot\frac{d}{dt}\frac{\partial\mathbf r}{\partial q}
$$

Faltam dois fatos sobre a velocidade $\dot{\mathbf r}=\frac{\partial\mathbf r}{\partial q}\dot q$. O primeiro: ela é proporcional a $\dot q$, então derivar em $\dot q$ devolve o fator, $\partial\dot{\mathbf r}/\partial\dot q=\partial\mathbf r/\partial q$. O segundo: derivar no tempo e na coordenada pode ser feito em qualquer ordem, $\frac{d}{dt}\frac{\partial\mathbf r}{\partial q}=\frac{\partial\dot{\mathbf r}}{\partial q}$.

Troque os dois na expressão. Como $T=\frac12m\,\dot{\mathbf r}\cdot\dot{\mathbf r}$, o primeiro termo vira $\frac{d}{dt}\frac{\partial T}{\partial\dot q}$ e o segundo, $\frac{\partial T}{\partial q}$. Juntando os passos:

$$
\frac{d}{dt}\frac{\partial T}{\partial\dot q}-\frac{\partial T}{\partial q}=-\frac{\partial V}{\partial q}
$$

Como $V$ não depende da velocidade, isso é exatamente a receita com $L=T-V$. Com várias massas, some todas; o argumento é o mesmo. Ele tem nome, **princípio de D'Alembert**.

## O carrinho com haste

Hora da vassoura. Um carrinho de massa $M$ corre em um trilho sem atrito. Em cima dele, em um pino, uma haste de massa $m$, com centro de massa a $\ell$ do pino e inércia $I$ em torno desse centro. São duas coordenadas: a posição $s$ do carrinho e o ângulo $\theta$ da haste, agora a partir da **vertical de cima**. É a mesma escolha do [R180](/r180/modelo/): zero significa em pé.

**Posições.** O centro da haste está em

$$
x_h=s+\ell\operatorname{sen}\theta,\qquad z_h=\ell\cos\theta
$$

**Velocidades.** Derive cada uma, com a regra da cadeia:

$$
\dot x_h=\dot s+\ell\cos\theta\,\dot\theta,\qquad \dot z_h=-\ell\operatorname{sen}\theta\,\dot\theta
$$

**Energia cinética.** Some os quadrados. Os termos com seno e cosseno ao quadrado se juntam em $\ell^2\dot\theta^2$, e sobra um termo cruzado:

$$
T=\tfrac12M\dot s^2+\tfrac12m\left(\dot s^2+2\ell\cos\theta\,\dot s\,\dot\theta+\ell^2\dot\theta^2\right)+\tfrac12I\dot\theta^2
$$

Esse $\dot s\,\dot\theta$ é o personagem principal. Ele diz que mexer o carrinho mexe a haste e vice-versa. O **acoplamento** nasce aí.

**Energia potencial.** Só a haste sobe e desce: $V=mg\ell\cos\theta$.

**Primeira coordenada,** $s$. Ela não aparece sozinha em $L$, então $\partial L/\partial s=0$. Na velocidade: $\partial L/\partial\dot s=(M+m)\dot s+m\ell\cos\theta\,\dot\theta$. Agora derive no tempo. O segundo termo é um produto de duas coisas que variam, $\cos\theta$ e $\dot\theta$. Esquecer a primeira é o erro campeão.

$$
(M+m)\ddot s+m\ell\cos\theta\,\ddot\theta-m\ell\operatorname{sen}\theta\,\dot\theta^2=0
$$

**Segunda coordenada,** $\theta$. O mesmo ritual. Dois termos em $\dot s\dot\theta\operatorname{sen}\theta$ aparecem com sinais opostos e se cancelam:

$$
m\ell\cos\theta\,\ddot s+(I+m\ell^2)\ddot\theta-mg\ell\operatorname{sen}\theta=0
$$

Se você errou uma conta dessas no papel, bem-vindo ao clube. Por isso existe o SymPy:

```python
s = sp.Function("s")(t)
x_haste = s + l * sp.sin(theta)
z_haste = l * sp.cos(theta)

T = M * s.diff(t)**2 / 2
T += m * (x_haste.diff(t)**2 + z_haste.diff(t)**2) / 2
T += I * theta.diff(t)**2 / 2
V = m * g * z_haste

linha_s = sp.expand(euler_lagrange(T, V, s))
linha_theta = sp.expand(euler_lagrange(T, V, theta))

esperada_s = (M + m) * s.diff(t, 2) + m * l * sp.cos(theta) * theta.diff(t, 2) - m * l * sp.sin(theta) * theta.diff(t)**2
esperada_theta = m * l * sp.cos(theta) * s.diff(t, 2) + (I + m * l**2) * theta.diff(t, 2) - m * g * l * sp.sin(theta)
print("carrinho confere:", sp.simplify(linha_s - esperada_s) == 0)
print("haste confere:   ", sp.simplify(linha_theta - esperada_theta) == 0)
```

Saída:

```
carrinho confere: True
haste confere:    True
```

## Soltando a haste

As duas acelerações aparecem nas duas equações. A cada instante, resolvemos um sistema 2×2. Carrinho e haste de 1 kg, haste uniforme de 1 m ($\ell$ = 0,5 m e $I=m\ell^2/3$), solta de 5°.

Antes de rodar, um palpite: ninguém empurra o conjunto na horizontal. Então o centro de massa não pode sair do lugar na horizontal. Se a haste cai para a direita, o carrinho tem de ir para a esquerda.

```python
import numpy as np
from scipy.integrate import solve_ivp

massa_carro, massa_haste, meia_haste, gravidade = 1.0, 1.0, 0.5, 9.81
inercia = massa_haste * meia_haste**2 / 3        # haste uniforme de 1 m, em torno do centro

def carrinho(t, estado, forca=0.0):
    s, theta, v, w = estado
    acopla = massa_haste * meia_haste * np.cos(theta)
    matriz = np.array([[massa_carro + massa_haste, acopla],
                       [acopla, inercia + massa_haste * meia_haste**2]])
    lado_direito = np.array([forca + massa_haste * meia_haste * np.sin(theta) * w**2,
                             massa_haste * gravidade * meia_haste * np.sin(theta)])
    aceleracoes = np.linalg.solve(matriz, lado_direito)
    return [v, w, aceleracoes[0], aceleracoes[1]]

def deitou(t, estado):
    return estado[1] - np.pi / 2
deitou.terminal = True

def energia(estado):
    s, theta, v, w = estado
    vx = v + meia_haste * np.cos(theta) * w
    vz = -meia_haste * np.sin(theta) * w
    cinetica = (massa_carro * v**2 + massa_haste * (vx**2 + vz**2) + inercia * w**2) / 2
    return cinetica + massa_haste * gravidade * meia_haste * np.cos(theta)

partida = [0, np.radians(5), 0, 0]
queda = solve_ivp(carrinho, (0, 3), partida, events=deitou, rtol=1e-10, atol=1e-12)
centro = (massa_carro * queda.y[0] + massa_haste * (queda.y[0] + meia_haste * np.sin(queda.y[1]))) / (massa_carro + massa_haste)
energias = energia(queda.y)

print(f"a haste deita em {queda.t[-1]:.2f} s, com o carrinho {100 * abs(queda.y[0, -1]):.1f} cm para trás")
print(f"variação da posição x do centro de massa: {np.ptp(centro):.1e} m")
print(f"variação da energia: {np.ptp(energias):.1e} J")
```

Saída:

```
a haste deita em 0.80 s, com o carrinho 22.8 cm para trás
variação da posição x do centro de massa: 6.9e-13 m
variação da energia: 2.9e-11 J
```

![A haste tomba para um lado, o carrinho recua para o outro e o centro de massa do conjunto desce em linha reta.](/midia/carrinho-tombando.gif)

<cena-3d nome="haste-derruba-carrinho"></cena-3d>

Palpite confirmado. Esses dois testes, centro de massa parado e energia constante, valem ouro. Um sinal trocado na equação quase sempre estraga pelo menos um deles.

**Mude e preveja:** faça o carrinho pesar 100 kg. Quanto ele recua? E o tempo de queda, aumenta ou diminui?

<details>

<summary>O que aconteceu aqui</summary>

Recua só 0,5 cm, contra 22,8 cm antes. E a queda demora mais: 0,95 s contra 0,80 s.

Com o carrinho leve, a base foge para trás e a haste gira em torno de um ponto mais perto do meio dela. Com ele pesado, a haste tem que girar em torno do pé, e isso é mais difícil.

</details>

## E o motor? E o atrito?

Nem toda força vem de uma energia guardada. Motor injeta, atrito gasta. Elas entram do lado direito, como **força generalizada** $Q$:

$$
\frac{d}{dt}\frac{\partial L}{\partial\dot q}-\frac{\partial L}{\partial q}=Q
$$

Para achar $Q$, pergunte: se eu mexer **só** esta coordenada um tiquinho, quanto trabalho a força faz? Uma força $F$ empurrando o carrinho faz $F\,\delta s$, então $Q_s=F$ e $Q_\theta=0$. Um torque de atrito no pino do pêndulo se opõe ao giro: $Q_\theta=-b\dot\theta$, com $b$ em N·m·s.

Uma roda motorizada é um exemplo curioso. Ela rola sem patinar, com raio $r$, massa $M$, inércia $J$ e um motor de torque $U$ apoiado em algo que não gira. Uma coordenada basta, $x$, porque o giro é $x/r$. Então $T=\frac12(M+J/r^2)\dot x^2$ e o trabalho do motor é $U\,\delta x/r$. Sai $(M+J/r^2)\ddot x=U/r$. A inércia da roda se disfarça de massa extra, e o atrito do chão nem precisou ser calculado.

No R180, o motor da roda fica preso no corpo. Quando empurra a roda para um lado, empurra o corpo para o outro. Se a roda avança $\delta x$ e o corpo inclina $\delta\theta$, o giro do motor é a diferença, e o trabalho fica $U(\delta x/r-\delta\theta)$. Leia os dois coeficientes: $Q_x=U/r$ e $Q_\theta=-U$. O menos é a reação no corpo, e é com ele que o robô se equilibra.

## Outro jeito de ver: o caminho econômico

Pode pular na primeira leitura. Nada no resto do curso depende da dedução, só da ideia.

Existe uma segunda leitura, bonita e um pouco misteriosa. Pegue uma trajetória inteira, do instante $t_0$ ao $t_1$, e some $L$ ao longo dela. Esse número é a **ação**, também escrita com $S$ (não é a tração da haste):

$$
S=\int_{t_0}^{t_1}(T-V)\,dt
$$

Jogue uma bola de 1 kg que volta à mão em 1 s. Compare o voo verdadeiro com voos inventados, que saem e chegam nos mesmos pontos, mas passam um pouco mais alto ou mais baixo no meio.

```python
duracao, impulso = 1.0, 9.81 / 2          # bola de 1 kg que sobe e volta à mão em 1 s
tempo = np.linspace(0, duracao, 2001)

def acao(desvio):
    altura = impulso * tempo - gravidade * tempo**2 / 2 + desvio * np.sin(np.pi * tempo)
    velocidade = impulso - gravidade * tempo + desvio * np.pi * np.cos(np.pi * tempo)
    return np.trapezoid(velocidade**2 / 2 - gravidade * altura, tempo)

for desvio in (-0.2, -0.1, 0.0, 0.1, 0.2):
    print(f"desvio {desvio:+.1f} m   ação {acao(desvio):.4f} J·s")
```

Saída:

```
desvio -0.2 m   ação -3.9111 J·s
desvio -0.1 m   ação -3.9852 J·s
desvio +0.0 m   ação -4.0098 J·s
desvio +0.1 m   ação -3.9852 J·s
desvio +0.2 m   ação -3.9111 J·s
```

![O voo verdadeiro fica no fundo da curva: um desvio pequeno quase não muda a ação.](/midia/acao-estacionaria.png)

O voo real está onde a curva é plana. A palavra técnica é **estacionária**. Aqui é um mínimo; em outros problemas pode ser um ponto de sela, então "ação mínima" é um apelido impreciso.

E de onde sai a equação? Chame de $\eta(t)$ um desvio qualquer que vale zero nas pontas e de $\varepsilon$ o tamanho dele. Para $q+\varepsilon\eta$, a derivada da ação em $\varepsilon=0$ é

$$
\int_{t_0}^{t_1}\left(\frac{\partial L}{\partial q}\eta+\frac{\partial L}{\partial\dot q}\dot\eta\right)dt
=\left[\frac{\partial L}{\partial\dot q}\eta\right]_{t_0}^{t_1}+\int_{t_0}^{t_1}\left(\frac{\partial L}{\partial q}-\frac{d}{dt}\frac{\partial L}{\partial\dot q}\right)\eta\,dt
$$

O segundo passo é uma [integração por partes](/matematica/integrais/). O colchete é zero, porque $\eta$ zera nas pontas. Para a integral ser zero com **qualquer** $\eta$, o que está entre parênteses tem de ser zero em todo instante. É a mesma equação. Este é o **princípio de Hamilton**, e a ideia de comparar trajetórias inteiras volta no controle ótimo.

## Newton ou Lagrange?

| | Newton | Lagrange |
|---|---|---|
| Começa por | forças em cada corpo | energia do conjunto |
| Forças de vínculo | calcula todas | não aparecem |
| Bom para | saber quanto a peça aguenta | achar a equação de movimento |
| Muitos corpos | muitas equações, simples | poucas equações, longas |

Não é torcida de futebol. Use um para conferir o outro. No [Newton–Euler](/bracos/newton-euler/) faremos exatamente isso.

## Onde isso falha

Quatro tropeços aparecem sempre. Medir velocidade em relação ao carrinho, e não ao chão: a energia cinética usa velocidade no referencial parado. Errar o zero do ângulo: da vertical de baixo $V=-mg\ell\cos\theta$, da de cima $V=+mg\ell\cos\theta$. Congelar o ângulo ao derivar no tempo. E esquecer $\frac12I\dot\theta^2$ em corpos com tamanho.

Há também um limite de verdade. As coordenadas precisam ser independentes. Uma base com rodas que não anda de lado tem uma restrição de **velocidade** que não elimina coordenada nenhuma. Aí a força do chão precisa voltar à equação, como em [Vínculos, reações e forças de contato](/bracos/vinculos/).

## Treino rápido

1. Só há energia cinética, ½mẋ². Qual a aceleração?
2. T = ẋ² e V = 8x². Qual a equação?
3. O ângulo do pêndulo parte da vertical de cima. Qual o sinal de V?
4. A tração da haste entra na equação do pêndulo?
5. Onde entra o torque de um motor?

<details>

<summary>Respostas do treino</summary>

1. Zero. Ninguém empurra.
2. 2ẍ + 16x = 0, ou ẍ = −8x.
3. Positivo: V = mgℓ cos θ.
4. Não. Ela não trabalha em nenhum movimento permitido.
5. Do lado direito, como força generalizada.

</details>

## Exercícios

**1.** Um bloco desce uma rampa de ângulo $\alpha$ sem atrito. Use a distância $x$ ao longo da rampa e ache a aceleração por Lagrange.

**2.** Duas massas, 3 kg e 2 kg, pendem dos dois lados de uma polia leve. Uma coordenada basta. Qual a aceleração?

**3.** Um disco uniforme ($I=\frac12mr^2$) desce rolando uma rampa de 30°. Qual a aceleração? Por que é menor que a do bloco?

**4.** Ponha atrito viscoso $b$ no pino do pêndulo. Escreva a equação e mostre que a energia só diminui.

**5.** No pêndulo, a tração é $S=mg\cos\theta+m\ell\dot\theta^2$. Soltando de 60°, use a energia para mostrar que ela chega ao dobro do peso embaixo.

**6.** Haste em pé e parada, carrinho e haste como no programa. Você empurra o carrinho com 1 N. Para que lado a haste começa a girar?

<details>

<summary>Resposta 1</summary>

T = mẋ²/2 e V = −mgx sen α, com x crescendo para baixo. Sai ẍ = **g sen α**. A normal nem apareceu.

</details>

<details>

<summary>Resposta 2</summary>

Se a de 3 kg desce x, a de 2 kg sobe x. T = (3 + 2)ẋ²/2 e V = −3gx + 2gx. Sai 5ẍ = g, ou **1,96 m/s²**. A tração do fio ficou de fora.

</details>

<details>

<summary>Resposta 3</summary>

O giro é ẋ/r, então T = ½mẋ² + ¼ mẋ² = ¾mẋ². Sai ẍ = (2/3)g sen 30° = **3,27 m/s²**, contra 4,91 do bloco. Parte da energia vai para o giro.

</details>

<details>

<summary>Resposta 4</summary>

Com Q = −bθ̇: mℓ²θ̈ + mgℓ sen θ = −bθ̇. Multiplique tudo por θ̇: o lado esquerdo é a derivada da energia, e o direito é −bθ̇², que **nunca é positivo**. A energia para de cair só nos instantes em que o pêndulo para.

</details>

<details>

<summary>Resposta 5</summary>

A queda de altura é ℓ(1 − cos 60°) = ℓ/2. Então ½mℓ²θ̇² = mgℓ/2, ou mℓθ̇² = mg. Embaixo o cosseno é 1: S = mg + mg = **2mg**.

</details>

<details>

<summary>Resposta 6</summary>

Com θ = 0: 2s̈ + 0,5θ̈ = 1 e 0,5s̈ + 0,333θ̈ = 0. A solução é s̈ = 0,8 m/s² e θ̈ = **−1,2 rad/s²**. O carrinho vai para a frente e a haste tomba **para trás**, como um passageiro no ônibus. Quem quer inclinar o corpo para a frente precisa recuar as rodas primeiro.

</details>

Para ver mais: a dedução simbólica em [Derivacoes.ipynb](/midia/derivacoes.ipynb), os corpos articulados em [HD-03-Multicorpos.mp4](/midia/hd-03-multicorpos.mp4) e, em inglês, as [notas de mecânica analítica do MIT](https://ocw.mit.edu/courses/8-09-classical-mechanics-iii-fall-2014/04c9b750af0e52b90121e2fe00edf434_MIT8_09F14_Chapter_1.pdf).

**Próximo:** [4.10 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/)
