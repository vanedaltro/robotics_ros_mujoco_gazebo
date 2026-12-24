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
