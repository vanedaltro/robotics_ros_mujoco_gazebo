---
title: "2.8 · Simulação numérica: Euler, RK4 e passo de tempo"
description: "Você simula um robô freando. No papel, a velocidade cai suave até zero. Na tela, ela vai para trás, depois para a frente, depois mais rápido para trás, e em dois…"
---

Você simula um robô freando. No papel, a velocidade cai suave até zero. Na tela, ela vai para trás, depois para a frente, depois mais rápido para trás, e em dois segundos o robô está a 300 km/h na direção de Saturno.

A física está certa. O código está certo. O culpado é um número que quase ninguém escolhe com cuidado: o passo de tempo.

**Antes de começar:** [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) e [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Euler: ande um pouco na direção de agora

Você sabe onde está e com que rapidez as coisas mudam. Para saber onde estará daqui a pouco, finja que a rapidez não muda nesse pouquinho:

$$
x_{n+1}=x_n+h\,\dot x_n.
$$

$h$ é o **passo de tempo**, em segundos. Esse é o **método de Euler**, e você já o usa sem saber toda vez que diz "a 100 por hora, em 30 minutos estou lá".

**Na mão.** O carrinho do capítulo anterior: $\dot v=2-v$, partindo de zero, com $h=0{,}1$ s.

| Passo | $v$ antes | $\dot v=2-v$ | $v$ depois |
| --- | --- | --- | --- |
| 1 | 0 | 2 | 0,2 |
| 2 | 0,2 | 1,8 | 0,38 |
| 3 | 0,38 | 1,62 | 0,542 |

A resposta exata em 0,3 s é $2(1-e^{-0{,}3})=0{,}518$ m/s. Euler passou um pouco, porque usou a aceleração do início de cada passo, que é a maior.

### Quanto ele erra?

Taylor diz o que Euler jogou fora: $x(t+h)=x+h\dot x+\tfrac12h^2\ddot x+\dots$ O erro de *um* passo, o **erro local**, é do tamanho de $h^2$. Só que, para chegar a um tempo final $t_f$, são $t_f/h$ passos. O **erro global** fica do tamanho de $h^2\times t_f/h$, ou seja, proporcional a $h$. Metade do passo, metade do erro, dobro do trabalho.

```python
import math

def erro_final(passo):
    velocidade = 0.0
    for _ in range(round(3 / passo)):
        aceleracao = 2 - velocidade          # (4 - 2v) / 2
        velocidade += passo * aceleracao
    exata = 2 * (1 - math.exp(-3))
    return abs(velocidade - exata)

for passo in [0.1, 0.05, 0.025]:
    print(f"h = {passo:5.3f} s  erro = {erro_final(passo):.6f} m/s")
```

```
h = 0.100 s  erro = 0.014792 m/s
h = 0.050 s  erro = 0.007435 m/s
h = 0.025 s  erro = 0.003726 m/s
```

Esse é o teste mais útil do capítulo, e funciona mesmo sem solução exata: rode com $h$ e com $h/2$. Se a resposta mudou muito, você ainda está olhando para o método, não para o robô.

## Quando o passo grande explode

Errar um pouco é uma coisa. Ir a Saturno é outra. Pegue o sistema mais manso do mundo, $\dot y=-3y$, que só quer morrer em zero. Um passo de Euler:

$$
y_{n+1}=y_n+h(-3y_n)=(1-3h)\,y_n.
$$

Cada passo multiplica por $1-3h$. Esse fator decide tudo:

* $h=0{,}2$: fator 0,4. Cai bonitinho.
* $h=0{,}5$: fator −0,5. Cai, mas trocando de sinal a cada passo. A solução exata nunca faz isso.
* $h=0{,}7$: fator −1,1. Cresce. Explode.

Para não explodir, o fator precisa ter tamanho menor que 1. Com $\dot y=-y/T$, em que $T$ é a constante de tempo:

$$
\left|1-\frac hT\right|<1\quad\Rightarrow\quad 0<h<2T.
$$

Aqui $T=1/3$ s, e o limite é 0,667 s. Ficar logo abaixo dele evita a explosão, mas não dá uma boa resposta. Dez passos por constante de tempo é um começo decente.

```python
def euler(lam, passo, n):
    y = 1.0
    valores = [y]
    for _ in range(n):
        y = (1 + passo * lam) * y
        valores.append(round(y, 4))
    return valores

print("h = 0,2:", euler(-3, 0.2, 5))
print("h = 0,5:", euler(-3, 0.5, 5))
print("h = 0,7:", euler(-3, 0.7, 5))
```

```
h = 0,2: [1.0, 0.4, 0.16, 0.064, 0.0256, 0.0102]
h = 0,5: [1.0, -0.5, 0.25, -0.125, 0.0625, -0.0312]
h = 0,7: [1.0, -1.1, 1.21, -1.331, 1.4641, -1.6105]
```

![Solução exata em verde caindo a zero e Euler em laranja crescendo em zigue-zague](/midia/d2.png)

É o caso de $h=0{,}7$. [Ver a animação](/midia/d2.mp4). As numerações gravadas nas imagens deste capítulo são de uma edição anterior.

O caso do meio, estável mas mentiroso, aparece aqui com $\dot x=-x$ e $h=1{,}5$ s, fator −0,5:

![Euler zigue-zagueando em torno de zero enquanto a solução exata permanece positiva](/midia/b16.png)

[Ver em 06:00 do filme](/midia/robotica-manim.mp4).

**Experimento.** Preveja o que acontece com `euler(-3, 2/3, 5)`. Depois rode.

<details>

<summary>O que aconteceu aqui</summary>

Sai 1, −1, 1, −1… A bola pula de um lado para o outro para sempre, sem sumir nem crescer. É a fronteira: um passo um pouquinho maior e a conta explode.

</details>

## RK4: espie antes de pular

Euler olha só para o início do passo. O **Runge-Kutta de quarta ordem** (RK4) espia quatro vezes: no começo, duas vezes no meio e no fim. Depois faz uma média, com peso maior para o meio. Para $\dot x=f(x)$:

$$
\begin{aligned}
k_1&=f(x_n)\\
k_2&=f\left(x_n+\tfrac h2k_1\right)\\
k_3&=f\left(x_n+\tfrac h2k_2\right)\\
k_4&=f\left(x_n+hk_3\right)\\
x_{n+1}&=x_n+\tfrac h6\left(k_1+2k_2+2k_3+k_4\right)
\end{aligned}
$$

Cada $k$ é uma inclinação. Custa quatro cálculos de força por passo em vez de um. O retorno: o erro global cai com $h^4$. Metade do passo, *um dezesseis avos* do erro.

**Na mão.** O mesmo carrinho, $\dot v=2-v$, partindo de zero com $h=0{,}1$ s. (Estes $k$ não são a rigidez da mola.)

* no começo, $v=0$: $k_1=2$;
* no meio, com $v=0{,}05\times2=0{,}1$: $k_2=1{,}9$;
* no meio de novo, com $v=0{,}05\times1{,}9=0{,}095$: $k_3=1{,}905$;
* no fim, com $v=0{,}1\times1{,}905=0{,}1905$: $k_4=1{,}8095$.

A média com pesos é $(2+3{,}8+3{,}81+1{,}8095)/6=1{,}90325$, e $v=0{,}1\times1{,}90325=0{,}190325$ m/s. A exata é 0,190325. Euler dizia 0,2.

```python
import numpy as np

def dinamica(x):
    posicao, velocidade = x
    return np.array([velocidade, -posicao])

def passo_euler(x, h):
    return x + h * dinamica(x)

def passo_rk4(x, h):
    k1 = dinamica(x)
    k2 = dinamica(x + h * k1 / 2)
    k3 = dinamica(x + h * k2 / 2)
    k4 = dinamica(x + h * k3)
    return x + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6

exata = np.array([np.cos(1), -np.sin(1)])
for nome, passo in [("Euler", passo_euler), ("RK4", passo_rk4)]:
    erros = []
    for n in [10, 20]:
        x = np.array([1.0, 0.0])
        for _ in range(n):
            x = passo(x, 1 / n)
        erros.append(np.linalg.norm(x - exata))
    print(f"{nome:5s} erro {erros[0]:.2e} -> {erros[1]:.2e}, razão {erros[0] / erros[1]:.1f}")
```

```
Euler erro 5.11e-02 -> 2.53e-02, razão 2.0
RK4   erro 8.33e-07 -> 5.21e-08, razão 16.0
```

Repare no truque para sistemas de segunda ordem: juntamos posição e velocidade em um vetor só. A derivada da posição é a velocidade; a da velocidade vem das forças. A mesma função serve para uma mola ou para um robô de doze juntas.

### Lado a lado, com passo exagerado

Nosso oscilador de 2 kg, 4 N·s/m e 10 N/m, com um passo grosseiro de 0,45 s:

![Órbita exata em verde e Euler em laranja abrindo para fora](/midia/c29.png)

[Ver em 01:15 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4). O sistema real perde energia. Euler inventa energia e a órbita abre.

Espere: a regra não era $h<2T$? Aqui o envelope é $e^{-t}$, $T=1$ s, e 0,45 s deveria sobrar. Só que aquela regra vale para quem decai *sem balançar*. Quem balança tem limite mais apertado. Para massa, mola e amortecedor oscilando, Euler só não explode com

$$
h<\frac bk.
$$

Aqui, $4/10=0{,}4$ s. Com 0,45 s, a órbita cresce 5,5% por passo. E repare no que acontece sem amortecedor: $b=0$, e nenhum passo serve. Guarde isso para a próxima seção.

Com o mesmo passo, o RK4 gruda na curva:

![Órbita exata em verde com os pontos do RK4 em cima dela](/midia/c30.png)

[Ver em 01:30 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4). Refizemos a conta para conferir os erros escritos nas imagens:

<cena-3d nome="euler-ou-rk4"></cena-3d>

```python
import numpy as np

A = np.array([[0.0, 1.0], [-5.0, -2.0]])
h = 0.45
euler = np.array([1.0, 0.0])
rk4 = np.array([1.0, 0.0])
for n in range(1, 8):
    euler = euler + h * A @ euler
    k1 = A @ rk4
    k2 = A @ (rk4 + h * k1 / 2)
    k3 = A @ (rk4 + h * k2 / 2)
    k4 = A @ (rk4 + h * k3)
    rk4 = rk4 + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
t = 7 * h
exata = np.exp(-t) * (np.cos(2 * t) + np.sin(2 * t) / 2)
print(f"t = {t:.2f} s  erro Euler = {abs(euler[0] - exata):.4f} m  erro RK4 = {abs(rk4[0] - exata):.4f} m")
```

```
t = 3.15 s  erro Euler = 1.4466 m  erro RK4 = 0.0039 m
```

## A linha trocada que salva a energia

Simule uma mola sem atrito por muito tempo. A energia deveria ficar parada. Com Euler, ela cresce, e dá para saber quanto. Para $\dot q=v$ e $\dot v=-q$, um passo leva a $q+hv$ e $v-hq$. Eleve ao quadrado e some:

$$
(q+hv)^2+(v-hq)^2=(1+h^2)(q^2+v^2).
$$

Os termos cruzados cancelam, e a energia é multiplicada por $1+h^2$ em *todo* passo, para sempre. Nenhum $h$ salva.

Agora troque uma única coisa: atualize a velocidade primeiro e use a velocidade **nova** para mover a posição. É o **Euler semi-implícito**. O custo é igual, e a energia passa a balançar perto do valor certo em vez de fugir.

![Euler explícito em laranja abrindo em espiral e semi-implícito em verde ficando na órbita](/midia/d40.png)

[Ver no início do filme de física](/midia/hd-05-fisica.mp4). O **Verlet** refina a ideia: meio passo de velocidade, um passo de posição, outro meio passo de velocidade.

![Erro de energia ao longo do tempo: Verlet em verde quase plano, semi-implícito em laranja oscilando mais](/midia/d41.png)

```python
def maior_erro_de_energia(metodo, h, duracao=40.0):
    q, v = 1.0, 0.0
    maior = 0.0
    for _ in range(round(duracao / h)):
        if metodo == "explícito":
            q, v = q + h * v, v - h * q
        elif metodo == "semi-implícito":
            v = v - h * q
            q = q + h * v
        else:
            v = v - h * q / 2
            q = q + h * v
            v = v - h * q / 2
        energia = (q**2 + v**2) / 2
        maior = max(maior, abs(energia - 0.5))
    return maior

for metodo in ["explícito", "semi-implícito", "Verlet"]:
    grosso = maior_erro_de_energia(metodo, 0.1)
    fino = maior_erro_de_energia(metodo, 0.05)
    print(f"{metodo:15s} h=0,1: {grosso:.6f} J   h=0,05: {fino:.6f} J")
```

```
explícito       h=0,1: 26.262059 J   h=0,05: 3.185319 J
semi-implícito  h=0,1: 0.026313 J   h=0,05: 0.012821 J
Verlet          h=0,1: 0.001250 J   h=0,05: 0.000312 J
```

A energia certa é 0,5 J. O Euler explícito terminou com mais de 50 vezes isso. Metade do passo divide o erro do semi-implícito por 2 e o do Verlet por 4. Métodos dessa família se chamam **simpléticos**, e por isso motores de jogo e o integrador padrão do MuJoCo usam parentes do semi-implícito. Eles também têm limite: nesta mola, com $h$ acima de 2 s, explodem.

:::note

Conservar energia não é acertar a posição. Um método pode ficar na órbita certa e, aos poucos, se atrasar nela.

:::

## Duas escalas de tempo na mesma equação

*Pode pular na primeira leitura. Volte quando uma simulação exigir passos ridiculamente pequenos.*

Um robô mistura coisas lentas, como atravessar a sala, com coisas rápidas, como a corrente no motor. Equações assim são chamadas de *stiff*. Um exemplo com dois relógios:

$$
\dot x=-x,\qquad\dot y=-1000y.
$$

O $y$ some em poucos milissegundos e ninguém mais liga para ele. Mas Euler continua preso ao limite dele: $h<2T=2$ ms, para sempre, mesmo que só $x$ interesse.

![Modo lento quase constante e modo rápido morrendo em poucos milissegundos](/midia/d42.png)

[Ver em 00:30 do filme de física](/midia/hd-05-fisica.mp4). A saída é calcular a inclinação no *fim* do passo, onde você ainda não está. É o **Euler implícito**:

$$
y_{n+1}=y_n+h(-1000\,y_{n+1})\quad\Rightarrow\quad y_{n+1}=\frac{y_n}{1+1000h}.
$$

O fator fica sempre entre 0 e 1, para qualquer $h$ positivo. Nunca explode. O preço: em um sistema geral, cada passo exige resolver uma equação.

![Com passo de 2,4 ms o método explícito cresce em zigue-zague e o implícito decai](/midia/d43.png)

A imagem usa a palavra "rigidez" para isso. Não confunda com a rigidez $k$ de uma mola, embora molas muito duras sejam a causa mais comum do problema.

```python
import numpy as np
from scipy.integrate import solve_ivp

def dois_relogios(t, x):
    lento, rapido = x
    return [-lento, -1000 * rapido]

for metodo in ["RK45", "Radau", "BDF"]:
    s = solve_ivp(dois_relogios, (0, 1), [1.0, 1.0], method=metodo, rtol=1e-6, atol=1e-9)
    print(f"{metodo:5s} avaliações = {s.nfev:4d}  fatorações = {s.nlu:2d}  erro = {abs(s.y[0, -1] - np.exp(-1)):.1e}")

h = 0.0024
explicito = (1 - 1000 * h) ** 10
implicito = 1 / (1 + 1000 * h) ** 10
print(f"modo rápido após 10 passos de 2,4 ms: explícito {explicito:.1f}, implícito {implicito:.1e}")
```

```
RK45  avaliações = 2342  fatorações =  0  erro = 3.9e-16
Radau avaliações =  770  fatorações = 40  erro = 7.5e-10
BDF   avaliações =  332  fatorações = 34  erro = 8.4e-07
modo rápido após 10 passos de 2,4 ms: explícito 28.9, implícito 4.8e-06
```

O RK45 deu conta, mas foi obrigado a rastejar: sete vezes mais avaliações que o BDF. O erro minúsculo dele é efeito colateral dos passos minúsculos, não mérito. A coluna "fatorações" conta os sistemas lineares que os implícitos precisam preparar, o custo escondido.

## Deixe o SciPy escolher o passo

`solve_ivp` ajusta $h$ sozinho para caber em uma tolerância. Você fornece $f(t,x)$, o intervalo, a condição inicial, `rtol` (erro relativo) e `atol` (erro absoluto, na unidade da variável). Para problemas comuns, o padrão RK45 serve. Se demorar demais, tente `Radau` ou `BDF`. A [documentação do SciPy](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html) lista os demais.

Nosso oscilador, agora com 2 N constantes empurrando, deve parar em $F/k=0{,}2$ m. Aos 10 s:

```python
import numpy as np
from scipy.integrate import solve_ivp

def forca_sobre_massa(t, x):
    q, v = x
    return [v, (2 - 4 * v - 10 * q) / 2]

exata = 0.2 * (1 - np.exp(-10) * (np.cos(20) + 0.5 * np.sin(20)))
for h in [0.2, 0.1, 0.05]:
    x = np.zeros(2)
    for _ in range(round(10 / h)):
        x = x + h * np.array(forca_sobre_massa(0, x))
    print(f"Euler h = {h:4.2f} s: {x[0]:.6f} m")
s = solve_ivp(forca_sobre_massa, (0, 10), [0, 0], rtol=1e-9, atol=1e-11)
print(f"solve_ivp:        {s.y[0, -1]:.6f} m; exata: {exata:.6f} m")
```

```
Euler h = 0.20 s: 0.200631 m
Euler h = 0.10 s: 0.200055 m
Euler h = 0.05 s: 0.200002 m
solve_ivp:        0.199992 m; exata: 0.199992 m
```

## Qual usar?

| Situação | Escolha |
| --- | --- |
| Entender ou depurar | Euler, com passo pequeno |
| Movimento suave, boa precisão | RK4 ou `solve_ivp` padrão |
| Simulação longa sem muito atrito | semi-implícito ou Verlet |
| Relógios muito diferentes | implícitos: `Radau`, `BDF` |
| Contatos e juntas | um motor de física, como o MuJoCo |

## Onde isso falha

Todos esses métodos supõem que a força muda suavemente. Um pé batendo no chão não é suave: a velocidade salta. Integrar por cima da batida enterra o pé no piso. É preciso detectar o instante do contato e tratar a batida à parte, como em [Impacto e restituição](/bracos/impacto/), ou usar um contato macio com passo bem pequeno.

E um lembrete de humildade: com passo zero e método perfeito, você resolve exatamente o *modelo*. Se o modelo esqueceu o atrito, a resposta é precisa e errada. Material para mexer: [Modelagem.zip](/midia/modelagem.zip) e [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Treino rápido

1. Um passo de Euler para $\dot v=2-v$, com $v=1$ e $h=0{,}1$
2. O fator de Euler para $\dot y=-4y$ com $h=0{,}1$
3. O maior passo que não explode nessa equação
4. Com Euler, o passo ficou 10 vezes menor. E o erro?
5. O fator do Euler **implícito** para $\dot y=-4y$ com $h=1$

<details>
<summary>Respostas do treino</summary>

1. $1+0{,}1\times(2-1)=1{,}1$
2. $1-0{,}4=0{,}6$
3. $h<2/4=0{,}5$ s
4. Cerca de 10 vezes menor
5. $1/(1+4)=0{,}2$. O explícito daria $-3$ e explodiria

</details>

## Exercícios

**1.** Faça à mão três passos de Euler para $\dot y=-2y$, $y_0=1$, $h=0{,}25$. Compare com $e^{-1{,}5}$.

**2.** Um motor tem constante elétrica de 2 ms e mecânica de 200 ms. Qual é o maior passo estável de Euler se você simular a corrente? E se desprezar o indutor?

**3.** Solte uma massa de 1 m e simule 0,1 s com o Euler semi-implícito, usando $h=0{,}1$ e $h=0{,}05$. A exata é 0,95095 m. O erro cai pela metade?

**4.** Com RK4, o erro é $10^{-3}$ usando $h=0{,}1$. Que passo dá cerca de $10^{-5}$?

**5.** Para $\dot y=-1000(y-\cos t)-\sin t$ com $y(0)=1$, verifique que $y=\cos t$ é solução. Ela é suave. Euler pode usar $h=0{,}01$ s?

<details>

<summary>Resposta 1</summary>

O fator é $1-0{,}5=0{,}5$: 0,5, 0,25, 0,125. O exato em 0,75 s é 0,223. O decaimento está na direção certa, mas com quase metade do valor. Passo grande demais.

</details>

<details>

<summary>Resposta 2</summary>

Com o indutor, $h<2\times2=4$ ms. Sem ele, $h<400$ ms. Desprezar a escala rápida, quando ela não importa, deixa a simulação cem vezes mais folgada.

</details>

<details>

<summary>Resposta 3</summary>

Cai, exatamente:

```python
def queda(passo):
    altura, velocidade = 1.0, 0.0
    for _ in range(round(0.1 / passo)):
        velocidade -= 9.81 * passo
        altura += velocidade * passo
    return altura, velocidade

for passo in [0.1, 0.05]:
    altura, velocidade = queda(passo)
    print(f"h = {passo} s: z = {altura:.6f} m, v = {velocidade:.3f} m/s, erro = {abs(altura - 0.95095):.6f} m")
```

```
h = 0.1 s: z = 0.901900 m, v = -0.981 m/s, erro = 0.049050 m
h = 0.05 s: z = 0.926425 m, v = -0.981 m/s, erro = 0.024525 m
```

A velocidade sai certa nos dois, porque a aceleração é constante. Só a posição erra.

</details>

<details>

<summary>Resposta 4</summary>

O erro precisa cair 100 vezes, e ele vai com $h^4$. O passo cai $100^{1/4}=3{,}16$ vezes: $h\approx0{,}032$.

</details>

<details>

<summary>Resposta 5</summary>

Substituindo $y=\cos t$, o parêntese zera e sobra $\dot y=-\sin t$, que é a derivada do cosseno. Mas qualquer errinho é multiplicado por $1-1000h=-9$ a cada passo. Euler explode com 0,01 s; o limite é 2 ms. A solução ser suave não basta: conta a rapidez com que o sistema corrige desvios.

</details>

**Próximo:** [2.9 · Estado: a memória do sistema](/fisica/estado/)
