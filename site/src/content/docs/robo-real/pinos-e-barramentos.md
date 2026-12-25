---
title: "9.17 · Os pinos: GPIO, PWM, ADC e encoder"
description: "O robô dá um tranco toda vez que liga, e o programa manda o motor ficar parado já na primeira linha. Pinos que mordem, PWM, servo, ADC e encoder no ESP32."
---

O robô dá um tranco toda vez que liga. Você abre o programa, e a primeira linha manda o motor ficar parado. O tranco vem **antes** dela.

Este capítulo liga o cérebro ao corpo. Você vai escolher os pinos certos, acender, ler, girar um servo, medir a bateria e contar as voltas da roda.

**Antes de começar:** [ESP32: qual placa](/robo-real/esp32/) e [Controle em microcontrolador](/robo-real/microcontrolador/).

## GPIO: um pino que você manda

**GPIO** é "entrada e saída de uso geral". Cada pino faz uma de duas coisas:

- **Saída:** você põe o pino em 0 V ou em 3,3 V.
- **Entrada:** você pergunta se ele está perto de 0 V ou perto de 3,3 V.

Três regras que salvam placas:

1. **O pino é de 3,3 V.** Um sensor de 5 V na entrada pode queimar o chip. Use um conversor de nível ou um divisor com dois resistores.
2. **O pino comanda, não alimenta.** Um LED com resistor, tudo bem: são uns 5 mA. Um motor, um relé ou um servo, nunca.
3. **Entrada solta não é zero.** É uma antena. Ela lê 0 e 1 conforme a sua mão chega perto.

Para a terceira, existe o **pull-up**: um resistor que puxa a linha para 3,3 V quando ninguém fala. O chip tem um por dentro, de umas dezenas de quilo-ohms. O botão, então, liga o pino ao **terra**, e apertado se lê como 0.

```cpp
#include <Arduino.h>

const int LED = 2, BOTAO = 4;
volatile uint32_t apertos = 0, ultimo = 0;

void IRAM_ATTR apertou() {                 // interrupção: curta, sem imprimir nada
  uint32_t agora = millis();
  if (agora - ultimo > 30) apertos = apertos + 1;   // o contato quica por alguns ms
  ultimo = agora;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  pinMode(BOTAO, INPUT_PULLUP);            // solto lê 1, apertado lê 0
  attachInterrupt(digitalPinToInterrupt(BOTAO), apertou, FALLING);
}

void loop() {
  digitalWrite(LED, apertos % 2);          // cada aperto troca o LED
  Serial.println(apertos);
  delay(200);
}
```

`IRAM_ATTR` guarda a função na RAM. Sem isso, ela pode ser chamada bem na hora em que a flash está ocupada, e o chip reinicia.

## Nem todo pino serve

O ESP32 original tem 34 pinos no chip. Vários já têm dono. Passe pela placa e veja quais sobram:

<cena-3d nome="pinos-do-esp32"></cena-3d>

| Pinos do ESP32 | O que acontece | Use? |
|---|---|---|
| 6 a 11 | ligados à flash do programa | **nunca** |
| 16 e 17 | ligados à PSRAM, nos módulos que têm | livres no WROOM, ocupados no WROVER |
| 34 a 39 | só entrada, sem pull-up interno | bons para sensor analógico |
| 0, 2, 5, 12, 15 | lidos na hora de ligar, para escolher o modo | saída, com cuidado |
| 1 e 3 | conversa com o USB | deixe para o monitor |
| 0, 2, 4, 12 a 15, 25 a 27, analógico | o ADC2 divide o circuito com o Wi-Fi | digital sim, analógico não |

O pior deles é o **12**. Se algo o segura em 3,3 V na hora de ligar, o chip escolhe a tensão errada para a flash e não liga. O robô funciona na bancada, você solda um sensor no 12 e a placa "morre". Solte o fio e ela volta.

No S3 a lista é outra: 0, 3, 45 e 46 escolhem o modo; 26 a 32 são da flash; 33 a 37 somem nos módulos com PSRAM de oito vias; 19 e 20 são do USB. **Troque de chip, troque de tabela.**

E há um detalhe de segurança. Enquanto o chip liga ou reinicia, os pinos ficam soltos por um instante. Se um deles habilita os motores, o robô dá um tranco. Ponha um resistor de 10 kΩ do pino de habilitação para o terra: sem programa, motor desligado.

## PWM: ligar e desligar rápido

O capítulo 9.14 já mostrou por que um pino que pisca rápido faz o papel de uma tensão intermediária. No ESP32, quem pisca é o **LEDC**, um periférico que trabalha sozinho.

Você escolhe duas coisas, a **frequência** e o **número de bits**, e elas brigam. O relógio do LEDC é de 80 MHz. Em um período, só cabem tantas batidas:

$$
2^{\text{bits}}\times f\le 80\ \text{MHz}
$$

```python
import math

RELOGIO = 80e6
for uso, f in (("LED", 1_000), ("motor, sem apito", 20_000), ("servo", 50)):
    bits = min(int(math.log2(RELOGIO / f)), 20)      # o ESP32 vai até 20
    print(f"{uso:17} {f:6} Hz  até {bits:2} bits  {2 ** bits:8,} degraus")
```

```text
LED                 1000 Hz  até 16 bits    65,536 degraus
motor, sem apito   20000 Hz  até 11 bits     2,048 degraus
servo                 50 Hz  até 20 bits  1,048,576 degraus
```

Peça 12 bits a 20 kHz e não funciona: seriam 81,9 MHz. A função devolve `false`, e o motor fica parado. Sempre confira o retorno.

```cpp
#include <Arduino.h>

const int IN1 = 25, IN2 = 26, HABILITA = 23;      // uma metade da ponte H DRV8833
const int BITS = 11, TOPO = 1 << BITS;

void motor(float comando) {                       // de -1 a 1
  comando = constrain(comando, -1.0f, 1.0f);
  int ciclo = lroundf(fabsf(comando) * TOPO);
  ledcWrite(IN1, comando > 0 ? ciclo : 0);
  ledcWrite(IN2, comando > 0 ? 0 : ciclo);
}

void setup() {
  Serial.begin(115200);
  pinMode(HABILITA, OUTPUT);
  digitalWrite(HABILITA, LOW);                    // começa desligado
  bool ok = ledcAttach(IN1, 20000, BITS) && ledcAttach(IN2, 20000, BITS);
  if (!ok) { Serial.println("PWM recusado: motor fica desligado"); return; }
  motor(0);
  digitalWrite(HABILITA, HIGH);
}

void loop() {
  motor(0.2f); delay(1000);
  motor(0.0f); delay(1000);
}
```

Exemplo antigo na internet usa `ledcSetup` e `ledcAttachPin`. Essas funções saíram na versão 3 do Arduino para ESP32. Agora é `ledcAttach`, e você fala o **pino**, não mais o canal.

**Faça o primeiro teste com as rodas no ar.**

## Servo: o que conta é a largura do pulso

O servo de aeromodelo também usa PWM, mas lê outra coisa. Ele não liga para a fração do tempo. Ele mede **quantos microssegundos** o pulso ficou em 3,3 V, 50 vezes por segundo.

<cena-3d nome="servo-e-pulso"></cena-3d>

Por volta de 1500 µs ele fica no centro. Os extremos mudam de servo para servo: comece entre 1000 e 2000 µs e abra aos poucos, ouvindo. Servo que ronca parado está empurrando o próprio batente.

Com 14 bits a 50 Hz, um degrau vale 20.000/16.384 = 1,22 µs, cerca de 0,11° em um servo que anda 90° a cada milissegundo a mais de pulso. A folga das engrenagens é bem maior que isso.

## ADC: ler uma tensão

O **ADC** transforma tensão em número. Serve para bateria, potenciômetro e sensor de distância. No ESP32 ele tem 12 bits e três manias:

- só confie entre uns 0,15 V e 3,1 V; perto das pontas a leitura entorta;
- o valor cru varia de chip para chip, então use `analogReadMilliVolts`, que aplica a calibração de fábrica;
- com o Wi-Fi ligado, use só o **ADC1**, pinos 32 a 39.

Uma bateria de duas células chega a 8,4 V. Isso queima o pino. Um divisor com 33 kΩ em cima e 10 kΩ embaixo entrega 8,4 × 10/43 = 1,95 V.

```cpp
#include <Arduino.h>

const int BATERIA = 36;                            // ADC1, só entrada
const float DIVISOR = (33.0f + 10.0f) / 10.0f;

float bateria() {                                  // média de 16 leituras, em volts
  uint32_t soma = 0;
  for (int i = 0; i < 16; i++) soma += analogReadMilliVolts(BATERIA);
  return DIVISOR * soma / 16 / 1000.0f;
}

void setup() { Serial.begin(115200); }

void loop() {
  float v = bateria();
  Serial.printf("%.2f V%s\n", v, v < 6.6f ? "  pare e recarregue" : "");
  delay(1000);
}
```

Meça com o motor parado e com ele puxando. A diferença entre as duas é a queda da [bateria sob carga](/robo-real/motores-e-baterias/), e é ela que reinicia a placa.

## Quando o sensor manda bytes

Um sensor moderno não entrega uma tensão, entrega bytes, e aí os pinos viram uma conversa. São três jeitos comuns:

| | Fios | Bom para | Onde aprender |
|---|---|---|---|
| **I2C** | 2 para todos | sensores lentos, servos, tela pequena | [próximo capítulo](/robo-real/i2c-e-spi/) |
| **SPI** | 3, mais 1 por peça | IMU rápida, cartão, tela | [próximo capítulo](/robo-real/i2c-e-spi/) |
| **UART** | 2, uma peça só | GPS, outra placa, computador | [A mensagem chegou inteira?](/robo-real/mensagem-inteira/) |

## Encoder: deixe o hardware contar

O **PCNT** conta os pulsos sozinho, nos dois sentidos, e filtra ruído. O processador só pergunta o total. O [capítulo 9.14](/robo-real/microcontrolador/) explica a quadratura. A ligação fica assim:

```cpp
#include <Arduino.h>
#include "driver/pulse_cnt.h"

pcnt_unit_handle_t encoder(int a, int b) {
  pcnt_unit_config_t ajuste = {};
  ajuste.low_limit = -32000;
  ajuste.high_limit = 32000;
  ajuste.flags.accum_count = 1;                     // continua a conta depois do limite
  pcnt_unit_handle_t unidade;
  ESP_ERROR_CHECK(pcnt_new_unit(&ajuste, &unidade));
  pcnt_glitch_filter_config_t filtro = {.max_glitch_ns = 1000};
  ESP_ERROR_CHECK(pcnt_unit_set_glitch_filter(unidade, &filtro));

  const int borda[2] = {a, b}, nivel[2] = {b, a};
  for (int i = 0; i < 2; i++) {                     // conta as bordas dos dois canais
    pcnt_chan_config_t c = {};
    c.edge_gpio_num = borda[i];
    c.level_gpio_num = nivel[i];
    pcnt_channel_handle_t canal;
    ESP_ERROR_CHECK(pcnt_new_channel(unidade, &c, &canal));
    auto MAIS = PCNT_CHANNEL_EDGE_ACTION_INCREASE, MENOS = PCNT_CHANNEL_EDGE_ACTION_DECREASE;
    ESP_ERROR_CHECK(pcnt_channel_set_edge_action(canal, i ? MAIS : MENOS, i ? MENOS : MAIS));
    ESP_ERROR_CHECK(pcnt_channel_set_level_action(canal, PCNT_CHANNEL_LEVEL_ACTION_KEEP,
                                                  PCNT_CHANNEL_LEVEL_ACTION_INVERSE));
  }
  ESP_ERROR_CHECK(pcnt_unit_add_watch_point(unidade, ajuste.low_limit));
  ESP_ERROR_CHECK(pcnt_unit_add_watch_point(unidade, ajuste.high_limit));
  ESP_ERROR_CHECK(pcnt_unit_enable(unidade));
  ESP_ERROR_CHECK(pcnt_unit_clear_count(unidade));
  ESP_ERROR_CHECK(pcnt_unit_start(unidade));
  return unidade;
}

pcnt_unit_handle_t esquerda, direita;

void setup() {
  Serial.begin(115200);
  esquerda = encoder(18, 19);
  direita = encoder(16, 17);
}

void loop() {
  int e, d;
  pcnt_unit_get_count(esquerda, &e);
  pcnt_unit_get_count(direita, &d);
  Serial.printf("%d %d\n", e, d);
  delay(100);
}
```

Gire a roda para a frente com a mão. Se o número diminuir, troque os dois pinos. Faça isso **antes** de ligar o motor: com o sinal trocado, o PID acelera na direção do erro.

## O mapa de um robô de duas rodas

Juntando tudo em uma DevKit comum, com o módulo WROOM:

| Peça | Ligação | Pinos |
|---|---|---|
| IMU e controlador de servos PCA9685 | I2C | SDA 21, SCL 22 |
| Ponte H DRV8833, quatro entradas | PWM | 25, 26, 27, 13 |
| Habilitação da ponte | saída, com 10 kΩ para o terra | 23 |
| Encoder esquerdo e direito | PCNT | 18 e 19, 16 e 17 |
| Bateria, pelo divisor | ADC1 | 36 |
| Computador | USB, UART0 | 1 e 3 |

Ficaram de fora os pinos da flash e os que mandam na hora de ligar. Trocou a IMU por uma SPI? Ela quer 18, 19 e 23, que já estão ocupados. No ESP32 dá para levar o SPI a quase qualquer pino, mas monte a tabela **antes** de soldar.

O firmware do R180 ainda não tem esta parte. Hoje ele conversa com o robô simulado, e nenhum pino de motor é acionado. Esta tabela é um ponto de partida, não a fiação do meu robô.

## O resto da caixa de ferramentas

| Periférico | Para que serve |
|---|---|
| **MCPWM** | PWM para motor sem escova, com tempo morto entre as chaves |
| **TWAI (CAN)** | a [rede dos carros e dos motores inteligentes](/robo-real/can/); precisa de um chip transmissor |
| **RMT** | pulsos com tempos exatos: LEDs coloridos, controle remoto, alguns ESCs |
| **I2S** | microfone e alto-falante |
| **USB** no S2, S3 e P4 | a placa vira teclado, serial ou recebe um controle de videogame |

## Onde isso falha

- **Terras separados.** Cada placa com a sua fonte e nenhum fio de terra entre elas: os níveis não significam nada.
- **Pino emprestado do Wi-Fi.** A leitura da bateria no ADC2 funciona na bancada e some quando a rede liga.
- **Confiar no ADC cru.** Duas placas iguais leem a mesma bateria com valores diferentes. Use a leitura calibrada.
- **Contato que quica.** Um aperto vira cinco. Todo botão precisa de um tempo surdo.

## Treino rápido

1. Um botão com `INPUT_PULLUP`, solto. O que se lê?
2. Qual o maior número de bits do PWM a 40 kHz?
3. O pulso do servo sai com 1500 µs. Onde ele fica?
4. Um divisor de 20 kΩ em cima e 10 kΩ embaixo lê 2,5 V no pino. Quanto tem a bateria?
5. Você gira a roda para a frente e a contagem diminui. O que fazer?

<details>

<summary>Respostas do treino</summary>

1. Lê 1. Apertado, 0.
2. 80.000/40 = 2.000 degraus. Cabem 10 bits, que são 1.024.
3. Perto do centro.
4. 2,5 × 30/10 = 7,5 V.
5. Trocar os dois pinos do encoder, antes de ligar o motor.

</details>

## Exercícios

**1.** Um motor precisa de PWM a 25 kHz. Quantos bits cabem, e qual é o menor degrau em uma bateria de 12 V?

<details>

<summary>Resposta 1</summary>

80.000/25 = 3.200, então 11 bits, com 2.048 degraus. Cada um vale 12/2.048 = 5,9 mV.

</details>

**2.** Um encoder dá 1.320 contagens por volta da roda. A roda gira a 3 voltas por segundo, e o programa lê a cada 10 ms. Quantas contagens por leitura? E a 0,2 volta por segundo?

<details>

<summary>Resposta 2</summary>

1.320 × 3 × 0,01 = 39,6. A 0,2 volta por segundo, 2,6: ora 2, ora 3, e a velocidade treme quase 40%. É por isso que baixa velocidade pede filtro ou medida do tempo entre bordas.

</details>

**3.** O robô dá um tranco toda vez que liga. O programa começa com `digitalWrite(HABILITA, LOW)`. Por que não adianta?

<details>

<summary>Resposta 3</summary>

Porque o tranco vem **antes** do programa. Enquanto o chip liga, o pino está solto, e a ponte H lê qualquer coisa. O conserto é de hardware: um resistor do pino para o terra.

</details>

**4.** Um divisor de 100 kΩ e 33 kΩ mede uma bateria de 3 células, com 12,6 V. A tensão no pino é segura? E se o resistor de baixo soltar?

<details>

<summary>Resposta 4</summary>

12,6 × 33/133 = 3,13 V. Não queima, mas passa do trecho confiável do ADC. Um resistor de baixo de 22 kΩ daria 2,27 V. Se ele soltar, o pino vê os 12,6 V pelo resistor de 100 kΩ. A corrente fica perto de 0,1 mA, o que às vezes salva o chip. Não conte com isso: solde bem.

</details>

**Próximo:** [9.18 · I2C e SPI: conversar com os sensores](/robo-real/i2c-e-spi/)
