---
title: "11.3 · YOLO por dentro: da foto à caixa"
description: "Você baixa um YOLO, passa uma foto e saem caixas com nome e nota. O que aconteceu no meio? Aqui você entra na rede junto com a foto e treina um YOLO pequeno."
---

Você baixa um YOLO, passa uma foto e saem caixas com nome e nota. Funciona. Aí um dia ele não acha o seu parafuso, ou desenha cinco caixas no mesmo copo, e você não sabe nem onde mexer.

São dois capítulos. Neste, você entra na rede junto com a foto, faz a conta da loss na mão e treina um YOLO pequeno, no estilo do primeiro, de 2015. No [próximo](/visao/yolo-moderno/), a gente conserta os defeitos que aparecerem aqui, chega às versões de hoje e usa um pronto com as suas fotos.

**Antes de começar:** [redes convolucionais](/visao/redes-convolucionais/), com filtro, passo, IoU e supressão de não máximos, e [redes neurais](/rl/redes-neurais/), com loss e descida do gradiente.

## Uma olhada só

Antes de 2015, muito detector trabalhava em duas etapas: propor milhares de pedaços da foto e classificar cada um. Dá certo e é lento.

O YOLO, *You Only Look Once*, fez uma pergunta atrevida: e se uma rede só, em uma passada, respondesse tudo? A ideia cabe em três frases.

1. Divida a foto em uma grade.
2. A célula onde cai o **centro** do objeto é a responsável por ele.
3. Cada célula responde sempre a mesma lista de números: onde está a caixa, se há objeto e de que tipo.

O nosso tem uma grade de 8 × 8, em uma foto de 64 × 64. Cada célula cuida de 8 pixels e responde 7 números:

| Número | O que diz |
| --- | --- |
| $x$, $y$ | onde está o centro, como fração da célula |
| $\sqrt w$, $\sqrt h$ | raiz da largura e da altura, como fração da foto |
| confiança | tem objeto aqui? O quanto a caixa está boa? |
| copo, caixa | de que tipo é |

A raiz na largura parece capricho. Já explico, na loss.

Saída: $8\times8\times7=448$ números, e pronto. O YOLOv1 original recebia uma foto de 448 × 448, usava grade de 7 × 7, **duas** caixas por célula e 20 classes: $7\times7\times(2\times5+20)=1470$ números.

### A resposta certa, na mão

Um copo tem centro no pixel (43, 21) e 16 pixels de largura e de altura. Que números a rede deveria dizer, e em que célula?

- **Coluna:** $43/8=5{,}375$. Célula 5, e o centro está a 0,375 dela: $x=0{,}375$.
- **Linha:** $21/8=2{,}625$. Célula 2, e $y=0{,}625$.
- **Tamanho:** $\sqrt{16/64}=0{,}5$, para os dois lados.
- **Tipo:** copo, então copo = 1 e caixa = 0.

A célula da linha 2, coluna 5, é a dona do copo. As outras 63 não têm nada a dizer. Guarde este copo: ele volta daqui a pouco.

### Agora entre com a foto

A rede desta cena é a que você vai treinar no fim do capítulo:

<cena-3d nome="imagem-entra-na-rede"></cena-3d>

Olhe o tamanho dos mapas: 64, 32, 16, 8. A cada redução a rede perde detalhe de **onde** e ganha contexto sobre **o quê**.

## A última camada, número por número

A última camada não tem nada de especial. É uma convolução de 1 × 1: em cada célula, pega os 24 números que chegaram e faz 7 contas de somar e multiplicar. Uma para cada linha da tabela. Quem dá sentido aos 7 números não é a camada, é a **loss**: ela cobra o primeiro como se fosse o $x$ do centro, e ele vira o $x$ do centro.

Para ler a resposta de uma célula, na coluna $j$ e linha $i$:

$$
u=8\,(j+x),\qquad v=8\,(i+y),\qquad \text{largura}=64\,(\sqrt w)^2,\qquad \text{nota}=\text{confiança}\times\text{classe}
$$

Escolha uma célula e veja os sete:

<cena-3d nome="uma-celula-responde"></cena-3d>

Repare na célula vazia. Ela também propõe uma caixa, e às vezes uma bem estranha. Ninguém corrige, porque ali a loss só cobra a confiança. É a nota baixa que joga essa caixa fora.

## A loss: a conta que a rede paga

A rede começa chutando. Quem diz para que lado melhorar é a **loss**, um número só que mede o tamanho da besteira. O treino mexe nos pesos para baixar esse número. Logo, a rede fica boa **no que a loss cobra**, e em mais nada.

Volte ao copo de centro (43, 21). Digamos que a rede respondeu isto na célula dele:

| | Rede disse | Certo |
| --- | --- | --- |
| $x$ | 0,5 | 0,375 |
| $y$ | 0,625 | 0,625 |
| $\sqrt w$ | 0,6 | 0,5 |
| $\sqrt h$ | 0,5 | 0,5 |
| confiança | 0,7 | a IoU da caixa dela, que dá 0,69 |
| copo, caixa | 0,8 e 0,1 | 1 e 0 |

E que as outras 63 células, vazias, disseram confiança 0,1. A loss de 2015 cobra cinco coisas, todas do mesmo jeito: erro ao quadrado, vezes um peso.

| Cobrança | Conta | Valor |
| --- | --- | --- |
| **Centro** | $5\times(0{,}5-0{,}375)^2$ | 0,078 |
| **Tamanho** | $5\times(0{,}6-0{,}5)^2$ | 0,050 |
| **Tem objeto** | $(0{,}7-0{,}69)^2$ | 0,000 |
| **Células vazias** | $0{,}5\times63\times0{,}1^2$ | 0,315 |
| **Tipo** | $(0{,}8-1)^2+(0{,}1-0)^2$ | 0,050 |
| **Total** | | **0,493** |

Olhe quem mais pesou. Não foi a caixa torta: foram as 63 células sem nada, cada uma reclamando baixinho.

A cena começa com esses números. Mexa em um por vez e veja quem cobra:

<cena-3d nome="conta-da-loss"></cena-3d>

### A mesma conta, escrita de uma vez

$$
\begin{aligned}
L=\;&5\sum_{\text{com objeto}}\big[(x-\hat x)^2+(y-\hat y)^2\big] &&\text{centro}\\
+\;&5\sum_{\text{com objeto}}\big[(\sqrt w-\sqrt{\hat w})^2+(\sqrt h-\sqrt{\hat h})^2\big] &&\text{tamanho}\\
+\;&\sum_{\text{com objeto}}(C-\text{IoU})^2 &&\text{tem objeto}\\
+\;&0{,}5\sum_{\text{sem objeto}}C^2 &&\text{célula vazia}\\
+\;&\sum_{\text{com objeto}}\sum_{\text{classes}}(p-\hat p)^2 &&\text{classe}
\end{aligned}
$$

O chapéu marca a resposta certa, $C$ é a confiança e $p$ é a nota de cada tipo. São as cinco linhas da tabela, somadas em todos os objetos da foto. Cada uma tem uma razão de ser.

**Centro e tamanho** só são cobrados na célula responsável. As outras podem dizer o que quiserem sobre a caixa: ninguém olha.

**Por que a raiz?** Errar 4 pixels em um parafuso é um desastre. Em uma mesa, tanto faz. Sem a raiz, os dois erros custariam igual:

```python
from math import sqrt

for lado in (8, 48):                                        # um objeto pequeno e um grande, ambos com 4 px de erro
    errado = lado + 4
    print(f"lado {lado:2}, a rede disse {errado:2}:  sem raiz {((errado - lado) / 64) ** 2:.5f}   com raiz {(sqrt(errado / 64) - sqrt(lado / 64)) ** 2:.5f}")
```

```text
lado  8, a rede disse 12:  sem raiz 0.00391   com raiz 0.00631
lado 48, a rede disse 52:  sem raiz 0.00391   com raiz 0.00125
```

Com a raiz, o erro no objeto pequeno pesa cinco vezes mais.

**A confiança** tem um alvo curioso: a IoU entre a caixa que a rede acabou de propor e a certa. A rede aprende a dizer o quanto acertou, e o alvo muda conforme ela melhora.

**Células vazias** são o problema escondido. Na nossa foto há 3 objetos e 61 células sem nada. Se todas gritam "diga zero!", as três que têm objeto perdem no grito. Daí o peso 0,5 nas vazias e 5 na caixa.

Eu caí nessa. Na primeira versão deste programa, pus uma sigmoide na confiança. As 61 células empurraram tudo para zero, a sigmoide achatou, o gradiente sumiu e a rede terminou o treino respondendo "não há nada" em todas as fotos. A loss até tinha baixado, de 10,6 para 2,3. Cobertura: zero. O YOLOv1 usa saída linear, sem achatar, e foi assim que o programa funcionou.

## O que você entrega para ela aprender

A loss compara a resposta da rede com a resposta **certa**. Quem escreve a certa é você. Um dataset de YOLO é só isto: uma pasta de fotos e, para cada foto, um arquivo de texto com o mesmo nome.

```text
minha_mesa/
  dados.yaml
  images/train/0000.png     images/val/0000.png
  labels/train/0000.txt     labels/val/0000.txt
```

Cada linha do texto é um objeto: `tipo centro_x centro_y largura altura`. O tipo começa em 0. Os outros quatro vão de 0 a 1, divididos pela largura e pela altura da foto.

![Uma foto com três copos marcados, o arquivo de texto com uma linha por copo e um mosaico de quatro fotos com as caixas junto](/midia/yolo-dataset.png)

**Na mão.** Foto de 640 × 480, caixa com centro em (320, 120), 64 de largura e 96 de altura: `0 0.5 0.25 0.1 0.2`.

As fotos deste capítulo são inventadas por um programa, e cada objeto já vem com a sua caixa. Salve como `mesa.py`:

```python
"""Fotos inventadas de uma mesa vista de cima, cada objeto com a sua caixa."""
import numpy as np

LADO = 64
V, U = np.mgrid[0:LADO, 0:LADO] + 0.5

def pintar(foto, distancia, tom):
    dentro = np.clip(0.5 - distancia, 0, 1)
    return foto * (1 - dentro) + tom * dentro

def retangulo(u, v, a, b, giro):
    x = (U - u) * np.cos(giro) + (V - v) * np.sin(giro)
    y = -(U - u) * np.sin(giro) + (V - v) * np.cos(giro)
    return np.maximum(abs(x) - a, abs(y) - b)

def fotografar(rng):
    """Devolve a foto e a lista (classe, u, v, largura, altura), com 0 = copo e 1 = caixa."""
    foto = np.full((LADO, LADO), rng.uniform(0.2, 0.35))
    foto = pintar(foto, retangulo(*rng.uniform(8, 56, 2), 14, 1.2, rng.uniform(0, np.pi)), rng.uniform(0.6, 0.9))   # caneta
    objetos = []
    while len(objetos) < 3:
        u, v = rng.uniform(11, 53, 2)
        if any(np.hypot(u - o[1], v - o[2]) < 20 for o in objetos):
            continue
        classe, tom = int(rng.integers(2)), rng.uniform(0.6, 0.9)
        if classe == 0:
            raio = rng.uniform(4.5, 9)
            r = np.hypot(U - u, V - v)
            foto = pintar(pintar(foto, r - raio, tom), r - 0.65 * raio, 0.35 * tom)
            largura = altura = 2 * raio
        else:
            a, b, giro = rng.uniform(5, 10), rng.uniform(3, 6), rng.uniform(0, np.pi)
            foto = pintar(foto, retangulo(u, v, a, b, giro), tom)
            largura = 2 * (a * abs(np.cos(giro)) + b * abs(np.sin(giro)))
            altura = 2 * (a * abs(np.sin(giro)) + b * abs(np.cos(giro)))
        objetos.append((classe, u, v, largura, altura))
    foto = foto * rng.uniform(0.6, 1.1) + rng.normal(0, 0.02, foto.shape)
    return np.clip(foto, 0, 1).astype(np.float32), objetos

def lote(rng, quantas):
    import torch
    fotos, listas = zip(*[fotografar(rng) for _ in range(quantas)])
    return torch.tensor(np.array(fotos))[:, None], torch.tensor(np.array(listas), dtype=torch.float32)   # (fotos, 3 objetos, 5)
```

E este escreve um dataset completo com elas, no formato do YOLO, e depois confere o que escreveu:

```python
from pathlib import Path
import numpy as np
from PIL import Image
from mesa import LADO, fotografar

raiz = Path("minha_mesa")
for parte, quantas, semente in (("train", 400, 1), ("val", 100, 2)):
    rng = np.random.default_rng(semente)
    for pasta in ("images", "labels"):
        (raiz / pasta / parte).mkdir(parents=True, exist_ok=True)
    for k in range(quantas):
        foto, objetos = fotografar(rng)
        Image.fromarray((255 * foto).astype(np.uint8)).save(raiz / "images" / parte / f"{k:04}.png")
        linhas = [f"{c} {u / LADO:.4f} {v / LADO:.4f} {l / LADO:.4f} {a / LADO:.4f}" for c, u, v, l, a in objetos]
        (raiz / "labels" / parte / f"{k:04}.txt").write_text("\n".join(linhas) + "\n")
(raiz / "dados.yaml").write_text("path: minha_mesa\ntrain: images/train\nval: images/val\nnames:\n  0: copo\n  1: caixa\n")

print("labels/train/0000.txt")
print((raiz / "labels/train/0000.txt").read_text())

# antes de treinar, confira o que você marcou
rotulos = np.array([linha.split() for arquivo in (raiz / "labels/train").glob("*.txt") for linha in arquivo.read_text().splitlines()], float)
print("objetos por classe:", np.bincount(rotulos[:, 0].astype(int)))
print("menor e maior lado, em pixels:", (LADO * rotulos[:, 3:].min()).round(1), (LADO * rotulos[:, 3:].max()).round(1))
fora = (rotulos[:, 1:3] - rotulos[:, 3:] / 2 < 0) | (rotulos[:, 1:3] + rotulos[:, 3:] / 2 > 1)
print("caixas que saem da foto:", int(fora.any(1).sum()))
```

```text
labels/train/0000.txt
0 0.4497 0.7151 0.1445 0.1445
0 0.2598 0.4364 0.1775 0.1775
0 0.6643 0.3559 0.2759 0.2759

objetos por classe: [566 634]
menor e maior lado, em pixels: 6.1 22.4
caixas que saem da foto: 0
```

O `dados.yaml` diz onde estão as pastas e o nome de cada tipo. Foto **sem** objeto entra também, sem arquivo de texto: é ela que ensina a rede a ficar quieta.

De uma linha dessas até a loss são três passos. Multiplique pelo tamanho da foto, veja em que célula cai o centro e escreva ali a resposta certa. É a conta que você fez com o copo, e é o começo da `perda_v1`, logo abaixo.

**Na hora de marcar:**

- Caixa justa, encostando no objeto. A rede copia o seu capricho e o seu desleixo.
- Marque **todos** os objetos da foto. Um copo esquecido vira célula vazia, e a loss castiga a rede por ter acertado.
- Fotografe o que ela vai encontrar: a sua luz, a sua mesa, objeto cortado na borda, objeto atrás de outro.
- Separe `train` e `val` por dia ou por lugar. Vinte quadros do mesmo vídeo espalhados nos dois lados são cola na prova.

**Fotos de graça.** Durante o treino, o programa espelha, clareia, escurece e muda o tamanho das fotos, e corrige as caixas junto. O **mosaico**, à direita na figura, cola quatro fotos em uma: mais objetos por foto, tamanhos variados e fundos misturados.

## Monte o seu

A rede, a leitura da saída, a loss e a correção da prova ficam em um arquivo só, `mini_yolo.py`. Vamos por pedaços: cole um embaixo do outro. Uma simplificação: uma caixa por célula, em vez de duas.

**A rede.** Seis convoluções de 3 × 3, três delas com passo 2, e a última camada de 1 × 1:

```python
import torch
from torch import nn

GRADE, PASSO = 8, 8                                         # 8 x 8 células de 8 pixels
CENTRO = torch.arange(GRADE) * PASSO + PASSO / 2

def nova_rede(saidas=7):
    def bloco(entra, sai, passo):
        return [nn.Conv2d(entra, sai, 3, stride=passo, padding=1), nn.ReLU()]
    return nn.Sequential(*bloco(1, 8, 1), *bloco(8, 16, 2), *bloco(16, 24, 2), *bloco(24, 24, 2),   # 64 -> 32 -> 16 -> 8
                         *bloco(24, 24, 1), *bloco(24, 24, 1), nn.Conv2d(24, saidas, 1))
```

**A leitura da saída.** É a conta da seção "número por número", para as 64 células de uma vez. A IoU vai junto, porque a loss precisa dela:

```python
def abrir(saida):
    """Da saída crua (n, 7, 8, 8) para caixas em pixels, confiança e classes. A saída é linear, como no YOLOv1."""
    u = (torch.arange(GRADE) + saida[:, 0]) * PASSO                         # centro: fração da célula
    v = (torch.arange(GRADE)[:, None] + saida[:, 1]) * PASSO
    lados = 64 * saida[:, 2:4].clamp(min=0) ** 2                            # a rede responde a raiz do lado
    return torch.stack([u, v, lados[:, 0], lados[:, 1]], -1), saida[:, 4], saida[:, 5:7].movedim(1, -1)

def iou(a, b):
    """Caixas (centro u, centro v, largura, altura) na última dimensão."""
    lado = [(torch.minimum(a[..., k] + a[..., k + 2] / 2, b[..., k] + b[..., k + 2] / 2)
             - torch.maximum(a[..., k] - a[..., k + 2] / 2, b[..., k] - b[..., k + 2] / 2)).clamp(min=0) for k in (0, 1)]
    comum = lado[0] * lado[1]
    return comum / (a[..., 2] * a[..., 3] + b[..., 2] * b[..., 3] - comum + 1e-9)
```

**A loss.** Procure as cinco cobranças no fim, na mesma ordem da tabela:

```python
def perda_v1(saida, objetos):
    """As cinco contas do YOLOv1, por foto. objetos: (n, 3, 5)."""
    caixas, confianca, classes = abrir(saida)
    n = torch.arange(len(saida))[:, None].expand(-1, 3)
    j, i = (objetos[..., 1] // PASSO).long(), (objetos[..., 2] // PASSO).long()        # a célula responsável
    achada, certa = caixas[n, i, j], objetos[..., 1:]
    alvo = torch.zeros_like(confianca)
    alvo[n, i, j] = iou(achada, certa).detach()                                        # a confiança deve dizer a IoU
    vazia = torch.ones_like(confianca)
    vazia[n, i, j] = 0
    erro = (confianca - alvo) ** 2
    raiz = saida[:, 2:4].movedim(1, -1)[n, i, j]
    partes = {
        "centro": 5 * (((achada[..., :2] - certa[..., :2]) / PASSO) ** 2).sum(),
        "tamanho": 5 * ((raiz - (certa[..., 2:] / 64).sqrt()) ** 2).sum(),
        "tem objeto": (erro * (1 - vazia)).sum(),
        "célula vazia": 0.5 * (erro * vazia).sum(),
        "classe": ((classes[n, i, j] - nn.functional.one_hot(objetos[..., 0].long(), 2)) ** 2).sum(),
    }
    return {nome: p / len(saida) for nome, p in partes.items()}
```

O `detach` avisa ao PyTorch que a IoU ali é um alvo, e não algo para ajustar. Sem ele, a rede poderia baixar o erro piorando a caixa.

**A escolha e a nota.** `achar` fica com as caixas de nota alta e tira as repetidas. `corrigir` compara com a verdade:

```python
def achar(caixas, notas, limiar=0.4, limite=0.5):
    """notas: (n, 8, 8, 2). Corta pelo limiar e tira repetidas (NMS). limite=None desliga a NMS."""
    achados = []
    for caixa, nota in zip(caixas.reshape(len(caixas), -1, 4), notas.reshape(len(notas), -1, 2)):
        valor, classe = nota.max(-1)
        ficam = []
        for k in valor.argsort(descending=True).tolist():
            if valor[k] < limiar:
                break
            if limite is None or all(classe[k] != classe[m] or iou(caixa[k], caixa[m]) < limite for m in ficam):
                ficam.append(k)
        achados.append([(int(classe[k]), caixa[k], float(valor[k])) for k in ficam])
    return achados

def corrigir(achados, objetos, minimo=0.5):
    """Precisão, cobertura e IoU média dos acertos. Acertar é ter a classe certa e IoU acima do mínimo."""
    certos, ditos, soma = 0, 0, 0.0
    for vistos, verdade in zip(achados, objetos):
        livres = list(range(len(verdade)))
        ditos += len(vistos)
        for classe, caixa, _ in vistos:
            notas = [(float(iou(caixa, verdade[k, 1:])), k) for k in livres if int(verdade[k, 0]) == classe]
            if notas and max(notas)[0] > minimo:
                nota, k = max(notas)
                livres.remove(k)
                certos, soma = certos + 1, soma + nota
    return certos / max(ditos, 1), certos / (3 * len(objetos)), soma / max(certos, 1)
```

### O treino

Leva uns dois minutos, sem placa de vídeo:

```python
import numpy as np
import torch
from mesa import lote
from mini_yolo import abrir, achar, corrigir, nova_rede, perda_v1

torch.manual_seed(0)
rng = np.random.default_rng(0)
rede = nova_rede()
print("pesos:", sum(p.numel() for p in rede.parameters()), "  saída:", tuple(rede(torch.zeros(1, 1, 64, 64)).shape))

todas, listas = lote(rng, 12000)                            # as fotos do treino, inventadas de uma vez
VOLTAS = 3000
otimizador = torch.optim.Adam(rede.parameters(), lr=2e-3)
agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, VOLTAS)
print("volta   centro  tamanho  tem objeto  célula vazia  classe    total")
for volta in range(VOLTAS + 1):
    sorteio = torch.randint(len(todas), (32,))
    fotos, objetos = todas[sorteio], listas[sorteio]
    partes = perda_v1(rede(fotos), objetos)
    total = sum(partes.values())
    if volta in (0, 30, 100, 300, 1000, 3000):
        c, t, o, z, k = [float(p.detach()) for p in partes.values()]
        print(f"{volta:5} {c:8.3f} {t:8.3f} {o:11.3f} {z:13.3f} {k:7.3f} {float(total.detach()):8.3f}")
    otimizador.zero_grad()
    total.backward()
    otimizador.step()
    agenda.step()
torch.save(rede.state_dict(), "v1.pt")

fotos, objetos = lote(np.random.default_rng(1000), 500)     # fotos que ela nunca viu
with torch.no_grad():
    caixas, confianca, classes = abrir(rede(fotos))
for minimo in (0.5, 0.75):
    p, c, m = corrigir(achar(caixas, confianca[..., None] * classes), objetos, minimo)
    print(f"IoU acima de {minimo:.2f}: precisão {p:.1%}   cobertura {c:.1%}   IoU média dos acertos {m:.2f}")
```

```text
pesos: 20527   saída: (1, 7, 8, 8)
volta   centro  tamanho  tem objeto  célula vazia  classe    total
    0    8.923   12.203       0.053         0.536   2.552   24.268
   30    2.222    0.298       0.349         0.275   1.663    4.807
  100    2.532    0.102       0.625         0.108   1.505    4.873
  300    0.931    0.116       0.447         0.254   1.055    2.803
 1000    0.110    0.045       0.158         0.107   0.054    0.474
 3000    0.072    0.022       0.102         0.086   0.022    0.304
IoU acima de 0.50: precisão 99.9%   cobertura 95.9%   IoU média dos acertos 0.85
IoU acima de 0.75: precisão 85.8%   cobertura 82.4%   IoU média dos acertos 0.87
```

Leia a tabela de cima para baixo, porque ela conta uma história:

- **No começo, tamanho e centro dominam.** A rede ainda desenha caixas malucas.
- **Até a volta 100, a "célula vazia" cai e "tem objeto" sobe.** A rede descobriu o caminho fácil: baixar a confiança de todo mundo.
- **Depois da 300, o centro acerta**, a IoU sobe, e passa a valer a pena dizer "aqui tem". As duas cobranças de confiança caem juntas.
- **A classe demora.** Na volta 300 ela ainda custa 1,06. Primeiro achar, depois dar nome.

<cena-3d nome="treino-do-yolo"></cena-3d>

## O que cada CONV vê

Um número da camada 1 só enxerga 3 × 3 pixels. Na camada seguinte, cada número olha 3 × 3 números da anterior, e cada um desses já via um pedacinho. O campo de visão vai crescendo. Este programa mede isso e faz um teste: com o que a camada diz no centro do objeto, dá para calcular a **largura** dele?

```python
import numpy as np
import torch
from mesa import lote
from mini_yolo import nova_rede

rede = nova_rede()
rede.load_state_dict(torch.load("v1.pt"))
fotos, objetos = lote(np.random.default_rng(4000), 2000)
n = torch.arange(len(fotos))[:, None].expand(-1, 3)
largura = objetos[..., 3].flatten()

ve, salto, x = 1, 1, fotos
print("camada          mapas      cada número vê   acerta a largura do objeto?")
for camada in rede:
    with torch.no_grad():
        x = camada(x)
    if not isinstance(camada, torch.nn.Conv2d):
        continue
    ve += (camada.kernel_size[0] - 1) * salto                               # campo de visão, em pixels da foto
    salto *= camada.stride[0]
    ativo = x.clamp(min=0) if camada.out_channels != 7 else x
    j, i = (objetos[..., 1] // salto).long(), (objetos[..., 2] // salto).long()
    ali = ativo[n, :, i, j].flatten(0, 1)                                   # o que a camada diz bem no centro do objeto
    A = torch.cat([ali, torch.ones(len(ali), 1)], 1)
    pesos = torch.linalg.lstsq(A[:3000], largura[:3000, None], driver="gelsd").solution     # uma conta linear, metade das fotos
    resto = largura[3000:] - (A[3000:] @ pesos)[:, 0]
    r2 = 1 - (resto ** 2).mean() / largura[3000:].var()
    print(f"{camada.in_channels:2} -> {camada.out_channels:2}   {x.shape[1]:2} de {x.shape[2]:2} x {x.shape[3]:2}   {ve:2} x {ve:2} pixels   R² = {float(r2):.2f}")
```

```text
camada          mapas      cada número vê   acerta a largura do objeto?
 1 ->  8    8 de 64 x 64    3 x  3 pixels   R² = 0.09
 8 -> 16   16 de 32 x 32    5 x  5 pixels   R² = 0.21
16 -> 24   24 de 16 x 16    9 x  9 pixels   R² = 0.38
24 -> 24   24 de  8 x  8   17 x 17 pixels   R² = 0.30
24 -> 24   24 de  8 x  8   33 x 33 pixels   R² = 0.45
24 -> 24   24 de  8 x  8   49 x 49 pixels   R² = 0.75
24 ->  7    7 de  8 x  8   49 x 49 pixels   R² = 0.75
```

O R² vai de 0, não sabe nada, a 1, sabe tudo. Quem vê 3 pixels no meio de um objeto de 20 não tem como saber onde ele acaba. Quem vê 49 vê as duas bordas. A subida não é perfeita: na camada 4 o mapa perde metade da resolução e a nota cai um pouco antes de voltar a subir.

E o que cada uma procura? Em 600 fotos novas, estes são os pedaços que mais acendem dois filtros de cada camada:

![Seis linhas, uma por camada, com os pedaços de foto que mais ativam dois filtros: bordas nas primeiras, cantos e arcos no meio, objetos inteiros nas últimas](/midia/yolo-o-que-cada-camada-procura.png)

- **Camadas 1 e 2:** borda em uma direção, mancha clara.
- **Camada 3:** borda comprida e canto.
- **Camada 4:** ponta de caixa, pedaço do aro de um copo.
- **Camadas 5 e 6:** o objeto inteiro, sempre na mesma posição em relação ao centro. Preto é fora da foto.

Ninguém programou "aro de copo". A loss cobrou caixa e tipo, e esse filtro apareceu porque ajudava a pagar a conta.

## Foi bem?

Volte às duas últimas linhas do treino. **Precisão** é, das caixas que ela desenhou, quantas estavam certas. **Cobertura** é, dos objetos que existiam, quantos ela achou.

Com IoU acima de 0,5, quase perfeito. Exigindo 0,75, a cobertura cai de 96% para 82%. As caixas estão no lugar, mas não estão **justas**. Para um braço que vai fechar a garra, isso importa.

E tem um motivo: a loss cobra erro de centro e de lado, cada um por si. Ninguém cobrou a IoU, que é a nota da prova. É por aí que o próximo capítulo começa.

### Que nota é essa, o mAP?

É o número que todo YOLO anuncia. Escolha uma IoU mínima, varie o limiar de 0 a 1 e desenhe precisão contra cobertura. A área embaixo dessa curva é o **AP** de uma classe, e a média entre classes é o **mAP**. "mAP50" aceita IoU de 0,5. "mAP50-95" tira a média de dez exigências, de 0,5 a 0,95.

Então 40 de mAP50-95 não quer dizer "acerta 40%". E o mAP foi medido em fotos de rua, gato e pizza. A nota que importa é a das fotos da sua bancada.

## Onde isso falha

- **Dois centros na mesma célula.** Um dos objetos some. Grade mais fina ou mais escalas ajudam.
- **Caixa não é forma.** Uma caneta na diagonal ganha uma caixa quadrada quase vazia. Para pegar, você precisa do ângulo: caixa girada, contorno ou pontos.
- **Tudo tem que virar algum tipo.** O que ela nunca viu também ganha nome, às vezes com nota alta.
- **Foto inventada.** Aqui treino e teste saíram do mesmo programa. O capítulo anterior mostrou o que acontece quando a luz muda.

## Experimento

Na `perda_v1`, troque o peso das células vazias de 0,5 para 5. Preveja o que acontece com a confiança e com a cobertura. Depois ponha 0,05 e procure os alarmes falsos.

<details>

<summary>O que aconteceu aqui</summary>

| Peso | Precisão | Cobertura | Nota |
|---|---|---|---|
| 0,05 | 90,0% | 98,2% | 0,78 |
| 0,5 | 99,9% | 95,9% | 0,78 |
| 5 | 99,6% | 78,7% | 0,65 |

A nota é a confiança média nos objetos que existem. Com 5, o "não tem nada aqui" grita mais alto, a confiança cai e um em cada cinco objetos some. Com 0,05, quase nada escapa, mas uma em cada dez caixas é falsa.

</details>

## Treino rápido

1. Grade de 7 × 7, 2 caixas por célula, 20 classes. Quantos números saem?
2. Centro em (30, 50), células de 8 pixels. Qual célula e quais frações?
3. A rede respondeu $\sqrt w=0{,}25$ em uma foto de 64. Largura?
4. Foto de 800 × 600, caixa de 200 × 150 com centro em (400, 450), tipo 1. Escreva a linha do arquivo
5. Com 3 objetos em uma grade de 20 × 20, quantas células estão vazias?
6. Uma célula vazia propõe uma caixa enorme, com confiança 0. Quanto a loss cobra pela caixa?

<details>
<summary>Respostas do treino</summary>

1. $49\times(10+20)=1470$
2. Coluna 3, linha 6; $x=0{,}75$ e $y=0{,}25$
3. $64\times0{,}25^2=4$ pixels
4. `1 0.5 0.75 0.25 0.25`
5. $400-3=397$
6. Nada: em célula vazia só a confiança é cobrada

</details>

## Exercícios

**1.** Uma célula vazia diz confiança 0,3. Quanto ela custa? E se as 61 vazias dizem 0,3?

<details>
<summary>Resposta 1</summary>

Uma: $0{,}5\times0{,}09=0{,}045$. As 61: 2,7. É mais do que as três células com objeto custam juntas se disserem zero com IoU de 0,9, que dá $3\times0{,}81=2{,}4$. Por isso baixar tudo é o caminho fácil no começo.

</details>

**2.** No copo da tabela, a rede disse $\sqrt w=0{,}6$ e $\sqrt h=0{,}5$, com centro em (44, 21). Confira a IoU de 0,69.

<details>
<summary>Resposta 2</summary>

A largura dita é $64\times0{,}36=23{,}04$ pixels, de 32,5 a 55,5. O copo vai de 35 a 51, inteiro lá dentro, e a altura é igual nas duas. A área em comum é a do copo, $16\times16=256$. A área coberta pelas duas é a da caixa maior, $23{,}04\times16=368{,}6$. IoU $=256/368{,}6=0{,}69$.

</details>

**3.** Um colega esqueceu de marcar um copo em metade das fotos. O que a loss ensina à rede?

<details>
<summary>Resposta 3</summary>

Nas fotos sem marca, a célula do copo conta como vazia. Quando a rede acerta e diz "tem copo", paga $0{,}5\,C^2$. Nas outras, paga se **não** disser. Ela fica no meio do caminho, com confiança baixa, e o copo some quando você corta pelo limiar.

</details>

## Para ir mais fundo

- Redmon e colegas, [You Only Look Once](https://arxiv.org/abs/1506.02640), o artigo de 2015.

**Próximo:** [11.4 · YOLO moderno: os consertos, de 2015 até hoje](/visao/yolo-moderno/)
