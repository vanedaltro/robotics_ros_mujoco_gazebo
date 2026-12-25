---
title: "9.9 · FOC: mandar torque em um motor de três fios"
description: "Suba no ímã, e três senos viram dois números parados. Clarke, Park, a malha de corrente, as tensões no hexágono e um motor que vira mola, com o código em C++."
---

Empurre a perna de um cachorro robô bom. Ela cede e volta, como se tivesse uma mola. Não tem mola nenhuma: é um motor recebendo ordem de **torque** milhares de vezes por segundo.

O brushless tem três correntes que nunca param quietas. Controlar três senos ao mesmo tempo, com a frequência mudando, seria um inferno. O **FOC**, controle orientado pelo campo, resolve com um truque de ponto de vista: **suba no ímã**. De lá, os três senos viram dois números parados. E número parado qualquer [PI](/controle/pid/) controla.

**Antes de começar:** [motor brushless](/robo-real/motor-brushless/), [mudança de referencial](/robos-moveis/referenciais-no-plano/) e [PID](/controle/pid/).

## A ideia do carrossel

Você está no chão, e uma criança acena de um carrossel. Para você, ela gira. Suba no carrossel: ela está parada, na sua frente.

O campo das bobinas gira, e o ímã gira junto. Quem olha de cima do ímã vê o campo **parado**. São duas mudanças de ponto de vista:

1. **Clarke:** de três fases a 120° para dois eixos comuns, $\alpha$ e $\beta$. Ainda no chão.
2. **Park:** girar esses eixos junto com o ímã. Agora em cima do carrossel. Os eixos novos se chamam **d** e **q**.

<cena-3d nome="subir-no-ima"></cena-3d>

- **d**, de direto, aponta para onde o ímã aponta. Corrente ali só puxa o ímã para fora ou para dentro. **Não faz torque.**
- **q**, de quadratura, está a 90°. É o ângulo do torque máximo, do capítulo anterior. **Toda** corrente ali vira torque.

Então a receita inteira do FOC cabe em uma frase: **mantenha $i_d$ em zero e ponha em $i_q$ o torque que você quer.**

$$
\tau=\tfrac32\,p\,\lambda_m\,i_q=k_t\,i_q
$$

Ficou igual ao motor de escovas. Era esse o objetivo.

## As contas, na mão

Como a soma das três correntes é zero, bastam duas para saber tudo:

$$
i_\alpha=i_A,\qquad i_\beta=\frac{i_A+2i_B}{\sqrt3}
$$

E Park é a rotação de sempre, com o ângulo **elétrico** $\theta$ do ímã:

$$
i_d=i_\alpha\cos\theta+i_\beta\operatorname{sen}\theta,\qquad i_q=-i_\alpha\operatorname{sen}\theta+i_\beta\cos\theta
$$

**Na mão.** O ímã está em 0°, e você mede $i_A=0$ e $i_B=8{,}66$ A. Então $i_C=-8{,}66$.

- Clarke: $i_\alpha=0$ e $i_\beta=2\times8{,}66/1{,}732=10$.
- Park, com $\theta=0$: $i_d=0$ e $i_q=10$ A.

Tudo em q. No nosso motor, $k_t=1{,}5\times7\times0{,}005=0{,}0525$ N·m/A, e o torque é 0,525 N·m. Um quarto de volta elétrica depois, as três correntes serão outras, e $i_q$ continuará 10.

## A malha, de ponta a ponta

A cada 50 microssegundos, 20 mil vezes por segundo:

1. **Meça** duas correntes e o ângulo do ímã.
2. **Clarke e Park:** vire $i_d$ e $i_q$.
3. **Dois PIs:** um leva $i_d$ para zero e o outro leva $i_q$ para o pedido. Eles devolvem tensões $v_d$ e $v_q$.
4. **Park ao contrário:** volte para o chão.
5. **PWM:** diga às seis chaves quanto tempo cada fase fica ligada.

Os ganhos saem da conta, sem chute. Visto de cima do ímã, cada eixo é um resistor com um indutor, de constante $L/R$. Escolha a velocidade da malha, $\omega_c$, e faça

$$
K_p=L\,\omega_c,\qquad K_i=R\,\omega_c
$$

O zero do PI cancela o polo do motor, e a corrente sobe com constante de tempo $1/\omega_c$. **Na mão:** $L=0{,}2$ mH, $R=0{,}2$ Ω e $\omega_c=3000$ rad/s dão $K_p=0{,}6$ V/A e $K_i=600$ V/(A·s). A corrente deve chegar a 63% em 0,33 ms.

Falta um detalhe. Com o motor girando, os eixos se misturam: corrente em q gera tensão em d, e o ímã gera tensão em q. As duas contas são conhecidas, então some-as de antemão, como um [feedforward](/controle/feedforward/):

$$
v_d\mathrel{-}=\omega_eLi_q,\qquad v_q\mathrel{+}=\omega_e(Li_d+\lambda_m)
$$

## O hexágono das tensões

São três fases, e cada uma só pode estar no positivo ou no negativo da bateria. Dá $2^3=8$ combinações: seis puxam em direções diferentes, de 60 em 60 graus, e duas não puxam para lugar nenhum. As seis formam um **hexágono**.

Quer uma direção no meio? Misture as duas vizinhas, cada uma por uma fração do tempo, e complete com as que não fazem nada:

<cena-3d nome="hexagono-das-tensoes"></cena-3d>

O maior círculo que cabe no hexágono tem raio $V/\sqrt3$. Com 24 V, são 13,9 V por fase. Mandar três senos simples no PWM só chegaria a $V/2=12$ V. São 15% a mais de graça, e o truque é uma linha: some às três fases o mesmo valor, para centralizá-las entre 0 e 1. O motor não percebe, porque só sente **diferenças** entre fios.

```python
import numpy as np

V = 24.0
def fracoes(va, vb, vc, centraliza=True):
    fase = np.array([va, vb, vc])
    meio = (fase.max() + fase.min()) / 2 if centraliza else 0
    return 0.5 + (fase - meio) / V

for amplitude in (12.0, 13.8):
    for centraliza in (False, True):
        todas = np.array([fracoes(*(amplitude * np.cos(a - np.radians([0, 120, 240]))), centraliza)
                          for a in np.linspace(0, 2 * np.pi, 721)])
        cabe = todas.min() >= -1e-9 and todas.max() <= 1 + 1e-9
        print(f"{amplitude:4.1f} V   {'centralizado' if centraliza else 'seno simples':13}"
              f" de {todas.min():5.2f} a {todas.max():4.2f}   {'cabe' if cabe else 'NÃO cabe no PWM'}")
```

```text
12.0 V   seno simples  de  0.00 a 1.00   cabe
12.0 V   centralizado  de  0.07 a 0.93   cabe
13.8 V   seno simples  de -0.08 a 1.08   NÃO cabe no PWM
13.8 V   centralizado  de  0.00 a 1.00   cabe
```

## O motor inteiro no computador

Agora tudo junto: motor, ponte e a malha a 20 kHz. O motor da simulação só recebe três tensões, como o de verdade. O controlador só vê duas correntes e um encoder, que pode estar **torto**:

```python
import numpy as np

P, FLUXO, R, L, J = 7, 0.005, 0.2, 0.2e-3, 1e-4      # Wb = V·s, ohm, H, kg·m²
TS, SUB = 50e-6, 10                                  # malha a 20 kHz, motor 10 vezes mais fino
KP, KI = L * 3000, R * 3000
KT = 1.5 * P * FLUXO

def gira(x, y, a):
    return x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a)

def foc(iq_pedido, erro_graus=0.0, tempo=0.004, w=200.0, carga=None):
    """Devolve a história de (t, id, iq, torque). erro_graus é o erro do ângulo elétrico."""
    i_d = i_q = soma_d = soma_q = eixo = 0.0
    historia = []
    for n in range(int(round(tempo / TS))):
        # --- o que o controlador vê ---
        alfa, beta = gira(i_d, i_q, P * eixo)
        ia, ib = alfa, -alfa / 2 + beta * np.sqrt(3) / 2
        medido = P * eixo + np.radians(erro_graus)
        # --- o que ele calcula ---
        d, q = gira(ia, (ia + 2 * ib) / np.sqrt(3), -medido)
        ed, eq = -d, iq_pedido - q
        soma_d, soma_q = soma_d + KI * TS * ed, soma_q + KI * TS * eq
        we = P * w
        vd = KP * ed + soma_d - we * L * q
        vq = KP * eq + soma_q + we * (L * d + FLUXO)
        corta = min(1.0, V / np.sqrt(3) / max(np.hypot(vd, vq), 1e-9))
        va, vb = gira(vd * corta, vq * corta, medido + we * TS / 2)   # mira no meio do período
        # --- o motor de verdade ---
        for _ in range(SUB):
            h, we = TS / SUB, P * w
            ud, uq = gira(va, vb, -P * eixo)
            i_d, i_q = (i_d + h / L * (ud - R * i_d + we * L * i_q),
                        i_q + h / L * (uq - R * i_q - we * (L * i_d + FLUXO)))
            eixo += h * w
        historia.append(((n + 1) * TS, i_d, i_q, KT * i_q))
    return np.array(historia)

h = foc(10)
subida = h[np.argmax(h[:, 2] > 6.32), 0]
print(f"pedi 10 A: 63% em {1000 * subida:.2f} ms, no fim id = {h[-1, 1]:.2f} A, iq = {h[-1, 2]:.2f} A, torque {h[-1, 3]:.3f} N·m")
print()
print("erro do ângulo elétrico   torque     do pedido")
for erro in (0, 10, 30, 60, 90, 120):
    torque = round(foc(10, erro, tempo=0.02)[-1, 3], 3) + 0.0
    print(f"{erro:15}°       {torque:7.3f} N·m {100 * torque / (KT * 10):8.0f} %")
```

```text
pedi 10 A: 63% em 0.35 ms, no fim id = -0.01 A, iq = 10.00 A, torque 0.525 N·m

erro do ângulo elétrico   torque     do pedido
              0°         0.525 N·m      100 %
             10°         0.517 N·m       98 %
             30°         0.455 N·m       87 %
             60°         0.262 N·m       50 %
             90°         0.000 N·m        0 %
            120°        -0.263 N·m      -50 %
```

O eixo gira a uma velocidade fixa na simulação, como se alguém o segurasse a 200 rad/s. Assim só a corrente está em teste.

Olhe a tabela. Com 10° de erro você nem nota. Com 60°, o motor dá **metade** do torque e esquenta igual. Com 90°, nada. Com 120°, o torque vem **ao contrário**: a malha manda frear e o motor acelera.

E lembre dos pares de polos. Os 60° elétricos, com $p=7$, são **8,6° no eixo**. Um encoder colado meio torto basta.

Por isso todo driver de FOC faz uma **calibração** ao ligar: põe corrente só em d, espera o ímã se alinhar e anota "aqui é o zero".

## O motor que vira mola

Com torque na mão, a junta obedece a qualquer lei. A mais famosa em pernas é fingir que existe uma mola e um amortecedor:

$$
i_q=\frac{K\,(\theta_{\text{alvo}}-\theta)-D\,\dot\theta}{k_t}
$$

Dê petelecos no braço, mude a dureza da mola e depois entorte o encoder:

<cena-3d nome="motor-que-vira-mola"></cena-3d>

É a [impedância](/visao/impedancia/) do capítulo de manipulação, agora vista por dentro do motor. E ela só funciona bem com redução baixa: com redução alta, o atrito e a inércia das engrenagens escondem o que o pé está sentindo.

## O coração do FOC em C++

Quatro funções e um PI. É o que roda no microcontrolador:

```cpp
// arquivo: foc.hpp
#pragma once
#include <algorithm>
#include <cmath>

struct Dois { float x, y; };                     // (alfa, beta) ou (d, q)
struct Tres { float a, b, c; };

inline Dois clarke(float ia, float ib) { return {ia, (ia + 2 * ib) * 0.57735027f}; }

inline Dois gira(Dois v, float angulo) {
  const float c = std::cos(angulo), s = std::sin(angulo);
  return {v.x * c - v.y * s, v.x * s + v.y * c};
}

/// Fração do tempo que cada fase fica ligada, de 0 a 1.
inline Tres fracoes(Dois v, float bateria) {
  const float a = v.x, b = -0.5f * v.x + 0.8660254f * v.y, c = -0.5f * v.x - 0.8660254f * v.y;
  const float meio = 0.5f * (std::max({a, b, c}) + std::min({a, b, c}));
  auto liga = [&](float fase) { return std::clamp(0.5f + (fase - meio) / bateria, 0.0f, 1.0f); };
  return {liga(a), liga(b), liga(c)};
}

class MalhaDeCorrente {
 public:
  MalhaDeCorrente(float kp, float ki, float periodo) : kp_(kp), ki_(ki * periodo) {}

  /// Correntes medidas, ângulo elétrico e pedido de iq. Devolve as três frações.
  Tres passo(float ia, float ib, float angulo, float iq_pedido, float bateria) {
    const Dois i = gira(clarke(ia, ib), -angulo);
    const float ed = -i.x, eq = iq_pedido - i.y, limite = bateria * 0.57735027f;
    Dois v{kp_ * ed + soma_.x, kp_ * eq + soma_.y};
    const float tamanho = std::hypot(v.x, v.y);
    if (tamanho > limite) {                      // sem tensão sobrando: corta e não acumula
      v = {v.x * limite / tamanho, v.y * limite / tamanho};
    } else {
      soma_ = {soma_.x + ki_ * ed, soma_.y + ki_ * eq};
    }
    return fracoes(gira(v, angulo), bateria);
  }

 private:
  float kp_, ki_;
  Dois soma_{0, 0};
};
```

```cpp
#include <cstdio>
#include "foc.hpp"

int main() {
  const Dois i = gira(clarke(0.0f, 8.660254f), 0.0f);
  std::printf("conta da mão: id %.2f  iq %.2f\n", std::abs(i.x), i.y);

  // Motor parado, com o ímã em 0,7 rad: em dq, só resistor e indutor.
  MalhaDeCorrente malha(0.6f, 600.0f, 50e-6f);
  Dois real{0, 0};                               // id e iq de verdade
  for (int n = 1; n <= 60; n++) {
    const Dois ab = gira(real, 0.7f);
    const float ib = -0.5f * ab.x + 0.8660254f * ab.y;
    const Tres f = malha.passo(ab.x, ib, 0.7f, 10.0f, 24.0f);
    const float neutro = (f.a + f.b + f.c) / 3;
    const Dois v = gira(clarke(24 * (f.a - neutro), 24 * (f.b - neutro)), -0.7f);
    real.x += 50e-6f / 0.2e-3f * (v.x - 0.2f * real.x);
    real.y += 50e-6f / 0.2e-3f * (v.y - 0.2f * real.y);
    if (n == 7 || n == 20 || n == 60) std::printf("%.2f ms: id %.2f  iq %.2f\n", 0.05 * n, std::abs(real.x), real.y);
  }
}
```

```text
conta da mão: id 0.00  iq 10.00
0.35 ms: id 0.00  iq 6.79
1.00 ms: id 0.00  iq 9.61
3.00 ms: id 0.00  iq 10.00
```

Falta o que depende da placa: ler as correntes **no meio** do PWM, ligar o tempo morto e desligar tudo se a corrente passar do limite. Este código foi testado no computador, com um motor de mentira. Antes de ligar em um motor de verdade, use uma fonte com **limite de corrente**.

## Correr mais que a bateria deixa

O ímã girando gera tensão. No nosso motor, ela empata com os 13,9 V a $13{,}9/(7\times0{,}005)=396$ rad/s, perto de 3800 rpm. Dali para cima, acabou a tensão.

Ou quase. Pondo $i_d$ **negativo**, a bobina empurra contra o ímã e enfraquece o campo dele. O motor gera menos tensão e corre mais, com menos torque e mais calor. É o **enfraquecimento de campo**. Se a malha desligar nessa hora, o ímã volta com tudo e gera mais tensão do que a bateria tem. É assim que se queima uma ponte.

## Onde isso falha

- **Encoder torto ou escorregando.** Metade dos "motores fracos" é isso. Os outros sintomas: esquenta parado e gira melhor para um lado.
- **Medir a corrente na hora errada.** No instante em que uma chave troca, a leitura é lixo.
- **Rápido demais.** A malha de corrente tem um período de atraso, e às vezes dois. Pedir uma malha mais rápida que um décimo do PWM costuma acabar em apito.
- **R e L mudam.** O cobre esquenta e a resistência sobe. O ferro satura e a indutância cai. O integrador conserta parte disso.
- **O motor ainda tem dente.** O FOC faz o torque da **corrente** ser liso. O *cogging* continua lá, e alguns drivers gravam um mapa dele para compensar.

## Treino rápido

**1.** O que faz a corrente em d, em um motor comum de ímã na superfície?

<details>

<summary>Resposta 1</summary>

Nenhum torque, só calor. Negativa, enfraquece o campo do ímã.

</details>

**2.** Com $k_t=0{,}0525$ N·m/A, que $i_q$ dá 0,2 N·m?

<details>

<summary>Resposta 2</summary>

3,8 A.

</details>

**3.** Um motor de 14 pares de polos tem o encoder 2° fora do lugar. Quanto torque ele perde?

<details>

<summary>Resposta 3</summary>

São 28° elétricos. Sobra $\cos28°=0{,}88$: perde 12%.

</details>

**4.** Por que bastam dois sensores de corrente?

<details>

<summary>Resposta 4</summary>

As três correntes somam zero. A terceira é menos a soma das outras.

</details>

**5.** Qual é a maior amplitude por fase com uma bateria de 48 V?

<details>

<summary>Resposta 5</summary>

$48/\sqrt3=27{,}7$ V.

</details>

## Exercícios

**1.** Faça à mão: $i_A=5$, $i_B=5$, $i_C=-10$ A, com o ímã a 60°. Calcule $i_d$ e $i_q$.

<details>

<summary>Resposta 1</summary>

$i_\alpha=5$ e $i_\beta=15/1{,}732=8{,}66$. O vetor tem 10 A e aponta para 60°, em cima do ímã. $i_d=10$ e $i_q=0$. Muito calor e nenhum torque.

</details>

**2.** Um motor tem $R=0{,}1$ Ω e $L=50$ µH. Ache os ganhos para $\omega_c=2000$ rad/s.

<details>

<summary>Resposta 2</summary>

$K_p=0{,}1$ V/A e $K_i=200$ V/(A·s).

</details>

**3.** No programa, tire as duas parcelas com `we` de `vd` e `vq`. O que acontece com a corrente no começo?

<details>

<summary>Resposta 3</summary>

O ímã gera $7\times200\times0{,}005=7$ V, e ninguém compensa. Sem isso, $i_q$ sai para o lado errado antes de o integrador reagir.

</details>

**4.** Uma perna usa este motor, com redução de 6. Você quer que ela pareça uma mola de 20 N·m/rad. Que $K$ entra no motor?

<details>

<summary>Resposta 4</summary>

O ângulo do motor é 6 vezes o da perna, e o torque é 6 vezes menor. $K=20/36=0{,}56$ N·m/rad.

</details>

**Próximo:** [9.10 · Tempo real, SIL e HIL](/robo-real/tempo-real/)
