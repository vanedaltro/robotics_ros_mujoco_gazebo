# R180: o robô dos episódios 08 a 13

Um robô de duas rodas que se equilibra, com uma perna de quatro barras e um servo de cada lado. Esta pasta guarda o que os episódios têm em comum: medidas do CAD, simulação, políticas treinadas, testes e cadernos de teoria.

![R180 no CAD, com a cabeça levantada: 131 × 83 × 176 mm e cerca de 316 g](imagens/cad-robo.png)

![R180 na simulação, seguindo um quadrado e mudando a altura das pernas](imagens/mujoco-passeio.gif)

*MuJoCo, com LQR no equilíbrio, PD no rumo e o robô nominal, ao dobro da velocidade. O ponto laranja é a posição pedida, e as pernas sobem e descem 13 mm no caminho.*

## O robô

| | |
|---|---|
| Tamanho | 131 × 83 × 176 mm com a antena |
| Massa | cerca de 316 g, estimada pelo volume das peças |
| Rodas | Ø60 × 8 mm, cada uma com um motor N20 e encoder |
| Pernas | quatro barras, um servo SG90 por lado, cerca de 14 mm de curso no CAD |
| Eletrônica | ESP32-S3 na cabeça com a câmera, outro ESP32 no corpo com a IMU |

### As pernas

O servo gira o braço AB. A biela CD guia a canela, e o eixo da roda (E) sobe e desce quase na vertical.

![Mecanismo de quatro barras em três posições](imagens/cad-quatro-barras.png)

![Curso da perna: esticada, comprimida e normal](imagens/cad-curso-da-perna.png)

### Por dentro

![Vista explodida do corpo, com bateria e placas](imagens/cad-vista-explodida.png)

<details>
<summary>Mais imagens: cabeça e base</summary>

![Cabeça sem a cúpula: ESP32-S3, IMU, câmera e bateria](imagens/cad-cabeca.png)

![Base do corpo: placa de controle, ponte H e servos](imagens/cad-base.png)

</details>

As figuras do CAD vêm do [guia visual](referencias/R180-Guia-V7.pdf).

## Como ele se controla

```mermaid
flowchart LR
  P["Pedido<br/>posição, rumo e altura"] --> C
  subgraph C["Controle, a 125 ou 250 Hz"]
    direction TB
    K["Equilíbrio<br/>PID, LQR, MPC ou PPO"]
    Y["Rumo<br/>PD"]
    H["Altura<br/>tabela do servo"]
  end
  K --> M["Torque das rodas"]
  Y --> M
  H --> S["Ângulo dos servos"]
  M --> R["R180<br/>MuJoCo"]
  S --> R
  R --> E["Encoders e IMU"]
  E --> F["Odometria e EKF"]
  F --> C
```

O desenho resume a trilha. Cada episódio liga só as partes que estuda.

## Veja funcionando

| | |
|---|---|
| ![Desvio com e sem a malha de posição](../08-r180-modelo-e-pid/assets/trajetoria.gif)<br/>**08 · PID** em um desvio, com e sem a malha de posição | ![Estimativa do EKF em uma curva](../09-r180-sensores-e-ekf/assets/ekf-curva.gif)<br/>**09 · EKF** estimando a posição |
| ![LQR com prioridades diferentes](../10-r180-lqr-e-mpc/assets/lqr-prioridades.gif)<br/>**10 · LQR** com prioridades diferentes | ![Lombada, piso desigual e empurrão lateral](../11-r180-ppo/assets/terrenos.gif)<br/>**11 · PPO** na lombada, no piso desigual e no empurrão lateral |

![Pernas flexionando no simulador](../12-r180-pernas/assets/flexao.gif)

**12 · Pernas** em três flexões completas.

## Os episódios

| Episódio | Assunto | Cadernos |
|---|---|---|
| [08](../08-r180-modelo-e-pid/) | modelo, PD, PI, rumo e trajetória | 01 a 05 |
| [09](../09-r180-sensores-e-ekf/) | odometria, EKF e falhas de sensor | 06 a 09 |
| [10](../10-r180-lqr-e-mpc/) | LQR, LQG e MPC | 10 a 14 |
| [11](../11-r180-ppo/) | PPO somado ao LQR e terrenos | 15 e 16 |
| [12](../12-r180-pernas/) | pernas articuladas e servos | 17 |
| [13](../13-r180-rede-unica/) | uma rede para o robô inteiro | 18 a 27 |

## Instalar

Python 3.12. Nesta pasta:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python verificar.py              # confere as medidas do CAD
python -m unittest discover tests
```

Os vídeos dos cadernos precisam de FFmpeg com H.264.

## O que há aqui

| Caminho | Conteúdo |
|---|---|
| [r180.json](r180.json) | medidas, massas e poses extraídas do CAD, em SI |
| [etapa_a.json](etapa_a.json), [etapa_b.json](etapa_b.json) | hipóteses de contato e motor, e do servo |
| [sim/](sim) | modelo do MuJoCo, controladores, filtros, ambientes de treino e vídeos |
| [teoria/](teoria/README.md) | cadernos curtos de teoria, com animações |
| [politicas/](politicas) | redes treinadas e curvas de treino |
| [firmware/](firmware) | controlador do ESP32 em C, painel de terminal em Rust e teste de tempo da rede |
| [visual/](visual) | malhas do CAD simplificadas (desvio de até 0,11 mm), **só para exibição** |
| [imagens/](imagens) | figuras deste README |
| [referencias/](referencias) | montagem no FreeCAD e guia visual, sob [CC BY 4.0](referencias/LICENCA.md) |
| [R180-V7-Codex.md](R180-V7-Codex.md) | especificação do projeto |

## Imprimir as peças

Exporte STL ou STEP a partir de [R180-V7-Embutido.FCStd](referencias/R180-V7-Embutido.FCStd), que guarda a geometria exata. Não imprima os OBJ de `visual/`: eles estão em metros, agrupam várias peças por elo e foram simplificados para a tela.

## Pilotar com o ESP32 no controle

```bash
python -m sim.export_c            # gera os pesos em C
python -m sim.pilotar --usb       # sem placa, tire o --usb
```

A placa equilibra o robô simulado enquanto você dirige com um controle de videogame ou com o teclado. A rede, o LQR e o PID estão na placa, e o botão Y troca entre eles. A pasta [firmware/](firmware) tem o controlador em C, o painel de terminal em Rust e o passo a passo.

## Treinar de novo

```bash
python -m sim.rl_train residual 0   # episódio 11: residual, puro, fixo, terreno ou ajuste
python -m sim.body_train corpo 0    # episódio 13
```

O segundo argumento é a semente. O treino **substitui** o arquivo em `politicas/`.

## O que ainda é hipótese

As massas vêm do volume das peças, não de uma balança. Atrito, atraso, torque contínuo do motor e todo o comportamento do servo são estimativas. Nada foi testado em hardware. Um teste no simulador mostra que o atraso, o atrito seco e o comando do motor por tensão são os que mais derrubam o robô: veja o [plano da rede única](../13-r180-rede-unica/PLANO-REDE-UNICA.md#4--o-que-o-treino-ainda-não-simula).

[Roteiro da trilha](../README.md)
