---
title: "9.18 · I2C e SPI: conversar com os sensores"
description: "O fio está certo, o programa compila e o sensor responde 255 para tudo. Endereços, pull-up, o número que nunca existiu, o fio preso em zero e o anel do SPI."
---

O fio está no lugar, o programa compila e o sensor responde 255 para tudo. Cuidado: ele não está dizendo 255. Ele não está dizendo **nada**, e a linha solta foi lida como oito uns.

Quase todo sensor de robô fala uma de duas línguas: **I2C**, que economiza fio, ou **SPI**, que economiza tempo. Este capítulo mostra as duas no fio, bit a bit, porque é no fio que os defeitos se escondem.

**Antes de começar:** [Os pinos](/robo-real/pinos-e-barramentos/) e [números binários em C++](/robo-real/cpp-na-placa/). Para transformar os bytes em m/s² sem erro, [Ruído e calibração](/estimacao/ruido-e-calibracao/).

## I2C: dois fios e uma lista de endereços

O jeito mais comum de conversar com um sensor é o **I2C** ("i-dois-cê"), com dois fios para todo mundo:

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

Se a chamada não acha ninguém: confira a alimentação, os terras ligados, SDA e SCL trocados e o pull-up, nessa ordem.

### O número que nunca existiu

A aceleração vem em dois bytes, o alto e o baixo. Parece natural ler um e depois o outro. Não faça.

**Na mão.** O valor passa de 255 para 256. Em bytes, de `0x00 0xFF` para `0x01 0x00`. Você lê o alto antes da mudança (`0x00`) e o baixo depois (`0x00`). Resultado: **0**. Na ordem contrária, daria 511. Nenhum dos dois existiu.

A cura é ler **de uma vez**, em uma conversa só. Enquanto ela dura, o sensor segura uma cópia parada. O programa acima lê os 14 bytes assim: aceleração, temperatura e giro do mesmo instante.

E o sinal? `b[4] << 8 | b[5]` monta 16 bits, e o `int16_t` diz que o primeiro bit é o sinal:

```python
def monta(alto, baixo, com_sinal=True):
    n = alto << 8 | baixo
    return n - 65536 if com_sinal and n & 0x8000 else n

for nome, alto, baixo in (("em pé", 0x40, 0x00), ("de cabeça para baixo", 0xC0, 0x00), ("quase zero", 0xFF, 0xF6)):
    cru, certo = monta(alto, baixo, False), monta(alto, baixo)
    print(f"{nome:21} sem sinal {cru:6}   com sinal {certo:6}   {certo / 16384 * 9.81:6.2f} m/s²")
print("rasgado entre 255 e 256:", monta(0x00, 0x00), "ou", monta(0x01, 0xFF))
```

```text
em pé                 sem sinal  16384   com sinal  16384     9.81 m/s²
de cabeça para baixo  sem sinal  49152   com sinal -16384    -9.81 m/s²
quase zero            sem sinal  65526   com sinal    -10    -0.01 m/s²
rasgado entre 255 e 256: 0 ou 511
```

Sem o sinal, um tremor perto de zero vira 65526. O robô acha que foi atropelado.

### O fio preso em zero

Esse defeito já fez muita gente trocar sensor bom. O ESP32 reinicia **no meio** de uma leitura. O sensor não sabe. Ele estava mostrando um 0 e continua com o dedo na linha, esperando o próximo relógio. O ESP32 volta, vê SDA em 0 e conclui que alguém está falando. Os dois esperam para sempre, e desligar e ligar só o ESP32 não resolve.

O jeito é dar pulsos de relógio até o sensor soltar. Escolha onde o reinício pegou e aperte o botão:

<cena-3d nome="fio-preso"></cena-3d>

Nove pulsos bastam sempre: oito bits e a vez da confirmação, quando o sensor é obrigado a soltar.

```cpp
#include <Arduino.h>
#include <Wire.h>

bool solta_i2c(int sda, int scl) {               // chame antes do Wire.begin
  pinMode(sda, INPUT_PULLUP);
  pinMode(scl, OUTPUT_OPEN_DRAIN);
  digitalWrite(scl, HIGH);
  delayMicroseconds(5);
  for (int i = 0; i < 9 && digitalRead(sda) == LOW; i++) {
    digitalWrite(scl, LOW);
    delayMicroseconds(5);
    digitalWrite(scl, HIGH);
    delayMicroseconds(5);
  }
  digitalWrite(scl, LOW);                        // fim de conversa: SDA sobe com SCL em cima
  pinMode(sda, OUTPUT_OPEN_DRAIN);
  digitalWrite(sda, LOW);
  delayMicroseconds(5);
  digitalWrite(scl, HIGH);
  delayMicroseconds(5);
  digitalWrite(sda, HIGH);
  delayMicroseconds(5);
  return digitalRead(sda) == HIGH;
}

void setup() {
  Serial.begin(115200);
  if (!solta_i2c(21, 22)) Serial.println("SDA preso: procure um curto");
  Wire.begin(21, 22, 400000);
}

void loop() {}
```

### Dois sensores com o mesmo endereço

Você comprou três sensores de distância iguais, e os três atendem em `0x29`. Quatro saídas, da mais barata para a mais cara:

1. **O pino de endereço.** Muita peça tem um pino que troca um bit. A MPU-6050 vai de `0x68` para `0x69`.
2. **O segundo I2C.** O ESP32 tem dois, `Wire` e `Wire1`.
3. **Acordar um por vez.** Alguns sensores aceitam endereço novo por software. Segure os outros desligados e batize um a um.
4. **Um multiplexador**, como o TCA9548A. É uma chave de oito posições: você diz em qual ramo quer falar.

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

### Dois baldes que trocam de água

O `transfer(0)` parece estranho: por que mandar zero para ler? Porque no SPI ninguém "lê". Cada lado tem uma fila de oito bits, e as duas filas formam **um círculo**. A cada batida do relógio, um bit sai de cada fila e entra na outra:

<cena-3d nome="anel-do-spi"></cena-3d>

Depois de oito batidas, os bytes trocaram de lugar. Para receber um byte, você **tem** que mandar outro, nem que seja zero. E o contrário: enquanto você manda o número do registrador, está recebendo alguma coisa. É lixo, e o programa joga fora.

### Mais de um sensor

SCK, MOSI e MISO são compartilhados. Cada peça ganha o seu CS, e só a que está com CS em 0 escuta e fala. As outras soltam o MISO.

Dois cuidados que evitam uma tarde perdida:

- Ponha **todos** os CS em 1 antes da primeira conversa. Com um CS solto, duas peças falam juntas no MISO.
- Peças diferentes querem modos e velocidades diferentes. É para isso que serve o `beginTransaction`: ele ajusta antes de cada conversa.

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

| | I2C | SPI |
|---|---|---|
| Fios | 2 para todos | 3, mais 1 por peça |
| Velocidade comum | 100 ou 400 kHz | 1 a 40 MHz |
| Avisa se ninguém ouviu? | sim, o ACK | não |
| Distância | dentro do robô, até uns palmos | curta, na mesma placa |
| Bom para | sensores lentos, servos, tela pequena | IMU rápida, cartão, tela |

E se o I2C estiver no limite? Na ordem: leia só os registradores de que precisa, leia sensores lentos uma vez a cada dez ciclos, passe a IMU para o SPI.

## Onde isso falha

- **Fio longo de I2C ao lado do fio do motor.** Funciona parado e trava andando. Afaste, encurte, trance com o terra.
- **Esperar para sempre.** Um sensor que travou com a linha em 0 prende o programa. Tenha limite de tempo e um plano para quando ele estourar.
- **Usar a última leitura boa.** Se a IMU não respondeu, o valor antigo parece ótimo e está velho. Conte as falhas e corte os motores.
- **O SPI não reclama.** Sem ACK, um sensor desligado devolve `0x00` ou `0xFF` com toda a calma. Leia o `WHO_AM_I` ao ligar e de vez em quando.
- **Nenhum dos dois confere a mensagem.** O ACK diz "ouvi", não diz "ouvi certo". Um bit torto passa. Para isso existe o [próximo capítulo](/robo-real/mensagem-inteira/).
- **Sensor de 5 V no I2C.** O pull-up dele puxa a linha para 5 V, direto no pino de 3,3 V.

:::caution[Compilado, ainda não testado na bancada]
Os programas de Arduino deste capítulo compilam para o ESP32, mas eu não os rodei com um sensor de verdade. Na primeira vez, deixe os motores desligados e confira o endereço e o `WHO_AM_I` antes do resto.
:::

## Treino rápido

1. Endereço `0x40`, escrita. Que byte vai no fio?
2. O pull-up é 2,2 kΩ e a linha tem 200 pF. A subida passa a 400 kHz?
3. Quatro sensores em SPI usam quantos fios de sinal?
4. Os bytes `0xFF 0x9C` formam que número com sinal?
5. Por que o SPI manda um zero para ler?

<details>

<summary>Respostas do treino</summary>

1. `0x40` com um 0 no fim: `0x80`.
2. 0,85 × 2.200 × 200 pF = 374 ns. Não passa dos 300.
3. Sete: três comuns e quatro CS.
4. 65.436 − 65.536 = −100.
5. Porque o relógio só anda quando o ESP32 manda alguma coisa, e os dois bytes trocam de lugar.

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

**3.** Quatro plaquinhas I2C têm pull-up de 4,7 kΩ cada uma. Qual é o resistor da linha? A corrente passa dos 3 mA?

<details>

<summary>Resposta 3</summary>

Em paralelo: 4.700/4 = 1.175 Ω. A corrente é (3,3 − 0,4)/1.175 = 2,5 mA. Ainda passa. Com mais uma placa seriam 3,1 mA, e aí é hora de tirar resistores.

</details>

**4.** Um encoder SPI de 14 bits responde sempre um número par. O que você testa?

<details>

<summary>Resposta 4</summary>

O modo. Lendo na borda errada, a fila anda um bit e o último entra como 0: o número sai em dobro, sempre par. Gire o eixo uma volta e veja se a contagem dá duas.

</details>

**Próximo:** [9.19 · A mensagem chegou inteira?](/robo-real/mensagem-inteira/)
