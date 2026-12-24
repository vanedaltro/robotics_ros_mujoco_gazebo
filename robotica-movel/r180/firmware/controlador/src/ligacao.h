// Os dois caminhos entre a placa e o computador. Os dois levam os mesmos quadros (protocolo.h).
#pragma once

#include "protocolo.h"

// Recebe uma mensagem e devolve o tamanho da resposta em quadro, ou zero. Pode ser chamada pelas duas tarefas.
typedef size_t (*Atende)(const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]);

// Usa a serial que já está ligada à USB, a 921.600 bps.
void ligacao_usb_inicia(Atende atende);
// Entra na rede de wifi_segredo.h e ouve a porta UDP 5179. Sem esse arquivo, não faz nada.
void ligacao_wifi_inicia(Atende atende);
