// Pinos, relógio e botão. Quem decide é o robo.hpp.
#include <Arduino.h>
#include <esp_task_wdt.h>
#include "driver/pulse_cnt.h"
#include "robo.hpp"

constexpr uint8_t ESQ_1 = 25, ESQ_2 = 26, DIR_1 = 27, DIR_2 = 13, PONTE = 23;   // DRV8833
constexpr uint8_t ENC_E_A = 18, ENC_E_B = 19, ENC_D_A = 16, ENC_D_B = 17;
constexpr uint8_t BATERIA = 36, MOTORES = 39;                                   // divisores de 33k e 10k
constexpr uint8_t BOTAO = 4, LED = 2;
constexpr int BITS = 11, TOPO = 1 << BITS;                                      // 20 kHz
constexpr float DIVISOR = 43.0f / 10.0f;

enum class Ordem : uint8_t { Para, Rearma, Reta, Piao, Quadrado };
struct Relato { Modo modo; Defeito defeito; Pose pose; float bateria; int soma_e, soma_d; };

QueueHandle_t ordens, relatos;
TaskHandle_t controle;

void IRAM_ATTR hora() {
  BaseType_t acordou = pdFALSE;
  vTaskNotifyGiveFromISR(controle, &acordou);
  portYIELD_FROM_ISR(acordou);
}

pcnt_unit_handle_t encoder(int a, int b) {
  pcnt_unit_config_t ajuste = {};
  ajuste.low_limit = -32000;
  ajuste.high_limit = 32000;
  ajuste.flags.accum_count = 1;
  pcnt_unit_handle_t unidade;
  ESP_ERROR_CHECK(pcnt_new_unit(&ajuste, &unidade));
  pcnt_glitch_filter_config_t filtro = {.max_glitch_ns = 1000};
  ESP_ERROR_CHECK(pcnt_unit_set_glitch_filter(unidade, &filtro));
  const int borda[2] = {a, b}, nivel[2] = {b, a};
  const auto MAIS = PCNT_CHANNEL_EDGE_ACTION_INCREASE, MENOS = PCNT_CHANNEL_EDGE_ACTION_DECREASE;
  for (int i = 0; i < 2; i++) {
    pcnt_chan_config_t c = {};
    c.edge_gpio_num = borda[i];
    c.level_gpio_num = nivel[i];
    pcnt_channel_handle_t canal;
    ESP_ERROR_CHECK(pcnt_new_channel(unidade, &c, &canal));
    ESP_ERROR_CHECK(pcnt_channel_set_edge_action(canal, i ? MAIS : MENOS, i ? MENOS : MAIS));
    ESP_ERROR_CHECK(pcnt_channel_set_level_action(canal, PCNT_CHANNEL_LEVEL_ACTION_KEEP, PCNT_CHANNEL_LEVEL_ACTION_INVERSE));
  }
  ESP_ERROR_CHECK(pcnt_unit_add_watch_point(unidade, ajuste.low_limit));
  ESP_ERROR_CHECK(pcnt_unit_add_watch_point(unidade, ajuste.high_limit));
  ESP_ERROR_CHECK(pcnt_unit_enable(unidade));
  ESP_ERROR_CHECK(pcnt_unit_clear_count(unidade));
  ESP_ERROR_CHECK(pcnt_unit_start(unidade));
  return unidade;
}

int conta(pcnt_unit_handle_t unidade) {
  int n = 0;
  ESP_ERROR_CHECK(pcnt_unit_get_count(unidade, &n));
  return n;
}

float volts(uint8_t pino) {
  uint32_t soma = 0;
  for (int i = 0; i < 4; i++) soma += analogReadMilliVolts(pino);
  return DIVISOR * soma / 4 / 1000.0f;
}

/** Um lado fica em cima e o outro pisca: entre os pulsos, o motor freia em vez de soltar. */
void motor(uint8_t um, uint8_t dois, float pwm) {
  const int resto = lroundf((1 - std::min(std::abs(pwm), 1.0f)) * TOPO);
  ledcWrite(um, pwm >= 0 ? TOPO : resto);
  ledcWrite(dois, pwm >= 0 ? resto : TOPO);
}

void obedece(Robo &robo, Ordem ordem) {
  switch (ordem) {
    case Ordem::Para: robo.para(); break;
    case Ordem::Rearma: robo.rearma(); break;
    case Ordem::Reta: robo.comeca(RETA, 1); break;
    case Ordem::Piao: robo.comeca(PIAO, 1); break;
    case Ordem::Quadrado: robo.comeca(QUADRADO, 8); break;
  }
}

void controla(void *) {
  Robo robo;                                       // depois de calibrar: Robo robo({.raio_e = ..., })
  const pcnt_unit_handle_t esquerda = encoder(ENC_E_A, ENC_E_B), direita = encoder(ENC_D_A, ENC_D_B);
  int antes_e = 0, antes_d = 0;
  esp_task_wdt_add(nullptr);

  for (;;) {
    const uint32_t avisos = ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(100));
    Ordem ordem;
    if (xQueueReceive(ordens, &ordem, 0)) obedece(robo, ordem);

    const int e = conta(esquerda), d = conta(direita);
    const Leitura leitura{.e = e - antes_e, .d = d - antes_d, .bateria = volts(BATERIA), .motores = volts(MOTORES), .no_prazo = avisos == 1};
    antes_e = e;
    antes_d = d;

    const Par pwm = robo.passo(leitura);
    motor(ESQ_1, ESQ_2, pwm.e);
    motor(DIR_1, DIR_2, pwm.d);
    digitalWrite(PONTE, robo.modo() == Modo::Ligado);

    const Relato relato{robo.modo(), robo.defeito(), robo.pose(), leitura.bateria, e, d};
    xQueueOverwrite(relatos, &relato);
    esp_task_wdt_reset();                          // só aqui, com o ciclo completo
  }
}

void setup() {
  pinMode(PONTE, OUTPUT);
  digitalWrite(PONTE, LOW);                        // antes de tudo: ponte desligada
  Serial.begin(115200);
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  for (uint8_t pino : {ESQ_1, ESQ_2, DIR_1, DIR_2}) {
    if (!ledcAttach(pino, 20'000, BITS)) { Serial.println("PWM recusado: motores desligados"); return; }
  }
  ordens = xQueueCreate(4, sizeof(Ordem));
  relatos = xQueueCreate(1, sizeof(Relato));
  const esp_task_wdt_config_t vigia = {.timeout_ms = 300, .idle_core_mask = 0, .trigger_panic = true};
  ESP_ERROR_CHECK(esp_task_wdt_reconfigure(&vigia));
  xTaskCreatePinnedToCore(controla, "controle", 6144, nullptr, 10, &controle, 1);
  hw_timer_t *relogio = timerBegin(1'000'000);
  timerAttachInterrupt(relogio, hora);
  timerAlarm(relogio, static_cast<uint64_t>(CICLO * 1e6f + 0.5f), true, 0);
}

void manda(Ordem ordem) { xQueueSend(ordens, &ordem, pdMS_TO_TICKS(50)); }

/** Conta os apertos até o botão ficar 0,8 s quieto. */
int apertos() {
  int n = 0;
  for (uint32_t ultimo = millis(); n == 0 || millis() - ultimo < 800; delay(5)) {
    if (digitalRead(BOTAO) == HIGH) { if (n == 0) return 0; continue; }
    n++;
    while (digitalRead(BOTAO) == LOW) delay(30);   // espera soltar; o contato já parou de quicar
    ultimo = millis();
  }
  return n;
}

void loop() {
  if (!relatos) { delay(1000); return; }           // o PWM falhou no setup
  Relato r;
  xQueuePeek(relatos, &r, portMAX_DELAY);
  digitalWrite(LED, r.modo == Modo::Falha ? millis() / 100 % 2 : r.modo == Modo::Ligado);

  if (digitalRead(BOTAO) == LOW) {
    if (r.modo != Modo::Parado) {                  // andando, para na hora; em falha, rearma
      manda(r.modo == Modo::Ligado ? Ordem::Para : Ordem::Rearma);
      while (digitalRead(BOTAO) == LOW) delay(30);
    } else if (const int n = apertos(); n >= 1 && n <= 3) {
      delay(3000);                                 // tempo de tirar a mão
      manda(n == 1 ? Ordem::Reta : n == 2 ? Ordem::Piao : Ordem::Quadrado);
    }
  }

  static uint32_t impresso = 0;
  if (millis() - impresso > 250) {
    impresso = millis();
    Serial.printf("modo %d  defeito %d  %.2f V  encoders %d %d  pose %.3f %.3f %.1f\n", static_cast<int>(r.modo),
                  static_cast<int>(r.defeito), r.bateria, r.soma_e, r.soma_d, r.pose.x, r.pose.y, r.pose.rumo * RAD_TO_DEG);
  }
  delay(10);
}
