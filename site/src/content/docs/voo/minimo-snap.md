---
title: "V5 · Trajetórias de mínimo snap"
description: "Você pede ao drone: \"suba um metro\". Agora. A referência salta de 0 para 1 num instante, o que exige velocidade infinita, e isso nenhum motor entrega. O drone sobe, mas do jeito que o…"
---

Você pede ao drone: "suba um metro". Agora. A referência salta de 0 para 1 num instante, o que exige velocidade infinita, e isso nenhum motor entrega. O drone sobe, mas do jeito que o controlador conseguir, e não do jeito que você pediu.

A culpa é do pedido. Qual é a curva mais gentil para subir um metro? E quão rápido dá para pedir antes que ela também vire um pedido impossível?

**Antes de começar:** [trajetórias suaves](/bracos/trajetorias/), [voo pairado](/voo/controle-do-pairado/) e [controle geométrico](/voo/atitude-geometrica/).

## Por que a quarta derivada?

Derivando a posição várias vezes, cada derivada encosta numa parte do drone:

| Derivada da posição | Nome | O que ela pede ao drone |
|---|---|---|
| 1ª | velocidade | nada, em voo sem vento |
| 2ª | aceleração | uma inclinação e um empuxo |
| 3ª | *jerk* (tranco) | uma velocidade de giro |
| 4ª | *snap* | uma aceleração de giro, ou seja, **torque** |

Inclinar é o jeito de o drone acelerar para o lado. Mudar a aceleração é mudar a inclinação, e mudar depressa pede torque. Suavizar o snap é poupar a diferença entre os motores.

## A curva

Queremos ir de 0 a 1 em $T$ segundos, com velocidade, aceleração e jerk nulos nas duas pontas. São oito condições, e a curva deve ter a menor soma possível de snap ao quadrado:

$$
\min_z\int_0^T\big(z^{(4)}\big)^2dt
$$

Se $z$ é a melhor curva, somar qualquer perturbação pequena $\eta$ não pode melhorar. Em primeira ordem, isso exige $\int z^{(4)}\eta^{(4)}dt=0$. Integre por partes quatro vezes, passando as derivadas de $\eta$ para $z$. As bordas somem, porque $\eta$ e suas três primeiras derivadas são zero nas pontas. Sobra $\int z^{(8)}\eta\,dt=0$ para qualquer $\eta$, e isso só acontece se

$$
z^{(8)}=0
$$

Oitava derivada nula quer dizer polinômio de grau sete, no máximo. Oito coeficientes, oito condições. Com $s=t/T$:

$$
z=35s^4-84s^5+70s^6-20s^7
$$

Confira a chegada: 35 − 84 + 70 − 20 = 1.

![Quadricóptero subindo com extremos suaves.](/midia/t56.png)

[Vídeo 3D · Subida com extremos suaves](/midia/t56.mp4)

### Suave não quer dizer possível

Derivando duas vezes, a aceleração é $420\,s^2(1-s)^2(1-2s)/T^2$. O maior valor acontece em $s\approx0{,}276$ e vale

$$
a_{\max}\approx\frac{7{,}51}{T^2}
$$

para cada metro de subida. Na segunda metade ela é igual, com sinal trocado: é a freada. E como um drone freia subindo? Tirando empuxo e deixando a gravidade agir. O máximo que ela oferece é 9,81 m/s². Então

$$
\frac{7{,}51}{T^2}\le9{,}81\quad\Rightarrow\quad T\ge0{,}875\ \text{s}
$$

Abaixo disso, nem com os motores desligados. As hélices deste drone não puxam para baixo.

## Voando

O empuxo soma a gravidade, a aceleração da curva e as correções: $m(g+a_d+12e+6\dot e)$. O ganho 12 dá uma frequência de $\sqrt{12}\approx3{,}5$ rad/s, e o 6 dá um amortecimento de 0,87, um pouco abaixo do crítico. Cada rotor produz $k_f\Omega^2$, com atraso de 50 ms.

```python
import numpy as np
from scipy.integrate import solve_ivp

M, G = 1.2, 9.81                 # kg, m/s²
K_F = 1.2e-5                     # N·s²/rad², empuxo de um rotor
TAU = 0.05                       # s, atraso do motor
ROTACAO_MAX = 950.0              # rad/s

def referencia(t, T):
    s = min(t / T, 1.0)
    altura = 35 * s**4 - 84 * s**5 + 70 * s**6 - 20 * s**7
    velocidade = 140 * s**3 * (1 - s) ** 3 / T
    aceleracao = 420 * s**2 * (1 - s) ** 2 * (1 - 2 * s) / T**2
    return altura, velocidade, aceleracao

def drone(T):
    def derivada(t, x):
        z, v, rotacao = x
        alvo, alvo_v, alvo_a = referencia(t, T)
        aceleracao = alvo_a + 12 * (alvo - z) + 6 * (alvo_v - v)
        empuxo = max(0, M * (G + aceleracao))
        comando = np.clip(np.sqrt(empuxo / (4 * K_F)), 0, ROTACAO_MAX)
        return [v, 4 * K_F * rotacao**2 / M - G, (comando - rotacao) / TAU]
    return derivada

pairado = np.sqrt(M * G / (4 * K_F))
print(f"pairado: {pairado:.0f} rad/s por rotor")
for T in (3.0, 1.5, 0.75, 0.4):
    t = np.linspace(0, 5, 1001)
    z, v, rotacao = solve_ivp(drone(T), (0, 5), [0, 0, pairado], t_eval=t, max_step=0.005).y
    alvo = np.array([referencia(ti, T)[0] for ti in t])
    print(f"T = {T:4.2f} s: erro máx. {1000 * abs(alvo - z).max():6.1f} mm, rotação {rotacao.min():.0f} a {rotacao.max():.0f} rad/s")
```

```
pairado: 495 rad/s por rotor
T = 3.00 s: erro máx.    6.5 mm, rotação 473 a 517 rad/s
T = 1.50 s: erro máx.   31.8 mm, rotação 383 a 583 rad/s
T = 0.75 s: erro máx.  199.3 mm, rotação 2 a 785 rad/s
T = 0.40 s: erro máx.  388.6 mm, rotação 4 a 931 rad/s
```

Em 3 segundos, 6,5 mm de erro. Em 0,75 s, abaixo do nosso limite de 0,875 s, os motores praticamente param tentando frear e o drone erra por 20 cm. A curva continua lindíssima no papel.

Encurte o tempo e veja em que momento a curva bonita vira pedido impossível.

<cena-3d nome="subida-suave"></cena-3d>

![A altura simulada em laranja acompanha de perto a referência em verde.](/midia/p56.png)

[Vídeo 2D · Uma subida de um metro](/midia/p56.mp4) · código no bloco 56 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

**Experimento.** Rode com T = 1,0 e T = 0,875. Preveja a menor rotação em cada caso antes de olhar.

<details>

<summary>O que aconteceu aqui</summary>

Com T = 1,0 s a menor rotação é 114 rad/s e o erro chega a 55 mm. Com T = 0,875 s ela cai para 6 rad/s, e o erro vai a 89 mm. É o limite da conta: no pior instante da freada, quem segura o drone é só a gravidade. E repare que bem antes do limite o atraso de 50 ms do motor já cobra a sua parte.

</details>

## Vários trechos e três dimensões

Com pontos intermediários, cada trecho ganha o seu polinômio. Nas emendas, imponha que posição e derivadas continuem iguais dos dois lados, e resolva todos os coeficientes juntos. É um [problema quadrático](/controle/programacao-quadratica/). Se você mexer nos tempos dos trechos, refaça a checagem de empuxo.

Em 3D, a aceleração pedida vira inclinação pelo [controle geométrico](/voo/atitude-geometrica/), e o torque resultante é repartido entre os rotores. Se a repartição der rotação ao quadrado negativa, a matemática está avisando que o pedido é impossível. Não tire a raiz: aumente o tempo.

## Perto do chão e em alta velocidade

Perto do piso, o ar que desce fica sem ter para onde ir e o mesmo giro produz mais empuxo. É o **efeito solo**. Para medi-lo, mantenha a rotação fixa em várias alturas $h$ e compare com o empuxo longe do chão, na mesma rotação. Ajuste a razão em função de $h/R$, sendo $R$ o raio da hélice, e anote de onde você mediu a altura. Não estenda a curva até o contato.

Em voo rápido aparece o arrasto. Voe nos dois sentidos e compare, para não confundir vento com arrasto nem culpar os motores.

## Onde isso falha

O mínimo snap não conhece limite de motor, obstáculo nem bateria. Ele entrega a curva mais suave que passa pelos pontos, e só. A verificação é por sua conta.

## Treino rápido

1. O que o snap cobra do drone?
2. Como um drone freia enquanto sobe?
3. Por que o polinômio tem grau sete?
4. Você cortou o tempo pela metade. Quanto cresce a aceleração máxima?
5. A curva é a mais suave que existe. Isso garante que o drone consegue segui-la?

<details>

<summary>Respostas do treino</summary>

1. Torque. Snap é aceleração de giro.
2. Tirando empuxo e deixando a gravidade puxar. Por isso o limite é 9,81 m/s².
3. São oito condições, quatro em cada ponta, e um polinômio de grau sete tem oito coeficientes.
4. Quatro vezes.
5. Não. Suave não quer dizer possível: confira o empuxo.

</details>

## Exercícios

**1.** A duração cai de 3 s para 1,5 s. Por quanto se multiplicam velocidade, aceleração, jerk e snap máximos?

<details>

<summary>Resposta 1</summary>

Por 2, 4, 8 e 16. Cada derivada traz mais um fator 1/T.

</details>

**2.** Qual o tempo mínimo, pelo mesmo critério, para subir 4 metros?

<details>

<summary>Resposta 2</summary>

4 × 7,51/T² ≤ 9,81, então T ≥ 1,75 s. Quatro vezes a altura, o dobro do tempo.

</details>

**3.** Qual o empuxo máximo do drone, em relação ao peso, a 950 rad/s?

<details>

<summary>Resposta 3</summary>

(950/495)² ≈ 3,7 vezes o peso. Para acelerar para cima sobra muita folga. O gargalo aqui é a freada.

</details>

**4.** Descer um metro tem o mesmo tempo mínimo que subir?

<details>

<summary>Resposta 4</summary>

Tem. Na descida, a parte que depende da gravidade é o começo, e não o fim, mas o pico de aceleração para baixo é o mesmo: 7,51/T².

</details>

**Próximo:** [V6 · Projeto · Drone com MPC](/voo/drone-com-mpc/)
