---
title: "1.9 · Exponencial, logaritmo e aproximação de Taylor"
description: "O R180, robô de duas rodas deste livro, está em pé com o controle desligado e uma inclinação de 1 grau. No modelo, essa inclinação dobra a cada 37 milissegundos.…"
---

O R180, robô de duas rodas deste livro, está em pé com o controle desligado e uma inclinação de 1 grau. No modelo, essa inclinação dobra a cada 37 milissegundos. Quanto tempo você tem até os 45 graus?

Cerca de 0,2 segundo. Não dá nem para dizer "segura". Um grau, dois, quatro, oito, dezesseis, trinta e dois, e acabou. Crescer proporcionalmente ao que já se tem é o comportamento chamado **exponencial**, e ele está em quedas, motores, filtros, baterias e até na aprendizagem por reforço.

**Antes de começar:** regras de potência, de [Números, unidades e álgebra](/matematica/numeros-e-algebra/), e a regra da cadeia, de [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/).

## Dobrar, dobrar, dobrar

Se algo dobra a cada $T_2$ segundos, depois de $t$ segundos houve $t/T_2$ dobras:

$$
y(t)=y_0\,2^{t/T_2}.
$$

O tempo está no expoente. Essa é a diferença em relação a $t^2$, em que o tempo está na base. Dez dobras multiplicam por 1.024. Vinte, por mais de um milhão.

Também funciona para baixo. Uma bateria hipotética que perde metade da carga por hora fica com 1/2, 1/4, 1/8, e nunca chega exatamente a zero.

## De onde vem o número e

Por que todo mundo usa $e\approx2{,}71828$ em vez de 2? Olhe a derivada de $a^t$. Como $a^{t+h}=a^t\cdot a^h$, dá para pôr $a^t$ em evidência:

$$
\frac{a^{t+h}-a^t}{h}=a^t\cdot\frac{a^h-1}{h}.
$$

A taxa de crescimento é o próprio valor multiplicado por um número que só depende da base. Para a base 2 esse número é 0,693. Para a base 3, 1,099. Em algum lugar entre 2 e 3 há uma base em que ele vale exatamente 1. Essa base é o $e$, e por isso

$$
\frac{d}{dt}e^t=e^t.
$$

<cena-3d nome="por-que-o-e"></cena-3d>

A função que é igual à própria taxa. Dá também para chegar em $e$ com juros. Renda 100% ao ano paga de uma vez: 1 vira 2. Divida em $n$ parcelas que rendem sobre o que já rendeu, e o resultado é $(1+1/n)^n$:

```python
import math

for n in [1, 10, 100, 10000]:
    print(n, round((1 + 1 / n)**n, 5))
print("e =", round(math.e, 5))
```

```text
1 2.0
10 2.59374
100 2.70481
10000 2.71815
e = 2.71828
```

Com a regra da cadeia, $e^{kt}$ tem derivada $k\,e^{kt}$. Se $k$ é positivo, cresce; se é negativo, murcha. Toda vez que uma grandeza muda numa taxa proporcional a ela mesma, $\dot y=ky$, a solução é $y=y_0e^{kt}$.

## A constante de tempo

Escreva o decaimento como $e^{-t/\tau}$. A letra $\tau$ (tau), em segundos, é a **constante de tempo**. Em $t=\tau$ sobra $e^{-1}\approx36{,}8\%$. (O torque também usa $\tau$. A unidade separa os dois: segundos aqui, N·m lá.)

Agora um motor que parte do repouso e tende a 2 m/s, com $\tau=1$ s. Olhe para **o que falta** até o destino. No começo faltam 2 m/s. Depois de 1 s, faltam 36,8% disso, 0,74 m/s, e o motor já está a 1,26. Depois de 2 s, faltam 0,27. Quem decai é a falta, $2e^{-t/\tau}$. A velocidade é o destino menos a falta:

$$
v(t)=2-2e^{-t/\tau}=2\,(1-e^{-t/\tau}).
$$

Em um $\tau$ faltam 36,8%, então já foram 63,2%.

![À esquerda, subida e queda com constante de tempo de 1 s. À direita, as aproximações de Taylor do seno, que vêm mais abaixo.](/midia/mat-exponencial.png)

```python
import math

tau = 1.0
for t in [0, 1, 2, 3, 5]:
    v = 2 * (1 - math.exp(-t / tau))
    print(t, round(v, 4), f"{v / 2:.1%}")
```

```text
0 0.0 0.0%
1 1.2642 63.2%
2 1.7293 86.5%
3 1.9004 95.0%
5 1.9865 99.3%
```

Vale decorar: três constantes de tempo para 95%, cinco para 99%. Para medir $\tau$ num robô, dê um degrau de comando e veja quando ele atinge 63% da velocidade final.

A partida não precisa ser do zero. A regra é a mesma: destino mais a diferença inicial, que decai. Com destino 2 m/s, partida $v_0$ e $\tau=0{,}5$ s, fica $v(t)=2+(v_0-2)e^{-2t}$. O 2 do expoente é $1/\tau$, a **taxa**, em "por segundo". Quem parte do repouso sobe, quem parte a 4 m/s desce, e os dois se encontram no mesmo patamar.

![Duas partidas, um destino: só a diferença até 2 m/s decai.](/midia/a06.png)

![Resposta a um degrau: a curva se aproxima do patamar no ritmo dado pela exponencial. O G(s) da imagem é explicado no capítulo de Laplace.](/midia/a07.png)

As duas cenas estão no filme [Matemática](/midia/hd-01-matematica.mp4), a partir de 1:30. De onde sai essa fórmula? De uma equação diferencial, em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/). A linguagem da segunda imagem está em [Números complexos, Laplace e função de transferência](/fisica/laplace/).

**Mude e preveja.** Com $\tau=0{,}2$ s, quando a velocidade passa de 1,9 m/s? Faça de cabeça pela regra dos 95% e depois rode.

<details>

<summary>O que aconteceu aqui</summary>

Os 95% chegam em $3\tau$, ou seja, 0,6 s. Rodando, a velocidade em 0,6 s é 1,9004 m/s.

</details>

## Logaritmo: a pergunta ao contrário

A exponencial responde "depois deste tempo, quanto?". O **logaritmo** responde "para chegar a tanto, quanto tempo?". O logaritmo natural $\ln y$ é o expoente que se coloca em $e$ para obter $y$:

$$
\ln y=x\quad\Longleftrightarrow\quad e^x=y,\qquad y>0.
$$

Assim, $\ln1=0$, $\ln e=1$ e $\ln2\approx0{,}693$, o número misterioso da base 2. Como expoentes se somam quando potências se multiplicam, o logaritmo troca produto por soma:

$$
\ln(ab)=\ln a+\ln b,\qquad \ln\frac ab=\ln a-\ln b,\qquad \ln a^n=n\ln a.
$$

Não existe regra para $\ln(a+b)$. Pode parar de procurar.

Volte ao robô caindo. Uma grandeza que cresce como $e^{kt}$ dobra quando $kt=\ln2$. No modelo linear do R180, a dobra calculada é de 37,4 ms, então $k=0{,}693/0{,}0374\approx18{,}5$ por segundo. De 1° a 45°, o tempo está preso no expoente. Tire $\ln$ dos dois lados e ele desce, porque $\ln e^{18{,}5\,t}=18{,}5\,t$:

$$
45=1\cdot e^{18{,}5\,t}\quad\Longrightarrow\quad t=\frac{\ln45}{18{,}5}=\frac{3{,}81}{18{,}5}\approx0{,}21\ \text{s}.
$$

Isso é uma estimativa. Considera só a parte que cresce, e o modelo vale para ângulos pequenos, o que 45° já não é. A conta completa está em [O modelo: por que ele cai](/r180/modelo/).

A derivada do logaritmo sai derivando $e^{\ln y}=y$ dos dois lados: $e^{\ln y}(\ln y)'=1$, logo

$$
\frac{d}{dy}\ln y=\frac1y.
$$

Ela mede variação **relativa**. Se $y$ aumenta 1%, $\ln y$ aumenta cerca de 0,01, seja $y$ um milhão ou um milionésimo.

No Python, `math.log` e `np.log` são o logaritmo natural. O de base 10 é `log10`.

### Uma reta escondida

Você mediu a velocidade de algo freando e suspeita que ela decai como $v_0e^{-t/\tau}$. Tire o logaritmo dos dois lados:

$$
\ln v=\ln v_0-\frac t\tau.
$$

É uma reta em $t$, com inclinação $-1/\tau$. Ajustar reta a gente sabe fazer. Os valores abaixo são inventados para o exemplo:

```python
import numpy as np

t = np.array([0.0, 0.5, 1.0, 1.5, 2.0])
v = np.array([1.60, 1.25, 0.96, 0.76, 0.58])
inclinacao, intercepto = np.polyfit(t, np.log(v), 1)
print("tau:", round(-1 / inclinacao, 3), "s")
print("v inicial:", round(np.exp(intercepto), 3), "m/s")
```

```text
tau: 1.979 s
v inicial: 1.603 m/s
```

Se os pontos no papel logarítmico fizerem curva, o decaimento não é exponencial. Atrito seco, por exemplo, freia em linha reta e para de verdade.

### Por que a aprendizagem gosta de logaritmo

A probabilidade de uma sequência de mil ações é o produto de mil números menores que 1. $0{,}5^{1000}$ fica perto de $10^{-301}$; mais um pouco e o computador arredonda para zero. A soma dos logaritmos dá −693, um número comum. E derivar soma é bem mais fácil que derivar produto. Essa dupla vantagem reaparece em [Probabilidade e estatística para robôs](/matematica/probabilidade/) e em [Gradiente de política e ator-crítico](/rl/gradiente-de-politica/).

## Taylor: trocar o difícil por um polinômio

O controlador do pêndulo tem um $\operatorname{sen}\theta$ que atrapalha. Perto de zero, dá para trocá-lo por algo mais simples? Construa um polinômio que imite a função num ponto: mesmo valor, mesma inclinação, mesma curvatura, e assim por diante.

Tente $p(x)=c_0+c_1x+c_2x^2+c_3x^3$ e exija que as derivadas em zero coincidam com as de $f$. O valor dá $c_0=f(0)$. A primeira derivada dá $c_1=f'(0)$. A segunda deixa $2c_2=f''(0)$. A terceira, $3\cdot2\,c_3=f'''(0)$. O denominador é o **fatorial**, $n!=n(n-1)\cdots1$:

$$
f(x)\approx f(0)+f'(0)\,x+\frac{f''(0)}{2!}x^2+\frac{f'''(0)}{3!}x^3+\cdots
$$

**Na mão, com o seno.** As derivadas se revezam: $\operatorname{sen}x$, $\cos x$, $-\operatorname{sen}x$, $-\cos x$. Em zero elas valem $0$, $1$, $0$ e $-1$. Ponha na fórmula:

$$
\operatorname{sen}x\approx0+1\cdot x+\frac{0}{2}x^2+\frac{-1}{6}x^3=x-\frac{x^3}{6}.
$$

Os termos pares somem porque o seno vale zero ali.

Para um ponto $a$ qualquer, troque $0$ por $a$ e $x$ por $x-a$. As três mais usadas, com $x$ em radianos:

$$
\operatorname{sen}x\approx x-\frac{x^3}{6},\qquad
\cos x\approx1-\frac{x^2}{2},\qquad
e^x\approx1+x+\frac{x^2}{2}.
$$

Ficar só com o primeiro termo, $\operatorname{sen}\theta\approx\theta$, é o que se chama **linearizar**. Quanto isso erra?

```python
import math

for graus in [5, 10, 20, 45]:
    x = math.radians(graus)
    linear = x
    cubica = x - x**3 / 6
    erro_1 = 100 * (linear - math.sin(x)) / math.sin(x)
    erro_3 = 100 * (cubica - math.sin(x)) / math.sin(x)
    print(graus, round(erro_1, 3), round(erro_3, 5))
```

```text
5 0.127 -5e-05
10 0.51 -0.00078
20 2.06 -0.01259
45 11.072 -0.34707
```

Erros em porcentagem. Até 10°, meio por cento. Em 45°, 11%. Um robô que se equilibra passa a vida perto de zero, e ali a reta serve muito bem.

Repita a tabela com a mão: escolha o ângulo e aumente o grau.

<cena-3d nome="taylor-do-seno"></cena-3d>

O primeiro termo que você joga fora diz o tamanho do erro. Para o seno, $x^3/6$: dobrar o ângulo multiplica o erro absoluto por oito. É o mesmo raciocínio que compara métodos de simulação em [Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/).

## Onde isso falha

Taylor só conhece a vizinhança do ponto escolhido. A reta diz que um pêndulo a 180° sofre um torque enorme; o seno diz que é zero. E nenhum crescimento exponencial real dura para sempre: a inclinação do robô para de dobrar quando ele encontra o chão, com um argumento bastante sólido.

## Treino rápido

1. $e^2\cdot e^{3}$
2. $\ln e^5$
3. $\ln\tfrac1e$
4. $\ln2+\ln3$ como um só logaritmo
5. Resolva $e^{2t}=7$
6. Resolva $\ln x=0$
7. A derivada de $e^{-3t}$
8. A derivada de $t\,e^{t}$
9. A derivada de $\ln(5t)$
10. Com $\tau=0{,}1$ s, quanto sobra de um erro após 0,3 s?
11. Aproxime $e^{0{,}1}$ com três termos
12. Aproxime $\cos0{,}2$ com dois termos

<details>
<summary>Respostas do treino</summary>

1. $e^5$
2. 5
3. −1
4. $\ln6$
5. $t=\ln7/2\approx0{,}973$
6. $x=1$
7. $-3e^{-3t}$
8. $e^t(1+t)$
9. $1/t$: o 5 vira uma constante somada, $\ln5$, e some
10. $e^{-3}\approx5\%$
11. $1+0{,}1+0{,}005=1{,}105$ (o exato é 1,10517)
12. $1-0{,}02=0{,}98$ (o exato é 0,98007)

</details>

## Exercícios

**1.** Um capacitor se descarrega com $\tau=0{,}5$ s a partir de 12 V. Qual a tensão em 1 s? Quando chega a 3 V?

<details>
<summary>Resposta 1</summary>

Em 1 s, $12e^{-2}\approx1{,}62$ V. Para 3 V: $e^{-t/0{,}5}=1/4$, $t=0{,}5\ln4\approx0{,}693$ s. São duas meias-vidas, já que 12 vira 6 e 6 vira 3.

</details>

**2.** Qual a relação entre a constante de tempo e a meia-vida?

<details>
<summary>Resposta 2</summary>

$e^{-t/\tau}=1/2$ dá $t=\tau\ln2\approx0{,}693\tau$. A meia-vida é sempre mais curta que $\tau$.

</details>

**3.** Se a inclinação inicial do R180 fosse 0,1° em vez de 1°, quanto tempo a mais ele levaria até 45°, pelo mesmo modelo?

<details>
<summary>Resposta 3</summary>

O tempo extra é $\ln10/18{,}5\approx0{,}124$ s. Partir dez vezes mais certinho compra um oitavo de segundo. Contra crescimento exponencial, precisão inicial não substitui controle.

</details>

**4.** Encontre a aproximação de primeira ordem de $\sqrt{1+x}$ perto de zero e use para estimar $\sqrt{1{,}06}$.

<details>
<summary>Resposta 4</summary>

$f(0)=1$ e $f'(0)=1/2$, então $\sqrt{1+x}\approx1+x/2$. A estimativa é 1,03; o exato é 1,02956.

</details>

**5.** Até que ângulo $\operatorname{sen}\theta\approx\theta$ erra menos de 1%? Use o termo cúbico.

<details>
<summary>Resposta 5</summary>

O erro relativo é cerca de $\theta^2/6$. Igualando a 0,01, $\theta\approx0{,}245$ rad, ou 14°. Confere com a tabela, em que 10° dá 0,51% e 20° dá 2,06%.

</details>

**6.** Um filtro digital faz `y = 0.9*y + 0.1*x` a cada 10 ms. Com `x = 0`, em quanto tempo `y` cai a 36,8%?

<details>
<summary>Resposta 6</summary>

Depois de $n$ passos resta $0{,}9^n$. De $0{,}9^n=e^{-1}$ sai $n=-1/\ln0{,}9\approx9{,}49$ passos, ou 95 ms. Um `0.9` inocente no código esconde uma constante de tempo de quase um décimo de segundo. O R180 já teria dobrado a inclinação duas vezes.

</details>

**Próximo:** [1.10 · Integrais: somar pequenos pedaços](/matematica/integrais/)
