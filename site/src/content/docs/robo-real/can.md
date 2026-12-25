---
title: "9.20 · CAN: a rede dos motores"
description: "Doze motores, dois fios. O par trançado que ignora ruído, a disputa que ninguém perde, 8 bytes bem gastos e por que o cachorro robô tem uma rede por perna."
---

Um cachorro robô tem doze motores. Se cada um tiver a sua UART, são doze portas na placa e um chicote de fios que quebra na primeira dobra da perna. E todos querem falar mil vezes por segundo, ao lado de cabos que carregam trinta ampères.

Os carros tiveram esse problema nos anos 80. A solução deles está hoje em quase todo motor inteligente: o **CAN**. Dois fios para todo mundo, sem chefe, com conferência de erro feita pelo próprio chip.

**Antes de começar:** [A mensagem chegou inteira?](/robo-real/mensagem-inteira/) e [FOC](/robo-real/foc/), que é o que roda dentro desses motores.

## Dois fios que ignoram barulho

No I2C e na UART, o valor é a tensão do fio em relação ao terra. Um pico do motor entra no fio e vira bit.

No CAN, o valor é a **diferença** entre dois fios, CAN_H e CAN_L, trançados um no outro. O barulho entra nos dois quase igual. Na subtração, ele some:

<cena-3d nome="par-trancado"></cena-3d>

**Na mão.** Para mandar um 0, o chip põe 3,5 V em um e 1,5 V no outro: diferença de 2 V. Um pico soma 4 V aos dois: 7,5 e 5,5. A diferença continua 2 V.

Trançar é o que faz o barulho entrar igual. Fios soltos e separados pegam barulhos diferentes, e aí a mágica acaba.

Nas **duas pontas** do cabo vai um resistor de 120 Ω. Sem ele, o sinal bate no fim do fio e volta, como onda em piscina. O teste leva dez segundos: com tudo desligado, meça entre os dois fios. Dois resistores de 120 em paralelo dão **60 Ω**. Leu 120? Falta um. Leu 40? Sobrou um.

## Todo mundo fala. Quem ganha?

Não existe chefe no CAN. Se dois motores começam a falar no mesmo instante, em outra rede as mensagens se estragariam. Aqui, não:

- O **0** é "dominante": o chip empurra a linha.
- O **1** é "recessivo": o chip só solta.
- Se um manda 0 e outro manda 1, na linha aparece **0**.

Cada um escuta enquanto fala. Mandou 1 e leu 0? Alguém mais importante está falando. Cale a boca e tente depois.

Toda mensagem começa pelo seu **número**, o ID. Então a disputa se resolve nos primeiros bits, e quem tem o número **menor** ganha. A mensagem vencedora nem percebe que houve disputa: não perdeu um bit.

**Na mão.** `0x120` contra `0x140`, em 11 bits:

```text
0x120   0 0 1 0 0 1 0 0 0 0 0
0x140   0 0 1 0 1 0 0 0 0 0 0
linha   0 0 1 0 0             o 0x140 mandou 1, leu 0 e saiu
```

Escolha os números e veja quem fica:

<cena-3d nome="disputa-no-can"></cena-3d>

O ID, então, não é só um nome. É a **prioridade**. Dê os números pequenos ao que não pode esperar: parada de emergência em `0x001`, comandos de motor em `0x1..`, temperatura em `0x7..`.

E dois aparelhos nunca podem mandar o mesmo ID. Eles empatariam na disputa e se atropelariam nos dados.

## O que vai em uma mensagem

| Parte | Bits | Para quê |
|---|---|---|
| início e ID | 12 | a disputa |
| controle | 7 | tamanho e tipo |
| dados | 0 a 64 | **até 8 bytes** |
| CRC | 16 | conferência feita pelo chip |
| confirmação, fim e pausa | 12 | alguém ouviu? |

Ou seja: 47 bits de embalagem para até 64 de conteúdo. E mais uns bits de enchimento: depois de cinco bits iguais, o chip põe um contrário, para os relógios não se perderem. No pior caso são 24. Uma mensagem cheia tem entre 111 e **135 bits**.

O chip cuida do que era trabalho seu no capítulo anterior: moldura, CRC, confirmação e **reenvio automático**. Se qualquer aparelho notar um erro, ele estraga a mensagem de propósito para todos jogarem fora, e quem mandou tenta de novo.

E quem erra demais se cala. O chip conta os próprios erros. Passou de 255, ele sai da rede sozinho, o **bus-off**, para um aparelho doido não derrubar os outros. O programa precisa perceber isso e decidir se volta.

## A conta que decide a fiação

A velocidade máxima do CAN comum é 1 Mbit/s. Parece muito. Cada motor gasta duas mensagens por ciclo: o comando e a resposta.

```python
def bits(n_bytes, pior=True):
    return 47 + 8 * n_bytes + ((34 + 8 * n_bytes - 1) // 4 if pior else 0)

print(f"mensagem de 8 bytes: de {bits(8, False)} a {bits(8)} bits")
print("motores por rede   500 Hz           1000 Hz")
for motores in (3, 4, 6, 12):
    uso = [100 * 2 * motores * hz * bits(8) / 1e6 for hz in (500, 1000)]
    print(f"{motores:16} " + "  ".join(f"{u:5.0f} %{'' if u <= 100 else ' não cabe'}".ljust(15) for u in uso).rstrip())
```

```text
mensagem de 8 bytes: de 111 a 135 bits
motores por rede   500 Hz           1000 Hz
               3    40 %             81 %
               4    54 %            108 % não cabe
               6    81 %            162 % não cabe
              12   162 % não cabe    324 % não cabe
```

Doze motores em uma rede só não cabem nem a 500 Hz. Três cabem a 1000 Hz, apertado. Doze motores divididos por três dá **quatro redes, uma por perna**. É assim que muitos cachorros robôs são montados, e agora você sabe que não é capricho.

Mude os motores e a frequência e veja a fila se formar:

<cena-3d nome="fila-no-can"></cena-3d>

Regra de bolso: fique abaixo de 80%. Perto de 100%, as mensagens de número alto quase nunca conseguem a vez.

Precisa de mais? O **CAN FD** leva até 64 bytes por mensagem e acelera na parte dos dados. Exige que **todos** os aparelhos da rede sejam FD.

## Oito bytes bem gastos

Um comando de motor de perna leva cinco números: posição, velocidade, dureza, amortecimento e torque. Em `float` são 20 bytes. Só cabem 8.

A saída é gastar bits conforme a necessidade. O formato que ficou famoso com o Mini Cheetah do MIT dá 16 bits para a posição e 12 para cada um dos outros: $16+4\times12=64$. Exatos 8 bytes.

Cada número vira uma fração da faixa dele. Posição de −12,5 a 12,5 rad em 16 bits tem degraus de 25/65.535 = 0,0004 rad. Sobra precisão.

```cpp
// arquivo: comando.hpp
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

struct Faixa { float min, max; int bits; };
constexpr Faixa POS{-12.5f, 12.5f, 16}, VEL{-45, 45, 12}, KP{0, 500, 12}, KD{0, 5, 12}, TOR{-18, 18, 12};

inline uint32_t aperta(float v, Faixa f) {
  const float topo = static_cast<float>((1u << f.bits) - 1);
  return static_cast<uint32_t>(std::lround((std::clamp(v, f.min, f.max) - f.min) / (f.max - f.min) * topo));
}
inline float solta(uint32_t n, Faixa f) {
  return f.min + (f.max - f.min) * static_cast<float>(n) / static_cast<float>((1u << f.bits) - 1);
}

struct Comando { float posicao, velocidade, kp, kd, torque; };

inline std::array<uint8_t, 8> empacota(const Comando &c) {
  uint64_t n = aperta(c.posicao, POS);
  n = n << 12 | aperta(c.velocidade, VEL);
  n = n << 12 | aperta(c.kp, KP);
  n = n << 12 | aperta(c.kd, KD);
  n = n << 12 | aperta(c.torque, TOR);
  std::array<uint8_t, 8> b;
  for (int i = 7; i >= 0; i--, n >>= 8) b[i] = static_cast<uint8_t>(n);
  return b;
}

inline Comando desempacota(const std::array<uint8_t, 8> &b) {
  uint64_t n = 0;
  for (uint8_t x : b) n = n << 8 | x;
  auto tira = [&](Faixa f) { const uint32_t v = n & ((1u << f.bits) - 1); n >>= f.bits; return solta(v, f); };
  Comando c;
  c.torque = tira(TOR);
  c.kd = tira(KD);
  c.kp = tira(KP);
  c.velocidade = tira(VEL);
  c.posicao = tira(POS);
  return c;
}
```

```cpp
#include <cstdio>
#include "comando.hpp"

int main() {
  const Comando c{0.8f, 0.0f, 20.0f, 0.5f, -30.0f};           // torque de propósito fora da faixa
  const auto b = empacota(c);
  std::printf("no fio:");
  for (uint8_t x : b) std::printf(" %02X", x);
  const Comando v = desempacota(b);
  std::printf("\nposição %.4f  velocidade %.4f  kp %.2f  kd %.3f  torque %.1f\n",
              v.posicao, v.velocidade, v.kp, v.kd, v.torque);
}
```

```text
no fio: 88 31 80 00 A4 19 A0 00
posição 0.8001  velocidade 0.0110  kp 20.02  kd 0.501  torque -18.0
```

Repare na velocidade: você pediu **zero** e chegou 0,011. Com número par de degraus, o zero cai no meio de dois. Em um motor com amortecimento, isso é um torque minúsculo. Com outra faixa, pode ser um robô que anda sozinho bem devagar.

E as faixas têm de ser **iguais** nos dois lados. Um motor da mesma família com ±65 rad/s lê o mesmo byte e entende outra velocidade. O CRC fecha, a posição está certa e a perna chuta. Confira no manual do **seu** motor.

## No ESP32

O ESP32 tem o controlador CAN por dentro, com o nome de **TWAI**. Falta o chip que mexe nos dois fios, o **transceptor**. Para 3,3 V, o SN65HVD230 é o comum. Ligar CAN_H e CAN_L direto nos pinos não funciona.

```cpp
#include <Arduino.h>
#include "esp_twai.h"
#include "esp_twai_onchip.h"

struct Recebida { uint32_t id; uint8_t tamanho, dados[8]; };

twai_node_handle_t rede = nullptr;
QueueHandle_t caixa;
volatile bool fora_da_rede = false;

bool IRAM_ATTR chegou(twai_node_handle_t no, const twai_rx_done_event_data_t *, void *) {
  Recebida r = {};
  twai_frame_t f = {};
  f.buffer = r.dados;
  f.buffer_len = sizeof r.dados;
  BaseType_t acorda = pdFALSE;
  if (twai_node_receive_from_isr(no, &f) == ESP_OK) {
    r.id = f.header.id;
    r.tamanho = f.header.dlc;
    xQueueSendFromISR(caixa, &r, &acorda);
  }
  return acorda == pdTRUE;
}

bool IRAM_ATTR mudou(twai_node_handle_t, const twai_state_change_event_data_t *e, void *) {
  if (e->new_sta == TWAI_ERROR_BUS_OFF) fora_da_rede = true;
  return false;
}

bool manda(uint32_t id, uint8_t *dados, size_t n) {
  twai_frame_t f = {};
  f.header.id = id;
  f.header.dlc = n;
  f.buffer = dados;
  f.buffer_len = n;
  return twai_node_transmit(rede, &f, 2) == ESP_OK &&
         twai_node_transmit_wait_all_done(rede, 2) == ESP_OK;   // os dados têm de viver até o fim
}

void setup() {
  Serial.begin(115200);
  caixa = xQueueCreate(16, sizeof(Recebida));
  twai_onchip_node_config_t ajuste = {};
  ajuste.io_cfg.tx = GPIO_NUM_4;
  ajuste.io_cfg.rx = GPIO_NUM_5;
  ajuste.io_cfg.quanta_clk_out = GPIO_NUM_NC;
  ajuste.io_cfg.bus_off_indicator = GPIO_NUM_NC;
  ajuste.bit_timing.bitrate = 1000000;
  ajuste.tx_queue_depth = 4;
  ajuste.fail_retry_cnt = 3;                          // não insiste para sempre
  ESP_ERROR_CHECK(twai_new_node_onchip(&ajuste, &rede));
  twai_event_callbacks_t avisos = {};
  avisos.on_rx_done = chegou;
  avisos.on_state_change = mudou;
  ESP_ERROR_CHECK(twai_node_register_event_callbacks(rede, &avisos, nullptr));
  ESP_ERROR_CHECK(twai_node_enable(rede));
}

void loop() {
  static uint8_t conta[1] = {0};
  if (fora_da_rede) { Serial.println("fora da rede: motores param por prazo"); delay(1000); return; }
  conta[0]++;
  if (!manda(0x123, conta, 1)) Serial.println("ninguém confirmou");
  Recebida r;
  while (xQueueReceive(caixa, &r, 0) == pdTRUE) Serial.printf("0x%03lX, %u bytes\n", (unsigned long)r.id, r.tamanho);
  delay(10);
}
```

Este programa compila para o ESP32 comum. Eu não o testei em uma rede de verdade. O primeiro teste seu deve ser com **duas** placas e nenhum motor.

Por que duas? Porque alguém precisa confirmar. Um aparelho sozinho na rede manda, ninguém responde, e ele acha que o cabo está ruim. É o susto clássico da primeira tarde com CAN.

## Qual rede para quê

| | Fios | Velocidade | Confere erro? | Onde se vê |
|---|---|---|---|---|
| UART | 2, uma peça | até alguns Mbit/s | não | GPS, computador |
| I2C | 2 para todos | 0,1 a 1 Mbit/s | não | sensores na placa |
| SPI | 3 + 1 por peça | dezenas de Mbit/s | não | IMU, tela |
| RS-485 | 2 para todos | até uns 10 Mbit/s | não, você faz | servos inteligentes, indústria |
| **CAN** | 2 para todos | 1 Mbit/s | **sim, no chip** | motores, carros |
| CAN FD | 2 para todos | até uns 8 Mbit/s nos dados | sim, no chip | motores novos |
| EtherCAT | cabo de rede | 100 Mbit/s | sim, no chip | braço industrial, humanoide |

O RS-485 usa o mesmo truque dos dois fios trançados, sem o resto. Moldura, CRC e vez de falar ficam por sua conta.

## Onde isso falha

- **Sem prazo no motor.** O CAN garante a mensagem, não a **chegada**. Cabo cortado é silêncio. O próprio motor tem de parar se ficar sem comando, e muitos vêm com essa opção desligada.
- **Velocidades diferentes.** Um aparelho a 500 kbit/s em uma rede de 1 Mbit/s estraga as mensagens de todos.
- **Galho comprido.** A rede é uma linha, com desvios curtos. Em estrela, cada ponta devolve o sinal. A 1 Mbit/s, mantenha os desvios abaixo de uns 30 cm.
- **Terra esquecido.** São dois fios de sinal **e** o terra comum. O par aguenta alguns volts de diferença, não trinta.
- **Reenvio que atrasa.** O chip insiste em uma mensagem velha enquanto a nova espera. Para comando de motor, limite as tentativas.
- **Motores com o ID de fábrica.** Todos vêm com o número 1. Ligue e batize um de cada vez.

## Treino rápido

1. Quem ganha a disputa: `0x200` ou `0x0FF`?
2. Você mede 120 Ω entre os fios, com tudo desligado. O que falta?
3. Um pico de 3 V entra igual nos dois fios. Quanto muda a diferença?
4. Quantos bits tem, no pior caso, uma mensagem de 8 bytes?
5. Por que uma placa sozinha não consegue mandar nada?

<details>

<summary>Respostas do treino</summary>

1. `0x0FF`, o menor.
2. Um dos dois resistores das pontas.
3. Nada.
4. 135.
5. Ninguém confirma o recebimento.

</details>

## Exercícios

**1.** Um braço tem 6 motores em uma rede de 1 Mbit/s, com comando e resposta de 8 bytes. Qual é a maior frequência com 80% de uso?

<details>

<summary>Resposta 1</summary>

$0{,}8\times10^6/(2\times6\times135)=494$ Hz. Por isso 500 Hz é um número tão comum em braços.

</details>

**2.** Uma mensagem de emergência aparece no instante em que uma de 135 bits começou. Quanto ela espera, a 1 Mbit/s?

<details>

<summary>Resposta 2</summary>

Até 0,135 ms. Ninguém interrompe uma mensagem no meio. Depois, ela ganha qualquer disputa.

</details>

**3.** Você quer mandar um ângulo de −π a π com erro menor que 0,001 rad. Quantos bits?

<details>

<summary>Resposta 3</summary>

O erro é meio degrau, então o degrau pode ter 0,002 rad: $6{,}283/0{,}002=3142$ degraus. Bastam 12 bits, que dão 4.096.

</details>

**4.** Mude a faixa de velocidade para o zero sair exato. Qual é o jeito mais simples?

<details>

<summary>Resposta 4</summary>

Usar um número ímpar de valores: divida por $2^{12}-2$ em vez de $2^{12}-1$. O zero vira o valor 2047, e o 4095 fica sem uso. Os **dois** lados têm de mudar juntos.

</details>

**Próximo:** [9.21 · YOLO no ESP32](/robo-real/yolo-no-esp32/)
