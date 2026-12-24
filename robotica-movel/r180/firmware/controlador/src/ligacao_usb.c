#include "driver/uart.h"
#include "esp_check.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "ligacao.h"

enum { PORTA = UART_NUM_0, VELOCIDADE = 921600, FILA = 2048 };

static void tarefa(void *argumento) {
    Atende atende = argumento;
    static Receptor receptor;
    static uint8_t bytes[256], quadro[QUADRO_MAX];
    for (;;) {
        // Espera o primeiro byte sem gastar processador e depois pega o que já chegou
        int lidos = uart_read_bytes(PORTA, bytes, 1, portMAX_DELAY);
        size_t prontos = 0;
        uart_get_buffered_data_len(PORTA, &prontos);
        if (prontos > sizeof bytes - 1) prontos = sizeof bytes - 1;
        if (lidos == 1 && prontos) lidos += uart_read_bytes(PORTA, bytes + 1, prontos, 0);
        for (int i = 0; i < lidos; i++) {
            if (!protocolo_recebe(&receptor, bytes[i])) continue;
            size_t tamanho = atende(&receptor.mensagem, quadro);
            if (tamanho) uart_write_bytes(PORTA, quadro, tamanho);
        }
    }
}

void ligacao_usb_inicia(Atende atende) {
    const uart_config_t ajustes = {
        .baud_rate = VELOCIDADE,
        .data_bits = UART_DATA_8_BITS,
        .parity = UART_PARITY_DISABLE,
        .stop_bits = UART_STOP_BITS_1,
        .flow_ctrl = UART_HW_FLOWCTRL_DISABLE,
    };
    ESP_ERROR_CHECK(uart_driver_install(PORTA, FILA, FILA, 0, NULL, 0));
    ESP_ERROR_CHECK(uart_param_config(PORTA, &ajustes));
    ESP_ERROR_CHECK(uart_set_rx_timeout(PORTA, 2)); // entrega o fim do quadro 2 símbolos depois do último byte
    xTaskCreatePinnedToCore(tarefa, "usb", 4096, atende, configMAX_PRIORITIES - 2, NULL, 1);
}
