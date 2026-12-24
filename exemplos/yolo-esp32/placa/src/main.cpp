// Recebe uma foto pela USB, roda o YOLO nos dois núcleos e devolve as caixas.
//   vai:   "FOTO" ou "CRUS" + 12288 bytes + soma de conferência (4 bytes)
//   volta: "CAIX" + tempo em µs + quantidade + caixas (5 floats cada)      ou      "NUMS" + tempo + os 240 números
#include <Arduino.h>
#include <esp_rom_crc.h>
#include "yolo.hpp"

constexpr int FOTO = yolo::LARGURA * yolo::ALTURA, NUMEROS = 5 * yolo::COLUNAS * yolo::LINHAS;
static uint8_t foto[FOTO], a[yolo::MAIOR_A], b[yolo::MAIOR_B];
static float saida[NUMEROS];

// O ajudante mora no núcleo 0 e faz metade dos canais de cada camada.
struct Metade { void (*chama)(const void*, int, int); const void* tarefa; int de, ate; };
static Metade metade;
static TaskHandle_t ajudante, principal;

static void ajudar(void*) {
  for (;;) {
    ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
    metade.chama(metade.tarefa, metade.de, metade.ate);
    xTaskNotifyGive(principal);
  }
}

template <class Tarefa>
static void nos_dois_nucleos(const Tarefa& tarefa, int n) {
  metade = {[](const void* t, int de, int ate) { (*static_cast<const Tarefa*>(t))(de, ate); }, &tarefa, n / 2, n};
  xTaskNotifyGive(ajudante);
  tarefa(0, n / 2);
  ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
}

static bool receber(bool& crus) {
  static uint32_t janela = 0;                       // os últimos 4 bytes: assim ele se acha mesmo no meio da conversa
  while (Serial.available()) {
    janela = janela << 8 | uint8_t(Serial.read());
    crus = janela == 0x43525553;                    // "CRUS"
    if (!crus && janela != 0x464F544F) continue;    // "FOTO"
    janela = 0;
    uint32_t soma;
    if (Serial.readBytes(foto, FOTO) != FOTO || Serial.readBytes(reinterpret_cast<uint8_t*>(&soma), 4) != 4) return false;
    if (soma == esp_rom_crc32_le(0, foto, FOTO)) return true;
    Serial.write("ERRO", 4);
    return false;
  }
  return false;
}

static void responder(const char* nome, uint32_t tempo, const void* dados, size_t bytes) {
  Serial.write(nome, 4);
  Serial.write(reinterpret_cast<const uint8_t*>(&tempo), 4);
  Serial.write(static_cast<const uint8_t*>(dados), bytes);
}

void setup() {
  Serial.setRxBufferSize(16384);                    // cabe uma foto inteira: a próxima chega enquanto a rede calcula
  Serial.begin(921600);
  Serial.setTimeout(500);
  principal = xTaskGetCurrentTaskHandle();
  xTaskCreatePinnedToCore(ajudar, "ajudante", 4096, nullptr, 1, &ajudante, 0);
  Serial.printf("\nPRONTO memoria livre %u\n", unsigned(ESP.getFreeHeap()));
}

void loop() {
  bool crus;
  if (!receber(crus)) { delay(1); return; }
  const uint32_t t0 = micros();
  yolo::rede(foto, a, b, saida, [](const auto& tarefa, int n) { nos_dois_nucleos(tarefa, n); });
  struct { uint32_t n; yolo::Caixa c[10]; } achados;
  achados.n = yolo::caixas(saida, yolo::LIMIAR, achados.c, 10);
  const uint32_t tempo = micros() - t0;
  if (crus) responder("NUMS", tempo, saida, sizeof saida);
  else responder("CAIX", tempo, &achados, 4 + achados.n * sizeof(yolo::Caixa));
}
