---
title: "7.9 · MPC linear e não linear no R180"
description: "Solte o R180 a 18° do equilíbrio. O cálculo sem limite pede 61 mN·m, o motor entrega 25, e alguém precisa decidir o que fazer com a diferença. O LQR corta e finge que…"
---

Solte o R180 a 18° do equilíbrio. O cálculo sem limite pede 61 mN·m, o motor entrega 25, e alguém precisa decidir o que fazer com a diferença. O LQR corta e finge que não viu. E se o controle já planejasse sabendo o motor que tem?

**Antes de começar:** [MPC: planejar, agir, replanejar](/controle/mpc/), [Restrições e programação quadrática](/controle/programacao-quadratica/) e [Controle ótimo e MPC não linear](/controle/mpc-nao-linear/).

## Jogar xadrez com o próprio corpo

O MPC faz o que você faz numa descida de bicicleta: olha um pouco à frente, imagina as próximas ações, executa **só a primeira** e olha de novo. No R180, ele planeja 12 comandos de 10 ms, ou seja, 120 ms de futuro, e refaz o plano 100 vezes por segundo.

Parece pouco, 120 ms? O erro solto dobra a cada 37 ms. É tempo para ele multiplicar por nove.

Cada comando mexe em tudo o que vem depois dele, e em nada do que veio antes:

![O primeiro comando afeta todas as previsões; o último, só a última](/midia/r180-decisoes-e-previsoes.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Empilhando as 12 previsões numa coluna Z e os 12 comandos numa coluna U:

$$
Z=S\,z_0+G\,U .
$$

S diz para onde o robô iria sozinho. G é o desenho acima: o efeito de cada comando. Daí é escolher U que diminua o custo, com cada comando entre −25 e +25 mN·m. Como o custo é uma tigela e os limites são uma caixa, existe um fundo só. Isso é uma programação quadrática, e aqui basta uma função do SciPy.

E o que acontece depois dos 120 ms? O último estado ganha um peso especial, tirado do LQR, que resume o custo de tudo o que vem adiante. Sem isso o plano poderia terminar com o robô caindo no milissegundo 121 e achar ótimo.

## Cortar depois ou planejar com o limite?

![Os doze comandos planejados de duas formas](/midia/r180-cortar-ou-planejar.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Quem corta depois usa 25 no primeiro passo e já começa a aliviar, porque o plano original contava com os 61 que nunca vieram. Quem planeja com o limite segura 25 por três passos. Faltou força, compensa com tempo.

```python
import numpy as np
from scipy.linalg import expm, solve_discrete_are
from scipy.optimize import least_squares, lsq_linear

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
T, N, LIMITE = 0.010, 12, 0.025                       # 10 ms, 12 passos, 25 mN·m
D = np.array([[m + 1.5 * M, m * l], [m * l, I + m * l**2]])
por_estado = np.linalg.solve(D, [[0, -2 * b / r**2, 0, 2 * b / r], [0, 2 * b / r, m * g * l, -2 * b]])
por_torque = np.linalg.solve(D, [2 / r, -2])
bloco = np.zeros((5, 5))
bloco[0, 1] = bloco[2, 3] = 1
bloco[1, :4], bloco[3, :4] = por_estado
bloco[1, 4], bloco[3, 4] = por_torque
exato = expm(bloco * T)
Ad, Bd = exato[:4, :4], exato[:4, 4:]

Q = np.diag(1 / np.square([0.05, 0.20, np.radians(3), 1.0]))
R = 1 / 0.0125**2
P = solve_discrete_are(Ad, Bd, Q, np.array([[R]]))

# Previsão empilhada: Z = S z0 + G u
S = np.vstack([np.linalg.matrix_power(Ad, i + 1) for i in range(N)])
G = np.zeros((4 * N, N))
for i in range(N):
    for j in range(i + 1):
        G[4 * i:4 * i + 4, j] = (np.linalg.matrix_power(Ad, i - j) @ Bd)[:, 0]
pesos = np.kron(np.eye(N), Q)
pesos[-4:, -4:] = P                                   # custo de tudo que vem depois
raiz = np.linalg.cholesky(pesos).T

def custo(z0, u):
    Z = S @ z0 + G @ u
    return Z @ pesos @ Z + R * u @ u

def mpc_linear(z0, limite):
    matriz = np.vstack([raiz @ G, np.sqrt(R) * np.eye(N)])
    alvo = np.concatenate([-raiz @ S @ z0, np.zeros(N)])
    return lsq_linear(matriz, alvo, bounds=(-limite, limite), tol=1e-12).x

z0 = np.array([0, 0, np.radians(18), 0])
sem_limite = mpc_linear(z0, 10.0)
cortado = np.clip(sem_limite, -LIMITE, LIMITE)
com_limite = mpc_linear(z0, LIMITE)
print("sem limite pediria", (1000 * sem_limite[:4]).round(0), "mN·m")
print("com limite planeja", (1000 * com_limite[:5]).round(1), "mN·m")
print(f"custo de cortar depois {custo(z0, cortado):.1f}   custo de planejar com o limite {custo(z0, com_limite):.1f}")

def derivada(z, torque):
    x, v, phi, w = z
    U = 2 * (torque - b * (v / r - w))
    acopla = m * l * np.cos(phi)
    A = np.array([[D[0, 0], acopla], [acopla, D[1, 1]]])
    a, alfa = np.linalg.solve(A, [U / r + m * l * np.sin(phi) * w**2, m * g * l * np.sin(phi) - U])
    return np.array([v, a, w, alfa])

def prever(z, plano):
    caminho = []
    for u in plano:                                   # um passo de Runge-Kutta por comando
        k1 = derivada(z, u)
        k2 = derivada(z + T * k1 / 2, u)
        k3 = derivada(z + T * k2 / 2, u)
        k4 = derivada(z + T * k3, u)
        z = z + T * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        caminho.append(z)
    return np.array(caminho)

linear = (S @ z0 + G @ com_limite).reshape(N, 4)
print(f"inclinação daqui a 120 ms: linear {np.degrees(linear[-1, 2]):+.2f}°, não linear {np.degrees(prever(z0, com_limite)[-1, 2]):+.2f}°")

def residuos(u):
    return np.concatenate([raiz @ prever(z0, u).ravel(), np.sqrt(R) * u])

nmpc = least_squares(residuos, 0.99 * com_limite, bounds=(-LIMITE, LIMITE), x_scale=LIMITE)
print("NMPC planeja      ", (1000 * nmpc.x[:5]).round(1), "mN·m")
```

Saída:

```text
sem limite pediria [61. 14.  1. -2.] mN·m
com limite planeja [25.  25.  25.  14.9  1. ] mN·m
custo de cortar depois 6402.6   custo de planejar com o limite 441.9
inclinação daqui a 120 ms: linear -2.10°, não linear +6.17°
NMPC planeja       [25.  25.  25.  24.6  4. ] mN·m
```

O custo do plano cai de 6403 para 442. Esse número compara dois **planos** a partir do mesmo instante. Não quer dizer que o robô fica 14 vezes melhor, porque o plano é refeito a cada 10 ms.

Os dois planos em câmera lenta, cada um seguido até o fim, sem replanejar. É o pior caso de quem corta: na malha de verdade, 10 ms depois ele mediria tudo de novo.

<cena-3d nome="plano-com-limite"></cena-3d>

**Mude e preveja:** troque os 18° por 4°. Quanto muda entre cortar e planejar? Nada, se o limite não for atingido: nesse caso o MPC faz exatamente o que o LQR faria.

![Recuperação de uma soltura a 18°](/midia/r180-mpc-soltura-18.gif)

_O gráfico de cima mostra o medido e o previsto. Leonardo Araujo dos Santos, CC BY 4.0._

Ver o futuro ajuda também em pista livre. Se o robô sabe que o alvo vai mudar daqui a 100 ms, começa o recuo antes:

![Ida até 10 cm e volta, com o plano desenhado](/midia/r180-mpc-ida-e-volta.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

## A reta mente a 18°

Olhe a quarta linha da saída. O modelo linear jura que em 120 ms o corpo já passou da vertical: −2,1°. O modelo com seno e cosseno diz +6,2°. Um dos dois está errando o **lado**.

![Previsões a partir de 4° e de 18°](/midia/r180-previsao-linear-e-nao-linear.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

O simulador 3D deu +6,30°. A 4° os dois modelos servem. A 18° só o não linear acerta.

O **NMPC** planeja com o modelo completo. O preço é que o custo deixa de ser uma tigela perfeita. O método de Gauss–Newton faz assim: aproxima por uma tigela em volta do plano atual, resolve, anda até lá e repete.

## Então o NMPC ganha, certo?

Era de se esperar. Aí liguei os dois em malha fechada:

| Soltura a 18° | MPC linear | MPC não linear |
|---|---|---|
| maior deslocamento | 61,9 mm | 62,5 mm |
| tempo de cálculo, mediana | 0,05 ms | 2,04 ms |

Empate, e 40 vezes mais caro. A previsão ruim nem chega a fazer estrago, porque só o primeiro comando é usado e 10 ms depois o robô mede tudo de novo. Os dois planos começam com os mesmos 25 mN·m.

Isso vale para **este** robô e **esta** tarefa. Num braço rápido ou num avião em manobra, a conta pode virar.

## Os relógios não batem

![A física, o filtro e o planejador em ritmos diferentes](/midia/r180-tres-relogios.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Os sensores chegam a cada 4 ms e o plano é feito a cada 10. No instante 10 ms, a última leitura é de 8 ms. Dois milissegundos velha. Que mal faz?

Fez bastante. Quando completei esse vão supondo velocidade constante, **os dois MPC caíram em 2,9 s**. Um corpo sob torque muda de velocidade no meio do caminho. Usando o modelo físico e o torque de fato aplicado para avançar os 2 ms, os dois ficaram de pé.

![O MPC trabalhando com a estimativa, durante um salto falso no giroscópio](/midia/r180-ekf-com-mpc.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Com o filtro adaptativo no lugar do gabarito, foram 30 ensaios, 18 deles com falha injetada, e nenhuma queda. No caso normal, o erro médio de seguimento foi de 34,7 mm para os dois; ele inclui os trechos em que o alvo salta 10 cm de uma vez. Em 95% dos ciclos, o linear gastou até 0,08 ms e o não linear até 3,1 ms. Para esta tarefa, o linear basta.

## Onde isso falha

O MPC acredita no modelo. Se a massa real for outra, ele planeja muito bem para o robô errado. E o tempo de cálculo aqui foi medido num computador, com a simulação esperando a resposta. Num microcontrolador, o robô não espera.

## Treino rápido

1. Dos 12 comandos planejados, quantos são usados?
2. A 4° o motor não satura. O MPC faz diferente do LQR?
3. Faltou força. Como o plano compensa?
4. Para que serve o peso do último estado?
5. Por que o não linear empatou com o linear em malha fechada?

<details>

<summary>Respostas do treino</summary>

1. Um. Depois ele replaneja.
2. Não. Dá a mesma coisa.
3. Com tempo: segura o máximo por mais passos.
4. Para pagar o que acontece depois dos 120 ms.
5. Porque só o primeiro comando vale, e os dois começavam iguais.

</details>

## Exercícios

**1.** Se o MPC planejasse 20 passos de 10 ms, por quanto o erro solto cresceria no horizonte? Use a dobra a cada 37 ms.

<details>
<summary>Resposta 1</summary>

200/37 = 5,4 dobras. 2 elevado a 5,4 ≈ 42 vezes. Prever muito longe um sistema instável amplia qualquer errinho do modelo.

</details>

**2.** Por que G é triangular?

<details>
<summary>Resposta 2</summary>

Um comando não muda o passado. A previsão do passo i só depende dos comandos dados até i.

</details>

**3.** No código, troque o peso final P por Q. O que você espera?

<details>
<summary>Resposta 3</summary>

O plano deixa de pagar pelo que acontece depois de 120 ms. Os comandos finais ficam mais preguiçosos, porque quase não há tempo de colher o benefício deles. Com horizontes ainda menores isso pode até desestabilizar o robô.

</details>

**4.** O cálculo leva 3 ms no pior caso e o ciclo é de 10 ms. Sobra tempo. Ainda assim, o que falta conferir antes de usar?

<details>
<summary>Resposta 4</summary>

O comando sai 3 ms depois da medida, e isso é atraso na malha. É preciso prever o estado para o instante em que o torque vai ser aplicado, somar leitura e driver ao orçamento e ter um plano B se um ciclo estourar.

</details>

**Próximo:** [Pernas articuladas e quatro barras](/r180/pernas/)
