---
title: "10.7 · Projeto · Monte o seu robô de verdade"
description: "Você manda o mesmo PWM para as duas rodas e o robô vai parar na parede do lado. Peças, fios, firmware, primeiro teste e calibração de um robô de duas rodas com ESP32."
---

Você manda o mesmo PWM para as duas rodas e pede dois metros em linha reta. O robô faz uma curva e vai parar 1,35 m para o lado. Nada quebrou. Os dois motores saíram da mesma caixa, e um deles é 10% mais fraco.

Este é o último projeto do caminho principal, e ele sai da tela. Você vai escolher as peças, ligar os fios, gravar o programa, testar com as rodas no ar e calibrar com uma trena. No fim, o robô faz um quadrado de 1 m e volta para onde começou.

**Antes de começar:** [Bateria, fusível e botão](/robo-real/bateria-e-seguranca/), sem pular. Depois, [os pinos](/robo-real/pinos-e-barramentos/), [várias tarefas em C++](/robo-real/cpp-tarefas/) e [odometria](/robos-moveis/odometria/).

:::caution[O que foi testado e o que não foi]
O programa **compila** para o ESP32, e a parte que decide passou nos testes contra um robô simulado. Este robô ainda **não foi montado na bancada**. Os números de motor, atrito e folga são da simulação: os do seu vão ser outros. Siga a ordem dos testes, que existe justamente para isso.
:::

## As peças

| Peça | O que conferir na folha de dados |
|---|---|
| 2 motores com redução e encoder, de 6 V | corrente **travado** de até 1,5 A; encoder de dois canais que funcione em 3,3 V |
| 2 rodas de 65 mm e uma roda boba | a roda serve no eixo do motor |
| ESP32 DevKit, módulo WROOM | 38 ou 30 pinos, tanto faz |
| Ponte H DRV8833 | de 2,7 a 10,8 V, 1,5 A por motor |
| Pacote 2S de íon de lítio com BMS, e o carregador dele | corrente contínua acima de 5 A |
| Regulador de 5 V, 1 A ou mais | aceita 8,4 V na entrada |
| Fusível de 5 A com porta-fusível, chave geral | corrente contínua |
| Botão de emergência com trava, contato normalmente fechado | 5 A em **corrente contínua** |
| Resistores: 2 de 33 kΩ, 3 de 10 kΩ | |
| Capacitor de 470 µF, 16 V ou mais | na alimentação da ponte, com a polaridade certa |
| Fio de 22 AWG, jumpers, botão comum, chassi | jumper só para sinal |

O chassi pode ser madeira, acrílico ou plástico impresso. O que importa: as duas rodas paralelas, na mesma altura, e a bateria perto do eixo delas. Peso longe das rodas faz elas patinarem.

**Confira o motor contra a ponte.** Se o seu puxa 2,5 A travado, o DRV8833 não serve. Troque a ponte e refaça a conta do fusível.

### Quantas contagens por volta?

Encoder de 11 pulsos por volta **do motor**, quatro bordas por pulso, redução de 30:

$$
11\times4\times30=1320\ \text{contagens por volta da roda}
$$

A folha do vendedor nem sempre diz a redução certa. Mais tarde você confere girando a roda dez voltas com a mão: tem que dar 13.200.

## Os fios

Energia, no caminho do [capítulo da bateria](/robo-real/bateria-e-seguranca/): bateria, fusível, chave geral. Dali saem dois ramos. Um vai ao regulador e à placa. O outro passa pelo botão de emergência e vai à ponte.

Sinais, na [tabela dos pinos](/robo-real/pinos-e-barramentos/) com três linhas a mais:

| Pino | Vai para |
|---|---|
| 25 e 26 | entradas do motor esquerdo na ponte |
| 27 e 13 | entradas do motor direito |
| 23 | habilitação da ponte (`nSLEEP`), **e um resistor de 10 kΩ para o terra** |
| 18 e 19 | encoder esquerdo, A e B |
| 16 e 17 | encoder direito, A e B |
| 36 | bateria, pelo divisor de 33 kΩ e 10 kΩ |
| 39 | tensão **depois** do botão de emergência, por outro divisor igual |
| 4 | botão comum, para o terra |
| 2 | LED |

Todos os terras se encontram: bateria, regulador, placa, ponte e encoders. Encoder se alimenta com 3,3 V. Com 5 V, o sinal dele também sobe e pode queimar o pino.

Algumas plaquinhas de DRV8833 já puxam `nSLEEP` para cima. Meça com a placa recém-ligada e sem programa: se o pino não estiver perto de 0 V, procure esse resistor ou solda no desenho da plaquinha.

## O programa se divide em dois

```mermaid
flowchart LR
  subgraph placa ["main.cpp: só na placa"]
    L["encoders e tensões"]
    S["PWM e habilitação"]
  end
  subgraph logica ["robo.hpp: roda em qualquer lugar"]
    O["odometria"] --> M["missão"] --> P["PI de cada roda"]
    G["defeitos"] --> E["máquina de estados"] --> P
  end
  L --> O
  L --> G
  P --> S
```

O `main.cpp` conhece pinos, relógio e filas. O `robo.hpp` não sabe que existe uma placa: entram contagens e tensões, sai o comando de cada motor. Por isso ele roda no seu computador contra um robô simulado, e o teste leva um piscar de olhos. Tudo está em [`exemplos/robo-de-duas-rodas`](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/exemplos/robo-de-duas-rodas).

A odometria é a de sempre, com o rumo do meio do passo:

```cpp
inline Pose anda(Pose p, Par giro, const Medidas &m) {
  const float e = giro.e * m.raio_e, d = giro.d * m.raio_d;
  const float meio = p.rumo + (d - e) / m.bitola / 2;
  return {p.x + (e + d) / 2 * std::cos(meio), p.y + (e + d) / 2 * std::sin(meio), p.rumo + (d - e) / m.bitola};
}
```

Repare: **dois raios**, um para cada roda. Vão ser diferentes, você vai ver.

O coração é um ciclo de 20 ms:

```cpp
const Defeito agora = confere(l, roda);
...
modo_ = proximo(modo_, {.ligar = ligar_, .rearmar = rearmar_, .tudo_bem = agora == Defeito::Nenhum});
...
const Par alvo = missao_.passo(pose_, m_);
volts_ = {pid_e_.passo(alvo.e, roda.e, CICLO), pid_d_.passo(alvo.d, roda.d, CICLO)};
return {volts_.e / l.bateria, volts_.d / l.bateria};
```

O `pid.hpp` e o `maquina.hpp` são os do [capítulo 9.13](/robo-real/cpp-tarefas/), sem mudar uma vírgula. Duas escolhas merecem explicação.

**O PI pede volts, não PWM.** O motor é de 6 V, e a bateria chega a 8,4. O PI tem limite de 6 V, e a última linha divide pela tensão medida. Com 8,4 V, o PWM nunca passa de 71%. Com a bateria em 7 V, ele sobe sozinho para compensar.

**De onde vêm os ganhos.** Pense na roda como um sistema de primeira ordem: cada volt vale 3,67 rad/s, e ela leva 0,1 s para reagir. Queremos a malha com 0,2 s, sem passar do ponto:

$$
K_i=\frac{1}{3{,}67\times0{,}2}\approx1{,}4,\qquad K_p=0{,}1\,K_i=0{,}14
$$

É a mesma conta de [linearização e polos](/controle/espaco-de-estados/): o zero do PI cancela o polo do motor. No seu robô, meça os dois números como em [Da simulação à bancada](/robo-real/identificar-e-validar/).

### Teste antes de gravar

```bash
cd exemplos/robo-de-duas-rodas
g++ -std=c++20 -Wall -Wextra teste.cpp -o teste && ./teste
```

```text
mesmo PWM nas duas rodas: aos 2 m, -135 cm para o lado
reta de 2 m:   andou 1.991 m, desvio de -15.7 cm
dez voltas:    girou 3463 graus
quadrado:      acabou a 41.3 cm da largada
calibrado:     raios 32.55 e 32.16 mm, bitola 155.3 mm
quadrado:      acabou a 1.4 cm da largada

botao de emergencia      sem forca        20 ms, andou  5.5 cm
fio do encoder solto     sem pulso       320 ms, andou 13.9 cm
fios do encoder trocados ao contrario    300 ms, andou  8.5 cm
bateria no fim           bateria fraca  1000 ms, andou 30.0 cm
soltar o botao           robo parado
```

As primeiras linhas são o resto deste capítulo. As últimas são os defeitos, provocados de propósito. Olhe o botão de emergência: o programa percebe em 20 ms, e mesmo assim o robô rola 5,5 cm. Sem força, o motor não freia. Deixe essa sobra antes da escada.

Para gravar, com o fio de 5 V do regulador **solto** e só o cabo USB:

```bash
pio run -d placa -t upload
pio device monitor -d placa
```

## Rodas no ar

Siga a [ordem da primeira ligação](/robo-real/bateria-e-seguranca/). Quando chegar às rodas no ar, ponha o robô em um calço e faça nesta ordem:

1. **Gire a roda esquerda para a frente com a mão.** O encoder esquerdo tem que **subir** no monitor. Desceu? Troque os fios A e B dele. Depois a direita.
2. **Dez voltas com a mão.** Tem que dar perto de 13.200. Se der outro número, divida por dez e ponha em `contagens`.
3. **Aperte o botão de emergência.** O modo não muda, porque o robô está parado, mas pedir uma missão não pode mover nada. Solte. Continua parado.
4. **Um aperto no botão comum.** Três segundos depois, as duas rodas giram para a frente.

Se algo estiver trocado, o robô conta. Escolha um defeito:

<cena-3d nome="rodas-no-ar"></cena-3d>

| O que você vê | O que o programa diz | Provável culpado |
|---|---|---|
| a roda gira para a frente e dispara | ao contrário | fios do encoder |
| a roda gira **para trás** | ao contrário | fios do motor |
| a roda gira e a leitura fica em zero | sem pulso | encoder solto ou sem energia |
| a roda não gira, com comando alto | sem pulso | motor solto, roda presa ou ponte desligada |
| nada acontece nunca | sem força | botão de emergência, fusível, chave |

Com os fios do encoder trocados, o PI vê a roda andar para trás e acelera. Ela anda mais, ele vê pior, e acelera mais. Em um instante são 6 V e 20 rad/s: 65 cm por segundo rumo à beirada da mesa. A proteção corta em 0,3 s. É por isso que a primeira vez é no ar.

## No chão: três medidas e uma trena

Agora solte o cabo, ligue o fio de 5 V e ponha o robô no chão. O botão comum escolhe a missão pelo número de apertos:

| Apertos | Missão | O que medir |
|---|---|---|
| **1** | reta de 2 m | quanto andou e quanto saiu para o lado |
| **2** | dez voltas no lugar | quantos graus girou de verdade |
| **3** | quadrado de 1 m | a distância até a largada |

Com o robô andando, um aperto para. Depois de uma falha, um aperto rearma, e ele fica parado.

Faça uma fita reta no chão e marque a largada. O robô vai jurar que andou exatos 2 m. No robô simulado, a trena diz outra coisa: 1,991 m, e 15,7 cm para a **direita**. E as dez voltas, que deviam somar 3.600°, deram 3.463.

O PI não erra: cada roda girou o que foi pedido. **Quem está errado são as medidas que você deu ao programa.** Três erros, três medidas, três contas:

**1. O tamanho médio das rodas** muda a distância. Andou menos, a roda é menor:

$$
\bar r=r\,\frac{D_{\text{trena}}}{D_{\text{pedido}}}
$$

**2. A bitola** muda o giro. A borracha não toca o chão em um ponto, e ninguém sabe medir com régua onde é o "meio" da roda. Girou de menos, a bitola real é maior:

$$
d_{\text{novo}}=d\,\frac{\bar r}{r}\,\frac{3600}{\text{graus medidos}}
$$

**3. A diferença entre as rodas** entorta a reta. A roda esquerda, maior, empurra o robô para a direita. As duas giram o mesmo ângulo, $\phi=D_{\text{pedido}}/r$, e o rumo vai virando aos poucos até $(r_D-r_E)\phi/d$. Quem vira devagar assim termina deslocado de metade disso vezes a distância: $y\approx\tfrac12D\,(r_D-r_E)\,\phi/d$. Isole a diferença:

$$
r_D-r_E=\frac{2\,y\,d\,r}{D_{\text{trena}}\,D_{\text{pedido}}}
$$

```python
RAIO, BITOLA = 32.5, 150.0                  # mm, o que está no programa
ANDOU, DESVIO, GIROU = 1.991, -0.157, 3463  # m, m (esquerda é +), graus: a sua trena

medio = RAIO * ANDOU / 2
bitola = BITOLA * (medio / RAIO) * (3600 / GIROU)
diferenca = 2 * DESVIO * bitola * RAIO / (ANDOU * 2000)
print(f"raio esquerdo {medio - diferenca / 2:.2f} mm")
print(f"raio direito  {medio + diferenca / 2:.2f} mm")
print(f"bitola        {bitola:.1f} mm")
```

```text
raio esquerdo 32.55 mm
raio direito  32.15 mm
bitola        155.2 mm
```

São **quatro décimos de milímetro** entre as rodas. O paquímetro não acha isso na borracha. A trena achou, porque o robô repetiu o erro por dez voltas de roda.

Antes de gravar, tente acertar no olho. Mexa em uma medida de cada vez:

<cena-3d nome="tres-medidas-de-trena"></cena-3d>

Ponha os números no `main.cpp`, em metros, e grave de novo:

```cpp
Robo robo({.raio_e = 0.03255f, .raio_d = 0.03215f, .bitola = 0.1552f});
```

O quadrado do robô simulado sai de 41,3 cm de erro para 1,4 cm. No seu, espere mais que isso. A roda escorrega ao girar, o piso tem junta, a roda boba puxa. Faça o quadrado cinco vezes, nos dois sentidos, e [olhe a média e o espalhamento](/matematica/estatistica/). Calibração conserta o erro que se repete. O que muda a cada volta, só um sensor novo.

## Pronto. E agora?

Você tem um robô que obedece, sabe quanto andou e para quando algo dá errado. Tudo o que o livro ensinou sobe nele, um degrau de cada vez:

| Próximo passo | O que ele ganha | Capítulo |
|---|---|---|
| uma IMU | rumo que não depende do escorregão | [IMU e filtro complementar](/estimacao/imu/), [EKF](/estimacao/ekf/) |
| um sensor de distância | não bater | [Barreiras](/controle/barreiras/) |
| um computador a bordo, com ROS 2 | mapa e caminho | [Nav2](/robo-real/nav2/) |
| uma câmera | saber o que está na frente | [YOLO no ESP32](/robo-real/yolo-no-esp32/) |
| tirar a roda boba | um R180 seu | [Conheça o R180](/r180/conheca-o-r180/) |

## Onde isso falha

- **Roda que patina.** O encoder conta, o robô não anda. Acelere devagar: o programa usa 0,5 m/s².
- **Calibrar com a bateria acabando ou no tapete.** O pneu afunda diferente. Calibre no piso onde ele vai andar.
- **Trocar a roda e esquecer da calibração.** As medidas são daquela roda, com aquele peso em cima.
- **Medir o desvio com a largada torta.** Um grau de erro ao apontar o robô vira 3,5 cm no fim dos 2 m. Alinhe pela fita e repita três vezes.
- **Confiar que ele sabe onde está.** Empurre o robô com a mão de lado, e ele não percebe. Odometria não vê o mundo.

## Experimento

Deixe um motor bem mais fraco. No `teste.cpp`, troque `forca{3.67f, 3.30f}` por `forca{3.67f, 2.50f}`: agora o direito perde 32%. O que acontece com o mesmo PWM nas duas rodas? E com o quadrado calibrado? Aposte antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Com o mesmo PWM, o robô anda em círculo e nem chega aos 2 m. Com o PI, o quadrado calibrado termina a 1,3 cm da largada, praticamente igual ao 1,4 de antes.

O PI dá mais volts ao motor fraco até a roda girar o que deve. Motor diferente é problema da realimentação. Roda de tamanho diferente é problema da **calibração**, porque o encoder não enxerga o tamanho da roda.

</details>

## Treino rápido

1. Encoder de 7 pulsos por volta do motor, redução de 50. Quantas contagens por volta da roda?
2. A bateria está em 8,0 V e o PI pede 4 V. Qual é o PWM?
3. O robô devia andar 2 m e andou 2,04. A roda é maior ou menor do que você disse ao programa?
4. As dez voltas deram 3.650°. A bitola real é maior ou menor?
5. A roda gira para a frente, mas a contagem desce. O que trocar?

<details>

<summary>Respostas do treino</summary>

1. 7 × 4 × 50 = 1.400.
2. 4/8 = 50%.
3. Maior: ela anda mais a cada volta.
4. Menor. Ele girou mais que o pedido.
5. Os fios A e B do encoder.

</details>

## Exercícios

**1.** O ciclo é de 20 ms, e o encoder dá 1.320 contagens por volta. Qual é o menor degrau de velocidade que o programa enxerga? Quanto isso representa a 0,25 m/s?

<details>

<summary>Resposta 1</summary>

Uma contagem em 20 ms: (2π/1.320)/0,02 = 0,238 rad/s. A 0,25 m/s, a roda gira a 0,25/0,0325 = 7,7 rad/s, então o degrau é de 3%. Com ciclo de 5 ms, seria de 12%, e o PI passaria o tempo perseguindo o arredondamento.

</details>

**2.** Na reta, você errou a medida do desvio em 1 cm. Quanto erra a diferença entre os raios?

<details>

<summary>Resposta 2</summary>

2 × 0,01 × 155,2 × 32,5 / (1,991 × 2.000) = 0,025 mm. É 6% dos 0,4 mm. Refiz o quadrado com esse erro, e ele continuou fechando a cerca de 1 cm. Já em uma reta de 0,5 m, o mesmo centímetro pesaria 16 vezes mais.

</details>

**3.** O botão de emergência deixou o robô rolar 5,5 cm a 0,25 m/s. Quanto ele rolaria a 0,5 m/s, com o mesmo atrito?

<details>

<summary>Resposta 3</summary>

A distância cresce com o quadrado da velocidade: quatro vezes, uns 22 cm. É a conta de [trabalho e energia](/fisica/energia-e-impulso/). Dobrar a velocidade pede quatro vezes mais folga.

</details>

**4.** Um colega tira a proteção "sem pulso" porque ela dispara quando o robô encosta na parede. O que você responde?

<details>

<summary>Resposta 4</summary>

Que ela está certa. Contra a parede, a roda presa puxa a corrente de motor travado, 1,5 A em cada um, até esquentar a ponte e o motor. Se a parada incomoda, trate a parede como evento: recue e tente outro caminho. Tirar a proteção é tirar o aviso, não o problema.

</details>

**Próximo:** [11.1 · Câmera: do mundo ao pixel, e a volta](/visao/camera/)
