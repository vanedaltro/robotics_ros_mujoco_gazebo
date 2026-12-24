// Controlador do R180 no ESP32, no comando do robô simulado. Nenhum pino é acionado além da serial da USB.
#include <string.h>

#include "esp_check.h"
#include "esp_heap_caps.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include "ligacao.h"
#include "rede_dados.h"
#include "sessao.h"

static Sessao sessao;
static SemaphoreHandle_t vez;

static uint32_t relogio_us(void) { return (uint32_t)esp_timer_get_time(); }

// USB e Wi-Fi podem falar ao mesmo tempo, mas o controlador é um só.
static size_t atende(const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]) {
    xSemaphoreTake(vez, portMAX_DELAY);
    size_t tamanho = sessao_atende(&sessao, mensagem, quadro);
    xSemaphoreGive(vez);
    return tamanho;
}

// O único lugar que corta a força. Ainda não há motor ligado: aqui entra o pino que habilita a ponte H.
static void corta_motores(void) {}

// Roda sozinha, fora das tarefas que conversam: se elas travarem ou o cabo sair, os motores desligam mesmo assim.
static void vigia(void *nada) {
    (void)nada;
    static int ocupada;
    if (xSemaphoreTake(vez, 0) != pdTRUE) {
        // Uma decisão leva 3 ms. Presa por mais de 50, algo travou
        if (++ocupada >= 5) corta_motores();
        return;
    }
    ocupada = 0;
    if (sessao_vigia(&sessao)) corta_motores();
    xSemaphoreGive(vez);
}

static void vigia_inicia(void) {
    const esp_timer_create_args_t ajustes = {.callback = vigia, .name = "vigia"};
    esp_timer_handle_t relogio;
    ESP_ERROR_CHECK(esp_timer_create(&ajustes, &relogio));
    ESP_ERROR_CHECK(esp_timer_start_periodic(relogio, 10000));
}

// Na flash, só ler os pesos levaria 21 ms por decisão. Na RAM, a decisão toda leva 2,5 ms.
static const uint8_t *na_ram(const uint8_t *pesos, size_t bytes) {
    uint8_t *copia = heap_caps_malloc(bytes, MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT);
    ESP_ERROR_CHECK(copia ? ESP_OK : ESP_ERR_NO_MEM);
    return memcpy(copia, pesos, bytes);
}

void app_main(void) {
    vez = xSemaphoreCreateMutex();
    // Antes do Wi-Fi, que reparte a memória livre em pedaços menores
    sessao.rede.pesos1 = na_ram(PESOS1, sizeof PESOS1);
    sessao.rede.pesos2 = na_ram(PESOS2, sizeof PESOS2);
    sessao.relogio_us = relogio_us;
    esp_log_level_set("wifi_r180", ESP_LOG_INFO);
    vigia_inicia();
    ligacao_usb_inicia(atende);
    ligacao_wifi_inicia(atende);
}
