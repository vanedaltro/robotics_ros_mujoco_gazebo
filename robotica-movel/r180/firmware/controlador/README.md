# Controlador do ESP32

Recebe as leituras dos sensores e devolve o torque de cada roda e o ângulo de cada servo. Quem decide é a rede, o LQR ou o PID, e dá para trocar com o robô andando. **Nenhum pino é acionado além da serial**: os comandos voltam para o simulador.

Para instalar e usar, veja o [README de cima](../README.md).

## Os arquivos

Comece por `sessao.c`: ele mostra o ciclo inteiro em poucas linhas.

| Arquivo | Responsabilidade | Depende do ESP32? |
|---|---|---|
| `controle.c` | velocidade, posição, histórico, as 296 entradas e os comandos. Vale para os três controladores | não |
| `classicos.c` | o LQR e o PID | não |
| `seguranca.c` | quando desligar os motores. Não conhece o controlador | não |
| `rede.c` | a rede quantizada, só com inteiros | não; usa a instrução MAC16 se ela existir |
| `protocolo.c` | quadros, CRC e formato das mensagens | não |
| `sessao.c` | junta tudo: uma mensagem entra, o controlador escolhido decide, uma resposta sai | não |
| `conta.h` | a função `limita` | não |
| `ligacao_usb.c` | a serial da USB | sim |
| `ligacao_wifi.c` | Wi-Fi e UDP | sim |
| `main.c` | copia os pesos para a RAM e liga as tarefas | sim |
| `../computador.c` | o mesmo controlador como biblioteca do computador, para os testes | não |

`rede_dados.h`, `controle_dados.h` e `classicos_dados.h` são gerados por `python -m sim.export_c`, a partir da rede treinada, das medidas do simulador e dos ganhos usados nas provas. Não edite: mude o Python e gere de novo.

## O que acontece em cada decisão

1. **`controle_sente`**, duas vezes, uma a cada 4 ms. Soma o acelerômetro e corrige com as rodas. A roda que patina é ignorada por um tempo.
2. **`controle_pede`**. Recebe onde o robô deve estar, acumula o erro e guarda a leitura no histórico.
3. **`controle_entrada`**. Monta os 296 números: três leituras inteiras, o erro acumulado, 256 ms de passado fino, 0,96 s de passado grosso e os próximos 120 ms do pedido.
4. **`rede_inteira`**. Escolhe quatro ações de -1 a 1: torque comum, giro, pernas juntas e pernas opostas.
5. **`controle_atua`**, duas vezes. Transforma as ações em torque e em ângulo dos servos, com os limites de torque e de velocidade.

## Desligamento de segurança

`seguranca.c` confere cada leitura **antes** do controlador e vale igual para a rede, o LQR e o PID. Ao cortar, as rodas ficam sem força e os servos param onde estavam.

| Motivo | Quando |
|---|---|
| `tombou` | mais de 30° de inclinação ou de rolagem |
| `sensor` | número inválido, valor fora da escala da IMU, roda que salta mais de 2 rad em 4 ms, ou IMU repetindo a mesma leitura por 32 ms |
| `atraso` | meio segundo sem mensagem, ou três decisões seguidas acima de 8 ms |

- **Não religa sozinho.** O primeiro motivo fica guardado até um novo `INICIO`. Um robô caído nem começa.
- **Uma leitura ruim não chega ao controlador**, para não estragar a memória dele.
- **A vigia roda separada**, a cada 10 ms, em `main.c`. Se o cabo sair ou uma decisão travar, ela corta mesmo sem mensagem.
- **De onde vêm os 30°:** em 320 travessias difíceis, 260 terminaram em pé, e nenhuma delas passou de 22,8° de inclinação ou 28,4° de rolagem.

No ESP32 de verdade, por USB, os quatro tipos de leitura ruim, a IMU travada e o silêncio desligaram os três controladores. A IMU travada levou 40 ms. Um ensaio normal de 900 decisões passou sem corte.

**O que ela não percebe:** um encoder parado, porque segurar o robô na rampa também exige força com a roda parada; e uma IMU que erra devagar.

## Os clássicos

`sessao.c` troca os passos 3 e 4 por uma chamada de `classicos.c`. O resto é igual.

- **LQR:** quatro ganhos, sobre posição, velocidade, inclinação e giro, que mudam com o comprimento da perna. Soma um termo do erro acumulado.
- **PID:** a posição pede velocidade, a velocidade pede inclinação e a inclinação pede torque. O laço de velocidade anda a cada 20 ms.
- **Rumo e pernas** são iguais nos dois: um PD para o rumo, e o servo no ângulo do comprimento pedido.

Eles decidem a cada 4 ms, com uma leitura nova. Por isso há uma mensagem a mais no meio de cada passo de 8 ms:

```
rede       PASSO ─ decide 4 + 4 ms ───────────── PASSO
clássicos  PASSO ─ decide 4 ms ─ MEIO ─ decide 4 ms ─ PASSO
```

Na troca, quem assume começa sem erro acumulado. A estimativa e o histórico continuam, então a rede não perde a memória enquanto um clássico dirige.

**Para incluir outro controlador:** escreva uma função que recebe o `Controle` e devolve as quatro ações, dê um número a ela em `protocolo.h` e uma linha em `pensa`, em `sessao.c`. No Python, acrescente o nome em `CONTROLLERS`, em `sim/placa.py`, e uma tecla em `sim/pilotar.py`. No painel, acrescente o nome em `CONTROLADORES` e em `COMANDOS`, em `tela.rs`, e aumente o `placar` em `estado.rs`.

## O protocolo

Os mesmos bytes pela USB e por UDP, em *little-endian*, com `float` de 32 bits:

```
0xA5 0x5A | tipo | tamanho | conteúdo | CRC-16/CCITT (byte alto primeiro)
```

| Tipo | Direção | Conteúdo |
|---|---|---|
| 1 `INICIO` | computador → placa | controlador, leitura, pedido e ângulo inicial dos servos |
| 2 `PASSO` | computador → placa | número do passo, controlador, duas leituras e o próximo pedido |
| 3 `SAIDA` | placa → computador | número do passo, quem decidiu, 4 ações, comandos dos próximos dois períodos, tempo gasto e motivo do desligamento |
| 4 `ERRO` | placa → computador | o último passo aceito |
| 5 `MEIO` | computador → placa | número do passo e a leitura do meio, só para os clássicos |

Os campos estão em [`protocolo.h`](src/protocolo.h) e [`controle.h`](src/controle.h). Repetir um `PASSO` é seguro: a placa devolve a mesma resposta sem andar de novo. Se um passo for pulado, ela responde `ERRO`.

## Wi-Fi

1. Copie `src/wifi_segredo.exemplo.h` para `src/wifi_segredo.h` e preencha nome e senha. O Git ignora a cópia. O ESP32 só entra em redes de 2,4 GHz.
2. Grave de novo e abra `pio device monitor`. A placa mostra o comando com o endereço dela.
3. Feche o monitor e rode `python -m sim.pilotar --wifi ENDEREÇO`.

Pelo Wi-Fi a simulação anda em câmera lenta: veja os tempos no [README de cima](../README.md#pelo-wi-fi).

Sem o arquivo, o Wi-Fi nem liga. A senha fica gravada dentro do programa, na memória da placa. A porta UDP 5179 não tem senha: use em uma rede de confiança.

## Testes

```bash
python -m unittest tests.test_hil tests.test_export_c   # na pasta do projeto
```

Eles compilam estes arquivos no computador e conferem que as 296 entradas batem com as do treino, que a rede, o LQR e o PID agem como os do Python, e que mensagem estragada, repetida ou pulada é tratada certo. `tests.test_seguranca` provoca cada falha com os três controladores. Também trocam de controlador a cada meio segundo com o robô andando.

## Antes de ligar motores de verdade

Falta neste código: ler a IMU e os encoders, compensar a tensão do motor e medir a bateria.

O desligamento já decide, mas **ainda não corta nada físico**: `corta_motores`, em `main.c`, está vazia. Antes do primeiro motor:

1. Ligue nela o pino que habilita a ponte H.
2. Ponha um resistor que mantenha esse pino desligado enquanto o ESP32 reinicia ou está sem programa.
3. Baixe `SILENCIO_US`, em `seguranca.c`, de meio segundo para perto de dois ciclos. O valor de hoje só serve porque o simulador espera.
4. Tenha uma chave física na bateria. Programa nenhum substitui isso.
