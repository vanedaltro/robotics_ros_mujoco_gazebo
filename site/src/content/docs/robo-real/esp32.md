---
title: "9.14 · ESP32: qual placa e o que ela aguenta"
description: "Você procura ESP32 na loja e aparecem quarenta placas. Algumas têm câmera, algumas têm um núcleo só, uma nem tem Wi-Fi. Todas se chamam ESP32. Qual delas segura o…"
---

Você procura "ESP32" na loja e aparecem quarenta placas. Uma tem câmera. Outra é do tamanho de uma unha. Outra custa o triplo e nem Wi-Fi tem. Todas se chamam ESP32.

Qual delas segura o seu robô em pé? Este capítulo responde com números: quanta memória, quantos pinos, quantos milissegundos. E diz também o que **não** roda, para você não descobrir depois de soldar.

**Antes de começar:** [Controle em microcontrolador](/robo-real/microcontrolador/) e [Quantização](/robo-real/quantizacao/).

## Chip, módulo e placa

São três coisas, uma dentro da outra:

- **Chip:** o quadradinho preto da Espressif. Tem processador, memória RAM, rádio e periféricos. ESP32-S3 é nome de chip.
- **Módulo:** o chip mais a memória flash, o cristal e a antena, debaixo de uma tampa de metal. ESP32-S3-WROOM-1 é nome de módulo.
- **Placa:** o módulo mais o conector USB, o regulador de tensão, os botões e os pinos. ESP32-S3-DevKitC-1 é nome de placa.

Isso importa na hora da compra. Duas placas com o mesmo chip podem ter memórias diferentes. Olhe o código do módulo: em `N8R8`, são 8 MB de flash e 8 MB de PSRAM. Se não tem `R`, não tem PSRAM.

E existem três memórias, que muita loja mistura em um número só:

| Memória | Para que serve | Velocidade |
|---|---|---|
| **RAM interna** | variáveis, pilhas, os pesos da rede que tem pressa | a mais rápida |
| **PSRAM** | fotos da câmera, redes grandes | mais lenta, fica fora do chip |
| **Flash** | o programa e tudo que não muda | lenta, mas não apaga ao desligar |

## Os chips da família

| Chip | Núcleos e relógio | RAM interna | Pinos | Rádio | Destaque |
|---|---|---:|---:|---|---|
| **ESP32** | 2 a 240 MHz | 520 kB | 34 | Wi-Fi, Bluetooth clássico e LE | o original, com exemplo para tudo |
| **ESP32-S3** | 2 a 240 MHz | 512 kB | 45 | Wi-Fi, Bluetooth LE | instruções para redes, USB, câmera |
| **ESP32-S2** | 1 a 240 MHz | 320 kB | 43 | Wi-Fi | USB, sem Bluetooth |
| **ESP32-C3** | 1 a 160 MHz | 400 kB | 22 | Wi-Fi, Bluetooth LE | pequeno e simples |
| **ESP32-C6** | 1 a 160 MHz | 512 kB | 30 | Wi-Fi 6, Bluetooth LE, Zigbee e Thread | casa inteligente |
| **ESP32-P4** | 2 a 400 MHz | 768 kB | 55 | **nenhum** | o mais forte, para câmera e tela |

Duas colunas escondidas mudam a vida de quem faz robô:

- **Conta com vírgula no hardware (FPU).** ESP32, S3 e P4 têm. S2, C3 e C6 não têm, e cada `float` vira uma pequena sub-rotina. O LQR ainda roda neles; uma rede em `float` sofre.
- **Contador de pulsos (PCNT).** É o periférico que lê encoder sem incomodar o processador. O C3 **não tem**. Dá para usar interrupções, como no capítulo 9.12, mas cada pulso custa tempo.

## As placas que você vai encontrar

<cena-3d nome="placas-do-esp32"></cena-3d>

| Placa | Chip | Memória extra | Use para | Cuidado |
|---|---|---|---|---|
| **DevKitC, DevKit V1** | ESP32 | 4 MB de flash | aprender, robô de duas rodas | larga: em muitas protoboards sobra uma fileira só |
| **S3-DevKitC-1** | S3 | até 16 MB de flash e 16 MB de PSRAM | robô com rede neural | há versões sem PSRAM |
| **XIAO ESP32S3 Sense** | S3 | 8 MB de flash e 8 MB de PSRAM | câmera em robô pequeno | poucos pinos na borda |
| **ESP32-CAM** | ESP32 | 4 MB de flash e 4 MB de PSRAM | câmera barata | não tem USB, e a câmera come quase todos os pinos |
| **C3 SuperMini** | C3 | 4 MB de flash | um sensor, um controle remoto | sem PCNT, um núcleo só |
| **C6-DevKitC-1** | C6 | 8 MB de flash | sensores que falam Thread ou Zigbee | um núcleo só |
| **P4-Function-EV-Board** | P4 | 16 MB de flash e 32 MB de PSRAM | visão a sério | o Wi-Fi vem de um C6 ao lado |

O R180 foi projetado com dois S3: um na cabeça, com a câmera, e outro no corpo, com a IMU e os motores. Os tempos que medi neste curso são do ESP32 original, de uma DevKit comum. O S3 tem a mesma velocidade de relógio e instruções melhores, mas esse eu ainda não medi.

**Minha sugestão para o primeiro robô:** uma S3-DevKitC-1 com PSRAM. Se já tem uma DevKit velha na gaveta, use a da gaveta.

## Isso cabe? Isso dá tempo?

São duas perguntas, e as duas têm conta.

**Cabe?** Some os bytes dos pesos e compare com a RAM **livre**, não com a da propaganda. No ESP32, depois do programa, das pilhas e do sistema, sobraram uns 330 kB no programa com que medi a rede do R180, com o Wi-Fi desligado. Ligado, ele leva mais algumas dezenas.

**Dá tempo?** Quase todo o tempo de uma rede vai em multiplicar e somar. Cada peso é uma conta dessas. No capítulo anterior, a rede do R180 fez 142.336 delas em 2,5 ms:

$$
\frac{0{,}0025\ \text{s}\times 240\,000\,000\ \text{ciclos/s}}{142\,336\ \text{contas}}\approx 4{,}2\ \text{ciclos por conta}
$$

Com esse número você estima a sua rede antes de gravar a placa:

```python
CICLOS = {                       # ciclos por multiplicação, medidos no ESP32 a 240 MHz
    "float na flash": 76.5e-3 * 240e6 / 142_336,
    "int8 na RAM, C comum": 6.1e-3 * 240e6 / 142_336,
    "int8 na RAM, com MAC": 2.5e-3 * 240e6 / 142_336,
}
for modo, c in CICLOS.items():
    print(f"{modo:22} {c:6.1f} ciclos por conta")

def rede(*camadas):
    pesos = sum(a * b for a, b in zip(camadas, camadas[1:]))
    vieses = sum(camadas[1:])
    return pesos, pesos + 4 * vieses                 # contas e bytes em int8

print()
for nome, camadas in {
    "copia o LQR": (4, 32, 32, 1),
    "R180": (296, 256, 256, 4),
    "R180 dobrada": (296, 512, 512, 4),
}.items():
    contas, bytes_ = rede(*camadas)
    ms = 1000 * contas * CICLOS["int8 na RAM, com MAC"] / 240e6
    print(f"{nome:13} {contas:7,} contas  {bytes_ / 1000:6.1f} kB  {ms:5.2f} ms"
          f"  {'cabe' if bytes_ < 330_000 else 'NÃO cabe'} na RAM"
          f"  {'dá' if ms < 8 else 'NÃO dá'} em 8 ms")
```

```text
float na flash          129.0 ciclos por conta
int8 na RAM, C comum     10.3 ciclos por conta
int8 na RAM, com MAC      4.2 ciclos por conta

copia o LQR     1,184 contas     1.4 kB   0.02 ms  cabe na RAM  dá em 8 ms
R180          142,336 contas   144.4 kB   2.50 ms  cabe na RAM  dá em 8 ms
R180 dobrada  415,744 contas   419.9 kB   7.30 ms  NÃO cabe na RAM  dá em 8 ms
```

Dobrar os neurônios quase triplicou as contas. Repare que a memória acaba antes do tempo. É o normal no ESP32.

A estimativa serve para redes de camadas cheias, como as nossas. Em redes muito pequenas o tempo de entrar e sair das funções pesa, e a conta fica otimista. Sempre termine medindo na placa.

## O que roda e o que não roda

| Tarefa | Onde | Quanto leva | Serve para robô? |
|---|---|---|---|
| PID, LQR, filtro complementar | qualquer um | muito menos que 1 ms | sim, com folga |
| Filtro de Kalman de 4 estados | com FPU | bem menos que 1 ms | sim |
| Rede do R180, 8 bits | ESP32 | 2,5 ms, medido | sim, a cada 8 ms |
| "Tem gente na foto?", 96 × 96 | S3 | 54 ms | sim, para decidir, não para equilibrar |
| a mesma rede | ESP32 | 380 ms | só sem pressa |
| Detector pequeno, 224 × 224 | S3 | mais de 7 por segundo | sim, seguir um objeto |
| [Um YOLO só de pessoas](/robo-real/yolo-no-esp32/), 128 × 96 | ESP32 | 0,21 s, medido | sim, 4,6 fotos por segundo |
| YOLO11n, 320 × 320 | S3 | cerca de 1 s | uma foto por vez |
| YOLO11n, 320 × 320 | P4 | cerca de 0,32 s | 3 por segundo, no limite |
| YOLO11n, 640 × 640 | S3 | 4 s | não |
| micro-ROS | ESP32, S2, S3, C3, C6 | depende da rede | sim, como um nó pequeno |
| ROS 2 inteiro, Nav2, SLAM denso | nenhum | não cabe | use um computador |
| Treinar a rede do R180 | nenhum | não cabe | treine no computador |

Os tempos das redes de imagem são os publicados pela Espressif, com redes em 8 bits. Eu não os repeti. A exceção é o YOLO de pessoas, que eu medi e a gente monta no [capítulo 9.16](/robo-real/yolo-no-esp32/).

Olhe a diferença do "tem gente na foto?": 54 contra 380 ms, no mesmo relógio. O S3 tem instruções que fazem várias multiplicações de 8 bits de uma vez. **Sem quantizar, você não usa essas instruções**, e a mesma rede leva 2,3 s.

Daqui sai uma divisão de trabalho que funciona: **o reflexo mora no ESP32, e o pensamento mora no computador**. Equilibrar não espera o Wi-Fi. Escolher o caminho até a cozinha pode esperar.

```mermaid
flowchart LR
  C["computador<br/>mapa, visão, plano"] -->|"vá a 0,2 m/s<br/>10 vezes por segundo"| E["ESP32<br/>equilíbrio e segurança<br/>250 vezes por segundo"]
  E -->|"posição, bateria, avisos"| C
  E --> M["motores"]
  S["IMU e encoders"] --> E
```

Se o computador sumir, o ESP32 para o robô. Essa regra fica no ESP32, claro.

## Dois núcleos, muitas tarefas

O ESP32 roda o **FreeRTOS**, um sistema operacional pequeno. Filas, mutex e interrupções estão em [Várias tarefas](/robo-real/cpp-tarefas/). Você escreve tarefas, dá uma prioridade a cada uma e, nos chips de dois núcleos, escolhe onde ela mora. Em cada núcleo, roda a tarefa pronta de maior prioridade. As outras esperam.

O rádio trabalha com prioridade alta no núcleo 0. No Arduino, o seu `loop()` fica no núcleo 1, com prioridade 1, quase a mais baixa. Agora ponha o controle no lugar errado:

<cena-3d nome="dois-nucleos"></cena-3d>

Os 2,5 ms do controle são medidos. As rajadas do Wi-Fi e o tempo da tela são inventados, para você ver o efeito.

O arranjo que recomendo: **controle no núcleo 1, com prioridade alta; rádio no 0; impressão e tela com prioridade baixa**. Assim:

```cpp
#include <Arduino.h>

volatile uint32_t piorFim = 0;                   // µs, para mostrar em outra tarefa

void decide() { delayMicroseconds(2500); }       // aqui entram sensores, rede e motores

void controle(void *) {
  TickType_t proxima = xTaskGetTickCount();
  for (;;) {
    uint32_t inicio = micros();
    decide();
    uint32_t gasto = micros() - inicio;
    if (gasto > piorFim) piorFim = gasto;
    vTaskDelayUntil(&proxima, pdMS_TO_TICKS(8)); // acorda a cada 8 ms, sem acumular atraso
  }
}

void setup() {
  Serial.begin(115200);
  // função, nome, pilha em bytes, argumento, prioridade, alça, núcleo
  xTaskCreatePinnedToCore(controle, "controle", 4096, nullptr, 10, nullptr, 1);
}

void loop() {                                    // prioridade 1: só roda quando sobra tempo
  Serial.printf("pior decisão: %lu us\n", (unsigned long)piorFim);
  delay(1000);
}
```

`vTaskDelayUntil` marca a próxima hora a partir da hora **combinada**. Com um `delay(8)`, o ciclo teria 8 ms mais o tempo da conta, e o seu robô de 125 Hz viraria um de 95 Hz sem avisar.

O `8` só funciona porque o relógio do sistema bate a cada 1 ms, que é o padrão no Arduino. No ESP-IDF puro o padrão é 10 ms, e `pdMS_TO_TICKS(8)` vira **zero**. Mude `CONFIG_FREERTOS_HZ` para 1000.

## Wi-Fi e Bluetooth: ótimos, fora do laço

Rodei o controlador do R180 na placa com o simulador no computador, dos dois jeitos. Pela USB, a ida e volta levou 5,7 ms. Pelo Wi-Fi, a espera média foi de **19 ms**, e o limite era 8.

Não é defeito. O rádio divide o ar com o vizinho, repete o que se perdeu e às vezes some. Use para mandar pedidos, receber gráficos e atualizar o programa. Nunca para fechar o laço de equilíbrio.

- **Wi-Fi** só na faixa de 2,4 GHz, na maioria da família. Se a placa não acha a sua rede, confira se ela não é só de 5 GHz.
- **ESP-NOW** manda mensagens curtas de ESP32 para ESP32 sem roteador. Bom para controle remoto.
- **Bluetooth LE** gasta pouco. Bom para o celular.

## Alimentação: a causa número um de "reinicia sozinho"

O chip trabalha a 3,3 V. Quando o rádio transmite, o consumo salta por instantes, e a Espressif pede uma fonte de **pelo menos 500 mA** em 3,3 V. Se a tensão afunda, um circuito de proteção reinicia o chip. No monitor aparece `Brownout detector was triggered`.

- **Motor nunca sai do pino nem do 3,3 V da placa.** Ele tem a própria alimentação, com a ponte H no meio. Os terras ficam ligados.
- **Não ligue a bateria direto no 3V3.** Uma célula cheia tem 4,2 V. Ela vai no pino de 5 V, se o regulador aceitar, ou em um conversor.
- **USB e bateria ao mesmo tempo** podem se empurrar. Veja no esquema se a placa tem o diodo que separa os dois.

## Com o que programar

| Ferramenta | Boa para | Preço que você paga |
|---|---|---|
| **Arduino** | começar hoje, muita biblioteca pronta | esconde detalhes que o tempo real cobra depois |
| **ESP-IDF** | produto, tempo real, tudo que o chip faz | mais código para acender um LED |
| **PlatformIO** | projeto versionado, com as versões anotadas | mais um programa para aprender |
| **MicroPython** | testar um sensor em cinco minutos | lento, e a limpeza de memória para tudo quando quer |

O controlador do R180 usa ESP-IDF com PlatformIO. Os exemplos deste capítulo e do próximo são em Arduino, na versão 3 ou mais nova, porque são mais curtos. Compilei todos para o ESP32, mas eles não passaram pela bancada.

Antes de gravar por cima de uma placa que já funciona, guarde o que está nela:

```bash
esptool --port PORTA --baud 230400 read-flash 0 0x400000 copia.bin
```

Essa cópia pode ter a senha do seu Wi-Fi. Não publique.

## Como escolher em um minuto

1. Precisa de câmera ou rede neural de imagem? **S3 com PSRAM.** Se for a sério, P4 ou um computador.
2. Tem motor com encoder? Qualquer um **menos o C3**.
3. É rede de controle, como a do R180? **ESP32 ou S3**.
4. É só um sensor sem fio? **C3 ou C6**.
5. Conte os pinos: dois motores, dois encoders e uma IMU já pedem uns onze. Uma ESP32-CAM acabou aí.

## Onde isso falha

- **Copiar o projeto e trocar o chip.** Os números dos pinos mudam. O pino 21 do ESP32 é o SDA; no S3, não.
- **Contar com a RAM do anúncio.** De 520 kB, a sua variável não vai ver 520 kB. E ela está em pedaços: pode haver 180 kB livres e nenhum bloco de 150.
- **Achar que PSRAM resolve a pressa.** Ela guarda muito, mas entrega devagar. Pesos usados a cada 8 ms ficam na RAM interna.
- **Medir a média.** Quem derruba o robô é o pior caso. Meça com o Wi-Fi ligado, a tela ligada e a bateria no fim.
- **Imprimir dentro do controle.** A 115.200 bits por segundo, uma linha de 80 letras leva 7 ms para sair.

## Treino rápido

1. O que quer dizer `N16R8` no nome do módulo?
2. Qual chip da tabela não tem rádio nenhum?
3. Uma rede tem 60.000 contas. A 4,2 ciclos cada, a 240 MHz, quanto leva?
4. Em que núcleo você põe o controle, se o Wi-Fi está ligado?
5. O C3 lê um encoder?

<details>

<summary>Respostas do treino</summary>

1. 16 MB de flash e 8 MB de PSRAM.
2. O P4.
3. 60.000 × 4,2 / 240.000.000 = 1,05 ms.
4. No 1, com prioridade alta. O rádio trabalha no 0.
5. Lê, com interrupções. Ele não tem o contador de pulsos que faz isso sozinho.

</details>

## Exercícios

**1.** Quantos neurônios por camada cabem em 200 kB, em uma rede de 296 entradas, duas camadas iguais e 4 saídas, em 8 bits?

<details>

<summary>Resposta 1</summary>

São $296n+n^2+4n$ pesos, mais 4 bytes em cada um dos $2n+4$ vieses: $n^2+308n+16=200\,000$. A raiz positiva é $n\approx 319$. Arredonde para 316 ou 312, múltiplos de 4, porque a conta rápida lê os pesos em grupos de quatro.

</details>

**2.** Uma tarefa usa `delay(10)` depois de uma conta de 3 ms. Qual a frequência real? E com `vTaskDelayUntil` de 10 ms?

<details>

<summary>Resposta 2</summary>

Com `delay`, o ciclo dura 13 ms, ou 77 Hz. Com `vTaskDelayUntil`, 10 ms, ou 100 Hz. Um controlador com ganhos calculados para 100 Hz já está errado no primeiro caso.

</details>

**3.** O robô funciona pela USB e reinicia quando está só na bateria e o Wi-Fi conecta. Qual a primeira suspeita, e como confirmar?

<details>

<summary>Resposta 3</summary>

A alimentação. O rádio puxa um pico e a tensão afunda. Procure `Brownout detector` no monitor, e meça o 3,3 V com osciloscópio, porque o multímetro mostra a média e esconde o tombo. Regulador mais forte e um capacitor grande perto da placa costumam resolver.

</details>

**4.** Seu detector leva 140 ms. O robô anda a 0,3 m/s. Quanto ele anda sem ver nada novo?

<details>

<summary>Resposta 4</summary>

0,3 × 0,14 = 4,2 cm por foto. Se a detecção pede para parar, some a isso a distância de parada.

</details>

**Próximo:** [9.15 · Os pinos: GPIO, PWM, I2C, SPI e UART](/robo-real/pinos-e-barramentos/)
