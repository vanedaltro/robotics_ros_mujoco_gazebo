idf_component_register(
    SRCS "main.c" "classicos.c" "controle.c" "rede.c" "protocolo.c" "seguranca.c" "sessao.c" "ligacao_usb.c" "ligacao_wifi.c"
    INCLUDE_DIRS "."
    REQUIRES esp_driver_uart esp_event esp_netif esp_timer esp_wifi lwip nvs_flash)
target_compile_options(${COMPONENT_LIB} PRIVATE -Wall -Wextra -Wno-missing-field-initializers)
