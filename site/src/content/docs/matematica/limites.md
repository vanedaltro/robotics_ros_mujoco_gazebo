---
title: "1.6 · Limites: chegar perto sem encostar"
description: "Seu robô faz curva direitinho. Aí você manda ele ir reto e o programa morre com ZeroDivisionError. O robô sabe andar reto; quem não sabe é a fórmula. Como consertar?"
---

Seu robô faz curva direitinho. Aí você manda ele ir **reto**, e o programa morre: `ZeroDivisionError`. Logo no movimento mais fácil de todos.

O robô sabe andar reto. Quem não sabe é a fórmula da curva, que divide pela velocidade de giro $\omega$, e reto é justamente $\omega=0$. Colocar um `if` resolve o erro, mas que número você devolve ali dentro? Quem responde é o limite: em vez de perguntar quanto a conta dá *em* zero, a gente pergunta para onde ela vai *perto* de zero.

**Antes de começar:** saturação, módulo e leitura de gráficos, de [Funções e gráficos](/matematica/funcoes-e-graficos/), seno, cosseno e radianos, de [Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/), e abrir parênteses, de [Números, unidades e álgebra](/matematica/numeros-e-algebra/).

## Chegue perto e olhe

Um robô anda a $v=0{,}5$ m/s e gira a $\omega$ rad/s durante $T=2$ s. O quanto ele avançou na direção em que estava apontado no começo é

$$
x=\frac{v}{\omega}\operatorname{sen}(\omega T).
$$

Ela sai do raio da curva, $v/\omega$, que você vai conhecer em [Base diferencial](/robos-moveis/base-diferencial/); aqui basta usá-la. Com $\omega=0$ ela vira $0{,}5\times0/0$. Então não use zero. Use quase zero:

| Giro $\omega$ (rad/s) | Avanço $x$ (m) |
|---:|---:|
| 1 | 0,4546 |
| 0,1 | 0,9933 |
| 0,01 | 0,9999 |
| −0,01 | 0,9999 |

Os valores caminham para 1 m, girando para um lado ou para o outro. E faz sentido: 0,5 m/s durante 2 s, em linha reta, dá 1 m. O buraco da fórmula tem um valor certo esperando por ele.

```python
import math

v, T = 0.5, 2.0
for giro in [1, 0.1, 0.01, 0.001, -0.01]:
    avanco = v / giro * math.sin(giro * T)
    print(giro, round(avanco, 6))
```

```text
1 0.454649
0.1 0.993347
0.01 0.999933
0.001 0.999999
-0.01 0.999933
```

Isso se escreve

$$
\lim_{\omega\to0}\frac{v}{\omega}\operatorname{sen}(\omega T)=1,
$$

e se lê "o limite de $x$ quando $\omega$ tende a zero é 1". Repare no que a frase **não** diz: ela não diz quanto vale a conta em $\omega=0$. Ali continua não havendo conta nenhuma.

Só que tabela é palpite. Para ter certeza, é preciso mexer na fórmula. Vamos treinar em uma mais mansa e depois voltar ao robô.

## O buraco no gráfico

$$
f(x)=\frac{x^2-4}{x-2}
$$

Em $x=2$ dá $0/0$. Para qualquer outro $x$, dá para fatorar. Abra $(x-2)(x+2)=x^2+2x-2x-4=x^2-4$ e veja que o numerador já escondia um $x-2$:

$$
f(x)=\frac{(x-2)(x+2)}{x-2}=x+2,\qquad x\ne2.
$$

O corte é permitido porque $x$ não é 2, então $x-2$ não é zero. O gráfico é a reta $x+2$ com um único ponto faltando. Encurte a distância $h$ e veja os dois lados chegando:

<cena-3d nome="limite"></cena-3d>

Com $x=2+h$, a conta dá $f=4+h$. O erro em relação a 4 é exatamente $|h|$. Agora dá para dizer o que "tende a" significa, sem poesia:

> Você escolhe a tolerância. Eu devolvo uma distância. Se, para **qualquer** tolerância que você inventar, eu consigo uma distância dentro da qual o erro nunca passa dela, então o limite é aquele número.

Quer errar menos de 0,001? Fique a menos de 0,001 do ponto. Quer um milionésimo? Um milionésimo. Você nunca vai me pegar. Nos livros, a tolerância se chama $\varepsilon$ (épsilon) e a distância, $\delta$ (delta). É um contrato entre os dois.

## Quanto dá 0/0?

Depende. Três contas que viram $0/0$ em $x=0$:

$$
\frac{5x}{x}\to5,\qquad\frac{x^2}{x}=x\to0,\qquad\frac{x}{x^2}=\frac1x\ \text{(dispara)}.
$$

Por isso $0/0$ se chama **indeterminação**. Não é um valor, é um aviso: em cima e embaixo, os dois estão encolhendo, e o resultado depende de quem encolhe mais depressa. Falta serviço, e o serviço costuma ser achar o fator que está zerando os dois e cortá-lo.

Às vezes ele se esconde numa raiz. Quanto vale, perto de $h=0$,

$$
\frac{\sqrt{9+h}-3}{h}\ ?
$$

Multiplique em cima e embaixo por $\sqrt{9+h}+3$. No numerador aparece $(a-b)(a+b)=a^2-b^2$, e a raiz some:

$$
\frac{(9+h)-9}{h\left(\sqrt{9+h}+3\right)}=\frac{h}{h\left(\sqrt{9+h}+3\right)}=\frac{1}{\sqrt{9+h}+3}\to\frac16.
$$

O SymPy faz esse serviço e serve para conferir o seu:

```python
import sympy as sp

x, h = sp.symbols("x h")
print(sp.limit((x**2 - 4) / (x - 2), x, 2))
print(sp.limit((sp.sqrt(9 + h) - 3) / h, h, 0))
print(sp.limit(x / x**2, x, 0, dir="+"), sp.limit(x / x**2, x, 0, dir="-"))
```

```text
4
1/6
oo -oo
```

O `oo` é o infinito do SymPy. A última linha deu respostas diferentes para cada lado, e isso merece uma seção.

## Pela esquerda e pela direita

O para-choque do robô tem uma chave de contato. A 1 mm da parede ela diz 0; encostou, diz 1. Chame de $x$ o avanço a partir do ponto de contato, negativo antes da batida:

$$
c(x)=\begin{cases}0,&x<0\\1,&x\ge0.\end{cases}
$$

Vindo de trás, a leitura é 0 até o último instante. Vindo da frente, é 1. São os **limites laterais**, e o sinalzinho diz de que lado você vem:

$$
\lim_{x\to0^-}c(x)=0,\qquad\lim_{x\to0^+}c(x)=1.
$$

O limite, sem sinalzinho, só existe quando os dois concordam. Aqui discordam, então **não existe**. Repare que $c(0)=1$ existe, sem problema. É o contrário do buraco de antes, onde havia limite e não havia valor.

### Contínua: dá para desenhar sem tirar o lápis

Uma função é **contínua** em um ponto quando três coisas batem: ela tem valor ali, tem limite ali, e os dois são iguais. Compare três peças do robô:

| Peça | O que acontece | Contínua? |
| --- | --- | --- |
| Saturação em 6 V | sobe reta e deita em 6; dos dois lados chega a 6 | sim, com um bico |
| Chave de contato | pula de 0 para 1 | não, tem um salto |
| Encoder | fica parado e pula um pulso | não, é uma escada |

A saturação é menos agressiva do que parece: aproxime-se do limite e a saída não dá susto. O susto dela está na inclinação, que muda de 1 para 0 de repente, e isso é conversa para [Derivadas](/matematica/derivadas/). Já a chave de contato muda o valor inteiro sem passar pelo meio.

Por que se importar? Porque muita rotina conta com a continuidade sem avisar. Se uma função contínua é negativa aqui e positiva ali, ela **tem** de passar por zero no caminho. A bisseção usa isso: corta o intervalo ao meio e fica com a metade em que o sinal troca. No código, quem percebe a troca é a multiplicação: sinais contrários dão produto negativo. Veja o que ela faz com um salto:

```python
def bissecao(f, a, b):
    for _ in range(40):
        meio = (a + b) / 2
        if f(a) * f(meio) <= 0:
            b = meio
        else:
            a = meio
    return meio

def distancia(x):
    return x**2 - 2

def rele(x):
    return 1 if x >= 0.3 else -1

for nome, f in [("contínua", distancia), ("com salto", rele)]:
    raiz = bissecao(f, 0, 2)
    print(f"{nome:10s} raiz = {raiz:.6f}   f(raiz) = {f(raiz):.1e}")
```

```text
contínua   raiz = 1.414214   f(raiz) = -4.5e-12
com salto  raiz = 0.300000   f(raiz) = 1.0e+00
```

Na primeira, ela achou $\sqrt2$. Na segunda, devolveu 0,3 com a maior tranquilidade, e a função ali vale 1. Não é raiz, é a borda do salto. Confira sempre o valor de $f$ no ponto que a rotina devolveu.

## De volta ao robô: sen(x)/x

Chame de $\theta=\omega T$ o ângulo total girado. O avanço vira

$$
x=vT\cdot\frac{\operatorname{sen}\theta}{\theta}.
$$

Então a pergunta do começo é só esta: para onde vai $\operatorname{sen}\theta/\theta$ quando o ângulo encolhe? Não há o que fatorar. O jeito é espremer.

Desenhe o círculo de raio 1 e um ângulo $\theta$ entre 0 e 90°. Três regiões, uma dentro da outra:

* o triângulo que cabe na fatia, com base 1 e altura $\operatorname{sen}\theta$: área $\tfrac12\operatorname{sen}\theta$;
* a fatia de pizza. A pizza inteira tem área $\pi$ e ângulo $2\pi$, e a fatia leva a fração $\theta/2\pi$: área $\tfrac12\theta$;
* o triângulo grande, com base 1 e altura $\tan\theta$: área $\tfrac12\tan\theta$.

<cena-3d nome="seno-no-aperto"></cena-3d>

Uma cabe na outra, então

$$
\operatorname{sen}\theta<\theta<\tan\theta=\frac{\operatorname{sen}\theta}{\cos\theta}.
$$

Um passo de cada vez. Divida tudo por $\operatorname{sen}\theta$, que é positivo:

$$
1<\frac{\theta}{\operatorname{sen}\theta}<\frac1{\cos\theta}.
$$

Agora vire as três frações. Entre números positivos, virar troca a ordem: 2 é menor que 4, mas $\tfrac12$ é maior que $\tfrac14$. Então

$$
\cos\theta<\frac{\operatorname{sen}\theta}{\theta}<1.
$$

Quando $\theta$ encolhe, $\cos\theta$ vai para 1. O nosso quociente está preso entre um número que vai para 1 e o próprio 1. Não tem para onde fugir:

$$
\lim_{\theta\to0}\frac{\operatorname{sen}\theta}{\theta}=1.
$$

Esse argumento se chama **teorema do confronto**, ou do sanduíche. Para ângulo negativo, seno e ângulo trocam de sinal juntos e o quociente é o mesmo. O avanço em linha reta é $vT=1$ m, agora com demonstração.

**Só vale em radianos.** A área da fatia só é $\tfrac12\theta$ nessa unidade. Em graus, o limite seria $\pi/180\approx0{,}01745$.

No código, o `if` do começo já sabe o que devolver:

```python
import math

def avanco(v, giro, T):
    angulo = giro * T
    if abs(angulo) < 1e-6:
        return v * T
    return v * T * math.sin(angulo) / angulo

for giro in [1.0, 1e-3, 1e-9, 0.0]:
    print(giro, round(avanco(0.5, giro, 2.0), 6))
```

```text
1.0 0.454649
0.001 0.999999
1e-09 1.0
0.0 1.0
```

Não há degrau na emenda: a função ficou contínua porque a gente tapou o buraco com o limite. O NumPy tem uma `np.sinc` pronta, mas cuidado: ela calcula $\operatorname{sen}(\pi x)/(\pi x)$, com um $\pi$ que quase todo mundo esquece.

## Longe, muito longe

O robô está a 1 m da tomada e, a cada passo, anda metade do que falta: 0,5 m, 0,25 m, 0,125 m. Depois de $n$ passos falta $1/2^n$. Ele chega?

Em nenhum passo a distância é zero. Mas diga a sua tolerância: 1 mm? Como $2^{10}=1.024$, em 10 passos ele está dentro. Um milésimo de milímetro? Vinte passos. O contrato é o mesmo, só que no lugar de "perto o bastante" entra "**longe o bastante**":

$$
\lim_{n\to\infty}\frac1{2^n}=0.
$$

$\infty$ não é um número para pôr na conta. É a instrução "deixe crescer sem parar".

Outro caso de bancada. Uma bateria de 12 V tem 0,5 Ω de resistência interna. Ligada a uma carga de $R$ ohms, ela entrega

$$
V=\frac{12R}{R+0{,}5}.
$$

Com $R$ enorme, dá infinito sobre infinito, outra indeterminação. Divida em cima e embaixo por $R$:

$$
V=\frac{12}{1+0{,}5/R}\to\frac{12}{1+0}=12\ \text{V}.
$$

O multímetro tem resistência altíssima, e por isso ele lê 12 V numa bateria que, com o motor de 1 Ω ligado, entrega 8 V. A bateria só mostra fraqueza quando trabalha.

O truque vale para qualquer divisão de polinômios: divida pela maior potência de baixo e veja quem sobra. Em $(3x^2+5x)/(x^2+1)$, sobra $(3+5/x)/(1+1/x^2)\to3$. Para valores grandes, só os termos de maior grau mandam. É a mesma conta que você faz quando diz que um algoritmo é $O(n^2)$ e joga o resto fora.

E no sentido contrário? $1/x$, com $x$ chegando a zero pela direita, passa de qualquer teto. A gente escreve $\to\infty$, e isso quer dizer que **não** há limite finito. É o que acontece com o comando de um braço perto de uma [singularidade](/bracos/jacobiano/): dividir por quase nada pede quase tudo do motor.

## A ponte para a derivada

A velocidade média entre $t$ e $t+h$ é deslocamento dividido por tempo. A velocidade *agora* é o limite disso com $h\to0$:

$$
\lim_{h\to0}\frac{x(t+h)-x(t)}{h}.
$$

É sempre $0/0$, e é sempre o mesmo serviço: achar o $h$ escondido em cima e cortar. O próximo capítulo vive disso. Com $x=t^3$ em $t=1$, sabendo que $(1+h)^3=1+3h+3h^2+h^3$:

$$
\frac{(1+h)^3-1}{h}=3+3h+h^2\to3.
$$

O erro é $3h+h^2$.

Se a sua cabeça já está cheia de limites, pode parar aqui e ir para o treino. O que falta é sobre o computador, e vai fazer falta só quando você derivar em código.

Então, no computador, é só usar um $h$ minúsculo. Quanto menor, melhor. Certo?

```python
def inclinacao(h):
    return ((1 + h)**3 - 1) / h

for expoente in [1, 3, 5, 7, 8, 9, 11, 13, 15, 16]:
    h = 10.0**-expoente
    print(f"h = 1e-{expoente:02d}   inclinação = {inclinacao(h):.10f}   erro = {abs(inclinacao(h) - 3):.1e}")
```

```text
h = 1e-01   inclinação = 3.3100000000   erro = 3.1e-01
h = 1e-03   inclinação = 3.0030010000   erro = 3.0e-03
h = 1e-05   inclinação = 3.0000300001   erro = 3.0e-05
h = 1e-07   inclinação = 3.0000003015   erro = 3.0e-07
h = 1e-08   inclinação = 3.0000000040   erro = 4.0e-09
h = 1e-09   inclinação = 3.0000002482   erro = 2.5e-07
h = 1e-11   inclinação = 3.0000002482   erro = 2.5e-07
h = 1e-13   inclinação = 2.9976021665   erro = 2.4e-03
h = 1e-15   inclinação = 3.3306690739   erro = 3.3e-01
h = 1e-16   inclinação = 0.0000000000   erro = 3.0e+00
```

Errado, e de um jeito bonito de ver. O erro cai até perto de $h=10^{-8}$ e depois **volta a subir**. Em $10^{-16}$ a resposta é zero.

O computador guarda uns 16 algarismos por número. Em $1+10^{-13}$, quase todos estão ocupados pelo 1, e sobram três para o $h$. A subtração joga fora o 1 e fica com o resto estropiado. Em $10^{-16}$ o $h$ nem coube: `1 + h` é igual a 1.

São dois erros brigando. O da aproximação é uns $3h$ e melhora com $h$ pequeno. O do arredondamento é da ordem de $10^{-16}/h$ e piora. Eles empatam quando $h^2\approx10^{-16}$, ou seja, $h\approx10^{-8}$. O limite é uma ideia da matemática, e lá não existe arredondamento. No computador, você para antes.

**Mude e preveja.** Troque o ponto 1 por 1.000, isto é, calcule `((1000 + h)**3 - 1000**3) / h`, que deveria dar 3.000.000. O melhor $h$ vai ser maior ou menor que $10^{-8}$? (Maior: quanto maior o número, mais grosseiro é o último algarismo guardado, e $h$ precisa crescer para aparecer.)

## Onde isso falha

Nem tudo que é estranho num ponto tem um limite esperando. A função $\operatorname{sen}(1/x)$, perto de zero, oscila entre −1 e 1 cada vez mais depressa e não se decide por ninguém.

E tabela no computador engana nos dois sentidos. O limite de $(1-\cos x)/x^2$ em zero é $1/2$. Veja o que acontece com quem confia demais no $x$ pequeno:

```python
import math

for x in [0.1, 0.001, 1e-5, 1e-8, 1e-9]:
    print(x, round((1 - math.cos(x)) / x**2, 6))
```

```text
0.1 0.499583
0.001 0.5
1e-05 0.5
1e-08 0.0
1e-09 0.0
```

As primeiras linhas acertam. Nas últimas, `math.cos(x)` já arredondou para 1 e o numerador virou zero redondo. A tabela com $x=10^{-9}$ jura que o limite é 0. A álgebra decide; o computador só testemunha.

## Treino rápido

Encontre o limite, ou diga que ele não existe.

1. $x\to3$ em $2x+1$
2. $x\to5$ em $(x^2-25)/(x-5)$
3. $x\to0$ em $(x^2+3x)/x$
4. $x\to1$ em $(x^2-3x+2)/(x-1)$
5. $\theta\to0$ em $\operatorname{sen}(2\theta)/\theta$
6. $x\to0$ em $|x|/x$
7. $x\to\infty$ em $(4x+7)/(2x-1)$
8. $x\to\infty$ em $5/x$
9. $x\to0^+$ em $1/x$
10. $h\to0$ em $\left((3+h)^2-9\right)/h$

<details>
<summary>Respostas do treino</summary>

1. 7. É contínua, basta substituir
2. $x+5\to10$
3. $x+3\to3$
4. $(x-1)(x-2)/(x-1)=x-2\to-1$
5. $2\cdot\operatorname{sen}(2\theta)/(2\theta)\to2$
6. Não existe: −1 pela esquerda, 1 pela direita
7. 2
8. 0
9. Dispara para $+\infty$, sem limite finito
10. $6+h\to6$

</details>

## Exercícios

**1.** Um robô anda a 0,8 m/s por 5 s. Use a fórmula do avanço para prever $x$ com $\omega=0{,}02$ rad/s e com $\omega=0$. Qual a diferença, em milímetros?

<details>
<summary>Resposta 1</summary>

Em linha reta, $vT=4$ m. Com $\omega=0{,}02$, $\theta=0{,}1$ rad e $\operatorname{sen}(0{,}1)/0{,}1=0{,}998334$, então $x=3{,}99334$ m. Faltam 6,7 mm. O avanço quase não muda com um giro pequeno. O desvio lateral, sim, e é ele que tira o robô da linha.

</details>

**2.** Um comando de motor é $u(e)=2e$ para erro $e<1$ e $u(e)=k$ para $e\ge1$. Que $k$ evita o tranco em $e=1$? O que acontece com $k=5$?

<details>
<summary>Resposta 2</summary>

Pela esquerda, $2e\to2$. Para ser contínua, $k=2$, e o resultado é uma saturação. Com $k=5$, o comando pula de 2 para 5 quando o erro cruza 1. Se o erro ficar oscilando em torno de 1, o motor leva trancos sem parar.

</details>

**3.** Calcule $\lim_{x\to0}(1-\cos x)/x^2$ no papel. Dica: multiplique em cima e embaixo por $1+\cos x$.

<details>
<summary>Resposta 3</summary>

O numerador vira $1-\cos^2x=\operatorname{sen}^2x$. Fica $\left(\dfrac{\operatorname{sen}x}{x}\right)^2\cdot\dfrac{1}{1+\cos x}\to1\cdot\dfrac12=\dfrac12$. Essa é a origem da aproximação $\cos x\approx1-x^2/2$ para ângulos pequenos.

</details>

**4.** Para a função $x^2$ perto de $x=3$, alguém exige erro menor que 0,07 em relação a 9. A que distância de 3 você precisa ficar?

<details>
<summary>Resposta 4</summary>

Com $x=3+h$, o erro é $|6h+h^2|$. Com $|h|\le0{,}01$, ele é no máximo $0{,}06+0{,}0001=0{,}0601$, dentro do combinado. Outras distâncias servem; o contrato pede uma, não a maior. A maior é um pouco menor que $0{,}07/6=0{,}0117$.

</details>

**5.** O colega calculou uma derivada com `h = 1e-15` "para ficar bem preciso". Explique o problema em duas frases e sugira um $h$.

<details>
<summary>Resposta 5</summary>

Com números perto de 1, o computador guarda uns 16 algarismos, e $10^{-15}$ ocupa só o último. A subtração sobra com um algarismo ou nenhum, e a divisão por $10^{-15}$ amplia o estrago. Com a diferença para a frente, $h\approx10^{-8}$ é um bom ponto de partida; com dados de sensor, precisa ser muito maior.

</details>

**Próximo:** [1.7 · Derivadas: a taxa de variação](/matematica/derivadas/)
