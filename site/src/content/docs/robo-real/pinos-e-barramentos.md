---
title: "9.10 · Os pinos: GPIO, PWM, I2C, SPI e UART"
description: "O fio está certo, o programa compila e o sensor responde 255 para tudo. Ele não está dizendo 255: ele não está dizendo nada. Aqui você aprende a falar com cada peça…"
---

O fio está no lugar, o programa compila e o sensor responde 255 para tudo. Cuidado: ele não está dizendo 255. Ele não está dizendo **nada**, e a linha solta foi lida como oito uns.

Este capítulo liga o cérebro ao corpo. Você vai escolher os pinos certos, acender, ler, girar um servo e conversar com uma IMU por dois tipos de fio. E vai ver os sinais no tempo, que é onde os defeitos se escondem.

**Antes de começar:** [ESP32: qual placa](/robo-real/esp32/), [Controle em microcontrolador](/robo-real/microcontrolador/) e [Ruído e calibração](/estimacao/ruido-e-calibracao/), que transforma os bytes do sensor em m/s².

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

O capítulo 9.7 já mostrou por que um pino que pisca rápido faz o papel de uma tensão intermediária. No ESP32, quem pisca é o **LEDC**, um periférico que trabalha sozinho.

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

## I2C: dois fios e uma lista de endereços

Agora as conversas. Um sensor moderno não entrega uma tensão, ele entrega bytes. O jeito mais comum é o **I2C** ("i-dois-cê"), com dois fios para todo mundo:

- **SCL**, o relógio. Quem manda é o ESP32.
- **SDA**, os dados. Uma hora fala o ESP32, outra hora o sensor.

Cada peça tem um **endereço** de 7 bits. A IMU MPU-6050 atende em `0x68`. O PCA9685, que move servos, em `0x40`. O ESP32 chama um endereço, e só o dono responde.

Uma leitura é assim. Queremos o registrador `0x75` da MPU-6050, o `WHO_AM_I`, que responde "quem é você":

1. **Início:** SDA cai enquanto SCL está em cima. Todos prestam atenção.
2. O ESP32 manda o endereço e um bit 0, que quer dizer "vou escrever": `0x68` vira `1101000` + `0` = `0xD0`.
3. **ACK:** o ESP32 solta a linha. Se o sensor existe, ele puxa para 0.
4. O ESP32 manda `0x75`, o registrador que interessa. Outro ACK.
5. **Início de novo**, e o endereço com bit 1, "vou ler": `0xD1`. ACK.
6. O **sensor** assume a linha e manda oito bits: `0x68`.
7. O ESP32 não confirma, que é o jeito de dizer "chega", e faz o **fim**.

Acompanhe bit a bit. Depois troque o endereço e veja o que acontece quando ninguém atende:

<cena-3d nome="conversa-i2c"></cena-3d>

Repare no fim da história com o endereço errado: ninguém puxa a linha, o pull-up a deixa em 1 e a leitura vira `0xFF`, ou seja, 255. É o sensor do começo do capítulo.

### O resistor que ninguém lembra

No I2C, ninguém empurra a linha para 3,3 V. As peças só sabem puxar para 0. Quem traz a linha de volta é um **resistor de pull-up**, e ele tem que encher a capacitância dos fios. É o circuito RC do capítulo de [EDO](/matematica/edo/): a subida é uma curva, não um degrau.

$$
t_{subida}\approx0{,}85\,R\,C
$$

- $R$ é o pull-up, em ohms.
- $C$ é a capacitância da linha, em farads. Cada peça e cada palmo de fio somam.
- $t_{subida}$ é o tempo de ir de 30% a 70% da tensão. A norma aceita 1000 ns a 100 kHz e **300 ns a 400 kHz**.

<cena-3d nome="resistor-do-i2c"></cena-3d>

```python
for r in (1_000, 2_200, 4_700, 10_000, 45_000):
    subida = 0.8473 * r * 100e-12 * 1e9              # ns, com 100 pF de fios e peças
    corrente = (3.3 - 0.4) / r * 1000                # mA que a peça puxa para fazer o 0
    print(f"pull-up {r / 1000:4.1f} kΩ  sobe em {subida:4.0f} ns  puxa {corrente:4.2f} mA  "
          f"100 kHz {'ok ' if subida <= 1000 else 'NÃO'}  400 kHz {'ok' if subida <= 300 else 'NÃO'}")
```

```text
pull-up  1.0 kΩ  sobe em   85 ns  puxa 2.90 mA  100 kHz ok   400 kHz ok
pull-up  2.2 kΩ  sobe em  186 ns  puxa 1.32 mA  100 kHz ok   400 kHz ok
pull-up  4.7 kΩ  sobe em  398 ns  puxa 0.62 mA  100 kHz ok   400 kHz NÃO
pull-up 10.0 kΩ  sobe em  847 ns  puxa 0.29 mA  100 kHz ok   400 kHz NÃO
pull-up 45.0 kΩ  sobe em 3813 ns  puxa 0.06 mA  100 kHz NÃO  400 kHz NÃO
```

O 4,7 kΩ, que todo tutorial manda usar, **não passa** a 400 kHz com 100 pF. E o pull-up de dentro do chip, com uns 45 kΩ, não passa em nenhuma das duas. Pequeno demais também é ruim: a norma garante só 3 mA por peça, o que dá um mínimo perto de 1 kΩ.

As plaquinhas de sensor costumam trazer o próprio resistor. Quatro delas no mesmo fio são quatro resistores em paralelo. Some antes de acrescentar o seu.

### Quem está aí?

O primeiro programa em qualquer I2C novo é a chamada. O segundo é a leitura:

```cpp
#include <Arduino.h>
#include <Wire.h>

const uint8_t IMU = 0x68;

bool escreve(uint8_t registrador, uint8_t valor) {
  Wire.beginTransmission(IMU);
  Wire.write(registrador);
  Wire.write(valor);
  return Wire.endTransmission() == 0;               // 0 quer dizer que alguém confirmou
}

bool le(uint8_t registrador, uint8_t *destino, uint8_t quantos) {
  Wire.beginTransmission(IMU);
  Wire.write(registrador);
  if (Wire.endTransmission(false) != 0) return false;   // false: não solta o fio
  if (Wire.requestFrom(IMU, quantos) != quantos) return false;
  for (int i = 0; i < quantos; i++) destino[i] = Wire.read();
  return true;
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22, 400000);                       // SDA, SCL, Hz
  Wire.setTimeOut(5);                               // ms: sensor travado não trava o robô
  for (uint8_t e = 8; e < 120; e++) {
    Wire.beginTransmission(e);
    if (Wire.endTransmission() == 0) Serial.printf("achei 0x%02X\n", e);
  }
  uint8_t quem = 0;
  if (!le(0x75, &quem, 1)) Serial.println("IMU não respondeu");
  else Serial.printf("WHO_AM_I = 0x%02X\n", quem);
  escreve(0x6B, 0);                                 // a MPU-6050 liga dormindo
}

void loop() {
  uint8_t b[14];                                    // aceleração, temperatura e giro
  if (le(0x3B, b, 14)) {
    int16_t az = (int16_t)(b[4] << 8 | b[5]);       // o byte alto vem primeiro
    Serial.printf("az = %.2f m/s2\n", az / 16384.0f * 9.81f);
  } else Serial.println("sem leitura: não use o valor antigo");
  delay(100);
}
```

Leia os 14 bytes **de uma vez**. Se você ler o byte alto e depois o baixo em duas conversas, o sensor pode atualizar no meio, e o número montado não existiu nunca.

Se a chamada não acha ninguém: confira a alimentação, os terras ligados, SDA e SCL trocados e o pull-up, nessa ordem.

## SPI: mais fios, muito mais pressa

O **SPI** troca economia de fio por velocidade. São quatro:

- **SCK**, o relógio.
- **MOSI**, do ESP32 para o sensor.
- **MISO**, do sensor para o ESP32.
- **CS**, "é com você". Um fio por sensor, e em 0 quer dizer escolhido.

Não há endereço nem ACK. Como cada direção tem o seu fio, os dois falam ao mesmo tempo. E como as linhas são empurradas para cima e para baixo, não há resistor para esperar.

O que precisa ser combinado é o **modo**: com o relógio parado em 0 ou em 1, e se o bit é lido na primeira ou na segunda virada. São quatro combinações. Errar o modo é o defeito clássico. Vamos perguntar o nome de uma ICM-42688-P, que responde `0x47`:

<cena-3d nome="conversa-spi"></cena-3d>

A cena é esta conta. O sensor troca o bit quando o relógio **desce**, então o ESP32 tem que ler quando ele **sobe**:

```python
def ler(resposta, na_subida):
    """O sensor põe o bit na linha e troca na descida do relógio."""
    fila = [(resposta >> k) & 1 for k in range(7, -1, -1)] + [0]     # depois do último, 0
    lidos = fila[:8] if na_subida else fila[1:9]                      # na descida, já trocou
    return int("".join(map(str, lidos)), 2)

for modo, subida in ((0, True), (1, False), (2, False), (3, True)):
    print(f"modo {modo}: li 0x{ler(0x47, subida):02X}")
```

```text
modo 0: li 0x47
modo 1: li 0x8E
modo 2: li 0x8E
modo 3: li 0x47
```

`0x8E` é `0x47` empurrado um bit para a esquerda. Quando um sensor SPI responde sempre o dobro do que devia, você já sabe onde olhar.

```cpp
#include <Arduino.h>
#include <SPI.h>

const int SCK_ = 18, MISO_ = 19, MOSI_ = 23, CS_ = 5;
const SPISettings AJUSTE(8000000, MSBFIRST, SPI_MODE0);     // o sensor aceita modos 0 e 3

void le(uint8_t registrador, uint8_t *destino, size_t quantos) {
  SPI.beginTransaction(AJUSTE);
  digitalWrite(CS_, LOW);
  SPI.transfer(registrador | 0x80);                         // bit alto em 1: quero ler
  for (size_t i = 0; i < quantos; i++) destino[i] = SPI.transfer(0);
  digitalWrite(CS_, HIGH);
  SPI.endTransaction();
}

void setup() {
  Serial.begin(115200);
  pinMode(CS_, OUTPUT);
  digitalWrite(CS_, HIGH);                                  // ninguém escolhido ainda
  SPI.begin(SCK_, MISO_, MOSI_, CS_);
}

void loop() {
  uint8_t quem;
  le(0x75, &quem, 1);
  Serial.printf("WHO_AM_I = 0x%02X, esperado 0x47\n", quem);
  delay(1000);
}
```

O `transfer(0)` parece estranho: por que mandar zero para ler? Porque o relógio só anda quando o ESP32 fala. Ele manda qualquer coisa, só para o sensor ter com o que marcar o tempo.

## Quanto tempo cada conversa rouba

O ciclo do R180 é de 4 ms por leitura. Ler os 14 bytes da IMU custa:

```python
def i2c(bytes_, hz):
    bits = 9 + 9 + 9 + 9 * bytes_ + 3        # endereço, registrador, endereço, dados, início e fim
    return 1000 * bits / hz

def spi(bytes_, hz):
    return 1000 * 8 * (1 + bytes_) / hz      # registrador e dados, sem confirmação

for nome, ms in (("I2C 100 kHz", i2c(14, 100e3)), ("I2C 400 kHz", i2c(14, 400e3)),
                 ("SPI 1 MHz", spi(14, 1e6)), ("SPI 8 MHz", spi(14, 8e6))):
    print(f"{nome:12} {ms:6.3f} ms   {100 * ms / 4:5.1f}% do ciclo de 4 ms")
```

```text
I2C 100 kHz   1.560 ms    39.0% do ciclo de 4 ms
I2C 400 kHz   0.390 ms     9.8% do ciclo de 4 ms
SPI 1 MHz     0.120 ms     3.0% do ciclo de 4 ms
SPI 8 MHz     0.015 ms     0.4% do ciclo de 4 ms
```

É o tempo só no fio. O programa soma mais um pouco. A 100 kHz, só a IMU come 39% do ciclo. Ponha dois encoders I2C e um controlador de servos no mesmo par de fios e acabou.

| | I2C | SPI | UART |
|---|---|---|---|
| Fios | 2 para todos | 3, mais 1 por peça | 2, uma peça só |
| Velocidade comum | 100 ou 400 kHz | 1 a 40 MHz | 115.200 bits/s a alguns Mbit/s |
| Avisa se ninguém ouviu? | sim, o ACK | não | não |
| Distância | dentro do robô, até uns palmos | curta, na mesma placa | alguns metros |
| Bom para | sensores lentos, servos, tela pequena | IMU rápida, cartão, tela | GPS, outra placa, computador |

## UART: a conversa sem relógio

Na **UART** não há fio de relógio. Os dois lados combinam a velocidade antes. São dois fios cruzados: o TX de um vai no RX do outro, e os terras juntos.

Sem relógio e sem ACK, um byte pode se perder ou chegar torto. Quem manda comando de motor assim precisa de uma moldura. A do R180 é esta:

```text
0xA5 0x5A | tipo | tamanho | conteúdo | CRC-16
```

Os dois primeiros bytes marcam o começo. O **CRC** é uma conta feita com o conteúdo: se um bit mudar no caminho, a conta não fecha e a mensagem inteira vai para o lixo. Melhor perder um comando que obedecer a um comando estragado.

## Encoder: deixe o hardware contar

O **PCNT** conta os pulsos sozinho, nos dois sentidos, e filtra ruído. O processador só pergunta o total. O [capítulo 9.7](/robo-real/microcontrolador/) explica a quadratura. A ligação fica assim:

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
| **TWAI (CAN)** | a rede dos carros e dos motores inteligentes; precisa de um chip transmissor |
| **RMT** | pulsos com tempos exatos: LEDs coloridos, controle remoto, alguns ESCs |
| **I2S** | microfone e alto-falante |
| **USB** no S2, S3 e P4 | a placa vira teclado, serial ou recebe um controle de videogame |

## Onde isso falha

- **Terras separados.** Cada placa com a sua fonte e nenhum fio de terra entre elas: os níveis não significam nada.
- **Fio longo de I2C ao lado do fio do motor.** Funciona parado e trava andando. Afaste, encurte, trance com o terra.
- **Esperar para sempre.** Um sensor que travou com a linha em 0 prende o programa. Tenha limite de tempo e um plano para quando ele estourar.
- **Usar a última leitura boa.** Se a IMU não respondeu, o valor antigo parece ótimo e está velho. Conte as falhas e corte os motores.
- **Dois endereços iguais.** Dois sensores `0x68` no mesmo par de fios respondem juntos. Mude o pino de endereço de um deles ou use o segundo I2C.

## Treino rápido

1. Um botão com `INPUT_PULLUP`, solto. O que se lê?
2. Qual o maior número de bits do PWM a 40 kHz?
3. Endereço `0x40`, escrita. Que byte vai no fio?
4. O pull-up é 2,2 kΩ e a linha tem 200 pF. A subida passa a 400 kHz?
5. Quatro sensores em SPI usam quantos fios de sinal?

<details>

<summary>Respostas do treino</summary>

1. Lê 1. Apertado, 0.
2. 80.000/40 = 2.000 degraus. Cabem 10 bits, que são 1.024.
3. `0x40` com um 0 no fim: `0x80`.
4. 0,85 × 2.200 × 200 pF = 374 ns. Não passa dos 300.
5. Sete: três comuns e quatro CS.

</details>

## Exercícios

**1.** A chamada I2C acha a IMU, mas `WHO_AM_I` devolve `0xFF` de vez em quando. O que você mede primeiro?

<details>

<summary>Resposta 1</summary>

A subida das linhas, com osciloscópio ou analisador lógico. `0xFF` é linha solta: alguém não respondeu a tempo. Pull-up fraco, fio longo e alimentação que afunda dão esse sintoma. Um teste barato: baixe para 100 kHz. Se sumir, era a subida.

</details>

**2.** Você tem 1 ms por ciclo para sensores. Cabem uma IMU de 14 bytes e dois encoders de 2 bytes, todos a 400 kHz?

<details>

<summary>Resposta 2</summary>

A IMU leva 156 bits, 0,39 ms. Cada encoder leva 9 + 9 + 9 + 18 + 3 = 48 bits, 0,12 ms. Total: 0,63 ms no fio. Cabe, com pouca folga para o tempo do programa. A 100 kHz seriam 2,5 ms, e não caberia.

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

**Próximo:** [9.11 · Da simulação à bancada](/robo-real/identificar-e-validar/)
