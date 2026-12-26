---
title: "1.7 · Derivadas: a taxa de variação"
description: "Seu programa recebe a posição de um carrinho a cada 100 ms. Ele quer saber a velocidade agora. Só que \"agora\" não tem duração, e velocidade é distância dividida por…"
---

Seu programa recebe a posição de um carrinho a cada 100 ms. Ele quer saber a velocidade **agora**. Só que "agora" não tem duração, e velocidade é distância dividida por tempo. Zero dividido por zero. E então?

A saída é medir em intervalos cada vez menores e observar para onde o resultado vai. O valor de chegada se chama derivada. É a mesma pergunta do velocímetro, e o velocímetro também não entra em crise por isso.

**Antes de começar:** a inclinação de uma reta, de [Funções e gráficos](/matematica/funcoes-e-graficos/), e a ideia de limite, de [Limites: chegar perto sem encostar](/matematica/limites/). A parte em três dimensões usa [Vetores](/matematica/vetores/).

## Diminuir o intervalo e olhar

Pegue um movimento conhecido: $x(t)=t^2$, em metros, com $t$ em segundos. Queremos a velocidade em 2 s. Meça a posição em 2 s e um pouquinho depois, em $2+h$, e divida:

| Intervalo $h$ (s) | Posição em $2+h$ (m) | Velocidade média (m/s) |
|---:|---:|---:|
| 1 | 9 | $(9-4)/1=5$ |
| 0,1 | 4,41 | $0{,}41/0{,}1=4{,}1$ |
| 0,01 | 4,0401 | $0{,}0401/0{,}01=4{,}01$ |
| −0,1 | 3,61 | $(-0{,}39)/(-0{,}1)=3{,}9$ |

Os valores se aproximam de 4, pelos dois lados. Dá para apostar que a velocidade é 4 m/s. Mas aposta não é demonstração. Refaça a conta com letras, valendo para qualquer $t$:

$$
\bar v=\frac{(t+h)^2-t^2}{h}=\frac{t^2+2th+h^2-t^2}{h}=\frac{h(2t+h)}{h}=2t+h.
$$

Cortar o $h$ é permitido porque ele ainda não é zero. Agora repare: $2t+h$ não tem mais divisão por $h$. Quando $h$ encolhe, sobra $2t$. Em 2 s, 4 m/s. A tabela inteira cabe em $4+h$.

```python
def posicao(t):
    return t**2

t = 2.0
for h in [1, 0.1, 0.01, -0.1]:
    inclinacao = (posicao(t + h) - posicao(t)) / h
    print(h, round(inclinacao, 4))
```

```text
1 5.0
0.1 4.1
0.01 4.01
-0.1 3.9
```

## Os nomes: limite e derivada

Dizer que o **limite** é 4 significa: escolha a tolerância que quiser, por menor que seja, e existe um $h$ abaixo do qual o erro fica sempre dentro dela. No nosso caso o erro é exatamente $|h|$. Quer errar menos de um milésimo? Use $|h|$ menor que um milésimo. Ninguém precisou fazer $h=0$.

A **derivada** é o limite das inclinações:

$$
x'(t)=\frac{dx}{dt}=\dot x=\lim_{h\to0}\frac{x(t+h)-x(t)}{h}.
$$

As três notações dizem o mesmo. O ponto em cima é reservado para derivada no tempo, e robótica usa isso o dia todo. $dx/dt$ lembra as unidades: metros por segundo.

No gráfico, a velocidade média é a inclinação da reta que corta a curva em dois pontos, a **secante**. Aproximando os pontos, ela vira a **tangente**, que encosta na curva e tem a mesma inclinação dela ali.

![A secante passa por dois pontos da curva. Quando o segundo ponto se aproxima, ela gira até virar tangente. A numeração na imagem é de uma edição anterior.](/midia/b03.png)

[Veja esse giro aos 48 segundos do filme](/midia/robotica-manim.mp4).

Exemplo com $s(t)=2t^2$ em 1 s. A inclinação média é $\dfrac{2(1+h)^2-2}{h}=\dfrac{4h+2h^2}{h}=4+2h$, e o limite é 4 m/s. A tangente passa por $(1,2)$ com inclinação 4:

$$
s_{\rm tan}(t)=2+4(t-1).
$$

Em 1,1 s ela prevê 2,4 m, e o valor real é 2,42 m. Perto do ponto, a tangente é um excelente substituto da curva. Essa troca, curva por reta, sustenta quase todo o controle que vem depois.

## Derivar de novo: aceleração

A velocidade $v(t)=2t$ também muda. Repita a operação:

$$
a(t)=\lim_{h\to0}\frac{2(t+h)-2t}{h}=2\ \text{m/s}^2.
$$

A posição cresce como parábola, a velocidade como reta e a aceleração fica parada em 2. Leia os três gráficos juntos: onde a posição está mais inclinada, a velocidade é maior; onde a velocidade é horizontal, a aceleração é zero.

Cuidado com uma confusão comum. Velocidade zero **não** implica aceleração zero. Uma bola no ponto mais alto está parada por um instante e continua sendo puxada para baixo. Se as duas fossem zero, ela ficaria lá em cima.

Veja em números. A bola do capítulo 1.1 tem altura $z(t)=8t-5t^2$. Pela definição, a velocidade média é $8-10t-5h$, e no limite sobra $8-10t$. Derivando de novo, a aceleração é $-10$ m/s², sempre.

| $t$ (s) | altura (m) | velocidade (m/s) | aceleração (m/s²) |
|---:|---:|---:|---:|
| 0,4 | 2,4 | 4 | −10 |
| 0,8 | 3,2 | 0 | −10 |
| 1,2 | 2,4 | −4 | −10 |

Na mesma altura de 2,4 m, a bola sobe a 4 m/s e desce a 4 m/s. Quem conta a diferença é a inclinação.

<cena-3d nome="tres-graficos-da-bola"></cena-3d>

## Quando não existe derivada

Um robô vem a 1 m/s, bate na parede e volta a 1 m/s, no mesmo instante. A posição tem a forma $|t|$. Pela esquerda a inclinação é −1; pela direita, +1. Os lados discordam, então não há derivada naquele ponto.

Na vida real a borracha deforma e a inversão leva alguns milissegundos. O bico é do modelo. Mesmo assim, uma simulação de contato precisa tratá-lo com carinho, porque ali a tangente não existe.

## Agora com medições de verdade

Sensor tem ruído. Suponha um erro típico de 1 mm em cada leitura. Ao calcular a velocidade, esse erro é dividido por $h$. Um milímetro em 1 ms vira 1 m/s de erro. Diminuir $h$, que era a solução, agora é o problema.

Meça com dois pontos em volta do instante, a **diferença central**:

$$
\dot x(t)\approx\frac{x(t+h)-x(t-h)}{2h}.
$$

```python
import numpy as np

rng = np.random.default_rng(0)
ruido = 0.001
t = 1.0

for h in [0.1, 0.01, 0.001]:
    antes = 2 * (t - h)**2 + rng.normal(0, ruido, 10000)
    depois = 2 * (t + h)**2 + rng.normal(0, ruido, 10000)
    velocidade = (depois - antes) / (2 * h)
    print(h, "média", round(velocidade.mean(), 3), "desvio", round(velocidade.std(), 3))
```

```text
0.1 média 4.0 desvio 0.007
0.01 média 4.0 desvio 0.072
0.001 média 4.001 desvio 0.703
```

O desvio mede o espalhamento típico das respostas. A média acerta sempre, mas com $h$ de 1 ms uma leitura isolada de 4 m/s sai errada em 0,7 m/s. Dez vezes menos intervalo, dez vezes mais sujeira.

**Mude e preveja.** Troque o ruído para 0,1 mm. O que acontece com as três linhas? Depois encontre o $h$ que dá desvio perto de 0,02.

<details>

<summary>O que aconteceu aqui</summary>

Os três desvios ficam dez vezes menores: 0,001, 0,007 e 0,070. O ruído do sensor passa direto para a derivada, na mesma proporção.

Com o ruído original, de 1 mm, $h\approx0{,}035$ s dá um desvio perto de 0,02.

</details>

Para uma lista inteira de medições, o NumPy faz as diferenças para você:

```python
import numpy as np

t = np.linspace(0, 2, 201)
s = 2 * t**2
v = np.gradient(s, t)
a = np.gradient(v, t)
print("v em t = 1:", round(v[100], 4))
print("a no meio:", round(a[100], 4))
print("a na borda:", round(a[0], 4))
```

```text
v em t = 1: 4.0
a no meio: 4.0
a na borda: 2.0
```

A aceleração é 4 em todo lugar, mas a borda mostrou 2. Nas pontas não há vizinho dos dois lados e a estimativa piora, principalmente ao derivar duas vezes. Desconfie das bordas.

## Um drone em espiral

Três dimensões é demais por hoje? Pode pular para "Uma espiada no caminho de volta". Leve só dois limites, que o próximo capítulo usa: quando $h\to0$, $\operatorname{sen}h/h$ vai para 1 e $(\cos h-1)/h$ vai para 0.

A derivada funciona componente por componente. Um drone faz uma curva de raio 1 m e sobe meio metro por segundo:

$$
\mathbf r(t)=(\cos t,\ \operatorname{sen}t,\ t/2).
$$

![A hélice percorrida pelo drone: gira em torno do eixo vertical enquanto sobe.](/midia/c00.png)

Escolha o instante zero, em $P=(1,0,0)$, e um instante $h$ depois, em $Q=\mathbf r(h)$.

![O ponto branco é o instante de referência, e o laranja, onde o drone está h segundos depois.](/midia/c01.png)

O deslocamento é a seta reta de $P$ a $Q$, mais curta que o arco percorrido:

$$
\Delta\mathbf r=(\cos h-1,\ \operatorname{sen}h,\ h/2).
$$

![A seta corta caminho; o drone foi pela curva.](/midia/c02.png)

Divida por $h$ e você tem a velocidade média. A componente vertical já é exata: $(h/2)/h=0{,}5$ para qualquer $h$ diferente de zero.

![A velocidade média, desenhada a partir de P. Em algumas imagens desta sequência, um quadradinho aparece no lugar do índice y.](/midia/c03.png)

Reduzindo $h$ pela direita, a seta se deita sobre a tangente. Restam dois limites, que valem com o ângulo em radianos:

$$
\lim_{h\to0}\frac{\cos h-1}{h}=0,\qquad \lim_{h\to0}\frac{\operatorname{sen}h}{h}=1.
$$

O segundo foi provado em [Limites](/matematica/limites/). O primeiro sai do exercício 3 de lá, em que $(1-\cos h)/h^2$ vai para $\tfrac12$. Basta escrever $\dfrac{\cos h-1}{h}=-h\cdot\dfrac{1-\cos h}{h^2}$: um fator vai para 0, o outro para $\tfrac12$, e o produto vai para 0. O segundo tem uma leitura simples: num arco bem pequeno, a altura do ponto no círculo quase não se distingue do próprio arco. Para $h=0{,}1$ rad, $\operatorname{sen}h=0{,}09983$.

![Aproximação pela direita: a velocidade média tende à tangente.](/midia/c04.png)

Pela esquerda, $Q$ está no passado. O deslocamento aponta para trás, mas o tempo também é negativo, e a divisão desvira a seta. O limite é o mesmo.

![Aproximação pela esquerda: mesma tangente, como tem de ser.](/midia/c05.png)

Arraste o $h$ e faça os dois limites com a mão.

<cena-3d nome="velocidade-na-helice"></cena-3d>

Isso foi no instante zero. Para um instante qualquer é preciso saber derivar seno e cosseno, e essa conta está no [próximo capítulo](/matematica/regras-de-derivacao/). Por enquanto, aceite o resultado e confira que em $t=0$ ele dá $(0,\,1,\,1/2)$, o que acabamos de achar:

$$
\mathbf v(t)=(-\operatorname{sen}t,\ \cos t,\ 1/2),\qquad \lVert\mathbf v\rVert=\sqrt{\operatorname{sen}^2t+\cos^2t+\tfrac14}=\frac{\sqrt5}{2}\approx1{,}118\ \text{m/s}.
$$

![A velocidade acompanha a tangente: a rapidez é constante e a direção, não.](/midia/c06.png)

E a aceleração é $\mathbf a(t)=(-\cos t,\ -\operatorname{sen}t,\ 0)$. Rapidez constante com aceleração diferente de zero: fazer curva custa aceleração. Ela aponta para o eixo da hélice e é perpendicular à velocidade, já que $\mathbf a\cdot\mathbf v=0$. Muda a direção e não mexe na rapidez.

![A aceleração, em laranja, aponta para o eixo e só entorta a trajetória.](/midia/c07.png)

```python
import sympy as sp

t, h = sp.symbols("t h", real=True)
r = sp.Matrix([sp.cos(t), sp.sin(t), t / 2])

media = (r.subs(t, h) - r.subs(t, 0)) / h
direita = [sp.limit(c, h, 0, dir="+") for c in media]
esquerda = [sp.limit(c, h, 0, dir="-") for c in media]
v = r.diff(t)
a = v.diff(t)

print("pela direita:", direita)
print("pela esquerda:", esquerda)
print("rapidez:", sp.trigsimp(v.norm()))
print("a · v =", sp.trigsimp(v.dot(a)))
```

```text
pela direita: [0, 1, 1/2]
pela esquerda: [0, 1, 1/2]
rapidez: sqrt(5)/2
a · v = 0
```

A sequência completa está no filme [Limites em 3D](/midia/hd-01-limites-3d.mp4). Pause a cada 15 segundos e diga em voz alta o que mudou. O filme seguinte, [Derivadas em 3D](/midia/hd-02-derivadas-3d.mp4), leva a mesma ideia para um terreno, assunto de [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/).

## Uma espiada no caminho de volta

Derivar leva da posição à velocidade. Dá para voltar? Dá, somando pequenos deslocamentos. Na figura, a área sob a velocidade $2t$ até 3 s é um triângulo de 9 m, e $t^2$ em 3 s vale 9.

![O triângulo de base 3 s e altura 6 m/s tem área de 9 m, que é a posição em 3 s.](/midia/calculo.png)

[A área crescendo com o tempo, em 8 segundos](/midia/calculo.mp4). O laboratório que faz as duas contas está em [Fundamentos.zip](/midia/fundamentos.zip), e o caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) traz as derivações em SymPy. O caminho de volta ganha um capítulo só dele: [Integrais: somar pequenos pedaços](/matematica/integrais/).

## Onde isso falha

Derivar um encoder de poucos pulsos em intervalos curtos dá uma velocidade que pula entre dois ou três valores. Não é ruído do motor: em 1 ms chegou um pulso ou não chegou nenhum. Com 1.200 pulsos por volta, um pulso em 1 ms vale 5,2 rad/s. Ou você espera mais, e recebe a notícia atrasada, ou filtra, e também recebe atrasada. Essa troca está em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/).

## Treino rápido

Calcule pela definição, simplificando antes de encolher $h$.

1. $x=5t$
2. $x=7$
3. $x=3t^2$
4. $x=t^2+t$
5. A velocidade de $x=3t^2$ em 2 s
6. A reta tangente a $x=t^2$ em $t=1$
7. A posição desce de 4 m para 1 m em 6 s. Velocidade média?
8. Se $v$ passa de 2 m/s para 5 m/s em 0,5 s, qual a aceleração média?
9. A unidade da derivada de um torque (N·m) em relação a um ângulo (rad)
10. $x=t^3$ (abra $(t+h)^3=t^3+3t^2h+3th^2+h^3$)

<details>
<summary>Respostas do treino</summary>

1. $5h/h=5$
2. 0: o que não muda tem taxa zero
3. $(6th+3h^2)/h=6t+3h$, limite $6t$
4. $2t+h+1$, limite $2t+1$
5. 12 m/s
6. $1+2(t-1)=2t-1$
7. $-0{,}5$ m/s
8. 6 m/s²
9. N·m/rad, a unidade de uma mola de torção
10. $3t^2+3th+h^2$, limite $3t^2$

</details>

## Exercícios

**1.** A posição é $x(t)=t^2-4t$ metros. Encontre a velocidade pela definição. Quando o robô para? Qual a aceleração nesse instante?

<details>
<summary>Resposta 1</summary>

A inclinação média é $2t+h-4$ e a velocidade é $2t-4$. Ele para em 2 s, na posição $-4$ m. A aceleração é 2 m/s² o tempo todo, inclusive quando ele está parado. Por isso ele não fica parado.

</details>

**2.** Leituras de posição a cada 0,1 s: 0; 0,02; 0,08; 0,18; 0,32 m. Estime a velocidade em 0,2 s por diferença central e a aceleração no mesmo instante.

<details>
<summary>Resposta 2</summary>

Velocidade: $(0{,}18-0{,}02)/0{,}2=0{,}8$ m/s. Para a aceleração, use as velocidades dos trechos vizinhos: $(0{,}18-0{,}08)/0{,}1=1{,}0$ e $(0{,}08-0{,}02)/0{,}1=0{,}6$. A diferença, dividida por 0,1 s, dá 4 m/s². Os dados são de $2t^2$, e bate.

</details>

**3.** Com erro típico de 1 mm em cada leitura, a diferença central tem erro típico de $0{,}001\sqrt2/(2h)$. Que $h$ garante erro típico de 0,02 m/s?

<details>
<summary>Resposta 3</summary>

$h=0{,}001\times1{,}414/(2\times0{,}02)\approx0{,}035$ s. O $\sqrt2$ aparece porque duas leituras independentes entram na conta; a explicação está em [Probabilidade e estatística para robôs](/matematica/probabilidade/). Compare com a tabela impressa: em $h=0{,}01$ a fórmula dá 0,071.

</details>

**4.** Um colega calcula a derivada de $|t|$ em zero por diferença central e obtém 0. Está certo?

<details>
<summary>Resposta 4</summary>

A conta dá $(|h|-|-h|)/2h=0$, mas a derivada não existe: os lados dão −1 e +1. O método numérico devolve um número mesmo quando não há resposta. Compare os dois lados se suspeitar de um bico.

</details>

**5.** Na espiral, mude a subida para 2 m por segundo. O que acontece com a rapidez e com a aceleração?

<details>
<summary>Resposta 5</summary>

$\mathbf v=(-\operatorname{sen}t,\cos t,2)$ e a rapidez vira $\sqrt5\approx2{,}236$ m/s. A aceleração não muda, porque subir com velocidade constante não exige nenhuma. Só a curva cobra.

</details>

**Próximo:** [1.8 · Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/)
