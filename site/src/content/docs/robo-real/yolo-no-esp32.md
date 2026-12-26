---
title: "9.21 · YOLO no ESP32: a placa que enxerga gente"
description: "O YOLO11 menor leva um segundo por foto em um ESP32-S3 com memória extra. A minha placa é o ESP32 comum, sem nada disso. Dá para fazer um YOLO nela? Dá: 4,6 fotos por segundo, em C++."
---

O menor YOLO11 leva cerca de um segundo por foto em um ESP32-S3, com memória extra soldada ao lado. A minha placa é o ESP32 comum: 520 kB de RAM e nenhuma memória extra. O YOLO11 nem entra.

Então vamos fazer outro. Um YOLO que só sabe achar gente, com 134 mil pesos, todos em 8 bits. Ele roda **dentro** da placa em 213 ms, e a demo com câmera faz 4,6 fotos por segundo.

Antes de explicar, veja funcionando. A rede desta cena é a mesma da placa, com os mesmos inteiros:

<cena-3d nome="gente-no-chip"></cena-3d>

Repare em três coisas. A nota cai com a distância: 0,91 a 1,5 m, 0,56 a 4,5 m, e a 5 m ele não acha mais ninguém. A geladeira não engana a rede, mesmo sendo alta e estreita. E ela nunca viu um boneco: treinou só com fotos.

**Antes de começar:** [Quantização](/robo-real/quantizacao/) e [ESP32](/robo-real/esp32/).

Você não precisa saber como um YOLO aprende: aqui a rede já vem treinada. Quando bater a curiosidade, a loss e o treino estão em [YOLO por dentro](/visao/yolo/), na Parte 11.

## Cortar a pergunta antes de cortar os bits

A tentação é pegar um YOLO pronto e espremer. Só que um YOLO pronto reconhece 80 tipos de coisa, em cores, em fotos grandes. O robô quer saber se tem gente na frente. Cada coisa que você tira da **pergunta** é conta que some de graça:

| | YOLO comum | O nosso |
|---|---|---|
| Foto | 640 × 640, colorida | 128 × 96, cinza |
| Números que entram | 1.228.800 | 12.288 |
| O que reconhece | 80 classes | pessoa |
| Grade da resposta | três grades | uma, de 8 × 6 |

Cada uma das 48 células responde cinco números: tem gente aqui?, onde está o centro (x e y) e o tamanho (largura e altura). São 240 números por foto. É a ideia do primeiro YOLO, de 2015.

## A convolução partida em duas

Uma convolução comum de 3 × 3 olha, para fazer **uma** saída, nove posições em **todos** os canais. Com 32 canais entrando e 48 saindo, cada posição da foto custa $9\times32\times48=13.824$ multiplicações.

O truque das redes de celular é separar o serviço. Primeiro, cada canal olha 3 × 3 sozinho. Depois, uma convolução de 1 × 1 mistura os canais:

$$
\underbrace{9\times32}_{\text{olhar em volta}}+\underbrace{32\times48}_{\text{misturar}}=288+1536=1824
$$

São 7,6 vezes menos contas. A rede perde um pouco de capacidade, e a gente compensa com mais camadas.

<cena-3d nome="convolucao-em-duas"></cena-3d>

Agora a rede inteira. Uma camada comum abre, e oito pares fecham. Quanto custa?

```python
planta = [("cheia", 16, 2),
          ("fundo", 16, 2), ("ponto", 32, 1), ("fundo", 32, 1), ("ponto", 48, 1),
          ("fundo", 48, 2), ("ponto", 96, 1), ("fundo", 96, 1), ("ponto", 96, 1),
          ("fundo", 96, 2), ("ponto", 176, 1), ("fundo", 176, 1), ("ponto", 176, 1),
          ("fundo", 176, 1), ("ponto", 176, 1), ("fundo", 176, 1), ("ponto", 176, 1),
          ("ponto", 5, 1)]                      # a última: os cinco números da célula

w, h, entra = 128, 96, 1
contas, pesos, bytes_ = {}, 0, [w * h]
for tipo, sai, passo in planta:
    w, h = w // passo, h // passo
    p = {"cheia": 9 * entra * sai, "fundo": 9 * sai, "ponto": entra * sai}[tipo]
    contas[tipo] = contas.get(tipo, 0) + p * w * h
    pesos, entra = pesos + p, sai
    bytes_.append(w * h * sai)

total = sum(contas.values())
print(f"{pesos:,} pesos e {total:,} multiplicações por foto")
for tipo, n in contas.items():
    print(f"  {tipo}: {n:>9,}  {100 * n / total:4.1f}%")
```

```text
134,064 pesos e 10,833,408 multiplicações por foto
  cheia:   442,368   4.1%
  fundo:   850,176   7.8%
  ponto: 9,540,864  88.1%
```

"Fundo" é o 3 × 3 canal por canal; "ponto" é o 1 × 1. Quase nove em cada dez contas estão no 1 × 1. Guarde isso, porque vai enganar a gente daqui a pouco.

## Dois baldes de memória

Os pesos ficam na flash e são lidos aos poucos. O problema é a RAM: cada camada produz uma pilha de imagens. Guardar todas daria quase 300 kB.

Mas a camada 7 só precisa da 6. A 5 já pode ir para o lixo. Então bastam **dois baldes**: a rede lê de um e escreve no outro, e na camada seguinte eles trocam de papel.

<cena-3d nome="dois-baldes"></cena-3d>

```python
a, b = max(bytes_[1:-1:2]), max(bytes_[2:-1:2])
print(f"guardando tudo: {sum(bytes_[:-1]):,} bytes")
print(f"dois baldes:    {bytes_[0]:,} + {a:,} + {b:,} = {bytes_[0] + a + b:,} bytes")
```

```text
guardando tudo: 288,000 bytes
dois baldes:    12,288 + 49,152 + 24,576 = 86,016 bytes
```

O programa inteiro ocupa 110 kB de RAM, com a foto e os dois baldes dentro. Quem manda no tamanho é a **primeira** camada, não a mais funda. Por isso ela já pula de dois em dois pixels.

Em C++, a troca de baldes é um ponteiro que muda de lugar:

```cpp
const uint8_t* x = foto;
uint8_t* y = a;
int w = LARGURA, h = ALTURA;
for (const Camada& c : CAMADAS) {
  divide([&](int de, int ate) { canais(c, x, y, w, h, de, ate); }, c.sai);
  w /= c.passo;
  h /= c.passo;
  x = y;                       // quem foi escrito agora vai ser lido
  y = (y == a) ? b : a;        // e o outro balde fica livre
}
```

O `divide` é quem reparte o serviço entre os núcleos. Já chego nele.

## Treinar, e quase jogar fora um treino bom

O treino foi no computador, com 12 mil fotos do COCO: 10 mil com pessoas e 2 mil sem ninguém. As sem ninguém ensinam a rede a ficar quieta. Cada foto é recortada, espelhada, clareada e escurecida ao acaso, porque a câmera do robô não vai ter a luz da foto. Foram 150 passadas, em 19 minutos.

A nota final saiu em 5 mil fotos que a rede nunca viu. O **AP50** foi de **0,454**, em uma escala de 0 a 1, contando só pessoas com pelo menos um quarto da altura da foto. Traduzindo: no melhor ponto, 6 em cada 10 caixas estão certas, e ela acha 44% das pessoas. É um detector modesto. Para um robô parar na frente de alguém perto, serve. Para contar gente na praça, não.

E teve um tropeço que vale contar. Eu não media a rede que estava treinando, e sim uma **média** dos pesos dela ao longo do treino, que costuma ser melhor. Na época 10, essa média marcava 0,029. Parei tudo e fui caçar um defeito na loss. Não havia: a rede sem a média já chegava a 0,114 na época 4. A média é que ainda carregava os pesos sorteados do começo.

Quando um número está ruim, confira primeiro **o que** ele está medindo.

## Tudo em inteiros

A passagem para 8 bits segue o [capítulo 9.15](/robo-real/quantizacao/), com duas diferenças.

**Um passo por canal.** Em vez de um passo para a camada inteira, cada canal de saída tem o seu. Um canal de pesos grandes não estraga mais os vizinhos.

**As saídas não têm sinal.** Depois da ReLU, nada é negativo. Então dá para usar de 0 a 255, e cortar em zero **já é** a ReLU.

Falta voltar para 8 bits. A soma de uma saída é um inteiro grande, e precisa ser multiplicada por um fator com vírgula, como 0,0061. O chip faz isso com um inteiro e um deslocamento:

$$
0{,}0061\approx\frac{8\times m}{2^{32+d}}
$$

Por que $2^{32}$? Porque o ESP32 tem uma instrução que multiplica dois números de 32 bits e entrega só a metade de cima do resultado. É uma divisão por $2^{32}$ de graça.

```python
import math

fator = 0.0061
d = 30 - math.floor(math.log2(fator / 8)) - 32
m = round(fator / 8 * 2 ** (32 + d))
print(f"m = {m}, d = {d}")
for soma in (1234, 20000, 60000, -500):
    alto = (soma * 8 * m) >> 32                 # a metade de cima
    r = (alto + (1 << (d - 1))) >> d            # arredonda e desloca
    print(f"soma {soma:>6}: com vírgula {soma * fator:7.2f}, guardado {min(max(r, 0), 255):>3}")
```

```text
m = 1676755232, d = 9
soma   1234: com vírgula    7.53, guardado   8
soma  20000: com vírgula  122.00, guardado 122
soma  60000: com vírgula  366.00, guardado 255
soma   -500: com vírgula   -3.05, guardado   0
```

Os dois últimos foram cortados: um no teto, o outro na ReLU. Em C++ são três linhas:

```cpp
inline uint8_t volta_para_8_bits(int32_t conta, int32_t mult, int32_t meio,
                                 int desloca) {
  const int32_t alto = int32_t(int64_t(conta * 8) * mult >> 32);
  return uint8_t(std::clamp<int32_t>((alto + meio) >> desloca, 0, 255));
}
```

E quanto se perdeu? Nada que dê para medir: o AP50 foi de 0,454 para 0,456. Essa diferença é acaso, não melhora.

O mesmo arquivo `yolo.hpp` compila no computador e na placa. Isso paga o esforço: mandei 100 fotos para os dois, e os 240 números de cada uma saíram **idênticos**. Se a caixa sair torta, a culpa é da rede, não do C++.

## De 577 a 213 milissegundos

A versão simples, em um núcleo só, leva 577 ms por foto. O ESP32 tem duas cartas na manga.

**O segundo núcleo.** Cada camada faz seus canais de forma independente. Então o núcleo 1 faz a primeira metade, e o núcleo 0, a segunda. Uma tarefa fica dormindo no núcleo 0 até ser avisada:

```cpp
static void ajudar(void*) {                // mora no núcleo 0
  for (;;) {
    ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
    metade.chama(metade.tarefa, metade.de, metade.ate);
    xTaskNotifyGive(principal);
  }
}
```

**A instrução que ninguém usa.** O chip tem uma instrução, a `mula`, que multiplica e já soma no acumulador, em um ciclo. O compilador não a escolheu sozinho. Este é o miolo do 1 × 1, para dois pesos de cada vez:

```cpp
"l8ui %[x0], %[x], 0\n l8ui %[w0], %[w], 0\n"   // lê entrada e peso
"l8ui %[x1], %[x], 1\n l8ui %[w1], %[w], 1\n"
"sext %[w0], %[w0], 7\n sext %[w1], %[w1], 7\n" // devolve o sinal do peso
"mula.aa.ll %[x0], %[w0]\n"                     // acumulador += x0 * w0
"mula.aa.ll %[x1], %[w1]\n"
```

<cena-3d nome="camadas-nos-nucleos"></cena-3d>

Juntas, as duas levam a 213 ms, 2,7 vezes mais rápido. Os números continuam idênticos aos do computador. Rodei o teste a cada mudança, porque código rápido e errado não serve.

### Eu chutei errado duas vezes

A primeira versão nos dois núcleos levava 340 ms. A `mula` baixou para 234. Eu esperava metade, e fui atrás do resto:

1. "É a flash, que os dois núcleos disputam." Copiei os pesos para a RAM antes de usar. Ficou em 235 ms. **Errado.**
2. "É a volta para 8 bits, que usa 64 bits." Refiz com a metade alta. Foi para 230 ms. **Quase nada.**
3. Parei de chutar e li o código de máquina. Havia uma espera depois de cada gravação, um conserto para placas com PSRAM que a minha não precisa, e os parâmetros eram relidos a cada saída. Tirei os dois e reescrevi o 3 × 3: 213 ms.

Lembra que o 3 × 3 tem só 12% das contas? Medindo camada por camada, ele come 32% do **tempo**. Contar multiplicações diz se a rede cabe. Não diz onde o tempo vai. Para isso, meça.

## Dos 240 números às caixas

Vamos ler uma célula na mão: a da coluna 3, linha 2. A rede respondeu 1,2; 0,0; 0,4; −1,5 e 0,9. A sigmoide leva cada um para entre 0 e 1:

```python
def sigmoide(v):
    return 1 / (1 + math.exp(-v))

coluna, linha = 3, 2
n, x, y, larg, alt = (sigmoide(v) for v in (1.2, 0.0, 0.4, -1.5, 0.9))
cx, cy = (coluna + 2 * x - 0.5) / 8, (linha + 2 * y - 0.5) / 6
print(f"nota {n:.2f}")
print(f"centro em {cx:.3f} da largura e {cy:.3f} da altura")
print(f"na foto de 128 x 96: centro ({cx * 128:.0f}, {cy * 96:.0f}), "
      f"tamanho {larg * 128:.0f} x {alt * 96:.0f} pixels")
```

```text
nota 0.77
centro em 0.438 da largura e 0.450 da altura
na foto de 128 x 96: centro (56, 43), tamanho 23 x 68 pixels
```

O $2x-0{,}5$ deixa o centro sair até meia célula para fora da sua casa. Assim duas vizinhas podem disputar a mesma pessoa, e a de maior nota ganha.

E quando as duas acham a mesma pessoa? Fica a caixa de maior nota, e somem as que têm IoU acima de 0,5 com ela. A [IoU](/visao/yolo/) é a área em comum dividida pela área total das duas:

```cpp
for (int i = 0; i < n && ficam < maximo; ++i)     // da maior nota para a menor
  if (std::none_of(saida, saida + ficam, [&](const Caixa& f) {
        return iou(f, todas[i]) > 0.5f;
      }))
    saida[ficam++] = todas[i];
```

Isso também roda na placa. O que volta pela USB já são caixas prontas.

## A foto na fila da USB

A placa não tem câmera, então o computador fotografa e manda. São 12.288 bytes de foto, mais 4 de nome e 4 de soma de conferência. Na serial, cada byte custa 10 bits:

$$
\frac{12.296\times10}{921.600}=0{,}133\text{ s}
$$

Some os 213 ms da rede e um resto pequeno, e dá 372 ms: 2,7 fotos por segundo. Só que, enquanto a foto viaja, a rede fica à toa. Enquanto a rede calcula, a USB fica à toa.

<cena-3d nome="foto-na-fila"></cena-3d>

O conserto é deixar a próxima foto viajar durante a conta. Na placa, basta um buffer de recepção onde caiba uma foto inteira:

```cpp
Serial.setRxBufferSize(16384);
```

Foi de 2,7 para **4,6 fotos por segundo**. O preço é atraso: cada caixa chega 0,43 s depois da foto, em vez de 0,37. Fila aumenta a vazão e aumenta a espera. Em robô, pergunte sempre qual das duas importa.

## Rode na sua placa

O código completo está em [`exemplos/yolo-esp32`](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/exemplos/yolo-esp32), com os pesos prontos. Você não precisa treinar nada. Atenção: gravar **substitui** o programa que está na placa.

```bash
git clone https://github.com/vanedaltro/robotics_ros_mujoco_gazebo
cd robotics_ros_mujoco_gazebo/exemplos/yolo-esp32
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pio run -d placa -t upload
python demo.py
```

Abra `http://localhost:8032` e clique em "Ligar a câmera". As fotos vão do navegador para a placa e não são gravadas.

Testei em um ESP32 original de dois núcleos, a 240 MHz. Não testei em outro chip da família. O S3 tem instruções que fazem várias contas de uma vez, e este código não as usa. O C3 e o C6 têm um núcleo só para o seu programa, e a divisão em dois precisa sair.

## Onde isso falha

- **Gente longe.** Em 128 × 96, uma pessoa a 5 m tem 37 pixels de altura. Abaixo disso, some.
- **Coisas com cara de gente.** Nas fotos de prova, ele já marcou uma moto e um avião. Um robô não pode decidir nada perigoso com uma foto só: exija a mesma caixa em três seguidas.
- **Gente que passa batida.** Nas fotos de prova, mais da metade das pessoas ficou sem caixa. **"Não achei ninguém" não quer dizer "não tem ninguém".** Este detector não é item de segurança; para isso, use um sensor de distância e um para-choque.
- **O atraso.** Em 0,43 s, uma pessoa a 1 m/s anda 43 cm. A caixa mostra onde ela **estava**.
- **O resto do robô.** A rede ocupa os dois núcleos. Se a mesma placa equilibra o robô, o controle precisa de prioridade maior, e a visão vai ficar mais lenta. Eu não testei os dois juntos.

## Treino rápido

1. Uma camada de 3 × 3 recebe 16 canais e entrega 32. Quantas multiplicações por posição, de uma vez e em duas partes?
2. A primeira camada entrega 64 × 48 com 16 canais em 8 bits. Quantos bytes?
3. A mesma foto a 115.200 bits por segundo leva quanto tempo na USB?
4. A célula respondeu 0,0 no primeiro número. Qual é a nota?
5. A rede leva 213 ms e a foto viaja em 133 ms. Com fila, quem limita as fotos por segundo?

<details>

<summary>Respostas do treino</summary>

1. De uma vez, 9 × 16 × 32 = 4.608. Em duas, 144 + 512 = 656.
2. 64 × 48 × 16 = 49.152 bytes.
3. 122.960/115.200 = 1,07 s.
4. A sigmoide de zero é 0,5.
5. A rede, que é a etapa mais lenta: no máximo 1/0,213 = 4,7 por segundo.

</details>

## Exercícios

**1.** Você quer a foto colorida, com três canais. O que muda em contas, em memória e em fotos por segundo?

<details>

<summary>Resposta 1</summary>

Só a primeira camada muda: 9 × 3 × 16 pesos em vez de 9 × 16. Ela vai de 0,44 para 1,33 milhão de contas, e o total sobe 8%. A foto passa a 36.864 bytes, ainda pouco. O estrago é na USB: 0,4 s por foto. Ela vira a etapa mais lenta, e a demo cai para 2,5 fotos por segundo. Com a câmera ligada direto na placa, esse custo some.

</details>

**2.** E se a foto dobrar de lado, para 256 × 192? Cabe?

<details>

<summary>Resposta 2</summary>

As contas crescem quatro vezes: 43 milhões, perto de 0,85 s por foto. A memória também: a foto ocupa 49 kB, e os baldes, 197 e 98 kB. São 344 kB, mais do que um programa comum consegue reservar neste chip. Não cabe. A saída seria uma primeira camada que pula de quatro em quatro pixels, ou uma placa com PSRAM.

</details>

**3.** Seu robô para quando aparece uma caixa. Ele para demais, por causa de alarme falso. Você sobe a nota mínima ou exige três fotos seguidas?

<details>

<summary>Resposta 3</summary>

Subir a nota perde gente de verdade, principalmente a que está longe. Exigir três fotos elimina o alarme que pisca, mas soma duas fotos de atraso, perto de 0,43 s, e não resolve o engano que persiste, como um casaco no cabide. O melhor é medir com fotos do lugar onde o robô anda. E o freio de emergência não pode depender de nenhuma das duas: ele fica com o sensor de distância.

</details>

**4.** Alguém trocou o compilador, e a placa agora dá números um pouco diferentes do computador. As caixas parecem boas. Você deixa passar?

<details>

<summary>Resposta 4</summary>

Não. É conta com inteiros: ou é idêntica, ou há um defeito. Pode ser um estouro de 32 bits, uma leitura fora do balde ou um núcleo que começou antes da hora. Hoje a diferença é pequena por sorte. Compare camada por camada e ache a primeira que difere.

</details>

**Próximo:** [9.22 · Bateria, fusível e botão: ligar sem medo](/robo-real/bateria-e-seguranca/)
