# Controlador do ESP32

Recebe as leituras dos sensores e devolve o torque de cada roda e o ângulo de cada servo, 125 vezes por segundo. **Nenhum pino é acionado além da serial**: os comandos voltam para o simulador.

Para instalar e usar, veja o [README de cima](../README.md).

## Os arquivos

| Arquivo | Responsabilidade | Depende do ESP32? |
|---|---|---|
| `controle.c` | velocidade, posição, histórico, as 296 entradas e os comandos | não |
| `rede.c` | a rede quantizada, só com inteiros | não; usa a instrução MAC16 se ela existir |
| `protocolo.c` | quadros, CRC e formato das mensagens | não |
| `sessao.c` | junta os três: uma mensagem entra, uma resposta sai | não |
| `ligacao_usb.c` | a serial da USB | sim |
| `ligacao_wifi.c` | Wi-Fi e UDP | sim |
| `main.c` | copia os pesos para a RAM e liga as tarefas | sim |
| `../computador.c` | o mesmo controlador como biblioteca do computador, para os testes | não |

`rede_dados.h` e `controle_dados.h` são gerados por `python -m sim.export_c`, a partir da rede treinada e das medidas do simulador. Não edite: mude o Python e gere de novo.

## O que acontece em cada decisão

1. **`controle_sente`**, duas vezes, uma a cada 4 ms. Soma o acelerômetro e corrige com as rodas. A roda que patina é ignorada por um tempo.
2. **`controle_pede`**. Recebe onde o robô deve estar, acumula o erro e guarda a leitura no histórico.
3. **`controle_entrada`**. Monta os 296 números: três leituras inteiras, o erro acumulado, 256 ms de passado fino, 0,96 s de passado grosso e os próximos 120 ms do pedido.
4. **`rede_inteira`**. Escolhe quatro ações de -1 a 1: torque comum, giro, pernas juntas e pernas opostas.
5. **`controle_atua`**, duas vezes. Transforma as ações em torque e em ângulo dos servos, com os limites de torque e de velocidade.

## O protocolo

Os mesmos bytes pela USB e por UDP, em *little-endian*, com `float` de 32 bits:

```
0xA5 0x5A | tipo | tamanho | conteúdo | CRC-16/CCITT (byte alto primeiro)
```

| Tipo | Direção | Conteúdo |
|---|---|---|
| 1 `INICIO` | computador → placa | leitura, pedido e ângulo inicial dos servos |
| 2 `PASSO` | computador → placa | número do passo, duas leituras e o próximo pedido |
| 3 `SAIDA` | placa → computador | número do passo, 4 ações, comandos dos próximos dois períodos e tempo gasto |
| 4 `ERRO` | placa → computador | o último passo aceito |

Os campos estão em [`protocolo.h`](src/protocolo.h) e [`controle.h`](src/controle.h). Repetir um `PASSO` é seguro: a placa devolve a mesma resposta sem andar de novo. Se um passo for pulado, ela responde `ERRO`.

## Wi-Fi

1. Copie `src/wifi_segredo.exemplo.h` para `src/wifi_segredo.h` e preencha nome e senha. O Git ignora a cópia. O ESP32 só entra em redes de 2,4 GHz.
2. Grave de novo e abra `pio device monitor`. A placa mostra o comando com o endereço dela.
3. Feche o monitor e rode `python -m sim.pilotar --wifi ENDEREÇO`.

Sem o arquivo, o Wi-Fi nem liga. A senha fica gravada dentro do programa, na memória da placa. A porta UDP 5179 não tem senha: use em uma rede de confiança.

## Testes

```bash
python -m unittest tests.test_hil tests.test_export_c   # na pasta do projeto
```

Eles compilam estes arquivos no computador e conferem que as 296 entradas batem com as do treino, que as ações batem com as do Python, e que mensagem estragada, repetida ou pulada é tratada certo.

## Antes de ligar motores de verdade

Falta neste código: ler a IMU e os encoders, compensar a tensão do motor, medir a bateria, e **desligar tudo** se o robô cair, se um sensor parar ou se o ciclo atrasar. Nada disso existe aqui ainda.
