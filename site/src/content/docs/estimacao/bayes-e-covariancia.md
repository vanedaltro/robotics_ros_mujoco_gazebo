---
title: "6.2 · Covariância e regra de Bayes"
description: "O alarme de falha do motor disparou. O fabricante diz que ele detecta 90% das falhas. Qual a chance de o motor estar mesmo com defeito? Se você pensou em 90%, faça a…"
---

O alarme de falha do motor disparou. O fabricante diz que ele detecta 90% das falhas. Qual a chance de o motor estar mesmo com defeito? Se você pensou em 90%, faça a conta comigo. A resposta é 15%.

**Antes de começar:** [Probabilidade e estatística para robôs](/matematica/probabilidade/) e [Ruído e calibração](/estimacao/ruido-e-calibracao/). Na parte da elipse, ajuda ter visto [autovalores](/matematica/autovalores-e-svd/).

## Contando robôs em vez de decorar fórmula

É a mesma conta do bip em [Probabilidade](/matematica/probabilidade/), com uma diferença: a falha agora é bem mais rara. Preste atenção no que isso faz com o alarme.

Imagine 10.000 robôs. A falha é rara: atinge 1% deles. O alarme pega 90% das falhas, mas também dispara à toa em 5% dos robôs saudáveis.

| | Total | Alarme toca |
|---|---|---|
| Com falha | 100 | 90 |
| Saudáveis | 9.900 | 495 |
| Soma | 10.000 | 585 |

Tocaram 585 alarmes e só 90 eram de verdade: 90/585 ≈ **15,4%**. O alarme não é ruim. É que há 99 vezes mais robôs saudáveis, e 5% de muita gente é bastante gente.

O que fizemos tem nome:

* **priori**: o que você sabia antes da leitura. Aqui, 1%.
* **verossimilhança**: a chance de a leitura aparecer, se o estado fosse aquele. Aqui, 90% com falha e 5% sem.
* **posteriori**: o que você passa a acreditar depois. Aqui, 15,4%.

$$
p(x\mid z)=\frac{p(z\mid x)\,p(x)}{\sum_u p(z\mid u)\,p(u)}
$$

A barra se lê "dado que". $x$ é o estado (falha ou não), $z$ é a leitura e a soma percorre todos os estados possíveis. No exemplo, o numerador é 0,90 × 0,01 = 0,009 e o denominador é 0,009 + 0,05 × 0,99 = 0,0585.

De onde vem? Da probabilidade de duas coisas acontecerem juntas, escrita nas duas ordens: $p(x,z)=p(z\mid x)\,p(x)=p(x\mid z)\,p(z)$. Divida por $p(z)$ e pronto, **regra de Bayes**.

Quando $x$ é uma posição, que pode ser qualquer número, a soma vira integral. A ideia é a mesma.

## A mesma conta com uma posição

O robô acha que está em 0 m, com variância $P=1$ m². Um sensor diz 1 m, com variância $R=0{,}25$ m². Onde ele está?

Tomemos as duas informações como normais. A densidade normal é a exponencial de menos um quadrado, $e^{-(x-m)^2/2P}$, a menos de uma constante. Multiplicar priori e verossimilhança **soma** os expoentes. Então a posição mais provável é a que minimiza

$$
J(x)=\frac{(x-m)^2}{2P}+\frac{(z-x)^2}{2R}
$$

$m$ é a média anterior e $z$ é a leitura. Cada termo é uma mola puxando $x$ para o seu lado, e a mola mais dura é a de menor variância. Vamos achar o equilíbrio, com derivada zero:

$$
\frac{x-m}{P}-\frac{z-x}{R}=0
\quad\Rightarrow\quad
x\left(\frac1P+\frac1R\right)=\frac mP+\frac zR
$$

Multiplique os dois lados por $PR$ e isole:

$$
x=\frac{R\,m+P\,z}{P+R}=m+\underbrace{\frac{P}{P+R}}_{K}(z-m)
$$

O número $K$ é o **ganho**: a fração da surpresa $z-m$ em que você acredita. Com $P=1$ e $R=0{,}25$, $K=1/1{,}25=0{,}8$ e a posição é 0 + 0,8 × 1 = **0,8 m**.

E a dúvida que sobra? Em uma normal, a curvatura do expoente é o inverso da variância. As curvaturas também se somam:

$$
\frac1{P^+}=\frac1P+\frac1R
\quad\Rightarrow\quad
P^+=\frac{PR}{P+R}=(1-K)P
$$

No exemplo, 0,2 m². Menor que 1 e menor que 0,25: a mistura sabe mais que cada fonte sozinha.

Mexa nas três faixas e tente fazer a mistura saber menos que uma das fontes. Não dá.

<cena-3d nome="bayes-duas-gaussianas"></cena-3d>

![Atualização de Bayes: a posição posterior se aproxima da leitura mais precisa](/midia/d03.png)

*Observe para qual lado a curva final se desloca e como ela fica mais estreita. A numeração na imagem é de uma edição anterior.*

## Em duas dimensões, a dúvida tem direção

Um robô que anda em corredor costuma saber melhor a posição lateral do que o avanço. Uma variância só não conta essa história. Usamos uma matriz, a **covariância**:

$$
P=\begin{bmatrix}\sigma_x^2&\sigma_{xy}\\\sigma_{xy}&\sigma_y^2\end{bmatrix}
=\begin{bmatrix}0{,}36&0{,}12\\0{,}12&0{,}16\end{bmatrix}\ \text{m}^2
$$

Na diagonal estão as variâncias de $x$ e $y$: desvios de 0,6 e 0,4 m. Fora dela, $\sigma_{xy}$ é a média do produto dos dois erros. Positiva, quer dizer que, quando o robô está mais à frente do que pensa, em geral também está mais à esquerda do que pensa.

Os autovetores dão os eixos da nuvem e os autovalores dão a variância em cada eixo. Para uma matriz 2×2, use traço 0,52 e determinante 0,36 × 0,16 − 0,12² = 0,0432:

$$
\lambda=0{,}26\pm\sqrt{0{,}26^2-0{,}0432}=0{,}4162\ \text{ e }\ 0{,}1038\ \text{m}^2
$$

A **elipse de 95%** é a região que contém o ponto verdadeiro em 95% das vezes. Cada raio é $\sqrt{5{,}991\,\lambda}$. O 5,991 vem da distribuição **qui-quadrado**, que descreve a soma de quadrados de normais padronizadas. Com duas direções, 95% dos casos ficam abaixo de 5,991.

```python
import numpy as np
from scipy.stats import chi2

P = np.array([[0.36, 0.12], [0.12, 0.16]])   # m²
autovalores, autovetores = np.linalg.eigh(P)
fator = chi2.ppf(0.95, 2)
raios = np.sqrt(fator * autovalores)
direcao = autovetores[:, 1]
angulo = np.degrees(np.arctan2(direcao[1], direcao[0])) % 180
print("autovalores:", autovalores.round(4))
print("fator:", round(fator, 3), "raios (m):", raios.round(3))
print("direção mais incerta:", round(angulo, 1), "graus")

rng = np.random.default_rng(0)
pontos = rng.multivariate_normal([0, 0], P, 100_000)
distancia2 = np.sum(pontos * np.linalg.solve(P, pontos.T).T, axis=1)
print("fração dentro da elipse:", round(np.mean(distancia2 < fator), 3))
```

```text
autovalores: [0.1038 0.4162]
fator: 5.991 raios (m): [0.789 1.579]
direção mais incerta: 25.1 graus
fração dentro da elipse: 0.95
```

Sorteamos cem mil pontos e 95% caíram dentro. A conta fecha. A quantidade `distancia2` é $e^TP^{-1}e$, o quadrado da distância medida em desvios padrão. Guarde essa ideia: um erro de 1 m pode ser normal em uma direção e absurdo em outra.

![Elipse de covariância alinhada com a direção de maior incerteza](/midia/d02.png)

*O eixo longo aponta para onde sabemos menos. O contorno aparece aberto porque é um quadro no meio da animação. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Sensores, trecho de 00:30 a 01:00](/midia/hd-01-sensores.mp4)

**Experimente:** troque os dois 0,12 por −0,12. Preveja o desenho e depois confira o ângulo.

<details>

<summary>O que aconteceu aqui</summary>

A elipse vira para o outro lado, como num espelho: de 25,1° para 154,9°. O tamanho dela não muda.

Agora, quando x erra para mais, y costuma errar para menos.

</details>

## Dois sensores que copiam um do outro

A fórmula de $K$ supôs erros independentes. Agora imagine que a "segunda opinião" usa o mesmo encoder da primeira. Se a roda patinou, as duas erram juntas. Tratar isso como duas testemunhas é ouvir a mesma fofoca duas vezes e achar que confirmou.

Chame de $S$ a covariância entre os dois erros. O erro da mistura é $(1-K)e_1+Ke_2$. Elevando ao quadrado e tirando a média, aparece um termo cruzado:

$$
V(K)=(1-K)^2P+K^2R+2K(1-K)S
$$

Derive e iguale a zero: $-2(1-K)P+2KR+2(1-2K)S=0$. Isolando,

$$
K=\frac{P-S}{P+R-2S}
$$

Com $S=0$ voltamos ao ganho anterior.

```python
def fundir(media, P, leitura, R):
    K = P / (P + R)
    return media + K * (leitura - media), (1 - K) * P

media, variancia_final = fundir(0.0, 1.0, 1.0, 0.25)
print("independentes:", round(media, 3), round(variancia_final, 3))

P, R, S = 1.0, 0.25, 0.15

def variancia(K):
    return (1 - K)**2 * P + K**2 * R + 2 * K * (1 - K) * S

K_certo = (P - S) / (P + R - 2 * S)
K_ingenuo = P / (P + R)
print("considerando S:", round(K_certo, 5), round(variancia(K_certo), 5))
print("ignorando S:   ", round(K_ingenuo, 5), round(variancia(K_ingenuo), 5))
```

```text
independentes: 0.8 0.2
considerando S: 0.89474 0.23947
ignorando S:    0.8 0.248
```

O pior não é o 0,248. É que o filtro ingênuo **declara** 0,2: ele erra mais do que admite.

## Onde isso falha

Bayes responde com a mesma confiança que você declara. Se a variância informada for pequena demais, ou se os erros não forem parecidos com uma normal, a posteriori sai estreita e errada. Um GPS refletido em um prédio erra dezenas de metros e continua dizendo que o desvio é 2 m.

## Treino rápido

1. P = 4 e R = 4. Qual o ganho?
2. E a variância depois?
3. A leitura é perfeita, com R = 0. Quanto vale K?
4. Os dois sensores usam o mesmo encoder. Dá para contar como duas opiniões?
5. A covariância entre x e y é zero. Como fica a elipse?

<details>

<summary>Respostas do treino</summary>

1. 0,5.
2. 2.
3. 1. Você fica com a leitura.
4. Não. Eles erram juntos.
5. Alinhada com os eixos.

</details>

## Exercícios

**1.** O mesmo alarme é instalado em uma frota velha, em que 20% dos motores falham. Ele tocou. Qual a chance de falha?

**2.** Priori de média 2 m e variância 4 m². Leitura de 5 m com variância 1 m². Ache média e variância finais.

**3.** Priori em 0 m com variância 1 m² e leitura de 10 m. Compare o resultado para R = 0,25 e para R = 100 m².

**4.** Se P = R = S, a fórmula do ganho correlacionado dá 0/0. O que isso quer dizer na prática?

**5.** A covariância de um robô é diagonal, com 0,09 e 0,01 m². Quais são os raios da elipse de 95%? Um erro de 0,5 m na segunda direção cabe nela?

<details>
<summary>Resposta 1</summary>

Numerador: 0,9 × 0,2 = 0,18. Denominador: 0,18 + 0,05 × 0,8 = 0,22. A chance é 0,18/0,22 ≈ 82%. O alarme é o mesmo. A priori mudou tudo.

</details>

<details>
<summary>Resposta 2</summary>

K = 4/5 = 0,8. Média = 2 + 0,8 × 3 = 4,4 m. Variância = 0,2 × 4 = 0,8 m². O resultado fica mais perto da leitura, que é a mais precisa.

</details>

<details>
<summary>Resposta 3</summary>

Com R = 0,25, K = 0,8 e a posição é 8 m. Com R = 100, K = 1/101 e a posição é 0,099 m, com variância 100/101 ≈ 0,99 m². Um sensor ruim quase não influencia. Se você passar desvio padrão onde a função espera variância, erra justamente aqui.

</details>

<details>
<summary>Resposta 4</summary>

Os dois erros são sempre idênticos, então as leituras são iguais e qualquer mistura dá o mesmo resultado. O segundo sensor não acrescenta nada.

</details>

<details>
<summary>Resposta 5</summary>

√(5,991 × 0,09) ≈ 0,73 m e √(5,991 × 0,01) ≈ 0,24 m. O erro de 0,5 m não cabe: são 5 desvios padrão nessa direção. Na primeira direção, o mesmo 0,5 m seria normal.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb), com a verificação do ganho para erros correlacionados.

**Próximo:** [6.3 · IMU e filtro complementar](/estimacao/imu/)
