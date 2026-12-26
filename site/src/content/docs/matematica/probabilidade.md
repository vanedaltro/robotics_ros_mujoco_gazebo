---
title: "1.14 · Probabilidade e estatística para robôs"
description: "O robô está parado a dois metros da parede. O sensor diz 2,03. Depois 1,98. Depois 2,05. A parede não se mexeu. Em qual leitura acreditar?"
---

O robô está parado a dois metros da parede. O sensor diz 2,03. Depois 1,98. Depois 2,05. A parede não se mexeu. Em qual leitura acreditar?

Em nenhuma sozinha, e um pouco em todas. Probabilidade é a linguagem para dizer "quanto" se acredita. Com ela a gente junta sensores que discordam, base do filtro de Kalman, e ensina um robô a repetir as tentativas que deram certo, base da aprendizagem por reforço.

**Antes de começar:** integrais, de [Integrais: somar pequenos pedaços](/matematica/integrais/), logaritmo, de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/), e [autovalores](/matematica/autovalores-e-svd/).

## Média e espalhamento

Cinco leituras: 2,03; 1,98; 2,05; 1,96; 1,98 m. A **média** é a soma dividida pela quantidade: $10{,}00/5=2{,}00$ m.

Para medir o espalhamento, veja quanto cada leitura se afasta da média: 0,03; −0,02; 0,05; −0,04; −0,02. Somar isso dá zero, sempre, porque a média fica no meio. Eleve ao quadrado antes: 0,0009; 0,0004; 0,0025; 0,0016; 0,0004. A soma é 0,0058. Divida por $n-1=4$:

$$
s^2=\frac1{n-1}\sum_{i=1}^n(x_i-\bar x)^2=0{,}00145\ \text{m}^2.
$$

É a **variância**. A unidade ficou ao quadrado, então tire a raiz e obtenha o **desvio-padrão**, $s\approx0{,}038$ m. Traduzindo: as leituras costumam errar uns 4 cm.

Por que $n-1$ e não $n$? A média foi calculada com os mesmos dados e se ajustou a eles, o que deixa os afastamentos um pouco menores do que deveriam. Dividir por $n-1$ compensa. Com uma leitura só, daria 0/0, o que é honesto: uma leitura não diz nada sobre espalhamento.

```python
import numpy as np

leituras = np.array([2.03, 1.98, 2.05, 1.96, 1.98])
media = leituras.mean()
desvios = leituras - media
variancia = np.sum(desvios**2) / (len(leituras) - 1)
print("média:", round(media, 4))
print("variância:", round(variancia, 6))
print("desvio:", round(np.sqrt(variancia), 4), "=", round(leituras.std(ddof=1), 4))
```

```text
média: 2.0
variância: 0.00145
desvio: 0.0381 = 0.0381
```

O NumPy divide por $n$ se você não pedir `ddof=1`.

## Probabilidade e esperança

A **probabilidade** de um evento é um número de 0 a 1. Pense nela como a fração de vezes em que ele acontece quando você repete o experimento muitas vezes. As probabilidades de todos os resultados possíveis somam 1.

Uma **variável aleatória** é um número que depende da sorte: a próxima leitura, a recompensa da próxima tentativa. Sua **esperança** é a média que você obteria com infinitas repetições. Cada valor entra com o peso da sua probabilidade:

$$
E[X]=\sum_i x_i\,P(X=x_i).
$$

Um robô pode pegar o atalho, que dá 10 pontos com probabilidade 0,7 e −20 com 0,3. A esperança é $7-6=1$ ponto. O caminho longo dá 3 pontos garantidos. Na média, o longo vence, mesmo que o atalho dê certo na maioria das vezes. Aprendizagem por reforço é, no fundo, procurar a decisão de maior esperança.

Duas regras bastam para quase tudo. Com constantes $a$ e $b$:

$$
E[aX+b]=aE[X]+b,\qquad E[X+Y]=E[X]+E[Y].
$$

A variância é a esperança do afastamento ao quadrado. Abra o quadrado, com $\mu=E[X]$:

$$
\operatorname{Var}(X)=E[(X-\mu)^2]=E[X^2]-\mu^2,\qquad \operatorname{Var}(aX+b)=a^2\operatorname{Var}(X).
$$

O passo do meio: $E[X^2-2\mu X+\mu^2]=E[X^2]-2\mu\cdot\mu+\mu^2=E[X^2]-\mu^2$. No atalho do robô, $E[X^2]=0{,}7\times100+0{,}3\times400=190$, e a variância é $190-1=189$. O desvio é 13,7 pontos para uma média de 1. É o que se chama de aposta.

Somar uma constante desloca tudo e não espalha nada. Dobrar a variável quadruplica a variância.

## A curva em forma de sino

Comece com a mais simples. Um sensor devolve qualquer valor entre 1,9 e 2,1 m, todos com a mesma chance. Desenhe um retângulo sobre essa faixa, com área 1. A base tem 0,2 m, então a altura é 5. A chance de cair entre 1,95 e 2,00 m é a área daquele pedaço: $0{,}05\times5=25\%$. Repare que a altura passou de 1, e tudo bem: quem é probabilidade é a área.

Uma distância é um número contínuo. A chance de sair **exatamente** 2,000000… é zero. Faz sentido perguntar pela chance de cair numa faixa, e ela é a área sob uma curva, a **densidade** $p(x)$:

$$
P(a\le X\le b)=\int_a^bp(x)\,dx,\qquad \int_{-\infty}^\infty p(x)\,dx=1.
$$

Densidade não é probabilidade. Ela tem unidade, 1/m neste caso, e pode passar de 1. Só a área não pode.

A densidade mais usada é a **gaussiana**, ou normal:

$$
p(x)=\frac1{\sqrt{2\pi}\,\sigma}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right).
$$

Não se assuste, leia por partes. $(x-\mu)/\sigma$ é a distância ao centro, contada em desvios-padrão. O quadrado trata os dois lados igual. A exponencial negativa faz a curva cair. O fator da frente só acerta a área para 1. Escreve-se $X\sim\mathcal N(\mu,\sigma^2)$.

![À esquerda, leituras simuladas e a gaussiana correspondente. À direita, erros em x e y que andam juntos e a elipse que contém 95% deles.](/midia/mat-gaussiana.png)

Ela aparece muito porque erros costumam ser somas de várias causas pequenas e independentes, e somas assim tendem a formar o sino. Quanto cabe em cada faixa?

```python
import math
import numpy as np

rng = np.random.default_rng(0)
z = rng.normal(0, 1, 200000)
for k in [1, 2, 3]:
    simulado = np.mean(np.abs(z) < k)
    exato = math.erf(k / math.sqrt(2))
    print(k, "sigma:", round(simulado, 4), round(exato, 4))
```

```text
1 sigma: 0.682 0.6827
2 sigma: 0.9545 0.9545
3 sigma: 0.9971 0.9973
```

Regra de bolso: 68, 95 e 99,7%. "Três sigmas" parece impossível, mas um sensor a 100 leituras por segundo passa disso umas 23 mil vezes por dia.

## Repetir melhora, mas devagar

Faça a média de $N$ leituras independentes, cada uma com variância $\sigma^2$. Para variáveis independentes as variâncias se somam. Então

$$
\operatorname{Var}\!\left(\frac1N\sum_iX_i\right)=\frac1{N^2}\,N\sigma^2=\frac{\sigma^2}{N}\quad\Longrightarrow\quad\text{desvio da média}=\frac{\sigma}{\sqrt N}.
$$

```python
import numpy as np

rng = np.random.default_rng(0)
sigma = 0.05
for n in [1, 4, 16, 64, 256]:
    medias = rng.normal(2.0, sigma, size=(20000, n)).mean(axis=1)
    print(n, "medido", round(medias.std(), 5), "previsto", round(sigma / np.sqrt(n), 5))
```

```text
1 medido 0.0498 previsto 0.05
4 medido 0.02509 previsto 0.025
16 medido 0.01254 previsto 0.0125
64 medido 0.00622 previsto 0.00625
256 medido 0.00311 previsto 0.00312
```

Para cortar o erro pela metade, quatro vezes mais leituras. Para um décimo, cem vezes. Isso cobra seu preço em dois lugares: no sensor, que demora para dar uma média boa, e na avaliação de um robô treinado, em que cinco tentativas dizem bem pouco.

**Mude e preveja.** Some um desvio fixo de 3 cm a todas as leituras. O que acontece com o desvio-padrão da média? E com o erro em relação à parede? Média nenhuma cura sensor descalibrado.

<details>

<summary>O que aconteceu aqui</summary>

O desvio-padrão da média continua caindo igualzinho, de 0,0498 até 0,0031 m. O erro em relação à parede para em 3 cm e não sai de lá.

O computador fica cada vez mais seguro de uma resposta errada.

</details>

## Quando dois erros andam juntos

Um robô com rumo ligeiramente errado erra em $x$ e em $y$ de forma combinada. A **covariância** mede essa cumplicidade:

$$
\operatorname{Cov}(X,Y)=E[(X-\mu_x)(Y-\mu_y)].
$$

**Na mão.** Três erros $(x,y)$, em cm: $(2,1)$, $(-1,-2)$ e $(-1,1)$. As médias são zero. Multiplique cada par: 2, 2 e −1. A soma é 3, e dividindo por $n-1=2$ a covariância é 1,5 cm². Os pares de mesmo sinal ganharam: os erros andam juntos.

Positiva: quando um está acima da média, o outro tende a estar também. Negativa: tende ao contrário. Dividida pelos dois desvios vira a **correlação**, entre −1 e 1. Independentes têm covariância zero, mas o inverso não vale: $X$ e $X^2$, com $X$ simétrico em torno de zero, têm covariância nula e um determina o outro.

Com várias grandezas, tudo cabe numa matriz simétrica. Na diagonal, variâncias; fora dela, covariâncias:

$$
P=\begin{bmatrix}0{,}04&0{,}03\\0{,}03&0{,}0625\end{bmatrix}\ \text{m}^2.
$$

Desvios de 0,2 m e 0,25 m, correlação $0{,}03/(0{,}2\times0{,}25)=0{,}6$. A nuvem de pontos forma uma elipse, como na figura: os eixos seguem os autovetores de $P$, e o tamanho de cada um cresce com a raiz do autovalor.

A matriz $P$ de cima, desenhada. Mude os desvios e a correlação e veja a elipse acompanhar.

<cena-3d nome="nuvem-e-covariancia"></cena-3d>

E se o estado passa por uma matriz, $\mathbf y=A\mathbf x$? O afastamento da média também passa por ela, então

$$
P_y=E[A\,\delta\,\delta^TA^T]=A\,P\,A^T,
$$

em que $\delta$ é o vetor de afastamentos. É a versão em matriz de $a^2\operatorname{Var}(X)$, e é metade do filtro de Kalman.

Um caso concreto. Use os mesmos números de $P$, mas imagine que agora o primeiro é uma posição, em metros, e o segundo, uma velocidade, em m/s. Depois de 0,1 s, a posição nova é $x+0{,}1v$. A variância dela é a da posição, mais $0{,}1^2$ vezes a da velocidade, mais duas vezes $0{,}1$ vezes a covariância: $0{,}04+0{,}000625+0{,}006=0{,}0466$. É o primeiro número que o programa abaixo imprime. $APA^T$ faz essa conta para todos os pares de uma vez.

```python
import numpy as np

rng = np.random.default_rng(2)
P = np.array([[0.04, 0.03], [0.03, 0.0625]])
A = np.array([[1.0, 0.1], [0.0, 1.0]])

amostras = rng.multivariate_normal([0, 0], P, size=200000)
novas = amostras @ A.T
print("fórmula:")
print((A @ P @ A.T).round(4))
print("amostras:")
print(np.cov(novas.T).round(4))
print("correlação:", round(0.03 / (0.2 * 0.25), 3))
```

```text
fórmula:
[[0.0466 0.0362]
 [0.0362 0.0625]]
amostras:
[[0.0466 0.0363]
 [0.0363 0.0625]]
correlação: 0.6
```

Se entra um ruído novo e independente, sua covariância $Q$ se soma: $APA^T+Q$. O assunto continua em [Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/).

## O bip mudou minha opinião

A **probabilidade condicional** $P(A\mid B)$ é a chance de $A$ sabendo que $B$ aconteceu. Conte só os casos em que $B$ ocorreu e veja em quantos deles $A$ também está:

$$
P(A\mid B)=\frac{P(A\text{ e }B)}{P(B)}.
$$

Um sensor apita diante de obstáculos. Ele acerta 90% das vezes quando há obstáculo, e dá alarme falso em 5% das vezes quando não há. Naquele corredor, há obstáculo em 10% dos trechos. Apitou. Qual a chance de haver algo?

Imagine 1.000 trechos. Em 100 há obstáculo, e o sensor apita em 90. Em 900 não há, e ele apita em 45. São 135 bips, 90 verdadeiros: $90/135\approx67\%$. Não é 90%. Trocar $P(\text{bip}\mid\text{obstáculo})$ por $P(\text{obstáculo}\mid\text{bip})$ é um engano comum e caro.

<cena-3d nome="mil-trechos-e-um-bip"></cena-3d>

Em fórmula, é a **regra de Bayes**:

$$
P(A\mid B)=\frac{P(B\mid A)\,P(A)}{P(B)}.
$$

$P(A)$ é o que você achava antes. $P(A\mid B)$, o que passou a achar. E dá para repetir: a opinião nova vira ponto de partida para o próximo bip, se os erros do sensor forem independentes entre si.

```python
p_obstaculo = 0.10
p_bip_se_obstaculo = 0.90
p_bip_se_livre = 0.05

p_bip = p_bip_se_obstaculo * p_obstaculo + p_bip_se_livre * (1 - p_obstaculo)
primeiro = p_bip_se_obstaculo * p_obstaculo / p_bip

p_bip_2 = p_bip_se_obstaculo * primeiro + p_bip_se_livre * (1 - primeiro)
segundo = p_bip_se_obstaculo * primeiro / p_bip_2
print("um bip:", round(primeiro, 4), "dois bips:", round(segundo, 4))
```

```text
um bip: 0.6667 dois bips: 0.973
```

## Dois sensores discordam: o Kalman em miniatura

A odometria diz 2,00 m com variância 0,04 m². O laser diz 2,30 m com variância 0,01 m². Os erros são independentes. Em que ponto apostar?

Escolha uma média ponderada, $\hat x=x_1+K(x_2-x_1)$: parta do primeiro e ande uma fração $K$ em direção ao segundo. A variância do resultado é $(1-K)^2\sigma_1^2+K^2\sigma_2^2$. Derive em $K$ e iguale a zero:

$$
-2(1-K)\sigma_1^2+2K\sigma_2^2=0\quad\Longrightarrow\quad K=\frac{\sigma_1^2}{\sigma_1^2+\sigma_2^2}.
$$

Quem tem mais incerteza cede mais. Substituindo, a variância final é $(1-K)\sigma_1^2$.

```python
def fundir(m1, var1, m2, var2):
    ganho = var1 / (var1 + var2)
    media = m1 + ganho * (m2 - m1)
    variancia = (1 - ganho) * var1
    return media, variancia, ganho

media, variancia, ganho = fundir(2.00, 0.04, 2.30, 0.01)
print("ganho:", round(ganho, 3))
print("média:", round(media, 3), "desvio:", round(variancia**0.5, 4))
```

```text
ganho: 0.8
média: 2.24 desvio: 0.0894
```

O desvio final, 0,089 m, é menor que o do melhor sensor, 0,1 m. Até o sensor ruim ajudou. O [Filtro de Kalman](/estimacao/kalman/) repete exatamente esse passo, alternado com a previsão $APA^T+Q$.

Quer mexer nas duas incertezas e ver a curva final se mover? A cena está em [Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/).

## Log-densidade: a ponte para a aprendizagem

Pode pular na primeira leitura. Esta seção só faz falta na [Parte 8](/rl/), e o melhor momento para ela é logo antes de [Gradiente de política e ator-crítico](/rl/gradiente-de-politica/). O capítulo seguinte não depende dela.

Dadas leituras independentes, a densidade conjunta é um produto. O logaritmo transforma produto em soma e salva o computador de números minúsculos. Para a gaussiana:

$$
\ln p(x)=-\frac{(x-\mu)^2}{2\sigma^2}-\ln\sigma-\frac12\ln(2\pi).
$$

Com $\sigma$ fixo, achar o $\mu$ que torna os dados mais prováveis é minimizar a soma dos quadrados. Mínimos quadrados era isso o tempo todo: máxima verossimilhança com erro gaussiano.

Agora derive em relação a $\mu$. Essa derivada tem nome, **score**:

$$
\frac{\partial}{\partial\mu}\ln p(x)=\frac{x-\mu}{\sigma^2}.
$$

Ela diz: "para tornar este $x$ mais provável, mova o centro na direção dele". Parece óbvio, e é a chave da coisa.

Um robô sorteia a ação $a$ com média $\mu$ e recebe a recompensa $R(a)$, sem conhecer a fórmula dela. Para onde mover $\mu$? A derivada do logaritmo dá $(\ln p)'=p'/p$, então $p'=p\,(\ln p)'$. Isso põe um $p$ de volta dentro da integral, e integral com $p$ é esperança:

$$
\frac{\partial}{\partial\mu}E[R]=\int R(a)\,\frac{\partial p}{\partial\mu}\,da=E\!\left[R(a)\,\frac{\partial\ln p(a)}{\partial\mu}\right].
$$

Puxe o centro na direção de cada ação tentada, com força proporcional à recompensa. Dá para estimar isso só com tentativas. E como a esperança do score é zero, subtrair uma constante de $R$ não muda a resposta média, mas pode reduzir muito o ruído.

Teste com $R=-(a-1)^2$ e $\mu=0$. No papel, $E[R]=-(\mu-1)^2-\sigma^2$, com derivada 2:

```python
import numpy as np

rng = np.random.default_rng(3)
mu, sigma = 0.0, 0.5

def recompensa(a):
    return -(a - 1)**2

for n in [100, 10000, 1000000]:
    acoes = rng.normal(mu, sigma, n)
    score = (acoes - mu) / sigma**2
    sem_base = recompensa(acoes) * score
    com_base = (recompensa(acoes) - recompensa(acoes).mean()) * score
    print(n, round(sem_base.mean(), 3), round(com_base.mean(), 3),
          "desvios", round(sem_base.std(), 2), round(com_base.std(), 2))
```

```text
100 2.562 2.396 desvios 6.0 4.15
10000 2.007 2.01 desvios 4.6 3.17
1000000 1.997 1.998 desvios 4.66 3.24
```

As duas colunas vão para 2. A segunda, que desconta a recompensa média, espalha menos. E olhe a primeira linha: com cem tentativas o erro ainda passa de 0,3. É o $1/\sqrt N$ cobrando pedágio, e o motivo pelo qual aprendizagem por reforço consome tanta simulação. A história continua em [Gradiente de política e ator-crítico](/rl/gradiente-de-politica/).

## Onde isso falha

Quase tudo aqui supôs erros independentes, e robô adora quebrar essa hipótese. Cem leituras em 100 ms com o mesmo raio de sol no sensor não são cem opiniões, são uma repetida cem vezes. O $1/\sqrt N$ promete um erro dez vezes menor que não existe, e o filtro fica confiante demais. A gaussiana também subestima absurdos: para ela, uma leitura a dez sigmas nunca acontece. Para um cabo solto, acontece na terça-feira.

## Treino rápido

1. Média e variância (com $n-1$) de 1, 2, 3, 4, 5
2. A esperança de um dado comum
3. Se $\operatorname{Var}(X)=4$, quanto é $\operatorname{Var}(3X+1)$?
4. Dois ruídos independentes, de desvios 3 e 4. Desvio da soma?
5. E desvio da **diferença** entre eles?
6. Sensor com $\sigma=2$ cm. Quantas leituras para a média ter 0,5 cm?
7. Que fração de uma gaussiana fica acima de $\mu+2\sigma$?
8. O score de $\mathcal N(0,1)$, em relação a $\mu$, no ponto $x=1{,}5$
9. Recompensa 1 com probabilidade $p$ e 0 no resto. Esperança e variância?
10. Covariância de $X$ com ele mesmo

<details>
<summary>Respostas do treino</summary>

1. 3 e $10/4=2{,}5$
2. 3,5, um valor que o dado nunca mostra
3. $9\times4=36$
4. $\sqrt{9+16}=5$
5. Também 5. Subtrair não cancela ruído independente
6. $(2/0{,}5)^2=16$
7. $(1-0{,}9545)/2\approx2{,}3\%$
8. 1,5
9. $p$ e $p-p^2=p(1-p)$
10. A variância de $X$

</details>

## Exercícios

**1.** A velocidade é estimada por $(x_2-x_1)/(2h)$, com ruído independente de desvio $\sigma$ em cada posição. Deduza o desvio da velocidade.

<details>
<summary>Resposta 1</summary>

A variância da diferença é $2\sigma^2$. Dividir por $2h$ divide a variância por $4h^2$: sobra $\sigma^2/(2h^2)$, e o desvio é $\sigma/(\sqrt2\,h)$. É a fórmula usada nos capítulos de derivada, agora com certidão de nascimento.

</details>

**2.** Uma falha ocorre em 2% das placas. O teste detecta 95% das falhas e acusa por engano 10% das placas boas. Uma placa foi reprovada. Qual a chance de ter falha?

<details>
<summary>Resposta 2</summary>

Em 1.000 placas: 20 com falha, 19 acusadas; 980 boas, 98 acusadas. $19/117\approx16\%$. Falha rara mais teste imperfeito dá muito alarme falso. Repita com um teste independente antes de jogar a placa fora.

</details>

**3.** Um robô dá 100 passos, cada um com erro independente de desvio 1 cm. Qual o desvio do erro total? E se todos os passos tiverem o mesmo erro fixo de 1 cm?

<details>
<summary>Resposta 3</summary>

Independentes: variância $100\times1$ cm², desvio 10 cm. Fixo: 100 cm. Erro aleatório cresce com $\sqrt N$; erro sistemático cresce com $N$ e ganha a corrida.

</details>

**4.** Funda três medidas de mesma variância $\sigma^2$ usando `fundir` duas vezes. Mostre que o resultado é a média simples.

<details>
<summary>Resposta 4</summary>

Primeira fusão: $K=1/2$, média $(x_1+x_2)/2$, variância $\sigma^2/2$. Segunda: $K=(\sigma^2/2)/(3\sigma^2/2)=1/3$. O resultado é $\tfrac23\cdot\tfrac{x_1+x_2}2+\tfrac13x_3=\tfrac{x_1+x_2+x_3}3$, com variância $\sigma^2/3$. Dá para calcular a média aos poucos, sem guardar os dados.

</details>

**5.** Duas políticas foram testadas em 25 tentativas cada. Médias 80 e 86 pontos, desvio de 15 em ambas. A segunda é melhor?

<details>
<summary>Resposta 5</summary>

O desvio de cada média é $15/5=3$, e o da diferença é $\sqrt{9+9}\approx4{,}2$. A diferença de 6 vale 1,4 desvio: sugestivo, nada conclusivo. Com 100 tentativas cada, a mesma diferença valeria 2,8 desvios. O [próximo capítulo](/matematica/estatistica/) trata só dessa pergunta.

</details>

**6.** Prove que a esperança do score é zero e use isso para justificar a subtração de uma constante $c$ da recompensa.

<details>
<summary>Resposta 6</summary>

$E[\partial_\mu\ln p]=\int p\,\frac{\partial_\mu p}{p}\,dx=\partial_\mu\int p\,dx=\partial_\mu1=0$. Então $E[(R-c)\,\partial_\mu\ln p]=E[R\,\partial_\mu\ln p]-c\cdot0$. O valor médio não muda; só a variância muda.

</details>

**Próximo:** [1.15 · Estatística: melhorou ou foi sorte?](/matematica/estatistica/)
