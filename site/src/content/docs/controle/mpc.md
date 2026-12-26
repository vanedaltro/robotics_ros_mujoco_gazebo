---
title: "5.13 · MPC: planejar, agir, replanejar"
description: "Quando você dirige, olha uns 100 metros à frente. Planeja frear, faz a curva na cabeça, mexe um pouco no volante e olha de novo. O plano inteiro é jogado fora e…"
---

Quando você dirige, olha uns 100 metros à frente. Planeja frear, faz a curva na cabeça, mexe um pouco no volante e olha de novo. O plano inteiro é jogado fora e refeito, sem parar. Por que um robô não faria igual?

Faz. O nome é **controle preditivo**, ou MPC (*model predictive control*). A cada instante ele simula o futuro, escolhe a melhor sequência de comandos **respeitando os limites do motor**, aplica só o primeiro e recomeça.

**Antes de começar:** [LQR: escolher ganhos por custo](/controle/lqr/) e [Restrições e programação quadrática](/controle/programacao-quadratica/).

```mermaid
flowchart LR
  A["medir o estado"] --> B["planejar N comandos com o modelo"]
  B --> C["aplicar só o primeiro"]
  C --> A
```

## Três passos na mão

Voltamos ao menor robô do mundo: $x^+=x+u$, meta em zero. Ele está em $x=3$. Agora o motor tem limite: $|u|\le1$.

Planejamos **dois** comandos de cada vez, $u_0$ e $u_1$. Esse número é o **horizonte**, $N=2$. As posições previstas são $x_1=x+u_0$ e $x_2=x_1+u_1$. O custo do plano:

$$
J=x_1^2+u_0^2+x_2^2+u_1^2
$$

Comece pelo fim. Dado $x_1$, o melhor $u_1$ minimiza $(x_1+u_1)^2+u_1^2$. Derivando, $2(x_1+u_1)+2u_1=0$, então $u_1=-x_1/2$. O custo desse fim de viagem é $x_1^2/2$.

Agora o primeiro. Somando, $J=1{,}5\,(x+u_0)^2+u_0^2$. Derivando, $3(x+u_0)+2u_0=0$, então $u_0=-0{,}6\,x$. Se passar do limite, para no limite.

**Passo 1, x = 3.** O ideal seria $u_0=-1{,}8$. O motor só vai a −1. Então $x_1=2$, e $u_1=-1$ também encosta no limite. Plano: (−1; −1). Aplicamos **−1** e esquecemos o resto.

**Passo 2, x = 2.** Medimos de novo. Ideal: −1,2. Limite: −1. Então $x_1=1$ e $u_1=-0{,}5$. Plano: (−1; −0,5). Aplicamos **−1**.

**Passo 3, x = 1.** Ideal: −0,6, permitido. Então $x_1=0{,}4$ e $u_1=-0{,}2$. Plano: (−0,6; −0,2). Aplicamos **−0,6**.

No passo 2, o plano dizia que o comando seguinte seria −0,5. No passo 3, com mais futuro à vista, o robô mudou de ideia e fez −0,6. Replanejar serve para isso, mesmo sem nenhuma surpresa.

![Três instantes do MPC: o que já aconteceu e o plano refeito](/midia/mpc-tres-passos.png)

*Em azul, o que o robô fez. Em laranja, o plano de dois passos refeito a cada instante. Só o primeiro trecho laranja vira azul.*

Conferindo com um otimizador, que não sabe nada das nossas contas:

```python
import numpy as np
from scipy.optimize import minimize

def planejar(x, horizonte, limite):
    def custo(u):
        total = 0.0
        previsto = x
        for comando in u:
            previsto = previsto + comando
            total += previsto**2 + comando**2
        return total
    resultado = minimize(custo, np.zeros(horizonte), bounds=[(-limite, limite)] * horizonte,
                         method="L-BFGS-B")
    return resultado.x

x = 3.0
for passo in range(4):
    plano = planejar(x, horizonte=2, limite=1.0)
    print(f"x={x:.3f}  plano={plano.round(3)}  aplica {plano[0]:.3f}")
    x = x + plano[0]
```

```text
x=3.000  plano=[-1. -1.]  aplica -1.000
x=2.000  plano=[-1.  -0.5]  aplica -1.000
x=1.000  plano=[-0.6 -0.2]  aplica -0.600
x=0.400  plano=[-0.24 -0.08]  aplica -0.240
```

Igualzinho. Em um passo só, com uma lista curta de opções, dá até para testar uma por uma: para $x=0$, meta em 3 e custo $(x+u-3)^2+0{,}1u^2$, as opções −1, 0 e 1 custam 16,1; 9 e 4,1. Ganha o 1. O QP faz essa escolha entre infinitas opções.

**Experimente:** mude o limite para 0,5. Quantos passos o robô leva para chegar a menos de 0,5 da meta?

<details>

<summary>O que aconteceu aqui</summary>

Seis. Ele anda 0,5 por passo: 2,5, 2,0, 1,5, 1,0, 0,5. No sexto o limite já não aperta, e ele vai a 0,2. Com limite 1, bastavam três.

</details>

## Cadê o LQR?

No LQR, com futuro infinito, o ganho desse robô era 0,618. Aqui, com $N=2$, saiu 0,6. Quase. O MPC míope acha que a vida acaba em dois passos.

Há dois jeitos de corrigir. Um é aumentar $N$. O outro é mais elegante: cobrar no último estado o custo de **todo o resto da viagem**, que o LQR já calculou. Troque o peso de $x_N$ por $P$. É o **custo terminal**, $x_N^TPx_N$. Teste no carrinho com posição e velocidade:

```python
import numpy as np
from scipy.linalg import solve_discrete_are

h = 0.05
A = np.array([[1.0, h], [0.0, 1.0]])
B = np.array([[h**2 / 2], [h]])
Q = np.diag([20.0, 2.0])
R = np.eye(1)
P_infinito = solve_discrete_are(A, B, Q, R)
K_lqr = np.linalg.solve(R + B.T @ P_infinito @ B, B.T @ P_infinito @ A)

def primeiro_ganho(horizonte, peso_final):
    P = peso_final
    for _ in range(horizonte):
        K = np.linalg.solve(R + B.T @ P @ B, B.T @ P @ A)
        P = Q + A.T @ P @ (A - B @ K)
    return K

print("LQR:               ", K_lqr.round(3)[0])
for n in [5, 20, 80]:
    print(f"MPC N={n:2d}, final Q:  ", primeiro_ganho(n, Q).round(3)[0])
print("MPC N= 5, final P:  ", primeiro_ganho(5, P_infinito).round(3)[0])
```

```text
LQR:                [4.117 3.151]
MPC N= 5, final Q:   [0.594 0.582]
MPC N=20, final Q:   [3.839 2.855]
MPC N=80, final Q:   [4.117 3.151]
MPC N= 5, final P:   [4.117 3.151]
```

Com horizonte de 0,25 s e sem custo terminal, o ganho é sete vezes menor: em tão pouco tempo, mexer quase não compensa. Com $P$ no fim, cinco passos bastam para reproduzir o LQR. Quando nenhum limite é atingido, **MPC com esse custo terminal é LQR**. A vantagem aparece quando o limite pega.

:::note

**Ponte com aprendizado por reforço.** O custo terminal $x^TPx$ é uma função valor: resume o futuro que o plano não enxerga. Vários métodos de RL fazem o mesmo, com alguns passos simulados e uma rede que estima o resto. Compare: o LQR guarda uma política pronta, $u=-Kx$; o MPC calcula a ação na hora.

:::

## Virar um programa quadrático

Com muitos passos, organize tudo em matrizes. Tome a altura de um drone perto do pairado. O comando $u_j$ é a aceleração vertical, em m/s², mantida durante um passo $h$.

Quanto o comando $j$ mexe na altura no fim do passo $i$? Durante o próprio passo $j$, ele sobe $\tfrac12h^2u_j$ e deixa uma velocidade $h\,u_j$. Nos $i-j$ passos seguintes, essa velocidade rende $h$ vezes ela mesma por passo. Somando:

$$
G_{ij}=h^2\left(i-j+\tfrac12\right)\ \text{se }j\le i,\qquad G_{ij}=0\ \text{se }j>i
$$

Os zeros dizem que o comando de amanhã não muda a altura de hoje. Seja $r$ o quanto falta para a meta em cada passo, se ninguém fizer nada. As alturas ganhas são $Gu$, e o custo é $\|Gu-r\|^2+\rho\|u\|^2$, em que $\rho$ é o preço do esforço. Abra o quadrado, divida por dois e jogue fora a constante:

$$
\min_u\ \tfrac12u^T(G^TG+\rho I)u-u^TG^Tr\qquad\text{com }u_{\min}\le u\le u_{\max}
$$

É exatamente o QP do capítulo anterior. A meta está 1 m acima, com 12 passos de 50 ms e limite de 2 m/s²:

```python
import numpy as np
from scipy.optimize import minimize

n, h, rho = 12, 0.05, 0.01
i, j = np.indices((n, n))
G = np.where(j <= i, (i - j + 0.5) * h**2, 0.0)
falta = np.ones(n)                       # a meta está 1 m acima
H = G.T @ G + rho * np.eye(n)
g = G.T @ falta
resultado = minimize(lambda u: 0.5 * u @ H @ u - g @ u, np.zeros(n),
                     jac=lambda u: H @ u - g, bounds=[(-2.0, 2.0)] * n, method="L-BFGS-B")
print("primeiras decisões:", resultado.x[:3].round(3))
print("altura prevista em 0,6 s:", round((G @ resultado.x)[-1], 4), "m")
print("tudo no limite daria:", round((G @ np.full(n, 2.0))[-1], 4), "m")
sem_limite = np.linalg.solve(H, g)
print("sem limite, a primeira decisão seria:", round(sem_limite[0], 2), "m/s²")
```

```text
primeiras decisões: [2. 2. 2.]
altura prevista em 0,6 s: 0.3385 m
tudo no limite daria: 0.36 m
sem limite, a primeira decisão seria: 8.91 m/s²
```

Em 0,6 s, nem com tudo no talo o drone sobe 1 m. O máximo é ½·2·0,6² = 0,36 m. O plano reconhece isso, acelera no limite e segue replanejando. O LQR teria pedido 8,9 m/s² e fingido que recebeu.

Veja o plano nascer e ir para o lixo a cada passo:

<cena-3d nome="horizonte-do-mpc"></cena-3d>

## Por que não calcular sem limite e cortar depois?

Porque um comando cortado muda tudo o que vem depois. No R180 simulado, partindo de 18° de inclinação e com 12 passos de 10 ms, o plano que conhecia o limite de torque custou 441,88. O plano livre, cortado depois, custou **6402,58**. O detalhe está em [MPC linear e não linear no R180](/r180/mpc-no-r180/).

## Que horizonte usar?

O horizonte precisa cobrir a parte importante da manobra: a frenagem, o recuo antes do avanço, a curva. Curto demais, míope. Longo demais, o cálculo não termina antes do próximo comando, e o plano se apoia em um futuro que o modelo já não acerta. Comece com um custo terminal decente e aumente $N$ até o resultado parar de melhorar.

## Onde isso falha

O MPC só é bom como o modelo que ele simula. Massa errada, piso escorregadio ou atraso não modelado produzem um plano ótimo para outro robô. E o QP pode não ter solução: se o robô já está fora da região permitida, nenhuma sequência serve. Nos limites de **estado**, costuma-se permitir uma violação pequena com multa alta. O limite do motor continua rígido, porque o motor não aceita multa.

E quando não dá para escrever o modelo? Dá para aprender um: é o assunto de [modelos de mundo](/rl/modelos-de-mundo/).

## Treino rápido

1. O MPC planejou 20 comandos. Quantos ele aplica?
2. Robô x⁺ = x + u, N = 2 e x = 0,5. Qual o comando?
3. Sem limite atingido e com P no fim, o MPC vira o quê?
4. Passos de 50 ms e N = 40. Quanto futuro ele enxerga?
5. Planejar sem limite e cortar depois dá na mesma?

<details>

<summary>Respostas do treino</summary>

1. Um.
2. −0,6 × 0,5 = −0,3.
3. O LQR.
4. 2 s.
5. Não. O corte muda tudo o que vem em seguida.

</details>

## Exercícios

**1.** Faça o passo 4 do exemplo, com $x=0{,}4$. Confira com a saída do programa.

**2.** Com horizonte $N=1$, mostre que o ganho é 0,5. Por que ele é menor?

**3.** Escreva a matriz $G$ do drone para $N=3$ e $h=1$ s. O que diz a primeira linha?

**4.** No exemplo de opções −1, 0 e 1, aumente o preço do esforço de 0,1 para 10. Qual ação vence?

**5.** Um drone inclinado converte aceleração vertical em empuxo dividindo por $\cos\theta$. O que acontece quando o eixo do empuxo se aproxima da horizontal?

**6.** No programa do carrinho, use `final P` com $N=1$. O ganho ainda é o do LQR? Explique.

<details>
<summary>Resposta 1</summary>

u₀ = −0,6 × 0,4 = −0,24. x₁ = 0,16 e u₁ = −0,08. Bate com o programa.

</details>

<details>
<summary>Resposta 2</summary>

Minimizar (x + u)² + u² dá u = −x/2. Com um passo só, o plano não enxerga que o erro que sobrar vai custar de novo nos passos seguintes. Então acha que corrigir vale menos.

</details>

<details>
<summary>Resposta 3</summary>

G = [[0,5, 0, 0], [1,5, 0,5, 0], [2,5, 1,5, 0,5]]. A primeira linha diz que a altura no fim do primeiro passo só depende do primeiro comando.

</details>

<details>
<summary>Resposta 4</summary>

Os custos passam a 26, 9 e 14. Vence u = 0: com esforço tão caro e um horizonte de um passo, ficar parado parece um bom negócio.

</details>

<details>
<summary>Resposta 5</summary>

cos θ tende a zero e o empuxo pedido tende ao infinito. O limite do motor chega muito antes. Um MPC de altura precisa receber limites que dependam da inclinação, ou considerar a inclinação no próprio modelo.

</details>

<details>
<summary>Resposta 6</summary>

Sim. P já é o custo exato de todo o futuro. Um passo mais P equivale a infinitos passos. É a equação de Riccati dizendo que P reproduz a si mesma.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb), com a verificação do QP do drone. O voo completo está em [Projeto · Drone com MPC](/voo/drone-com-mpc/).

**Próximo:** [5.14 · Controle ótimo e MPC não linear](/controle/mpc-nao-linear/)
