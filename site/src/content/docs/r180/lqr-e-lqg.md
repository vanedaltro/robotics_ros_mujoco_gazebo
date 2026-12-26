---
title: "7.8 · LQR e LQG no R180"
description: "Conte os botões que a gente girou até aqui: Kp, Kd, Kv, Ki, a rapidez de cada malha, o ganho de posição. Mexeu na malha de fora, a de dentro reclama. E cada um cuida…"
---

Conte os botões que a gente girou até aqui: Kp, Kd, Kv, Ki, a rapidez de cada malha, o ganho de posição. Mexeu na malha de fora, a de dentro reclama. E cada um cuida só do próprio quintal. Dá para dizer **o que você quer** e deixar a conta achar todos os ganhos de uma vez?

**Antes de começar:** [LQR: escolher ganhos por custo](/controle/lqr/), [Observadores e LQG](/estimacao/lqg/) e [Matrizes e sistemas lineares](/matematica/matrizes/).

## Quatro números contam tudo

Para saber o que o robô vai fazer, bastam posição x, velocidade v, inclinação φ e taxa ω. Esse é o **estado**. O controle soma os quatro, cada um com seu ganho:

$$
\tau=-(K_1x+K_2v+K_3\varphi+K_4\omega).
$$

![O que o robô mede e como quatro parcelas viram um torque](/midia/r180-quatro-ganhos.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Como a posição entra direto na conta, o robô sabe voltar ao ponto. Não precisa mais da malha em cascata.

E se faltar um dos quatro? Uma foto do robô mostra onde está a base e quanto o corpo está torto, mas esconde as duas velocidades. Um sensor que mede só a posição da base é pior: esconde os outros três.

![A base reage à inclinação e à velocidade ao mesmo tempo](/midia/b32.png)

_A numeração na imagem é de uma edição anterior._ [Animação deste trecho a partir de 12:24](/midia/robotica-manim.mp4).

## Diga quanto cada erro incomoda

O LQR procura os ganhos que gastam menos "incômodo" somado no tempo: erro de estado mais esforço do motor. Os pesos dizem o que incomoda mais. Um jeito prático de escolher é a **regra de Bryson**: para cada grandeza, decida que desvio já é grande para você e use 1/desvio².

| Grandeza | Desvio aceito | Peso |
|---|---|---|
| posição | 10 cm | 1/0,10² = 100 |
| velocidade | 0,20 m/s | 25 |
| inclinação | 3° = 0,0524 rad | 365 |
| taxa | 1 rad/s | 1 |
| torque | 12,5 mN·m | 6400 |

Cada parcela vale 1 quando chega ao desvio aceito. Assim dá para comparar metro com radiano sem briga. O 6400 parece enorme só porque o torque é um número pequeno.

A equação de Riccati devolve, a 250 Hz:

$$
K=[-0{,}09056\;\;-0{,}08967\;\;-0{,}26209\;\;-0{,}02047].
$$

**À mão:** solto a −4° do equilíbrio (−0,0698 rad), parado no lugar certo. O torque é −(−0,26209)(−0,0698) = −18,3 mN·m. Negativo: a roda corre para trás, para baixo do corpo. E cabe nos 25 do motor.

## Melhor que a cascata?

![A mesma soltura com a cascata e com o LQR](/midia/r180-lqr-contra-cascata.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

| Soltura a −4° | PI + PD | LQR |
|---|---|---|
| inclinação dentro de ±0,3° | **0,136 s** | 0,512 s |
| eixo dentro de ±2 mm | 3,376 s | **1,936 s** |
| torque de pico | **11,2 mN·m** | 18,3 mN·m |

Depende do que você chama de melhor. O LQR deixou o corpo torto por mais tempo de propósito, para voltar ao ponto mais cedo. Foi o que pedimos nos pesos. Os objetivos e os filtros dos dois são diferentes, então a tabela mostra estilos, não um campeão.

Mudar o estilo agora é mudar os pesos:

![Três robôs com pesos diferentes vão até 10 cm e voltam](/midia/r180-tres-pesos.gif)

_Suave, base e preciso. Leonardo Araujo dos Santos, CC BY 4.0._

Os três pesos na sua mão. A conta de Riccati roda de novo a cada toque.

<cena-3d nome="r180-lqr-pesos"></cena-3d>

Quanto mais pressa, maior o recuo antes de avançar: 1,2, 2,6 e 6,9 mm. Lembra do zero do lado direito? Ele não foi embora. E o preciso pediu 25,8 mN·m, um pouco mais do que existe.

## Isso sempre funciona? O teste do posto

Com um motor só, dá para mexer nos quatro números? Aplicar o torque muda v e ω (coluna B). Um instante depois isso muda x e φ (coluna AB), e assim por diante. Se as colunas B, AB, A²B e A³B apontam para quatro direções diferentes, o torque alcança tudo. O posto da matriz é 4 e o sistema é **controlável**.

Para o carrinho com haste do capítulo do modelo, o determinante dessa matriz é g²/(M⁴ℓ⁴), com os estados na ordem x, v, φ, ω. (Outra ordem pode trocar o sinal; o que importa é não ser zero.) Nunca é zero enquanto houver gravidade.

Nesse carrinho (M = 3 kg, m = 2 kg, ℓ = 0,5 m), um LQR com pesos 10, 80, 2 e 3 para posição, ângulo, velocidade e taxa, e peso 1 na força, dá um ganho de −121,5 N por radiano no ângulo. A 3° (0,0524 rad) ele pede 6,4 N. A 15°, 31,8 N. Só que com atrito μ = 0,6 e 5 kg, o chão segura no máximo 0,6 × 5 × 9,81 = 29,4 N. **A conta linear nem desconfia que a roda vai patinar.**

## E de onde vêm os quatro números?

Do gabarito é que não. Temos a contagem das rodas, que vale x − rφ (olha a inclinação aí de novo), e o giroscópio, que mede ω. Dois sensores para quatro números. Dá?

Dá, porque o tempo ajuda. Se eu sei como o robô se move, a sequência de leituras só combina com uma história. É o mesmo teste do posto, agora com as medidas: **observável**.

![Um filtro estima o estado e o LQR usa a estimativa](/midia/r180-lqg-blocos.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Filtro de Kalman mais LQR se chama **LQG**. O bonito é que dá para projetar os dois separados: o filtro sem pensar nos ganhos e o LQR fingindo que o estado é perfeito. Isso vale para o modelo linear, com ruído bem descrito e sem limite de torque.

```python
import numpy as np
from scipy.linalg import expm, solve_discrete_are

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
T = 0.004                                              # 250 Hz
D = np.array([[m + 1.5 * M, m * l], [m * l, I + m * l**2]])
por_estado = np.linalg.solve(D, [[0, -2 * b / r**2, 0, 2 * b / r], [0, 2 * b / r, m * g * l, -2 * b]])
por_torque = np.linalg.solve(D, [2 / r, -2])

# Estado: posição, velocidade, inclinação, taxa de inclinação.
A = np.array([[0, 1, 0, 0], por_estado[0], [0, 0, 0, 1], por_estado[1]])
B = np.array([[0], [por_torque[0]], [0], [por_torque[1]]])
bloco = np.zeros((5, 5))
bloco[:4, :4], bloco[:4, 4:] = A, B
exato = expm(bloco * T)
Ad, Bd = exato[:4, :4], exato[:4, 4:]

def lqr(desvios, esforco):
    Q = np.diag(1 / np.square(desvios))                # regra de Bryson
    R = np.array([[1 / esforco**2]])
    P = solve_discrete_are(Ad, Bd, Q, R)
    return np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)

K = lqr([0.10, 0.20, np.radians(3), 1.0], 0.0125)
print("K =", K[0].round(5))
print("maior polo solto  ", abs(np.linalg.eigvals(Ad)).max().round(4))
print("maior polo fechado", abs(np.linalg.eigvals(Ad - Bd @ K)).max().round(4))

# Observador: só a distância das rodas (x - r·phi) e o giroscópio.
H = np.array([[1, 0, -r, 0], [0, 0, 0, 1.0]])
W = np.diag(np.square([1e-5, 0.002, 2e-5, 0.01]))      # o que o modelo não prevê
V = np.diag(np.square([6.2e-5, np.radians(0.1)]))      # ruído dos sensores
empilhada = np.vstack([H @ np.linalg.matrix_power(Ad, i) for i in range(4)])
print("posto da observabilidade", np.linalg.matrix_rank(empilhada), "de 4")
Pf = solve_discrete_are(Ad.T, H.T, W, V)
L = Pf @ H.T @ np.linalg.inv(H @ Pf @ H.T + V)

for modo in ("estado perfeito", "LQG"):
    rng = np.random.default_rng(0)
    x = np.array([0, 0, np.radians(-4), 0])
    estimado, torque = x.copy(), 0.0
    for k in range(1500):
        if k > 0:
            medida = H @ x + rng.normal(0, np.sqrt(np.diag(V)))
            estimado = Ad @ estimado + Bd[:, 0] * torque
            estimado = estimado + L @ (medida - H @ estimado)
        usado = x if modo == "estado perfeito" else estimado
        torque = np.clip(-K[0] @ usado, -0.025, 0.025)
        x = Ad @ x + Bd[:, 0] * torque
    print(f"{modo:16} posição final {1000 * x[0]:+.2f} mm, inclinação {np.degrees(x[2]):+.3f}°")
```

Saída:

```text
K = [-0.09056 -0.08967 -0.26209 -0.02047]
maior polo solto   1.0769
maior polo fechado 0.9936
posto da observabilidade 4 de 4
estado perfeito  posição final +0.00 mm, inclinação +0.000°
LQG              posição final +0.28 mm, inclinação -0.011°
```

Como o controle age em passos de 4 ms, a régua dos polos é outra: estável é ter tamanho **menor que 1**. Solto, o pior modo cresce 7,7% a cada passo. Fechado, encolhe 0,6%.

O filtro aqui começa sabendo a inclinação inicial. Na vida real, a partida precisa de uma calibração.

**Mude e preveja:** aperte o desvio aceito da posição de 0,10 para 0,03 m. O que acontece com K₁? E com o maior polo fechado?

<details>

<summary>O que aconteceu aqui</summary>

K₁ mais que triplica, de 0,091 para 0,300. O maior polo cai de 0,9936 para 0,9893: o robô volta ao lugar mais depressa. A conta vem em torque, e o motor tem pouco.

</details>

## A proteção que derrubou o robô

![Mesmo salto falso no giroscópio, três controladores](/midia/r180-lqg-com-falha.gif)

_EKF fixo, EKF adaptativo e LQG. Leonardo Araujo dos Santos, CC BY 4.0._

Indo até 10 cm e voltando, o erro no fim da ida foi de 0,96 mm com estado perfeito, 1,63 mm com LQG e 2,97 mm com o LQR sobre o EKF adaptativo. Com o salto falso no giroscópio, a ordem se inverte: 55,3 mm no LQG contra 1,1 mm no adaptativo.

Mas quase não chego a esse número. Meu primeiro detector derrubou o robô **sem falha nenhuma**. O LQR pedia um torque forte, o corpo girava rápido de verdade, e o detector gritava "defeito!" e apagava a medida certa. A saída foi descontar antes a mudança que o próprio torque provoca. Só o que sobra é suspeito.

## Onde isso falha

O LQR calcula 40 mN·m com a maior tranquilidade, mesmo com um motor que só dá 25. Ele não conhece limite. A gente corta depois e torce. E ele só reage: não sabe que, daqui a meio segundo, o alvo vai mudar.

## Treino rápido

1. Quais são os quatro números do estado?
2. O desvio aceito de posição é 5 cm. Qual o peso?
3. Você dobra todos os pesos, inclusive o do torque. O que muda?
4. Em passos de 4 ms, um polo de tamanho 1,08 é estável?
5. O LQR sabe que o motor só dá 25 mN·m?

<details>

<summary>Respostas do treino</summary>

1. Posição, velocidade, inclinação e taxa.
2. 1/0,05² = 400.
3. Nada.
4. Não. Precisa ser menor que 1.
5. Não. A gente corta depois.

</details>

## Exercícios

**1.** O robô está 5 cm à frente do alvo, em pé e parado. Qual é o primeiro torque? Por que o sinal parece errado?

<details>
<summary>Resposta 1</summary>

τ = 0,09056 × 0,05 = +4,5 mN·m: a roda vai ainda mais para a frente. É de propósito. Isso inclina o corpo para trás, e só assim o robô consegue voltar.

</details>

**2.** Você aceita 5° de inclinação em vez de 3°. Qual é o novo peso?

<details>
<summary>Resposta 2</summary>

5° = 0,0873 rad e 1/0,0873² = 131. Cai a pouco mais de um terço dos 365.

</details>

**3.** Se todos os pesos, inclusive o do torque, forem multiplicados por 10, o que acontece com K?

<details>
<summary>Resposta 3</summary>

Nada. O custo inteiro fica dez vezes maior, mas quem era o melhor continua sendo. Só as proporções importam.

</details>

**4.** No código, use só o giroscópio: `H` com uma linha, `V` de 1 por 1. O posto continua 4?

<details>
<summary>Resposta 4</summary>

Não. O giroscópio nunca revela a posição absoluta: transladar o robô 1 m não muda nenhuma leitura. A coluna da posição fica toda zero e o posto não passa de 3.

</details>

**Próximo:** [MPC linear e não linear no R180](/r180/mpc-no-r180/)
