---
title: "5.8 · Filtros digitais: tirar o tremor sem chegar tarde"
description: "O filtro mais limpo da bancada fez o robô balançar sem parar. Média móvel, passa-baixa e rejeita-faixa, com o atraso de cada um e o R180 como juiz."
---

Você achou o tremor de 47 Hz. Ligou um filtro forte, o gráfico ficou lindo, e o robô começou a balançar que nem bêbado. O sinal melhorou e o robô piorou. Como pode?

Todo filtro paga a limpeza com **atraso**. A pergunta certa não é "qual limpa mais?", é "qual limpa o suficiente e ainda chega a tempo?". Neste capítulo a gente monta três filtros, mede o atraso de cada um e põe o R180 para julgar.

**Antes de começar:** [Fourier](/controle/fourier/), [resposta em frequência](/controle/resposta-em-frequencia/) e [atraso](/controle/amostragem-e-atraso/).

## Média móvel: fácil e com uma surpresa

Troque cada leitura pela média das últimas $N$. O tremor sobe e desce, e a média de uma volta inteira dele é **zero**.

A surpresa está aí: se as $N$ leituras cobrem uma volta completa, o tremor some por inteiro. A 1000 leituras por segundo, uma volta de 47 Hz dura $1000/47\approx21$ leituras. Com $N=21$, ele quase desaparece.

E o atraso? A média mistura a leitura de agora com a de 20 ms atrás. Em média, ela fala do meio desse intervalo:

$$
\text{atraso}=\frac{N-1}{2}\,h
$$

**Na mão:** $(21-1)/2\times1$ ms $=10$ ms. Para o R180 é muito: o [orçamento inteiro](/controle/amostragem-e-atraso/) dele, do sensor ao motor, é de 8 ms.

## Passa-baixa: um passo na direção do novo

O filtro de um passo só guarda **um** número:

$$
y_k=y_{k-1}+\alpha\,(x_k-y_{k-1}),\qquad \alpha=1-e^{-h/\tau}
$$

É o mesmo que você escreveu [em C++](/robo-real/cpp-na-placa/), e o mesmo resistor com capacitor da eletrônica. $\tau$ é a constante de tempo. O corte, onde sobram 71% do sinal, fica em $f_c=1/(2\pi\tau)$. Com $\tau=10$ ms, são 16 Hz. Para movimentos lentos, o atraso é de cerca de $\tau$.

Quer uma queda mais forte? Use dois números na memória. O **Butterworth** de ordem 2 é o mais comum: plano no que passa e, acima do corte, cai com o **quadrado** da frequência. Dobrou a frequência, sobra um quarto.

## Rejeita-faixa: tirar só o culpado

Se você sabe que o problema é 47 Hz, por que mexer no resto? O **rejeita-faixa**, ou *notch*, faz um buraco estreito em uma frequência e deixa as outras quase em paz.

Para entender como, vale a imagem da lona. Todo filtro digital é uma fração em $z$, a letra do [atraso de uma amostra](/controle/amostragem-e-atraso/). Imagine uma lona esticada sobre o plano dos números complexos:

- Cada **zero** do filtro é um prego que prende a lona no chão.
- Cada **polo** é um mastro que a empurra para cima.
- As frequências moram na borda de um círculo de raio 1. O ponto $z=1$ é 0 Hz; meia-volta é a frequência de Nyquist.

Ande pela borda do círculo: a altura da lona é o ganho do filtro naquela frequência. Ponha o prego em cima do tremor:

<cena-3d nome="lona-do-filtro"></cena-3d>

Com o prego na borda, o ganho ali é **zero**. O mastro logo atrás levanta a lona de volta, e só um pedacinho afunda. Quanto mais perto o mastro, mais estreito o buraco. E o mastro nunca pode chegar na borda: aí o filtro vira um oscilador.

Com o tremor em $\omega_0=2\pi f_0/f_s$ e o mastro em raio $r$, a conta é

$$
H(z)=g\,\frac{1-2\cos\omega_0\,z^{-1}+z^{-2}}{1-2r\cos\omega_0\,z^{-1}+r^2z^{-2}}
$$

e $g$ é escolhido para o ganho em 0 Hz ser 1. Traduzindo $z^{-1}$ por "amostra anterior", vira uma linha de código:

$$
y_k=g\,(x_k-2\cos\omega_0\,x_{k-1}+x_{k-2})+2r\cos\omega_0\,y_{k-1}-r^2\,y_{k-2}
$$

Dois números de entrada, dois de saída na memória. Essa forma se chama **biquad**, e com ela se faz passa-baixa, passa-alta e rejeita-faixa, trocando só os coeficientes.

## A tabela que decide

Sete filtros, um tremor de 47 Hz, 1000 leituras por segundo. Quanto do tremor passa? E quanto se atrasa um movimento de 10 Hz, que é perto de onde a malha do R180 trabalha?

```python
import numpy as np
from scipy.signal import butter, freqz, iirnotch

FS = 1000                                            # Hz

def um_passo(tau):
    a = np.exp(-1 / (FS * tau))
    return [1 - a], [1, -a]

FILTROS = {
    "nenhum": ([1], [1]),
    "média de 21": (np.ones(21) / 21, [1]),
    "um passo, 10 ms": um_passo(0.010),
    "um passo, 30 ms": um_passo(0.030),
    "Butterworth 20 Hz": butter(2, 20, fs=FS),
    "Butterworth 10 Hz": butter(2, 10, fs=FS),
    "rejeita 47 Hz": iirnotch(47, 5, fs=FS),
}

print("filtro              passa de 47 Hz   atraso em 10 Hz")
for nome, (b, a) in FILTROS.items():
    _, H = freqz(b, a, [10, 47], fs=FS)
    volta = abs(np.angle(H[0])) / (2 * np.pi)          # que fração da volta ele atrasa
    print(f"{nome:18} {100 * abs(H[1]):12.1f} % {100 * volta:10.1f} ms, {360 * volta:2.0f} graus")
```

```text
filtro              passa de 47 Hz   atraso em 10 Hz
nenhum                    100.0 %        0.0 ms,  0 graus
média de 21                 1.3 %       10.0 ms, 36 graus
um passo, 10 ms            32.2 %        8.4 ms, 30 graus
um passo, 30 ms            11.3 %       16.7 ms, 60 graus
Butterworth 20 Hz          17.6 %       12.0 ms, 43 graus
Butterworth 10 Hz           4.5 %       25.0 ms, 90 graus
rejeita 47 Hz               0.0 %        0.7 ms,  3 graus
```

O 5 do `iirnotch` é o **fator de qualidade** $Q$: a frequência dividida pela largura do buraco. $47/5\approx9$ Hz de largura.

Se fosse concurso de limpeza, o Butterworth de 10 Hz iria bem. Repare no atraso dele: um quarto de volta.

## O R180 como juiz

O modelo é o mesmo do [capítulo da amostragem](/controle/amostragem-e-atraso/): o corpo que cai, com o PD a 250 Hz. O giroscópio é lido a 1000 Hz, leva um tremor de 1 rad/s e passa pelo filtro. O motor aguenta 25 mN·m em cada roda. Continue no mesmo arquivo:

```python
from scipy.signal import lfilter

def ensaio(b, a, tremor_hz=47, tremor=1.0, atraso_ms=0, segundos=4, dt=1e-4):
    """Desvio do torque (mN·m) e da inclinação (graus) no último segundo. None se caiu."""
    b, a = np.atleast_1d(b).astype(float), np.atleast_1d(a).astype(float)
    memoria = np.zeros(max(len(a), len(b)) - 1)
    theta, omega, u, historia = 0.03, 0.0, 0.0, []
    fila = [0.0] * atraso_ms                         # comandos a caminho do motor
    for ms in range(1000 * segundos):
        giro = omega + tremor * np.sin(2 * np.pi * tremor_hz * ms / 1000)
        filtrado, memoria = lfilter(b, a, [giro], zi=memoria)
        if ms % 4 == 0:
            u = np.clip(0.161 * theta + 0.00599 * filtrado[0], -0.025, 0.025)
        fila.append(u)
        no_motor = fila.pop(0)
        for _ in range(10):
            omega += dt * (349.1 * theta - 10216 * no_motor)
            theta += dt * omega
        if abs(theta) > 1:
            return None
        historia.append((1000 * no_motor, np.degrees(theta)))
    return np.std(historia[-1000:], axis=0)

def folga(b, a):
    """Quantos ms de atraso a mais ele aguenta e ainda para quieto, sem tremor."""
    for ms in range(30):
        r = ensaio(b, a, tremor=0, atraso_ms=ms)
        if r is None or r[1] > 0.05:
            return ms - 1
    return 30

for nome, (b, a) in FILTROS.items():
    torque, corpo = ensaio(b, a)
    sobra = folga(b, a)
    print(f"{nome:18} torque treme {torque:5.2f} mN·m   corpo {corpo:4.2f} graus   "
          + (f"folga {sobra} ms" if sobra >= 0 else "não para quieto"))
```

```text
nenhum             torque treme  4.81 mN·m   corpo 0.03 graus   folga 16 ms
média de 21        torque treme  0.06 mN·m   corpo 0.00 graus   folga 6 ms
um passo, 10 ms    torque treme  1.48 mN·m   corpo 0.01 graus   folga 8 ms
um passo, 30 ms    torque treme  0.49 mN·m   corpo 0.00 graus   folga 3 ms
Butterworth 20 Hz  torque treme  0.76 mN·m   corpo 0.00 graus   folga 4 ms
Butterworth 10 Hz  torque treme 21.09 mN·m   corpo 3.60 graus   não para quieto
rejeita 47 Hz      torque treme  0.00 mN·m   corpo 0.00 graus   folga 15 ms
```

Leia de baixo para cima. O rejeita-faixa zera o tremor e quase não gasta folga. O Butterworth de 10 Hz, que deixava passar só 4,5%, põe o robô para balançar sem parar, com o motor batendo no limite para um lado e para o outro. Nada disso é tremor: é a correção chegando tarde.

E olhe o filtro de um passo com 30 ms. Ele atrasa bastante e mesmo assim o robô para. É que esse filtro nunca passa de um quarto de volta de atraso, enquanto o Butterworth de ordem 2 vai até meia volta. Além disso, o ângulo chega ao PD sem filtro nenhum. Por isso a tabela sozinha não decide: **quem decide é a malha fechada**.

Então é só usar rejeita-faixa em tudo? Mude a rotação do motor:

```python
for hz in (47, 49, 55):
    linha = "   ".join(f"{nome}: {ensaio(*FILTROS[nome], hz)[0]:.2f}" for nome in ("Butterworth 20 Hz", "rejeita 47 Hz"))
    print(f"tremor a {hz} Hz   {linha}")
```

```text
tremor a 47 Hz   Butterworth 20 Hz: 0.76   rejeita 47 Hz: 0.00
tremor a 49 Hz   Butterworth 20 Hz: 0.70   rejeita 47 Hz: 1.61
tremor a 55 Hz   Butterworth 20 Hz: 0.55   rejeita 47 Hz: 3.70
```

O buraco ficou onde estava, e o tremor foi embora de lá. A 55 Hz, o passa-baixa simples ganha com folga. O rejeita-faixa é um atirador de elite: só acerta o que está na mira.

A solução é mirar de novo. O robô **sabe** a rotação do motor, porque tem encoder. Recalcule o $\cos\omega_0$ a cada ciclo e o buraco anda junto. Controladores de drone fazem isso com a rotação de cada hélice. Teste os quatro arranjos:

<cena-3d nome="filtro-no-r180"></cena-3d>

O tremor da cena é inventado e exagerado, para você enxergar. O corpo e o PD são os do modelo.

## O biquad em C++

Este é o filtro que vai para a placa. O teste compara com o que a conta promete:

```cpp
// arquivo: biquad.hpp
#pragma once
#include <cmath>

class RejeitaFaixa {
 public:
  RejeitaFaixa(float leituras_por_s, float raio) : fs_(leituras_por_s), r_(raio) {}

  void mira(float hz) {                          // pode chamar a cada ciclo
    c_ = 2 * std::cos(2 * 3.14159265f * hz / fs_);
    g_ = (1 - r_ * c_ + r_ * r_) / (2 - c_);     // ganho 1 em 0 Hz
  }

  float passo(float x) {
    const float y = g_ * (x - c_ * x1_ + x2_) + r_ * c_ * y1_ - r_ * r_ * y2_;
    x2_ = x1_; x1_ = x;
    y2_ = y1_; y1_ = y;
    return y;
  }

 private:
  float fs_, r_, c_ = 0, g_ = 1;
  float x1_ = 0, x2_ = 0, y1_ = 0, y2_ = 0;
};
```

```cpp
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <initializer_list>
#include "biquad.hpp"

float sobra(float mira_hz, float tremor_hz) {    // maior valor depois que o começo passa
  RejeitaFaixa filtro(1000, 0.97f);
  filtro.mira(mira_hz);
  float maior = 0;
  for (int k = 0; k < 3000; k++) {
    const float y = filtro.passo(std::sin(2 * 3.14159265f * tremor_hz * static_cast<float>(k) / 1000));
    if (k > 2000) maior = std::max(maior, std::abs(y));
  }
  return maior;
}

int main() {
  for (float hz : {1.0f, 47.0f, 55.0f}) std::printf("%4.0f Hz, mira em 47: sobra %.3f\n", hz, sobra(47, hz));
  std::printf("  55 Hz, mira em 55: sobra %.3f\n", sobra(55, 55));
}
```

```text
   1 Hz, mira em 47: sobra 1.000
  47 Hz, mira em 47: sobra 0.000
  55 Hz, mira em 47: sobra 0.863
  55 Hz, mira em 55: sobra 0.000
```

São seis multiplicações por leitura, mais uma conta de cosseno quando a mira muda. Cabe com folga em um [ESP32](/robo-real/esp32/). Se a mira for abaixo de uns 5 Hz, desligue o filtro: o buraco chega perto demais do movimento que você quer, e em 0 Hz o `2 - c_` vira zero.

## Filtrar para o robô ou para o gráfico?

Se a gravação já acabou, existe um truque sem atraso: filtre para a frente e depois de trás para a frente. Os dois atrasos se cancelam. É o `filtfilt` do SciPy.

Ele precisa conhecer o **futuro**. Serve para o gráfico do relatório e nunca para o robô andando. Se o seu filtro funciona no notebook e o robô balança na bancada, confira se não foi isso.

## Como escolher

1. **Conserte a mecânica.** Roda balanceada não atrasa nada.
2. **Confira o filtro que já existe.** Quase toda IMU tem um passa-baixa por dentro. Os atrasos se somam.
3. **Calcule quanto atraso a malha aguenta**, com a [margem de fase](/controle/resposta-em-frequencia/). Gaste uma parte, não tudo.
4. **Um culpado conhecido?** Rejeita-faixa, seguindo a rotação se ela muda.
5. **Ruído espalhado?** Passa-baixa, com o corte mais alto que ainda resolve.
6. **Teste na malha fechada.** Gráfico bonito não é prova.

## Onde isso falha

- **Filtro não desfaz mentira de amostragem.** Se o tremor passou de Nyquist, ele já entrou com outra frequência. Filtre antes, na eletrônica ou lendo mais rápido.
- **Rejeita-faixa em cima da malha.** Um buraco perto da frequência em que a malha trabalha rouba margem de fase. Os 47 Hz estão longe; 8 Hz não estariam.
- **O começo do filtro mente.** A memória nasce em zero, e a primeira saída pode ser um susto. Comece com a memória cheia da primeira leitura.
- **Coeficiente em ponto fixo.** Com corte baixo e leitura rápida, os polos ficam colados na borda, e um arredondamento pode empurrá-los para fora. Use `float` ou mais bits.
- **Derivada depois de pouco filtro.** Derivar multiplica cada frequência por ela mesma. Um tremor de 47 Hz sai 47 vezes maior que o de 1 Hz com a mesma amplitude.

## Treino rápido

**1.** A 500 leituras por segundo, que média móvel apaga 50 Hz? Qual é o atraso?

<details>

<summary>Resposta 1</summary>

$500/50=10$ leituras. O atraso é $4{,}5\times2$ ms $=9$ ms.

</details>

**2.** Um passa-baixa de um passo tem corte em 40 Hz. Qual é o $\tau$, e mais ou menos o atraso?

<details>

<summary>Resposta 2</summary>

$\tau=1/(2\pi\cdot40)\approx4$ ms. O atraso para movimentos lentos é parecido.

</details>

**3.** O que acontece se o raio do polo do rejeita-faixa passar de 1?

<details>

<summary>Resposta 3</summary>

O filtro explode: a saída cresce sozinha, mesmo sem entrada.

</details>

**4.** Qual filtro usar para um tremor de 47 Hz que nunca muda?

<details>

<summary>Resposta 4</summary>

Rejeita-faixa em 47 Hz. Tira o tremor com menos de 1 ms de atraso.

</details>

**5.** Por que não usar `filtfilt` no controle?

<details>

<summary>Resposta 5</summary>

Ele usa leituras que ainda não aconteceram.

</details>

## Exercícios

**1.** Dois filtros em série, um de 5 ms dentro da IMU e um seu de 10 ms. O cálculo leva 2 ms. Quanto atraso, mais ou menos, chega ao motor?

<details>

<summary>Resposta 1</summary>

$5+10+2=17$ ms, para movimentos lentos: o dobro do orçamento de 8 ms do R180. Pode até ficar em pé, mas sem folga para nada. Tire o seu filtro, ou mire só no culpado, e teste na malha.

</details>

**2.** Calcule $2\cos\omega_0$ para 50 Hz a 1000 leituras por segundo.

<details>

<summary>Resposta 2</summary>

$\omega_0=2\pi\cdot50/1000=0{,}314$ rad. $2\cos(0{,}314)=1{,}902$.

</details>

**3.** No programa do juiz, troque o $Q$ de 5 por 1 e por 30. O que muda com o tremor em 49 Hz?

<details>

<summary>Resposta 3</summary>

Com $Q=1$, o buraco tem 47 Hz de largura: pega 49 Hz quase inteiro, mas atrasa mais o movimento. Com 30, tem 1,6 Hz, e o tremor de 49 passa quase todo.

</details>

**4.** O encoder diz a rotação da **roda**, e o motor tem redução de 10 para 1. A roda gira a 5 voltas por segundo. Onde você mira?

<details>

<summary>Resposta 4</summary>

No motor, a $5\times10=50$ Hz, se ele é o culpado. Se a FFT mostrar também um pico em 5 Hz, é a roda, e aí é melhor balancear: 5 Hz está perto demais do movimento do corpo.

</details>

**Próximo:** [5.9 · Linearização, polos e realimentação de estado](/controle/espaco-de-estados/)
