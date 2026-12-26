---
title: "X10 · Fluidos, aerodinâmica e rajadas"
description: "O avião voa a 184 km/h em relação ao chão. Um vento de cauda aparece, e ele começa a descer. O GPS jura que nada mudou. A asa discorda. Quem tem razão?"
---

O avião voa a 184 km/h em relação ao chão. Um vento de cauda aparece, e ele começa a **descer**. O GPS jura que nada mudou. A asa discorda. Quem tem razão?

A asa só sente o ar. Neste capítulo a gente segue uma partícula de fluido, resolve um escoamento à mão e termina soprando vento em um avião simulado.

**Antes de começar:** [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/), [Integrais: somar pequenos pedaços](/matematica/integrais/) e [Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/).

## Acelerar sem que nada mude no tempo

Aperte a ponta de uma mangueira. Em cada lugar, a velocidade da água é constante: um sensor parado mede sempre o mesmo número. Mas uma gota que passa pelo aperto acelera. As duas coisas são verdade.

A velocidade do fluido é um **campo** $u(x,t)$, um valor em cada lugar e instante. A gota percorre $x(t)$. Pela regra da cadeia, a aceleração dela é

$$
\frac{Du}{Dt}=\frac{\partial u}{\partial t}+u\frac{\partial u}{\partial x}
$$

O primeiro termo é o que o sensor vê. O segundo, a **aceleração convectiva**, é o preço de mudar para um lugar mais rápido. Se a água vai de 1 para 3 m/s em 0,1 m, no meio, a 2 m/s, a gota acelera $2\times20=40$ m/s². Quatro vezes a gravidade, em uma mangueira.

Em 3D, soma-se uma parcela por direção: $\dfrac{Du_i}{Dt}=\dfrac{\partial u_i}{\partial t}+\sum_ju_j\dfrac{\partial u_i}{\partial x_j}$.

## Duas leis de contabilidade

Imagine uma caixa fixa no meio do fluido.

**Massa.** O que entra menos o que sai é o que se acumula. Com o teorema da divergência, a conta vale em cada ponto:

$$
\frac{\partial\rho}{\partial t}+\nabla\cdot(\rho\,\mathbf u)=0
$$

Se a densidade $\rho$ é constante, sobra $\nabla\cdot\mathbf u=0$. Na mangueira, área vezes velocidade não muda: metade da área, dobro da velocidade.

**Momento.** É Newton para a gota. As forças por volume são três: a pressão, que empurra de onde é alta para onde é baixa; a **viscosidade** $\mu$, o atrito entre camadas vizinhas; e o peso.

$$
\rho\left[\frac{\partial\mathbf u}{\partial t}+(\mathbf u\cdot\nabla)\mathbf u\right]=-\nabla p+\mu\nabla^2\mathbf u+\rho\,\mathbf g
$$

Essa é a equação de **Navier–Stokes** para um fluido simples (newtoniano), com densidade e viscosidade constantes. Leia como massa vezes aceleração igual a forças. O termo $\nabla^2\mathbf u$ compara a velocidade de um ponto com a média dos vizinhos: camada rápida puxa a lenta, e a lenta freia a rápida.

## Um caso que se resolve à mão: o tubo

Água em um tubo reto de raio $R$, devagar e sem turbulência. A pressão cai $G$ pascais por metro. Pegue um cilindro de água de raio $r$ e 1 m de comprimento, no meio do tubo. Ele não acelera, então as forças empatam:

$$
\underbrace{G\,\pi r^2}_{\text{pressão}}=\underbrace{-\mu\frac{du}{dr}\,2\pi r}_{\text{atrito na lateral}}\quad\Rightarrow\quad\frac{du}{dr}=-\frac{G\,r}{2\mu}
$$

Integre. Na parede a água gruda, $u(R)=0$:

$$
u(r)=\frac{G}{4\mu}(R^2-r^2)
$$

Uma parábola: parada na parede, rápida no centro.

![Partículas em um tubo avançam a velocidades diferentes](/midia/t43.png)

▶ [Animação 3D do escoamento no tubo, 8 s](/midia/t43.mp4)

A vazão soma anéis de área $2\pi r\,dr$:

$$
Q=\int_0^Ru\,2\pi r\,dr=\frac{\pi GR^4}{8\mu}
$$

A velocidade média é metade da do centro. E repare no $R^4$: dez por cento a menos de raio corta a vazão em um terço. Suas artérias mandam lembranças.

Estreite o tubo de baixo e espere os copos.

<cena-3d nome="tubo-e-copo"></cena-3d>

![Perfil parabólico e média sobre o disco](/midia/p43.png)

▶ [Animação 2D do perfil, 8 s](/midia/p43-u04u9.mp4)

```python
import numpy as np

def vazao(R, G, mu, aneis=2000):
    borda = np.linspace(0, R, aneis + 1)
    r = (borda[1:] + borda[:-1]) / 2
    u = G / (4 * mu) * (R**2 - r**2)
    return (u * 2 * np.pi * r * np.diff(borda)).sum()

mu, G = 1.0e-3, 80.0                               # água (Pa·s) e queda de pressão (Pa/m)
for R in [0.002, 0.0018]:
    Q = vazao(R, G, mu)
    media = Q / (np.pi * R**2)
    centro = G * R**2 / (4 * mu)
    reynolds = 1000 * media * 2 * R / mu
    print(f"R = {1000 * R:.1f} mm: vazão {1e6 * Q:.4f} mL/s, fórmula {1e6 * np.pi * G * R**4 / (8 * mu):.4f}, "
          f"média/centro {media / centro:.3f}, Reynolds {reynolds:.0f}")
print("parede x pressão:", round(G * 0.002 / 2 * 2 * np.pi * 0.002, 6), round(G * np.pi * 0.002**2, 6), "N por metro")
```

```text
R = 2.0 mm: vazão 0.5027 mL/s, fórmula 0.5027, média/centro 0.500, Reynolds 160
R = 1.8 mm: vazão 0.3298 mL/s, fórmula 0.3298, média/centro 0.500, Reynolds 117
parede x pressão: 0.001005 0.001005 N por metro
```

A última linha é uma conferência independente: o atrito na parede segura exatamente o que a pressão empurra.

## Do tubo à asa

Quando a viscosidade manda? Compare inércia com viscosidade. Para uma velocidade $U$ e um tamanho $L$, a razão é o **número de Reynolds**, $Re=\rho UL/\mu$, sem unidade. No tubinho deu 160: ela manda bastante. Em uma asa de aeromodelo, centenas de milhares; na de um avião grande, dezenas de milhões.

Mas mesmo com Reynolds enorme o ar gruda na superfície. Há uma camada fina, a **camada limite**, em que a velocidade vai de zero à do ar livre. Em uma placa lisa e sem turbulência, a espessura é da ordem de $L/\sqrt{Re}$.

Se a pressão cresce ao longo da asa, o ar lento da camada limite pode parar e até voltar. O escoamento **descola**. É o estol, e é por isso que a sustentação não cresce para sempre com o ângulo de ataque. O assunto continua em [Aerodinâmica da asa fixa](/voo/asa-aerodinamica/).

Fora da camada limite, sem viscosidade, em regime permanente e com densidade constante, a equação ao longo de uma linha de corrente vira $\rho U\,dU+dp+\rho g\,dz=0$. Integrar dá Bernoulli: $p+\tfrac12\rho U^2+\rho gz$ é constante. Perto da velocidade do som a densidade muda, e essa conta para de valer.

## Uma rajada em um Cessna

A asa usa a velocidade **em relação ao ar**: $V_a=V_{\text{solo}}-W$, com o vento $W$ no mesmo referencial. A sustentação é $L=\tfrac12\rho V_a^2SC_L$. Para pequenas mudanças, a regra do produto dá

$$
\frac{\delta L}{L}\approx\frac{\delta\rho}{\rho}+2\frac{\delta V_a}{V_a}+\frac{\delta C_L}{C_L}
$$

Perdeu 5% de velocidade no ar, perdeu 10% de sustentação.

Teste no JSBSim, com um Cessna 172P a 51 m/s, apontado para o norte. Entre 1 e 3 s, sopra um vento **para o norte**, de cauda, que sobe suavemente até 3 m/s e volta a zero: $W=\tfrac12W_{\max}[1-\cos\pi(t-1)]$. O arquivo é o `vento.py` de [Robotica-38-45.zip](/midia/robotica-38-45.zip) e precisa do pacote `jsbsim`.

```python
from vento import voo

calmo, rajada = voo(0), voo(3)
picos = abs(rajada - calmo).max(axis=0)
print(f"rajada {picos[1]:.2f} m/s -> velocidade {picos[2]:.2f} m/s, altitude {picos[3]:.2f} m, ataque {picos[4]:.3f} graus")
```

```text
rajada 3.00 m/s -> velocidade 2.88 m/s, altitude 2.94 m, ataque 0.094 graus
```

A velocidade no ar **caiu** 2,88 m/s, quase todo o vento: o avião é pesado e não acompanha em 1 s. Ao fim dos 6 s ele está 2,94 m mais baixo do que no voo calmo. Os picos acontecem em instantes diferentes. Você achou a resposta da abertura: os dois instrumentos estão certos, medindo coisas diferentes.

:::note

Aeronáutica costuma usar eixos norte, leste e **baixo** (NED), como nos nossos capítulos de avião. Robôs de chão, braços e drones do livro usam z para cima. Confira o sinal antes de comparar códigos.

:::

## Vento com memória

Turbulência não é um pulso só. Também não é ruído que muda por completo a cada passo: o vento de agora se parece com o de um instante atrás. Um modelo simples esquece aos poucos, com tempo de memória $\tau$:

$$
w_{k+1}=a\,w_k+\sigma\sqrt{1-a^2}\,\xi_k,\qquad a=e^{-h/\tau}
$$

$\xi$ é um sorteio normal e $\sigma$, a intensidade em m/s. Por que a raiz? Para a variância ficar parada: $a^2\sigma^2+\sigma^2(1-a^2)=\sigma^2$. Quem esquece essa raiz e soma $\sigma\xi$ a cada passo cria um furacão.

Isso é a versão amostrada da equação $dw=-w\,dt/\tau+\sqrt{2\sigma^2/\tau}\,dB$, em que $B$ é um passeio aleatório.

A energia desse vento se espalha pelas frequências segundo

$$
S(f)=\frac{4\sigma^2\tau}{1+(2\pi f\tau)^2}
$$

contando só frequências positivas. A potência cai à metade em $f=1/(2\pi\tau)$. A área total é $\sigma^2$. Para medir, o método de Welch corta o registro em pedaços, calcula o espectro de cada um e tira a média.

```python
import numpy as np
from scipy.signal import welch

h, tau, sigma = 0.02, 2.0, 1.5
a = np.exp(-h / tau)
sorteio = np.random.default_rng(7)
vento = np.zeros(80_000)
for k in range(1, len(vento)):
    vento[k] = a * vento[k - 1] + sigma * np.sqrt(1 - a**2) * sorteio.normal()
vento = vento[2000:]                                # joga fora a partida

print("variância:", round(vento.var(), 3), " pedida:", sigma**2)
atraso = round(tau / h)
print("correlação após 2 s:", round(np.corrcoef(vento[:-atraso], vento[atraso:])[0, 1], 3), " teoria:", round(np.exp(-1), 3))
f, S = welch(vento, fs=1 / h, nperseg=4096)
teoria = 4 * sigma**2 * tau / (1 + (2 * np.pi * f * tau)**2)
print("área do espectro:", round(np.trapezoid(S, f), 3))
for alvo in [0.08, 0.5, 2.0]:
    faixa = (f > 0.8 * alvo) & (f < 1.25 * alvo)
    print(f"perto de {alvo} Hz: medido {S[faixa].mean():.4f}, teoria {teoria[faixa].mean():.4f} (m/s)²/Hz")
```

```text
variância: 2.312  pedida: 2.25
correlação após 2 s: 0.374  teoria: 0.368
área do espectro: 2.237
perto de 0.08 Hz: medido 10.4511, teoria 8.4294 (m/s)²/Hz
perto de 0.5 Hz: medido 0.4972, teoria 0.4449 (m/s)²/Hz
perto de 2.0 Hz: medido 0.0289, teoria 0.0284 (m/s)²/Hz
```

A área bate. Em 0,08 Hz há 24% de diferença: são frequências lentas, com poucos ciclos em cada pedaço e poucas linhas na média. Uma potência total certa pode esconder uma distribuição errada. Olhe as duas, e repita com outras sementes.

![Trecho do vento aleatório com memória](/midia/p43-mqjvc.png)

*Um trecho após a partida do filtro.*

▶ [Animação 2D em Manim, 8 s](/midia/p43.mp4)

### De metros para segundos

A turbulência tem tamanho, não tempo. Um redemoinho de $L$ metros atravessado a $U$ m/s dura $\tau=L/U$. Voar mais rápido no mesmo ar sacode em frequência maior.

Os modelos usados em aeronáutica, **Dryden** e **von Kármán**, dão um espectro para cada direção. O filtro acima tem a forma do Dryden longitudinal, que cai com a frequência elevada a −2. O de von Kármán cai com −5/3, mais perto do medido na atmosfera. Os espectros laterais e verticais são diferentes: copiar o mesmo filtro nos três eixos está errado.

**Experimente:** gere o vento com $\tau=0{,}2$ s e a mesma intensidade. Qual deles incomodaria mais um drone, e qual incomodaria mais um avião grande?

<details>

<summary>O que aconteceu aqui</summary>

O vento rápido, de 0,2 s, incomoda mais o **drone**. Ele é leve e responde a sacudidas de 0,5 a 5 Hz, e 54% da energia desse vento está ali. No de 2 s, são 9%.

O vento lento incomoda mais o **avião grande**. Ele é pesado e ignora o que passa depressa, mas acompanha o que demora. Abaixo de 0,1 Hz está 57% da energia do vento de 2 s, e só 8% da do rápido.

A intensidade é a mesma nos dois. O que muda é o ritmo.

</details>

## Onde isso falha

A parábola do tubo vale longe da entrada e sem turbulência, em geral com Reynolds abaixo de uns 2000. A conta da rajada trata o avião como um ponto, mas uma rajada menor que a asa atinge um lado antes do outro e faz rolar. E o vento vertical, que não testamos aqui, muda o ângulo de ataque direto e costuma ser o que mais sacode.

## Treino rápido

1. Um sensor parado na mangueira mede sempre 2 m/s. A água que passa por ele pode estar acelerando?
2. O tubo dobra de raio, com a mesma queda de pressão por metro. Quantas vezes mais água passa?
3. No tubo, onde a água anda mais depressa? E junto à parede?
4. O avião perde 3% de velocidade em relação ao ar. Quanto perde de sustentação, mais ou menos?
5. Seu simulador soma um sorteio novo e independente ao vento a cada passo. O que há de errado?

<details>

<summary>Respostas do treino</summary>

1. Pode. Ela acelera ao mudar de lugar, não com o passar do tempo.
2. 16 vezes: $2^4$.
3. No centro. Junto à parede, ela está parada.
4. Uns 6%: a força vai com o quadrado da velocidade.
5. O vento de verdade tem memória. O próximo instante se parece com este.

</details>

## Exercícios

**1.** O raio do tubo diminui 10%, com o mesmo gradiente de pressão. Quanto resta da vazão? E da velocidade média?

**2.** Um avião pequeno voa a 20 m/s e recebe 2 m/s de vento de cauda. Quanto de sustentação ele perde na hora? Compare a conta exata com a linear.

**3.** Com τ = 2 s, passo de 0,1 s e σ = 3 m/s, qual é o desvio do sorteio a cada passo?

**4.** Redemoinhos de 30 m, voando a 15 m/s: ache τ e a frequência de meia potência. E a 30 m/s?

**5.** Por que um sensor preso ao tubo não detecta a aceleração convectiva?

<details>
<summary>Resposta 1</summary>

0,9⁴ = 0,656, ou 65,6% da vazão. A média cai com o quadrado: 81%. Confira na saída do programa: 0,3298/0,5027 = 0,656.

</details>

<details>
<summary>Resposta 2</summary>

Exata: (18/20)² = 0,81, perda de 19%. Linear: 2 × (−2/20) = −20%. O ponto de diferença é o termo quadrático.

</details>

<details>
<summary>Resposta 3</summary>

3√(1 − e^(−0,1)) = 0,925 m/s. Usar 3 m/s por passo multiplicaria a intensidade do vento por mais de três.

</details>

<details>
<summary>Resposta 4</summary>

τ = 2 s e f = 1/(4π) = 0,080 Hz. A 30 m/s, τ = 1 s e f = 0,159 Hz. Recalcule também o desvio do sorteio, para manter a intensidade.

</details>

<details>
<summary>Resposta 5</summary>

Ele mede ∂u/∂t em um lugar fixo, que é zero em regime permanente. A aceleração convectiva aparece só para quem viaja com a partícula. Dois sensores em lugares diferentes, mais a velocidade, permitem calculá-la.

</details>

**Material para baixar:** [Robotica-38-45.zip](/midia/robotica-38-45.zip) e [Controle-46-60.zip](/midia/controle-46-60.zip), cada um com seu LEIA-ME.md. Referência: [manual do JSBSim](https://jsbsim-team.github.io/jsbsim-reference-manual/) e [código do modelo de ventos](https://github.com/JSBSim-Team/jsbsim/blob/master/src/models/atmosphere/FGWinds.h).

**Próximo:** [X11 · CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/)
