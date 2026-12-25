---
title: "V6 · Projeto · Drone com MPC"
description: "O drone está no chão. Você pede um círculo de 55 cm de raio, a 1 m de altura. Ele precisa subir rápido, sem passar do ponto, e já fazendo curva. Quem olha só para o…"
---

O drone está no chão. Você pede um círculo de 55 cm de raio, a 1 m de altura. Ele precisa subir rápido, sem passar do ponto, e já fazendo curva. Quem olha só para o erro de agora freia tarde. Quem olha 0,6 s à frente freia na hora certa.

Neste projeto o MPC cuida da altura, controladores mais simples cuidam do resto, e você mede quanto vale enxergar o futuro. Depois vem uma rajada de vento.

**Antes de começar:** [MPC: planejar, agir, replanejar](/controle/mpc/), [Dinâmica do quadricóptero](/voo/dinamica-do-drone/) e [Controle em torno do pairado](/voo/controle-do-pairado/).

![Drone na referência circular](/midia/d28.png)

*O drone sai do solo e sobe para a referência circular. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Controle, a partir de 02:00](/midia/hd-03-controle.mp4).*

## Quem faz o quê

```mermaid
flowchart LR
  A["Altura desejada"] --> B["MPC, a cada 50 ms"]
  C["Círculo desejado"] --> D["PD lateral"]
  B --> E["Empuxo total"]
  D --> F["Ângulos desejados"]
  F --> G["PD de atitude"]
  G --> H["Torques"]
  E --> I["Quatro rotores, 0 a 6 N"]
  H --> I
```

Para andar de lado, o drone se inclina e desvia parte do empuxo: perto da horizontal, $a_x\approx g\theta$ e $a_y\approx-g\phi$. Uma aceleração de 2 m/s² pede 0,20 rad, ou 11,7°. Ao inclinar, a parte vertical cai para $T\cos\phi\cos\theta$. Por isso o empuxo pedido é dividido por esses cossenos.

## A previsão da altura

Compensada a gravidade, a altura obedece $\ddot z=a$, e $a$ fica constante durante cada passo $h$. Quanto a decisão do passo $j$ muda a altura no fim do passo $i$?

- Durante o próprio passo, ela rende $h^2/2$.
- Depois, sobra a velocidade $h$, que rende $h^2$ em cada passo seguinte.

Então, para $j\le i$, a contribuição é $h^2(i-j+\tfrac12)$. Para $j>i$ é zero: o futuro não muda o passado. Com três passos de 1 s,

$$
G=\begin{bmatrix}0{,}5&0&0\\1{,}5&0{,}5&0\\2{,}5&1{,}5&0{,}5\end{bmatrix}
$$

Leia a última linha: empurrar cedo vale cinco vezes mais, no fim, do que empurrar no último passo.

O custo soma os erros de altura e de velocidade ao longo do horizonte, mais um preço pela aceleração. Cada $a$ fica entre −3 e 3 m/s². Resolve-se tudo, aplica-se **só a primeira** aceleração e, 50 ms depois, recomeça-se com a medida nova.

![Altitude e referência com o MPC](/midia/d29.png)

*Os primeiros 4 s, com horizonte de 12 passos. A numeração na imagem é de uma edição anterior.*

## O voo inteiro

A planta tem 12 estados e é não linear. Os rotores têm limite individual, aplicado depois da divisão.

```python
import numpy as np
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation

massa, g = 1.2, 9.81
inercia = np.diag([0.02, 0.02, 0.04])                       # kg·m²
mistura = np.array([[1, 1, 1, 1], [0, 0.2, 0, -0.2],
                    [-0.2, 0, 0.2, 0], [0.015, -0.015, 0.015, -0.015]])

def criar_mpc(N, h=0.05):
    A = np.array([[1, h], [0, 1.0]])
    B = np.array([h * h / 2, h])
    potencias = [np.linalg.matrix_power(A, k) for k in range(N + 1)]
    livre = np.vstack(potencias[1:])
    G = np.zeros((2 * N, N))
    for i in range(N):
        for j in range(i + 1):
            G[2 * i:2 * i + 2, j] = potencias[i - j] @ B
    Q = np.diag(np.tile([15.0, 2.0], N))
    H = G.T @ Q @ G + 0.08 * np.eye(N)

    def decidir(estado, altura):
        b = G.T @ Q @ (livre @ estado - np.tile([altura, 0.0], N))
        r = minimize(lambda u: 0.5 * u @ H @ u + b @ u, np.zeros(N), jac=lambda u: H @ u + b,
                     bounds=[(-3, 3)] * N, method="L-BFGS-B")
        return r.x[0]
    return decidir

def planta(x, comando):
    a, b, c = x[6:9]
    w = x[9:]
    R = Rotation.from_euler("ZYX", [c, b, a]).as_matrix()
    taxas = np.array([[1, np.sin(a) * np.tan(b), np.cos(a) * np.tan(b)],
                      [0, np.cos(a), -np.sin(a)],
                      [0, np.sin(a) / np.cos(b), np.cos(a) / np.cos(b)]])
    aceleracao = R[:, 2] * comando[0] / massa - [0, 0, g]
    giro = np.linalg.solve(inercia, comando[1:] - np.cross(w, inercia @ w))
    return np.r_[x[3:6], aceleracao, taxas @ w, giro]

def voar(N, h=0.01):
    decidir = criar_mpc(N)
    x = np.zeros(12)
    registro = []
    for k in range(1000):
        s = 0.7 * k * h
        alvo = np.array([0.55 * np.sin(s), 0.55 * (1 - np.cos(s)), 1.0])
        v_alvo = 0.385 * np.array([np.cos(s), np.sin(s)])
        a_alvo = 0.2695 * np.array([-np.sin(s), np.cos(s)])
        if k % 5 == 0:                                      # o MPC pensa a cada 50 ms
            az = decidir(x[[2, 5]], 1.0)
        ax, ay = a_alvo + 3 * (alvo[:2] - x[:2]) + 2.8 * (v_alvo - x[3:5])
        angulos = np.clip([-ay / g, ax / g, 0], -0.3, 0.3)
        torques = inercia @ (90 * (angulos - x[6:9]) - 17 * x[9:])
        empuxo = massa * (g + az) / (np.cos(x[6]) * np.cos(x[7]))
        rotores = np.clip(np.linalg.solve(mistura, np.r_[empuxo, torques]), 0, 6)
        comando = mistura @ rotores
        registro.append(np.r_[np.linalg.norm(x[:3] - alvo), x[2], rotores])
        k1 = planta(x, comando)
        k2 = planta(x + h / 2 * k1, comando)
        k3 = planta(x + h / 2 * k2, comando)
        k4 = planta(x + h * k3, comando)
        x = x + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
    return np.array(registro)

for N in [3, 6, 12, 24]:
    voo = voar(N)
    rmse = np.sqrt(np.mean(voo[200:, 0]**2))
    print(f"N = {N:2d} ({N * 0.05:.2f} s)  RMSE após 2 s: {1000 * rmse:6.2f} mm   altura máxima: {voo[:, 1].max():.4f} m   empuxo máximo: {voo[:, 2:].max():.3f} N")
```

```text
N =  3 (0.15 s)  RMSE após 2 s: 100.60 mm   altura máxima: 0.9988 m   empuxo máximo: 3.944 N
N =  6 (0.30 s)  RMSE após 2 s:  22.10 mm   altura máxima: 1.0000 m   empuxo máximo: 4.337 N
N = 12 (0.60 s)  RMSE após 2 s:  11.55 mm   altura máxima: 1.0000 m   empuxo máximo: 4.337 N
N = 24 (1.20 s)  RMSE após 2 s:  11.38 mm   altura máxima: 1.0000 m   empuxo máximo: 4.337 N
```

RMSE é a raiz da média dos erros ao quadrado. Leia a tabela com desconfiança:

- **Três passos** enxergam só 0,15 s. Andar rápido agora parece caro e a recompensa está além do horizonte. O drone se arrasta e só chega a 99 cm em 7 s.
- **Doze passos** chegam lá em 2,1 s. É o salto que importa.
- **Vinte e quatro** quase não ajudam. Separando o erro, 11,3 dos 11,55 mm são **laterais**, e quem cuida do lateral é o PD. Aumentar o horizonte do MPC não conserta o vizinho.

Antes de melhorar uma peça, descubra de qual peça vem o erro.

A linha laranja é o futuro que o MPC enxerga. Comece com 3 passos e vá aumentando.

<cena-3d nome="drone-que-enxerga-longe"></cena-3d>

:::note

Horizonte curto demais é miopia, e aprendizagem por reforço sofre da mesma doença. Lá, quem regula o alcance da visão é o desconto γ, em [Decidir em sequência: MDP e retorno](/rl/mdp-e-retorno/).

:::

**Experimente:** baixe o preço da aceleração de 0,08 para 0,001 com N = 3. A miopia passa?

<details>

<summary>O que aconteceu aqui</summary>

Melhora, mas não passa. O RMSE cai de 100,6 para 60,9 mm, e ele chega a 99 cm em 5,6 s em vez de 7. Com 12 passos chegava em 2,1 s. Andar ficou quase de graça, só que a recompensa de estar lá em cima continua fora do que ele enxerga. O que segura o drone agora é outro preço, o de ter velocidade, e em 0,15 s ele não vê a chegada que pagaria essa conta.

</details>

## Motor lento e vento de lado

O modelo acima supõe rotores instantâneos e ar parado. O segundo ensaio, no MuJoCo, tira essas duas gentilezas. Ele usa outro controlador, em cascata e **sem MPC**, para comparar só o efeito dos motores.

A aceleração desejada, somada à gravidade, vira um vetor. A direção dele é para onde o eixo do drone deve apontar, e o erro de rotação gera os torques. Cada rotor persegue a velocidade pedida com atraso de primeira ordem: em um passo $h$, corrige a fração $1-e^{-h/\tau}$ do erro. Com τ = 80 ms e passo de 1 ms, 1,24%. Há arrasto e um empurrão lateral de 0,45 N entre 3 e 3,4 s.

![Voo com rajada lateral](/midia/experimento-6.png)

*▶ [Vídeo · Movimento, a partir de 01:15](/midia/movimento.mp4).*

Extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e rode na pasta de `veiculos.py`. A instalação está em [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

```python
import numpy as np
from veiculos import drone

for atraso in [0.0, 0.08]:
    voo = drone(atraso)
    pico = 100 * abs(voo[:, 2]).max()
    final = 1000 * np.linalg.norm(voo[-1, 1:4] - voo[-1, 4:7])
    print(f"atraso {1000 * atraso:.0f} ms: pico lateral {pico:.2f} cm, erro final {final:.3f} mm")
```

```text
atraso 0 ms: pico lateral 4.20 cm, erro final 0.633 mm
atraso 80 ms: pico lateral 4.17 cm, erro final 0.679 mm
```

![Resultados numéricos do voo com rajada](/midia/ensaio-3.png)

O motor lento teve pico **menor**? Não corra para comprar motores ruins. A diferença é de 0,3 mm, com um único vento e uma única semente de ruído. Isso não mostra que atraso ajuda. Mostra que um ensaio só não decide nada.

## Onde isso falha

O MPC recebeu o estado completo e perfeito. A posição do segundo ensaio tem ruído de 1 mm, e a velocidade vem direto do simulador. Um drone de verdade precisa **estimar** tudo isso, que é o próximo projeto. Além disso, os ângulos usados aqui quebram com o nariz a 90°. Para manobras fortes, veja [Controle geométrico de atitude](/voo/atitude-geometrica/).

## Treino rápido

1. Com 3 passos de 50 ms, até onde o MPC enxerga?
2. Ele planeja 12 acelerações. Quantas usa?
3. De 12 para 24 passos o erro quase não caiu. Quem está errando?
4. Por que o empuxo é dividido pelos cossenos da inclinação?
5. O motor lento teve pico 0,3 mm menor em um ensaio. Você compra o motor lento?

<details>

<summary>Respostas do treino</summary>

1. 0,15 s.
2. Só a primeira. Em 50 ms mede de novo e replaneja.
3. O lateral, que é do PD. O MPC só cuida da altura.
4. Porque, inclinado, só essa parte dele segura o peso.
5. Não. Um ensaio só não decide nada.

</details>

## Entregue

**1.** A matriz G para quatro passos de 0,05 s, feita à mão, e conferida em código.

**2.** O erro lateral e o vertical separados, para N = 3 e N = 12.

**3.** O empuxo por rotor no pairado e no pico. Qual folga sobra até 6 N?

**4.** O ensaio com vento repetido com a rajada em três instantes diferentes. O atraso ajuda ou atrapalha?

<details>
<summary>Resposta 1</summary>

h² = 0,0025. As linhas, em unidades de 0,0025: (0,5; 0; 0; 0), (1,5; 0,5; 0; 0), (2,5; 1,5; 0,5; 0) e (3,5; 2,5; 1,5; 0,5).

</details>

<details>
<summary>Resposta 2</summary>

N = 3: 11,3 mm lateral e 100 mm vertical. N = 12: 11,3 mm lateral e 2,2 mm vertical. O lateral não muda, porque o MPC não cuida dele.

</details>

<details>
<summary>Resposta 3</summary>

Pairado: 1,2 × 9,81/4 = 2,943 N. Pico: 4,337 N. Sobram 1,66 N, ou 28% do limite.

</details>

<details>
<summary>Resposta 4</summary>

Mude o intervalo `3<t<3.4` em `veiculos.py` e também a semente do ruído. Só afirme algo se o sinal da diferença se repetir. Com atraso maior, como 200 ms, espere que a malha de atitude comece a oscilar.

</details>

**Material para baixar:** [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip).

**Próximo:** [V7 · Projeto · Drone com navegação estimada](/voo/projeto-drone/)
