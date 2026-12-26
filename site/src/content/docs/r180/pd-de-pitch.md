---
title: "7.4 · Ficar em pé: PD de pitch"
description: "Já sabemos por que o R180 cai: a inclinação alimenta a própria inclinação. Temos as equações, e o robô continua indo ao chão em 0,2 s. Conhecer a doença não curou o…"
---

Já sabemos por que o R180 cai: a inclinação alimenta a própria inclinação. Temos as equações, e o robô continua indo ao chão em 0,2 s. Conhecer a doença não curou o paciente. Que torque a gente manda para as rodas, agora, para ele não cair?

**Antes de começar:** [O modelo: por que ele cai](/r180/modelo/), [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) e [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Dá para trocar o seno por uma reta?

O seno atrapalha a conta. Perto de zero, com o ângulo em radianos, sen φ ≈ φ. O braço do peso, que era ℓ sen φ, vira ℓφ.

![O ponto verde é a posição certa do centro de massa; a cruz é a previsão da reta](/midia/r180-seno-e-reta.gif)

_Primeiro até 6°, depois até 55°. R180 simulado, Leonardo Araujo dos Santos, CC BY 4.0._

A 6° a reta erra 0,016 mm num braço de 8,55 mm. A 55°, erra 11,5 mm. A regra é boa onde o robô deve viver e ruim onde ele já está perdido. Então a gente projeta com a reta e **testa com o seno**.

## Com que pressa o erro cresce?

No capítulo anterior, resolvemos as duas equações para o motor desligado e saiu φ̈ ≈ 349 φ. Refaça a mesma eliminação deixando o torque τ de cada roda e o resultado ganha um termo:

$$
\ddot\varphi=c\,\varphi-d\,\tau,\qquad c=349{,}13\ \text{s}^{-2},\quad d=10\,216\ \text{rad/(s}^2\text{·N·m)} .
$$

O c é a gravidade derrubando. O d é a força do motor para segurar. Com τ = 0, tente $\varphi=e^{\lambda t}$. Derivar duas vezes multiplica por λ², então λ² = c e λ = ±18,7 s⁻¹. O sinal positivo é o vilão: a exponencial dobra a cada ln 2 / 18,7 = 37 ms. Piscar o olho leva mais que isso.

![Um dos polos está do lado direito: aquela parte da resposta cresce](/midia/b31.png)

_A numeração na imagem é de uma edição anterior._

A figura usa outro pêndulo, com base de 3 kg, massa de 2 kg e haste de 0,5 m. Ali λ = √(5 × 9,81 / (3 × 0,5)) = √32,7 = 5,72 s⁻¹, e em meio segundo um erro cresce $e^{5{,}72\times0{,}5}\approx17{,}4$ vezes. O R180 é menor e por isso cai mais depressa. [Animação deste trecho a partir de 12:00](/midia/robotica-manim.mp4).

## A receita: olhe o ângulo e a pressa

Mande a roda correr para o lado da queda, com torque proporcional a duas coisas:

$$
\tau=K_p\,\varphi+K_d\,\dot\varphi .
$$

Kp responde a "quanto está torto". Kd responde a "com que pressa está entortando". Só com Kp o robô viraria um pêndulo balançando para sempre: ele chega ao meio com velocidade e passa direto. O Kd é o freio.

O sinal parece trocado em relação ao que você viu em [PID passo a passo e anti-windup](/controle/pid/), onde o erro é "desejado menos medido". Aqui o desejado é zero e um torque positivo **diminui** φ. Por isso medido entra com sinal de mais.

Substitua na equação do tombo e junte os termos:

$$
\ddot\varphi+dK_d\,\dot\varphi+(dK_p-c)\,\varphi=0 .
$$

É a equação de uma massa com mola e amortecedor. A "mola" é dKp − c, e só puxa de volta se for positiva. Daí sai o ganho mínimo: Kp > c/d = 0,0342 N·m/rad. Abaixo disso a gravidade ganha do motor.

Compare com a forma padrão φ̈ + 2ζω φ̇ + ω²φ = 0, em que ω é a rapidez e ζ o amortecimento. Termo a termo:

$$
K_p=\frac{c+\omega^2}{d},\qquad K_d=\frac{2\zeta\omega}{d} .
$$

**À mão:** escolho ω = 36 rad/s, uns dois λ, para corrigir mais depressa do que ele cai, e ζ = 0,85, que quase não passa do ponto.

- Kp = (349,13 + 1296) / 10216 = 0,1610 N·m/rad
- Kd = 2 × 0,85 × 36 / 10216 = 0,00599 N·m·s/rad

Solto em +3°, φ = 1,624° = 0,0283 rad e o primeiro torque é 0,161 × 0,0283 = 4,6 mN·m. O motor vai a 25. Sobra.

Escolher onde os polos ficam funciona para qualquer sistema θ̈ = αθ + βu. Com polos em −p e −r, a conta dá Kp = (α + pr)/β e Kd = (p + r)/β, usando u = −Kpθ − Kdθ̇.

## Bora soltar

O teste usa o seno de verdade, o motor limitado, o controle a cada 4 ms e um filtro de 10 ms no giroscópio. A função aceita um atraso extra, que já vai fazer falta.

```python
import numpy as np

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
massa_x = 1.5 * M + m                 # 1,5 M junta a massa e o giro das rodas
inercia_phi = I + m * l**2

matriz = np.array([[massa_x, m * l], [m * l, inercia_phi]])
aceleracoes_por_phi = np.linalg.solve(matriz, [0, m * g * l])
aceleracoes_por_torque = np.linalg.solve(matriz, [2 / r, -2])
c = aceleracoes_por_phi[1]
d = -aceleracoes_por_torque[1]
wn, zeta = 36.0, 0.85
Kp = (c + wn**2) / d
Kd = 2 * zeta * wn / d
print(f"c = {c:.2f}  d = {d:.2f}  dobra em {1000 * np.log(2) / np.sqrt(c):.1f} ms")
print(f"Kp = {Kp:.4f} N·m/rad   Kd = {Kd:.6f} N·m·s/rad   mínimo Kp = {c / d:.4f}")

def simular(pitch_inicial, atraso_ms=0, duracao=30.0):
    """Modelo plano não linear. O controle lê e decide a cada 4 ms."""
    x, v, w = 0.0, 0.0, 0.0
    phi = np.radians(pitch_inicial - 1.376)
    fila = [0.0] * (atraso_ms + 1)
    taxa = 0.0
    fora = balanco = 0.0
    for k in range(round(duracao * 1000)):
        if k % 4 == 0:
            taxa += (1 - np.exp(-0.4)) * (w - taxa)       # filtro de 10 ms no giroscópio
            pedido = np.clip(Kp * phi + Kd * taxa, -0.025, 0.025)
        fila.append(pedido)
        T = 2 * (fila[-1 - atraso_ms] - b * (v / r - w))
        acopla = m * l * np.cos(phi)
        A = np.array([[massa_x, acopla], [acopla, inercia_phi]])
        a, alfa = np.linalg.solve(A, [T / r + m * l * np.sin(phi) * w**2, m * g * l * np.sin(phi) - T])
        v, w = v + a * 0.001, w + alfa * 0.001
        x, phi = x + v * 0.001, phi + w * 0.001
        if abs(phi) > np.radians(1):
            fora = (k + 1) / 1000
        if k > 1000 * (duracao - 1):
            balanco = max(balanco, abs(np.degrees(phi)))
        if abs(phi) > np.radians(35):
            return f"caiu em {(k + 1) / 1000:.2f} s"
    if balanco > 0.5:
        return f"não assenta, balança ±{balanco:.1f}°"
    return f"dentro de ±1° após {1000 * fora:.0f} ms, eixo em {x:+.2f} m depois de {duracao:.0f} s"

for pitch in (-3, 3):
    print(f"solto em {pitch:+d}°:", simular(pitch))
for atraso in (4, 8, 12, 16):
    print(f"atraso de {atraso:2d} ms:", simular(3, atraso, 5.0))
```

Saída:

```text
c = 349.13  d = 10216.16  dobra em 37.1 ms
Kp = 0.1610 N·m/rad   Kd = 0.005991 N·m·s/rad   mínimo Kp = 0.0342
solto em -3°: dentro de ±1° após 56 ms, eixo em -0.99 m depois de 30 s
solto em +3°: dentro de ±1° após 28 ms, eixo em +0.36 m depois de 30 s
atraso de  4 ms: dentro de ±1° após 30 ms, eixo em +0.05 m depois de 5 s
atraso de  8 ms: dentro de ±1° após 34 ms, eixo em +0.05 m depois de 5 s
atraso de 12 ms: não assenta, balança ±4.6°
atraso de 16 ms: não assenta, balança ±8.4°
```

Em 3D, no MuJoCo, o resultado é parecido: 60 ms e 32 ms para entrar em ±1°.

![Com o PD, os dois robôs recuperam a inclinação](/midia/r180-pd-segura.gif)

_Solturas a −3° e +3°. O começo está em câmera lenta. Leonardo Araujo dos Santos, CC BY 4.0._

Agora os ganhos são seus. Dá para derrubar o robô de pelo menos três jeitos diferentes.

<cena-3d nome="r180-pd-ganhos"></cena-3d>

**Mude e preveja:** troque wn de 36 para 28. O tempo para entrar em ±1° sobe ou desce? E o atraso de 12 ms, ainda balança?

<details>

<summary>O que aconteceu aqui</summary>

Sobe: de 56 para 77 ms, partindo de −3°. Mas o atraso de 12 ms já não balança; o robô assenta. O problema só aparece com 16 ms.

Mais lento e mais tolerante. Robô de verdade tem atraso, então essa troca costuma valer.

</details>

## Por que alguns milissegundos derrubam tudo?

Um atraso faz o controle responder ao passado. O corpo já voltou ao meio e o motor ainda empurra como se estivesse torto: em vez de frear, dá mais um chute.

![O mesmo controle com atrasos diferentes](/midia/r180-tres-atrasos.gif)

_Da esquerda para a direita: 0, 8 e 16 ms de atraso. Leonardo Araujo dos Santos, CC BY 4.0._

No nosso modelo, 8 ms passam e 12 ms não. Em um robô de verdade, esse orçamento inclui ler o sensor, filtrar, calcular e mandar para o driver. A conta geral está em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/).

## Onde isso falha

Olhe de novo a saída: depois de 30 s, o robô solto a −3° está a quase **um metro** de onde começou. Em pé, elegante, e indo embora.

![A inclinação volta a zero, mas o eixo continua andando](/midia/r180-pd-deriva.png)

_Simulação 3D: 1,07 m para um lado e 0,39 m para o outro em 30 s. Leonardo Araujo dos Santos, CC BY 4.0._

O PD não está errado. Ele só olha φ e φ̇. Corpo reto com a roda parada ou corpo reto com a roda andando dão exatamente o mesmo torque: quase zero. Ninguém pediu para ele ficar no lugar.

## Treino rápido

1. Qual o menor Kp que vence a gravidade?
2. Só com Kp, sem Kd, o que o robô faz?
3. O erro solto dobra a cada 37 ms. Quanto cresce em 74 ms?
4. Oito milissegundos de atraso passam. E doze?
5. O robô está reto e andando. O que o PD manda?

<details>

<summary>Respostas do treino</summary>

1. 0,0342 N·m/rad.
2. Balança em torno do meio sem parar.
3. Quatro vezes.
4. Com estes ganhos, ele balança ±4,6° e não assenta.
5. Quase nada. Ele não olha a velocidade.

</details>

## Exercícios

**1.** Com Kp = 0,161 N·m/rad e o corpo sem girar, em que ângulo φ o pedido chega ao limite de 25 mN·m?

<details>
<summary>Resposta 1</summary>

φ = 0,025 / 0,161 = 0,155 rad = 8,9°. Daí em diante o motor dá o máximo e o ganho já não manda em nada.

</details>

**2.** Calcule Kp e Kd para ω = 28 rad/s e ζ = 0,85. O que melhora e o que piora?

<details>
<summary>Resposta 2</summary>

Kp = (349,13 + 784)/10216 = 0,1109 N·m/rad. Kd = 2 × 0,85 × 28 / 10216 = 0,00466 N·m·s/rad. A recuperação fica mais lenta: 77 ms em vez de 56 na soltura a −3°. A deriva também piora, para 1,55 m. Em troca, o robô passa a aguentar os 12 ms de atraso. Malha mais lenta perdoa mais.

</details>

**3.** Num pêndulo θ̈ = 9θ + 2u, você quer polos em −3 e −4. Quais os ganhos de u = −Kpθ − Kdθ̇? Com θ = 0,2 rad parado e motor limitado a 2, o que acontece?

<details>
<summary>Resposta 3</summary>

Kp = (9 + 12)/2 = 10,5 e Kd = 7/2 = 3,5. O pedido é −2,1, maior que o limite de 2. O motor já satura no primeiro instante, e a dinâmica real não será a dos polos escolhidos.

</details>

**4.** Em θ̈ = 4θ + u, com u = −6θ − 3θ̇, os polos são −1 e −2. Alguém troca o sinal do controle. Onde vão parar os polos?

<details>
<summary>Resposta 4</summary>

Com u = +6θ + 3θ̇, fica θ̈ − 3θ̇ − 10θ = 0, isto é, λ² − 3λ − 10 = 0, com λ = 5 e −2. Sem controle o pior polo era +2. Agora é +5: o motor ajuda a derrubar.

</details>

**5.** Por que o modelo com a reta perde a validade quando a inclinação cresce?

<details>
<summary>Resposta 5</summary>

A reta só acompanha o seno perto de zero. Além do erro no braço do peso, cos φ deixa de ser 1, o termo com φ̇² aparece e o motor satura. Os polos calculados descrevem só a vizinhança do equilíbrio.

</details>

**Próximo:** [Parar de derivar: PI de velocidade](/r180/pi-de-velocidade/)
