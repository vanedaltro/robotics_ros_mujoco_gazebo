---
title: "V14 · Aviões: controle lateral e navegação"
description: "O avião está com o nariz cravado no norte, como você pediu. E está um metro à direita da rota, como você não pediu. Se ele só segurar o rumo, vai voar para sempre um…"
---

O avião está com o nariz cravado no norte, como você pediu. E está um metro à direita da rota, como você não pediu. Se ele só segurar o rumo, vai voar para sempre um metro à direita, muito satisfeito.

Para voltar à linha, ele precisa se desviar do norte por um tempo e depois se arrepender na hora certa. E avião não anda de lado: para mudar de direção, inclina as asas. Como transformar "volte para a rota" em aileron e leme?

**Antes de começar:** [equações do avião](/voo/asa-mecanica/), [equilíbrio e comandos](/voo/asa-comandos/) e [LQR](/controle/lqr/).

:::note

Aqui os eixos são **NED**: norte, leste e baixo. No corpo, x aponta para o nariz, y para a asa direita e z para baixo. É o costume da aeronáutica, diferente do resto do livro.

:::

## A cadeia de comando

```mermaid
flowchart LR
    A[Aileron] --> P[Taxa de rolagem]
    P --> F[Inclinação]
    F --> K[Rumo muda]
    K --> E[Desvio lateral muda]
```

Entre o aileron e o desvio lateral há quatro integrações. É como empurrar um carrinho com uma vara mole: a resposta demora, e quem insiste demais passa do ponto.

Três graus de desvio de rumo já dão um bom movimento lateral. A 14 m/s, $14\cdot\text{sen}\,3^\circ\approx0{,}73$ m/s para o lado.

### Duas linhas novas no modelo

O bloco lateral do avião tem velocidade lateral $v$, taxas de rolagem $p$ e guinada $r$, e inclinação $\phi$. Acrescente o rumo $\psi$ e a posição leste $E$. Perto do voo reto para o norte, com $\delta$ indicando pequenos desvios, $V_0$ a velocidade e $w_0$ a componente vertical no corpo:

$$
\delta\dot\psi=\frac{\delta r}{\cos\theta_0},\qquad
\delta\dot E=\delta v+V_0\,\delta\psi-w_0\,\delta\phi
$$

O último termo surpreende. O avião voa com o nariz um pouco para cima, então parte da velocidade está no eixo "para baixo" do corpo. Se as asas inclinam, esse eixo tomba para o lado e leva a velocidade junto.

## O regulador

Com seis estados e dois comandos (aileron e leme), o LQR calcula o ganho. Os pesos dizem que inclinação e rumo importam mais (2 e 4) e que um metro de desvio incomoda pouco (0,02). A pressa de voltar à linha é pequena de propósito.

O teste usa o modelo **completo**, não linear, de 12 estados. O pacote traz o avião didático em `voo.py`; baixe [Controle-46-60.zip](/midia/controle-46-60.zip) e rode na pasta extraída.

```python
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve_continuous_are
from voo import f, lat, linear, trim          # avião didático do pacote

A, B = linear()
indices = lat + [8, 1]                        # v, p, r, rolagem, rumo, leste
A_lat = A[np.ix_(indices, indices)]
B_lat = B[np.ix_(indices, [1, 2])]            # aileron e leme
Q = np.diag([0.2, 0.1, 0.1, 2, 4, 0.02])
R = np.diag([10.0, 12.0])
K = np.linalg.solve(R, B_lat.T @ solve_continuous_are(A_lat, B_lat, Q, R))
print("polos:", np.sort_complex(np.linalg.eigvals(A_lat - B_lat @ K)).round(2))

equilibrio, comando_equilibrio = trim()

def malha(t, x):
    comando = comando_equilibrio.copy()
    comando[1:3] = np.clip(-K @ (x - equilibrio)[indices], -0.25, 0.25)
    return f(x, comando)

for desvio in (1.0, 10.0, 30.0):
    inicio = equilibrio.copy()
    inicio[1] = desvio                        # m a leste da rota
    x = solve_ivp(malha, (0, 20), inicio, rtol=1e-7, atol=1e-9, max_step=0.04).y
    print(f"desvio {desvio:4.0f} m: aos 20 s {x[1, -1]:7.4f} m, rolagem máx. {np.degrees(abs(x[6]).max()):5.1f} graus, "
          f"perdeu {x[2].max() - equilibrio[2]:.2f} m de altura")
```

```
polos: [-20.22+0.j    -5.3 -7.62j  -5.3 +7.62j  -1.63+0.j    -0.82-0.6j
  -0.82+0.6j ]
desvio    1 m: aos 20 s -0.0000 m, rolagem máx.   2.0 graus, perdeu 0.01 m de altura
desvio   10 m: aos 20 s -0.0000 m, rolagem máx.  20.3 graus, perdeu 0.92 m de altura
desvio   30 m: aos 20 s -0.0000 m, rolagem máx.  55.3 graus, perdeu 8.28 m de altura
```

Os três casos chegam à linha. Mas compare a rolagem: o regulador pensa em linha reta, e trinta vezes mais desvio pede quase trinta vezes mais inclinação. A 55° de asa, a sustentação aponta para o lado e o avião afunda 8 metros. O modelo linear não avisou.

Compare 10 m com 30 m. Depois limite o quanto o piloto enxerga.

<cena-3d nome="voltar-para-a-rota"></cena-3d>

![O avião começa um metro a leste e corrige o desvio com aileron e leme.](/midia/p57.png)

[Vídeo 2D · Voltar à linha de referência](/midia/p57.mp4) · bloco 57 do pacote, com a numeração de uma edição anterior.

**Experimento.** Aumente o peso do desvio de 0,02 para 0,5. Com 10 m de erro, a rolagem sobe ou desce? E não se assuste no caso de 30 m: o programa para com a mensagem "Fora do modelo de voo". A pressa derrubou o avião para fora da faixa em que o modelo vale.

<details>

<summary>O que aconteceu aqui</summary>

Sobe, e muito: de 20,3° para 51,6°. A perda de altura vai de 0,92 para 7,24 m. O avião até passa um metro do outro lado antes de assentar. Você pagou caro por uma pressa que nem encurtou a viagem.

</details>

## Mirar um ponto à frente

Para desvios grandes, navegue em vez de regular. Em vez de olhar para o ponto mais próximo da linha, mire um ponto a uma distância $d_a$ à frente. Com $e$ o desvio, positivo à direita, e $\chi_s$ a direção do trecho:

$$
\chi_{ref}=\chi_s-\arctan\frac{e}{d_a}
$$

Longe da linha, o arco tangente satura e o avião vem a quase 90°, nunca mais que isso. Perto, ele chega de mansinho. Com $e=30$ m e $d_a=60$ m, a correção é de 27°. Aumentar $d_a$ suaviza a chegada.

Para achar $e$, projete a posição na perpendicular do trecho, de $a$ até $b$. Troque de trecho pelo avanço ao longo da reta, e nunca volte a um ponto já ultrapassado.

### Nariz e trajetória são coisas diferentes

Com vento lateral, o avião anda de caranguejo: o nariz aponta para um lado e ele vai para outro. O **rumo** $\psi$ é do nariz. O **curso** $\chi$ é do caminho sobre o chão. Quem navega controla o curso.

### Quanto inclinar

Já fizemos essa conta em [Equilíbrio de voo](/voo/asa-equilibrio/). Relembrando: numa curva nivelada, a sustentação $L$ faz dois serviços: $L\cos\phi=mg$ segura o peso e $L\,\text{sen}\,\phi=mV^2/R$ faz a curva. Divida uma pela outra:

$$
\tan\phi=\frac{V^2}{gR}
$$

A 14 m/s, um raio de 40 m pede 26,5°. E a asa precisa de $1/\cos\phi$ vezes o peso, 12% a mais. Curva sem sustentação extra é curva descendo.

![Vista espacial de uma curva coordenada. A cena mostra a geometria de uma curva, não a trajetória do ensaio.](/midia/t57.png)

[Vídeo 3D · Curva coordenada](/midia/t57.mp4)

## Altura e velocidade brigam pelo mesmo dinheiro

Puxe o nariz e o avião sobe, mas perde velocidade. Acelere e, sem mexer no nariz, ele também sobe. Controlar as duas coisas em separado dá briga. A saída é pensar em energia por quilo:

$$
E_t=gh+\tfrac12V^2\quad\text{(total)},\qquad E_b=gh-\tfrac12V^2\quad\text{(balanço)}
$$

Com empuxo $T$, arrasto $D$ e ângulo de subida $\gamma$, use $\dot h=V\,\text{sen}\,\gamma$ e $\dot V=(T-D)/m-g\,\text{sen}\,\gamma$:

$$
\dot E_t=\frac{V(T-D)}{m},\qquad \dot E_b=2gV\,\text{sen}\,\gamma-\dot E_t
$$

Leia a primeira: só o motor (e o arrasto) mexe no saldo total. A segunda diz que o nariz decide se o dinheiro vai para altura ou velocidade. **Motor cuida do total; nariz cuida da divisão.** Esse esquema se chama TECS, e é usado em pilotos automáticos reais, como o [PX4](https://docs.px4.io/main/en/config_fw/position_tuning_guide_fixedwing). A função `energia`, em `extras.py`, testa as duas identidades num modelo de ponto material.

## A missão em fases

Corrida, rotação, subida, cruzeiro, aproximação e arredondamento são modos diferentes, cada um com critério escrito de entrada e de saída. Inclua a saída de emergência: se a aproximação sair dos limites, arremeta. As primeiras e as últimas fases estão em [Decolagem, aproximação e pouso](/voo/pouso/).

## Onde isso falha

Os ganhos são deste avião didático, nesta velocidade. O controle dos ailerons depende da pressão do ar, que cresce com $V^2$: a 10 m/s, os mesmos ganhos agem com metade da força que têm a 14.

## Treino rápido

1. O nariz aponta para o norte e o avião está 1 m à direita da rota. Segurar o rumo resolve?
2. Por que o avião perde altura em uma curva muito inclinada?
3. Qual a diferença entre rumo e curso?
4. Longe da rota, quanto o arco tangente deixa o avião virar?
5. No TECS, quem cuida da energia total? E da divisão?

<details>

<summary>Respostas do treino</summary>

1. Não. Ele segue paralelo à rota, 1 m ao lado, para sempre.
2. Porque a sustentação tomba para o lado e sobra menos para segurar o peso.
3. Rumo é para onde aponta o nariz. Curso é para onde o avião anda no chão.
4. No máximo 90°.
5. O motor cuida do total, e o nariz da divisão entre altura e velocidade.

</details>

## Exercícios

**1.** Com $d_a=50$ m e desvio de 20 m à direita de uma rota para o norte, qual o curso pedido?

<details>

<summary>Resposta 1</summary>

−arctan(0,4) ≈ −21,8°, ou seja, 21,8° para o oeste do norte.

</details>

**2.** Com V = 14 m/s, m = 2 kg e arrasto de 2,6 N, que empuxo dá uma taxa de energia de 7 m²/s³? Quanto ele sobe por segundo, mantendo a velocidade?

<details>

<summary>Resposta 2</summary>

T = 2,6 + 2 × 7/14 = 3,6 N. Com V constante, toda a energia vira altura: 7/9,81 ≈ 0,71 m/s.

</details>

**3.** Que limite de inclinação evita gastar mais de 10% de sustentação extra?

<details>

<summary>Resposta 3</summary>

1/cos φ ≤ 1,1 dá cos φ ≥ 0,909, ou φ ≤ 24,6°.

</details>

**4.** Limite o desvio que entra no regulador a ±8 m e refaça o caso de 30 m. O que muda?

<details>

<summary>Resposta 4</summary>

O regulador passa a enxergar no máximo 8 m. Na simulação, a rolagem máxima cai de 55,3° para 16,5° e a perda de altura, de 8,28 para 0,77 m. Aos 20 s o avião já está na linha do mesmo jeito. É a mesma ideia do arco tangente, em versão tosca.

</details>

**Próximo:** [V15 · Projeto · Piloto automático no JSBSim](/voo/projeto-asa-fixa/)
