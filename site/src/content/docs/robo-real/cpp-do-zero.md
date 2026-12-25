---
title: "9.11 · C++ do zero, para quem vem do Python"
description: "No Python, 250 + 10 dá 260. Na placa, pode dar 4, sem erro e sem aviso. Tipos, listas, ponteiros, referências e structs, com a memória à vista."
---

No Python, 250 + 10 dá 260. Na placa, pode dar **4**. Sem erro, sem aviso, e o motor obedece ao 4 com toda a confiança.

Não é defeito. Em C++, quem decide o tamanho de cada número é você. É esse tipo de decisão que deixa o programa pequeno e rápido o bastante para caber em um chip. Este capítulo ensina o pedaço de C++ que o resto da Parte 9 usa. Nada aqui precisa de placa: é tudo no seu computador.

**Antes de começar:** Python básico, com função, lista e laço. O [apêndice Z1](/apendices/ambiente/) ajuda a preparar o computador.

## O primeiro programa

Você precisa de um compilador. No Mac, `xcode-select --install`. No Ubuntu, `sudo apt install g++`. No Windows, use o Ubuntu dentro do WSL.

Um encoder contou 60 pulsos em 10 ms. A quantos rad/s a roda gira? Salve como `roda.cpp`:

```cpp
#include <cstdio>
#include <numbers>

double velocidade(int pulsos, double janela) {        // devolve rad/s
  const double rad_por_pulso = 2 * std::numbers::pi / 1024;
  return pulsos * rad_por_pulso / janela;
}

int main() {
  int pulsos = 60;
  std::printf("%d pulsos = %.2f rad/s\n", pulsos, velocidade(pulsos, 0.010));
}
```

```bash
g++ -std=c++20 -Wall -Wextra roda.cpp -o roda
./roda
```

```text
60 pulsos = 36.82 rad/s
```

Leia de novo com olhos de Python:

- `#include` é o `import`.
- `double velocidade(int pulsos, double janela)` é o `def`, com o **tipo** de tudo: o que entra e o que sai.
- As chaves `{ }` fazem o papel do recuo. O ponto e vírgula fecha cada ordem.
- O programa começa em `main`. No Arduino, em vez dela, você escreve `setup` e `loop`.
- `const` promete que o valor não muda. Se alguém tentar, o compilador reclama.
- No `printf`, `%d` é um inteiro e `%.2f` é um número com duas casas.

E por que dois comandos? O Python lê o seu texto e executa na hora. O C++ passa antes por um **compilador**, que traduz tudo para instruções do processador:

```mermaid
flowchart LR
  A["roda.cpp<br/>o seu texto"] -->|"g++"| B["roda<br/>instruções prontas"]
  A -->|"compilador do ESP32"| C["firmware.bin"]
  B --> D["seu computador"]
  C -->|"cabo USB"| E["a placa"]
```

O mesmo texto serve para os dois. É por isso que dá para testar a conta no computador antes de gravar.

`-Wall -Wextra` ligam os avisos. Use sempre. Em C++, muito aviso é um defeito que ainda não aconteceu.

## Quanto cabe em uma variável?

No Python, um inteiro cresce até onde precisar. Em C++, ele tem um tamanho fixo, em bits. Com $n$ bits, dá para escrever $2^n$ números:

| Tipo | Bytes | Vai de | Até |
|---|---:|---:|---:|
| `uint8_t` | 1 | 0 | 255 |
| `int8_t` | 1 | −128 | 127 |
| `int16_t` | 2 | −32 768 | 32 767 |
| `int32_t` | 4 | −2 147 483 648 | 2 147 483 647 |
| `float` | 4 | cerca de 7 algarismos | |
| `double` | 8 | cerca de 16 algarismos | |

O `u` é de *unsigned*, sem sinal. E quando a conta passa do fim? Ela dá a volta, como o relógio que vai de 23 h para 0 h. Some de 10 em 10:

<cena-3d nome="numero-que-da-a-volta"></cena-3d>

**Na mão.** Em 8 bits sem sinal, há 256 valores. $250+10=260$, e $260-256=4$. Está aí o 4 do começo.

```cpp
#include <cstdint>
#include <cstdio>

int main() {
  uint8_t brilho = 250;
  brilho += 10;
  int16_t posicao = 32767;                  // encoder, em contagens
  posicao += 1;
  std::printf("brilho  %d\nposicao %d\n", brilho, posicao);

  std::printf("7 / 2   = %d\n", 7 / 2);
  std::printf("7 / 2.0 = %.1f\n", 7 / 2.0);
  std::printf("1 / 2 * 10 = %d\n", 1 / 2 * 10);

  uint8_t alto = 0xFF, baixo = 0x38;        // dois bytes que vieram de uma IMU
  int16_t eixo = static_cast<int16_t>(alto << 8 | baixo);
  std::printf("eixo da IMU = %d\n", eixo);

  std::printf("voltas em 16 bits: %d\n", 32767 / 1024);
  std::printf("voltas em 32 bits: %d\n", 2147483647 / 1024);
}
```

```text
brilho  4
posicao -32768
7 / 2   = 3
7 / 2.0 = 3.5
1 / 2 * 10 = 0
eixo da IMU = -200
voltas em 16 bits: 31
voltas em 32 bits: 2097151
```

Três sustos nessa saída:

- **A posição virou −32768.** Com 1024 contagens por volta, um contador de 16 bits aguenta 31 voltas inteiras da roda. Depois o robô acha que voltou lá para trás. Com 32 bits, são 2 milhões de voltas.
- **7 / 2 dá 3.** Inteiro dividido por inteiro joga o resto fora. É o `//` do Python, só que arredonda na direção do zero. Basta um dos lados ter vírgula para a conta ter também.
- **1 / 2 * 10 dá 0.** A divisão veio primeiro, e meio virou zero. Em inteiros, **multiplique antes e divida depois**.

A linha da IMU é de uso diário. O sensor manda cada eixo em dois bytes, e `alto << 8 | baixo` cola os dois. O `static_cast<int16_t>` diz "leia isso como um número com sinal". Sem ele, −200 apareceria como 65336.

:::caution[int com sinal não tem volta garantida]
Nos tipos de 8 e 16 bits acima, a volta é certa. Já uma soma que passa do limite de um `int` de 32 bits é **comportamento indefinido**: o compilador pode supor que isso nunca acontece e cortar o seu teste. Escolha um tipo que sobre.
:::

## Listas de tamanho fixo

A lista do Python cresce quando você quer. Na placa, crescer no meio do controle custa tempo e pode falhar. Por isso a lista mais usada é a `std::array`, que nasce com o tamanho certo e fica assim.

Cinco leituras de um sensor, e uma delas é um pico maluco. Média ou mediana?

```cpp
#include <algorithm>
#include <array>
#include <cstdio>

int main() {
  std::array<int, 5> leituras{512, 515, 509, 830, 511};
  int soma = 0;
  for (int x : leituras) soma += x;                 // for x in leituras
  std::printf("media   %d\n", soma / static_cast<int>(leituras.size()));

  std::sort(leituras.begin(), leituras.end());
  std::printf("mediana %d\n", leituras[2]);
  std::printf("ocupa   %zu bytes\n", sizeof(leituras));
}
```

```text
media   575
mediana 512
ocupa   20 bytes
```

A média foi enganada pelo pico, a mediana não. E os cinco inteiros de 4 bytes ocupam 20 bytes, sem nada a mais.

Agora a parte perigosa. `leituras[7]` **não dá erro**. O programa lê o que houver naquele pedaço da memória e segue a vida. Se você escrever ali, estraga a variável do vizinho. Para enxergar isso, falta conhecer o ponteiro.

## Ponteiro: o endereço de uma caixa

A memória é uma fila de caixas de um byte, numeradas. O número da caixa é o **endereço**. Um **ponteiro** é uma variável que guarda um endereço. Só isso.

| Você escreve | Leia assim |
|---|---|
| `int16_t *p` | `p` guarda o endereço de um `int16_t` |
| `&x` | o endereço de `x` |
| `*p` | o que está dentro da caixa que `p` aponta |
| `p + 1` | o **próximo** número, não o próximo byte |

Na cena, quatro números de 16 bits moram lado a lado. Logo depois mora `alvo`, uma variável que não tem nada a ver com eles. Ande com o ponteiro e escreva:

<cena-3d nome="ponteiro"></cena-3d>

Passou do quarto número, o ponteiro caiu em cima de `alvo`. Nada acusa. O robô só começa a andar em outra velocidade, e você passa a tarde procurando o defeito no controle.

O mesmo, em código:

```cpp
#include <cstdint>
#include <cstdio>

int main() {
  int16_t eixos[4] = {10, -200, 981, 7};
  int16_t *p = eixos;                       // aponta para o primeiro
  std::printf("*p       = %d\n", *p);
  std::printf("*(p + 2) = %d\n", *(p + 2));  // o mesmo que eixos[2]

  auto antes = reinterpret_cast<uintptr_t>(p), depois = reinterpret_cast<uintptr_t>(p + 1);
  std::printf("p + 1 anda %d bytes\n", static_cast<int>(depois - antes));

  *(p + 1) = 99;                            // escreve pela porta dos fundos
  std::printf("eixos[1] = %d\n", eixos[1]);
}
```

```text
*p       = 10
*(p + 2) = 981
p + 1 anda 2 bytes
eixos[1] = 99
```

`auto` pede para o compilador descobrir o tipo sozinho. Bom quando o tipo é comprido e não ajuda a entender.

### O detetive

Existe um jeito de o computador gritar quando você sai da lista. Compile com o **sanitizador**:

```bash
g++ -std=c++20 -g -fsanitize=address,undefined roda.cpp -o roda
```

Ele põe vigias em volta de cada variável. Na primeira pisada fora, o programa para e mostra o arquivo e a linha. A placa não tem esse luxo. Por isso vale a pena rodar no computador tudo que não depende de pino.

## Cópia ou referência?

No Python, uma função que recebe um objeto mexe no original. Em C++, o normal é receber uma **cópia**. Isso pega todo mundo uma vez:

```cpp
#include <cstdio>

struct Estado {
  double integral = 0;
  bool falha = false;
};

void soma_na_copia(Estado s, double erro) {
  s.integral += erro;
  std::printf("  dentro da copia: %.1f\n", s.integral);
}

void soma_de_verdade(Estado &s, double erro) { s.integral += erro; }

double espia(const Estado &s) { return s.integral; }

int main() {
  Estado roda;
  soma_na_copia(roda, 5);
  std::printf("depois da copia:      %.1f\n", espia(roda));
  soma_de_verdade(roda, 5);
  std::printf("depois da referencia: %.1f\n", espia(roda));
}
```

```text
  dentro da copia: 5.0
depois da copia:      0.0
depois da referencia: 5.0
```

A primeira função somou 5 em uma cópia, que sumiu quando ela terminou. O integrador do seu PI ficaria em zero para sempre.

O `&` depois do tipo faz uma **referência**: um apelido para a variável original. Três regras resolvem quase tudo:

1. Número solto (`int`, `float`): passe por cópia. É barato.
2. A função precisa **mudar** o original: `Estado &s`.
3. Só vai **ler** algo grande: `const Estado &s`. Sem cópia, e o compilador não deixa mudar.

E o ponteiro? Fica para quando pode não haver nada para apontar (`nullptr`) ou quando a biblioteca pede um. O FreeRTOS e o ESP-IDF pedem o tempo todo.

## `struct`: juntando o que anda junto

A `struct` é uma ficha com campos. Você já viu uma ali em cima. Agora com o PD que segura o R180 em pé, com os ganhos do [capítulo 7.4](/r180/pd-de-pitch/):

```cpp
// arquivo: pd.hpp
#pragma once
#include <algorithm>

struct Leitura {
  float pitch;                               // rad
  float giro;                                // rad/s
};

struct Pd {
  float kp = 0.161032f, kd = 0.0059905f;     // N·m por rad, N·m por rad/s
  float limite = 0.025f;                     // N·m em cada roda

  float torque(const Leitura &x) const {
    return std::clamp(kp * x.pitch + kd * x.giro, -limite, limite);
  }
};
```

```cpp
#include <cstdio>
#include <initializer_list>
#include "pd.hpp"

int main() {
  const float GRAU = 3.14159265f / 180;
  Pd pd;
  for (float graus : {0.0f, 2.0f, 20.0f}) {
    Leitura x{.pitch = graus * GRAU, .giro = 0};
    std::printf("%4.0f graus -> %5.2f mN.m\n", graus, 1000 * pd.torque(x));
  }
}
```

```text
   0 graus ->  0.00 mN.m
   2 graus ->  5.62 mN.m
  20 graus -> 25.00 mN.m
```

**Na mão:** 2° são 0,0349 rad. Vezes 0,161, dá 0,00562 N·m, ou 5,62 mN·m. Com 20° a conta pede 56, e o `clamp` corta em 25, que é o que o motor aguenta.

Três novidades:

- **A função mora dentro da ficha.** É um **método**, como no Python, só que sem o `self`. Os campos já estão à mão.
- **O `const` no fim** promete que `torque` não muda a ficha.
- **O `f` em `0.025f`** faz um `float`, de 4 bytes. Sem ele, o número é `double`. No ESP32 isso custa caro, e o próximo capítulo mostra por quê.

### Dois arquivos

`pd.hpp` é um **cabeçalho**. Quem quiser usar o PD escreve `#include "pd.hpp"`. O `#pragma once` evita que ele entre duas vezes. As aspas procuram na sua pasta; `< >` procuram nas bibliotecas.

Projetos maiores separam: o `.hpp` diz **o que existe**, o `.cpp` diz **como faz**. Aí mudar uma conta recompila um arquivo só. Os exemplos deste livro cabem no cabeçalho.

## Cola de bolso

| Python | C++ |
|---|---|
| `x = 3` | `int x = 3;` |
| `x = 0.5` | `float x = 0.5f;` |
| `for i in range(5):` | `for (int i = 0; i < 5; i++) { }` |
| `for x in lista:` | `for (int x : lista) { }` |
| `if a and not b:` | `if (a && !b) { }` |
| `elif` | `else if` |
| `a if c else b` | `c ? a : b` |
| `None` | `nullptr`, para ponteiro |
| `True` | `true` |
| `x ** 2` | `x * x` |
| `print(f"{x:.2f}")` | `std::printf("%.2f\n", x);` |
| `class A:` | `struct A { };` ou `class A { };` |
| `# nota` | `// nota` |

Cuidado com o `^`: em C++ ele não é potência, é "ou exclusivo" bit a bit. `3 ^ 2` dá 1.

## Onde isso falha

- **Variável sem valor inicial.** `int soma;` começa com o lixo que estava na memória. Funciona no seu teste e falha na sexta-feira. Escreva sempre `int soma = 0;`.
- **Referência para quem já foi embora.** Uma variável criada dentro da função some quando ela termina. Devolver `&x` ou uma referência para ela aponta para uma caixa que já é de outro.
- **`if (a = 5)`** guarda 5 em `a` e dá sempre verdadeiro. Comparar é `==`. O `-Wall` avisa.
- **Misturar com e sem sinal.** Em `-1 < 1u`, o −1 vira 4 294 967 295, e a resposta é falso. O `-Wextra` avisa.
- **Comparar números com vírgula usando `==`.** Vale o mesmo cuidado do Python: compare com uma folga.

## Treino rápido

**1.** Um `uint8_t` vale 5. Você subtrai 10. Quanto fica?

<details>

<summary>Resposta 1</summary>

$5-10=-5$, e $-5+256=251$. Um brilho que era quase zero vira quase máximo.

</details>

**2.** Quanto dá `3 / 4 * 100`? E `100 * 3 / 4`?

<details>

<summary>Resposta 2</summary>

0 e 75. Na primeira, `3 / 4` já virou zero. Multiplique antes e divida depois.

</details>

**3.** `p` é um `int32_t *` que guarda o endereço 1000. Qual é o endereço de `p + 3`?

<details>

<summary>Resposta 3</summary>

1012. Cada `int32_t` tem 4 bytes, e `p + 3` anda três números, não três bytes.

</details>

**4.** Sua função `void zera(Estado s) { s.integral = 0; }` não zera nada. O que falta?

<details>

<summary>Resposta 4</summary>

O `&`: `void zera(Estado &s)`. Sem ele, a função zera uma cópia.

</details>

**5.** Quanta memória ocupa um `std::array<int16_t, 6>` com as leituras de uma IMU de seis eixos?

<details>

<summary>Resposta 5</summary>

12 bytes: seis números de 2 bytes.

</details>

## Exercícios

**1.** Escreva uma função que converte a leitura de um conversor de 12 bits, de 0 a 4095, em milivolts, com 4095 valendo 3300 mV. Use só inteiros. Quanto dá para 2048?

<details>

<summary>Resposta 1</summary>

`int32_t mv(int32_t leitura) { return leitura * 3300 / 4095; }`. Para 2048: $6\,758\,400/4095=1650{,}4$, e sai 1650. O produto passa de 65 mil, então 16 bits não bastam.

</details>

**2.** Mude o programa das cinco leituras para jogar fora a maior e a menor e tirar a média das três do meio.

<details>

<summary>Resposta 2</summary>

Depois do `sort`, some `leituras[1]`, `leituras[2]` e `leituras[3]` e divida por 3. São $511+512+515=1538$, e sai 512.

</details>

**3.** No programa do ponteiro, troque `*(p + 1) = 99` por `*(p + 4) = 99`. Compile com e sem o sanitizador. O que muda?

<details>

<summary>Resposta 3</summary>

Sem ele, o programa pode terminar como se nada tivesse acontecido, porque escrever fora da lista não tem resultado definido. Com ele, o programa para e acusa `stack-buffer-overflow`, com a linha.

</details>

**4.** Dê ao `Pd` um campo `ajuste`, em rad, que é o ângulo de equilíbrio do robô. O torque deve usar `pitch - ajuste`. Com `ajuste` de 1,376° e pitch de 2°, quanto sai?

<details>

<summary>Resposta 4</summary>

$(2-1{,}376)°=0{,}624°=0{,}01089$ rad. Vezes 0,161032, dá 1,75 mN·m.

</details>

**Próximo:** [9.12 · C++ na placa: memória, classes e ponto fixo](/robo-real/cpp-na-placa/)
