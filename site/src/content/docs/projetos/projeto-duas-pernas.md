---
title: "10.4 · Projeto · Duas pernas com rodas"
description: "Um robô de duas rodas está inclinado 4 graus. Você pede que ele se levante 8 cm. Ele precisa se equilibrar e crescer ao mesmo tempo, e as duas coisas usam o mesmo…"
---

Um robô de duas rodas está inclinado 4 graus. Você pede que ele se levante 8 cm. Ele precisa se equilibrar e crescer ao mesmo tempo, e as duas coisas usam o mesmo chão. O que acaba primeiro: o motor, o equilíbrio ou o atrito?

O projeto tem três níveis. Primeiro, um modelo plano que você controla por inteiro. Depois, a carga dividida entre dois lados. Por fim, um corpo livre em 3D no MuJoCo.

**Antes de começar:** [LQR: escolher ganhos por custo](/controle/lqr/), [Vínculos, reações e forças de contato](/bracos/vinculos/) e [Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/).

![Duas pernas telescópicas com rodas](/midia/d18.png)

*As duas pernas se movem juntas. A separação lateral só mostra a simetria. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Multicorpos, a partir de 02:00](/midia/hd-02-multicorpos.mp4)

## Nível 1 · Equilibrar e levantar

Visto de lado, com as pernas simétricas, o robô vira um pêndulo de comprimento variável. As rodas somam 3 kg, o corpo tem 2 kg e fica a uma distância $L$ do eixo. São seis estados: posição, inclinação $\theta$, comprimento e as três velocidades.

Há dois comandos, e cada um tem sua tarefa:

* **Tração** $F$, no chão, cuida do equilíbrio. Os ganhos vêm do LQR, com o modelo linearizado e a perna travada em 0,5 m: $F=-Kx$.
* **Força axial** $U$, ao longo da perna, cuida da altura: $U=mg+k(L_r-L)-b\dot L$. O primeiro termo segura o peso. Os outros são uma mola e um amortecedor virtuais.

A altura pedida sobe de 0,50 para 0,58 m entre 2 e 3 s. A normal total é $N=3g+U\cos\theta$, e a tração precisa caber no atrito. A margem é $\mu N-|F|$, com μ = 0,6.

Dá para prever a folga à mão. A 4° (0,07 rad), o ganho de 124,7 N/rad pede 8,7 N. O peso é 49 N, e o atrito fornece 29,4 N. Sobram perto de 20,7 N, ou 10,3 N por roda.

```python
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve_continuous_are

g = 9.81
corpo, rodas = 2.0, 3.0                          # massas (kg)

def modelo(estado, tracao, axial):
    x, a, v, w, L, dL = estado
    c, s = np.cos(a), np.sin(a)
    H = np.array([[corpo + rodas, corpo * L * c, corpo * s],
                  [c, L, 0],
                  [s, 0, 1]])
    lado_direito = [tracao + corpo * (L * s * w**2 - 2 * dL * c * w),
                    g * s - 2 * dL * w,
                    axial / corpo - g * c + L * w**2]
    ax, aa, aL = np.linalg.solve(H, lado_direito)
    return np.array([v, w, ax, aa, dL, aL])

def derivar(f, x, passo=1e-6):
    colunas = [(f(x + d) - f(x - d)) / (2 * passo) for d in np.eye(len(x)) * passo]
    return np.column_stack(colunas)

def perna_travada(y, tracao):
    return modelo(np.r_[y, 0.5, 0.0], tracao[0], corpo * g)[:4]

A = derivar(lambda y: perna_travada(y, [0.0]), np.zeros(4))
B = derivar(lambda u: perna_travada(np.zeros(4), u), np.zeros(1))
S = solve_continuous_are(A, B, np.diag([12, 95, 8, 6]), np.eye(1))
K = B.T @ S
print("ganhos:", K.round(2))

def comando(t, estado):
    referencia = 0.5 + 0.04 * (1 - np.cos(np.pi * np.clip(t - 2, 0, 1)))
    tracao = np.clip((-K @ estado[:4]).item(), -20, 20)
    axial = corpo * g + 160 * (referencia - estado[4]) - 30 * estado[5]
    return tracao, axial

def malha(t, estado):
    return modelo(estado, *comando(t, estado))

tempo = np.linspace(0, 10, 501)
inicio = [0, 0.07, 0, 0, 0.5, 0]                 # inclinado 4 graus
sim = solve_ivp(malha, [0, 10], inicio, t_eval=tempo, rtol=1e-9, atol=1e-10)
tracao, axial = np.array([comando(t, e) for t, e in zip(sim.t, sim.y.T)]).T
normal = rodas * g + axial * np.cos(sim.y[1])
margem = 0.6 * normal - abs(tracao)
print("inclinação final:", round(np.degrees(sim.y[1, -1]), 5), "graus")
print("altura final:", round(sim.y[4, -1] * np.cos(sim.y[1, -1]), 4), "m")
print("menor normal:", round(normal.min(), 2), "N, menor margem por roda:", round(margem.min() / 2, 2), "N")
```

```text
ganhos: [[  -3.46 -124.72   -7.84  -23.33]]
inclinação final: -0.00196 graus
altura final: 0.58 m
menor normal: 48.42 N, menor margem por roda: 10.34 N
```

A menor margem apareceu no **instante zero**, por causa da inclinação. Levantar custou pouco: a normal só caiu de 49,05 para 48,42 N, na hora de frear a subida. E pedir a subida em 0,1 s quase não muda isso: a normal mínima vai a 46,92 N. A mola virtual é macia, 160 N/m, e com 8 cm de diferença ela pede só 12,8 N a mais. A perna sobe no ritmo da mola, não no do pedido.

Quer ver o chão sentir? Endureça a mola para 3000 N/m, com amortecimento de 150 N·s/m. Agora a perna obedece, o corpo sai lançado, e na freada a normal cai para 24,3 N, metade do peso. A margem mínima passa a acontecer ali, com 7,2 N por roda.

<cena-3d nome="levantar-no-atrito"></cena-3d>

![Comprimento da perna e margem de atrito](/midia/d19.png)

*A altura pedida vai de 50 para 58 cm. A margem vale para cada roda, com carga simétrica. A numeração na imagem é de uma edição anterior.*

Os ganhos foram calculados para a perna de 0,5 m e funcionaram até 0,58 m. Isso é um teste, não uma garantia para qualquer altura.

### Um pulinho no papel

E se a impulsão tirar as rodas do chão? Com o robô inteiro (os 5 kg) subindo a 1,2 m/s, o voo dura $2v/g=0{,}245$ s. Na volta, sem quicar, os 5 kg perdem 1,2 m/s: impulso de 6 N·s, ou 3 por roda. No ar, a tração não faz nada. O controlador precisa saber disso, ou vai girar as rodas loucamente e pousar patinando.

## Nível 2 · Quando a carga não é dividida ao meio

Agora olhe de frente. É o mesmo robô do [10.3](/projetos/projeto-equilibrio/), de 10 kg: tronco de 8 kg e, de cada lado, uma guia e uma roda de 0,5 kg cada. As rodas ficam separadas por $d=0{,}5$ m.

![Tronco ligado a duas rodas por guias telescópicas](/midia/t42.png)

▶ [Animação 3D das duas pernas, 8 s](/midia/t42.mp4)

Se o centro de massa estiver deslocado $y$ para a esquerda, a soma das normais é $mg$ e o equilíbrio de momentos dá

$$
N_{\text{esq}}=mg\left(\tfrac12+\tfrac yd\right),\qquad N_{\text{dir}}=mg\left(\tfrac12-\tfrac yd\right)
$$

```python
massa, bitola, g = 10.0, 0.5, 9.81
for y in [0.0, 0.1, 0.25, 0.3]:                  # centro de massa, para a esquerda (m)
    esquerda = massa * g * (0.5 + y / bitola)
    direita = massa * g * (0.5 - y / bitola)
    print(f"y = {y:.2f} m   esquerda {esquerda:6.2f} N   direita {direita:6.2f} N   possível: {direita >= 0}")
```

```text
y = 0.00 m   esquerda  49.05 N   direita  49.05 N   possível: True
y = 0.10 m   esquerda  68.67 N   direita  29.43 N   possível: True
y = 0.25 m   esquerda  98.10 N   direita   0.00 N   possível: True
y = 0.30 m   esquerda 107.91 N   direita  -9.81 N   possível: False
```

![Transferência de carga entre as rodas](/midia/p42.png)

▶ [Animação 2D da transferência de carga, 8 s](/midia/p42.mp4)

Com 0,30 m, o chão teria de puxar a roda direita. Ele não puxa, e o robô começa a tombar. Repare também em uma pegadinha: cada roda sente 49,05 N, mas cada **guia** só sustenta metade do tronco, $8\times9{,}81/2=39{,}24$ N. O resto é peso da guia e da roda. É 39,24 que você manda para o motor.

### Solte o corpo no espaço

O tronco agora flutua livre. A posição usa 11 números: três de lugar, quatro do quatérnio e dois por perna (extensão e giro). As velocidades são 10, porque uma rotação tem só três taxas independentes. Se cada extensão para baixo é $\ell_i$, o centro da roda fica em $p+Rb_i$, com $b_i=(0,\pm d/2,-(L_0+\ell_i))$, e a velocidade é

$$
\dot p_i=\dot p+\omega\times Rb_i-Re_z\dot\ell_i
$$

Três parcelas: o tronco anda, o tronco gira, a perna estica. Os quatro motores não empurram o tronco direto. Tudo chega a ele pelas pernas e pelo chão, tema de [Base flutuante e subatuação](/aprofundamentos/multicorpos/).

O arquivo `pernas.py`, dentro de [Robotica-38-45.zip](/midia/robotica-38-45.zip), assenta o robô por 0,4 s e depois soma 2 N em uma guia e tira 2 N da outra durante 80 ms. As guias têm mola de 2000 N/m e amortecimento de 30 N·s/m.

```python
from pernas import ensaio

for diferenca in [0.0, 2.0]:
    extensoes, contatos, A, B = ensaio(diferenca)
    print(f"diferença {diferenca} N -> extensões {(1000 * extensoes).round(3)} mm, contatos {contatos}")
print("A:", A.shape, " B:", B.shape)
```

```text
diferença 0.0 N -> extensões [-0.073 -0.073] mm, contatos 4
diferença 2.0 N -> extensões [ 0.188 -0.336] mm, contatos 4
A: (20, 20)  B: (20, 4)
```

Sem diferença, as duas pernas concordam. Com ela, uma estica e a outra encolhe. Os quatro contatos são pontos, não rodas: cada cilindro toca em dois. Para saber se uma roda saiu do chão, some as normais dos pontos dela.

$A$ e $B$ são a linearização **discreta**, de um passo do simulador, com 20 estados: 10 de posição (a rotação conta como três) e 10 de velocidade. Não use em fórmula de tempo contínuo. E não a use quando uma roda perder contato, porque ali a física muda de regra.

## Nível 3 · O robô completo, com empurrão

O último ensaio tem quadris que giram, pernas que esticam e rodas independentes: 12 velocidades. A referência de extensão sobe 8 cm entre 0,5 e 2 s. Uma parte da força axial é comum às duas pernas e segura o peso. Outra é oposta e corrige o tombo lateral. As rodas cuidam do pitch. Em 2,2 s, alguém empurra o tronco por 50 ms.

![Extensão das pernas em apoio duplo](/midia/experimento-5.png)

▶ [Vídeo · Movimento, a partir de 01:00](/midia/movimento.mp4)

Extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e rode na pasta de `veiculos.py`. A instalação está em [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

```python
import numpy as np
from veiculos import pernas

for forca in [0.0, 3.0]:
    ensaio = pernas(forca)
    pico = np.degrees(abs(ensaio[:, 5]).max())
    print(f"empurrão {forca} N   altura {ensaio[-1, 3]:.4f} m   pico de pitch {pico:.3f} graus   x final {ensaio[-1, 1]:.4f} m")
```

```text
empurrão 0.0 N   altura 0.5599 m   pico de pitch 0.000 graus   x final 0.0000 m
empurrão 3.0 N   altura 0.5599 m   pico de pitch 0.223 graus   x final 0.0356 m
```

![Resultados numéricos da extensão em apoio duplo](/midia/ensaio-2.png)

A altura voltou, o equilíbrio também, mas o robô ainda está a 3,6 cm de onde começou. Ficar em pé e ficar no lugar são metas diferentes. E o empurrão de 3 N é suave: teste valores maiores antes de confiar.

**Experimente:** no nível 1, reduza μ até a margem ficar negativa. O modelo continua equilibrado mesmo assim. Por quê?

<details>

<summary>O que aconteceu aqui</summary>

Porque o modelo não sabe escorregar. Ele supõe que a roda rola sem deslizar e, por fora, calcula se o chão aguentaria. Margem negativa quer dizer: "no robô de verdade, essa conta não vale mais".

</details>

## Onde isso falha

O modelo plano não conhece rolagem, assimetria nem perda de contato. Ele calcula a margem de atrito, mas não escorrega quando ela acaba. E provar que o modelo linear é estável não prova nada sobre o robô em 3D. No R180, os mesmos temas voltam com pernas articuladas em [Pernas articuladas e quatro barras](/r180/pernas/), e com uma política treinada em [Uma rede para rodas e pernas](/rl/rede-unica/).

## Treino rápido

1. Quem cuida do equilíbrio e quem cuida da altura?
2. Quando a margem de atrito foi menor: na subida ou na largada?
3. Pedir a subida dez vezes mais rápido alivia muito o chão?
4. A conta deu normal negativa em uma roda. O que isso quer dizer?
5. Com as rodas no ar, para que serve a tração?

<details>

<summary>Respostas do treino</summary>

1. A tração no chão equilibra. A força ao longo da perna levanta.
2. Na largada, por causa da inclinação de 4°.
3. Não com mola macia. Quem manda no ritmo é a rigidez.
4. Que o chão teria de puxar. Ele não puxa, e o robô tomba.
5. Para nada. Só faz a roda disparar.

</details>

## Entregue

**1.** Os gráficos de inclinação, normal e margem do nível 1. Explique quando a divisão igual entre as rodas deixa de valer.

**2.** A menor μ que mantém margem positiva no nível 1, com a conta à mão.

**3.** As normais do nível 2 com bitola de 0,4 m e centro 0,1 m para a esquerda.

**4.** Se cada motor de roda ganhar um estado de corrente, qual será o tamanho de A e B?

<details>
<summary>Resposta 1</summary>

A menor margem está em t = 0. A divisão igual deixa de valer quando o centro de massa sai do meio, em curvas, em piso inclinado de lado ou com atrito diferente em cada roda.

</details>

<details>
<summary>Resposta 2</summary>

No início, |F| = 124,72 × 0,07 = 8,73 N e N ≈ 49,0 N. Então μ ≈ 0,178. O modelo continua equilibrado abaixo disso porque ele não simula o escorregamento: a tração é aplicada como se o piso aguentasse.

</details>

<details>
<summary>Resposta 3</summary>

Esquerda: 98,1 × 0,75 = 73,6 N. Direita: 24,5 N. Bitola menor transfere mais carga para o mesmo deslocamento.

</details>

<details>
<summary>Resposta 4</summary>

São 22 estados e os mesmos quatro comandos: A 22 × 22 e B 22 × 4. O torque deixa de seguir o comando na hora, e a linearização precisa ser refeita com a dinâmica elétrica.

</details>

**Material para baixar:** [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e [Robotica-38-45.zip](/midia/robotica-38-45.zip).

**Próximo:** [10.5 · Projeto · Perna e roda motriz](/projetos/projeto-integrado/)
