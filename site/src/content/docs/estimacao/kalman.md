---
title: "6.4 · Filtro de Kalman"
description: "Você entra em um túnel e o GPS some. Pela velocidade, dá para imaginar onde o carro está, e a dúvida cresce a cada segundo. Na saída, o GPS volta e a dúvida encolhe.…"
---

Você entra em um túnel e o GPS some. Pela velocidade, dá para **imaginar** onde o carro está, e a dúvida cresce a cada segundo. Na saída, o GPS volta e a dúvida encolhe. Como escrever isso em código, sem chutar o quanto acreditar em cada lado?

O filtro de Kalman é essa história em duas frases: **prever aumenta a dúvida, medir diminui**. Vamos fazer com um número só, na mão. As matrizes chegam depois, e você vai reconhecer cada uma.

**Antes de começar:** o ganho $K$ de [Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/), [Matrizes e sistemas lineares](/matematica/matrizes/) e [Estado: a memória do sistema](/fisica/estado/).

## Um robô no corredor, com lápis e papel

O robô anda em linha reta. A cada passo mandamos avançar 1 m, mas a roda escorrega um pouco. Depois um sensor mede a posição, com ruído. Guardamos dois números: a estimativa $\hat x$, em m, e a variância $P$ do erro dela, em m².

| | Conta | Em palavras |
|---|---|---|
| **Prever** | $\hat x^-=\hat x+u$ | andei $u$ |
| | $P^-=P+Q$ | a dúvida cresce |
| **Corrigir** | $\nu=z-\hat x^-$ | a surpresa, chamada **inovação** |
| | $K=P^-/(P^-+R)$ | quanto acreditar na surpresa |
| | $\hat x=\hat x^-+K\nu$ | ajusto a posição |
| | $P=(1-K)P^-$ | a dúvida encolhe |

O sinal $^-$ marca o que vale antes da medida. $Q$ é a variância do erro de **um passo** do modelo. $R$ é a variância do sensor. O $P+Q$ vem de somar erros independentes. As linhas de correção são o mesmo ganho de Bayes, com a previsão no papel da primeira fonte.

Comece em $\hat x=0$, $P=1$, com $Q=0{,}25$, $R=1$ m² e comando de 1 m por passo. O sensor vai dizer 1,4; 2,0 e 3,3 m.

**Passo 1.** Prever: $\hat x^-=1$ e $P^-=1{,}25$. Surpresa: 1,4 − 1 = 0,4. Ganho: 1,25/2,25 = 0,556. Corrigir: 1 + 0,556 × 0,4 = **1,222 m**. Dúvida: 0,444 × 1,25 = 0,556 m².

**Passo 2.** Prever: 2,222 e 0,806. Surpresa: 2,0 − 2,222 = −0,222. Ganho: 0,806/1,806 = 0,446. Corrigir: **2,123 m**. Dúvida: 0,446 m².

**Passo 3.** Prever: 3,123 e 0,696. Surpresa: 0,177. Ganho: 0,696/1,696 = 0,410. Corrigir: **3,196 m**. Dúvida: 0,410 m².

Conferindo:

```python
def prever(x, P, u, Q):
    return x + u, P + Q

def corrigir(x, P, z, R):
    K = P / (P + R)
    return x + K * (z - x), (1 - K) * P, K

x, P = 0.0, 1.0
for z in [1.4, 2.0, 3.3]:
    x, P = prever(x, P, u=1.0, Q=0.25)
    print(f"previsto  x={x:.4f}  P={P:.4f}")
    x, P, K = corrigir(x, P, z, R=1.0)
    print(f"corrigido x={x:.4f}  P={P:.4f}  K={K:.4f}")
```

```text
previsto  x=1.0000  P=1.2500
corrigido x=1.2222  P=0.5556  K=0.5556
previsto  x=2.2222  P=0.8056
corrigido x=2.1231  P=0.4462  K=0.4462
previsto  x=3.1231  P=0.6962
corrigido x=3.1957  P=0.4104  K=0.4104
```

Repare em duas coisas. O ganho não olhou para as leituras: ele só depende de $P$, $Q$ e $R$. E a dúvida está parando de cair. Em algum momento, o que entra na previsão é igual ao que sai na correção. Pondo $P$ igual antes e depois do ciclo:

$$
P=\frac{(P+Q)R}{P+Q+R}\quad\Rightarrow\quad P^2+QP-QR=0
$$

Com os nossos números, $P=(-0{,}25+\sqrt{0{,}0625+1})/2\approx0{,}390$ m². Essa é uma **equação de Riccati** em miniatura. É a mesma família da equação que você resolveu em [LQR](/controle/lqr/), com outra roupa.

**Experimente:** faça $Q=0$ e rode 50 passos com leituras de sua escolha. O que acontece com $K$?

<details>

<summary>O que aconteceu aqui</summary>

$K$ cai sem parar: 0,5, 0,33, 0,25… chega a 0,09 na décima leitura e a 0,02 na quinquagésima. É $1/(n+1)$, uma média comum.

$Q=0$ quer dizer "meu modelo é perfeito". O filtro vai parando de ouvir o sensor. Se o modelo errar um pouco, ele não percebe.

</details>

## Como corrigir uma velocidade que ninguém mediu?

Agora queremos posição **e** velocidade, medindo só a posição. O estado é uma coluna, e o modelo de um passo é "posição nova = posição + h × velocidade":

$$
x=\begin{bmatrix}p\\v\end{bmatrix},\qquad
A=\begin{bmatrix}1&h\\0&1\end{bmatrix},\qquad
H=\begin{bmatrix}1&0\end{bmatrix}
$$

$A$ diz como o estado evolui. $H$ diz o que o sensor enxerga: só a primeira linha. A dúvida virou matriz, com a covariância fora da diagonal.

Um passo na mão, com $h=1$ s, $P$ igual à identidade, $Q=0$ para não poluir a conta, estimativa inicial zero, leitura $z=1{,}5$ m e $R=1$ m²:

$$
P^-=APA^T=\begin{bmatrix}1&1\\0&1\end{bmatrix}\begin{bmatrix}1&0\\1&1\end{bmatrix}=\begin{bmatrix}2&1\\1&1\end{bmatrix}
$$

Apareceu um 1 fora da diagonal. Faz sentido: se a velocidade for maior do que pensávamos, a posição também terá ido mais longe. Os erros ficaram amarrados. O ganho é a coluna do que o sensor enxerga dividida pela dúvida total da leitura, $S=2+1=3$:

$$
K=\frac13\begin{bmatrix}2\\1\end{bmatrix},\qquad
\hat x=\begin{bmatrix}0\\0\end{bmatrix}+K\cdot1{,}5=\begin{bmatrix}1{,}0\ \text{m}\\0{,}5\ \text{m/s}\end{bmatrix}
$$

O sensor só falou de posição e a velocidade saiu de 0 para 0,5 m/s. A covariância fez a ponte.

Refaça essa conta apertando o botão: um "prever", um "medir". Depois continue.

<cena-3d nome="kalman-duvida-inclinada"></cena-3d>

![Previsão de Kalman com posição e velocidade](/midia/d06.png)

*Cada ponto laranja é uma leitura ruidosa de posição. A velocidade vem do modelo. A numeração na imagem é de uma edição anterior.*

## As mesmas contas, agora com matrizes

Chame de $e$ o erro, verdade menos estimativa. $P$ é a média de $ee^T$.

**Prever.** O erro passa pelo modelo e ganha ruído novo: $e^-=Ae+w$. Faça a média de $e^-(e^-)^T$. Como $w$ é independente de $e$, os termos cruzados somem:

$$
P^-=APA^T+Q
$$

**Corrigir.** A leitura é $z=Hx+n$, com ruído $n$. Pondo $\hat x=\hat x^-+K(z-H\hat x^-)$, o erro novo é $e=(I-KH)e^--Kn$. Média de $ee^T$ outra vez:

$$
P=(I-KH)P^-(I-KH)^T+KRK^T
$$

**Escolher K.** Queremos a menor soma de variâncias, que é a soma da diagonal de $P$. Derivando essa soma em relação a $K$ e igualando a zero, $-2P^-H^T+2K(HP^-H^T+R)=0$. Logo

$$
K=P^-H^TS^{-1},\qquad S=HP^-H^T+R
$$

| Um número | Matrizes |
|---|---|
| $P^-=P+Q$ | $P^-=APA^T+Q$ |
| $K=P^-/(P^-+R)$ | $K=P^-H^T(HP^-H^T+R)^{-1}$ |
| $P=(1-K)P^-$ | $P=(I-KH)P^-$ |

A última linha é a versão curta e só vale para o $K$ ótimo. No código usamos a longa, chamada **forma de Joseph**. Ela soma duas parcelas que nunca produzem variância negativa, mesmo com arredondamento.

Falta o $Q$. Suponha uma aceleração desconhecida $a$, com variância $\sigma_a^2$, constante durante o passo. Ela mexe na posição em $h^2a/2$ e na velocidade em $ha$. Junte os dois efeitos em uma coluna $G=[h^2/2,\ h]^T$ e a covariância é $Q=\sigma_a^2\,GG^T$.

```mermaid
flowchart LR
  A["estimativa e dúvida P"] --> B["prever: a dúvida cresce"]
  B --> C["comparar com o sensor: inovação"]
  C --> D["corrigir: a dúvida encolhe"]
  D --> A
```

## Bora rodar

O alvo anda a 0,6 m/s com uma ondulação. O sensor erra 0,2 m, então $R=0{,}04$ m².

```python
import numpy as np

def prever(x, P, A, Q):
    return A @ x, A @ P @ A.T + Q

def corrigir(x, P, z, H, R):
    inovacao = z - H @ x
    S = H @ P @ H.T + R
    K = np.linalg.solve(S, H @ P).T          # P Hᵀ S⁻¹ sem inverter S
    D = np.eye(len(x)) - K @ H
    P_novo = D @ P @ D.T + K @ R @ K.T       # forma de Joseph
    return x + K @ inovacao, P_novo, inovacao, S

def rodar(R_filtro):
    rng = np.random.default_rng(68)
    h = 0.1
    A = np.array([[1.0, h], [0.0, 1.0]])
    H = np.array([[1.0, 0.0]])
    efeito = np.array([h**2 / 2, h])
    Q = 0.25 * np.outer(efeito, efeito)
    R = np.array([[R_filtro]])
    x, P = np.zeros(2), np.eye(2)
    erro_sensor, erro_filtro, nis = [], [], []
    for t in np.arange(0, 10, h):
        real = 0.6 * t + 0.2 * np.sin(t)
        z = np.array([real + rng.normal(0, 0.2)])
        x, P = prever(x, P, A, Q)
        x, P, inovacao, S = corrigir(x, P, z, H, R)
        erro_sensor.append(z[0] - real)
        erro_filtro.append(x[0] - real)
        nis.append(inovacao @ np.linalg.solve(S, inovacao))
    rms = lambda e: round(np.sqrt(np.mean(np.square(e))), 5)
    print("R =", R_filtro, " sensor", rms(erro_sensor), " filtro", rms(erro_filtro),
          " NIS médio", round(np.mean(nis), 2))
    return x, P

x, P = rodar(0.04)
print("velocidade estimada", round(x[1], 3), "±", round(np.sqrt(P[1, 1]), 3), "m/s")
rodar(0.16)
```

```text
R = 0.04  sensor 0.18054  filtro 0.07973  NIS médio 0.8
velocidade estimada 0.461 ± 0.145 m/s
R = 0.16  sensor 0.18054  filtro 0.08139  NIS médio 0.22
```

O erro caiu para menos da metade. A velocidade verdadeira no fim é 0,6 + 0,2 cos 9,9 ≈ 0,42 m/s, e o filtro diz 0,46 ± 0,15 sem nunca ter medido velocidade.

![O filtro corrige com a inovação](/midia/d07.png)

*Compare a trajetória estimada com as medidas em volta dela. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Sensores, trecho de 01:30 a 02:00](/midia/hd-01-sensores.mp4)

## Como saber se você mentiu para o filtro?

Com o robô de verdade você não tem o gabarito. Mas tem a surpresa. Se a dúvida declarada for honesta, a inovação ao quadrado, dividida pela variância que o filtro esperava, vale em média 1 para um sensor escalar. Esse número é o **NIS** (inovação normalizada ao quadrado):

$$
\text{NIS}=\nu^TS^{-1}\nu
$$

No teste acima, $R=0{,}16$ deu NIS de 0,22: o filtro esperava surpresas bem maiores do que as que vieram. Bem acima de 1 é o caso mais perigoso, porque ele acha que sabe muito e passa a ignorar o sensor.

O caderno de Kalman do R180 fez esse teste em 300 simulações, errando o desvio do modelo de propósito:

| Desvio do modelo declarado | Erro de posição | NIS média |
|---|---|---|
| 0,05 × o certo | 50,4 cm | 7,75 |
| 0,3 × | 14,8 cm | 1,45 |
| certo | 10,5 cm | 1,00 |
| 3 × | 11,8 cm | 0,88 |
| 20 × | 16,2 cm | 0,67 |

Errar para menos custou muito mais que errar para mais. O que decide o ganho é a proporção entre $Q$ e $R$.

## O viés do giroscópio também cabe no estado

Em [IMU e filtro complementar](/estimacao/imu/), o viés do giroscópio ficava sobrando. Aqui há uma saída elegante: trate o viés como mais uma coisa a estimar.

$$
x=\begin{bmatrix}\theta\\b_g\end{bmatrix},\qquad
\hat\theta^-=\hat\theta+h(\omega_{giro}-\hat b_g),\qquad
A=\begin{bmatrix}1&-h\\0&1\end{bmatrix}
$$

Ninguém mede o viés. Mas ele causa um erro de ângulo que cresce, e isso cria a covariância que permite corrigi-lo. É a velocidade do carrinho outra vez.

Nos mesmos dados simulados do R180, com 2 s de aceleração no meio, o resultado foi este:

| Filtro | Erro antes da aceleração | Ensaio todo |
|---|---|---|
| Complementar, 1 s | 0,43° | 1,25° |
| Kalman simples | 0,07° | **1,49°** |
| Kalman que recusa leitura com NIS acima de 9 | 0,08° | 0,06° |

Olha a segunda linha. Enquanto as hipóteses valem, o Kalman ganha com folga. Quando a plataforma acelera, ele **perde do filtro complementar**: trata dois segundos de mentira como ruído de média zero. Quem salvou foi o teste da surpresa.

## Onde isso falha

O filtro supõe ruído de média zero, sem memória, e um modelo linear. Roda patinando, viés que não está no estado e GPS refletido quebram essas hipóteses, e a dúvida declarada continua pequena. E, se o modelo tiver seno e cosseno do próprio estado, é preciso linearizar a cada passo: é o [EKF do próximo capítulo](/estimacao/ekf/).

## Treino rápido

1. Prever aumenta ou diminui a dúvida?
2. P⁻ = 3 e R = 1. Qual o ganho?
3. Previsto 10 m, lido 12 m, ganho 0,5. Onde ele está?
4. NIS médio de 6 com um sensor escalar. O que isso diz?
5. O ganho depende do valor das leituras?

<details>

<summary>Respostas do treino</summary>

1. Aumenta.
2. 0,75.
3. Em 11 m.
4. Que o filtro se acha mais certo do que é.
5. Não. Só de P, Q e R.

</details>

## Exercícios

**1.** Continue a conta escalar por um quarto passo, com leitura de 4,0 m.

**2.** Se $Q=0$ para sempre, para onde vai $K$? Por que isso é ruim em um robô real?

**3.** Dobrar $Q$ e $R$ ao mesmo tempo muda a estimativa? E a dúvida declarada?

**4.** No exemplo 2×2 feito à mão, calcule $P$ depois da correção.

**5.** Se o sensor medisse só a velocidade, $H=[0\ \ 1]$, o filtro descobriria a posição?

**6.** Verifique no código que o menor autovalor de $P$ nunca fica negativo.

<details>
<summary>Resposta 1</summary>

Prever: 4,196 e 0,660. K = 0,660/1,660 = 0,398. Corrigir: 4,196 − 0,398 × 0,196 = 4,118 m. P = 0,602 × 0,660 ≈ 0,398 m², já perto do limite de 0,390.

</details>

<details>
<summary>Resposta 2</summary>

K tende a zero, porque cada medida reduz P e nada a repõe. O filtro fica surdo. Se o modelo fosse perfeito estaria certo, mas roda real escorrega.

</details>

<details>
<summary>Resposta 3</summary>

Se o P inicial também dobrar, K não muda e a estimativa é idêntica. A dúvida declarada dobra. Se só Q e R dobrarem, há diferença no começo, que some com o tempo.

</details>

<details>
<summary>Resposta 4</summary>

P = (I − KH)P⁻ = [[2/3, 1/3], [1/3, 2/3]]. A variância da posição caiu de 2 para 0,667 m² e a da velocidade, de 1 para 0,667 (m/s)².

</details>

<details>
<summary>Resposta 5</summary>

Não. Velocidade diz quanto você andou, não de onde saiu. A posição não é observável com esse sensor. O assunto continua em [Observadores e LQG](/estimacao/lqg/).

</details>

<details>
<summary>Resposta 6</summary>

Dentro do laço, acrescente `assert np.linalg.eigvalsh(P).min() > -1e-10`. A pequena tolerância é para o arredondamento. As duas parcelas da forma de Joseph são do tipo M·Mᵀ, que nunca dá variância negativa.

</details>

**Próximo:** [6.5 · Projeto · Robô localizado por EKF](/estimacao/ekf/)
