---
title: "9.12 · C++ na placa: memória, classes e ponto fixo"
description: "A placa tem 24 kB livres, você pede 8 e ela diz não. Onde cada variável mora, por que a memória vira queijo suíço, classes que desligam o motor sozinhas e contas sem vírgula."
---

O programa rodou a manhã inteira. A placa tem 24 kB livres, ele pede 8 e ela responde que **não tem**. A conta de cabeça diz que tem. Quem está mentindo?

Ninguém. Os 24 kB existem, só que em pedacinhos espalhados. No computador isso quase nunca aparece. Em um chip com algumas centenas de kB, que fica ligado por semanas, aparece. Vamos ver onde cada coisa mora, como escrever classes que não esquecem o motor ligado e o que fazer com números que têm vírgula.

**Antes de começar:** [C++ do zero](/robo-real/cpp-do-zero/), com ponteiro, referência e `struct`.

## Quatro endereços

| Lugar | O que mora lá | Quando nasce e morre |
|---|---|---|
| **Flash** | o programa e as tabelas `const` | fica gravado, mesmo desligado |
| **Estática** | variáveis fora das funções e as `static` | do começo ao fim do programa |
| **Pilha** (*stack*) | variáveis de dentro das funções | nasce na chamada, some na volta |
| **Heap** | o que você pede com `new`, `std::vector`, `String` | quando pedir, até devolver |

A flash é grande e lenta para escrever. As outras três dividem a RAM, que é curta.

A **pilha** é a mais rápida de todas: entrar em uma função é só mover um marcador. O problema é o tamanho. No ESP32, cada tarefa ganha a sua, e quem escolhe é você. Pedir `float mapa[2000]` dentro de uma função são 8000 bytes, e uma tarefa com 4096 de pilha reinicia a placa. Lista grande mora fora da função.

O **heap** é flexível, e é dele que vem a história do começo.

## Por que 24 livres não cabem 8?

Um heap de 32 kB. Chegam oito mensagens juntas, cada uma com 3 kB. Para cada uma, o programa guarda um registro de 1 kB. Depois as mensagens vão embora e os registros ficam. Faça isso e olhe o que sobra:

<cena-3d nome="heap-em-pedacos"></cena-3d>

A memória virou queijo suíço. Isso se chama **fragmentação**. Um pedido precisa de um pedaço **inteiro**, porque o ponteiro só guarda onde ele começa. O heap não pode juntar os buracos: teria de mudar os registros de lugar, e os ponteiros para eles ficariam apontando para o nada.

**Na mão.** Oito registros de 1 kB ficam. Sobram $32-8=24$ kB, em oito buracos de 3. O pedido de 8 não entra em nenhum.

O programa abaixo faz a mesma coisa, com um heap de brinquedo que põe cada pedido no primeiro buraco onde ele cabe:

```cpp
#include <algorithm>
#include <array>
#include <cstdio>

class Heap {
 public:
  int pede(int kb) {                                 // devolve o começo, ou -1
    int livres = 0;
    for (int i = 0; i < 32; i++) {
      livres = usado_[i] ? 0 : livres + 1;
      if (livres == kb) {
        std::fill_n(usado_.begin() + i - kb + 1, kb, true);
        return i - kb + 1;
      }
    }
    return -1;
  }
  void devolve(int comeco, int kb) { std::fill_n(usado_.begin() + comeco, kb, false); }
  int livre() const { return static_cast<int>(std::count(usado_.begin(), usado_.end(), false)); }

 private:
  std::array<bool, 32> usado_{};                     // uma casa por kB
};

void ensaio(const char *nome, bool reservar_antes) {
  Heap heap;
  std::array<int, 8> mensagem{};
  if (reservar_antes) heap.pede(8);                  // os oito registros, de uma vez
  for (int &m : mensagem) {
    m = heap.pede(3);
    if (!reservar_antes) heap.pede(1);
  }
  for (int m : mensagem) heap.devolve(m, 3);
  std::printf("%s: %d kB livres, pedido de 8 kB: %s\n", nome, heap.livre(),
              heap.pede(8) >= 0 ? "cabe" : "nao cabe");
}

int main() {
  ensaio("um registro por vez", false);
  ensaio("reservado no comeco", true);
}
```

```text
um registro por vez: 24 kB livres, pedido de 8 kB: nao cabe
reservado no comeco: 24 kB livres, pedido de 8 kB: cabe
```

A mesma memória gasta, e só uma das duas funciona. A lição da segunda linha: **reserve no começo tudo que vai precisar e não peça mais nada dentro do laço de controle**. Há outro motivo para isso. Procurar um buraco leva um tempo que muda a cada pedido, e o controle quer tempo previsível.

Na prática:

- `std::array` no lugar de `std::vector`, quando você sabe o tamanho máximo.
- Se for usar `std::vector`, chame `reserve` no `setup`.
- `String` do Arduino pede memória a cada `+`. Boa para uma tela, ruim para um laço de 125 Hz.

E no ESP32 de verdade, dá para perguntar:

```cpp
#include <Arduino.h>

void setup() { Serial.begin(115200); }

void loop() {
  Serial.printf("livre %lu   maior pedaço %lu   sobra da pilha %u\n",
                (unsigned long)ESP.getFreeHeap(), (unsigned long)ESP.getMaxAllocHeap(),
                (unsigned)uxTaskGetStackHighWaterMark(nullptr));
  delay(5000);
}
```

Se o primeiro número fica parado e o segundo só encolhe, é fragmentação. Se os dois encolhem, alguém pede e não devolve: é **vazamento**. O terceiro é o menor espaço que já sobrou na pilha desta tarefa, em bytes. Se ele chegar perto de zero, aumente a pilha.

## O compilador faz a conta antes

`constexpr` manda o compilador calcular durante a tradução. O número já chega pronto na placa. Melhor ainda é o `static_assert`: um teste que roda **antes** de existir programa. Se falhar, não compila.

```cpp
#include <cstdint>
#include <cstdio>

constexpr int HZ = 125;
constexpr uint32_t CICLO_US = 1'000'000 / HZ;
static_assert(1'000'000 % HZ == 0, "o ciclo precisa caber em microssegundos inteiros");

constexpr float RAD_POR_CONTAGEM = 2 * 3.14159265f / 1024;

int main() {
  std::printf("ciclo de %u us, %.5f rad por contagem\n", CICLO_US, RAD_POR_CONTAGEM);
}
```

```text
ciclo de 8000 us, 0.00614 rad por contagem
```

Troque 125 por 300 e tente compilar. O erro traz a sua frase. É o tipo de engano que, sem isso, viraria um robô um pouquinho fora de ritmo.

As aspas em `1'000'000` só separam os milhares para os seus olhos.

## Classe: quem cuida do próprio estado

`struct` e `class` são quase a mesma coisa. A diferença é o combinado: na `class`, tudo começa **privado**, e só o que vem depois de `public:` aparece para fora. Use `class` quando os campos têm regra para seguir. O filtro abaixo guarda um valor que ninguém de fora deve mexer:

```cpp
#include <cstdio>
#include <initializer_list>

class PassaBaixa {
 public:
  explicit PassaBaixa(float peso) : peso_(peso) {}     // construtor

  float passo(float medida) {
    if (!comecou_) { valor_ = medida; comecou_ = true; }
    valor_ += peso_ * (medida - valor_);
    return valor_;
  }

 private:
  float peso_;
  float valor_ = 0;
  bool comecou_ = false;
};

int main() {
  PassaBaixa giro(0.25f);                              // um filtro para cada sinal
  for (float medida : {10.0f, 10.0f, 18.0f, 10.0f, 10.0f}) std::printf("%.2f ", giro.passo(medida));
  std::printf("\n");
}
```

```text
10.00 10.00 12.00 11.50 11.12
```

O **construtor** tem o nome da classe e roda quando a variável nasce. O pedaço depois dos dois-pontos preenche os campos. É o `__init__` do Python. O `explicit` impede que um número solto vire filtro por acidente.

O pico de 18 entrou como 12. E, como cada filtro tem o seu `valor_`, dá para ter um por sensor sem misturar. O traço no fim do nome é só um costume, para reconhecer o que é campo.

## O motor que se desliga sozinho

O Python tem o `with`, que fecha o arquivo mesmo se der erro no meio. Em C++, qualquer classe pode fazer isso. Quando a variável some, no fim das chaves, roda o **destrutor**: a função com `~` no nome.

E se o destrutor desligasse o motor?

```cpp
// arquivo: motor.hpp
#pragma once

class Motor {                                          // o contrato: o que todo motor sabe fazer
 public:
  virtual ~Motor() = default;
  virtual void manda(float torque) = 0;
};

class MotorLigado {                                    // enquanto existir, o motor pode girar
 public:
  explicit MotorLigado(Motor &motor) : motor_(motor) {}
  ~MotorLigado() { motor_.manda(0); }
  MotorLigado(const MotorLigado &) = delete;           // proibido copiar
  MotorLigado &operator=(const MotorLigado &) = delete;

  void manda(float torque) { motor_.manda(torque); }

 private:
  Motor &motor_;
};
```

```cpp
#include <cstdio>
#include "motor.hpp"

class MotorDeMentira : public Motor {
 public:
  void manda(float torque) override { ultimo = torque; }
  float ultimo = 0;
};

bool ensaio(Motor &motor, int sensor_morre_em) {
  MotorLigado ligado(motor);
  for (int k = 0; k < 5; k++) {
    if (k == sensor_morre_em) return false;            // saiu pela porta dos fundos
    ligado.manda(0.010f);
  }
  return true;
}

int main() {
  MotorDeMentira motor;
  bool certo = ensaio(motor, 99);
  std::printf("ensaio %s, motor em %.3f\n", certo ? "completo" : "abortado", motor.ultimo);
  certo = ensaio(motor, 3);
  std::printf("ensaio %s, motor em %.3f\n", certo ? "completo" : "abortado", motor.ultimo);
}
```

```text
ensaio completo, motor em 0.000
ensaio abortado, motor em 0.000
```

O `return false` no meio do laço não desligou nada, e mesmo assim o motor parou. Você pode criar dez saídas novas nessa função, e nenhuma esquece. Esse costume se chama **RAII**, um nome feio para uma ideia ótima: quem pega o recurso devolve quando some.

Ele cobre os caminhos do programa. Não cobre o chip travado. Para isso existe o watchdog, dois capítulos à frente.

E o `Motor` com `= 0`? É um **contrato**: diz o que um motor faz, sem dizer como. `MotorDeMentira` cumpre o contrato em uma variável. Na placa, outro cumpre com PWM. A função `ensaio` não sabe a diferença, e é por isso que dá para testá-la sem robô.

## `float`, `double` e o `f` esquecido

O ESP32 original tem um circuito para contas com vírgula, mas só para `float`. Compilei estas duas funções com o compilador dele, com `-O2`, e olhei as instruções:

| Código | O que o processador faz |
|---|---|
| `0.161032f * x + 0.1f` | **uma** instrução, `madd.s` |
| `0.161032 * x + 0.1` | **quatro** funções de biblioteca: vira `double`, multiplica, soma, volta para `float` |

A diferença no texto são dois `f`. Ligue `-Wdouble-promotion` e o compilador mostra cada lugar onde você esqueceu. Lembre também das funções: `sinf` é a de `float`, e `sin`, sem o `std::`, é a de `double`.

Achei outra ali: a divisão de `float` também vira uma chamada de função. Em um laço apertado, multiplique pelo inverso: `x * 0.01f` no lugar de `x / 100`.

Nem todo chip da família tem esse circuito. O C3 e o S2 não têm, e neles **toda** conta com vírgula é por software. É aí que entra a próxima ideia.

## Ponto fixo: vírgula combinada

Inteiro não tem vírgula. Mas dá para combinar uma. Dinheiro é assim: você guarda 1050 centavos e **sabe** que são 10 reais e 50. No chip, em vez de 100, a gente usa uma potência de 2, porque dividir por ela é só empurrar os bits, `>>`. Com $b$ bits depois da vírgula:

$$
\text{guardado}=\text{arredonda}(x\cdot 2^{b})
$$

**Na mão**, com $b=8$: o ganho 0,161 vira $0{,}161\times256=41{,}2$, ou seja, 41. O erro 100 vezes 41 dá 4100. Dividindo por 256, sai 16,0. A conta certa dava 16,1.

O ponto fixo cobra um preço em um lugar inesperado. Um filtro anda, a cada passo, um dezesseis avos do que falta. O sensor marca 100. Onde o filtro para?

<cena-3d nome="filtro-que-empaca"></cena-3d>

Com zero bits extras, ele empaca em **85** e fica lá para sempre. Quando faltam 15, a conta é $15/16$, que em inteiros dá **zero**. O filtro acha que já chegou.

```cpp
#include <cstdint>
#include <cstdio>
#include <initializer_list>

float onde_para(int bits, int32_t alvo, int32_t comeco) {
  int32_t estado = comeco * (1 << bits);               // o valor, com `bits` casas depois da vírgula
  for (int k = 0; k < 2000; k++) estado += (alvo * (1 << bits) - estado) / 16;
  return static_cast<float>(estado) / static_cast<float>(1 << bits);
}

int main() {
  std::printf("bits   subindo ate 100   descendo ate 100\n");
  for (int bits : {0, 2, 4, 8}) {
    std::printf("%4d %17.2f %18.2f\n", bits, onde_para(bits, 100, 0), onde_para(bits, 100, 200));
  }
}
```

```text
bits   subindo ate 100   descendo ate 100
   0             85.00             115.00
   2             96.25             103.75
   4             99.06             100.94
   8             99.94             100.06
```

O que falta no fim é no máximo $15/2^{b}$. Com 4 bits a mais, já é menos de um. A regra: **o estado precisa de mais casas que a medida**. Vale para filtro, para integrador e para qualquer coisa que some pedacinhos.

E cuidado com a multiplicação. Dois números de 32 bits podem dar um de 64. Por isso o costume é `int64_t{a} * b >> bits`. Foi essa a conta que o [YOLO no ESP32](/robo-real/yolo-no-esp32/) usou para voltar aos 8 bits.

**Qual usar?** No ESP32 e no S3, `float`: mais simples e rápido. No C3 e no S2, ou dentro de uma interrupção, inteiros. O ESP32 não aceita `float` em interrupção sem cuidados extras.

## Teste no computador, grave depois

Separe o programa em dois pedaços:

```mermaid
flowchart LR
  subgraph conta["conta pura: roda em qualquer lugar"]
    A["filtro"] --> B["PD"] --> C["limites"]
  end
  S["sensor de verdade"] --> A
  C --> M["motor de verdade"]
  S2["números inventados"] -.-> A
  C -.-> M2["motor de mentira"]
```

A conta não sabe o que é um pino. Então o teste é um programa comum. Aqui, com o `pd.hpp` do capítulo anterior copiado para a mesma pasta:

```cpp
// arquivo: pd.hpp
#pragma once
#include <algorithm>

struct Leitura { float pitch, giro; };                 // rad, rad/s

struct Pd {
  float kp = 0.161032f, kd = 0.0059905f, limite = 0.025f;
  float torque(const Leitura &x) const {
    return std::clamp(kp * x.pitch + kd * x.giro, -limite, limite);
  }
};
```

```cpp
#include <cmath>
#include <cstdio>
#include "pd.hpp"

int falhas = 0;

void confere(bool certo, const char *o_que) {
  std::printf("%s  %s\n", certo ? "ok   " : "FALHA", o_que);
  falhas += !certo;
}

int main() {
  Pd pd;
  confere(pd.torque({0, 0}) == 0, "em pe e parado, torque zero");
  confere(pd.torque({0.05f, 0}) > 0, "caiu para a frente, empurra para a frente");
  confere(pd.torque({0.05f, 0}) == -pd.torque({-0.05f, 0}), "igual dos dois lados");
  confere(std::abs(pd.torque({1, 0})) <= pd.limite, "nunca passa do que o motor aguenta");
  confere(std::abs(pd.torque({NAN, 0})) <= pd.limite, "sensor louco nao vira comando");
  std::printf("%d falha(s)\n", falhas);
}
```

```text
ok     em pe e parado, torque zero
ok     caiu para a frente, empurra para a frente
ok     igual dos dois lados
ok     nunca passa do que o motor aguenta
FALHA  sensor louco nao vira comando
1 falha(s)
```

Olha a última linha. Um `NAN`, o "não é um número" de uma conta impossível, passa direto pelo `clamp`: comparar com `NAN` dá sempre falso, e nenhum dos dois limites segura. Esse PD mandaria `NAN` para o motor. O teste achou em um segundo, sem cair nenhum robô. O conserto está no exercício 3.

## Onde isso falha

- **O teste no computador confere a conta, não o prazo.** Um laptop faz em nanossegundos o que a placa faz em microssegundos. Tempo se mede na placa.
- **Destrutor não roda quando o chip reinicia.** O pino precisa nascer desligado, com um resistor que garanta isso.
- **`static` dentro de função** é uma variável só, dividida por todos que a chamam. Com duas tarefas, vira a briga do próximo capítulo.
- **Objeto global com construtor** roda antes do `setup`, em uma ordem que muda de um arquivo para outro. Não ligue sensor ali.
- **Trocar tudo para ponto fixo sem medir.** Se o chip tem o circuito, você ganha defeitos e perde velocidade.

## Treino rápido

**1.** Onde mora a variável `int soma = 0;` escrita dentro de uma função?

<details>

<summary>Resposta 1</summary>

Na pilha da tarefa que chamou a função. Some quando a função volta.

</details>

**2.** Um heap tem 20 kB livres e o maior pedaço tem 5 kB. Um pedido de 6 kB funciona?

<details>

<summary>Resposta 2</summary>

Não. O pedido precisa de um pedaço inteiro. É fragmentação.

</details>

**3.** Com 10 bits depois da vírgula, como se guarda 0,75?

<details>

<summary>Resposta 3</summary>

$0{,}75\times1024=768$.

</details>

**4.** Um filtro com peso de 1/16 e 3 bits a mais. Qual é o maior erro em que ele pode empacar?

<details>

<summary>Resposta 4</summary>

$15/2^{3}=1{,}875$ unidades da medida.

</details>

**5.** Por que `MotorLigado` proíbe cópia?

<details>

<summary>Resposta 5</summary>

Se existissem duas, a primeira a sumir desligaria o motor com a outra ainda em uso.

</details>

## Exercícios

**1.** No heap de brinquedo, os registros passam a ter 2 kB e chegam seis mensagens de 3 kB. Quanto fica livre e qual é o maior pedaço, com um registro por vez?

<details>

<summary>Resposta 1</summary>

Cada par ocupa 5 kB, e seis pares ocupam 30. Sobram 2 no fim. Depois de soltar as mensagens, ficam $6\times3+2=20$ kB livres. O maior pedaço tem 3 kB: os 2 do fim estão separados do último buraco pelo último registro.

</details>

**2.** Uma tarefa de 4096 bytes de pilha cria `float janela[900];`. O que acontece? Dê duas saídas.

<details>

<summary>Resposta 2</summary>

São 3600 bytes. Sobram 496 para todo o resto, e um `printf` já pode estourar. Saídas: tirar a lista de dentro da função, para a memória estática, ou aumentar a pilha da tarefa.

</details>

**3.** Conserte o `Pd` para que um `NAN` vire torque zero. Rode o teste de novo.

<details>

<summary>Resposta 3</summary>

Dentro de `torque`: `float u = kp * x.pitch + kd * x.giro; if (!std::isfinite(u)) return 0;` e depois o `clamp`, com `#include <cmath>` no topo. Zero falhas. No robô, avise também o estado de falha: torque zero com o robô em pé é um tombo.

</details>

**4.** Um integrador em 32 bits soma erros de até 180, com 8 bits depois da vírgula, 100 vezes por segundo. Em quanto tempo ele pode estourar, sem anti-windup?

<details>

<summary>Resposta 4</summary>

Cada soma vale até $180\times256=46\,080$. Cabem $2\,147\,483\,647/46\,080\approx46\,603$ somas, ou 466 s: menos de 8 minutos. O anti-windup não é só elegância.

</details>

**Próximo:** [9.13 · Várias tarefas: interrupções, filas e estados](/robo-real/cpp-tarefas/)
