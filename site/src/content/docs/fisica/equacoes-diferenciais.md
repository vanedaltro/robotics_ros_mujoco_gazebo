---
title: "2.7 · Equações diferenciais do movimento"
description: "Um robô passa em um buraco e o corpo balança. Pode balançar três vezes e parar, voltar devagar como porta de elevador, ou, com azar, balançar cada vez mais. As peças…"
---

Um robô passa em um buraco e o corpo balança. Pode balançar três vezes e parar, voltar devagar como porta de elevador, ou, com azar, balançar cada vez mais. As peças são as mesmas: massa, mola e amortecedor. O que decide entre os três filmes?

Uma equação em que a incógnita não é um número. É uma *história inteira*.

**Antes de começar:** [Derivadas: a taxa de variação](/matematica/derivadas/), [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/) e [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/).

Se você passou por [Equações diferenciais ordinárias](/matematica/edo/), as primeiras contas são revisão. O que entra de novo é a física: de onde a equação vem e o que cada número dela quer dizer.

## O que é uma equação diferencial

Em uma equação comum, como $2x=6$, você procura um número. Em uma **equação diferencial ordinária** (EDO), você procura uma *função* do tempo, e a pista que recebe envolve a derivada dela.

A segunda lei é a fábrica de EDOs da robótica. A força depende da velocidade, e a velocidade muda por causa da força. As duas ficam correndo uma atrás da outra.

Para achar *uma* história, faltam as **condições iniciais**: como as coisas estavam em $t=0$. A mesma mola solta de 1 cm ou de 10 cm segue a mesma equação e conta histórias diferentes.

## Primeira ordem: o carrinho que quer chegar a 2 m/s

Carrinho de massa $m=2$ kg, motor empurrando com $F=4$ N, atrito viscoso $b=2$ N·s/m. A segunda lei:

$$
m\dot v=F-bv.
$$

Antes de resolver, *leia* a equação. Parado, $v=0$ e a aceleração é $4/2=2$ m/s². A 1 m/s, o atrito come 2 N e a aceleração cai para 1. A 2 m/s, o atrito come tudo, a aceleração zera e ele fica em $v_\infty=F/b=2$ m/s. Já sabemos o começo, o fim e que a curva vai deitando. Falta a fórmula.

### Resolvendo por separação

Divida tudo por $m$ e ponha $b/m$ em evidência:

$$
\frac{dv}{dt}=\frac bm\left(v_\infty-v\right).
$$

Separe: tudo que tem $v$ de um lado, tudo que tem $t$ do outro.

$$
\frac{dv}{v_\infty-v}=\frac bm\,dt
$$

Integre os dois lados. O da esquerda dá um logaritmo, com um sinal menos por causa do $-v$:

$$
-\ln(v_\infty-v)=\frac bmt+C.
$$

Desconfiou do sinal? Derive de volta: $-\ln(v_\infty-v)$ dá $-\dfrac{1}{v_\infty-v}\times(-1)=\dfrac{1}{v_\infty-v}$. É o que estava na integral.

Troque o sinal e aplique a exponencial:

$$
v_\infty-v=K\,e^{-bt/m},\qquad K=e^{-C}.
$$

Partindo do repouso, $v(0)=0$, então $K=v_\infty$:

$$
v(t)=v_\infty\left(1-e^{-t/T}\right),\qquad T=\frac mb.
$$

$T$ é a **constante de tempo**, em segundos. É a que na [exponencial](/matematica/exponencial-e-taylor/) chamamos de $\tau$; aqui a letra $\tau$ fica para o torque. Aqui vale 1 s. Depois de $T$ o carrinho tem 63% da velocidade final; depois de $3T$, 95%; depois de $5T$, mais de 99%. Guarde esses números, porque eles servem para qualquer sistema de primeira ordem: motor, capacitor, café esfriando.

![Curva da velocidade subindo e se aproximando de 2 m/s](/midia/edo.png)

A letra e o número no título da imagem são de uma edição anterior. [Ver a animação da curva](/midia/edo.mp4).

Para a posição, integre $v=2(1-e^{-t})$ desde zero:

$$
x(t)=2\left(t-1+e^{-t}\right).
$$

Em 3 s o carrinho andou 4,10 m, e não os 6 m de quem já tivesse saído a 2 m/s. A diferença é o preço do arranque.

O SymPy resolve no papel e o SciPy resolve em números. Os dois têm de concordar:

```python
import sympy as sp
from scipy.integrate import solve_ivp

t = sp.symbols("t", nonnegative=True)
v = sp.Function("v")
equacao = sp.Eq(2 * v(t).diff(t), 4 - 2 * v(t))
exata = sp.dsolve(equacao, ics={v(0): 0}).rhs
print("exata:", exata)

numerica = solve_ivp(lambda t, v: (4 - 2 * v) / 2, (0, 3), [0.0], rtol=1e-9, atol=1e-11)
print(f"em 3 s: exata {float(exata.subs(t, 3)):.6f}, numérica {numerica.y[0, -1]:.6f} m/s")
```

```
exata: 2 - 2*exp(-t)
em 3 s: exata 1.900426, numérica 1.900426 m/s
```

**Experimento.** Dobre a massa. Ela está escondida em dois lugares: o `2` antes de `v(t).diff(t)` e o `/ 2` do `solve_ivp`. Preveja a velocidade final e a velocidade em 3 s. Uma muda e a outra não. (Em 3 s: 1,554 m/s, porque $T$ virou 2 s.)

<details>

<summary>E se a força do motor mudar com o tempo? O fator integrante</summary>

Com $F(t)$ variável, não dá para separar. O truque é multiplicar $\dot v+\frac bmv=\frac{F(t)}m$ por $e^{bt/m}$. O lado esquerdo vira a derivada de um produto, pela regra do produto: $\frac{d}{dt}\left(e^{bt/m}v\right)=e^{bt/m}\,\frac{F(t)}{m}$.

Integre de 0 a $t$ e divida pela exponencial: $v(t)=e^{-bt/m}v(0)+\int_0^te^{-b(t-\tau)/m}\,\frac{F(\tau)}{m}\,d\tau$.

Leia assim: a velocidade é a lembrança do começo, desbotando, mais a soma de todos os empurrões passados, cada um dado em um instante $\tau$. Os antigos ($t-\tau$ grande) já quase não contam. Aqui $\tau$ é tempo, não torque.

</details>

## Segunda ordem: massa, mola e amortecedor

Agora a suspensão. $x$ é o quanto a massa saiu do equilíbrio. A mola puxa de volta com $-kx$ e o amortecedor freia com $-b\dot x$:

$$
m\ddot x=F-b\dot x-kx\quad\Longleftrightarrow\quad m\ddot x+b\dot x+kx=F.
$$

Por que os sinais ficam todos positivos do lado esquerdo? Porque mola e amortecedor *resistem*, e passaram para lá. Se algum aparecer negativo ali, seu robô tem uma mola que empurra para longe ou um atrito que acelera.

![Mola e massa em três dimensões, com a posição indicada](/midia/c24.png)

[Ver a massa balançando, no início do filme de equações diferenciais](/midia/hd-04-equacoes-diferenciais-3d.mp4). As imagens chamam a posição de $q$, e a numeração gravada nelas é de uma edição anterior.

![Massa presa a uma mola oscilando em torno do equilíbrio, com picos cada vez menores](/midia/b14.png)

Neste outro filme, repare nos picos encolhendo: é o amortecedor trabalhando. [Ver em 05:12](/midia/robotica-manim.mp4).

### Sem amortecedor: o balanço eterno

Com $b=0$ e $F=0$ sobra $\ddot x=-\frac kmx$. Que função, derivada duas vezes, vira ela mesma com sinal trocado? Seno e cosseno. Teste $x=\cos(\omega_nt)$: $\ddot x=-\omega_n^2\cos(\omega_nt)$. Funciona se

$$
\omega_n=\sqrt{\frac km}.
$$

É a **frequência natural**, em rad/s. Mola dura, balanço rápido. Massa grande, balanço lento. O período é $2\pi/\omega_n$. Com 2 kg e 8 N/m, $\omega_n=2$ rad/s e cada vai e vem dura 3,14 s. Sem amortecedor, os picos não encolhem nunca.

### Com amortecedor: três personalidades

Tente uma solução $x=e^{rt}$. Cada derivada solta um $r$, e a exponencial, que nunca é zero, cancela:

$$
mr^2+br+k=0\quad\Rightarrow\quad r=\frac{-b\pm\sqrt{b^2-4mk}}{2m}.
$$

A EDO virou uma equação do segundo grau, dessas da escola. Quem decide a personalidade é o que está dentro da raiz. O ponto de virada é $b^2=4mk$, ou $b=2\sqrt{km}$, o **amortecimento crítico**. A proporção entre o seu amortecimento e o crítico tem nome:

$$
\zeta=\frac{b}{2\sqrt{km}}.
$$

Zeta, o **coeficiente de amortecimento**, não tem unidade.

| $\zeta$ | Nome | O que o robô faz |
| --- | --- | --- |
| menor que 1 | subamortecido | passa do ponto e oscila até parar |
| igual a 1 | crítico | volta o mais rápido possível sem oscilar |
| maior que 1 | superamortecido | volta sem oscilar, com preguiça |

![Três respostas: verde oscila, laranja é crítica e azul volta devagar](/midia/d1.png)

Verde é o subamortecido, laranja o crítico e azul o superamortecido. [Ver as três curvas sendo desenhadas](/midia/d1.mp4).

Parece contradição que *mais* amortecimento deixe a volta mais lenta. Pense em uma porta com mola hidráulica apertada demais: ela leva um minuto para fechar.

Arraste o amortecimento e tente vencer o crítico.

<cena-3d nome="tres-amortecimentos"></cena-3d>

Para $m=2$ kg e $k=8$ N/m, o crítico é $2\sqrt{16}=8$ N·s/m:

```python
import numpy as np

m, k = 2.0, 8.0                        # kg, N/m
for b in [2.0, 8.0, 20.0]:             # N·s/m
    raizes = np.roots([m, b, k])
    zeta = b / (2 * np.sqrt(k * m))
    print(f"b = {b:4.0f}  zeta = {zeta:.2f}  raízes = {np.round(raizes, 3)}")
```

```
b =    2  zeta = 0.25  raízes = [-0.5+1.936j -0.5-1.936j]
b =    8  zeta = 1.00  raízes = [-2. -2.]
b =   20  zeta = 2.50  raízes = [-9.583 -0.417]
```

O `j` é a unidade imaginária: raiz de número negativo. Calma, isso tem capítulo próprio, [Números complexos, Laplace e função de transferência](/fisica/laplace/). Por ora, fique com a leitura:

* a **parte real** diz a rapidez com que a coisa morre. Negativa, morre. Positiva, cresce, e o robô vai junto;
* a **parte imaginária** diz a velocidade da oscilação, em rad/s.

No superamortecido, a raiz lenta ($-0{,}417$) manda no fim da história: constante de tempo de $1/0{,}417=2{,}4$ s.

### As fórmulas, com um caso completo

*Na primeira leitura, vá direto ao **Na mão**, logo abaixo, e só reconheça as peças: uma exponencial que encolhe vezes um balanço. A fórmula geral é para consultar.*

**Subamortecido.** Solto de $x_0$ com velocidade $v_0$ e sem força externa:

$$
x(t)=e^{-\zeta\omega_nt}\left[x_0\cos(\omega_dt)+\frac{v_0+\zeta\omega_nx_0}{\omega_d}\sin(\omega_dt)\right],\qquad\omega_d=\omega_n\sqrt{1-\zeta^2}.
$$

É um balanço dentro de um envelope que encolhe. De onde vem o parêntese do seno? De exigir $\dot x(0)=v_0$. Derivando em $t=0$, a exponencial contribui com $-\zeta\omega_nx_0$ e o seno com $\omega_d$ vezes o seu coeficiente $B$: $v_0=-\zeta\omega_nx_0+\omega_dB$. Isole $B$.

**Na mão.** Com $m=2$, $b=4$, $k=10$: $\zeta\omega_n=b/(2m)=1$, $\omega_n^2=5$ e $\omega_d=\sqrt{5-1}=2$ rad/s. Solto de 1 m, parado:

$$
x(t)=e^{-t}\left(\cos2t+\tfrac12\sin2t\right).
$$

Vamos usar este mesmo oscilador nos próximos capítulos.

**Crítico.** As duas raízes viram uma só, $r$, e aparece um fator $t$ para dar conta das duas condições iniciais: $x=(A+Bt)e^{rt}$. Com $b=8$, $k=8$ e solto de 1 m, dá $(1+2t)e^{-2t}$:

```python
import sympy as sp

t = sp.symbols("t", real=True)
x = sp.Function("x")
equacao = sp.Eq(2 * x(t).diff(t, 2) + 8 * x(t).diff(t) + 8 * x(t), 0)
solucao = sp.dsolve(equacao, ics={x(0): 1, x(t).diff(t).subs(t, 0): 0}).rhs
print(sp.factor(solucao))
```

```
(2*t + 1)*exp(-2*t)
```

**Superamortecido.** Duas exponenciais somadas, $x=Ae^{r_1t}+Be^{r_2t}$, uma rápida e outra lenta.

## A mesma história em um mapa

Em vez de desenhar $x$ contra o tempo, desenhe a velocidade contra a posição. Cada instante vira um ponto, e o movimento vira um caminho:

![Caminho sobre o plano de posição e velocidade, com o tempo como altura](/midia/c25.png)

Aqui a altura é o tempo; olhe de cima e só sobra o mapa. [Ver em 00:15 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4). Com amortecimento, o caminho é uma espiral que cai no equilíbrio. Este é o oscilador da conta acima, com raízes $-1\pm2j$ (a imagem usa $i$ no lugar de $j$):

![Espiral que encolhe enquanto o tempo sobe](/midia/c27.png)

[Ver em 00:45 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4). Esse mapa é o assunto de [Estado: a memória do sistema](/fisica/estado/).

## Para onde vai a energia

A energia da massa com mola é $E=\tfrac12m\dot x^2+\tfrac12kx^2$. Derive pela regra da cadeia e ponha $\dot x$ em evidência:

$$
\dot E=m\dot x\ddot x+kx\dot x=\dot x\left(m\ddot x+kx\right)=\dot x\left(F-b\dot x\right)=F\dot x-b\dot x^2.
$$

Sem força externa, $\dot E=-b\dot x^2$, que nunca é positivo. O amortecedor só tira. O código confere a solução e a energia de uma vez:

```python
import sympy as sp

t = sp.symbols("t", real=True)
q = sp.exp(-t) * (sp.cos(2 * t) + sp.sin(2 * t) / 2)
v = q.diff(t)
print("resíduo da EDO:", sp.simplify(2 * v.diff(t) + 4 * v + 10 * q))
energia = (2 * v**2 + 10 * q**2) / 2
print("dE/dt + b·v² =", sp.simplify(energia.diff(t) + 4 * v**2))
```

```
resíduo da EDO: 0
dE/dt + b·v² = 0
```

![Energia constante de 5 J sem amortecimento e energia caindo quase a zero com amortecimento](/midia/c28.png)

Agora a altura é a energia. Livre, o sistema guarda 5 J para sempre. Amortecido, sobram 0,009 J no fim do trecho. [Ver em 01:00 do filme](/midia/hd-04-equacoes-diferenciais-3d.mp4).

## Ressonância: empurrar o balanço na hora certa

Quem já empurrou criança em balanço sabe: empurrões fracos, no ritmo certo, levam longe. Aplique uma força $F_0\cos(\omega t)$ e espere a parte transitória morrer. A massa oscila na mesma frequência $\omega$, com amplitude

$$
|X|=\frac{F_0}{\sqrt{(k-m\omega^2)^2+(b\omega)^2}}.
$$

**Na mão.** Massa de 2 kg, mola de 8 N/m, $b=0{,}4$ N·s/m e uma força de 1 N. Parada, a mola cede $1/8=0{,}125$ m. Agora empurre a 2 rad/s, que é o $\omega_n$: o primeiro parêntese dá $8-2\times2^2=0$, sobra só $b\omega=0{,}8$, e a amplitude é $1/0{,}8=1{,}25$ m. A mesma força, dez vezes mais balanço.

De onde vem? (Pode pular na primeira leitura.) Suponha $x=a\cos\omega t+c\sin\omega t$ e substitua na EDO. Os termos com cosseno e com seno precisam fechar separadamente:

$$
(k-m\omega^2)a+b\omega c=F_0,\qquad (k-m\omega^2)c-b\omega a=0.
$$

Eleve as duas ao quadrado e some. Os termos cruzados cancelam e fica $\left[(k-m\omega^2)^2+(b\omega)^2\right](a^2+c^2)=F_0^2$. A amplitude é $\sqrt{a^2+c^2}$.

<cena-3d nome="balanco-na-hora-certa"></cena-3d>

Perto de $\omega_n$ o primeiro termo zera, e só o amortecimento segura:

```python
import numpy as np

m, k, F0 = 2.0, 8.0, 1.0
frequencias = np.array([0.0, 1.0, 2.0, 4.0])      # rad/s
for b in [0.4, 4.0]:
    amplitude = F0 / np.sqrt((k - m * frequencias**2) ** 2 + (b * frequencias) ** 2)
    print(f"b = {b}: amplitude em m =", amplitude.round(3))
```

```
b = 0.4: amplitude em m = [0.125 0.166 1.25  0.042]
b = 4.0: amplitude em m = [0.125 0.139 0.125 0.035]
```

Com pouco amortecimento, 1 N na frequência certa balança dez vezes mais que 1 N parado. Braços finos e hastes de câmera têm essa frequência, e o motor pode acertá-la sem querer. O assunto continua em [Resposta em frequência e margens](/controle/resposta-em-frequencia/).

O buraco do começo do capítulo entra assim: quem se mexe é o chão, com altura $y(t)$. Mola e amortecedor sentem a *diferença* entre corpo e chão, então $m\ddot x=-k(x-y)-b(\dot x-\dot y)$. O piso faz o papel de uma força $ky+b\dot y$.

## Onde isso falha

As fórmulas bonitas valem para sistemas **lineares**: mola proporcional, atrito viscoso. Atrito seco, batentes e o seno do pêndulo quebram a linearidade, e aí a saída é simular. Há ainda EDOs mal comportadas. $\dot x=\sqrt{|x|}$ partindo de zero aceita mais de uma história; $\dot x=x^2$ partindo de 1 explode em 1 s. Se o seu simulador devolver infinito, desconfie do modelo também, não só do passo.

Para mexer: exercícios e animações em [Fundamentos.zip](/midia/fundamentos.zip) e [Modelagem.zip](/midia/modelagem.zip), deduções conferidas em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Treino rápido

Itens 1 a 3: carrinho de 4 kg, $b=2$ N·s/m, força de 6 N, partindo do repouso. Itens 4 e 5: massa de 1 kg em uma mola de 25 N/m.

1. A velocidade final
2. A constante de tempo
3. A velocidade depois de uma constante de tempo
4. A frequência natural
5. Com $b=4$ N·s/m, quanto vale $\zeta$? Ele balança?

<details>
<summary>Respostas do treino</summary>

1. $6/2=3$ m/s
2. $4/2=2$ s
3. 63% de 3, cerca de 1,9 m/s
4. $\sqrt{25/1}=5$ rad/s
5. $4/(2\sqrt{25})=0{,}4$. Menor que 1: balança antes de parar

</details>

## Exercícios

**1.** Um robô de 3 kg com $b=6$ N·s/m recebe 12 N, partindo do repouso. Ache a velocidade final, a constante de tempo e a velocidade em 0,5 s.

**2.** O motor do exercício 1 é desligado a 2 m/s. Que distância ele ainda percorre?

**3.** Uma suspensão tem $m=4$ kg e $k=100$ N/m. Qual amortecimento dá $\zeta=0{,}7$?

**4.** Com $m=1$ kg, $b=2$ N·s/m e $k=10$ N/m, diga o regime, a rapidez com que a oscilação morre e a frequência dela.

**5.** Verifique, derivando à mão, que $(1+2t)e^{-2t}$ resolve $2\ddot x+8\dot x+8x=0$.

<details>

<summary>Resposta 1</summary>

$v_\infty=12/6=2$ m/s e $T=3/6=0{,}5$ s. Em 0,5 s passou uma constante de tempo: $2(1-e^{-1})=1{,}264$ m/s.

</details>

<details>

<summary>Resposta 2</summary>

Sem motor, $v=2e^{-t/T}$. Integrando até o infinito, $2T=1$ m. Pela fórmula ele nunca para de todo, mas a distância é finita. Na prática, o atrito seco encerra a conversa antes.

</details>

<details>

<summary>Resposta 3</summary>

O crítico é $2\sqrt{400}=40$ N·s/m. Então $b=0{,}7\times40=28$ N·s/m.

</details>

<details>

<summary>Resposta 4</summary>

$r=\frac{-2\pm\sqrt{4-40}}{2}=-1\pm3j$. Subamortecido, $\zeta=1/\sqrt{10}=0{,}32$. O envelope cai como $e^{-t}$ e a oscilação é de 3 rad/s, um ciclo a cada 2,09 s.

</details>

<details>

<summary>Resposta 5</summary>

$\dot x=2e^{-2t}-2(1+2t)e^{-2t}=-4te^{-2t}$. $\ddot x=-4e^{-2t}+8te^{-2t}$. Somando: $2\ddot x=(-8+16t)e^{-2t}$, $8\dot x=-32te^{-2t}$, $8x=(8+16t)e^{-2t}$. Total: $(-8+8)+(16-32+16)t=0$.

</details>

**Próximo:** [2.8 · Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/)
