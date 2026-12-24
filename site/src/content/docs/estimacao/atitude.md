---
title: "6.8 · Estimação de atitude"
description: "Deixe um drone parado em cima da mesa e integre o giroscópio dele. Em meio minuto o programa jura que o drone girou 17 graus. Ele não se mexeu. O sensor tem um viés…"
---

Deixe um drone parado em cima da mesa e integre o giroscópio dele. Em meio minuto o programa jura que o drone girou 17 graus. Ele não se mexeu. O sensor tem um viés de 0,01 rad/s, pequeno demais para você notar no gráfico, e a integral nunca esquece.

Como saber para onde um corpo aponta usando um sensor que mente devagar? A resposta é deixar o giroscópio mandar no curto prazo e usar outro sensor para cobrar a verdade de vez em quando. E, de quebra, descobrir o tamanho da mentira.

**Antes de começar:** [rotações em 3D](/bracos/rotacoes-3d/), [quatérnios](/bracos/quaternios/), [giroscópio e acelerômetro](/estimacao/imu/) e [EKF](/estimacao/ekf/).

## A deriva, medida

O viés $b$ se acumula em linha reta: erro = $b\,t$. Com 0,01 rad/s por 30 s, dá 0,3 rad, ou 17,2°. O código compõe rotações pequenas em vez de somar ângulos, porque em 3D a ordem das rotações importa.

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

```
erro (graus): [  0.     0.   -17.19]
```

Exatamente a conta de cabeça.

## Três números, não nove

Uma matriz de rotação tem nove números e só três liberdades. Se você somar uma correção a cada um dos nove, ela deixa de ser rotação. O truque do **filtro de estado de erro** é guardar a orientação inteira numa rotação válida, $\hat R$, e estimar só um errinho de três componentes, $\delta\theta$:

$$
R=\hat R\,\exp([\delta\theta]_\times)
$$

Leia assim: a orientação verdadeira é a estimada seguida de uma rotação pequena. A direção de $\delta\theta$ é o eixo do erro, e o comprimento é o ângulo em radianos. O símbolo $[\cdot]_\times$ monta a matriz que faz o produto vetorial, e $\exp$ a transforma em rotação. É a fórmula de Rodrigues, do aprofundamento de [Rotações em 3D](/bracos/rotacoes-3d/). Se você pulou, a hora de ler é agora.

![Rotação da atitude estimada até a referência.](/midia/t50.png)

[Vídeo 3D · Rotação da atitude estimada até a referência](/midia/t50.mp4)

### Prever

O giroscópio lê $\omega_m=\omega+b+\text{ruído}$. Desconte o viés estimado e gire:

$$
\hat R_{k+1}=\hat R_k\exp\big([\omega_m-\hat b]_\times h\big)
$$

E como o errinho evolui enquanto isso? De duas maneiras. Primeiro, ele é descrito nos eixos do corpo, e o corpo está girando, então a descrição gira ao contrário: $-[\hat\omega]_\times\delta\theta$. Segundo, se eu errei o viés por $\delta b$, o erro de ângulo cresce nessa taxa: $-\delta b$. Juntando:

$$
\frac{d}{dt}\begin{bmatrix}\delta\theta\\\delta b\end{bmatrix}=
\underbrace{\begin{bmatrix}-[\hat\omega]_\times&-I\\0&0\end{bmatrix}}_{F}
\begin{bmatrix}\delta\theta\\\delta b\end{bmatrix}+\text{ruído}
$$

Esse $-I$ é a peça mais valiosa do capítulo. Ele liga ângulo e viés, e é por ele que uma medida de **ângulo** consegue corrigir o **viés**, que ninguém mede. Num passo $h$, a incerteza anda com $\Phi=e^{Fh}$: $P\leftarrow\Phi P\Phi^{\mathsf T}+Q$.

### Corrigir

De vez em quando chega uma orientação de referência: câmera, magnetômetro com acelerômetro, sistema de captura. A diferença entre ela e a estimativa, escrita como vetor de rotação, é o resíduo $r$. A referência enxerga o ângulo e não o viés, então $H=[I\;\;0]$. O ganho é o de Kalman:

$$
K=PH^{\mathsf T}(HPH^{\mathsf T}+V)^{-1}
$$

Aqui $V$ é a covariância do ruído da referência, o que no [Filtro de Kalman](/estimacao/kalman/) se chamava $R$. A letra mudou porque, neste capítulo, $R$ é a rotação.

Das seis correções $Kr$, três giram a orientação e três se somam ao viés. O erro estimado volta a zero e a conta recomeça.

Dois detalhes que evitam dor de cabeça. A atualização de $P$ usa a **forma de Joseph**, mais longa e que preserva a simetria mesmo com arredondamento. E, como a origem do erro mudou de lugar, $P$ é levada para lá pela matriz $G$, que tem $I-\tfrac12[\delta\theta]_\times$ no bloco dos ângulos.

## O filtro inteiro

Giroscópio a 100 Hz com viés, referência a 5 Hz com ruído, 8 segundos.

```python
import numpy as np
from scipy.linalg import expm
from scipy.spatial.transform import Rotation

rng = np.random.default_rng(2)
h = 0.01                                         # s, giroscópio a 100 Hz
giro_real = np.array([0.2, -0.1, 0.3])           # rad/s
vies_real = np.array([0.03, -0.015, 0.01])       # rad/s
SIGMA_GIRO = 0.002                               # rad/s por amostra
SIGMA_REF = 0.005                                # rad

def chapeu(v):
    """Matriz que faz o produto vetorial: chapeu(v) @ a = v x a."""
    x, y, z = v
    return np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])

verdade = Rotation.identity()
so_giro = Rotation.identity()
estimada = Rotation.identity()
vies = np.zeros(3)
P = np.diag([0.02] * 3 + [0.01] * 3)             # incerteza: 3 de ângulo, 3 de viés
H = np.eye(3, 6)                                 # a referência só enxerga o ângulo
V = SIGMA_REF**2 * np.eye(3)
Q = np.diag([(SIGMA_GIRO * h) ** 2] * 3 + [1e-10] * 3)

for k in range(1, 801):
    medida = giro_real + vies_real + rng.normal(0, SIGMA_GIRO, 3)
    verdade = verdade * Rotation.from_rotvec(giro_real * h)
    so_giro = so_giro * Rotation.from_rotvec(medida * h)

    # Prever: gira a estimativa e espalha a incerteza
    giro = medida - vies
    estimada = estimada * Rotation.from_rotvec(giro * h)
    F = np.zeros((6, 6))
    F[:3, :3] = -chapeu(giro)
    F[:3, 3:] = -np.eye(3)
    Phi = expm(F * h)
    P = Phi @ P @ Phi.T + Q

    # Corrigir: a referência chega a 5 Hz
    if k % 20 == 0:
        referencia = verdade * Rotation.from_rotvec(rng.normal(0, SIGMA_REF, 3))
        residuo = (estimada.inv() * referencia).as_rotvec()
        K = P @ H.T @ np.linalg.inv(H @ P @ H.T + V)
        correcao = K @ residuo
        estimada = estimada * Rotation.from_rotvec(correcao[:3])
        vies = vies + correcao[3:]
        M = np.eye(6) - K @ H
        G = np.eye(6)
        G[:3, :3] -= 0.5 * chapeu(correcao[:3])  # o erro voltou a zero: nova origem
        P = G @ (M @ P @ M.T + K @ V @ K.T) @ G.T

def erro_graus(R):
    return np.degrees((verdade.inv() * R).magnitude())

print(f"erro só com giroscópio: {erro_graus(so_giro):.2f} graus")
print(f"erro com correção:      {erro_graus(estimada):.2f} graus")
print("viés estimado:", vies.round(4))
```

```
erro só com giroscópio: 14.38 graus
erro com correção:      0.12 graus
viés estimado: [ 0.0303 -0.0154  0.0098]
```

De 14 graus para um décimo de grau. E o filtro descobriu o viés, que era [0,03 −0,015 0,01], sem que ninguém contasse.

![Verde usa só o giroscópio. Laranja incorpora observações de orientação.](/midia/p50.png)

[Vídeo 2D · Corrigir a deriva do giroscópio](/midia/p50.mp4) · código no bloco 50 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

**Experimento.** Troque `k % 20` por `k % 200`, uma referência a cada 2 segundos. O que piora primeiro, o ângulo ou o viés?

## Só com acelerômetro dá?

Em parte. Parado, o acelerômetro mostra a direção da gravidade, e isso corrige roll e pitch. Mas gire o drone em torno da vertical: a gravidade continua exatamente no mesmo lugar. O rumo, ψ, fica **invisível**. Sem magnetômetro, câmera ou GPS em movimento, ele deriva como no primeiro exemplo.

E se o drone acelerar, o acelerômetro soma a aceleração à gravidade e aponta para o lugar errado. Por isso os filtros confiam menos nele durante manobras.

## Misturando sensores de ritmos diferentes

O pacote traz também um exemplo vertical em `extras.py`: altura, velocidade e viés, com a IMU prevendo a cada 10 ms, o barômetro corrigindo a 10 Hz e o GNSS a 1 Hz. A estrutura é a mesma deste capítulo: **prever sempre, corrigir quando chegar**. Guarde o horário de cada medida e nunca use a mesma duas vezes.

Quando a função é muito curva para uma linearização, existe o **UKF**. Em vez de derivar, ele escolhe alguns pontos em volta da média, passa cada um pela função verdadeira e refaz média e covariância com pesos. Para $n$ estados, são $2n+1$ pontos. Um ajuste diz o quanto eles se espalham em volta da média, e os pesos saem dele; a documentação da biblioteca que você usar traz as fórmulas. Em rotações, a média é feita com vetores de erro, nunca tirando média de ângulos ou de quatérnios componente a componente.

Para as deduções completas, a referência é [Joan Solà, *Quaternion kinematics for the error-state Kalman filter*](https://arxiv.org/abs/1711.02508).

## Onde isso falha

O filtro supõe erro pequeno. Se a estimativa inicial estiver de cabeça para baixo, a aproximação de primeira ordem não serve e ele pode demorar ou se perder. Comece com uma boa orientação inicial, tirada do acelerômetro parado.

## Exercícios

**1.** Um viés de 0,5°/s engana quanto em 1 minuto?

<details>

<summary>Resposta 1</summary>

30°. O erro cresce em linha reta com o tempo.

</details>

**2.** A referência passa a medir só a direção vertical. Que movimento fica invisível com o corpo parado?

<details>

<summary>Resposta 2</summary>

O giro em torno da vertical, o rumo. A direção medida não muda. É preciso outra fonte: magnetômetro, câmera ou observação do movimento.

</details>

**3.** Zere o bloco $-I$ de `F`. O que acontece com o viés estimado?

<details>

<summary>Resposta 3</summary>

A covariância entre ângulo e viés fica em zero, então o ganho do viés é zero e ele nunca sai de [0 0 0]. O filtro corrige o ângulo, mas continua derivando entre uma referência e outra.

</details>

**4.** Quantos pontos o UKF usa com os seis estados deste filtro?

<details>

<summary>Resposta 4</summary>

2 × 6 + 1 = 13 pontos.

</details>

**Próximo:** [6.9 · Filtro de partículas](/estimacao/particulas/)
