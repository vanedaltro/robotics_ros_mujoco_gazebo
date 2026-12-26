---
title: "7.2 · Conheça o R180"
description: "Este robô tem duas rodas, duas pernas e nenhum lugar para se apoiar. Desligue os motores e ele vai ao chão em dois décimos de segundo. Como é que uma coisa dessas…"
---

Este robô tem duas rodas, duas pernas e nenhum lugar para se apoiar. Desligue os motores e ele vai ao chão em dois décimos de segundo. Como é que uma coisa dessas anda em quadrado, sobe rampa e ainda se abaixa no caminho?

![O R180 visto de lado no simulador](/midia/r180-no-mujoco.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

É isso que a gente vai construir nesta parte, um defeito por vez. Olha onde vamos chegar:

![Dois R180 percorrem um quadrado e mudam a altura das pernas](/midia/r180-passeio-em-quadrado.gif)

_Simulação em velocidade dobrada. Leonardo Araujo dos Santos, CC BY 4.0._

Os dois robôs seguem a seta laranja por um quadrado de 40 cm e mudam de altura no meio do passeio. À esquerda, um controle clássico. À direita, uma rede neural treinada.

**Antes de começar:** [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/) e [O que é uma malha de controle](/controle/malha-de-controle/).

:::caution

**Tudo o que você vai ver do R180 é simulação.** O robô existe em CAD e no simulador MuJoCo. As massas, o servo e o atrito são estimativas, e nada foi testado em hardware. Os números servem para aprender e comparar controles, não para prometer o que um robô montado vai fazer.

:::

## O que tem dentro dele?

Pouca coisa, e cada peça vai virar um número na conta.

| Peça | Valor no projeto | Para que serve |
|---|---|---|
| Massa total | 316 g, dos quais 293,32 g ficam acima do eixo | é o que cai |
| Rodas | 30 mm de raio, 121 mm de uma à outra | andar e girar |
| Centro de massa do corpo | 81,76 mm acima do eixo | quanto mais alto, mais devagar cai |
| Motores das rodas | motorredutor de 6 V, redução 51,446 | limitado a 25 mN·m por roda no controle |
| Encoders | 617,35 contagens por volta da roda | quanto a roda girou **em relação ao corpo** |
| IMU no tronco | giroscópio e acelerômetro | inclinação e giro |
| Servos do quadril | um por perna, tipo SG90 | dobrar as pernas |

Um mN·m (milinewton-metro) é um milésimo de newton-metro. Para sentir o tamanho: 25 mN·m é segurar 85 g pendurados a 3 cm do eixo.

Desmonte e gire à vontade. Este é o CAD do projeto, não um desenho.

<cena-3d nome="r180-pecas"></cena-3d>

## Para que lado é positivo?

Metade dos bugs de robótica mora aqui, então vamos combinar agora e não mexer mais.

- **x** aponta para a frente, **y** para a esquerda, **z** para cima.
- **Pitch** (θ) é a inclinação para a frente ou para trás. Positivo: o topo vai para a frente.
- **Rumo** (ψ), também chamado de yaw, é para onde o robô olha. Positivo: vira à esquerda.
- **Torque** positivo faz a roda andar para a frente. O motor empurra a roda para um lado e o corpo para o outro.

Tem uma pegadinha. No desenho o corpo parece reto com θ = 0, mas o centro de massa fica 1,96 mm atrás do eixo. O equilíbrio de verdade está em θ = +1,376°. Por isso vamos usar muito o ângulo

$$
\varphi=\theta-1{,}376^\circ,
$$

que vale zero quando o peso está exatamente em cima do eixo.

## Contas de guardanapo

Antes de qualquer controlador, dá para saber se o robô tem alguma chance.

**Os motores aguentam o peso?** O peso total é P = 0,316 kg × 9,81 m/s² = 3,10 N. Cada roda empurra o chão com força torque ÷ raio, então as duas juntas dão no máximo 2 × 0,025 / 0,030 = 1,67 N. É pouco mais da metade do peso. Dá para acelerar bem, mas não dá para fazer milagre.

**Até que inclinação eles seguram?** Inclinado 10°, o centro de massa sai 0,08176 × sen 10° = 14,2 mm da vertical. O peso do corpo torce com 2,877 N × 14,2 mm = 40,9 mN·m. Os dois motores juntos dão 50 mN·m. Guarde isto: **o robô vive com pouca folga**, e a recuperação depende de agir cedo.

```python
import math

massa_corpo = 0.29332      # kg, tudo que fica acima do eixo das rodas
massa_rodas = 0.02268      # kg, as duas rodas
raio = 0.030               # m
altura_cm = 0.081759       # m, do eixo até o centro de massa do corpo
torque_max = 0.025         # N·m em cada roda
contagens = 12 * 51.446    # pulsos do encoder por volta da roda

peso = (massa_corpo + massa_rodas) * 9.81
forca_max = 2 * torque_max / raio
passo = 2 * math.pi * raio / contagens
braco_10 = altura_cm * math.sin(math.radians(10))
torque_do_peso = massa_corpo * 9.81 * braco_10

print(f"peso total            {peso:.2f} N")
print(f"empurrão das rodas    {forca_max:.2f} N")
print(f"uma contagem do encoder vale {1000 * passo:.3f} mm")
print(f"inclinado 10°, o peso torce com {1000 * torque_do_peso:.1f} mN·m")
print(f"os dois motores juntos dão      {2000 * torque_max:.0f} mN·m")
```

Saída:

```text
peso total            3.10 N
empurrão das rodas    1.67 N
uma contagem do encoder vale 0.305 mm
inclinado 10°, o peso torce com 40.9 mN·m
os dois motores juntos dão      50 mN·m
```

**Mude e preveja:** troque o raio da roda para 45 mm. O empurrão no chão sobe ou desce? Faça a conta antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Desce, de 1,67 para 1,11 N. A roda maior é uma alavanca maior: o mesmo torque vira menos força. Em troca, cada volta anda mais.

</details>

## O caminho: cada capítulo conserta o defeito do anterior

Este é o mapa. Repare que nunca aparece uma técnica "porque está na moda": ela entra quando o robô faz alguma besteira que a anterior não resolve.

| O que dá errado | O que a gente faz | Capítulo |
|---|---|---|
| cai e a gente nem sabe por quê | escrever as equações | [O modelo: por que ele cai](/r180/modelo/) |
| cai em 0,2 s | reagir ao ângulo e à velocidade do tombo | [Ficar em pé: PD de pitch](/r180/pd-de-pitch/) |
| fica em pé, mas vai embora pela sala | controlar a velocidade | [Parar de derivar: PI de velocidade](/r180/pi-de-velocidade/) |
| só anda reto | torque diferente em cada roda | [Girar e seguir um caminho](/r180/giro-e-trajetoria/) |
| "sabe" a posição porque o simulador contou | estimar com sensores | [Sentir: odometria e EKF na malha](/r180/ekf-embarcado/) |
| muitos ganhos escolhidos à mão | um custo e uma conta só | [LQR e LQG no R180](/r180/lqr-e-lqg/) |
| não conhece o limite do motor nem o futuro | planejar | [MPC linear e não linear no R180](/r180/mpc-no-r180/) |
| pernas duras como cabo de vassoura | articular e lidar com a vibração | [Pernas articuladas e quatro barras](/r180/pernas/) |
| e agora, qual usar? | uma prova igual para todos | [Qual controlador escolher](/r180/comparacao/) |

Depois disso o robô volta na parte de aprendizagem por reforço, com uma rede ajudando o controle e, mais tarde, no lugar dele.

## Quem decide, e quantas vezes por segundo?

```mermaid
flowchart LR
  S[Sensores<br/>encoders e IMU] --> E[Estimador<br/>250 vezes por segundo]
  E --> V[Malha de velocidade<br/>50 vezes por segundo]
  V --> P[Malha de pitch<br/>250 vezes por segundo]
  P --> M[Motores<br/>até 25 mN·m por roda]
  M --> R[Robô<br/>física a cada 1 ms]
  R --> S
```

A malha que segura o corpo é a mais rápida, porque a queda é a coisa mais rápida que acontece aqui. Nos ensaios, declaramos queda quando o tronco passa de 35°.

## Onde isso falha

O modelo só é tão bom quanto as estimativas. Um milímetro de erro na posição do centro de massa já muda o ângulo de equilíbrio em 0,7° (arco tangente de 1/81,76). Antes de ligar um robô de verdade, pese as peças, meça o centro de massa e refaça as contas. O caminho está em [Da simulação à bancada](/robo-real/identificar-e-validar/).

## Treino rápido

1. Pitch positivo: o topo vai para onde?
2. Com θ = 0, o corpo está em equilíbrio?
3. A roda conta 10 pulsos. Quanto a borda andou?
4. O encoder mede o giro da roda em relação a quê?
5. Os números do R180 vieram de um robô montado?

<details>

<summary>Respostas do treino</summary>

1. Para a frente.
2. Não. O equilíbrio é θ = +1,376°.
3. Cerca de 3 mm.
4. Ao corpo, e não ao chão.
5. Não. Vieram do CAD, de estimativas e da simulação.

</details>

## Exercícios

**1.** A roda girou 100 contagens. Quanto o ponto da borda andou?

<details>
<summary>Resposta 1</summary>

100 × 0,305 mm = 30,5 mm. Cuidado: isso é o giro **em relação ao corpo**. Se o corpo também inclinou, o robô andou um pouco mais ou um pouco menos. Voltamos a isso no capítulo de odometria.

</details>

**2.** A partir de que inclinação o torque do peso passa dos 50 mN·m dos dois motores?

<details>
<summary>Resposta 2</summary>

Precisamos de 0,29332 × 9,81 × 0,08176 × sen φ = 0,050. O produto da esquerda é 0,2353 sen φ, então sen φ = 0,2125 e φ ≈ 12,3°. Isso não quer dizer que 12,3° seja o limite de recuperação: ao acelerar, a base também corre para baixo do corpo. No capítulo de MPC o robô se recupera de uma soltura a 18°.

</details>

**3.** O robô vira à esquerda. Qual roda anda mais, e qual é o sinal da taxa de rumo?

<details>
<summary>Resposta 3</summary>

A direita, que fica por fora da curva. A taxa é positiva, porque rumo positivo é para a esquerda.

</details>

**4.** Alguém diz: "o R180 foi testado e se recupera de 18°". O que você corrige nessa frase?

<details>
<summary>Resposta 4</summary>

Falta "em simulação". Também falta dizer que as massas são estimadas e que, nesse ensaio, o controle recebia o estado exato do simulador.

</details>

**Próximo:** [O modelo: por que ele cai](/r180/modelo/)
