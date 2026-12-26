---
title: "V18 · Projeto · VTOL que faz curva: monte o avião"
description: "A 13 m/s, a hélice empurra para a frente e os rotores puxam para cima. Agora vire à direita. Com que força? Não existe nenhum motor apontado para o lado."
---

A 13 m/s, a hélice empurra para a frente e os rotores puxam para cima. Agora vire à direita. Com que força? Não existe nenhum motor apontado para o lado.

No capítulo anterior a gente olhava o VTOL de lado, e virar nem existia. Este projeto tem duas etapas. Aqui você monta o avião em três dimensões, peça por peça, e testa cada uma antes de confiar nela. No [próximo](/voo/projeto-vtol-piloto/), ensina o avião a voar sozinho.

**Antes de começar:** [VTOL: transição e voo longitudinal](/voo/vtol/), [rotações em 3D](/bracos/rotacoes-3d/), [corpo rígido](/bracos/corpo-rigido/) e a mistura de motores, de [Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/).

## Virar é inclinar

A saída para a pergunta lá de cima é inclinar o avião inteiro. A força que o segura inclina junto, e um pedaço dela passa a apontar para o lado.

Faça a conta com 10° e uma força igual ao peso, 19,62 N:

- para o lado: $19{,}62\,\text{sen}\,10^\circ=3{,}41$ N. Dividido por 2 kg, 1,70 m/s² para a direita. **É a curva.**
- para cima: $19{,}62\cos10^\circ=19{,}32$ N. Faltam 0,30 N para segurar o peso. **É o preço.**

O avião vira e desce. Para não descer, a força precisa crescer até $19{,}62/\cos10^\circ=19{,}92$ N, só 1,5% a mais. Em 45° já seriam 41%.

<cena-3d nome="curva-rouba-altura"></cena-3d>

Guarde isto, porque é o projeto inteiro em uma frase: **em três dimensões, mexer em uma coisa mexe nas outras.**

## Para que lado é positivo?

Metade dos bugs de avião é sinal trocado. Combine antes:

| Eixo | No mundo | No corpo do avião |
| --- | --- | --- |
| 1º | norte | nariz |
| 2º | leste | asa direita |
| 3º | **baixo** | **barriga** |

A aviação chama isso de **NED**, de *north, east, down*. O terceiro eixo aponta para baixo, então subir 2 m é andar $-2$, e a gravidade é positiva. O capítulo anterior usava altura para cima: cuidado ao comparar.

Os giros têm nome: **rolagem** (asa direita desce), **arfagem** (nariz sobe) e **guinada** (nariz vai para a direita). Todos positivos nesse sentido.

A orientação do avião é uma rotação $R$, que pega um vetor escrito no corpo e o escreve no mundo. Os rotores, por exemplo, empurram sempre para o lado contrário da barriga: no corpo, a força deles é $(0,0,-T)$. No mundo, é $R\,(0,0,-T)$, e aponta para onde o avião estiver inclinado.

## Peça 1: o corpo

O corpo só sabe responder a força e a momento, que é a força de girar. São duas equações, e você já conhece as duas.

**Andar.** Some as forças, gire para o mundo, ponha a gravidade:

$$
m\,\dot{\mathbf v}=R\,\mathbf F+m\begin{bmatrix}0\\0\\g\end{bmatrix}
$$

$\mathbf v$ é a velocidade no mundo e $\mathbf F$ é a soma das forças escrita no corpo. A gravidade entra uma vez só. Parece bobo avisar, mas espere até o segundo simulador.

**Girar.** Momento é inércia vezes aceleração do giro, mais um termo que só aparece em três dimensões:

$$
J\dot\omega+\omega\times J\omega=\mathbf M
$$

$\omega$ junta as três taxas de giro, em rad/s, e $J$ junta as três inércias: 0,18, 0,32 e 0,43 kg·m². O termo do meio, com o produto vetorial, vem do [corpo rígido](/bracos/corpo-rigido/). Ele diz que, girando em dois eixos ao mesmo tempo, o terceiro começa a girar sozinho.

Crie uma pasta nova para este projeto. O arquivo daqui também se chama `aviao.py`, mas é outro avião: se você salvar por cima do que fez no [V10](/voo/asa-comandos/), os programas do V11 ao V13 param de rodar.

Ele vai guardar as três peças. Esta é a primeira:

```python
"""O avião: corpo, motores e ar. Eixos norte, leste e baixo; unidades SI."""
import numpy as np
from scipy.spatial.transform import Rotation

MASSA, G = 2.0, 9.81                            # kg, m/s²
INERCIA = np.array([0.18, 0.32, 0.43])          # kg·m², nos eixos do nariz, da asa direita e de baixo
BAIXO = np.array([0.0, 0.0, 1.0])

class Corpo:
    """Um corpo rígido solto no espaço. Só sabe de força, momento e gravidade."""
    def __init__(self):
        self.posicao, self.velocidade, self.giro = np.zeros(3), np.zeros(3), np.zeros(3)
        self.atitude = Rotation.identity()      # leva um vetor do corpo para o mundo

    def ler(self):
        return self.posicao, self.velocidade, self.atitude, self.giro

    def passo(self, forca, momento, dt):
        """forca (N) e momento (N·m) nos eixos do corpo. A gravidade entra aqui, e só aqui."""
        aceleracao_angular = lambda w: (momento - np.cross(w, INERCIA * w)) / INERCIA
        giro_meio = self.giro + dt / 2 * aceleracao_angular(self.giro)
        atitude_meio = self.atitude * Rotation.from_rotvec(dt / 2 * giro_meio)
        aceleracao = G * BAIXO + atitude_meio.apply(forca) / MASSA
        self.posicao = self.posicao + dt * self.velocidade + dt**2 / 2 * aceleracao
        self.velocidade = self.velocidade + dt * aceleracao
        self.atitude = self.atitude * Rotation.from_rotvec(dt * giro_meio)
        self.giro = self.giro + dt * aceleracao_angular(giro_meio)
```

A orientação avança por composição: a rotação de agora vezes um girinho. Assim ela continua sendo uma rotação, mesmo depois de nove mil passos.

### Confira antes de seguir

Três perguntas de que você já sabe a resposta. Se o programa errar uma, o erro está nestas vinte linhas, e não em um piloto que ainda nem existe.

```python
import numpy as np
from scipy.spatial.transform import Rotation
from aviao import Corpo

def soltar(forca, momento, passos, inclinado=0):
    corpo = Corpo()
    corpo.atitude = Rotation.from_euler("x", inclinado, degrees=True)
    for _ in range(passos):
        corpo.passo(np.array([0, 0, -forca]), np.array(momento), 0.005)
    return corpo

print("pairado, 1 s, velocidade:      ", soltar(19.62, [0, 0, 0], 200).velocidade.round(3) + 0.0)
print("inclinado 10°, 1 s, velocidade:", soltar(19.62, [0, 0, 0], 200, 10).velocidade.round(3) + 0.0)
print("0,01 N·m de rolagem por 0,25 s:", soltar(19.62, [0.01, 0, 0], 50).giro.round(4) + 0.0)
```

```text
pairado, 1 s, velocidade:       [0. 0. 0.]
inclinado 10°, 1 s, velocidade: [0.    1.703 0.149]
0,01 N·m de rolagem por 0,25 s: [0.0139 0.     0.    ]
```

1. **Pairado:** força igual ao peso, não sai do lugar.
2. **Inclinado 10°:** 1,70 m/s para leste e 0,15 para baixo, a conta da mão. Compare com $0{,}30/2=0{,}15$ m/s².
3. **Empurrãozinho:** $0{,}01\times0{,}25/0{,}18=0{,}0139$ rad/s. Confere.

É o equivalente a testar a direção do volante com o carro parado.

## Peça 2: os motores

São quatro rotores para cima. O piloto não pensa em rotor: ele pede uma sustentação e três momentos. Alguém precisa traduzir.

Cada rotor empurra e, por estar longe do centro, também gira:

- os da **direita**, empurrando mais, levantam a asa direita: rolagem negativa;
- os da **frente**, empurrando mais, levantam o nariz: arfagem positiva;
- na **guinada**, quem trabalha é a reação do ar nas hélices. É fraca: cada newton rende só 0,035 N·m, contra 0,32 na rolagem.

Junte tudo em uma matriz. Cada coluna é um rotor, na ordem dianteiro direito, traseiro direito, traseiro esquerdo, dianteiro esquerdo:

$$
\begin{bmatrix}T\\M_x\\M_y\\M_z\end{bmatrix}=
\begin{bmatrix}1&1&1&1\\-0{,}32&-0{,}32&0{,}32&0{,}32\\0{,}36&-0{,}36&-0{,}36&0{,}36\\0{,}035&-0{,}035&0{,}035&-0{,}035\end{bmatrix}
\begin{bmatrix}f_1\\f_2\\f_3\\f_4\end{bmatrix}
$$

Traduzir é resolver esse sistema. **Na mão:** para rolar com 0,32 N·m sem mudar a sustentação, tire $\delta$ dos dois da direita e dê aos dois da esquerda. O momento é $4\times0{,}32\,\delta=0{,}32$, então $\delta=0{,}25$ N.

Cole no `aviao.py`, embaixo do corpo:

```python
# Rotores: dianteiro direito, traseiro direito, traseiro esquerdo, dianteiro esquerdo
FRENTE = np.array([0.36, -0.36, -0.36, 0.36])   # m
DIREITA = np.array([0.32, 0.32, -0.32, -0.32])  # m
REACAO = 0.035 * np.array([1, -1, 1, -1])       # N·m de guinada por newton
MISTURA = np.array([np.ones(4), -DIREITA, FRENTE, REACAO])
TETO = 8.0                                      # N, o máximo de cada rotor

def repartir(tracao, momento):
    """Devolve a força que cada rotor deveria fazer e a que ele consegue."""
    ideal = np.linalg.solve(MISTURA, np.r_[tracao, momento])
    return ideal, np.clip(ideal, 0, TETO)
```

### O pedido que derruba

Cada rotor vai de 0 a 8 N. O que acontece quando a conta pede mais?

```python
import numpy as np
from aviao import MISTURA, TETO, repartir

def com_prioridade(tracao, momento):
    """Altura, rolagem e arfagem primeiro. A guinada fica com o que sobrar."""
    base = np.linalg.solve(MISTURA, [tracao, momento[0], momento[1], 0])
    extra = np.linalg.solve(MISTURA, [0, 0, 0, momento[2]])
    cabe = 1.0
    for b, e in zip(base, extra):
        if e > 0:
            cabe = min(cabe, (TETO - b) / e)
        elif e < 0:
            cabe = min(cabe, b / -e)
    return base + max(0, cabe) * extra

for nome, momento in (("pairar", [0, 0, 0]), ("rolar 0,32", [0.32, 0, 0]), ("guinar 0,80", [0, 0, 0.8])):
    ideal, cortado = repartir(19.62, momento)
    print(f"{nome}: pede {ideal.round(3) + 0.0}, sai {cortado.round(3)}")
    print(f"    sustentação {cortado.sum():.2f} N, guinada {(MISTURA @ cortado)[3]:.2f} N·m")
certo = com_prioridade(19.62, [0, 0, 0.8])
print(f"guinar 0,80 com prioridade: sai {certo.round(3)}")
print(f"    sustentação {certo.sum():.2f} N, guinada {(MISTURA @ certo)[3]:.2f} N·m")
```

```text
pairar: pede [4.905 4.905 4.905 4.905], sai [4.905 4.905 4.905 4.905]
    sustentação 19.62 N, guinada 0.00 N·m
rolar 0,32: pede [4.655 4.655 5.155 5.155], sai [4.655 4.655 5.155 5.155]
    sustentação 19.62 N, guinada 0.00 N·m
guinar 0,80: pede [10.619 -0.809 10.619 -0.809], sai [8. 0. 8. 0.]
    sustentação 16.00 N, guinada 0.56 N·m
guinar 0,80 com prioridade: sai [8.   1.81 8.   1.81]
    sustentação 19.62 N, guinada 0.43 N·m
```

A linha do "guinar" é um acidente em câmera lenta. A conta pediu 10,6 N de dois rotores e força negativa dos outros. O corte deixou dois no máximo e dois parados. Saiu menos guinada que o pedido **e** 3,6 N a menos de sustentação. O avião cai porque você pediu para virar.

Com prioridade, a altura fica intacta e a guinada recebe o que sobrou, 0,43 N·m. É menos do que você queria, e o avião continua lá em cima para tentar de novo.

<cena-3d nome="quatro-rotores-repartem"></cena-3d>

A missão deste projeto é mansa e nunca chega ao limite, então o piloto usa o corte simples. Para muitos motores e muitas prioridades, a mesma ideia vira uma [programação quadrática](/controle/programacao-quadratica/).

![Atitude do veículo e forças individuais dos quatro rotores.](/midia/atitude.png)

[Vídeo 3D · Forças dos quatro rotores](/midia/atitude.mp4)

## Peça 3: o ar

A asa não sabe onde está o chão. Ela só sente o vento que bate nela. Então a primeira conta é descobrir esse vento:

1. pegue a velocidade do avião no mundo e **subtraia** a do vento;
2. gire o resultado para o corpo, com a rotação ao contrário, $R^{\mathsf T}$.

Saem três números, $(u,v,w)$: quanto de ar vem de frente, da direita e de baixo. Deles saem dois ângulos:

- **ataque** $\alpha$: o quanto o ar vem de baixo. É ele que faz a sustentação;
- **derrapagem** $\beta$: o quanto o ar vem de lado. O avião que derrapa é empurrado de volta.

As curvas de sustentação e de arrasto são as do [capítulo anterior](/voo/vtol/), com $Q=\tfrac12\rho SV^2$ em newtons. A novidade é a força lateral, $-0{,}55\,Q\beta$. Como o arrasto e a sustentação seguem o vento, e não o avião, eles precisam ser girados pelo ataque:

$$
\mathbf F_{ar}=\begin{bmatrix}L\,\text{sen}\,\alpha-D_a\cos\alpha\\-0{,}55\,Q\beta\\-L\cos\alpha-D_a\,\text{sen}\,\alpha\end{bmatrix}
$$

$L$ é a sustentação e $D_a$, o arrasto. Confira a terceira linha com $\alpha=0$: dá $-L$, para cima, como deve ser. Última peça do arquivo:

```python
def forca_do_ar(vento_no_corpo):
    """Força da asa e do corpo, nos eixos do corpo, e a pressão vezes a área, em N."""
    u, v, w = vento_no_corpo
    Q = 0.5 * 1.225 * 0.55 * (u**2 + v**2 + w**2)
    ataque = np.arctan2(w, max(0.5, u))
    derrapagem = np.arctan2(v, max(0.5, np.hypot(u, w)))
    CL = np.clip(0.25 + 4.8 * ataque, -0.8, 1.15)
    sustentacao, arrasto = Q * CL, Q * (0.045 + 0.065 * CL**2)
    s, c = np.sin(ataque), np.cos(ataque)
    return np.array([sustentacao * s - arrasto * c, -0.55 * Q * derrapagem, -sustentacao * c - arrasto * s]), Q
```

O `max(0.5, u)` evita ângulo maluco com o avião parado. A força continua certa, porque $Q$ usa a velocidade de verdade e vai a zero junto com ela.

### A asa não vai carregar tudo

Poderíamos usar o ataque que sustenta os 19,62 N. Mas lembre dos nove metros do capítulo anterior: com os rotores em zero, não sobra ninguém para corrigir para baixo.

Desta vez a asa leva **80%** do peso e os rotores ficam com os outros 20%, girando, prontos para dar mais ou menos. A 13 m/s, $Q=56{,}9$ N. Precisamos de $C_L=0{,}8\times19{,}62/56{,}9=0{,}276$, e daí $\alpha=(0{,}276-0{,}25)/4{,}8=0{,}0054$ rad. Um terço de grau.

## Solte o avião montado

Tudo ligado, a 13 m/s, com cada força no valor que equilibra. Não há piloto nenhum. Em um dos voos, um esbarrão de 0,01 N·m por um quarto de segundo, no começo:

```python
import numpy as np
from scipy.spatial.transform import Rotation
from aviao import G, MASSA, Corpo, forca_do_ar

for nome, esbarrao in (("sem esbarrão", 0.0), ("com esbarrão", 0.01)):
    corpo = Corpo()
    corpo.velocidade, corpo.atitude = np.array([13.0, 0, 0]), Rotation.from_euler("y", 0.0054)
    ar, _ = forca_do_ar(corpo.atitude.inv().apply(corpo.velocidade))
    motores = np.array([-ar[0], 0, -(MASSA * G + ar[2])])           # hélice cobre o arrasto, rotores cobrem o que falta do peso
    for k in range(2000):
        ar, _ = forca_do_ar(corpo.atitude.inv().apply(corpo.velocidade))
        corpo.passo(ar + motores, np.array([esbarrao if k < 50 else 0, 0, 0]), 0.005)
    norte, leste, baixo = corpo.posicao
    rolagem = np.degrees(corpo.atitude.as_euler("xyz")[0])
    print(f"{nome}, 10 s: {leste:.2f} m à direita, {baixo:.2f} m abaixo, inclinado {rolagem:.1f}°")
```

```text
sem esbarrão, 10 s: 0.00 m à direita, 0.15 m abaixo, inclinado 0.0°
com esbarrão, 10 s: 4.64 m à direita, 0.56 m abaixo, inclinado 7.9°
```

Um toque que você mal sentiria na mão. O avião começou a rolar devagar e ninguém o parou. A cada segundo está mais inclinado, mais para a direita e mais baixo. É a conta dos 10° acontecendo sozinha.

O avião está pronto e certo. Falta quem o pilote.

## Onde isso falha

- **Não há estol.** A sustentação só para de crescer. Um avião de verdade perde a asa de uma vez.
- **O ar dos rotores não toca a asa.** Na vida real toca, e bagunça os dois.
- **O ar não faz momento.** No nosso modelo, derrapar não gira o avião. Em um de verdade, a cauda faz o nariz voltar para o vento.
- **Nenhum avião foi medido.** As curvas são plausíveis, e só. Para um veículo de verdade, faltam dados de túnel de vento.

## Treino rápido

1. O avião está em $(100,\,-20,\,-30)$ m, em norte, leste e baixo. Onde ele está, em português?
2. Inclinado 20°, que força segura o peso de 19,62 N?
3. Quais rotores empurram mais para levantar o nariz?
4. O avião vai para o norte a 13 m/s, com vento de 1 m/s **para** leste. De que lado o ar bate nele?
5. Por que a asa carrega só 80% do peso?

<details>
<summary>Respostas do treino</summary>

1. 100 m ao norte, 20 m a oeste e 30 m acima do ponto de partida
2. $19{,}62/\cos20^\circ=20{,}88$ N, uns 6% a mais
3. Os dois da frente
4. Do esquerdo: o vento vem do oeste, que é a esquerda de quem vai para o norte
5. Para os rotores ficarem girando e poderem corrigir para cima e para baixo

</details>

## Exercícios

**1.** Com o nariz para o leste e as asas niveladas, uma força de 4 N age no eixo do nariz. Para onde vai a aceleração, e de quanto?

<details>
<summary>Resposta 1</summary>

O nariz aponta para o leste, então a força no mundo é $(0,4,0)$ N. Dividindo por 2 kg: 2 m/s² para leste.

</details>

**2.** Sem momento nenhum, o avião gira com 0,5 rad/s de arfagem e 0,4 de guinada. Qual é a aceleração de rolagem? Use $\dot p=\big(M_x+(J_y-J_z)\,q\,r\big)/J_x$, a primeira linha da equação do giro.

<details>
<summary>Resposta 2</summary>

$(0{,}32-0{,}43)\times0{,}5\times0{,}4/0{,}18=-0{,}122$ rad/s². Ele começa a rolar sem ninguém pedir.

</details>

**3.** Ache à mão a maior guinada que os rotores conseguem dar mantendo os 19,62 N.

<details>
<summary>Resposta 3</summary>

O par que cresce para em 8 N cada. O outro completa a soma: $(19{,}62-16)/2=1{,}81$ N cada. Guinada: $0{,}035\times(16-3{,}62)=0{,}433$ N·m. É o que `com_prioridade` achou.

</details>

**4.** Na `forca_do_ar`, um colega esqueceu de subtrair o vento. Em que situação o erro não aparece? Em qual aparece mais?

<details>
<summary>Resposta 4</summary>

Sem vento, o programa dele dá tudo certo, e é por isso que o erro sobrevive aos primeiros testes. Aparece mais no pairado com vento: o avião está parado, o programa dele diz que não há força do ar, e na verdade ele está sendo empurrado.

</details>

**Próximo:** [V19 · Projeto · VTOL que faz curva: ensine a voar](/voo/projeto-vtol-piloto/)
