# O ESP32 no controle do R180

A placa decide, e o MuJoCo faz o papel do robô. É um teste *hardware-in-the-loop*: o código que equilibra o robô simulado é o mesmo que vai para o robô real.

```
  controle de videogame                          painel no terminal
          │                                              ▲
          ▼                                              │ UDP 5180
  ┌─────────────────┐   leituras e pedido, 154 bytes   ┌─┴───────────────┐
  │ MuJoCo no Mac   │ ───────────────────────────────▶ │ (mesmo programa)│
  │ sim/pilotar.py  │                                  └─────────────────┘
  │ sim/hil.py      │        USB ou Wi-Fi        ┌─────────────────────────┐
  │                 │ ◀────────────────────────▶ │ ESP32                   │
  └─────────────────┘   torques e servos, 62 B   │ estima, monta a entrada,│
                                                 │ roda a rede e comanda   │
                                                 └─────────────────────────┘
```

| Pasta | O que é |
|---|---|
| [controlador](controlador/) | o controlador do ESP32, em C |
| [painel](painel/) | o painel de terminal, em Rust, com a [Termite](https://github.com/vanedaltro/termite) |
| [rede_esp32](rede_esp32/) | o teste que mediu o tempo de cada versão da rede |

## Do zero ao robô andando

Os comandos partem da pasta do projeto, a de cima, com o ambiente Python ativo.

**1. Gere os pesos e as medidas do robô** (menos de 1 minuto):

```bash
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

**4. Pilote**, com um controle de videogame ou com o teclado:

```bash
python -m sim.pilotar --usb
```

| Controle | Teclado | O que faz |
|---|---|---|
| direcional esquerdo | W S A D | anda e gira |
| gatilhos | E Q | sobe e desce as pernas |
| direcional direito | | gira a câmera |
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

**Sem placa**, tire o `--usb`: o mesmo código em C roda no computador.

**Sem pilotar**, `python -m sim.hil --usb --cena rampa --ensaios 5` repete os ensaios sorteados das provas. Com `--rapido`, sem esperar o relógio.

## O que já foi medido

Em um ESP32 WROOM-32, pela USB a 921.600 bps:

| | |
|---|---:|
| controlador inteiro: estimativa, entrada, rede e comandos | 2,5 ms |
| ida e volta, contando a USB | 5,7 ms |
| limite por decisão | 8 ms |

Com a placa no comando e o acelerador no máximo, o robô atravessou os dez obstáculos do parque sem cair, **uma vez cada um**. É uma demonstração, e não uma prova: as provas usam centenas de robôs diferentes.

O robô termina o ensaio com o mesmo erro com a placa e com o C no computador.

## O que este teste não prova

- **O simulador espera a placa.** Uma resposta atrasada segura o tempo da simulação. No robô real, o mundo não espera.
- **Os sensores são simulados.** Ler a IMU e os encoders também vai gastar tempo.
- **O motor é ideal**, como no treino. A ponte H aplica tensão, e o firmware vai precisar compensar isso: veja `sim/drive.py`.
- **O Wi-Fi foi compilado, e não usado.** O protocolo pela rede só foi testado dentro do computador.
