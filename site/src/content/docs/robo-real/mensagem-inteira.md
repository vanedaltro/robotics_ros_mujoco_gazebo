---
title: "9.19 · A mensagem chegou inteira?"
description: "Um bit virou no cabo, e 0,5 m/s virou um número com 38 zeros. Moldura, soma, CRC na mão, confirmação e o receptor completo em C++, no formato do R180."
---

O computador manda "ande a 0,5 m/s". O motor dá um estalo elétrico, um único bit vira no cabo, e a placa recebe um número com **38 zeros**. Ela não reclama. Para ela, chegaram quatro bytes, e quatro bytes são um número.

O cabo erra. Pouco, mas erra, e um robô manda milhares de mensagens por minuto. Este capítulo ensina a placa a responder três perguntas antes de obedecer: onde a mensagem começa? Chegou certa? E se não chegar nada?

**Antes de começar:** [I2C e SPI](/robo-real/i2c-e-spi/), [máquina de estados](/robo-real/maquina-de-estados/) e [probabilidade](/matematica/probabilidade/).

## O estrago de um bit

```python
import struct

def vira(numero, bit):
    n, = struct.unpack("<I", struct.pack("<f", numero))
    return struct.unpack("<f", struct.pack("<I", n ^ (1 << bit)))[0]

for bit in (0, 20, 23, 25, 30, 31):
    print(f"bit {bit:2} virado: 0.5 vira {vira(0.5, bit):.8g}")
```

```text
bit  0 virado: 0.5 vira 0.50000006
bit 20 virado: 0.5 vira 0.5625
bit 23 virado: 0.5 vira 1
bit 25 virado: 0.5 vira 0.03125
bit 30 virado: 0.5 vira 1.7014118e+38
bit 31 virado: 0.5 vira -0.5
```

Uns nem se notam. Outros dobram a velocidade, invertem o sentido ou pedem o impossível. E todos são números válidos.

## UART: a conversa sem relógio

O caminho mais comum entre duas placas é a **UART**. São dois fios cruzados, o TX de um no RX do outro, e os terras juntos. Não há fio de relógio: os dois lados combinam a velocidade antes.

Cada byte leva uma escolta: um bit de início, oito de dados e um de fim. São **10 bits por byte**.

**Na mão.** A mensagem maior do R180, a que leva as leituras do simulador para a placa, tem 158 bytes: 1.580 bits. A 115.200 bits por segundo, são 13,7 ms. O ciclo é de 8 ms. Não cabe, e nenhum ajuste no controle conserta isso. A 921.600, são 1,7 ms.

## A moldura

Os bytes chegam em fila, sem ponto nem vírgula. Se a placa ligou no meio de uma mensagem, como ela sabe onde começa a próxima? Com uma **moldura**. A do R180 é esta:

```text
0xA5 0x5A | tipo | tamanho | conteúdo | CRC-16
```

- **Marca:** dois bytes fixos que dizem "começa aqui".
- **Tipo:** o que é. Leitura, comando, erro.
- **Tamanho:** quantos bytes de conteúdo vêm.
- **CRC:** a prova de que nada mudou. Já chegamos nele.

Quem lê é uma [máquina de estados](/robo-real/maquina-de-estados/): espera a marca, lê o tipo, lê o tamanho, junta o conteúdo, confere. Estrague um byte e veja a mensagem inteira ir para o lixo e a seguinte se salvar:

<cena-3d nome="moldura-no-fio"></cena-3d>

E se `0xA5 0x5A` aparecer **dentro** do conteúdo? Pode acontecer. Se a placa estiver em sincronia, não tem problema: ela está contando bytes, não procurando a marca. Se ligou no meio e caiu nessa falsa marca, a conferência não fecha, ela descarta e procura a próxima. Perde uma mensagem, não o juízo.

## Conferir somando: quase bom

A ideia mais simples: some todos os bytes e mande o total. Quem recebe soma de novo e compara.

**Na mão.** `01 02 03` soma 6. Agora troque dois bytes de lugar: `03 02 01`. Soma 6 também. A velocidade da roda esquerda foi para a direita, e a conta fechou.

A soma não enxerga **ordem**, e se engana quando um byte aumenta e outro diminui.

## CRC: conferir dividindo

O **CRC** usa a mesma ideia da prova dos nove, com divisão no lugar da soma. A mensagem inteira é um número enorme. Divida por um número combinado e mande o **resto**. Trocar bytes de lugar muda o número, e muda o resto.

Para o chip fazer rápido, a divisão é sem "vai um": subtrair vira **XOR** (iguais dão 0, diferentes dão 1).

**Na mão.** Mensagem `1101`, divisor `1011`. O divisor tem 4 bits, então o resto tem 3. Acrescente três zeros e divida:

```text
1101000
1011        começa com 1: aplica o divisor
-------
0110000
 1011
-------
0011100
  1011
-------
0001010
   1011
-------
0000001     sobrou 001
```

Você manda `1101` e, no lugar dos zeros, o resto: `1101001`. Quem recebe divide os sete bits e tem de sobrar **zero**. Vire bits e veja se a conta percebe:

<cena-3d nome="divisao-do-crc"></cena-3d>

Com um ou dois bits virados, sempre sobra alguma coisa. Com três, algumas combinações enganam. O nosso divisor é pequeno, só para caber na mão. O do R180 tem 17 bits, e o resto tem 16: é o **CRC-16**. Com mensagens do nosso tamanho, ele pega:

- **todo** erro de 1 ou 2 bits;
- **todo** erro em número ímpar de bits;
- **toda** rajada de até 16 bits seguidos;
- do resto, deixa passar 1 em cada 65.536.

Faz a mesma prova com os dois:

```python
import random

random.seed(4)
def soma8(m):
    return sum(m) & 0xFF

def crc16(m, crc=0xFFFF):
    for byte in m:
        crc ^= byte << 8
        for _ in range(8):
            crc = (crc << 1 ^ 0x1021 if crc & 0x8000 else crc << 1) & 0xFFFF
    return crc

def um_bit(m):
    m[random.randrange(len(m))] ^= 1 << random.randrange(8)
def dois_bits(m):
    for k in random.sample(range(8 * len(m)), 2):
        m[k // 8] ^= 1 << k % 8
def troca(m):
    a, b = random.sample(range(len(m)), 2)
    m[a], m[b] = m[b], m[a]
def rajada(m):
    k = random.randrange(len(m) - 1)
    m[k], m[k + 1] = random.randrange(256), random.randrange(256)

print("CRC de '123456789':", hex(crc16(b"123456789")))
print("estrago             enganou a soma   enganou o CRC")
for nome, estraga in (("um bit", um_bit), ("dois bits", dois_bits), ("bytes trocados", troca), ("rajada de 2 bytes", rajada)):
    soma = crc = total = 0
    for _ in range(20_000):
        certa = bytearray(random.randbytes(16))
        torta = bytearray(certa)
        estraga(torta)
        if torta == certa:
            continue
        total += 1
        soma += soma8(torta) == soma8(certa)
        crc += crc16(torta) == crc16(certa)
    print(f"{nome:18} {100 * soma / total:13.1f} % {100 * crc / total:13.1f} %")
```

```text
CRC de '123456789': 0x29b1
estrago             enganou a soma   enganou o CRC
um bit                       0.0 %           0.0 %
dois bits                    6.4 %           0.0 %
bytes trocados             100.0 %           0.0 %
rajada de 2 bytes            0.3 %           0.0 %
```

O `0x29B1` da primeira linha é o valor de conferência desse CRC. Existem dezenas de CRC-16 diferentes: mudam o divisor, o valor inicial, a ordem dos bits. Antes de culpar o cabo, calcule o de `123456789` dos dois lados.

E um aviso: o CRC pega **azar**, não **má intenção**. Quem quer enganar calcula o CRC certo da mensagem falsa. Contra isso é preciso assinatura com senha.

## Chegou estragada. E agora?

Jogar fora é só metade da resposta. A outra metade depende do que a mensagem é:

| Mensagem | Se perder | O que fazer |
|---|---|---|
| comando de velocidade, 50 vezes por segundo | a próxima chega em 20 ms | nada, siga em frente |
| leitura de sensor | idem | nada, mas conte as perdas |
| "mude o ganho para 3" | o robô fica com o ganho velho | confirmar e repetir |
| "ligue os motores" | você acha que ligou | confirmar e repetir |

Para comando que se repete, reenviar é **pior**: chega atrasado e fora de ordem. Mande o novo.

Para o que acontece uma vez só, use **confirmação** (ACK): quem recebe responde "recebi a número 7". Sem resposta em 50 ms, mande a 7 de novo. O número importa. Se quem se perdeu foi a *confirmação*, a mensagem chega duas vezes, e "avance 10 cm" duas vezes são 20 cm. Com o número, a placa vê que a 7 é repetida, confirma e não faz de novo.

## E se não chegar nada?

O cabo soltou. A última mensagem dizia "ande a 0,5 m/s". Sem ninguém para dizer o contrário, o robô anda até a parede.

Todo comando tem **validade**. Passou de 100 ms sem mensagem boa, os motores param. Quantas perdas seguidas isso tolera? A 50 mensagens por segundo, cinco. Com um cabo péssimo, que estraga 10% delas:

$$
P(\text{cinco seguidas})=0{,}1^5=0{,}00001
$$

São 50 chances por segundo, então uma parada falsa a cada meia hora, mais ou menos. Se o cabo é bom, nunca. Se está acontecendo, conserte o cabo; não aumente o prazo.

## O receptor em C++

O formato é o do R180. Um byte de cada vez, sem alocar memória:

```cpp
// arquivo: moldura.hpp
#pragma once
#include <cstddef>
#include <cstdint>
#include <span>

constexpr std::size_t EXTRA = 6;                 // marca, tipo, tamanho e CRC

constexpr uint16_t crc16(uint16_t crc, uint8_t byte) {
  crc ^= static_cast<uint16_t>(byte << 8);
  for (int i = 0; i < 8; i++) crc = static_cast<uint16_t>(crc & 0x8000 ? crc << 1 ^ 0x1021 : crc << 1);
  return crc;
}

/// Escreve a moldura e devolve quantos bytes ela tem. Zero se não couber.
inline std::size_t monta(std::span<uint8_t> saida, uint8_t tipo, std::span<const uint8_t> conteudo) {
  if (conteudo.size() > 255 || saida.size() < conteudo.size() + EXTRA) return 0;
  std::size_t n = 0;
  uint16_t crc = 0xFFFF;
  auto poe = [&](uint8_t b) { saida[n++] = b; crc = crc16(crc, b); };
  saida[n++] = 0xA5;
  saida[n++] = 0x5A;
  poe(tipo);
  poe(static_cast<uint8_t>(conteudo.size()));
  for (uint8_t b : conteudo) poe(b);
  const uint16_t fim = crc;
  saida[n++] = static_cast<uint8_t>(fim >> 8);
  saida[n++] = static_cast<uint8_t>(fim);
  return n;
}

class Receptor {
 public:
  uint32_t boas = 0, ruins = 0;

  uint8_t tipo() const { return tipo_; }
  std::span<const uint8_t> conteudo() const { return {conteudo_, tamanho_}; }

  /// Verdadeiro quando este byte completa uma mensagem certa.
  bool recebe(uint8_t b) {
    if (estado_ >= Estado::Tipo) crc_ = crc16(crc_, b);
    switch (estado_) {
      case Estado::Marca1: if (b == 0xA5) estado_ = Estado::Marca2; return false;
      case Estado::Marca2:
        crc_ = 0xFFFF;
        estado_ = b == 0x5A ? Estado::Tipo : b == 0xA5 ? Estado::Marca2 : Estado::Marca1;
        return false;
      case Estado::Tipo: tipo_ = b; estado_ = Estado::Tamanho; return false;
      case Estado::Tamanho:
        tamanho_ = b;
        lidos_ = 0;
        estado_ = b ? Estado::Conteudo : Estado::Crc1;
        return false;
      case Estado::Conteudo:
        conteudo_[lidos_++] = b;
        if (lidos_ == tamanho_) estado_ = Estado::Crc1;
        return false;
      case Estado::Crc1: estado_ = Estado::Crc2; return false;
      case Estado::Crc2: break;
    }
    estado_ = Estado::Marca1;
    const bool certa = crc_ == 0;                // com o CRC incluído, o resto é zero
    ++(certa ? boas : ruins);
    return certa;
  }

 private:
  enum class Estado { Marca1, Marca2, Tipo, Tamanho, Conteudo, Crc1, Crc2 };
  Estado estado_ = Estado::Marca1;
  uint8_t tipo_ = 0, tamanho_ = 0, lidos_ = 0, conteudo_[255] = {};
  uint16_t crc_ = 0;
};
```

O teste joga no receptor o que um cabo de verdade joga: lixo, uma mensagem boa, uma com um bit virado e outra boa.

```cpp
#include <cstdio>
#include <cstring>
#include <vector>
#include "moldura.hpp"

int main() {
  std::vector<uint8_t> fio = {0x00, 0xA5, 0x13};             // lixo, com meia marca no meio
  auto manda = [&](float velocidade, int estraga) {
    uint8_t conteudo[4], quadro[4 + EXTRA];
    std::memcpy(conteudo, &velocidade, 4);
    const std::size_t n = monta(quadro, 2, conteudo);
    if (estraga >= 0) quadro[estraga] ^= 0x40;
    fio.insert(fio.end(), quadro, quadro + n);
  };
  manda(0.5f, -1);
  manda(0.6f, 7);                                            // um bit virado no conteúdo
  manda(0.7f, -1);

  Receptor r;
  for (uint8_t b : fio) {
    if (!r.recebe(b)) continue;
    float v;
    std::memcpy(&v, r.conteudo().data(), 4);
    std::printf("tipo %d, velocidade %.1f\n", r.tipo(), v);
  }
  std::printf("boas %u, ruins %u, bytes no fio %zu\n", unsigned(r.boas), unsigned(r.ruins), fio.size());
}
```

```text
tipo 2, velocidade 0.5
tipo 2, velocidade 0.7
boas 2, ruins 1, bytes no fio 33
```

O 0,6 nunca chegou ao motor. É esse o serviço.

## Onde isso falha

- **O tamanho também estraga.** Se um bit virar no campo de tamanho, o receptor espera bytes que não vêm e engole a mensagem seguinte. Ele se recupera sozinho, mas perde duas. Um prazo entre bytes ajuda.
- **Estrutura copiada direto.** Mandar uma `struct` inteira funciona até as duas pontas terem compiladores diferentes. Confira o tamanho com `static_assert`.
- **Versões diferentes.** A placa tem o programa de ontem, e o computador, o de hoje. O CRC fecha, e os campos trocaram. Ponha um número de versão no começo da conversa.
- **Contar e não olhar.** O número de mensagens ruins é o melhor termômetro do cabo. Mostre-o na tela.
- **`Serial.print` no mesmo fio.** Um texto de depuração no meio da mensagem é lixo. A moldura aguenta, mas você perde mensagens.

## Treino rápido

1. Quantos bits passam no fio para 20 bytes pela UART?
2. `10 20 30` e `10 30 20` têm a mesma soma. E o mesmo CRC-16?
3. Por que o comando de velocidade não precisa de reenvio?
4. O que a placa faz com uma mensagem repetida que já foi confirmada?
5. O CRC protege contra alguém mal-intencionado?

<details>

<summary>Respostas do treino</summary>

1. 200.
2. Não. O CRC enxerga a ordem.
3. Porque outro, mais novo, chega logo em seguida.
4. Confirma de novo e não executa.
5. Não. Só contra acidente.

</details>

## Exercícios

**1.** Divida na mão: mensagem `1001`, divisor `1011`. Qual é o resto?

<details>

<summary>Resposta 1</summary>

1001000 → 0010000 (XOR com 1011000 dá 0010000) → XOR com 0010110 dá 0000110. O resto é `110`, e você manda `1001110`.

</details>

**2.** A 115.200 bits por segundo, quantas mensagens de 4 bytes de conteúdo cabem por segundo com a moldura do R180?

<details>

<summary>Resposta 2</summary>

São 10 bytes, 100 bits: 1.152 por segundo. Mais da metade do fio é moldura. Por isso vale juntar vários valores em uma mensagem.

</details>

**3.** Um cabo ruim estraga metade das mensagens, 250 por segundo no total. O CRC-16 deixa passar 1 em 65.536 das que viraram lixo completo. De quanto em quanto tempo uma passa?

<details>

<summary>Resposta 3</summary>

125 ruins por segundo: 65.536/125 = 524 s, uma a cada 9 minutos. O CRC não faz milagre com cabo ruim. Confira também se o valor é possível antes de usar.

</details>

**4.** Acrescente ao receptor um prazo: se passarem 5 ms entre dois bytes, ele volta a esperar a marca. Em que linha entra?

<details>

<summary>Resposta 4</summary>

No começo de `recebe`, com o instante como argumento: `if (agora - ultimo_ > 5000) estado_ = Estado::Marca1; ultimo_ = agora;`. Assim uma mensagem cortada não engole a seguinte.

</details>

**Próximo:** [9.20 · CAN: a rede dos motores](/robo-real/can/)
