---
title: "5.10 · LQR: escolher ganhos por custo"
description: "O robô está 1 m fora do lugar. Você pode voltar num pulo, com o motor gritando, ou ir na maciota. Qual é o ganho certo?"
---

O robô está 1 m fora do lugar. Você pode voltar num pulo, com o motor gritando, ou ir na maciota. Qual é o ganho certo?

Depende do que incomoda mais: estar fora do lugar ou gastar motor. O LQR faz você responder a essa pergunta com números e, em troca, entrega o melhor ganho possível. Sem cutucar quatro ganhos no escuro até de madrugada.

**Antes de começar:** a realimentação $u=-Kx$ de [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) e mínimos por derivada em [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/).

## Preço de cada coisa

Comece com o menor robô do mundo. O estado é só a posição $x$ e cada comando move a posição na hora: $x^+=x+u$. O sinal $^+$ quer dizer "no próximo passo". Queremos chegar em zero.

A cada passo pagamos uma multa: $q\,x^2$ por estar fora do lugar e $r\,u^2$ por mexer. Os quadrados tratam direita e esquerda igual e castigam mais os erros grandes. O custo total soma todos os passos:

$$
J=\sum_{k=0}^{\infty}\left(q\,x_k^2+r\,u_k^2\right)
$$

Com $q=r=1$ e $x_0=1$, experimente dois jeitos na mão:

* **Tudo de uma vez**, $u=-1$. Custo: 1 (posição) + 1 (comando) = **2**.
* **Metade por passo**, $u=-x/2$. O primeiro passo custa 1 + 0,25 = 1,25. Depois o erro cai pela metade e o custo cai para um quarto: 1,25 × (1 + 1/4 + 1/16 + …) = 1,25 × 4/3 = **1,667**.

Ir devagar saiu mais barato. Existe um ganho ainda melhor?

## Comece pelo fim

A ideia que resolve o problema: descubra quanto custa **o resto da viagem** a partir de cada posição. Suponha que esse custo seja $V(x)=P\,x^2$, com um número $P$ que ainda não conhecemos. Então, agora, o melhor comando minimiza a multa de hoje mais o resto da viagem:

$$
x^2+u^2+P\,(x+u)^2
$$

Derive em relação a $u$ e iguale a zero: $2u+2P(x+u)=0$. Logo

$$
u=-\underbrace{\frac{P}{1+P}}_{K}\,x
$$

Ponha esse $u$ de volta na conta. Com $x+u=x/(1+P)$, o custo fica $x^2\left[1+\frac{P^2+P}{(1+P)^2}\right]=x^2\left[1+\frac{P}{1+P}\right]$. Ou seja, um passo antes o custo por $x^2$ é

$$
P_{novo}=1+\frac{P}{1+P}
$$

No último instante não há futuro, então comece com $P=0$ e ande para trás: 0 → 1 → 1,5 → 1,6 → 1,615…

```python
P = 0.0
for passo in range(1, 8):
    K = P / (1 + P)
    P = 1 + P / (1 + P)
    print(passo, "K usado:", round(K, 4), " P novo:", round(P, 4))
```

```text
1 K usado: 0.0  P novo: 1.0
2 K usado: 0.5  P novo: 1.5
3 K usado: 0.6  P novo: 1.6
4 K usado: 0.6154  P novo: 1.6154
5 K usado: 0.6176  P novo: 1.6176
6 K usado: 0.618  P novo: 1.618
7 K usado: 0.618  P novo: 1.618
```

Parou. Com muito futuro pela frente, $P=1{,}618$ e $K=0{,}618$. Sim, é a razão áurea, porque $P=1+P/(1+P)$ vira $P^2-P-1=0$. Ela não tem nada de místico aqui, só apareceu.

Será que é mesmo o melhor? Vamos testar na força bruta:

```python
def custo_total(K, x=1.0):
    custo = 0.0
    for _ in range(200):
        u = -K * x
        custo += x**2 + u**2
        x = x + u
    return custo

for K in [0.2, 0.5, 0.618, 0.8, 1.0]:
    print("K =", K, " custo:", round(custo_total(K), 4))
```

```text
K = 0.2  custo: 2.8889
K = 0.5  custo: 1.6667
K = 0.618  custo: 1.618
K = 0.8  custo: 1.7083
K = 1.0  custo: 2.0
```

O menor custo é 1,618, igual a $P\,x_0^2$. O $P$ previa a conta antes de o robô sair do lugar.

:::note

**Você acabou de fazer aprendizado por reforço com lápis.** Custo com sinal trocado é **recompensa**. O ganho $K$ é a **política**, a regra que diz o que fazer em cada estado. E $x^TPx$ é a **função valor**, o custo do resto da viagem. O laço de cima é a iteração de valor que volta em [Equação de Bellman e programação dinâmica](/rl/bellman/). A diferença é que aqui a gente conhece o modelo e lá nem sempre.

:::

## A versão de tempo contínuo

Se o robô obedece $\dot x=u$, o custo é $J=\int(q\,x^2+r\,u^2)\,dt$. O raciocínio é igual. No melhor caminho, a multa paga por segundo é exatamente o quanto o custo restante $V=Px^2$ diminui por segundo. Então a soma da multa com $\dot V=2Px\,u$ tem mínimo zero:

$$
0=\min_u\left(q\,x^2+r\,u^2+2P\,x\,u\right)
$$

Derivando, $2ru+2Px=0$, ou $u=-(P/r)\,x$. Substituindo, $q-P^2/r=0$. Logo

$$
P=\sqrt{qr},\qquad K=\frac Pr=\sqrt{\frac qr}
$$

Com $q=1$ e $r=1$, $K=1$. Com $r=4$, $K=0{,}5$. Quadruplicar o preço do motor corta o ganho pela metade. E só a razão $q/r$ importa: multiplicar os dois por mil não muda o robô.

![Mesmo erro inicial com esforço barato e com esforço caro](/midia/b47.png)

*Com o esforço barato, o comando inicial é maior e a correção é mais rápida. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Robótica em Manim, a partir de 18:24](/midia/robotica-manim.mp4)

## Muitos estados, a mesma história

Agora $x$ é uma coluna, com posição, velocidade, ângulo e o que mais houver, e $\dot x=Ax+Bu$. O preço vira matriz: $x^TQx+u^TRu$. Com $Q$ diagonal, isso é só a soma de cada peso vezes o estado ao quadrado.

O custo restante é $V=x^TPx$ e $\dot V=2x^TP(Ax+Bu)$. Repita os passos:

1. Some: $x^TQx+u^TRu+2x^TP(Ax+Bu)$.
2. Derive em $u$: $2Ru+2B^TPx=0$, então $u=-R^{-1}B^TPx$ e $K=R^{-1}B^TP$.
3. Substitua e exija que valha para todo $x$:

$$
A^TP+PA-PBR^{-1}B^TP+Q=0
$$

Essa é a **equação algébrica de Riccati**. Compare com o caso escalar: $A=0$, $B=1$ dão $q-P^2/r=0$.

Em tempo discreto, que é como o microcontrolador vive, use $x^+=Fx+Gu$. Minimizar $x^TQx+u^TRu+(Fx+Gu)^TP(Fx+Gu)$ dá

$$
K=(R+G^TPG)^{-1}G^TPF,\qquad P=Q+F^TPF-F^TPG\,K
$$

Com $F=G=Q=R=1$, saem as contas do nosso robô minúsculo.

### Dois estados, conferidos

Para um carrinho com $\ddot p=u$, pesos 4 na posição, 1 na velocidade e 1 no comando, a Riccati tem três incógnitas, $p_{11}$, $p_{12}$ e $p_{22}$. Elemento por elemento:

* canto superior: $4-p_{12}^2=0$, então $p_{12}=2$;
* canto inferior: $1+2p_{12}-p_{22}^2=0$, então $p_{22}=\sqrt5$;
* fora da diagonal: $p_{11}=p_{12}p_{22}=2\sqrt5$.

Como $K=[p_{12}\ \ p_{22}]$, o ganho é \[2; 2,236].

```python
import numpy as np
from scipy.linalg import solve_continuous_are

A = np.array([[0.0, 1.0], [0.0, 0.0]])
B = np.array([[0.0], [1.0]])
Q = np.diag([4.0, 1.0])
R = np.eye(1)
P = solve_continuous_are(A, B, Q, R)
K = np.linalg.solve(R, B.T @ P)
malha = A - B @ K
residuo = malha.T @ P + P @ malha + Q + K.T @ R @ K
print("P =", P.round(3).tolist())
print("K =", K.round(4))
print("polos:", np.linalg.eigvals(malha).round(3))
print("resíduo máximo:", abs(residuo).max() < 1e-9)
```

```text
P = [[4.472, 2.0], [2.0, 2.236]]
K = [[2.     2.2361]]
polos: [-1.118+0.866j -1.118-0.866j]
resíduo máximo: True
```

O `residuo` confere outra coisa: com $A_c=A-BK$, vale $A_c^TP+PA_c=-Q-K^TRK$. Traduzindo, o custo restante **só diminui** enquanto o robô anda. É isso que garante a estabilidade do modelo linear, e é o assunto de [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/).

## Que números eu ponho em Q e R?

Um bom começo é a **regra de Bryson**: cada peso é 1 dividido pelo quadrado do maior desvio que você aceita. Se 10 cm já incomoda, o peso da posição é 1/0,10² = 100. Se 3° de inclinação incomoda igual, 1/0,0524² ≈ 365. Assim, metros e radianos passam a valer "uma unidade de incômodo" e podem ser somados.

Veja o efeito de $R$ em um carrinho que parte de 1 m, a 50 Hz:

```python
import numpy as np
from scipy.linalg import expm, solve_discrete_are

def discretizar(A, B, h):
    n = len(A)
    bloco = np.zeros((n + 1, n + 1))
    bloco[:n, :n] = A
    bloco[:n, n] = B
    exponencial = expm(bloco * h)
    return exponencial[:n, :n], exponencial[:n, [n]]

def lqr(A, B, Q, R):
    P = solve_discrete_are(A, B, Q, R)
    return np.linalg.solve(R + B.T @ P @ B, B.T @ P @ A)

h = 0.02
A, B = discretizar(np.array([[0.0, 1.0], [0.0, 0.0]]), np.array([0.0, 1.0]), h)
for peso in [0.01, 0.1, 1.0]:
    K = lqr(A, B, np.diag([1.0, 0.0]), np.array([[peso]]))
    x = np.array([[1.0], [0.0]])
    maior_comando = 0.0
    chegada = None
    for k in range(500):
        u = -K @ x
        maior_comando = max(maior_comando, abs(u[0, 0]))
        x = A @ x + B @ u
        if abs(x[0, 0]) > 0.05:
            chegada = (k + 1) * h
    print(f"R={peso}: K={K.round(2)[0]}, comando máximo {maior_comando:.2f} m/s², "
          f"entra em 5 cm após {chegada:.2f} s")
```

```text
R=0.01: K=[9.56 4.37], comando máximo 9.56 m/s², entra em 5 cm após 0.92 s
R=0.1: K=[3.08 2.48], comando máximo 3.08 m/s², entra em 5 cm após 1.64 s
R=1.0: K=[0.99 1.4 ], comando máximo 0.99 m/s², entra em 5 cm após 2.92 s
```

Para chegar três vezes mais rápido, dez vezes mais motor. Não existe almoço grátis, mas agora existe cardápio.

Escolha o preço e assista à corrida:

<cena-3d nome="preco-do-motor"></cena-3d>

**Experimente:** ponha peso 1 na velocidade, `np.diag([1.0, 1.0])`. A chegada fica mais rápida ou mais lenta?

<details>

<summary>O que aconteceu aqui</summary>

Mais lenta. Com R = 0,01, ela demorava 0,92 s para entrar em 5 cm e passa a demorar 3,08 s.

Agora correr também custa, e o LQR prefere chegar devagar. Você pediu, ele obedeceu.

</details>

## No robô que cai

No [R180](/r180/conheca-o-r180/), o estado tem quatro números: posição, velocidade, inclinação e taxa de inclinação. Junte este trecho ao código anterior, que tem `discretizar` e `lqr`. As massas e medidas vêm do projeto do robô e o resultado é de simulação. As linhas até `B_r` montam o modelo; de onde elas saem está em [O modelo: por que ele cai](/r180/modelo/). Por ora, trate-as como dado de entrada: o que interessa são `aceitavel`, `Q` e `R`.

```python
m, M, I, r, l, g = 0.29332, 0.02268, 4.70073e-4, 0.03, 0.081759, 9.81
inercia_rodas = M * r**2 / 2
b = 1e-5
D = np.array([[m + M + inercia_rodas / r**2, m * l],
              [m * l, I + m * l**2]])
forcas = np.array([[0, -2 * b / r**2, 0, 2 * b / r],
                   [0, 2 * b / r, m * g * l, -2 * b]])
aceleracao = np.linalg.solve(D, forcas)
efeito = np.linalg.solve(D, [2 / r, -2.0])
A_r = np.array([[0, 1, 0, 0], aceleracao[0], [0, 0, 0, 1], aceleracao[1]])
B_r = np.array([0, efeito[0], 0, efeito[1]])
A, B = discretizar(A_r, B_r, 0.004)

aceitavel = np.array([0.10, 0.20, np.radians(3), 1.0])   # m, m/s, rad, rad/s
Q = np.diag(1 / aceitavel**2)
R = np.array([[1 / 0.0125**2]])                          # N·m por roda
K = lqr(A, B, Q, R)
print("K =", K.round(4)[0])
print("sem controle:", abs(np.linalg.eigvals(A)).max().round(4))
print("com LQR:     ", abs(np.linalg.eigvals(A - B @ K)).max().round(4))
```

```text
K = [-0.0906 -0.0897 -0.2621 -0.0205]
sem controle: 1.0769
com LQR:      0.9936
```

Os dois últimos números são o maior módulo dos polos discretos. Acima de 1, o erro cresce a cada passo. Abaixo, morre. Sem controle, a queda cresce 7,7% a cada 4 ms. Os quatro ganhos saíram de uma chamada, e os sinais negativos dependem só de como os eixos foram definidos.

## Dois motores conseguem cuidar de seis estados?

Uma perna de dois elos sobre uma roda tem seis estados: posição da roda, dois ângulos e as três velocidades. Os motores são dois. Perto do equilíbrio, com massa $M_0$ e rigidez gravitacional $K_0$ (a derivada dos torques de gravidade em relação à postura),

$$
A=\begin{bmatrix}0&I\\-M_0^{-1}K_0&0\end{bmatrix},\qquad B=\begin{bmatrix}0\\M_0^{-1}B_m\end{bmatrix}
$$

Os torques só mexem nas acelerações. Mas aceleração muda velocidade, velocidade muda postura e postura muda o torque da gravidade. O comando vai se espalhando. O posto das colunas $B$, $AB$, $A^2B$… conta até onde ele chega: 2, 4, 5, **6**. Na quarta etapa, os seis estados foram alcançados. O sistema linearizado é **controlável**, embora ninguém consiga impor três acelerações quaisquer ao mesmo tempo.

Com pesos 5, 60, 50, 2, 4 e 3 e $R$ identidade, o LQR leva todos os desvios praticamente a zero em 12 s de simulação. Isso supõe roda sem escorregar e motor sem limite. O programa é o `controle.py` de [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip), e a construção completa está em [Roda motriz](/projetos/projeto-integrado/).

## Onde isso falha

O LQR não sabe que o motor tem limite. Ele pede 9,56 m/s² mesmo que o seu carrinho só entregue 3, e aí a garantia deixa de valer. Também acredita no modelo linear: longe do ponto de equilíbrio, a física é outra.

![Perto do pairado, modelo exato e modelo linear](/midia/b45.png)

*O modelo linear de um drone acompanha o exato perto do equilíbrio e se afasta quando a inclinação cresce. A numeração na imagem é de uma edição anterior.*

Para tratar limites dentro da conta, o caminho é [MPC: planejar, agir, replanejar](/controle/mpc/).

## Treino rápido

1. Para ẋ = u, com q = 4 e r = 1, qual o K?
2. Você encareceu o motor. O ganho sobe ou desce?
3. Multiplicou Q e R por 5. O robô muda?
4. Um desvio de 20 cm já incomoda. Qual o peso de Bryson?
5. O LQR sabe que o motor satura?

<details>

<summary>Respostas do treino</summary>

1. √4 = 2.
2. Desce.
3. Não.
4. 1/0,2² = 25.
5. Não.

</details>

## Exercícios

**1.** Para $\dot x=u$, com $q=9$ e $r=1$, calcule $K$ e o custo a partir de $x_0=2$.

**2.** No robô discreto $x^+=x+u$, troque $r$ para 4. Mostre que $K=P/(4+P)$, ache a equação de $P$ e resolva.

**3.** Você multiplicou $Q$ e $R$ por 10. O que acontece com $K$ e com $P$?

**4.** No R180, aceite 1 m de desvio na posição em vez de 10 cm. Preveja qual ganho muda mais e rode.

**5.** Em um drone linearizado, os pesos dos três momentos passam de 8 para 32. O que você espera do pico de torque de rolagem e do tempo de acomodação?

<details>
<summary>Resposta 1</summary>

K = √9 = 3 e P = √(9·1) = 3. O custo é P·x₀² = 3 × 4 = 12.

</details>

<details>
<summary>Resposta 2</summary>

Derivando x² + 4u² + P(x + u)²: 8u + 2P(x + u) = 0, então u = −P/(4 + P)·x. Substituindo, P = 1 + 4P/(4 + P), que vira P² − P − 4 = 0. P = (1 + √17)/2 ≈ 2,562 e K ≈ 0,390. O ganho caiu de 0,618 para 0,390.

</details>

<details>
<summary>Resposta 3</summary>

K não muda. P fica 10 vezes maior, porque é o custo na nova "moeda".

</details>

<details>
<summary>Resposta 4</summary>

O ganho de posição cai dez vezes, de −0,0906 para −0,0091. O de velocidade vai de −0,0897 para −0,0513. Os de inclinação e taxa mudam pouco: −0,2396 e −0,0168. Ficar em pé continua exigindo quase o mesmo esforço.

</details>

<details>
<summary>Resposta 5</summary>

O pico cai e a acomodação fica mais lenta. No drone de 1,2 kg deste livro, com rolagem inicial de 5° e modelo linear, o pico de torque vai de 0,291 para 0,164 N·m. O último instante em que a rolagem está fora da faixa de 2%, com amostras de 10 ms, passa de 2,05 para 2,18 s. Olhe o sinal inteiro, para não confundir a primeira passagem por zero com acomodação.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb), com a verificação da Riccati.

**Próximo:** [5.11 · Otimização: gradiente, Newton e Gauss–Newton](/controle/otimizacao/)
