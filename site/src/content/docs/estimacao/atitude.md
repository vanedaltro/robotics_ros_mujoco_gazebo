---
title: "6.8 · Estimação de atitude"
description: "Deixe um drone parado em cima da mesa e integre o giroscópio dele. Em meio minuto o programa jura que o drone girou 17 graus. Ele não se mexeu. O sensor tem um viés…"
---

Deixe um drone parado em cima da mesa e integre o giroscópio dele. Em meio minuto o programa jura que o drone girou 17 graus. Ele não se mexeu. O sensor tem um viés de 0,01 rad/s, pequeno demais para você notar no gráfico, e a integral nunca esquece.

Como saber para onde um corpo aponta usando um sensor que mente devagar? Deixe o giroscópio mandar no curto prazo e use outro sensor para cobrar a verdade de vez em quando. E, de quebra, descubra o tamanho da mentira.

A gente resolve primeiro com **um ângulo só**, que cabe no lápis. Depois repete com três.

**Antes de começar:** [rotações em 3D](/bracos/rotacoes-3d/), [quatérnios](/bracos/quaternios/), [giroscópio e acelerômetro](/estimacao/imu/) e [EKF](/estimacao/ekf/).

## A deriva, medida

**Atitude** é para onde o corpo aponta. O **viés** $b$ é o valor que o giroscópio marca parado, e ele se acumula em linha reta: erro $=b\,t$. Com 0,01 rad/s por 30 s, dá 0,3 rad, ou 17,2°.

```python
import numpy as np
from scipy.spatial.transform import Rotation

passo = 0.01                                     # s
giro_real = np.array([0.0, 0.0, 0.5])            # rad/s
vies = np.array([0.0, 0.0, 0.01])                # rad/s

verdade = Rotation.identity()
estimada = Rotation.identity()
for _ in range(3000):                            # 30 s
    verdade = verdade * Rotation.from_rotvec(giro_real * passo)
    estimada = estimada * Rotation.from_rotvec((giro_real + vies) * passo)

erro = (estimada.inv() * verdade).as_rotvec()
print("erro (graus):", np.degrees(erro).round(2))
```

```text
erro (graus): [  0.     0.   -17.19]
```

Exatamente a conta de cabeça. O sinal de menos só diz que, para chegar na verdade, é preciso voltar.

O código **compõe** rotações, multiplicando uma pela outra, em vez de somar ângulos. Em 3D a ordem dos giros importa.

## Um ângulo que conserta o que ninguém mede

Um eixo só, drone parado, viés verdadeiro de 0,03 rad/s. Depois de 1 s, uma câmera diz: "o ângulo é zero". O filtro achava 0,03 rad. Faltam $-0{,}03$ rad, e essa falta se chama **resíduo**.

De quem é a culpa? Só há dois suspeitos:

| Suspeito | Quanto ele costuma errar |
| --- | --- |
| a câmera | 0,005 rad |
| o viés, que o filtro não conhece | 0,1 rad/s, que em 1 s viram 0,1 rad |

O segundo erra vinte vezes mais. Então a culpa é quase toda dele. O Kalman faz a mesma conta com os quadrados:

$$
\frac{0{,}1^2}{0{,}1^2+0{,}005^2}=\frac{0{,}01}{0{,}010025}=0{,}9975
$$

Ele devolve 99,75% da falta ao ângulo. E raciocina: "para errar 0,03 rad em 1 s, meu viés estava errado em 0,03 rad/s". O viés estimado pula de zero para 0,0299.

**Uma medida de ângulo consertou o viés, que nenhum sensor mede.** O capítulo inteiro é essa ideia. O [Filtro de Kalman](/estimacao/kalman/) já fazia isso com a velocidade do carrinho.

```python
import numpy as np

rng = np.random.default_rng(1)
h, vies_real = 0.01, 0.03                  # s e rad/s; o drone está parado
RUIDO_REF = 0.005                          # rad

angulo, vies = 0.0, 0.0                    # o que o filtro acha
P = np.diag([0.0, 0.1**2])                 # certeza do ângulo, dúvida de 0,1 rad/s no viés
A = np.array([[1, -h], [0, 1]])            # errar o viés estraga o ângulo a cada passo
H = np.array([[1.0, 0.0]])                 # a referência só enxerga o ângulo

print("  t   resíduo   ângulo     viés")
for k in range(1, 501):
    leitura = 0 + vies_real + rng.normal(0, 0.002)
    angulo += (leitura - vies) * h         # prever
    P = A @ P @ A.T + np.diag([(0.002 * h) ** 2, 0])
    if k % 100 == 0:                       # corrigir, uma vez por segundo
        residuo = rng.normal(0, RUIDO_REF) - angulo
        K = P @ H.T / (H @ P @ H.T + RUIDO_REF**2)
        angulo += K[0, 0] * residuo
        vies += K[1, 0] * residuo
        P = (np.eye(2) - K @ H) @ P
        print(f"{k * h:3.0f} s  {residuo:7.4f}  {angulo:7.4f}  {vies:7.4f}")
```

```text
  t   resíduo   ângulo     viés
  1 s  -0.0331  -0.0032   0.0330
  2 s   0.0164   0.0068   0.0265
  3 s  -0.0123   0.0020   0.0291
  4 s   0.0071   0.0066   0.0282
  5 s  -0.0147   0.0020   0.0295
```

Na primeira correção o viés já sai de zero para 0,033. As seguintes, cada uma com o ruído da câmera, vão afinando: 0,0295 depois de cinco.

O ângulo ainda oscila uns milésimos porque a câmera também erra. Em graus, 0,005 rad é 0,3°.

Esse `-h` na matriz `A` é a peça que liga os dois. Ele diz: "se eu errei o viés, o ângulo piora a cada passo". Sem ele, o filtro não teria como acusar ninguém.

## Por que não somar a correção na matriz?

Agora três dimensões. A orientação é uma rotação $R$, e ela tem nove números. A tentação é tratar os nove como o ângulo de antes: calcular uma correção e somar.

Tente. Trinta e seis girinhos de 10°, uma volta inteira:

```python
import numpy as np
from scipy.spatial.transform import Rotation

giro = np.radians(10)
Z = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 0]])            # girar em torno de z
somada, composta = np.eye(3), np.eye(3)
for _ in range(36):                                          # 36 x 10° = uma volta
    somada = somada + somada @ Z * giro
    composta = composta @ Rotation.from_rotvec([0, 0, giro]).as_matrix()

print("tamanho dos eixos, somando:  ", np.linalg.norm(somada, axis=0).round(2))
print("tamanho dos eixos, compondo: ", np.linalg.norm(composta, axis=0).round(2))
```

```text
tamanho dos eixos, somando:   [1.72 1.72 1.  ]
tamanho dos eixos, compondo:  [1. 1. 1.]
```

Somando, os eixos do drone cresceram 72%. O programa agora acredita em um drone inchado. Aquilo já não é uma rotação.

<cena-3d nome="somar-ou-compor"></cena-3d>

São nove números, mas só três liberdades: rolar, arfar e guinar. O conserto é separar as duas coisas:

- guarde a orientação inteira em uma rotação de verdade, $\hat R$, e só a altere **compondo**;
- peça ao filtro apenas o **errinho**, três números, que chamamos de $\delta\theta$.

O chapéu em $\hat R$ quer dizer "estimado", como sempre. E o errinho é um vetor de rotação: a direção é o eixo do giro que falta, e o tamanho é o ângulo, em radianos.

**Um exemplo.** $\delta\theta=(0;\ 0;\ 0{,}02)$ quer dizer "falta girar 0,02 rad, ou 1,1°, em torno do eixo vertical do drone".

Escrito em símbolos, a verdade é a estimativa seguida do girinho que falta:

$$
R=\hat R\,\exp([\delta\theta]_\times)
$$

O $\exp([\cdot]_\times)$ só transforma três números em uma rotação. No código é o `Rotation.from_rotvec`. A conta que ele faz está no aprofundamento de [Rotações em 3D](/bracos/rotacoes-3d/), e você pode usá-lo sem abrir.

Isso se chama **filtro de estado de erro**: o Kalman cuida do erro, que é pequeno e pode ser somado. A rotação fica protegida fora dele.

![Rotação da atitude estimada até a referência.](/midia/t50.png)

[Vídeo 3D · Rotação da atitude estimada até a referência](/midia/t50.mp4)

## O mesmo filtro, agora com três ângulos

Quase nada muda. Compare:

| | Um eixo | Três eixos |
| --- | --- | --- |
| O filtro estima | ângulo e viés | 3 errinhos de ângulo e 3 de viés |
| Prever | soma $(\text{leitura}-\text{viés})\,h$ | gira a rotação por esse tanto |
| Resíduo | referência menos ângulo | giro que falta até a referência |
| Corrigir o ângulo | soma | gira |
| Corrigir o viés | soma | soma |

### Prever

O giroscópio lê o giro verdadeiro mais o viés mais ruído. Desconte o viés que você já conhece e gire:

$$
\hat R\leftarrow\hat R\,\exp\big([\hat\omega]_\times h\big),\qquad \hat\omega=\text{leitura}-\hat b
$$

E o errinho, como anda enquanto isso? Por dois motivos:

1. **O viés errado o alimenta.** Errar o viés por $\delta b$ faz o ângulo piorar nessa taxa. É o mesmo `-h` de um eixo só.
2. **O drone gira, e o errinho é escrito nos eixos do drone.** Você está em um carrossel, e um poste está à sua frente. O carrossel vira para a esquerda, e o poste passa para a sua direita. Ele não andou: andou a sua descrição.

O primeiro motivo é $-\delta b$. O segundo é $-\hat\omega\times\delta\theta$, um giro ao contrário. Empilhados em uma matriz:

$$
\frac{d}{dt}\begin{bmatrix}\delta\theta\\\delta b\end{bmatrix}=
\underbrace{\begin{bmatrix}-[\hat\omega]_\times&-I\\0&0\end{bmatrix}}_{F}
\begin{bmatrix}\delta\theta\\\delta b\end{bmatrix}
$$

$[\hat\omega]_\times$ é a matriz que faz o produto vetorial por $\hat\omega$, e $I$ é a identidade. Leia as linhas: a de cima tem os dois motivos, e a de baixo diz que o viés fica parado.

O filtro usa $F$ para uma coisa só: espalhar a dúvida. Em um passo $h$, $\Phi=e^{Fh}$ e $P\leftarrow\Phi P\Phi^{\mathsf T}+Q$, igual ao [EKF](/estimacao/ekf/).

### Corrigir

De vez em quando chega uma orientação de referência: câmera, sistema de captura, magnetômetro com acelerômetro. O resíduo é o giro que falta até ela. Como ela enxerga ângulo e não viés, $H=[\,I\;\;0\,]$, e o ganho é o de sempre:

$$
K=PH^{\mathsf T}(HPH^{\mathsf T}+V)^{-1}
$$

$V$ é a covariância do ruído da referência, o que no [Filtro de Kalman](/estimacao/kalman/) se chamava $R$. A letra mudou porque, neste capítulo, $R$ é a rotação.

Saem seis números. Três **giram** a orientação, três se **somam** ao viés. O errinho volta a zero, porque já foi pago, e tudo recomeça.

<cena-3d nome="deriva-do-giroscopio"></cena-3d>

## O filtro inteiro

Giroscópio a 100 Hz com viés, referência a 5 Hz com ruído, 8 segundos. A parte da gravidade, dentro de `voar`, é para a próxima seção.

```python
import numpy as np
from scipy.linalg import expm
from scipy.spatial.transform import Rotation

h = 0.01                                         # s, giroscópio a 100 Hz
VIES_REAL = np.array([0.03, -0.015, 0.01])       # rad/s
SIGMA_GIRO = 0.002                               # rad/s por amostra
SIGMA_REF = 0.005                                # rad
VERTICAL = np.array([0.0, 0.0, 1.0])

def chapeu(v):
    """Matriz que faz o produto vetorial: chapeu(v) @ a = v x a."""
    x, y, z = v
    return np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])

def prever(estimada, vies, P, medida):
    giro = medida - vies                         # desconta a mentira que já conhece
    F = np.zeros((6, 6))
    F[:3, :3] = -chapeu(giro)                    # o corpo gira, e a descrição do erro gira junto
    F[:3, 3:] = -np.eye(3)                       # viés errado vira ângulo errado
    Phi = expm(F * h)
    Q = np.diag([(SIGMA_GIRO * h) ** 2] * 3 + [1e-10] * 3)
    return estimada * Rotation.from_rotvec(giro * h), Phi @ P @ Phi.T + Q

def corrigir(estimada, vies, P, residuo, H, proibido=None):
    V = SIGMA_REF**2 * np.eye(3)
    K = P @ H.T @ np.linalg.inv(H @ P @ H.T + V)
    if proibido is not None:                     # tira do ganho o eixo que ninguém mediu
        livre = np.eye(3) - np.outer(proibido, proibido)
        K = np.vstack([livre @ K[:3], livre @ K[3:]])
    correcao = K @ residuo                       # três de ângulo, três de viés
    M = np.eye(6) - K @ H
    G = np.eye(6)
    G[:3, :3] -= 0.5 * chapeu(correcao[:3])      # refinamento: veja o final do capítulo
    P = G @ (M @ P @ M.T + K @ V @ K.T) @ G.T
    return estimada * Rotation.from_rotvec(correcao[:3]), vies + correcao[3:], P

def voar(giro_real, segundos, sensor="completo", cada=20):
    rng = np.random.default_rng(2)
    verdade, so_giro, estimada = (Rotation.identity() for _ in range(3))
    vies, P = np.zeros(3), np.diag([0.02] * 3 + [0.01] * 3)
    for k in range(1, round(segundos / h) + 1):
        medida = giro_real + VIES_REAL + rng.normal(0, SIGMA_GIRO, 3)
        verdade = verdade * Rotation.from_rotvec(giro_real * h)
        so_giro = so_giro * Rotation.from_rotvec(medida * h)
        estimada, P = prever(estimada, vies, P, medida)
        if k % cada:
            continue                             # nenhuma referência agora
        ruido, proibido = rng.normal(0, SIGMA_REF, 3), None
        if sensor == "completo":                 # câmera: vê a orientação inteira
            referencia = verdade * Rotation.from_rotvec(ruido)
            residuo, H = (estimada.inv() * referencia).as_rotvec(), np.eye(3, 6)
        else:                                    # acelerômetro: vê só para onde é "em cima"
            esperado = estimada.inv().apply(VERTICAL)
            residuo = verdade.inv().apply(VERTICAL) + ruido - esperado
            H = np.hstack([chapeu(esperado), np.zeros((3, 3))])
            proibido = esperado if sensor == "gravidade com trava" else None
        estimada, vies, P = corrigir(estimada, vies, P, residuo, H, proibido)
    return verdade, so_giro, estimada, vies

def erro_graus(verdade, R):
    return np.degrees((verdade.inv() * R).magnitude())

verdade, so_giro, estimada, vies = voar(np.array([0.2, -0.1, 0.3]), 8)
print(f"erro só com giroscópio: {erro_graus(verdade, so_giro):.2f} graus")
print(f"erro com correção:      {erro_graus(verdade, estimada):.2f} graus")
print("viés estimado:", vies.round(4))
```

```text
erro só com giroscópio: 14.38 graus
erro com correção:      0.12 graus
viés estimado: [ 0.0303 -0.0154  0.0098]
```

De 14 graus para um décimo de grau. E o filtro descobriu o viés, que era [0,03 −0,015 0,01], sem que ninguém contasse.

![Verde usa só o giroscópio. Laranja incorpora observações de orientação.](/midia/p50.png)

[Vídeo 2D · Corrigir a deriva do giroscópio](/midia/p50.mp4) · código no bloco 50 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

**Experimento.** Chame `voar(..., 8, cada=200)`, uma referência a cada 2 segundos. Preveja o erro antes de rodar.

<details>
<summary>O que deu aqui</summary>

O erro subiu de 0,12° para 0,43°. O viés continuou perto do certo: [0,0302 −0,0144 0,0080]. Quatro referências em 8 segundos já bastam para descobrir a mentira.

</details>

## Só com acelerômetro dá?

Em parte. Parado, o acelerômetro aponta para cima, contra a gravidade. Incline o drone, e essa seta muda **para quem está dentro dele**. Dá para corrigir rolagem e arfagem.

Agora gire o drone em torno da vertical. Para quem está dentro, "em cima" continua no mesmo lugar. O **rumo** fica invisível.

<cena-3d nome="gravidade-nao-ve-rumo"></cena-3d>

O que você espera que o filtro faça com o rumo? O palpite honesto é "deriva 17°, como no começo". Cole embaixo do programa anterior:

```python
for sensor in ("completo", "gravidade", "gravidade com trava"):
    verdade, _, estimada, vies = voar(np.zeros(3), 30, sensor)       # parado na mesa por 30 s
    rumo, arfagem, rolagem = (verdade.inv() * estimada).as_euler("ZYX", degrees=True)
    print(f"{sensor}: inclinação {np.hypot(rolagem, arfagem):.1f}°, rumo {rumo:.1f}°, viés {vies.round(3) + 0.0}")
```

```text
completo: inclinação 0.0°, rumo 0.1°, viés [ 0.03  -0.015  0.01 ]
gravidade: inclinação 0.1°, rumo -109.8°, viés [ 0.03  -0.015  0.075]
gravidade com trava: inclinação 0.3°, rumo 17.2°, viés [ 0.03  -0.015  0.   ]
```

**Completo:** tudo no lugar.

**Gravidade:** a inclinação está ótima, e o rumo errou **110 graus**. Muito pior que não corrigir! Olhe o terceiro viés: o verdadeiro é 0,01, e ele achou 0,075.

O filtro **inventou**. A cada leitura, o ruído inclina a estimativa um tiquinho para um lado diferente. A matriz $H$ é calculada em cima dessa inclinação, e muda junto. Somando as leituras, o filtro acha que viu a vertical de vários ângulos e tira daí um rumo que ninguém mediu. Pior: ele fica confiante nisso. Troque a semente do sorteio e o rumo inventado sai outro.

**Com trava:** se o sensor não enxerga um eixo, proíba a correção nesse eixo. São três linhas em `corrigir`, que apagam do ganho a parte em torno da vertical. O rumo volta a derivar os 17° do giroscópio, e a inclinação continua boa.

Derivar 17° e **saber** que o rumo está perdido é bem melhor que errar 110° com confiança. Para acertar de verdade, só com outra fonte: magnetômetro, câmera ou GPS em movimento.

### Quando o drone acelera

O acelerômetro não separa gravidade de aceleração. Acelerando a 2 m/s² para a frente, a seta dele tomba $\arctan(2/9{,}81)=11{,}5^\circ$, com o drone nivelado. Por isso os filtros confiam menos nele durante manobras, aumentando $V$ quando a leitura se afasta de 9,81 m/s².

## Sensores de ritmos diferentes

O giroscópio chega a 100 Hz, a câmera a 5 Hz. A regra já está no laço: **prever sempre, corrigir quando chegar**. Guarde o horário de cada medida e nunca use a mesma duas vezes.

O [Controle-46-60.zip](/midia/controle-46-60.zip) traz outro exemplo em `extras.py`, com altura, velocidade e viés: a IMU prevê a cada 10 ms, o barômetro corrige a 10 Hz e o GNSS a 1 Hz.

## Onde isso falha

- **Erro inicial grande.** O filtro supõe errinho. Se a estimativa começar de cabeça para baixo, a aproximação não serve, e ele demora ou se perde. Comece com a inclinação tirada do acelerômetro parado.
- **Viés que muda.** O viés anda com a temperatura. O `1e-10` em `Q` diz quanto você deixa ele andar. Zero ali, e o filtro para de aprender.
- **Referência mentirosa.** Magnetômetro perto de motor aponta para o motor. Para barrar leitura absurda, veja [Sensores imperfeitos](/estimacao/sensores-imperfeitos/).

## Extra: três detalhes finos

Pode pular na primeira leitura.

**Forma de Joseph.** A atualização de $P$ no código é $MPM^{\mathsf T}+KVK^{\mathsf T}$, com $M=I-KH$. É mais longa que $(I-KH)P$, mas preserva a simetria com arredondamento. E vale para **qualquer** ganho, inclusive o que a trava alterou.

**A matriz $G$.** Depois da correção, o errinho é medido a partir da nova orientação. A dúvida precisa ser reescrita nesses eixos, com $I-\tfrac12[\delta\theta]_\times$ no bloco dos ângulos. Com correções pequenas, quase não faz diferença.

**UKF.** Quando a função é curva demais para a derivada, existe outro filtro. Ele escolhe alguns pontos em volta da média, passa cada um pela função verdadeira e refaz média e covariância. Para $n$ estados, são $2n+1$ pontos. Em rotações, a média é feita com errinhos, nunca tirando média de quatérnios número a número.

As deduções completas estão em [Joan Solà, *Quaternion kinematics for the error-state Kalman filter*](https://arxiv.org/abs/1711.02508).

## Treino rápido

1. Um viés de 0,02 rad/s engana quanto em 10 s?
2. O resíduo é zero, referência após referência. O que o filtro conclui sobre o viés?
3. O que quer dizer $\delta\theta=(0{,}1;\ 0;\ 0)$?
4. Por que a correção do viés pode ser somada, e a da orientação não?
5. O acelerômetro lê (0; 0; 9,81). Para onde o drone aponta?

<details>
<summary>Respostas do treino</summary>

1. 0,2 rad, uns 11,5°
2. Que ele já está certo
3. Falta girar 0,1 rad (5,7°) em torno do eixo da frente do drone: rolagem
4. O viés é um vetor comum. A orientação é uma rotação, e a soma estraga a matriz
5. Está nivelado. O rumo, só com isso, ninguém sabe

</details>

## Exercícios

**1.** Um viés de 0,5°/s engana quanto em 1 minuto?

<details>

<summary>Resposta 1</summary>

30°. O erro cresce em linha reta com o tempo.

</details>

**2.** Refaça a conta de um eixo com uma câmera ruim, que erra 0,1 rad. Para quanto vai o viés estimado?

<details>

<summary>Resposta 2</summary>

Os dois suspeitos erram igual: $0{,}01/(0{,}01+0{,}01)=0{,}5$. O viés vai para 0,015, metade do certo. O filtro anda no meio do caminho e espera a próxima.

</details>

**3.** A referência passa a medir só a direção vertical. Que movimento fica invisível com o corpo parado?

<details>

<summary>Resposta 3</summary>

O giro em torno da vertical, o rumo. A direção medida não muda. É preciso outra fonte: magnetômetro, câmera ou observação do movimento.

</details>

**4.** Zere o bloco $-I$ de `F`. O que acontece com o viés estimado?

<details>

<summary>Resposta 4</summary>

A ligação entre ângulo e viés some, o ganho do viés é zero e ele nunca sai de [0 0 0]. O filtro ainda corrige um pouco o ângulo, mas continua derivando entre uma referência e outra: o erro final sobe de 0,12° para 6,9°.

</details>

**5.** Quantos pontos o UKF usa com os seis estados deste filtro?

<details>

<summary>Resposta 5</summary>

2 × 6 + 1 = 13 pontos.

</details>

**Próximo:** [6.9 · Filtro de partículas](/estimacao/particulas/)
