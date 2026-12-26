---
title: "7.3 · O modelo: por que ele cai"
description: "Solte o R180 sem controle e ele cai em dois décimos de segundo. Não dá tempo nem de falar \"opa\". Mas por que ele cai, se no desenho está perfeitamente em pé?"
---

Solte o R180 sem controle e ele cai em dois décimos de segundo. Não dá tempo nem de falar "opa". Mas por que ele cai, se no desenho está perfeitamente em pé?

![Dois R180 soltos a −3° e +3°, em câmera lenta](/midia/r180-queda-livre.gif)

_Simulação em câmera lenta. Leonardo Araujo dos Santos, CC BY 4.0._

Porque "em pé" é um ponto só. Um grau para o lado e o peso já puxa para esse mesmo lado, o que aumenta a inclinação, que aumenta o puxão. Neste capítulo a gente escreve essa bola de neve em equações e confere com o simulador.

**Antes de começar:** [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/), [Rolamento: da roda ao chão](/fisica/rolamento/) e [Lagrange: a dinâmica pela energia](/bracos/lagrange/).

## Equilibre uma vassoura

Ponha o cabo de uma vassoura na palma da mão. Ela começa a cair para a direita. Para que lado você move a mão? Para a direita também: você corre para **baixo** do peso. É só isso que o R180 faz, com rodas no lugar da mão.

![A base precisa ir para baixo da massa](/midia/b29.png)

Na figura, s é a posição da base e ℓ é o comprimento da haste (a numeração na imagem é de uma edição anterior). A massa fica em s + ℓ sen θ. [Veja a animação deste trecho a partir de 11:12](/midia/robotica-manim.mp4).

Quanto a mão precisa acelerar? Suba no referencial da mão. Ali aparecem duas acelerações sobre a massa: a gravidade g para baixo e a da mão, a, empurrando para trás. Só interessa a parte de cada uma que é perpendicular à haste, porque é ela que faz girar:

$$
\ell\,\ddot\theta=g\,\operatorname{sen}\theta-a\cos\theta .
$$

Para a haste parar de acelerar o tombo, o lado direito tem que ser zero, e daí a = g tan θ. Com 5° de inclinação, a = 9,81 × 0,0875 = 0,86 m/s². Com 45°, já são 9,81 m/s²: a mão teria que acelerar como um corpo em queda livre. Agir cedo é barato, agir tarde é caro.

## A mão também sente a vassoura

Até aqui fingimos que a base obedece. Só que a haste empurra a base de volta. Para achar os dois movimentos juntos, vamos pela energia.

Com uma massa m na ponta de uma haste leve, a posição é (s + ℓ sen θ, ℓ cos θ). Derive no tempo para ter a velocidade:

$$
\left(\dot s+\ell\cos\theta\,\dot\theta,\; -\ell\operatorname{sen}\theta\,\dot\theta\right).
$$

Eleve ao quadrado e some. Os termos sen² e cos² se juntam em 1:

$$
v^2=\dot s^2+2\ell\cos\theta\,\dot s\,\dot\theta+\ell^2\dot\theta^2 .
$$

O termo do meio é a novidade. Ele mistura a velocidade da base com a da haste, e é ele que **acopla** os dois: mexeu em um, o outro sente. Multiplicando por m/2, o termo misto da energia é mℓ cos θ · ṡθ̇.

![O acoplamento depende da projeção vertical da haste](/midia/b30.png)

Com a haste em pé, cos θ = 1 e o acoplamento é máximo. Deitada, cos θ = 0 e mover a base não gira mais nada. [Animação a partir de 11:36](/midia/robotica-manim.mp4). (Numeração antiga na imagem.)

A receita de Lagrange, com base de massa M e força F, dá

$$
(M+m)\ddot s+m\ell\cos\theta\,\ddot\theta=F+m\ell\operatorname{sen}\theta\,\dot\theta^2,\qquad
\cos\theta\,\ddot s+\ell\ddot\theta=g\operatorname{sen}\theta .
$$

A segunda é a equação da mão, agora com s̈ de verdade. É o mesmo tipo de acoplamento que aparece entre os dois elos de um braço:

![Dois corpos ligados: a energia tem um termo misto](/midia/a16.png)

Quem quiser o caso geral encontra em [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/). O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) refaz essas contas com SymPy.

## Do projeto do R180 ao desenho

![Das peças ao robô e do robô ao pêndulo](/midia/r180-do-robo-ao-pendulo.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

O R180 tem três diferenças em relação à vassoura.

1. O corpo não é um ponto: além da massa m, tem inércia I para girar em torno do próprio centro.
2. A base é um par de rodas. Rolando sem escorregar, avanço v e giro da roda são amarrados por v = r × giro.
3. Quem empurra é um **motor preso ao corpo**. Se ele torce a roda para a frente com T, torce o corpo para trás com o mesmo T.

![Forças no corpo e nas rodas](/midia/r180-forcas.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Na figura, U é o torque somado dos dois motores, que aqui chamo de T. E é o eixo das rodas, G é o centro de massa do corpo.

| Símbolo | O que é | Valor |
|---|---|---|
| m | massa do corpo | 0,29332 kg |
| M | massa das duas rodas | 0,02268 kg |
| J | inércia das duas rodas, Mr²/2 | 1,02·10⁻⁵ kg·m² |
| I | inércia do corpo em torno de G | 4,70·10⁻⁴ kg·m² |
| ℓ | distância do eixo a G | 0,08176 m |
| r | raio da roda | 0,030 m |

### As energias

A roda anda **e** gira. A energia dela é Mv²/2 + J(v/r)²/2. Dá para juntar tudo numa massa só: M + J/r² = M + M/2 = 1,5 M. O corpo tem a energia da vassoura mais Iφ̇²/2. Somando, com x no lugar de s e φ no de θ:

$$
E_c=\tfrac12\left(m+M+\tfrac{J}{r^2}\right)\dot x^2+m\ell\cos\varphi\,\dot x\,\dot\varphi+\tfrac12\left(I+m\ell^2\right)\dot\varphi^2,\qquad
E_p=mg\ell\cos\varphi .
$$

### Onde entra o motor?

A potência do motor é torque vezes a rotação da roda **vista do corpo**: T(ẋ/r − φ̇). O que multiplica ẋ é a força na direção x, T/r. O que multiplica φ̇ é o torque no corpo, −T. Pronto, o sinal da reação saiu sozinho.

### As duas equações

Aplicando Lagrange em x e em φ:

$$
\left(m+M+\tfrac{J}{r^2}\right)\ddot x+m\ell\cos\varphi\,\ddot\varphi=\frac{T}{r}+m\ell\operatorname{sen}\varphi\,\dot\varphi^2,
$$

$$
m\ell\cos\varphi\,\ddot x+\left(I+m\ell^2\right)\ddot\varphi=mg\ell\operatorname{sen}\varphi-T .
$$

Leia em voz alta. Na primeira, o motor empurra o robô (T/r) e o giro do corpo dá um puxãozinho extra. Na segunda, o peso derruba (mgℓ sen φ) e o motor segura (−T). O mesmo termo mℓ cos φ aparece nas duas: é o aperto de mão entre base e corpo.

Vamos deixar o SymPy conferir:

```python
import sympy as sp

t = sp.symbols("t")
m, M, J, I, l, r, g, T = sp.symbols("m M J I l r g T", positive=True)
x = sp.Function("x")(t)
phi = sp.Function("phi")(t)

xg = x + l * sp.sin(phi)
zg = l * sp.cos(phi)
energia_corpo = m * (xg.diff(t)**2 + zg.diff(t)**2) / 2 + I * phi.diff(t)**2 / 2
energia_rodas = (M + J / r**2) * x.diff(t)**2 / 2
lagrangiana = energia_corpo + energia_rodas - m * g * zg

def equacao(coordenada, forca):
    velocidade = coordenada.diff(t)
    momento = lagrangiana.diff(velocidade)
    return sp.expand(sp.simplify(momento.diff(t) - lagrangiana.diff(coordenada) - forca))

print(sp.collect(equacao(x, T / r), x.diff(t, 2)), "= 0")
print(sp.collect(equacao(phi, -T), phi.diff(t, 2)), "= 0")
```

Saída:

```text
-T/r - l*m*sin(phi(t))*Derivative(phi(t), t)**2 + l*m*cos(phi(t))*Derivative(phi(t), (t, 2)) + (J/r**2 + M + m)*Derivative(x(t), (t, 2)) = 0
T - g*l*m*sin(phi(t)) + l*m*cos(phi(t))*Derivative(x(t), (t, 2)) + (I + l**2*m)*Derivative(phi(t), (t, 2)) = 0
```

## A conta à mão: com que pressa ele cai?

Motor desligado (T = 0), robô parado (φ̇ = 0) e ângulo pequeno, em que sen φ ≈ φ e cos φ ≈ 1. Os números da tabela dão:

- resistência para andar: 0,29332 + 1,5 × 0,02268 = 0,32734 kg
- acoplamento: mℓ = 0,023982 kg·m
- resistência para tombar: I + mℓ² = 0,00243081 kg·m²
- torque do peso por radiano: mgℓ = 0,23526 N·m

Da primeira equação, ẍ = −(0,023982/0,32734) φ̈ = −0,07326 φ̈. Substitua na segunda:

$$
(0{,}00243081-0{,}023982\times0{,}07326)\,\ddot\varphi=0{,}23526\,\varphi
\;\Rightarrow\;
\ddot\varphi\approx 349\,\varphi .
$$

O sinal é positivo, e isso é a má notícia: quanto maior φ, mais rápido ele cresce. Se fosse negativo, teríamos um pêndulo pendurado, balançando em paz. Soltando em φ = 1,624° (pitch de +3°), a aceleração inicial é 349 × 0,02834 = 9,9 rad/s².

## Simular a queda

Agora sem aproximar o seno, com o atrito pequeno das rodas incluído:

```python
import numpy as np
from scipy.integrate import solve_ivp

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
inercia_rodas = M * r**2 / 2
massa_x = m + M + inercia_rodas / r**2      # resistência para andar
inercia_phi = I + m * l**2                  # resistência para tombar
theta_e = np.radians(1.376)                 # pitch em que o robô fica equilibrado

def derivadas(t, estado, torque=0.0):
    x, v, phi, w = estado
    T = 2 * (torque - b * (v / r - w))
    acoplamento = m * l * np.cos(phi)
    matriz = [[massa_x, acoplamento], [acoplamento, inercia_phi]]
    lado_direito = [T / r + m * l * np.sin(phi) * w**2, m * g * l * np.sin(phi) - T]
    a, alfa = np.linalg.solve(matriz, lado_direito)
    return [v, a, w, alfa]

def caiu(t, estado):
    return abs(estado[2] + theta_e) - np.radians(35)

caiu.terminal = True
for pitch in (-3, 0, 3):
    inicio = [0, 0, np.radians(pitch) - theta_e, 0]
    alfa = derivadas(0, inicio)[3]
    queda = solve_ivp(derivadas, (0, 1), inicio, events=caiu, rtol=1e-9, atol=1e-11)
    tempo = queda.t_events[0][0]
    recuo = 1000 * queda.y_events[0][0][0]
    print(f"{pitch:+d}°  aceleração inicial {alfa:+6.2f} rad/s²  cai em {tempo:.3f} s  roda anda {recuo:+.1f} mm")
```

Saída:

```text
-3°  aceleração inicial -26.24 rad/s²  cai em 0.164 s  roda anda +37.7 mm
+0°  aceleração inicial  -8.37 rad/s²  cai em 0.226 s  roda anda +41.5 mm
+3°  aceleração inicial  +9.87 rad/s²  cai em 0.212 s  roda anda -38.3 mm
```

Três coisas para notar. Mesmo com o corpo "reto" (0°) ele cai, porque o equilíbrio está em +1,376°. Soltar em −3° é pior que em +3°, porque fica mais longe do equilíbrio. E a roda anda para o lado **contrário** ao do tombo: o corpo vai para a frente, a base escapa para trás.

Solte você mesmo. A conta é a do programa, desenhada em câmera lenta.

<cena-3d nome="r180-queda-livre"></cena-3d>

O simulador 3D, que calcula contato e atrito com o piso, deu queda em 0,164 s e 0,212 s. No trecho comparado, as duas contas discordaram em no máximo 0,14 mm e 0,13°.

![Linhas do modelo plano e pontos do MuJoCo durante a queda](/midia/r180-queda-plano-contra-mujoco.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

**Mude e preveja:** dobre ℓ e multiplique I por 4. O robô mais alto cai mais rápido ou mais devagar? Pense na vassoura e no lápis antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Mais devagar. Solto em −3°, ele leva 0,232 s para cair, contra 0,164 s. Em +3°, 0,299 contra 0,212 s. É $\sqrt2$ vezes mais tempo, como a vassoura e o lápis.

</details>

## E se a bateria sair do lugar?

O equilíbrio é onde o centro de massa fica bem em cima do eixo. Deslize uma peça e esse ângulo muda.

![Quando a bateria desliza, o corpo precisa inclinar para se equilibrar](/midia/r180-bateria-desliza.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

O centro de massa é a média das posições, com a massa como peso. Se uma peça de massa mᵢ anda d, o conjunto anda mᵢd/m, e o ângulo de equilíbrio muda cerca de (mᵢd/m)/ℓ radianos. No R180, deslocar em 1 mm o miolo do corpo muda o equilíbrio em 0,39°. Deslocar a cabeça em 1 mm muda 0,21°. Parece nada, mas o controlador vai passar o tempo todo brigando com esse grau.

## O simulador também pode mentir

Para simular, o computador anda em passos de tempo. Com o método errado, um sistema que deveria conservar energia ganha energia do nada:

![Euler explícito ganha energia e o simplético oscila perto do valor certo](/midia/p10.png)

Nesse teste, um oscilador é simulado de dois jeitos. O Euler explícito usa só os valores antigos e a energia cresce por um fator 1 + (ωh)² a cada passo h, em que ω é a frequência do oscilador. O simplético atualiza a velocidade primeiro, usa a nova para andar, e a energia só balança em torno do valor certo. [Veja a animação de 8 segundos](/midia/p10.mp4); o código está no pacote [Controle-46-60.zip](/midia/controle-46-60.zip). O assunto completo está em [Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/). Nos próximos capítulos vamos usar a versão simplética com passo de 1 ms.

## Onde isso falha

O modelo é plano: não sabe virar nem tombar de lado. E supõe que a roda nunca escorrega. Em piso liso ou com torque alto, essa hipótese quebra antes das equações.

## Treino rápido

1. O corpo cai para a frente. Para que lado a roda solta anda?
2. Que aceleração segura uma vassoura a 45°?
3. O motor torce a roda para a frente com T. O que o corpo sente?
4. Em φ̈ = 349 φ, o que o sinal positivo quer dizer?
5. O modelo é plano. O que ele não sabe fazer?

<details>

<summary>Respostas do treino</summary>

1. Para trás.
2. g, ou 9,81 m/s².
3. −T: um torque para trás.
4. Que o erro alimenta o próprio erro: ele cai.
5. Virar e tombar de lado.

</details>

## Exercícios

**1.** A base precisa acelerar a = g tan θ para segurar a vassoura. Qual é a aceleração para 10°?

<details>
<summary>Resposta 1</summary>

9,81 × tan 10° = 9,81 × 0,1763 = 1,73 m/s².

</details>

**2.** Na haste com massa na ponta, isole s̈ das duas equações.

<details>
<summary>Resposta 2</summary>

Da segunda, θ̈ = (g sen θ − cos θ s̈)/ℓ. Coloque na primeira e junte os termos com s̈: $\ddot s=\frac{F+m\ell\operatorname{sen}\theta\,\dot\theta^2-mg\operatorname{sen}\theta\cos\theta}{M+m\operatorname{sen}^2\theta}$. O denominador nunca zera, então sempre existe solução.

</details>

**3.** Por que um torque positivo do motor inclina o corpo para trás?

<details>
<summary>Resposta 3</summary>

O motor está preso ao corpo. Ao girar a roda para a frente, recebe a reação no sentido contrário, −T na segunda equação. Além disso, a base acelera para a frente e deixa o corpo para trás. No modelo plano, um pulso de 2 mN·m em cada roda por 40 ms levou o eixo 1,57 mm à frente e o pitch 0,975° para trás, comparado à queda sem pulso. No MuJoCo, foram 1,60 mm e 0,99°.

</details>

**4.** Uma peça de 40 g no corpo de 293 g desliza 5 mm para trás. Quanto muda o pitch de equilíbrio?

<details>
<summary>Resposta 4</summary>

O centro de massa recua 40 × 5 / 293 = 0,683 mm. O ângulo muda 0,683/81,76 = 0,00835 rad = 0,48°. O corpo precisa inclinar mais para a frente, então o equilíbrio vai de 1,376° para cerca de 1,86°.

</details>

**Próximo:** [Ficar em pé: PD de pitch](/r180/pd-de-pitch/)
