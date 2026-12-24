---
title: "1.16 · Equações diferenciais ordinárias"
description: "Solte um barquinho num rio. Em cada ponto, a correnteza diz para onde ir agora. Ela nunca diz onde ele vai parar, mas dá para descobrir. É isso que uma EDO faz."
---

Solte um barquinho de papel num rio. Em cada ponto, a correnteza diz para onde ir **agora**. Ela nunca diz onde o barco vai parar. E mesmo assim, conhecendo a correnteza e o ponto de partida, dá para prever a viagem inteira.

Uma equação diferencial é a correnteza. A solução é a viagem. O robô inteiro é descrito desse jeito: a física diz como as coisas mudam agora, e você quer saber onde ele estará daqui a três segundos. Será que ele para no lugar certo, passa reto ou some no infinito? E dá para saber isso **sem** resolver a equação?

**Antes de começar:** [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/), [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/), [Integrais: somar pequenos pedaços](/matematica/integrais/) e, para a parte de sistemas, [Autovalores](/matematica/autovalores-e-svd/).

Este capítulo cuida da matemática. O carrinho com atrito e a massa com mola estão em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/), que usa o que você vai ver aqui.

## A incógnita é uma função

Em $2x=6$, a resposta é um número. Em

$$
\dot y=-2y
$$

a resposta é uma **função** $y(t)$. A equação só conta uma fofoca sobre ela: "a minha taxa de variação é sempre −2 vezes o meu valor". O ponto em cima é a derivada no tempo.

Achar a função pode dar trabalho. Conferir dá pouco: derive e substitua. Será que $y=3e^{-2t}$ serve?

$$
\dot y=-6e^{-2t}\qquad\text{e}\qquad-2y=-2\cdot3e^{-2t}=-6e^{-2t}.
$$

Bateu, para todo $t$. Agora repita com $5e^{-2t}$ e veja que também serve. Com $Ce^{-2t}$, serve sempre. A equação tem uma **família** de soluções, e falta uma informação para escolher uma delas. É a **condição inicial**, $y(0)$. O rio é o mesmo, mas o barco foi solto em um ponto só.

"Ordinária" quer dizer que a função depende de uma variável só, quase sempre o tempo. Quando ela depende de tempo *e* lugar, a equação vira [parcial](/matematica/edp/), assunto de um aprofundamento, para quando der vontade.

## A ficha técnica

Antes de sair resolvendo, faça três perguntas. A resposta diz qual ferramenta pegar.

**Qual a ordem?** É a da derivada mais alta que aparece. Ordem 1 pede uma condição inicial; ordem 2 pede duas, como posição e velocidade.

**É linear?** A incógnita e as derivadas dela só aparecem multiplicadas por constantes ou por funções do tempo, e somadas. Nada de $y^2$, $\operatorname{sen}y$, $\sqrt y$ nem $y\dot y$. Se for linear, a teoria está pronta. Se não for, cada caso é um caso.

**O tempo aparece sozinho?** Se a regra não muda com o relógio, como em $\dot y=-2y$, ela é **autônoma**. Se há um $t$ solto, como em $\dot y=t-y$, a correnteza muda de hora em hora.

| Equação | De onde vem | Ordem | Linear? | Autônoma? |
| --- | --- | :---: | :---: | :---: |
| $\dot y=-2y$ | carga de um capacitor sumindo | 1 | sim | sim |
| $\dot y=t-y$ | motor lento seguindo uma rampa | 1 | sim | não |
| $\ddot y+2\dot y+10y=0$ | suspensão | 2 | sim | sim |
| $\dot h=-0{,}1\sqrt h$ | tanque esvaziando por um furo | 1 | não | sim |
| $\ddot\theta=-\operatorname{sen}\theta$ | pêndulo | 2 | não | sim |

Uma pegadinha comum: $\dot y=t^2y$ **é** linear. O quadrado está no tempo, não na incógnita.

## Desenhe a correnteza

Pegue $\dot y=t-y$. Ela dá a inclinação da solução em qualquer ponto $(t,y)$, sem resolver nada:

| Ponto $(t,\ y)$ | Inclinação $t-y$ | O que a curva faz ali |
| --- | ---: | --- |
| $(0,\ 1)$ | −1 | desce |
| $(1,\ 1)$ | 0 | está na horizontal |
| $(2,\ 0)$ | 2 | sobe rápido |
| $(3,\ 2)$ | 1 | sobe a 45° |

Faça um risquinho com essa inclinação em cada ponto do papel e você tem o **campo de direções**. Toda solução é uma curva que encosta nos risquinhos por onde passa. Escolha o ponto de partida e siga o fluxo:

<cena-3d nome="campo-de-direcoes"></cena-3d>

Na primeira equação, partidas de cima e de baixo acabam na mesma linha. Quem começou em 3 e quem começou em −3 contam quase a mesma história depois de $t=4$. A equação **esquece** o começo. Dá para ver isso no desenho sem nenhuma conta, e daqui a pouco a conta vai confirmar.

As outras duas equações da cena voltam mais adiante: uma tem um robô teimoso, e a outra foge pelo teto.

## Separar as variáveis

Quando a taxa é um produto, "algo só com $t$" vezes "algo só com $y$", dá para mandar cada um para o seu lado e integrar.

**Na mão.** $\dot y=-2t\,y$, com $y(0)=1$.

1. Escreva $\dfrac{dy}{dt}=-2ty$ e separe: $\dfrac{dy}{y}=-2t\,dt$.
2. Integre os dois lados: $\ln|y|=-t^2+C$.
3. Aplique a exponencial: $y=Ke^{-t^2}$, com $K=\pm e^C$.
4. Use a condição inicial: $1=Ke^0$, então $K=1$.

$$
y=e^{-t^2}.
$$

É a curva em forma de sino de [Probabilidade e estatística para robôs](/matematica/probabilidade/). Ela também é solução de uma EDO, quem diria.

Tratar $dy/dt$ como fração parece trapaça, mas é a regra da cadeia disfarçada: $\frac{1}{y}\frac{dy}{dt}$ é a derivada de $\ln|y|$ no tempo.

### O tanque que esvazia de verdade

Um robô pulverizador tem um tanque com um furo embaixo. Quanto mais água, maior a pressão, mais rápido vaza. A altura $h$, em metros, segue $\dot h=-k\sqrt h$. Tome $k=0{,}1$ (em $\sqrt{\text m}$/s) e comece com 0,25 m:

$$
\frac{dh}{\sqrt h}=-k\,dt\quad\Rightarrow\quad2\sqrt h=-kt+C.
$$

Em $t=0$, $C=2\sqrt{0{,}25}=1$. Então

$$
h=\left(\frac{1-0{,}1\,t}{2}\right)^2.
$$

O tanque zera em $t=10$ s. Zera mesmo, ao contrário da exponencial, que fica devendo para sempre. A diferença é a raiz: perto do fundo, $\sqrt h$ é bem maior que $h$, e o vazamento não perde o fôlego.

Cuidado depois disso: a fórmula é um quadrado, e com $t>10$ ela diz que o tanque volta a encher sozinho. Ela vale até secar. Depois, $h=0$.

## Fator integrante: a de primeira ordem que não separa

Em $\dot y=t-y$ não há como separar: é uma soma, não um produto. Junte o $y$ do lado esquerdo:

$$
\dot y+y=t.
$$

Agora o truque. Multiplique tudo por $e^t$:

$$
e^t\dot y+e^ty=te^t.
$$

Olhe para a esquerda e lembre da regra do produto. Aquilo é exatamente a derivada de $e^ty$. A equação virou

$$
\frac{d}{dt}\left(e^ty\right)=te^t,
$$

e é só integrar. Por partes, $\int te^t\,dt=(t-1)e^t+C$. Divida por $e^t$:

$$
y=t-1+Ce^{-t}.
$$

Com $y(0)=1$, sai $1=-1+C$, logo $C=2$. Em 3 s, $y=2+2e^{-3}=2{,}0996$. Coloque a cena no valor inicial 1 e confira.

Leia a resposta em duas partes. $Ce^{-t}$ é a lembrança do começo, e ela morre. É por isso que todas as partidas se juntavam no desenho. O que sobra é $t-1$: a saída acompanha a rampa $t$, **1 segundo atrasada, para sempre**. Quem já mandou um motor seguir uma referência que não para de subir conhece esse atraso.

De onde veio o $e^t$? Para $\dot y+p(t)\,y=q(t)$, procure um $\mu$ que transforme $\mu\dot y+\mu py$ em $\frac{d}{dt}(\mu y)=\mu\dot y+\dot\mu y$. Precisa de $\dot\mu=p\mu$, que se separa:

$$
\mu(t)=e^{\int p(t)\,dt}.
$$

Esse é o **fator integrante**. Aqui $p=1$ e $\mu=e^t$. A receita serve para toda EDO linear de primeira ordem; o que pode travar é a integral do fim.

Confira com duas ferramentas independentes:

```python
import sympy as sp
from scipy.integrate import solve_ivp

t = sp.symbols("t")
y = sp.Function("y")
exata = sp.dsolve(sp.Eq(y(t).diff(t), t - y(t)), ics={y(0): 1}).rhs
print("exata:", exata)

numerica = solve_ivp(lambda t, y: t - y, (0, 3), [1.0], rtol=1e-9, atol=1e-11)
print(f"em 3 s: exata {float(exata.subs(t, 3)):.4f}, numérica {numerica.y[0, -1]:.4f}")
```

```text
exata: t - 1 + 2*exp(-t)
em 3 s: exata 2.0996, numérica 2.0996
```

**Mude e preveja.** Troque a equação por $\dot y=2(t-y)$. O atraso em relação à rampa aumenta ou diminui? Chute, rode com $t=3$ e compare com 3. (Diminui: vira $y\to t-\tfrac12$. Quem reage duas vezes mais rápido se atrasa metade.)

## Segunda ordem: o chute que sempre funciona

Agora $a\ddot y+b\dot y+cy=0$, com $a$, $b$ e $c$ constantes. Precisamos de uma função que, derivada, continue parecida consigo mesma, para que as três parcelas possam se cancelar. Quem faz isso é a exponencial. Chute $y=e^{rt}$: cada derivada solta um $r$, e

$$
(ar^2+br+c)\,e^{rt}=0.
$$

A exponencial nunca é zero, então sobra a **equação característica**, $ar^2+br+c=0$. A EDO virou Bhaskara. São duas raízes, e três finais possíveis.

**1. Duas raízes reais.** $y=C_1e^{r_1t}+C_2e^{r_2t}$.

Na mão: $\ddot y+3\dot y+2y=0$, com $y(0)=1$ e $\dot y(0)=0$. A equação característica é $r^2+3r+2=(r+1)(r+2)=0$, com raízes −1 e −2. Então $y=C_1e^{-t}+C_2e^{-2t}$ e $\dot y=-C_1e^{-t}-2C_2e^{-2t}$. Em $t=0$ todas as exponenciais valem 1, e as condições pedem $C_1+C_2=1$ e $-C_1-2C_2=0$. Logo $C_1=2$, $C_2=-1$ e

$$
y=2e^{-t}-e^{-2t}.
$$

**2. Uma raiz repetida.** Só apareceu uma exponencial, e precisamos de duas funções. A outra é $te^{rt}$, e a solução é $y=(C_1+C_2t)e^{rt}$. Para $\ddot y+2\dot y+y=0$, com as mesmas condições, sai $(1+t)e^{-t}$.

De onde veio esse $t$? (Pode pular.) Imagine as raízes quase iguais, $r$ e $r+h$. A combinação $\dfrac{e^{(r+h)t}-e^{rt}}{h}$ também é solução, e quando $h\to0$ ela é a derivada de $e^{rt}$ em relação a $r$, que dá $te^{rt}$. É um [limite](/matematica/limites/) $0/0$ trabalhando de graça.

**3. Raízes complexas**, $\alpha\pm j\beta$, quando Bhaskara pede raiz de número negativo. O $j$ é o número inventado para isso, com $j^2=-1$. Assim, $\sqrt{-36}=6j$. (Em matemática se escreve $i$; em engenharia, $i$ já é corrente.) Você não precisa saber operar com ele agora, só separar as duas partes: $\alpha$, a parte real, vira um envelope, e $\beta$, a que acompanha o $j$, vira uma oscilação.

$$
y=e^{\alpha t}\left(C_1\cos\beta t+C_2\operatorname{sen}\beta t\right).
$$

Na mão: $\ddot y+2\dot y+10y=0$ tem raízes $-1\pm3j$. De $y(0)=1$ sai $C_1=1$. A derivada em zero é $\alpha C_1+\beta C_2=-1+3C_2=0$, então $C_2=\tfrac13$ e $y=e^{-t}\left(\cos3t+\tfrac13\operatorname{sen}3t\right)$: balança a 3 rad/s enquanto encolhe. O porquê de um número complexo girar está em [Números complexos, Laplace e função de transferência](/fisica/laplace/).

O que esses três casos significam em uma suspensão de verdade, com amortecimento, nome e gráfico para cada um, está em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

```python
import sympy as sp

t = sp.symbols("t", real=True)
y = sp.Function("y")
partida = {y(0): 1, y(t).diff(t).subs(t, 0): 0}

for b, c in [(3, 2), (2, 1), (2, 10)]:
    equacao = sp.Eq(y(t).diff(t, 2) + b * y(t).diff(t) + c * y(t), 0)
    solucao = sp.dsolve(equacao, ics=partida).rhs
    print(f"b = {b}, c = {c:2d}:  y =", sp.simplify(solucao))
```

```text
b = 3, c =  2:  y = (2*exp(t) - 1)*exp(-2*t)
b = 2, c =  1:  y = (t + 1)*exp(-t)
b = 2, c = 10:  y = (sin(3*t)/3 + cos(3*t))*exp(-t)
```

### E quando tem alguém empurrando?

Com um lado direito, como $\ddot y+3\dot y+2y=4$, a resposta é uma soma: **uma** solução qualquer da equação completa mais **toda** a família da equação com zero. Tente uma constante: $2y=4$, então $y=2$ serve. A solução geral é $2+C_1e^{-t}+C_2e^{-2t}$. As exponenciais são a chegada; o 2 é onde ele fica. Isso só funciona porque a equação é linear. Em equação não linear, soma de soluções não é solução, e a festa acaba.

## Várias equações de mãos dadas

A bobina do motor está a 90 °C e a carcaça, a 30 °C. Uma esquenta a outra. Suponha as duas com a mesma capacidade de guardar calor e nenhuma perda para o ar; a taxa de troca é 1 por minuto, vezes a diferença:

$$
\dot x_1=-(x_1-x_2),\qquad\dot x_2=x_1-x_2.
$$

Não dá para resolver a primeira sem conhecer a segunda, e vice-versa. Empilhe:

$$
\dot{\mathbf x}=A\mathbf x,\qquad A=\begin{bmatrix}-1&1\\1&-1\end{bmatrix}.
$$

E se a gente trocasse as perguntas? Em vez de "quanto vale cada uma", pergunte pela **soma** e pela **diferença**:

* $\dot x_1+\dot x_2=0$. A soma não muda: 120, sempre.
* $\dot x_1-\dot x_2=-2(x_1-x_2)$. A diferença cai como $60e^{-2t}$.

Cada pergunta virou uma equação solitária. Metade da soma mais ou menos metade da diferença:

$$
x_1=60+30e^{-2t},\qquad x_2=60-30e^{-2t}.
$$

As duas terminam em 60 °C. O que fizemos no olho foi trocar para as direções dos **autovetores** de $A$, $(1,1)$ e $(1,-1)$, com autovalores 0 e −2. Em qualquer sistema linear é assim: autovetor diz qual combinação evolui sozinha, autovalor diz em que ritmo.

A versão compacta imita o caso de um número só, em que $\dot x=ax$ dá $e^{at}x_0$:

$$
\mathbf x(t)=e^{At}\mathbf x(0).
$$

Essa **exponencial de matriz** tem a série de Taylor de sempre, com matriz no lugar do número. Quando $A=V\Lambda V^{-1}$, dá para calcular sem somar infinitas parcelas: $e^{At}=Ve^{\Lambda t}V^{-1}$, e a do meio é só a exponencial de cada autovalor na diagonal.

```python
import numpy as np
from scipy.linalg import expm

A = np.array([[-1.0, 1.0], [1.0, -1.0]])
x0 = np.array([90.0, 30.0])

autovalores, V = np.linalg.eig(A)
for t in [0.0, 0.5, 2.0]:
    na_mao = np.array([60 + 30 * np.exp(-2 * t), 60 - 30 * np.exp(-2 * t)])
    por_modos = V @ np.diag(np.exp(autovalores * t)) @ np.linalg.inv(V) @ x0
    pronta = expm(A * t) @ x0
    print(t, na_mao.round(3), por_modos.round(3), pronta.round(3))
```

```text
0.0 [90. 30.] [90. 30.] [90. 30.]
0.5 [71.036 48.964] [71.036 48.964] [71.036 48.964]
2.0 [60.549 59.451] [60.549 59.451] [60.549 59.451]
```

Três caminhos, a mesma temperatura. Guarde essa dupla de pedaços trocando calor. Em [Equações diferenciais parciais](/matematica/edp/) ela vira uma fila inteira.

E a segunda ordem? Entra aqui também: chame a velocidade de variável nova e $\ddot y+3\dot y+2y=0$ vira um sistema de duas de primeira, com autovalores −1 e −2, as mesmas raízes de antes. [Estado: a memória do sistema](/fisica/estado/) faz isso com calma.

## Sempre existe resposta? É uma só?

Pode pular na primeira leitura e ir direto para "Onde ele para, e se ele volta", que é o que você mais vai usar. Só leve daqui uma frase: em equação bem-comportada, duas soluções nunca se cruzam.

Duas perguntas de advogado que evitam noites perdidas. Para $\dot y=f(t,y)$ e um ponto de partida:

* **Existe?** Se $f$ é contínua ali, existe uma solução, pelo menos por algum tempo.
* **É única?** Se, além disso, a inclinação não muda com rapidez infinita quando você mexe um pouquinho em $y$, é única. Basta que $\partial f/\partial y$ exista e seja contínua por perto.

Unicidade tem uma imagem ótima: **duas soluções nunca se cruzam**. Se cruzassem, do cruzamento sairiam dois futuros. Volte à cena e procure um cruzamento. Elas chegam perto, encostam na sua vista, e não cruzam.

**Quando não é única.** No tanque, $f=-k\sqrt h$, e a derivada de $\sqrt h$ explode em $h=0$. Encontrar o tanque seco agora não diz quando ele secou: pode ter sido há um minuto ou ontem. Várias histórias passam pelo mesmo ponto. Para a frente está tudo certo, e é o passado que se perdeu.

**Quando não dura.** Resolva $\dot y=y^2$, com $y(0)=1$: separe, $-1/y=t+C$, com $C=-1$, e

$$
y=\frac1{1-t}.
$$

Em $t=0{,}9$ vale 10. Em $t=0{,}99$, 100. Em $t=1$, acabou. A equação é suave e comportada, e a solução foge para o infinito em tempo **finito**. Escolha a terceira equação na cena e veja a curva sair pelo teto. O "por algum tempo" lá de cima não era enfeite.

## Onde ele para, e se ele volta

Boa parte das perguntas de robótica dispensa a solução inteira. Você só quer saber onde o sistema descansa e se ele volta para lá depois de um empurrão.

Pegue $\dot y=6-2y$. Em $y=3$ a taxa é zero: ele descansa ali. Em 3,1 a taxa é −0,2, e ele desce. Em 2,9 é +0,2, e ele sobe. Dos dois lados, volta para 3. Agora troque o sinal, $\dot y=2y-6$. Continua parado em 3, mas em 3,1 a taxa é +0,2, e ele vai embora.

Em $\dot y=f(y)$, o **equilíbrio** é onde a taxa zera: $f(y^*)=0$. Para saber se ele é estável, olhe em volta. Se logo acima de $y^*$ a taxa é negativa e logo abaixo é positiva, os dois lados empurram de volta. Em contas, isso é $f'(y^*)<0$. Com $f'(y^*)>0$, qualquer empurrão cresce.

**O robô teimoso.** Um robô corrige o rumo girando proporcionalmente ao seno do erro de rumo $e$, em radianos:

$$
\dot e=-2\operatorname{sen}e.
$$

O seno zera em $e=0$, que é o rumo certo, e em $e=\pi$, apontando **exatamente para trás**. Derive: $f'(e)=-2\cos e$.

* Em $0$: $f'=-2$. Estável, e perto dali o erro cai como $e^{-2t}$.
* Em $\pi$: $f'=+2$. Instável, mas é equilíbrio. Um robô apontado perfeitamente ao contrário acha que está tudo ótimo e não gira.

Na prática nenhum erro é exatamente $\pi$. O problema é estar *quase* lá. Separando as variáveis dá para chegar a $\tan(e/2)=\tan(e_0/2)\,e^{-2t}$, e daí tirar o tempo para o erro cair a 5°:

```python
import numpy as np
from scipy.integrate import solve_ivp

def rumo(t, e):
    return -2 * np.sin(e)

def chegou(t, e):
    return e[0] - np.radians(5)
chegou.terminal = True

for graus in [30, 90, 179, 179.9]:
    inicio = np.radians(graus)
    s = solve_ivp(rumo, (0, 20), [inicio], events=chegou, rtol=1e-9, atol=1e-11)
    formula = 0.5 * np.log(np.tan(inicio / 2) / np.tan(np.radians(2.5)))
    print(f"partindo de {graus:5} graus: {s.t[-1]:.2f} s   (fórmula: {formula:.2f} s)")
```

```text
partindo de    30 graus: 0.91 s   (fórmula: 0.91 s)
partindo de    90 graus: 1.57 s   (fórmula: 1.57 s)
partindo de   179 graus: 3.94 s   (fórmula: 3.94 s)
partindo de 179.9 graus: 5.09 s   (fórmula: 5.09 s)
```

Virar de 179° demora mais que o dobro de virar de 90°, e quase todo o tempo extra é gasto hesitando perto de $\pi$. É a segunda equação da cena: ponha o valor inicial em 3,12 e veja o platô. A solução de verdade, com um comando que não enfraquece lá atrás, é usar o próprio erro, ajustado para ficar entre $-\pi$ e $\pi$, no lugar do seno.

<cena-3d nome="robo-teimoso"></cena-3d>

Em um sistema com várias variáveis, o papel de $f'$ é do Jacobiano, e o do sinal é da parte real dos autovalores: todas negativas, os desvios pequenos morrem; alguma positiva, ele cai. Quando a parte real é zero, a linearização se cala. A história completa, com energia no lugar da conta, está em [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/).

## Quando só o computador resolve

As receitas deste capítulo cobrem quase tudo que é linear e algumas não lineares com sorte. O resto não tem fórmula feita com seno, exponencial e companhia. Não é preguiça sua. Muitas vezes essa fórmula não existe.

O pêndulo $\ddot\theta=-\operatorname{sen}\theta$ já cai aí (tempo medido em unidades de $\sqrt{L/g}$). Para ângulo pequeno a gente troca $\operatorname{sen}\theta$ por $\theta$, e o período é $2\pi\approx6{,}283$, seja qual for a amplitude. E se a amplitude for grande?

```python
import numpy as np
from scipy.integrate import solve_ivp

def pendulo(t, x):
    angulo, velocidade = x
    return [velocidade, -np.sin(angulo)]

def passou_embaixo(t, x):
    return x[0]
passou_embaixo.terminal = True

for graus in [5, 30, 90, 170]:
    s = solve_ivp(pendulo, (0, 50), [np.radians(graus), 0], events=passou_embaixo, rtol=1e-10, atol=1e-12)
    periodo = 4 * s.t[-1]
    print(f"{graus:3d} graus: período {periodo:.3f}   ({periodo / (2 * np.pi):.3f} vezes o linear)")
```

```text
  5 graus: período 6.286   (1.000 vezes o linear)
 30 graus: período 6.393   (1.017 vezes o linear)
 90 graus: período 7.416   (1.180 vezes o linear)
170 graus: período 15.327   (2.439 vezes o linear)
```

Até 30° a fórmula linear erra menos de 2%. A 170° ela erra feio, porque o pêndulo passa um tempão indeciso lá em cima. Mesmo platô do robô teimoso, mesmo motivo: equilíbrio instável por perto.

O que o `solve_ivp` faz por dentro é seguir os risquinhos do campo de direções em passos pequenos. Como escolher o passo, e o que acontece quando ele é grande demais, é assunto de [Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/).

## Onde isso falha

EDO supõe que a taxa de agora depende do estado de **agora**. Se o seu controlador recebe a imagem da câmera com 100 ms de atraso, a taxa depende do passado, e a equação é de outro tipo, com atraso. Oscilações que a EDO jurava impossíveis aparecem. [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/) trata disso.

Batida, troca de marcha e relé também fogem do script: a regra muda de repente e o $f$ deixa de ser contínuo. E sorteios, como o ruído de um sensor, pedem ainda outra matemática. Em todos esses casos o campo de direções continua sendo um bom rascunho, mas não a palavra final.

## Treino rápido

1. Ordem de $\ddot y+t\dot y=y^3$. É linear?
2. $\dot y=t^2y$ é linear?
3. Verifique se $y=t^2$ resolve $t\dot y=2y$.
4. Resolva $\dot y=5$, com $y(0)=2$.
5. Resolva $\dot y=-3y$, com $y(0)=4$.
6. Raízes características de $\ddot y-y=0$. O zero é estável?
7. Fator integrante de $\dot y+4y=1$
8. Equilíbrios de $\dot y=y(1-y)$
9. Quantas condições iniciais pede uma EDO de ordem 3?
10. Forma da solução de $\ddot y+9y=0$

<details>
<summary>Respostas do treino</summary>

1. Ordem 2, não linear por causa do $y^3$
2. Sim: $t^2$ é só um coeficiente que muda com o tempo
3. $t\cdot2t=2t^2$. Resolve
4. $y=2+5t$
5. $y=4e^{-3t}$
6. $r=\pm1$. Instável: a parcela $e^t$ cresce
7. $e^{4t}$
8. 0 e 1. Como $f'=1-2y$, o 0 é instável e o 1 é estável
9. Três
10. $C_1\cos3t+C_2\operatorname{sen}3t$

</details>

## Exercícios

**1.** Um capacitor se descarrega com $\dot V=-V/T$, com $T=0{,}2$ s e $V(0)=12$ V. Resolva por separação. Em quanto tempo a tensão chega a 3 V?

<details>
<summary>Resposta 1</summary>

$V=12e^{-t/0{,}2}$. Com $V=3$, $e^{-t/0{,}2}=1/4$, então $t=0{,}2\ln4=0{,}277$ s. São duas "meias-vidas" de $0{,}2\ln2=0{,}139$ s.

</details>

**2.** O tanque do capítulo ganhou um furo maior e $k$ dobrou. Em quanto tempo ele esvazia? E se, com o furo original, a altura inicial for quatro vezes maior?

<details>
<summary>Resposta 2</summary>

O tempo para secar é $2\sqrt{h_0}/k$. Com $k=0{,}2$, 5 s. Com $h_0=1$ m e $k=0{,}1$, 20 s. Quatro vezes mais água leva só o dobro do tempo, porque ela sai com mais pressão no começo.

</details>

**3.** Resolva $\dot y+2y=6$ com $y(0)=0$, por fator integrante. Qual é o equilíbrio?

<details>
<summary>Resposta 3</summary>

$\mu=e^{2t}$, e $\frac{d}{dt}(e^{2t}y)=6e^{2t}$. Integrando, $e^{2t}y=3e^{2t}+C$, então $y=3+Ce^{-2t}$. Com $y(0)=0$, $C=-3$ e $y=3(1-e^{-2t})$. O equilíbrio é 3, onde $6-2y=0$, e é estável.

</details>

**4.** Resolva $\ddot y+4\dot y+13y=0$, com $y(0)=2$ e $\dot y(0)=0$.

<details>
<summary>Resposta 4</summary>

$r=\frac{-4\pm\sqrt{16-52}}{2}=-2\pm3j$. De $y(0)=2$, $C_1=2$. Em zero, $\dot y=-2C_1+3C_2=0$, então $C_2=4/3$. Logo $y=e^{-2t}\left(2\cos3t+\tfrac43\operatorname{sen}3t\right)$.

</details>

**5.** Na troca de calor, a carcaça agora guarda o triplo de calor da bobina: $\dot x_1=-(x_1-x_2)$ e $\dot x_2=\tfrac13(x_1-x_2)$. Com 90 °C e 30 °C, onde as duas se encontram?

<details>
<summary>Resposta 5</summary>

Procure o que se conserva: $\dot x_1+3\dot x_2=0$, então $x_1+3x_2=180$ para sempre. No fim as duas são iguais, $4x=180$, e a temperatura é 45 °C. A diferença cai como $60e^{-4t/3}$, mais devagar que antes, porque a carcaça pesada resiste mais.

</details>

**6.** Encontre e classifique os equilíbrios de $\dot y=y-y^3$. Para onde vai quem parte de 0,01? E de −0,01?

<details>
<summary>Resposta 6</summary>

$y(1-y^2)=0$ em −1, 0 e 1. A derivada é $1-3y^2$: vale 1 em zero, instável, e −2 em $\pm1$, estáveis. Quem parte de 0,01 vai para 1; de −0,01, vai para −1. Dois centésimos de diferença no começo decidem o destino. Como soluções não se cruzam, ninguém passa de um lado para o outro do zero.

</details>

**Próximo:** [2.1 · Massa, força e as leis de Newton](/fisica/leis-de-newton/)
