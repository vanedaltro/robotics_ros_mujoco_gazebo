---
title: "2.10 · Números complexos, Laplace e função de transferência"
description: "Você bate de leve na antena do robô e ela vibra: bóin-in-in, e para. Existe um jeito de resumir esse som inteiro em dois pontos desenhados em um papel. Só de olhar…"
---

Você bate de leve na antena do robô e ela vibra: bóin-in-in, e para. Existe um jeito de resumir esse som inteiro em *dois pontos* desenhados em um papel. Só de olhar onde estão os pontos, você diz se a vibração morre, em quanto tempo e com que ritmo.

Os pontos se chamam polos. Para chegar neles precisamos de um número esquisito e de uma transformada com fama de assustadora. Calma, a fama é maior que o bicho.

**Antes de começar:** [Estado: a memória do sistema](/fisica/estado/), [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/), [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/) e [Integrais](/matematica/integrais/).

## Números complexos: setas que sabem girar

Que número ao quadrado dá −1? Nenhum dos que você conhece. Então a gente cria um e o chama de $j$: $j^2=-1$. (Matemáticos escrevem $i$. Em engenharia, $i$ já é a corrente.)

Um **número complexo** junta os dois tipos: $z=a+bj$. Desenhe $a$ na horizontal e $b$ na vertical, e $z$ vira uma seta no plano. O tamanho dela é $|z|=\sqrt{a^2+b^2}$.

A mágica está na multiplicação. Multiplique $3+2j$ por $j$:

$$
j(3+2j)=3j+2j^2=-2+3j.
$$

A seta (3, 2) virou (−2, 3): mesmo tamanho, girada 90° no sentido anti-horário. **Multiplicar por $j$ é girar um quarto de volta.** Duas vezes, meia volta: daí $j^2=-1$. Nada de imaginário nisso.

### A fórmula de Euler

Use a série de Taylor da exponencial com um expoente imaginário, $j\theta$. As potências de $j$ ciclam em $1,\ j,\ -1,\ -j$:

$$
e^{j\theta}=1+j\theta-\frac{\theta^2}{2}-j\frac{\theta^3}{6}+\frac{\theta^4}{24}+\dots
$$

Separe o que tem $j$ do que não tem. O primeiro grupo é a série do cosseno e o segundo é a do seno:

$$
e^{j\theta}=\cos\theta+j\sin\theta.
$$

É um ponto no círculo de raio 1, no ângulo $\theta$. Com $\theta=\omega t$, o ponto roda para sempre. Uma oscilação é a sombra dele na horizontal.

```python
import cmath

z = 3 + 2j
print("j·z =", 1j * z, "  módulo:", round(abs(z), 4), "=", round(abs(1j * z), 4))
print("e^(j·pi/3) =", complex(round(cmath.exp(1j * cmath.pi / 3).real, 4), round(cmath.exp(1j * cmath.pi / 3).imag, 4)))
print("cos, sen    =", round(cmath.cos(cmath.pi / 3).real, 4), round(cmath.sin(cmath.pi / 3).real, 4))
```

```
j·z = (-2+3j)   módulo: 3.6056 = 3.6056
e^(j·pi/3) = (0.5+0.866j)
cos, sen    = 0.5 0.866
```

Agora as raízes complexas do capítulo de equações diferenciais fazem sentido. Se $r=\sigma+j\omega$, então

$$
e^{rt}=e^{\sigma t}\left(\cos\omega t+j\sin\omega t\right).
$$

A parte real $\sigma$ faz crescer ou encolher; a imaginária $\omega$ faz girar. Em sistemas reais as raízes vêm em pares, $\sigma\pm j\omega$, e na soma as partes imaginárias se cancelam. O robô nunca anda "dois metros imaginários".

Veja com $-1\pm2j$, o nosso oscilador. Some $e^{-t}(\cos2t+j\operatorname{sen}2t)$ com $e^{-t}(\cos2t-j\operatorname{sen}2t)$. O $j$ some e fica $2e^{-t}\cos2t$: um balanço comum, que encolhe.

## Laplace: trocar cálculo por álgebra

Resolver EDO dá trabalho porque ela mistura uma função com as suas derivadas. A **transformada de Laplace** leva o problema para um mundo em que *derivar vira multiplicar*. Lá, você resolve com álgebra de escola e volta.

E por que um robô precisa disso? Porque ele é uma fila de sistemas: driver, motor, engrenagem, roda, corpo, sensor. No tempo, juntar tudo é uma EDO enorme. Em $s$, é multiplicar frações.

A receita: multiplique $f(t)$ por uma exponencial que decai e some tudo, de zero ao infinito.

$$
F(s)=\int_0^\infty f(t)\,e^{-st}\,dt
$$

$s$ é um número complexo, com unidade de 1/segundo. Pense em $s$, por enquanto, como um número comum que você escolhe. A exponencial $e^{-st}$ é um filtro de esquecimento: $s$ grande, só o comecinho de $f$ conta; $s$ pequeno, a história toda pesa. $F(s)$ é a área que sobra.

**Com números.** Um decaimento $f=e^{-2t}$. Com $s=1$, a área embaixo de $e^{-3t}$ é $1/3$. Com $s=3$, a de $e^{-5t}$ é $1/5$. Você troca uma curva no tempo por uma tabela de áreas, uma para cada $s$, e a tabela inteira cabe em uma fração: $1/(s+2)$.

**O primeiro exemplo na mão.** Para $f=e^{-at}$:

$$
F(s)=\int_0^\infty e^{-(s+a)t}\,dt=\left[\frac{-e^{-(s+a)t}}{s+a}\right]_0^\infty=\frac{1}{s+a}.
$$

No infinito a exponencial some (desde que a parte real de $s+a$ seja positiva) e em zero vale 1. Guarde a leitura: *um decaimento de rapidez $a$ vira uma fração que explode em $s=-a$*.

<cena-3d nome="area-que-esquece"></cena-3d>

### Por que derivar vira multiplicar

Integre por partes a transformada de $\dot f$:

$$
\int_0^\infty\dot f\,e^{-st}dt=\left[f\,e^{-st}\right]_0^\infty+s\int_0^\infty f\,e^{-st}dt=sF(s)-f(0).
$$

Pronto. Derivar no tempo é multiplicar por $s$, e a condição inicial entra de carona. Aplicando duas vezes, $\ddot f$ vira $s^2F-sf(0)-\dot f(0)$.

| No tempo ($t\geq0$) | Em $s$ |
| --- | --- |
| degrau, valor 1 | $1/s$ |
| $t$ | $1/s^2$ |
| $e^{-at}$ | $1/(s+a)$ |
| $t\,e^{-at}$ | $1/(s+a)^2$ |
| $\sin\omega t$ | $\omega/(s^2+\omega^2)$ |
| $\cos\omega t$ | $s/(s^2+\omega^2)$ |
| $e^{-at}\cos\omega t$ | $(s+a)/\left((s+a)^2+\omega^2\right)$ |
| $\dot f$ | $sF(s)-f(0)$ |

O SymPy confere duas linhas de uma vez:

```python
import sympy as sp

t, s = sp.symbols("t s", positive=True)
f = sp.exp(-2 * t) * sp.cos(3 * t)
F = sp.laplace_transform(f, t, s, noconds=True)
derivada = sp.laplace_transform(f.diff(t), t, s, noconds=True)
print("F(s) =", F)
print("L{f'} - (s·F - f(0)) =", sp.simplify(derivada - (s * F - 1)))
```

```
F(s) = (s + 2)/((s + 2)**2 + 9)
L{f'} - (s·F - f(0)) = 0
```

## Uma EDO resolvida sem cálculo

Carrinho: $\dot v+2v=4$, partindo do repouso.

**1. Vá para o mundo do $s$.** $sV-0+2V=4/s$.

**2. Resolva com álgebra.** $V=\dfrac{4}{s(s+2)}$.

**3. Quebre em pedaços que estão na tabela.** São as **frações parciais**: procure $V=\dfrac As+\dfrac B{s+2}$. Para achar $A$, tampe o $s$ do denominador e faça $s=0$ no resto: $A=4/2=2$. Para achar $B$, tampe $(s+2)$ e faça $s=-2$: $B=4/(-2)=-2$.

Por que tampar funciona? Multiplique os dois lados por $s$: $\dfrac{4}{s+2}=A+\dfrac{Bs}{s+2}$. Agora faça $s=0$ e o termo do $B$ some. Sobrou $A=4/2$. Para o $B$, a mesma ideia com $(s+2)$.

**4. Volte pela tabela.** $v(t)=2-2e^{-2t}$.

E se ele começasse a 4 m/s? A condição inicial entra no passo 1: $sV-4+2V=4/s$. O resultado é $v=2+2e^{-2t}$. Começos diferentes, mesmo destino:

![Duas partidas, em repouso e a 4 m/s, convergindo para 2 m/s](/midia/a06.png)

A numeração na imagem é de uma edição anterior. [Ver em 01:30 do filme de matemática](/midia/hd-01-matematica.mp4).

```python
import sympy as sp

t = sp.symbols("t", positive=True)
s = sp.symbols("s")
Y = 2 / ((s + 1) * (s + 3))
print("frações parciais:", sp.apart(Y, s))
print("no tempo:", sp.inverse_laplace_transform(Y, s, t))

degrau = 4 / (s * (s + 2))
print("v'+2v=4, partindo do repouso:", sp.expand(sp.inverse_laplace_transform(degrau, s, t)))
```

```
frações parciais: -1/(s + 3) + 1/(s + 1)
no tempo: exp(-t) - exp(-3*t)
v'+2v=4, partindo do repouso: 2 - 2*exp(-2*t)
```

## Função de transferência: o sistema em uma fração

Agora esqueça a entrada específica. Massa, mola e amortecedor, partindo do repouso, com qualquer força $U(s)$:

$$
ms^2Q+bsQ+kQ=U\quad\Rightarrow\quad G(s)=\frac{Q(s)}{U(s)}=\frac{1}{ms^2+bs+k}.
$$

$G(s)$ é a **função de transferência**: saída dividida por entrada, com condições iniciais zeradas. Ela descreve o sistema, não o que você fez com ele. E sistemas em fila simplesmente multiplicam suas frações.

**Ganho estático.** Faça $s=0$: $G(0)=1/k$. É quanto a massa se desloca por newton, depois que tudo assenta. Hooke, de novo. (Só vale se o sistema for estável. Senão, nada assenta.)

### Polos: os dois pontos do papel

Os **polos** são os valores de $s$ que zeram o denominador. Para $ms^2+bs+k$, são exatamente as raízes $r$ do capítulo de EDOs e os autovalores da matriz $A$. Três nomes, os mesmos números. Cada polo $p$ contribui com um $e^{pt}$ na resposta.

![Posição dos polos no plano complexo e a resposta que cada posição produz](/midia/polos-e-resposta-v2.png)

Compare as cores. Quanto mais à **esquerda**, mais rápido morre. Quanto mais longe do eixo **horizontal**, mais rápido oscila. O vermelho, à **direita** da linha vertical, cresce: é o robô caindo.

Para a antena com $m=1$ kg e $k=5$ N/m, varie o amortecimento:

| $b$ (N·s/m) | Polos | Comportamento |
| --- | --- | --- |
| 0 | $\pm2{,}24j$ | vibra para sempre |
| 2 | $-1\pm2j$ | vibra e morre |
| $2\sqrt5\approx4{,}47$ | −2,24 duplo | crítico |
| 6 | −1 e −5 | volta sem vibrar |

Polo duplo tem um detalhe: ele traz também o termo $te^{pt}$ da tabela. Sobre a linha vertical isso é perigoso. Uma massa solta no espaço tem $G=1/(ms^2)$, polo duplo em zero, e um empurrão a faz ir embora para sempre.

Mova os polos você mesmo e veja a antena obedecer.

<cena-3d nome="polos-e-resposta"></cena-3d>

### Zeros

Os **zeros** anulam o numerador. Eles não decidem se o sistema é estável, mas mudam o *formato* da resposta: podem dar um pico extra ou fazer o robô começar indo para o lado errado. O R180 faz isso. Para ir à frente, ele primeiro recua, porque precisa inclinar o corpo na direção certa. Você vai comandar a velocidade dele em [Parar de derivar: PI de velocidade](/r180/pi-de-velocidade/).

```python
import sympy as sp

s = sp.symbols("s")
G = (s + 4) / (s**2 + 2 * s + 5)
numerador, denominador = sp.fraction(G)
print("zero:", sp.solve(numerador, s))
print("polos:", sp.solve(denominador, s))
```

```
zero: [-4]
polos: [-1 - 2*I, -1 + 2*I]
```

**Experimento.** Troque `2 * s` por `-2 * s`. Antes de rodar, diga para que lado os polos vão e o que acontece com o robô.

<details>

<summary>O que aconteceu aqui</summary>

Os polos vão para $1\pm2i$, do lado direito. O robô balança cada vez mais, até bater em algum limite. O sinal trocado transformou o freio em acelerador.

</details>

## O motor inteiro em uma fração

As duas equações do [motor](/fisica/eletricidade-e-motor/), com condições iniciais zero e $k_t=k_e=k$, viram álgebra:

$$
(Ls+R)\,I=V-k\,\Omega,\qquad(Js+b)\,\Omega=k\,I.
$$

Isole $I$ na segunda, $I=(Js+b)\Omega/k$, e ponha na primeira:

$$
\frac{(Ls+R)(Js+b)}{k}\,\Omega+k\,\Omega=V\quad\Rightarrow\quad\frac{\Omega}{V}=\frac{k}{(Ls+R)(Js+b)+k^2}.
$$

```python
import sympy as sp

R, L, J, b, k, V = sp.symbols("R L J b k V", positive=True)
s, I, W = sp.symbols("s I W")
eletrica = sp.Eq((L * s + R) * I, V - k * W)
mecanica = sp.Eq((J * s + b) * W, k * I)
solucao = sp.solve([eletrica, mecanica], [I, W])
G = sp.factor(solucao[W] / V)
print("G(s) =", G)
print("G(0) =", G.subs(s, 0))
valores = {R: 2, L: sp.Rational(1, 20), J: sp.Rational(1, 100), b: sp.Rational(1, 50), k: sp.Rational(1, 10)}
numerica = G.subs(valores)
print("ganho estático:", numerica.subs(s, 0), "rad/s por volt")
print("polos:", [round(float(p), 2) for p in sp.solve(sp.denom(sp.together(numerica)), s)])
```

```
G(s) = k/(J*L*s**2 + J*R*s + L*b*s + R*b + k**2)
G(0) = k/(R*b + k**2)
ganho estático: 2 rad/s por volt
polos: [-39.47, -2.53]
```

12 V dão 24 rad/s, como na simulação. E os dois polos são os dois relógios: o elétrico, de uns $1/39{,}47=0{,}025$ s, e o mecânico, de $1/2{,}53=0{,}4$ s. O polo distante morre tão rápido que quase sempre dá para ignorá-lo.

## Da matriz para a fração

*Pode pular na primeira leitura. Volte antes de [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/).*

Com o [estado](/fisica/estado/) $\dot x=Ax+Bu$ e $y=Cx+Du$, a transformada dá $sX=AX+BU$. Junte os $X$, lembrando que $s$ multiplica a identidade:

$$
(sI-A)X=BU\quad\Rightarrow\quad G(s)=C(sI-A)^{-1}B+D.
$$

No caminho de volta, uma mesma $G$ pode sair de matrizes diferentes, e isso esconde uma armadilha:

```python
import sympy as sp

s = sp.symbols("s")
A = sp.Matrix([[0, 1], [-3, -4]])
B = sp.Matrix([0, 1])
C = sp.Matrix([[2, 0]])
G = (C * (s * sp.eye(2) - A).inv() * B)[0]
print("G(s) =", sp.factor(G))

A_grande = sp.diag(A, sp.Matrix([[1]]))
B_grande = sp.Matrix([0, 1, 0])
C_grande = sp.Matrix([[2, 0, 0]])
G_grande = (C_grande * (s * sp.eye(3) - A_grande).inv() * B_grande)[0]
print("com um estado escondido:", sp.factor(G_grande))
print("autovalores da versão grande:", list(A_grande.eigenvals()))
```

```
G(s) = 2/((s + 1)*(s + 3))
com um estado escondido: 2/((s + 1)*(s + 3))
autovalores da versão grande: [-1, -3, 1]
```

A mesma fração, comportadinha. Só que a segunda máquina tem um autovalor $+1$, explodindo em silêncio, onde nem o motor alcança nem o sensor vê. Função de transferência mostra só o que liga a entrada à saída. Para garantir que nada explode por dentro, olhe os autovalores de $A$.

## Onde isso falha

Laplace serve para sistemas lineares com parâmetros constantes. Batentes, atrito seco e um pêndulo dando a volta ficam de fora, a não ser perto de um ponto de operação. E a função de transferência ignora condições iniciais: se elas importam, volte à EDO transformada. Para um critério de estabilidade que funciona também fora do mundo linear, veja [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/).

As transformadas do capítulo estão conferidas em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Treino rápido

1. $j\,(2-j)$
2. $|3-4j|$
3. A transformada de $e^{-4t}$
4. Os polos de $\dfrac{1}{s^2+9}$ e o que esse sistema faz depois de um empurrão
5. O ganho estático de $\dfrac{10}{s+5}$

<details>
<summary>Respostas do treino</summary>

1. $2j-j^2=1+2j$. É a seta $(2,-1)$ girada 90°
2. $\sqrt{9+16}=5$
3. $1/(s+4)$
4. $\pm3j$, em cima da linha vertical: vibra para sempre a 3 rad/s
5. $10/5=2$. O polo é $-5$, estável, então a conta vale

</details>

## Exercícios

**1.** Calcule $(1+2j)(3-j)$ e o módulo do resultado. Confira com o produto dos módulos.

**2.** Resolva por Laplace: $\dot v+5v=10$, com $v(0)=0$.

**3.** Um sistema tem polos em $-3\pm4j$. Em quanto tempo a oscilação cai para uns 5%? Qual é o período dela?

**4.** Ache polos, ganho estático e regime de $G(s)=\dfrac{6}{s^2+5s+6}$.

**5.** Para $G(s)=\dfrac{1}{s-2}$, alguém calculou o ganho estático $-0{,}5$ e disse que um degrau de 1 leva a saída a −0,5. Onde está o erro?

<details>

<summary>Resposta 1</summary>

$3-j+6j-2j^2=5+5j$. Módulo: $\sqrt{50}=7{,}07$. Produto dos módulos: $\sqrt5\times\sqrt{10}=\sqrt{50}$. Multiplicar complexos multiplica tamanhos e soma ângulos.

</details>

<details>

<summary>Resposta 2</summary>

$V=\dfrac{10}{s(s+5)}=\dfrac2s-\dfrac2{s+5}$, logo $v=2-2e^{-5t}$.

</details>

<details>

<summary>Resposta 3</summary>

O envelope é $e^{-3t}$. Chega a 5% em três constantes de tempo: $3/3=1$ s. O período é $2\pi/4=1{,}57$ s. A oscilação some antes de completar um ciclo.

</details>

<details>

<summary>Resposta 4</summary>

$s^2+5s+6=(s+2)(s+3)$: polos −2 e −3, reais, superamortecido. $G(0)=1$.

</details>

<details>

<summary>Resposta 5</summary>

O polo está em $+2$, então o sistema é instável e nunca assenta. A resposta é $-\tfrac12+\tfrac12e^{2t}$, que explode. Confira a estabilidade *antes* de usar $s=0$.

</details>

**Próximo:** [2.11 · Equações de movimento: Newton e Lagrange](/fisica/equacoes-de-movimento/)
