# O ESP32 no controle do R180

A placa decide, e o MuJoCo faz o papel do robô. É um teste *hardware-in-the-loop*: o código que equilibra o robô simulado é o mesmo que vai para o robô real.

![O simulador e o painel ao mesmo tempo: rampa, troca de controlador, empurrões e a placa sumindo](imagens/funcionando.gif)

*O simulador e o painel com o ESP32 por USB, 2 vezes mais rápido. A rede sobe e desce a rampa, o LQR leva um empurrão por trás e o PID, um de lado. Depois a placa some, o robô cai, e tudo recomeça quando ela volta. O roteiro e a falta da placa foram feitos por programa.*

![O robô no parque, com o LQR no comando](imagens/pilotar.png)

```mermaid
flowchart LR
    joystick["Controle de videogame<br/>ou teclado"] --> mujoco
    subgraph computador["Computador"]
        mujoco["MuJoCo<br/>sim/pilotar.py"]
        painel["Painel no terminal<br/>firmware/painel, em Rust"]
        mujoco -- "estado, 31 vezes por segundo" --> painel
        painel -- "comandos" --> mujoco
    end
    subgraph esp32["ESP32, em C"]
        estima["Estima velocidade<br/>e posição"] --> decide{"Rede, LQR<br/>ou PID"} --> comanda["Limita e comanda"]
    end
    mujoco -- "sensores e pedido<br/>USB ou Wi-Fi" --> estima
    comanda -- "torque das rodas<br/>e ângulo dos servos" --> mujoco
```

| Pasta | O que é |
|---|---|
| [controlador](controlador/) | o controlador do ESP32, em C |
| [painel](painel/) | o painel de terminal, em Rust, com a [Termite](https://github.com/vanedaltro/termite) |
| [rede_esp32](rede_esp32/) | o teste que mediu o tempo de cada versão da rede |

## Do zero ao robô andando

Os comandos partem da pasta do projeto, a de cima. Em cada terminal novo, ative o Python com `source .venv/bin/activate`.

**1. Prepare o Python e gere os pesos e as medidas do robô.** A segunda parte leva menos de 1 minuto:

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m sim.export_c
```

**2. Grave a placa.** Precisa do [PlatformIO](https://platformio.org/). Isto apaga o programa que estiver nela:

```bash
cd firmware/controlador && pio run -t upload && cd ../..
```

**3. Abra o painel** em outro terminal. Precisa do [Rust](https://rustup.rs/) 1.88 ou mais novo:

```bash
cd firmware/painel && cargo run --release
```

![O painel com as entradas, as saídas, o mapa, os neurônios da rede e o placar](imagens/painel.png)

O quadro **Por dentro** mostra a conta de quem está no comando: os neurônios da rede, as parcelas do LQR ou os dois laços do PID. A tecla G troca esse quadro pelos gráficos.

O painel também manda: troca o controlador, recomeça e empurra o robô, com o mouse ou o teclado. Veja o [guia do painel](painel/).

**4. Pilote**, com um controle de videogame ou com o teclado:

```bash
python -m sim.pilotar --usb
```

| Controle | Teclado | O que faz |
|---|---|---|
| direcional esquerdo | W S A D | anda e gira |
| gatilhos | E Q | sobe e desce as pernas |
| direcional direito | | gira a câmera |
| Y | 1, 2 ou 3 | troca o controlador: rede, LQR ou PID |
| A | R | recomeça |
| X | espaço | empurra por trás, 2 N por 0,1 s |
| B | | empurra para a esquerda |

![Parque de obstáculos visto de cima](imagens/parque.png)

O robô começa no centro, olhando para a rampa verde. A janela diz em qual piso ele está:

| Cor | Obstáculo |
|---|---|
| verde | rampa de 10°, sobe e desce |
| vermelho | rampa de 15°, sobe e desce |
| marrom claro e escuro | piso irregular de 10 e de 20 mm |
| amarelo, do claro ao escuro | lombadas de 4, 8 e 12 mm |
| laranja | sobe devagar 30 mm e cai de uma vez, vindo do centro |
| roxo | meia rampa de 30 mm: passe só com uma roda em cima |
| azul | piso inclinado de 8° para o lado |

As laterais das rampas são paredes: sair pelo lado é uma queda de até 13 cm. Os obstáculos estão em `sim/parque.py`, uma linha para cada um. As cenas das provas continuam disponíveis, por exemplo com `--cena lombada`, e `--cena plano` tira os obstáculos.

O controle só vale depois de passar com os direcionais no centro. Testado com o controle da Stadia. A velocidade máxima é 0,25 m/s, a do treino.

**Se a placa desligar**, as janelas continuam abertas com o aviso "placa não encontrada", e a simulação segue sem controlador: o robô cai. Ao ligar a placa de novo, uma tentativa nova começa sozinha com o mesmo controlador. Também dá para abrir o simulador antes de ligar a placa.

**Com um motor mais parecido com o real**, acrescente `--defeitos`: atrito seco, bateria um pouco fraca, 8 ms de atraso e rodas desiguais. Os valores são hipóteses, em `sim/real_env.py`.

**Desligamento de segurança.** A placa corta os motores se o robô passar de 30°, se um sensor falhar ou se as mensagens pararem. Para ver, aperte F no painel: a IMU trava, os motores desligam em 40 ms e o robô cai. Os detalhes estão no [guia do controlador](controlador/README.md#desligamento-de-segurança).

![O painel com os motores desligados por falha do sensor](imagens/corte.png)

**Sem placa**, tire o `--usb`: o mesmo código em C roda no computador.

**Sem pilotar**, `python -m sim.hil --usb --cena rampa --ensaios 5` repete os ensaios sorteados das provas. Com `--rapido`, sem esperar o relógio.

## Rede, LQR ou PID

Os três estão gravados na placa e recebem as mesmas leituras, a mesma velocidade e a mesma posição estimadas. Dá para trocar com o robô andando. O LQR e o PID têm os ajustes das provas e decidem a cada 4 ms; a rede, a cada 8 ms. O nome no painel vem da resposta da placa.

Quedas em 10 travessias do parque com cada um, no acelerador máximo, com o C no computador:

| Obstáculo | rede | LQR | PID |
|---|---:|---:|---:|
| rampas de 10° e 15° | 0 | 0 | 0 |
| piso irregular | 0 | 0 | 0 |
| lombadas, de ré | 0 | 0 | **10** |
| degrau, de ré | 0 | 0 | 0 |
| meia rampa e piso inclinado, de ré | 0 | 0 | 0 |

O PID cai na lombada de 12 mm, e a versão em Python cai no mesmo lugar. **Isto não é uma prova:** é sempre o robô do projeto, e só o ruído dos sensores muda. O PID também foi ajustado sem o acelerômetro, e o LQR, com ele. A comparação de verdade, com centenas de robôs diferentes, está no [caderno 26](../../13-r180-rede-unica/26-segurar-as-pernas.ipynb) e só tem a rede, o LQR e o MPC.

Para começar já com um deles: `--controlador LQR`.

## O que já foi medido

Em um ESP32 WROOM-32, pela USB a 921.600 bps:

| | |
|---|---:|
| conta da rede, com estimativa e comandos | 2,6 ms |
| conta do LQR ou do PID | 0,07 ms |
| espera pela placa em 8 ms de simulação, com a rede | 5,8 ms |
| espera em 8 ms com o LQR ou o PID, que conversam duas vezes | 5,1 ms |

De vez em quando uma espera passava de 8 ms, e muito mais com o computador ocupado. A causa não era a placa: a resposta chegava, mas o macOS demorava uns 5 ms para acordar o simulador. Agora ele pede prioridade de tempo real ao sistema (`sim/prioridade.py`). Com 12 tarefas ocupando o processador de propósito, em 7 segundos de cada:

| Decisões com espera acima de 8 ms | Antes | Agora |
|---|---|---|
| rede | 213 em 1.000 | 0 |
| LQR | 117 em 1.000 | 0 |
| 99% das esperas com a rede ficam até | 14,5 ms | 6,1 ms |

Só existe no macOS, e `--rapido` não usa. A folga continua pequena: a espera normal com a rede já gasta 5,9 dos 8 ms.

Com a placa no comando e o acelerador no máximo, o robô atravessou os dez obstáculos do parque sem cair, **uma vez cada um**. É uma demonstração, e não uma prova: as provas usam centenas de robôs diferentes.

Com as mesmas mensagens, a placa e o computador dão a mesma resposta, até a sexta casa, com os três controladores. Um ensaio inteiro do LQR na rampa ainda pode terminar alguns milímetros diferente: mudar o torque em um milionésimo já faz isso.

## Pelo Wi-Fi

Funciona com os três controladores, e o ensaio da rampa terminou com o mesmo erro da USB. Mas é lento. Um ensaio de cada, com o computador também no Wi-Fi e uma rede mesh doméstica:

| Espera em 8 ms de simulação | Média | Pior caso | Repetidas em 1.000 decisões |
|---|---:|---:|---:|
| rede | 19 ms | 181 ms | 5 |
| LQR | 30 ms | 266 ms | 14 |
| PID | 30 ms | 251 ms | 8 |

A simulação anda em câmera lenta: a menos da metade da velocidade com a rede, e a cerca de um quarto com o LQR e o PID, que conversam duas vezes por passo. O atraso é do caminho: um `ping` do computador ao roteador já leva 6 ms, e até a placa, 12 ms. Para tempo real, use a USB.

No robô real isso não atrapalha o equilíbrio: a conta e os sensores ficam na própria placa, e o Wi-Fi levaria só os pedidos de quem pilota.

## O que este teste não prova

- **O simulador espera a placa.** Uma resposta atrasada segura o tempo da simulação. No robô real, o mundo não espera.
- **Os sensores são simulados.** Ler a IMU e os encoders também vai gastar tempo.
- **O motor é ideal**, como no treino. A ponte H aplica tensão, e o firmware vai precisar compensar isso: veja `sim/drive.py`.
- **O Wi-Fi funciona, mas não em tempo real.** Veja a seção abaixo.
