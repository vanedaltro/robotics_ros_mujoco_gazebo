---
title: "9.13 · Várias tarefas: interrupções, filas e estados"
description: "Duas tarefas somam 1 na mesma variável, um milhão de vezes cada. O total não dá dois milhões. Por que some, como proteger, e um controle de motor completo em C++."
---

Duas tarefas somam 1 na mesma variável, um milhão de vezes cada. Quanto dá no fim? Rodei oito vezes no meu computador, e cada vez deu um número. O menor foi **1 004 233**, e o maior, 1 698 097. Nenhuma chegou a 2 000 000.

Um robô faz isso o tempo todo. O encoder soma pulsos enquanto o controle lê o total. O Wi-Fi troca a velocidade pedida enquanto o motor obedece à antiga. Cada pedaço está certo sozinho, e juntos eles se atrapalham. Aqui você aprende a evitar isso e monta um controle de motor completo.

**Antes de começar:** [C++ do zero](/robo-real/cpp-do-zero/), [C++ na placa](/robo-real/cpp-na-placa/) e [PID passo a passo](/controle/pid/).

## Somar 1 são três passos

`conta = conta + 1` parece uma coisa só. Para o processador, são três: **ler** da memória, **somar** e **guardar**. Entre um passo e outro, a outra tarefa pode entrar.

Você manda na ordem. Tente fazer duas somas darem 1:

<cena-3d nome="conta-mais-um"></cena-3d>

As duas leram 0, as duas somaram 1, as duas guardaram 1. Um pulso sumiu. É uma **condição de corrida**: o resultado depende de quem chegou antes.

No computador, com duas linhas de execução de verdade:

```cpp
#include <atomic>
#include <cstdio>
#include <functional>
#include <thread>

const int VEZES = 1'000'000;

void duas_ao_mesmo_tempo(const std::function<void()> &soma) {
  auto trabalho = [&] { for (int k = 0; k < VEZES; k++) soma(); };
  std::thread a(trabalho), b(trabalho);
  a.join();
  b.join();
}

int main() {
  volatile int comum = 0;                        // de propósito: é assim que não se faz
  std::atomic<int> atomica = 0;
  duas_ao_mesmo_tempo([&] { comum = comum + 1; });
  duas_ao_mesmo_tempo([&] { atomica++; });
  std::printf("comum:   %s\n", comum == 2 * VEZES ? "contou tudo" : "perdeu somas");
  std::printf("atomica: %d\n", atomica.load());
}
```

```text
comum:   perdeu somas
atomica: 2000000
```

O `[&] { ... }` é uma função sem nome, o `lambda` do Python. O `&` deixa ela enxergar as variáveis de fora.

### `volatile` não protege

Muito código de Arduino usa `volatile` e fica por isso mesmo. Ele resolve **outro** problema: avisa ao compilador que a variável muda por fora, para ele reler em vez de confiar em uma cópia. Os três passos continuam três. Foi exatamente o que falhou ali em cima.

`std::atomic` faz os três virarem um. No ESP32, use para um número de até 32 bits. Para mais que isso, escolha outra ferramenta:

| Precisa proteger | Use | Cuidado |
|---|---|---|
| um número | `std::atomic` | até 32 bits |
| duas ou três linhas, com interrupção no meio | `portENTER_CRITICAL` | para as interrupções do núcleo: poucos microssegundos |
| um pedaço maior, só entre tarefas | *mutex* | nunca dentro de interrupção |
| mandar um dado de uma tarefa para outra | fila | cada envio é uma cópia |

Na dúvida, prefira a última. Quem não divide variável não briga por ela.

## Interrupção: anota e sai

A interrupção larga o que o processador fazia e chama a sua função. Enquanto ela roda, o resto daquele núcleo espera. A regra é a do garçom: **anota o pedido e sai**. Ninguém cozinha na mesa.

Dentro dela, não imprima, não peça memória, não espere e não faça conta longa. Se há trabalho, acorde uma tarefa e deixe para ela:

```cpp
#include <Arduino.h>

TaskHandle_t trabalhadora;

void IRAM_ATTR aviso() {                         // chamada pelo temporizador
  BaseType_t acordou = pdFALSE;
  vTaskNotifyGiveFromISR(trabalhadora, &acordou);
  portYIELD_FROM_ISR(acordou);                   // troca de tarefa já, sem esperar o relógio
}

void trabalha(void *) {
  for (;;) {
    uint32_t avisos = ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(50));
    if (avisos == 0) Serial.println("o temporizador parou");
    if (avisos > 1) Serial.printf("perdi %lu ciclo(s)\n", (unsigned long)(avisos - 1));
    // aqui entra o trabalho de verdade
  }
}

void setup() {
  Serial.begin(115200);
  xTaskCreatePinnedToCore(trabalha, "trabalha", 4096, nullptr, 10, &trabalhadora, 1);
  hw_timer_t *relogio = timerBegin(1'000'000);   // conta em microssegundos
  timerAttachInterrupt(relogio, aviso);
  timerAlarm(relogio, 10'000, true, 0);          // a cada 10 ms, para sempre
}

void loop() { delay(1000); }
```

A tarefa dorme sem gastar processador até o aviso chegar. E o número que volta conta a história: 1 é normal, 2 quer dizer que ela perdeu um ciclo, 0 quer dizer que o temporizador morreu. Três diagnósticos em uma linha.

Repare na ordem do `setup`: a tarefa nasce antes do temporizador. Ao contrário, o primeiro aviso iria para ninguém, e a placa reiniciaria.

## Fila ou caixa de correio?

O sensor mede a cada 5 ms. O controle lê a cada 8. A **fila** do FreeRTOS guarda as medidas em ordem e cuida da corrida sozinha. Parece perfeita. Que idade tem a medida que o controle usa?

```cpp
#include <array>
#include <cstdio>
#include <deque>

/** Idade, em ms, da medida que o controle usa no instante `quando`. */
int idade(size_t tamanho, bool troca_a_velha, int quando) {
  std::deque<int> fila;                          // guarda a hora de cada medida
  int usada = 0;
  for (int t = 0; t <= quando; t++) {
    if (t % 5 == 0) {
      if (troca_a_velha) fila.clear();
      if (fila.size() < tamanho) fila.push_back(t);
    }
    if (t % 8 == 0 && !fila.empty()) { usada = fila.front(); fila.pop_front(); }
  }
  return quando - usada;
}

int main() {
  std::printf("hora      fila de 10   caixa de 1\n");
  for (int t : std::array{48, 128, 408, 2008}) {
    std::printf("%4d ms %8d ms %8d ms\n", t, idade(10, false, t), idade(1, true, t));
  }
}
```

```text
hora      fila de 10   caixa de 1
  48 ms       18 ms        3 ms
 128 ms       48 ms        3 ms
 408 ms       78 ms        3 ms
2008 ms       78 ms        3 ms
```

A fila enche e nunca mais esvazia. Para sempre, o controle decide com dados de uns 80 ms atrás. O R180 cai com bem menos que isso.

Para controle, o que interessa é a medida **mais nova**. A fila de tamanho 1 em que a nova apaga a velha se chama **caixa de correio**, e no FreeRTOS é `xQueueOverwrite`. Ela copia a `struct` inteira de uma vez, então você nunca pega o pitch de agora com o giro de antes.

Use fila comprida quando **nada pode se perder**: comandos, registros, pedaços de uma foto. Use caixa de correio para medidas e alvos.

## O mutex e a tarefa que esperou por quem não devia

*Mutex* vem de exclusão mútua. É a chave do banheiro: quem pega entra, os outros esperam, e quem sai devolve.

Agora uma história com três tarefas. A **baixa** pega a chave do I2C. A **alta**, que é o controle, acorda e espera a chave: justo, vai ser rápido. Aí acorda a **média**, que nem usa o I2C, mas manda mais que a baixa. Ela toma o processador. A baixa não consegue terminar, a chave não volta, e o controle espera a média:

<cena-3d nome="prioridade-invertida"></cena-3d>

Isso é **inversão de prioridade**. Em 1997, fez a sonda Mars Pathfinder reiniciar várias vezes na superfície de Marte. O conserto foi enviado daqui: ligar a **herança de prioridade**. Quem segura a chave ganha, por um momento, a prioridade de quem espera por ela.

No FreeRTOS, `xSemaphoreCreateMutex` já vem com herança. O `xSemaphoreCreateBinary` **não** tem. Os dois parecem funcionar igual até o dia em que não funcionam. Para proteger um recurso, use o mutex, segure por pouco tempo e sempre com prazo:

```cpp
#include <Arduino.h>
#include <Wire.h>

SemaphoreHandle_t i2c;

class Chave {                                    // pega ao nascer, devolve ao sumir
 public:
  Chave(SemaphoreHandle_t s, uint32_t ms) : s_(s), pegou_(xSemaphoreTake(s, pdMS_TO_TICKS(ms))) {}
  ~Chave() { if (pegou_) xSemaphoreGive(s_); }
  Chave(const Chave &) = delete;
  Chave &operator=(const Chave &) = delete;
  explicit operator bool() const { return pegou_; }

 private:
  SemaphoreHandle_t s_;
  bool pegou_;
};

bool le_registro(uint8_t endereco, uint8_t registro, uint8_t &valor) {
  Chave chave(i2c, 2);
  if (!chave) return false;                      // 2 ms e nada: segue a vida sem a medida
  Wire.beginTransmission(endereco);
  Wire.write(registro);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(endereco, uint8_t{1}) != 1) return false;
  valor = Wire.read();
  return true;                                   // qualquer saída devolve a chave
}

void setup() {
  Serial.begin(115200);
  i2c = xSemaphoreCreateMutex();
  Wire.begin();
}

void loop() {
  uint8_t quem = 0;
  if (le_registro(0x68, 0x75, quem)) Serial.printf("sensor 0x%02X\n", quem);
  delay(500);
}
```

É o destrutor do capítulo anterior, agora devolvendo uma chave.

## Em que momento da vida o robô está?

O robô caiu. O PID não sabe: ele vê um erro enorme e manda tudo. As rodas gritam no chão até alguém tirar a bateria. Empurre a cabeça dele e compare com e sem a máquina de estados:

<cena-3d nome="estados-do-robo"></cena-3d>

O tombo sai do modelo do R180. Os 60 rad/s da roda solta no chão são inventados, só para você ver o estrago.

Uma **máquina de estados** é uma lista de momentos e as regras para passar de um para outro:

```mermaid
stateDiagram-v2
  [*] --> Parado
  Parado --> Ligado: pediram e está tudo bem
  Ligado --> Parado: pediram para parar
  Ligado --> Falha: algo deu errado
  Falha --> Parado: alguém rearmou e está tudo bem
```

Não existe seta de `Falha` para `Ligado`. Um robô que acabou de cair não levanta girando na mão de quem foi buscá-lo.

Em C++, o `enum class` dá nome aos momentos, e o `switch` guarda as regras:

```cpp
// arquivo: maquina.hpp
#pragma once

enum class Modo { Parado, Ligado, Falha };

struct Entrada {
  bool ligar = false;                            // o que a pessoa quer
  bool rearmar = false;                          // a pessoa viu a falha e liberou
  bool tudo_bem = false;                         // sensores, prazos e limites
};

inline Modo proximo(Modo atual, const Entrada &e) {
  switch (atual) {
    case Modo::Parado: return e.ligar && e.tudo_bem ? Modo::Ligado : Modo::Parado;
    case Modo::Ligado: return !e.tudo_bem ? Modo::Falha : (e.ligar ? Modo::Ligado : Modo::Parado);
    case Modo::Falha: return e.rearmar && e.tudo_bem ? Modo::Parado : Modo::Falha;
  }
  return Modo::Falha;                            // valor impossível: trate como falha
}
```

A função não tem memória nem pino. Entra o momento e o que aconteceu, sai o próximo. O `switch` sem `default` tem uma vantagem: se você criar um quarto modo e esquecer dele aqui, o `-Wall` avisa.

## O PID em C++

O mesmo do [capítulo do PID](/controle/pid/), com derivada na medida e anti-windup:

```cpp
// arquivo: pid.hpp
#pragma once
#include <algorithm>

struct Ganhos {
  float kp, ki, kd;
};

class Pid {
 public:
  Pid(Ganhos g, float limite) : g_(g), limite_(limite) {}

  float passo(float alvo, float medida, float h) {
    const float erro = alvo - medida;
    const float derivada = comecou_ ? (medida - anterior_) / h : 0;
    anterior_ = medida;
    comecou_ = true;

    const float livre = g_.kp * erro + integral_ - g_.kd * derivada;
    const float saida = std::clamp(livre, -limite_, limite_);
    const bool ajuda_a_sair = (livre > saida) != (erro > 0);
    if (livre == saida || ajuda_a_sair) integral_ += g_.ki * erro * h;
    return saida;
  }

  void zera() { integral_ = anterior_ = 0; comecou_ = false; }

 private:
  Ganhos g_;
  float limite_;
  float integral_ = 0, anterior_ = 0;
  bool comecou_ = false;
};
```

Antes de qualquer fio, ele passa por uma roda simulada: a do [próximo capítulo](/robo-real/microcontrolador/), com constante de tempo de 120 ms, que fica mais pesada em 1,2 s. Em 2,4 s, o encoder desliga. Com 100% do PWM, a roda leve chega a 73,6 rad/s.

```cpp
#include <cmath>
#include <cstdio>
#include "maquina.hpp"
#include "pid.hpp"

const char *nome(Modo m) {
  return m == Modo::Parado ? "parado" : m == Modo::Ligado ? "ligado" : "falha";
}

int main() {
  const float H = 0.010f;
  Pid pid({.kp = 0.02f, .ki = 0.16f, .kd = 0}, 1);
  Modo modo = Modo::Parado;
  float roda = 0, pwm = 0;                       // rad/s, de -1 a 1
  int sem_pulso = 0;                             // ciclos com comando alto e roda parada

  for (int ciclo = 0; ciclo <= 300; ciclo++) {
    const float t = ciclo * H, medida = t < 2.4f ? roda : 0;
    sem_pulso = std::abs(pwm) > 0.4f && medida == 0 ? sem_pulso + 1 : 0;
    modo = proximo(modo, {.ligar = true, .rearmar = false, .tudo_bem = sem_pulso < 20});
    if (modo == Modo::Ligado) pwm = pid.passo(36.8f, medida, H);
    else { pwm = 0; pid.zera(); }

    if (ciclo % 60 == 0 || ciclo == 241) {
      std::printf("%4.2f s  %-6s  roda %5.1f rad/s  pwm %4.2f\n", t, nome(modo), roda, pwm);
    }
    const float ganho = t < 1.2f ? 73.6f : 55.2f;
    roda += (1 - std::exp(-H / 0.120f)) * (ganho * pwm - roda);
  }
}
```

```text
0.00 s  ligado  roda   0.0 rad/s  pwm 0.74
0.60 s  ligado  roda  36.8 rad/s  pwm 0.50
1.20 s  ligado  roda  36.8 rad/s  pwm 0.50
1.80 s  ligado  roda  36.5 rad/s  pwm 0.67
2.40 s  ligado  roda  36.8 rad/s  pwm 0.67
2.41 s  ligado  roda  36.8 rad/s  pwm 1.00
3.00 s  falha   roda   1.8 rad/s  pwm 0.00
```

**Confira na mão:** para 36,8 rad/s, a roda leve pede $36{,}8/73{,}6=0{,}50$. A pesada pede $36{,}8/55{,}2\approx0{,}67$. A integral achou os dois.

Em 2,4 s o encoder se cala. Para o PID, a roda parou, e ele acelera. O teste de "comando alto sem pulso" espera 20 ciclos e tranca a falha. Sem ele, o motor ficaria a toda, para sempre.

## O programa inteiro na placa

Agora junte tudo. Cada peça tem um dono, e nenhuma variável é dividida sem proteção:

```mermaid
flowchart LR
  E["encoder"] -->|"interrupção,<br/>atomic"| C["tarefa de controle<br/>núcleo 1, prioridade 10"]
  T["temporizador<br/>10 ms"] -->|"notificação"| C
  L["loop: teclado e tela<br/>prioridade 1"] -->|"caixa de correio<br/>pedido"| C
  C -->|"caixa de correio<br/>relato"| L
  C --> P["PWM"] --> M["motor"]
  C -->|"só depois do ciclo"| W["watchdog"]
```

A ligação é a de uma ponte H com um pino de força e um de sentido. Os dois arquivos `.hpp` são os de cima, sem mudar uma vírgula:

```cpp
#include <Arduino.h>
#include <atomic>
#include <esp_task_wdt.h>
#include "maquina.hpp"
#include "pid.hpp"

constexpr uint8_t ENC_A = 32, ENC_B = 33, FORCA = 25, SENTIDO = 26;
constexpr uint32_t CICLO_US = 10'000;
constexpr float RAD_POR_CONTAGEM = 2 * PI / 512;          // 256 riscos, duas bordas do fio A
constexpr float VELOCIDADE_MAXIMA = 90;                   // rad/s: acima disso é defeito

struct Pedido { float alvo; bool ligar, rearmar; };
struct Relato { Modo modo; float roda, pwm; uint32_t gasto_us; };

std::atomic<int32_t> contagem{0};
QueueHandle_t pedidos, relatos;
TaskHandle_t controle;

void IRAM_ATTR borda() {                                  // A mudou: B diz o sentido
  contagem.fetch_add(digitalRead(ENC_A) != digitalRead(ENC_B) ? 1 : -1);
}

void IRAM_ATTR hora() {
  BaseType_t acordou = pdFALSE;
  vTaskNotifyGiveFromISR(controle, &acordou);
  portYIELD_FROM_ISR(acordou);
}

void motor(float pwm) {
  digitalWrite(SENTIDO, pwm < 0);
  ledcWrite(FORCA, static_cast<uint32_t>(std::abs(pwm) * 1023));
}

void controla(void *) {
  Pid pid({.kp = 0.02f, .ki = 0.16f, .kd = 0}, 1);
  Pedido pedido{};
  Modo modo = Modo::Parado;
  float pwm = 0;
  int sem_pulso = 0;
  esp_task_wdt_add(nullptr);

  for (;;) {
    const uint32_t avisos = ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(50));
    const uint32_t inicio = micros();
    xQueueReceive(pedidos, &pedido, 0);                   // sem pedido novo, vale o anterior

    const float h = CICLO_US * 1e-6f;
    const float roda = contagem.exchange(0) * RAD_POR_CONTAGEM / h;
    sem_pulso = std::abs(pwm) > 0.4f && roda == 0 ? sem_pulso + 1 : 0;
    const bool tudo_bem = avisos == 1 && std::abs(roda) < VELOCIDADE_MAXIMA && sem_pulso < 20;

    modo = proximo(modo, {.ligar = pedido.ligar, .rearmar = pedido.rearmar, .tudo_bem = tudo_bem});
    if (pedido.rearmar) pedido = {};                      // rearmar vale uma vez e não religa
    if (modo == Modo::Ligado) pwm = pid.passo(pedido.alvo, roda, h);
    else { pwm = 0; pid.zera(); }
    motor(pwm);

    const Relato relato{modo, roda, pwm, micros() - inicio};
    xQueueOverwrite(relatos, &relato);
    esp_task_wdt_reset();                                 // só aqui, com o ciclo completo
  }
}

void setup() {
  pinMode(SENTIDO, OUTPUT);
  ledcAttach(FORCA, 20'000, 10);                          // 20 kHz, de 0 a 1023
  motor(0);
  Serial.begin(115200);
  pinMode(ENC_A, INPUT_PULLUP);
  pinMode(ENC_B, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(ENC_A), borda, CHANGE);

  pedidos = xQueueCreate(1, sizeof(Pedido));
  relatos = xQueueCreate(1, sizeof(Relato));
  const esp_task_wdt_config_t vigia = {.timeout_ms = 200, .idle_core_mask = 0, .trigger_panic = true};
  ESP_ERROR_CHECK(esp_task_wdt_reconfigure(&vigia));
  xTaskCreatePinnedToCore(controla, "controle", 4096, nullptr, 10, &controle, 1);

  hw_timer_t *relogio = timerBegin(1'000'000);
  timerAttachInterrupt(relogio, hora);
  timerAlarm(relogio, CICLO_US, true, 0);
}

void loop() {                                             // v 20: girar   p: parar   r: rearmar
  Pedido pedido{};
  bool novo = true;
  switch (Serial.read()) {
    case 'v': pedido = {.alvo = Serial.parseFloat(), .ligar = true, .rearmar = false}; break;
    case 'p': break;
    case 'r': pedido.rearmar = true; break;
    default: novo = false;
  }
  if (novo) xQueueOverwrite(pedidos, &pedido);

  Relato r;
  if (xQueueReceive(relatos, &r, 0)) {
    Serial.printf("modo %d  roda %6.1f rad/s  pwm %5.2f  conta %lu us\n", static_cast<int>(r.modo),
                  r.roda, r.pwm, (unsigned long)r.gasto_us);
  }
  delay(100);
}
```

:::caution[Compilado, ainda não testado na bancada]
Este programa compila para o ESP32, e a conta dele passou no teste com a roda simulada. Eu **não** o rodei com um motor de verdade. Na primeira vez, deixe a roda no ar, limite a corrente da fonte e teste o `p` antes de confiar.
:::

Três linhas para olhar com calma:

- **`contagem.exchange(0)`** lê e zera em um passo só. Ler e depois zerar perderia o pulso que chegasse no meio.
- **`if (pedido.rearmar) pedido = {};`** gasta o pedido. Sem isso, um único `r` rearmaria toda falha que viesse depois.
- **`avisos == 1`** faz a conta certa ser recusada quando ela chega na hora errada. O [próximo capítulo](/robo-real/microcontrolador/) é todo sobre isso.

Tudo está pronto em [`exemplos/cpp-esp32`](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/exemplos/cpp-esp32), com o teste do computador e o projeto do PlatformIO.

## Onde isso falha

- **Uma interrupção por borda tem teto.** Com muitos riscos e roda rápida, o processador só faz contar. Passe para o PCNT, do [capítulo dos pinos](/robo-real/pinos-e-barramentos/), que conta sozinho.
- **O fio A tremendo conta errado?** Não: ao vibrar em cima de uma borda, a conta vai e volta. Mas cada tremida é uma interrupção.
- **O pedido não envelhece.** Se o cabo soltar, o motor continua no último alvo. O exercício 4 resolve.
- **Dois mutex pegos em ordens diferentes** travam as duas tarefas: cada uma segura a chave que a outra quer. Pegue sempre na mesma ordem ou use só um.
- **O teste com `std::thread` não prova que não há corrida.** Ela pode aparecer uma vez por semana. O sanitizador `-fsanitize=thread` acha bem mais.

## Treino rápido

**1.** Duas tarefas somam 1 em uma variável comum que vale 10. Quais resultados são possíveis?

<details>

<summary>Resposta 1</summary>

12, se uma terminar antes de a outra ler. 11, se as duas lerem o 10.

</details>

**2.** Por que `volatile` não resolve?

<details>

<summary>Resposta 2</summary>

Ele obriga a reler a memória, mas ler, somar e guardar continuam sendo três passos.

</details>

**3.** Fila ou caixa de correio: a velocidade pedida pelo controle remoto?

<details>

<summary>Resposta 3</summary>

Caixa de correio. Só o último pedido interessa.

</details>

**4.** Uma fila de 10 medidas está cheia, e o controle tira uma a cada 8 ms. Qual a idade aproximada da que ele tira?

<details>

<summary>Resposta 4</summary>

Uns 80 ms: ela esperou as outras saírem.

</details>

**5.** `ulTaskNotifyTake` devolveu 3. O que aconteceu?

<details>

<summary>Resposta 5</summary>

O temporizador avisou três vezes desde a última leitura. A tarefa perdeu dois ciclos.

</details>

## Exercícios

**1.** Na cena da soma, quantas ordens diferentes existem para os seis passos, três de cada tarefa? Em quantas o resultado é 2?

<details>

<summary>Resposta 1</summary>

São $\binom{6}{3}=20$ ordens. Só dá 2 quando uma tarefa termina os três passos antes de a outra ler: 2 ordens. Nas outras 18, uma soma se perde.

</details>

**2.** Acrescente um modo `Aquecendo`, que dura 1 s entre `Parado` e `Ligado`, para calibrar o giroscópio. Que campo novo a `Entrada` precisa?

<details>

<summary>Resposta 2</summary>

Um `bool calibrado`, ou o tempo desde a última troca de modo. `Parado` vai para `Aquecendo`; `Aquecendo` vai para `Ligado` se `calibrado`, e para `Falha` se algo der errado. O compilador avisa do `case` que faltar.

</details>

**3.** Uma interrupção de encoder leva 3 µs. A roda gira a 73,6 rad/s, com 512 bordas por volta. Que fração do processador vai embora? E com um encoder de 4096?

<details>

<summary>Resposta 3</summary>

São $73{,}6/2\pi=11{,}7$ voltas/s, ou 5998 bordas/s: 18 ms a cada segundo, 1,8%. Com 4096, 14,4%. Com quatro rodas, mais da metade. Hora do PCNT.

</details>

**4.** Faça o motor parar se nenhum pedido chegar em 500 ms.

<details>

<summary>Resposta 4</summary>

Guarde a hora do último: `if (xQueueReceive(pedidos, &pedido, 0)) ultimo = inicio;` e, em seguida, `if (inicio - ultimo > 500'000) pedido.ligar = false;`. O modo volta para `Parado`. Quem manda precisa repetir o pedido, por exemplo, a cada 100 ms. É o "homem morto" dos trens.

</details>

**Próximo:** [9.14 · Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/)
