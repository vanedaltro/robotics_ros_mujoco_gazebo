---
title: "1.15 · Estatística: melhorou ou foi sorte?"
description: "Vinte empurrões no controlador antigo: 8 quedas. Vinte no novo: 4 quedas. Caiu pela metade! Pode trocar? Calma. Dois robôs idênticos dão uma diferença dessas em 30% das vezes."
---

Vinte empurrões no controlador antigo: 8 quedas. Vinte no novo: 4 quedas. Caiu pela metade! Pode trocar?

Calma. Pegue dois robôs **idênticos**, faça o mesmo teste, e uma diferença desse tamanho aparece em 30% das vezes. O novo pode ser melhor. Só que esse teste não mostrou isso.

Neste capítulo você aprende a separar melhora de sorte: contar quedas, dizer quanto confia numa média, testar uma diferença e, a parte que quase todo mundo pula, calcular **antes** quantos ensaios fazer.

**Antes de começar:** [Probabilidade e estatística para robôs](/matematica/probabilidade/), principalmente variância e o $1/\sqrt N$, e a exponencial, de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Contar quedas: a binomial

Cada empurrão termina de dois jeitos: caiu ou não caiu. Digamos que a chance de cair seja $p=0{,}2$, e que um empurrão não influencie o outro. Em 3 empurrões, qual a chance de **uma** queda?

**Na mão.** Cair só no primeiro: $0{,}2\times0{,}8\times0{,}8=0{,}128$. Só no segundo e só no terceiro dão o mesmo. São 3 jeitos: $3\times0{,}128=0{,}384$.

Para $k$ quedas em $n$ empurrões, a conta é igual: a chance de um jeito, vezes o número de jeitos.

$$
P(k)=\binom nk\,p^k(1-p)^{n-k},\qquad \binom nk=\frac{n!}{k!\,(n-k)!}
$$

É a distribuição **binomial**. O símbolo $\binom nk$ lê-se "n escolhe k", e conta de quantos jeitos dá para escolher quais $k$ empurrões derrubam. A média é $np$. A variância é $np(1-p)$: cada empurrão contribui com $p(1-p)$, e variâncias independentes se somam.

```python
import math
import numpy as np

def binomial(k, n, p):
    """Chance de k quedas em n empurrões, se cada empurrão derruba com chance p."""
    return math.comb(n, k) * p**k * (1 - p)**(n - k)

print("3 empurrões, p = 0,2:", [round(binomial(k, 3, 0.2), 3) for k in range(4)])

n, p = 20, 0.3
quedas = np.random.default_rng(0).binomial(n, p, 100000)
print(f"média {quedas.mean():.2f} (conta {n * p:.2f})   desvio {quedas.std():.2f} (conta {math.sqrt(n * p * (1 - p)):.2f})")
print(f"4 quedas ou menos: {sum(binomial(k, n, p) for k in range(5)):.0%}   8 ou mais: {sum(binomial(k, n, p) for k in range(8, n + 1)):.0%}")
```

```text
3 empurrões, p = 0,2: [0.512, 0.384, 0.096, 0.008]
média 6.00 (conta 6.00)   desvio 2.05 (conta 2.05)
4 quedas ou menos: 24%   8 ou mais: 23%
```

Olhe a última linha. Com um robô que cai 30% das vezes, o esperado em 20 empurrões é 6. Mas 4 ou menos sai em 24% das vezes, e 8 ou mais, em 23%. O nosso 8 contra 4 cabe inteiro dentro de um robô só.

## Contar travamentos: a de Poisson

E quando não há "tentativas", só tempo passando? O robô trava em média 2 vezes por hora. Quantas vezes vai travar na próxima?

Corte a hora em 3600 segundos. Em cada um, a chance de travar é minúscula, $2/3600$. Isso é uma binomial com $n$ enorme e $p$ pequeno. Fazendo as fatias cada vez mais finas, ela vira a distribuição de **Poisson**, em que $\lambda$ é o número médio de eventos no período:

$$
P(k)=\frac{\lambda^k e^{-\lambda}}{k!}
$$

De onde veio o $e$? Da chance de nenhum travamento. São $n$ fatias, e em todas nada acontece: $(1-\lambda/n)^n$. É a conta dos juros do capítulo da exponencial com sinal trocado, e ela vai para $e^{-\lambda}$. (Esse $\lambda$ não é o autovalor. A letra é a mesma, o assunto não.)

A média é $\lambda$, e a variância também. **Na mão**, a chance de uma hora sem travar: $e^{-2}\approx13{,}5\%$.

```python
import math

def poisson(k, taxa):
    return taxa**k * math.exp(-taxa) / math.factorial(k)

print("2 travamentos por hora, em média")
for k in range(6):
    fatias = math.comb(3600, k) * (2 / 3600)**k * (1 - 2 / 3600)**(3600 - k)   # binomial, segundo a segundo
    print(f"  {k} na próxima hora: Poisson {poisson(k, 2):.4f}   binomial {fatias:.4f}")
print(f"turno de 8 h sem nenhum: {poisson(0, 16):.1e}")
```

```text
2 travamentos por hora, em média
  0 na próxima hora: Poisson 0.1353   binomial 0.1353
  1 na próxima hora: Poisson 0.2707   binomial 0.2707
  2 na próxima hora: Poisson 0.2707   binomial 0.2707
  3 na próxima hora: Poisson 0.1804   binomial 0.1805
  4 na próxima hora: Poisson 0.0902   binomial 0.0902
  5 na próxima hora: Poisson 0.0361   binomial 0.0361
turno de 8 h sem nenhum: 1.1e-07
```

Serve para mensagem perdida na rede, falha de sensor, buraco na estrada. A condição é que os eventos não andem em bando. Travamento que puxa travamento não é Poisson.

## Por que o sino aparece em todo lugar?

No capítulo anterior eu disse que somas de várias causas independentes "tendem a formar o sino". Isso tem nome: **teorema do limite central**. Tire a média de $n$ medidas independentes, de uma distribuição qualquer com variância finita. Quando $n$ cresce, a **média** fica com cara de gaussiana, com desvio $\sigma/\sqrt n$. As medidas continuam tortas como sempre. Quem se comporta é a média.

O atraso de uma mensagem é um bom teste, porque é bem torto: quase sempre curto, às vezes enorme, nunca negativo.

```python
import numpy as np

rng = np.random.default_rng(0)
print("  n   desvio da média   conta   dentro de 2 desvios   acima   abaixo")
for n in (1, 5, 30, 200):
    medias = rng.exponential(10, (50000, n)).mean(axis=1)    # atraso médio de 10 ms, nada parecido com um sino
    z = (medias - 10) / (10 / np.sqrt(n))
    print(f"{n:3}   {medias.std():15.2f}   {10 / np.sqrt(n):5.2f}   {np.mean(abs(z) < 2):19.1%}   {np.mean(z > 2):5.1%}   {np.mean(z < -2):6.1%}")
```

```text
  n   desvio da média   conta   dentro de 2 desvios   acima   abaixo
  1             10.05   10.00                 95.0%    5.0%     0.0%
  5              4.49    4.47                 95.8%    4.2%     0.0%
 30              1.81    1.83                 95.8%    3.1%     1.1%
200              0.71    0.71                 95.5%    2.6%     1.9%
```

Num sino perfeito, seriam 95,4% dentro e 2,3% em cada ponta. O meio chega lá depressa. As pontas, não: com 30 medidas, ainda há 3,1% de um lado e 1,1% do outro. A regra "com 30 já é normal" vale para o meio do sino, e com desconto.

Junte as medidas você mesmo:

<cena-3d nome="sino-que-aparece"></cena-3d>

## Quanto eu confio nessa média?

Cinco ensaios de posição deram erros de 3,1; 2,4; 3,8; 2,9 e 3,3 cm. A média é 3,1 cm. E o erro **de verdade**, aquele que apareceria com infinitos ensaios?

Dê uma faixa, não um número. Se a média tem desvio $s/\sqrt n$, e um sino guarda 95% da área a 1,96 desvio do centro, a faixa seria a média mais ou menos $1{,}96\,s/\sqrt n$.

Falta um detalhe. O desvio $s$ também foi estimado, com só cinco dados, e às vezes sai pequeno demais. O conserto é trocar o 1,96 por um número maior, o **fator t**, que depende de $n$:

$$
\bar x\pm t\,\frac{s}{\sqrt n}
$$

É o **intervalo de confiança** de 95%. **Na mão**, com $s=0{,}515$ e $t=2{,}78$: a folga é $2{,}78\times0{,}515/\sqrt5\approx0{,}64$ cm, e o intervalo vai de 2,46 a 3,74 cm.

O 2,78 vem de uma tabela, ou de `t.ppf(0.975, n - 1)`. É 0,975 e não 0,95 porque os 5% de erro se dividem em duas pontas, 2,5% em cada. E é $n-1$, chamado de **graus de liberdade**, pelo mesmo motivo da variância: a média já gastou um dos dados. Apesar da letra, este $t$ não tem nada a ver com tempo.

```python
import numpy as np
from scipy.stats import t

erros = np.array([3.1, 2.4, 3.8, 2.9, 3.3])                  # cm, cinco ensaios
n, media, s = len(erros), erros.mean(), erros.std(ddof=1)
folga = t.ppf(0.975, n - 1) * s / np.sqrt(n)
print(f"média {media:.2f} cm   desvio {s:.2f}   fator t {t.ppf(0.975, n - 1):.2f}   intervalo {media - folga:.2f} a {media + folga:.2f} cm")

# A promessa de 95% se cumpre? Aqui a verdade é conhecida: 3 cm.
rng = np.random.default_rng(0)
for n in (3, 5, 10, 30):
    x = rng.normal(3, 0.5, (100000, n))
    distancia = abs(x.mean(axis=1) - 3) / (x.std(axis=1, ddof=1) / np.sqrt(n))
    print(f"n = {n:2}   com 1,96 acerta {np.mean(distancia < 1.96):.1%}   com t = {t.ppf(0.975, n - 1):.2f} acerta {np.mean(distancia < t.ppf(0.975, n - 1)):.1%}")
```

```text
média 3.10 cm   desvio 0.51   fator t 2.78   intervalo 2.46 a 3.74 cm
n =  3   com 1,96 acerta 81.3%   com t = 4.30 acerta 95.1%
n =  5   com 1,96 acerta 87.7%   com t = 2.78 acerta 95.0%
n = 10   com 1,96 acerta 91.8%   com t = 2.26 acerta 95.0%
n = 30   com 1,96 acerta 94.0%   com t = 2.05 acerta 94.9%
```

Com cinco ensaios, quem usa 1,96 promete 95% e entrega 88%. Com 30, a diferença quase some.

O que esses 95% querem dizer? É a taxa de acerto da **receita**. Repita o experimento cem vezes, faça cem intervalos, e uns 95 vão conter o valor verdadeiro. O seu, em particular, contém ou não contém, e você não sabe qual dos dois:

<cena-3d nome="cem-intervalos"></cena-3d>

## E para taxa de quedas?

Para uma proporção, a receita $\hat p\pm1{,}96\sqrt{\hat p(1-\hat p)/n}$ tem um defeito engraçado: com zero quedas, ela dá um intervalo de largura zero. O robô nunca vai cair, garantido! Claro que não.

O intervalo de **Wilson** conserta isso. Ele pergunta ao contrário: quais taxas verdadeiras tornariam o meu resultado normal, a menos de 1,96 desvio?

Responder dá uma equação do segundo grau em $p$, e a função abaixo é a Bhaskara dela. Não precisa decorar: copie, use e olhe os resultados.

```python
import math

def wilson(quedas, n, z=1.96):
    p, centro = quedas / n, 1 + z * z / n
    folga = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return max(0.0, (p + z * z / (2 * n) - folga) / centro), (p + z * z / (2 * n) + folga) / centro

for quedas, n in ((8, 20), (4, 20), (0, 20), (40, 100), (400, 1000)):
    a, b = wilson(quedas, n)
    print(f"{quedas:3} quedas em {n:4}: {quedas / n:4.0%}   intervalo {a:.1%} a {b:.1%}")
```

```text
  8 quedas em   20:  40%   intervalo 21.9% a 61.3%
  4 quedas em   20:  20%   intervalo 8.1% a 41.6%
  0 quedas em   20:   0%   intervalo 0.0% a 16.1%
 40 quedas em  100:  40%   intervalo 30.9% a 49.8%
400 quedas em 1000:  40%   intervalo 37.0% a 43.1%
```

Compare as duas primeiras linhas. O antigo cai entre 22% e 61% das vezes; o novo, entre 8% e 42%. Vinte empurrões dizem muito pouco. E zero queda em 20 ainda combina com um robô que cai 16% das vezes.

## Melhorou ou foi sorte?

Agora o truque mais bonito do capítulo. Suponha que os dois controladores sejam **iguais**. Então as etiquetas "A" e "B" não significam nada, e dá para trocar as etiquetas à vontade. Junte os 40 resultados, 12 quedas e 28 em pé, embaralhe, separe 20 para cada lado e anote a diferença. Repita milhares de vezes.

Com isso você sabe o que a sorte faz sozinha. Falta comparar com o que você viu:

<cena-3d nome="embaralhar-etiquetas"></cena-3d>

A fração de embaralhadas com diferença **igual ou maior** que a sua se chama **valor-p**. O método é o **teste de permutação**, e a suposição de que os dois são iguais é a **hipótese nula**.

```python
import numpy as np

rng = np.random.default_rng(0)

def valor_p(quedas_a, quedas_b, n, voltas=100000):
    """Embaralha as etiquetas A e B e conta diferenças tão grandes quanto a vista."""
    vista = abs(quedas_a - quedas_b)
    # Dar n etiquetas "A" ao acaso: quantas caem em cima de uma queda?
    a = rng.hypergeometric(quedas_a + quedas_b, 2 * n - quedas_a - quedas_b, n, voltas)
    return np.mean(abs(a - (quedas_a + quedas_b - a)) >= vista)

for a, b, n in ((8, 4, 20), (40, 20, 100), (402, 398, 1000)):
    print(f"A caiu {a} e B caiu {b}, em {n} cada: valor-p {valor_p(a, b, n):.4f}")
```

```text
A caiu 8 e B caiu 4, em 20 cada: valor-p 0.3020
A caiu 40 e B caiu 20, em 100 cada: valor-p 0.0034
A caiu 402 e B caiu 398, em 1000 cada: valor-p 0.8911
```

- **8 contra 4 em 20:** a sorte faz isso em 30% das vezes. Não prova nada.
- **40 contra 20 em 100:** as mesmas taxas, cinco vezes mais ensaios. A sorte faz isso em 0,3% das vezes. Aí sim.
- **402 contra 398 em 1000:** mil ensaios, e nada para ver.

O costume é chamar de "significativo" o que fica abaixo de 0,05. É só um costume, não uma lei da física.

Cuidado com a leitura. O valor-p **não** é a chance de os robôs serem iguais. É a chance de ver uma diferença assim **se** eles forem iguais. E um valor alto não prova igualdade: quer dizer que o teste não conseguiu separar os dois.

## Dê o mesmo empurrão para os dois

Boa parte da sorte vem do empurrão, e não do controlador. Então tire o empurrão da conta: use a mesma lista para os dois e compare ensaio por ensaio.

```python
import numpy as np

rng = np.random.default_rng(3)
n = 30
empurrao = rng.uniform(0, 10, n)                             # o mesmo empurrão para os dois
erro_a = 1.0 + empurrao + rng.normal(0, 0.5, n)              # mm
erro_b = 0.5 + empurrao + rng.normal(0, 0.5, n)              # B é 0,5 mm melhor

def intervalo(x):
    folga = 2.05 * x.std(ddof=1) / np.sqrt(n)                # t para 29 graus de liberdade
    return x.mean() - folga, x.mean() + folga

print("A sozinho: {:.2f} a {:.2f} mm".format(*intervalo(erro_a)))
print("B sozinho: {:.2f} a {:.2f} mm".format(*intervalo(erro_b)))
print("A menos B, ensaio por ensaio: {:.2f} a {:.2f} mm".format(*intervalo(erro_a - erro_b)))
```

```text
A sozinho: 4.69 a 6.77 mm
B sozinho: 4.17 a 6.22 mm
A menos B, ensaio por ensaio: 0.27 a 0.80 mm
```

Sozinhos, os dois intervalos se sobrepõem quase inteiros, e a melhora de 0,5 mm some no meio de empurrões que valem até 10 mm. Na diferença, o empurrão aparece dos dois lados e se cancela. Sobra o que interessa, e o zero ficou fora do intervalo.

No simulador isso é de graça: basta repetir a semente. É a melhor pechincha da estatística, e a prova dos controladores em [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/) usa exatamente isso.

## Quantos ensaios eu preciso?

Faça essa conta **antes**. Para comparar duas taxas de queda, com $\bar p$ no meio das duas e $\Delta$ de diferença, uma boa aproximação é

$$
n\approx\frac{16\,\bar p\,(1-\bar p)}{\Delta^2}\quad\text{ensaios para cada um}
$$

São duas exigências. A primeira: com robôs iguais, alarme falso em só 5% das vezes. É o 1,96 de sempre. A segunda: se a melhora existir, descobri-la em 80% das vezes. Esses 80% se chamam **poder** do teste, e custam mais 0,84 desvio, porque um sino tem 80% da área abaixo de 0,84. Junte: $2\,(1{,}96+0{,}84)^2\approx15{,}7$, que a gente arredonda para 16. O 2 está ali porque são dois robôs, cada um com a sua sorte.

**Na mão**, de 40% para 20%: $16\times0{,}3\times0{,}7/0{,}2^2=84$ empurrões para cada um.

```python
import numpy as np

rng = np.random.default_rng(0)

def descobre(n, pa=0.4, pb=0.2, voltas=20000):
    """Fração dos experimentos em que a diferença passa de 1,96 desvio."""
    a, b = rng.binomial(n, pa, voltas) / n, rng.binomial(n, pb, voltas) / n
    media = (a + b) / 2
    desvio = np.sqrt(2 * media * (1 - media) / n)
    return np.mean(abs(a - b) > 1.96 * desvio)

print("B cai mesmo a metade: 40% contra 20%")
for n in (20, 50, 84, 200):
    print(f"  {n:3} empurrões cada: descobre em {descobre(n):.0%} das vezes")
print(f"iguais, 84 cada: alarme falso em {descobre(84, 0.3, 0.3):.1%}")
```

```text
B cai mesmo a metade: 40% contra 20%
   20 empurrões cada: descobre em 29% das vezes
   50 empurrões cada: descobre em 60% das vezes
   84 empurrões cada: descobre em 83% das vezes
  200 empurrões cada: descobre em 99% das vezes
iguais, 84 cada: alarme falso em 5.1%
```

Com 20 empurrões, mesmo que o novo caia de fato a metade, você só descobriria em 29% das vezes. O teste do começo do capítulo já nasceu fraco.

E repare no $\Delta^2$ embaixo. Quer enxergar uma diferença duas vezes menor? Quatro vezes mais ensaios.

## Três jeitos de se enganar com números certos

```python
import numpy as np

rng = np.random.default_rng(0)
voltas, passos = 20000, np.arange(20, 201, 10)               # espia a cada 10 empurrões
a = np.cumsum(rng.random((voltas, 200)) < 0.3, axis=1)[:, passos - 1] / passos
b = np.cumsum(rng.random((voltas, 200)) < 0.3, axis=1)[:, passos - 1] / passos
media = (a + b) / 2
passou = abs(a - b) > 1.96 * np.sqrt(2 * media * (1 - media) / passos)
print(f"robôs iguais. Olhando só no fim: {passou[:, -1].mean():.1%}   parando na primeira vitória: {passou.any(axis=1).mean():.1%}")
print(f"20 comparações sem nada acontecendo: {1 - 0.95**20:.0%} de chance de alguma dar positivo")
```

```text
robôs iguais. Olhando só no fim: 4.9%   parando na primeira vitória: 22.8%
20 comparações sem nada acontecendo: 64% de chance de alguma dar positivo
```

**Espiar e parar quando ganhar.** Você olha a cada 10 empurrões e para assim que aparece um "significativo". Com dois robôs iguais, o alarme falso pula de 5% para 23%. Decida o número de ensaios antes e olhe no fim.

<cena-3d nome="espiar-e-parar"></cena-3d>

**Testar vinte ideias e contar uma.** Com 20 comparações sem nenhuma melhora real, há 64% de chance de alguma dar positivo. Conte todas, e repita a vencedora com ensaios novos.

**Confundir significativo com importante.** Com um milhão de ensaios, 0,01 mm de melhora fica significativo. E ninguém vai notar. Mostre o tamanho da diferença com o intervalo, e não só o valor-p.

## Onde isso falha

Tudo aqui supôs ensaios independentes. Vinte empurrões seguidos com a bateria acabando não são vinte ensaios: são uma bateria contada vinte vezes. Misture a ordem de A e B, para que o cansaço do robô não caia só em um deles.

Em aprendizagem por reforço, a armadilha é outra. Uma rede testada em 1000 ensaios continua sendo **uma** rede. Se a pergunta é "este algoritmo é melhor?", cada treino conta como um ensaio, e você precisa de várias sementes de treino.

E a estatística só fala do que foi testado. Mil ensaios no tapete não dizem nada sobre a rampa molhada.

## Experimento

No último programa, troque o passo da espiada de 10 para 5 empurrões. O alarme falso sobe ou desce? Chute antes. Depois espie só duas vezes, no empurrão 100 e no 200.

<details>

<summary>O que aconteceu aqui</summary>

Sobe: com passo 5, o alarme falso vai de 22,8% para 25,6%. Cada espiada é mais uma chance de a sorte enganar você.

Espiando só no 100 e no 200, cai para 8,3%. Ainda passa dos 5% combinados, e foram só duas olhadas.

</details>

## Treino rápido

1. Robô que cai com $p=0{,}1$. Chance de nenhuma queda em 10 empurrões?
2. Média e desvio do número de quedas em 100 empurrões, com $p=0{,}2$
3. Em média, 3 mensagens perdidas por minuto. Chance de um minuto sem perda?
4. O intervalo tem folga de 2 cm com 25 ensaios. Quantos ensaios para 1 cm?
5. Zero quedas em 300 ensaios. Até quanto a taxa pode chegar? Use a regra dos três: com zero quedas em $n$ ensaios, o teto de 95% é cerca de $3/n$ (o exercício 1 mostra de onde ela vem)
6. Valor-p de 0,40. Os robôs são iguais?

<details>
<summary>Respostas do treino</summary>

1. $0{,}9^{10}\approx35\%$
2. $20$ e $\sqrt{100\times0{,}2\times0{,}8}=4$
3. $e^{-3}\approx5\%$
4. 100: metade da folga custa quatro vezes mais
5. $3/300=1\%$, com 95% de confiança
6. Não dá para saber. O teste só não conseguiu separar os dois

</details>

## Exercícios

**1.** De onde vem a regra dos três? Se o robô cai com chance $p$, escreva a chance de zero quedas em $n$ ensaios e ache o $p$ que torna isso igual a 5%.

<details>
<summary>Resposta 1</summary>

A chance é $(1-p)^n$. Para $p$ pequeno, $\ln(1-p)\approx-p$, então $(1-p)^n\approx e^{-np}$. Igualando a 0,05: $np=-\ln0{,}05\approx3{,}0$, ou $p\approx3/n$.

</details>

**2.** Você quer mostrar que as quedas foram de 10% para 5%. Quantos ensaios para cada controlador?

<details>
<summary>Resposta 2</summary>

$\bar p=0{,}075$ e $\Delta=0{,}05$: $n\approx16\times0{,}075\times0{,}925/0{,}0025=444$. Caiu pela metade, como no exemplo do capítulo, e mesmo assim precisa de cinco vezes mais ensaios. O que manda é a diferença absoluta.

</details>

**3.** Uma equipe testou 20 versões da rede e anunciou a que teve valor-p 0,03. O que você pediria?

<details>
<summary>Resposta 3</summary>

O resultado das outras 19 e um teste novo só da vencedora, com sorteios que ninguém usou. Entre 20 versões sem melhora, espera-se uma com valor-p abaixo de 0,05.

</details>

**4.** O intervalo de A vai de 2,0 a 3,0 cm, e o de B, de 2,7 a 3,5 cm. Eles se sobrepõem. Dá para dizer que empataram?

<details>
<summary>Resposta 4</summary>

Não. A pergunta é sobre a **diferença**, e ela tem o próprio intervalo. Com a folga de A igual a 0,5 e a de B igual a 0,4, a da diferença é perto de $\sqrt{0{,}5^2+0{,}4^2}=0{,}64$, para ensaios independentes. A diferença é $3{,}1-2{,}5=0{,}6$ cm: fica entre −0,04 e 1,24. Por um triz não exclui o zero. Se os ensaios forem em pares, faça a conta em pares e o resultado pode mudar.

</details>

**5.** Um colega testou A de manhã e B à tarde, 200 ensaios cada, com valor-p de 0,001. O que pode ter dado errado?

<details>
<summary>Resposta 5</summary>

A diferença existe, mas pode não ser do controlador: temperatura, bateria, piso, desgaste. O teste diz que não foi sorte. Não diz de quem é a culpa. Alternar A e B ao longo do dia resolveria.

</details>

**Próximo:** [1.16 · Equações diferenciais ordinárias](/matematica/edo/)
