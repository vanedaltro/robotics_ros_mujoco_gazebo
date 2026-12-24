---
title: "1.8 · Regras de derivação, máximos e mínimos"
description: "Uma haste gira e, ao mesmo tempo, estica. A que velocidade vai a ponta? Pela definição de derivada, a conta ocuparia uma página, e você erraria um sinal na linha 14."
---

Uma haste gira e, ao mesmo tempo, estica. A que velocidade vai a ponta? Pela definição de derivada, a conta ocuparia uma página, e você erraria um sinal na linha 14.

Por sorte, não é preciso voltar à definição toda vez. Meia dúzia de regras desmonta qualquer fórmula em peças pequenas. E de brinde elas respondem outra pergunta que robô faz o dia inteiro: qual é o **melhor** ângulo, ganho ou tempo?

**Antes de começar:** o que é derivada, de [Derivadas: a taxa de variação](/matematica/derivadas/), e seno e cosseno, de [Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/).

## As peças simples

Já vimos que $t^2$ dá $2t$ e $t^3$ dá $3t^2$. O padrão é geral. Ao abrir $(t+h)^n$, o primeiro termo é $t^n$, que se cancela, e o segundo é $nt^{n-1}h$. Todos os outros têm $h^2$ ou mais, e somem no limite:

$$
\frac{d}{dt}t^n=n\,t^{n-1}.
$$

**O expoente desce multiplicando e perde um.** Em $t^5$, dá $5t^4$. Com uma constante na frente, $4t^3$ dá $4\times3t^2=12t^2$.

Serve também para expoente negativo e fracionário. Escreva como potência, aplique a regra e desfaça:

$$
\frac1t=t^{-1}\ \to\ -1\cdot t^{-2}=-\frac1{t^2},\qquad
\sqrt t=t^{1/2}\ \to\ \tfrac12t^{-1/2}=\frac1{2\sqrt t}.
$$

Constante multiplicando fica de fora, e soma se deriva parcela por parcela. Com isso qualquer polinômio cai:

$$
x=x_0+v_0t+\tfrac12at^2\quad\Longrightarrow\quad \dot x=v_0+at\quad\Longrightarrow\quad \ddot x=a.
$$

## Seno e cosseno

Use a soma de ângulos do capítulo 1.3, $\operatorname{sen}(t+h)=\operatorname{sen}t\cos h+\cos t\operatorname{sen}h$. Tire $\operatorname{sen}t$, junte as duas parcelas que têm $\operatorname{sen}t$ e divida por $h$:

$$
\frac{\operatorname{sen}(t+h)-\operatorname{sen}t}{h}
=\operatorname{sen}t\ \frac{\cos h-1}{h}+\cos t\ \frac{\operatorname{sen}h}{h}.
$$

Os dois limites já apareceram na hélice do capítulo anterior: o primeiro vai a 0 e o segundo a 1. Logo

$$
\frac{d}{dt}\operatorname{sen}t=\cos t,\qquad \frac{d}{dt}\cos t=-\operatorname{sen}t.
$$

Confira na figura do círculo: quando o seno está no topo, sua inclinação é zero, e o cosseno ali vale zero. Isso só funciona em **radianos**. Em graus sobraria um fator $\pi/180$ em cada derivada.

## Produto: cada um muda na sua vez

Imagine um retângulo de lados $f$ e $g$, ambos crescendo. A área ganha uma faixa $g\,\Delta f$, outra $f\,\Delta g$ e um cantinho $\Delta f\,\Delta g$. O cantinho é pequeno vezes pequeno e some no limite:

$$
(fg)'=f'g+fg'.
$$

Com números: lados de 4 m e 3 m, crescendo a 0,1 m/s e 0,2 m/s. A regra diz que a área cresce a $0{,}1\times3+4\times0{,}2=1{,}1$ m²/s. Espere 1 s e meça: $4{,}1\times3{,}2=13{,}12$, um ganho de 1,12 m². Os 0,02 que sobraram são o cantinho, $0{,}1\times0{,}2$. Em 0,1 s ele já seria cem vezes menor, e as faixas, só dez.

<cena-3d nome="retangulo-que-cresce"></cena-3d>

Exemplo: $t^2\operatorname{sen}t$ tem derivada $2t\operatorname{sen}t+t^2\cos t$. A derivada do produto **não** é o produto das derivadas. Teste com $t\cdot t$: daria 1, e a resposta é $2t$.

Para a divisão,

$$
\left(\frac fg\right)'=\frac{f'g-fg'}{g^2},\qquad g\ne0.
$$

Dá para deduzi-la do produto: chame $q=f/g$, escreva $f=qg$, derive os dois lados e isole $q'$.

## Cadeia: engrenagem dentro de engrenagem

Uma engrenagem gira 5 vezes mais rápido que o motor. Outra, presa nela, gira 3 vezes mais rápido que a primeira. Então gira 15 vezes mais que o motor. Taxas em sequência se **multiplicam**:

$$
\frac{d}{dt}f(g(t))=f'(g(t))\cdot g'(t).
$$

Em palavras: derive a função de fora, sem mexer no recheio, e multiplique pela derivada do recheio. Assim, $\operatorname{sen}(5t)$ dá $\cos(5t)\cdot5$. E $(3t+1)^4$ dá $4(3t+1)^3\cdot3$.

Em robótica essa regra aparece disfarçada. O ângulo $\theta$ depende do tempo, então

$$
\frac{d}{dt}\operatorname{sen}\theta(t)=\cos\theta\ \dot\theta.
$$

Esquecer o $\dot\theta$ é o erro mais popular da disciplina. As unidades ajudam: sem ele, a taxa não teria "por segundo".

```python
import sympy as sp

t = sp.Symbol("t", real=True)
exemplos = [3 * t**4, t**2 * sp.sin(t), sp.sin(5 * t), sp.sin(t) / t]
for f in exemplos:
    print(f, "->", sp.diff(f, t))
```

```text
3*t**4 -> 12*t**3
t**2*sin(t) -> t**2*cos(t) + 2*t*sin(t)
sin(5*t) -> 5*cos(5*t)
sin(t)/t -> cos(t)/t - sin(t)/t**2
```

Para consultar depois:

| Função | Derivada |
|---|---|
| $t^n$ | $nt^{n-1}$ |
| $\operatorname{sen}t$ | $\cos t$ |
| $\cos t$ | $-\operatorname{sen}t$ |
| $\tan t$ | $1/\cos^2t$ |
| $fg$ | $f'g+fg'$ |
| $f/g$ | $(f'g-fg')/g^2$ |
| $f(g(t))$ | $f'(g(t))\,g'(t)$ |

A exponencial e o logaritmo entram nessa tabela em [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## A haste que estica e gira

Agora sim. A ponta está à distância $r(t)$ do eixo, com ângulo $\theta(t)$:

$$
x=r\cos\theta,\qquad y=r\operatorname{sen}\theta.
$$

Cada coordenada é um produto, e dentro há uma cadeia:

$$
\dot x=\dot r\cos\theta-r\operatorname{sen}\theta\,\dot\theta,\qquad
\dot y=\dot r\operatorname{sen}\theta+r\cos\theta\,\dot\theta.
$$

Leia as parcelas. A que tem $\dot r$ aponta ao longo da haste: é o esticar. A que tem $r\dot\theta$ é perpendicular a ela: é o girar. Como são perpendiculares, Pitágoras junta as duas. Some os quadrados e os termos cruzados se cancelam:

$$
\lVert\mathbf v\rVert^2=\dot r^2+r^2\dot\theta^2.
$$

![A velocidade da ponta, em branco, soma a parcela do crescimento com a da rotação.](/midia/a04.png)

[A animação está no minuto 1:00](/midia/hd-01-matematica.mp4) e as derivações em SymPy, no caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb).

Com números: $r=1+t/4$ metros e $\theta=2t$ radianos. Em $t=0$ a ponta estica a 0,25 m/s e gira a $1\times2=2$ m/s. A rapidez é $\sqrt{0{,}0625+4}\approx2{,}016$ m/s, quase toda do giro.

Mexa nas duas velocidades e acompanhe as parcelas na ponta da haste.

<cena-3d nome="haste-que-estica"></cena-3d>

Como saber se a fórmula está certa? Compare com uma derivada numérica, que não conhece regra nenhuma:

```python
import numpy as np

def ponta(t):
    r = 1 + t / 4
    return np.array([r * np.cos(2 * t), r * np.sin(2 * t)])

def velocidade(t):
    r, r_ponto = 1 + t / 4, 1 / 4
    theta, theta_ponto = 2 * t, 2
    vx = r_ponto * np.cos(theta) - r * np.sin(theta) * theta_ponto
    vy = r_ponto * np.sin(theta) + r * np.cos(theta) * theta_ponto
    return np.array([vx, vy])

h = 1e-5
numerica = (ponta(0.3 + h) - ponta(0.3 - h)) / (2 * h)
print("fórmula: ", velocidade(0.3).round(5))
print("numérica:", numerica.round(5))
print("em t = 0:", velocidade(0.0))
```

```text
fórmula:  [-1.00765  1.91563]
numérica: [-1.00765  1.91563]
em t = 0: [0.25 2.  ]
```

Leve esse teste para a vida. Toda derivada feita à mão merece uma conferência numérica antes de ir para o robô.

**Mude e preveja.** Tire o `* theta_ponto` das duas linhas, como quem esqueceu a regra da cadeia. Existe algum instante, com $t\ge0$, em que as duas saídas concordem? (Não: o erro tem o tamanho de $r$, que nunca é zero.) E se $\theta=t$ em vez de $2t$, o teste perceberia o erro? (Também não: $\dot\theta=1$, e multiplicar por 1 não muda nada.)

### O tamanho do erro numérico

A diferença central em $t^3$, no ponto 1, dá exatamente $3+h^2$ (o numerador é $(1+h)^3-(1-h)^3=6h+2h^3$, dividido por $2h$). O erro cai com o quadrado do passo:

```python
import numpy as np

def derivada(f, t, h):
    return (f(t + h) - f(t - h)) / (2 * h)

for h in [0.1, 0.05, 0.025]:
    erro = derivada(lambda t: t**3, 1, h) - 3
    print(h, round(erro, 6))
```

```text
0.1 0.01
0.05 0.0025
0.025 0.000625
```

Metade do passo, um quarto do erro. Mas passo minúsculo também atrapalha, porque o computador subtrai dois números quase iguais e perde dígitos. Com funções limpas, algo perto de $10^{-5}$ costuma ser um bom meio-termo. Em [Limites](/matematica/limites/) o melhor era $10^{-8}$, porque lá a diferença era só para a frente e o erro caía com $h$. Aqui ele cai com $h^2$, então um passo maior já basta, e o arredondamento incomoda menos. Com sensor ruidoso, o passo precisa ser muito maior: o ruído $\sigma$ de cada leitura vira $\sigma/(\sqrt2\,h)$ na velocidade.

## Derivar sem isolar

Um robô anda preso a um trilho circular: $x^2+y^2=R^2$. Qual a inclinação do trilho num ponto? Trate $y$ como função de $x$ e derive os dois lados. O termo $y^2$ tem recheio, então usa a cadeia:

$$
2x+2y\,y'=0\quad\Longrightarrow\quad y'=-\frac xy,\qquad y\ne0.
$$

Em $(3,4)$ a inclinação é $-3/4$. O raio até lá tem inclinação $4/3$, e o produto é −1: são perpendiculares, como toda tangente de círculo. Em $y=0$ a tangente é vertical, e por isso a fórmula se recusa.

Derivando no tempo, em vez de em $x$, sai $x\dot x+y\dot y=0$. É uma **restrição de velocidade**: o robô só pode andar ao longo do trilho.

## Achar o melhor valor

Um robô empurra uma alavanca de comprimento $r$ com força $F$. O torque é $\tau(\theta)=rF\operatorname{sen}\theta$. Que ângulo rende mais?

No ponto mais alto de uma curva suave a tangente é horizontal. Se ainda subisse, bastaria andar mais um pouco para melhorar. Então procure onde a derivada é zero:

$$
\frac{d\tau}{d\theta}=rF\cos\theta=0\quad\Longrightarrow\quad\theta=90°.
$$

Empurre perpendicular à alavanca. Seu braço já sabia, e agora a conta concorda.

![Tangente horizontal nos dois extremos. O sinal da curvatura diz qual é o alto e qual é o fundo.](/midia/mat-extremos.png)

Mas derivada zero também acontece no fundo de um vale. Quem decide é a **segunda derivada**:

| $f'$ | $f''$ | O que é |
|---|---|---|
| 0 | negativa | máximo local: a curva dobra para baixo |
| 0 | positiva | mínimo local: a curva dobra para cima |
| 0 | 0 | o teste não decide: olhe os vizinhos |

Para o torque, $\tau''=-rF\operatorname{sen}90°=-rF$, negativo. É máximo. Já $t^3$ em zero tem as duas derivadas nulas e não é nem um nem outro: a curva só descansa e continua subindo.

Se houver limites, confira as pontas também. Com a alavanca restrita a no máximo 60°, a derivada nunca zera na faixa, e o melhor é a borda, 60°.

### Quando não dá para resolver a equação

Descer a ladeira também funciona. Calcule a inclinação, dê um passo no sentido que desce, repita. Para o custo $(x-3)^2$, partindo de 0:

Faça o primeiro na mão. A inclinação do custo é $2(x-3)$. Em $x=0$ ela vale $-6$: negativa, o chão desce para a direita. Ande contra o sinal dela, com passo 0,1: $x=0-0{,}1\times(-6)=0{,}6$. Ali a inclinação é $-4{,}8$, e o próximo ponto é $0{,}6+0{,}48=1{,}08$. Quanto mais perto do fundo, menor o passo, sem ninguém mandar.

```python
def custo_ponto(x):
    return 2 * (x - 3)

x = 0.0
passo = 0.1
for i in range(30):
    x = x - passo * custo_ponto(x)
    if i in (0, 1, 2, 29):
        print(i + 1, round(x, 4))
```

```text
1 0.6
2 1.08
3 1.464
30 2.9963
```

Isso é a **descida de gradiente**, em poucas linhas. É assim, com milhões de variáveis no lugar de uma, que se treina uma rede neural. Troque o passo por 1,1 e veja `x` fugir para longe: passo grande demais pula o vale e cai mais alto do outro lado.

A versão com duas variáveis, para ver o zigue-zague, está em [Otimização](/controle/otimizacao/).

## Onde isso falha

Derivada zero só encontra o melhor da **vizinhança**. Uma curva com dois vales tem dois mínimos locais, e a descida fica satisfeita com o primeiro que encontrar. Além disso, as regras supõem funções suaves. Atrito, contato e saturação têm bicos, onde não há derivada para zerar, e o ótimo adora morar justamente num bico.

## Treino rápido

Derive em relação a $t$.

1. $4t^3-2t+7$
2. $5/t$
3. $\sqrt t$
4. $t\cos t$
5. $\cos(3t)$
6. $(2t+1)^5$
7. $\operatorname{sen}^2t$
8. $t/(t+1)$
9. $\operatorname{sen}(t^2)$
10. $L\cos\theta(t)$, com $L$ constante
11. O mínimo de $t^2-6t+10$
12. A segunda derivada de $A\operatorname{sen}(\omega t)$

<details>
<summary>Respostas do treino</summary>

1. $12t^2-2$
2. $-5/t^2$
3. $1/(2\sqrt t)$
4. $\cos t-t\operatorname{sen}t$
5. $-3\operatorname{sen}(3t)$
6. $10(2t+1)^4$
7. $2\operatorname{sen}t\cos t$
8. $1/(t+1)^2$
9. $2t\cos(t^2)$
10. $-L\operatorname{sen}\theta\ \dot\theta$
11. Em $t=3$, valor 1
12. $-A\omega^2\operatorname{sen}(\omega t)$, isto é, $-\omega^2$ vezes a função original. É assim que uma mola se comporta

</details>

## Exercícios

**1.** Um elo de 0,5 m gira a 3 rad/s. A altura da ponta é $z=0{,}5\operatorname{sen}\theta$. Qual a velocidade vertical em $\theta=0°$ e em $90°$?

<details>
<summary>Resposta 1</summary>

$\dot z=0{,}5\cos\theta\,\dot\theta$. Em 0° são 1,5 m/s. Em 90° é zero: a ponta está no topo e anda de lado.

</details>

**2.** Para a haste com $r=1+t/4$ e $\theta=2t$, mostre que $\lVert\mathbf v\rVert^2=\tfrac1{16}+4r^2$ e calcule a rapidez em 4 s.

<details>
<summary>Resposta 2</summary>

$\dot r=1/4$ e $\dot\theta=2$, então $\dot r^2+r^2\dot\theta^2=\tfrac1{16}+4r^2$. Em 4 s, $r=2$ m e a rapidez é $\sqrt{16{,}0625}\approx4{,}008$ m/s.

</details>

**3.** Você tem 20 m de fita para cercar uma área retangular de testes. Quais lados dão a maior área? E se um dos lados for a parede, que não gasta fita?

<details>
<summary>Resposta 3</summary>

Sem parede, os lados são $x$ e $10-x$. A área $10x-x^2$ tem derivada $10-2x$, zero em $x=5$: um quadrado de 25 m². Com parede, $A=x(20-2x)$, derivada $20-4x$, $x=5$: retângulo de 5 por 10, com 50 m².

</details>

**4.** Uma escada de 5 m escorrega. O pé está a 3 m da parede e se afasta a 0,4 m/s. A que velocidade desce o topo?

<details>
<summary>Resposta 4</summary>

$x^2+y^2=25$ dá $x\dot x+y\dot y=0$. Com $x=3$ e $y=4$: $\dot y=-3\times0{,}4/4=-0{,}3$ m/s. Perto do chão, $y$ vai a zero e a fórmula prevê velocidade infinita. Na prática, a escada descola da parede antes.

</details>

**5.** Um motor entrega potência $P(\omega)=\tau_0\,\omega\,(1-\omega/\omega_0)$, em que $\omega_0$ é a velocidade sem carga. Em que velocidade a potência é máxima, e quanto vale?

<details>
<summary>Resposta 5</summary>

$P'=\tau_0(1-2\omega/\omega_0)=0$ em $\omega=\omega_0/2$. A segunda derivada é $-2\tau_0/\omega_0$, negativa. O máximo é $\tau_0\omega_0/4$. Metade da velocidade, metade do torque, e bastante calor para dissipar.

</details>

**6.** Na descida de gradiente com $(x-3)^2$, a distância até 3 é multiplicada por $1-2p$ a cada passo $p$. Para quais $p$ ela converge?

<details>
<summary>Resposta 6</summary>

O fator precisa ter módulo menor que 1: $|1-2p|<1$, ou $0<p<1$. Com $p=0{,}5$ chega em um passo. Entre 0,5 e 1 chega pulando de um lado para o outro. Com 1,1 o fator é −1,2 e a distância cresce 20% por passo.

</details>

**Próximo:** [1.9 · Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/)
