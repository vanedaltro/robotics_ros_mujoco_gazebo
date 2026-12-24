#include "ligacao.h"

#if __has_include("wifi_segredo.h")
#include <string.h>

#include "esp_check.h"
#include "esp_event.h"
#include "esp_log.h"
#include "esp_netif.h"
#include "esp_wifi.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "lwip/sockets.h"
#include "nvs_flash.h"
#include "wifi_segredo.h"

enum { PORTA = 5179 };

static const char *const NOME = "wifi_r180";

// Cada pacote UDP leva um quadro inteiro. A resposta volta para quem perguntou.
static void tarefa(void *argumento) {
    Atende atende = argumento;
    static uint8_t bytes[QUADRO_MAX], quadro[QUADRO_MAX];
    int tomada = socket(AF_INET, SOCK_DGRAM, IPPROTO_UDP);
    struct sockaddr_in aqui = {.sin_family = AF_INET, .sin_port = htons(PORTA), .sin_addr.s_addr = htonl(INADDR_ANY)};
    if (tomada < 0 || bind(tomada, (struct sockaddr *)&aqui, sizeof aqui) < 0) {
        ESP_LOGE(NOME, "nao abriu a porta %d", PORTA);
        vTaskDelete(NULL);
    }
    for (;;) {
        struct sockaddr_in origem;
        socklen_t espaco = sizeof origem;
        int lidos = recvfrom(tomada, bytes, sizeof bytes, 0, (struct sockaddr *)&origem, &espaco);
        Receptor receptor = {0};
        for (int i = 0; i < lidos; i++) {
            if (!protocolo_recebe(&receptor, bytes[i])) continue;
            size_t tamanho = atende(&receptor.mensagem, quadro);
            if (tamanho) sendto(tomada, quadro, tamanho, 0, (struct sockaddr *)&origem, espaco);
        }
    }
}

static void aconteceu(void *argumento, esp_event_base_t base, int32_t evento, void *dados) {
    static bool aberta;
    if (base == WIFI_EVENT && (evento == WIFI_EVENT_STA_START || evento == WIFI_EVENT_STA_DISCONNECTED)) {
        esp_wifi_connect();
    } else if (base == IP_EVENT && evento == IP_EVENT_STA_GOT_IP) {
        const ip_event_got_ip_t *ip = dados;
        ESP_LOGI(NOME, "python -m sim.hil --wifi " IPSTR, IP2STR(&ip->ip_info.ip));
        if (!aberta) xTaskCreatePinnedToCore(tarefa, "wifi", 6144, argumento, configMAX_PRIORITIES - 3, NULL, 1);
        aberta = true;
    }
}

void ligacao_wifi_inicia(Atende atende) {
    if (nvs_flash_init() != ESP_OK) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ESP_ERROR_CHECK(nvs_flash_init());
    }
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_sta();
    const wifi_init_config_t inicial = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&inicial));
    ESP_ERROR_CHECK(esp_wifi_set_storage(WIFI_STORAGE_RAM)); // a senha não fica gravada na NVS
    ESP_ERROR_CHECK(esp_event_handler_register(WIFI_EVENT, ESP_EVENT_ANY_ID, aconteceu, atende));
    ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT, IP_EVENT_STA_GOT_IP, aconteceu, atende));
    wifi_config_t rede = {.sta = {.ssid = WIFI_NOME, .password = WIFI_SENHA}};
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &rede));
    ESP_ERROR_CHECK(esp_wifi_start());
    ESP_ERROR_CHECK(esp_wifi_set_ps(WIFI_PS_NONE)); // o modo econômico atrasa cada pacote em até 100 ms
}

#else

void ligacao_wifi_inicia(Atende atende) { (void)atende; }

#endif
