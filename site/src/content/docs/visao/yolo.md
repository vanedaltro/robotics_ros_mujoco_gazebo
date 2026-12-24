---
title: "11.3 · YOLO: da foto à caixa, da primeira versão até hoje"
description: "Você baixa um YOLO, passa uma foto e saem caixas com nome e nota. O que aconteceu no meio? Aqui você entra na rede junto com a foto e treina um YOLO pequeno."
---

Você baixa um YOLO, passa uma foto e saem caixas com nome e nota. Funciona. Aí um dia ele não acha o seu parafuso, ou desenha cinco caixas no mesmo copo, e você não sabe nem onde mexer.

Neste capítulo você entra na rede junto com a foto. Depois monta um YOLO pequeno, abre cada camada para ver o que ela procura, treina com a loss de 2015, troca pela moderna e aprende a montar o seu dataset. No fim, a história das versões vira uma lista de consertos, e cada conserto faz sentido.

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

Saída: $8\times8\times7=448$ números, e pronto. O YOLOv1 original recebia uma foto de 448 × 448, usava grade de 7 × 7, **duas** caixas por célula e 20 classes: $7\times7\times(2\times5+20)=1470$ números.

**Na mão.** Um copo com centro em (43, 21) e 16 pixels de largura. Coluna: $43/8=5{,}375$, então célula 5 e $x=0{,}375$. Linha: $21/8=2{,}625$, célula 2 e $y=0{,}625$. Raiz da largura: $\sqrt{16/64}=0{,}5$. É isso que a rede tem que dizer na célula (linha 2, coluna 5).

Agora entre com a foto. A rede desta cena é a que você vai treinar logo abaixo:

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

## A loss, uma cobrança por vez

A rede começa chutando. Quem diz para que lado melhorar é a **loss**, um número só que mede o tamanho da besteira. O treino mexe nos pesos para baixar esse número. Logo, a rede fica boa **no que a loss cobra**, e em mais nada.

A do YOLOv1 é uma soma de cinco erros ao quadrado:

$$
\begin{aligned}
L=\;&5\sum_{\text{com objeto}}\big[(x-\hat x)^2+(y-\hat y)^2\big] &&\text{centro}\\
+\;&5\sum_{\text{com objeto}}\big[(\sqrt w-\sqrt{\hat w})^2+(\sqrt h-\sqrt{\hat h})^2\big] &&\text{tamanho}\\
+\;&\sum_{\text{com objeto}}(C-\text{IoU})^2 &&\text{tem objeto}\\
+\;&0{,}5\sum_{\text{sem objeto}}C^2 &&\text{célula vazia}\\
+\;&\sum_{\text{com objeto}}\sum_{\text{classes}}(p-\hat p)^2 &&\text{classe}
\end{aligned}
$$

O chapéu marca a resposta certa. Cada linha tem uma razão de ser.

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

## Monte o seu

As fotos são inventadas, como no capítulo anterior, mas agora cada objeto vem com a sua caixa. Salve como `mesa.py`:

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

A rede, a leitura da saída e a loss ficam em `mini_yolo.py`. Uma simplificação: uma caixa por célula, em vez de duas.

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

E o treino. Leva uns dois minutos, sem placa de vídeo:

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

### O que cada CONV vê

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

### A nota final

Volte à saída do treino. Com IoU acima de 0,5, quase perfeito. Exigindo 0,75, a cobertura cai de 96% para 82%. As caixas estão no lugar, mas não estão **justas**. Para um braço que vai fechar a garra, isso importa. E tem um motivo: a loss cobra erro de centro e de lado, cada um por si. Ninguém cobrou a IoU, que é a nota da prova.

## E se a loss cobrasse a IoU?

Parece óbvio: use $1-\text{IoU}$ como loss. Solte uma caixa e deixe o gradiente levar até a certa. (Este bloco usa o `moderna.py`, que aparece mais abaixo. Salve aquele primeiro.)

```python
import torch
from mini_yolo import iou
from moderna import ciou

certa = torch.tensor([40.0, 32.0, 20.0, 12.0])              # centro u, centro v, largura, altura
castigos = {
    "soma dos erros (v1)": lambda c: 5 * (((c[:2] - certa[:2]) / 8) ** 2).sum() + 5 * (((c[2:] / 64).sqrt() - (certa[2:] / 64).sqrt()) ** 2).sum(),
    "1 - IoU": lambda c: 1 - iou(c, certa),
    "1 - CIoU": lambda c: 1 - ciou(c, certa),
}
for inicio, onde in (((30.0, 28.0, 14.0, 18.0), "encostando"), ((14.0, 20.0, 14.0, 18.0), "longe, sem encostar")):
    print(onde)
    for nome, castigo in castigos.items():
        caixa = torch.tensor(inicio, requires_grad=True)
        otimizador = torch.optim.Adam([caixa], lr=0.5)
        for _ in range(200):
            otimizador.zero_grad()
            castigo(caixa).backward()
            otimizador.step()
        print(f"  {nome:20} IoU no começo {float(iou(torch.tensor(inicio), certa)):.2f}   depois de 200 passos {float(iou(caixa.detach(), certa)):.2f}")
```

```text
encostando
  soma dos erros (v1)  IoU no começo 0.19   depois de 200 passos 1.00
  1 - IoU              IoU no começo 0.19   depois de 200 passos 0.98
  1 - CIoU             IoU no começo 0.19   depois de 200 passos 0.98
longe, sem encostar
  soma dos erros (v1)  IoU no começo 0.00   depois de 200 passos 1.00
  1 - IoU              IoU no começo 0.00   depois de 200 passos 0.00
  1 - CIoU             IoU no começo 0.00   depois de 200 passos 0.96
```

Encostando, funciona. Longe, a caixa **não sai do lugar**. A IoU de duas caixas separadas é zero, e continua zero se você mexer um pouquinho. Terreno plano, sem ladeira para descer.

O conserto se chama **CIoU** e soma dois castigos:

$$
L_\text{caixa}=1-\text{IoU}+\underbrace{\frac{d^2}{c^2}}_{\text{centros longe}}+\underbrace{\alpha v}_{\text{formato diferente}}
$$

$d$ é a distância entre os centros, $c$ é a diagonal do menor retângulo que cobre as duas caixas, e $v$ (que aqui não é a linha do pixel) compara as proporções das duas. O peso $\alpha=v/(1-\text{IoU}+v)$ cresce quando as caixas já se encaixam bem. Agora há ladeira em qualquer lugar.

<cena-3d nome="loss-da-caixa"></cena-3d>

Repare na curva embaixo da cena. Loss boa é a que tem inclinação onde a rede está errada.

## Quem responde pelo objeto?

Sobra uma decisão, e ela mudou mais que a loss ao longo dos anos: **quais células são cobradas** por cada objeto.

No YOLOv1, uma: a do centro. Mas a vizinha também está em cima do copo e enxerga quase a mesma coisa. Mandar a vizinha dizer "aqui não há nada" é desperdiçar aluno bom.

A regra moderna deixa a rede ajudar a escolher. Entre as células com o centro dentro do objeto, dê a cada uma uma nota de acordo:

$$
\text{acordo}=\text{nota da classe}^{\,0{,}5}\times\text{IoU}^{\,6}
$$

Ganham as que têm classe certa **e** caixa boa, com a caixa pesando muito mais. O YOLOv8 fica com as 10 melhores; na nossa grade pequena, 4 bastam. A confiança separada some: a própria nota da classe tem que dizer o quanto a caixa está boa. E a caixa passa a ser quatro distâncias, do centro da célula até cada borda.

A loss moderna, na versão mais enxuta: $0{,}5\times$ entropia cruzada na classe mais $7{,}5\times$ CIoU na caixa. Os dois pesos são os que o código da Ultralytics usa por padrão. Salve como `moderna.py`:

```python
import math
import sys
import numpy as np
import torch
from torch import nn
from mesa import lote
from mini_yolo import CENTRO, achar, corrigir, iou, nova_rede

PONTOS = torch.stack(torch.meshgrid(CENTRO, CENTRO, indexing="xy"), -1)      # centro de cada célula, em pixels

def abrir(saida):
    """6 números por célula: distância até as 4 bordas e um logit por classe. Não há confiança separada."""
    esq, topo, dir_, base = (8 * nn.functional.softplus(saida[:, :4])).unbind(1)
    u, v = PONTOS.unbind(-1)
    return torch.stack([u + (dir_ - esq) / 2, v + (base - topo) / 2, esq + dir_, topo + base], -1), saida[:, 4:6].movedim(1, -1)

def ciou(a, b):
    """IoU menos dois castigos: centros afastados e formatos diferentes."""
    sobra = iou(a, b)
    fora = [torch.maximum(a[..., k] + a[..., k + 2] / 2, b[..., k] + b[..., k + 2] / 2)
            - torch.minimum(a[..., k] - a[..., k + 2] / 2, b[..., k] - b[..., k + 2] / 2) for k in (0, 1)]
    longe = ((a[..., :2] - b[..., :2]) ** 2).sum(-1) / (fora[0] ** 2 + fora[1] ** 2 + 1e-9)
    forma = 4 / math.pi ** 2 * (torch.atan(a[..., 2] / a[..., 3]) - torch.atan(b[..., 2] / b[..., 3])) ** 2
    peso = (forma / (1 - sobra + forma + 1e-9)).detach()
    return sobra - longe - peso * forma

def escolher(caixas, notas, objetos, quantas):
    """Quais células respondem por cada objeto: as de maior nota^0,5 x IoU^6 com o centro dentro da caixa."""
    n = len(objetos)
    certa = objetos[:, :, None, None, 1:]                                   # (n, 3, 1, 1, 4)
    qual = objetos[..., 0].long()
    nota = notas[torch.arange(n)[:, None], :, :, qual]                      # (n, 3, 8, 8)
    sobra = iou(caixas[:, None], certa)
    dentro = ((PONTOS - certa[..., :2]).abs() < certa[..., 2:] / 2).all(-1)
    acordo = (nota ** 0.5 * sobra ** 6 + 1e-9) * dentro
    corte = acordo.flatten(2).topk(quantas, -1).values[..., -1][..., None, None]
    positivo = (acordo >= corte) & dentro
    dono = (acordo * positivo).argmax(1)                                    # célula disputada fica com o maior acordo
    positivo &= nn.functional.one_hot(dono, 3).movedim(-1, 1).bool()
    alvo = acordo * positivo
    alvo = alvo / (alvo.amax((2, 3), keepdim=True) + 1e-9) * (sobra * positivo).amax((2, 3), keepdim=True)
    return positivo, alvo                                                   # a nota certa: até a melhor IoU do objeto

def perda(saida, objetos, quantas):
    caixas, logits = abrir(saida)
    positivo, alvo = escolher(caixas.detach(), logits.detach().sigmoid(), objetos, quantas)
    n, o, i, j = positivo.nonzero(as_tuple=True)
    metas = torch.zeros_like(logits)
    metas[n, i, j, objetos[n, o, 0].long()] = alvo[n, o, i, j]
    peso = alvo[n, o, i, j]
    soma = metas.sum().clamp(min=1)
    classe = nn.functional.binary_cross_entropy_with_logits(logits, metas, reduction="sum") / soma
    caixa = ((1 - ciou(caixas[n, i, j], objetos[n, o, 1:])) * peso).sum() / soma
    return 0.5 * classe + 7.5 * caixa

def treinar(quantas, voltas=3000):
    torch.manual_seed(0)
    rng = np.random.default_rng(0)
    todas, listas = lote(rng, 12000)
    rede = nova_rede(6)
    otimizador = torch.optim.Adam(rede.parameters(), lr=2e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        sorteio = torch.randint(len(todas), (32,))
        fotos, objetos = todas[sorteio], listas[sorteio]
        valor = perda(rede(fotos), objetos, quantas)
        otimizador.zero_grad()
        valor.backward()
        otimizador.step()
        agenda.step()
    return rede

if __name__ == "__main__":
    fotos, objetos = lote(np.random.default_rng(1000), 500)
    for quantas in [int(a) for a in sys.argv[1:]] or [4, 1]:
        rede = treinar(quantas)
        torch.save(rede.state_dict(), f"moderna{quantas}.pt")
        with torch.no_grad():
            caixas, logits = abrir(rede(fotos))
        print(f"{quantas} célula(s) por objeto")
        for nome, limite in (("com NMS", 0.5), ("sem NMS", None)):
            achados = achar(caixas, logits.sigmoid(), 0.4, limite)
            p, c, m = corrigir(achados, objetos)
            p75, c75, _ = corrigir(achados, objetos, 0.75)
            print(f"  {nome}   precisão {p:.1%}   cobertura {c:.1%}   IoU média {m:.2f}   cobertura com IoU > 0,75: {c75:.1%}")
```

```text
4 célula(s) por objeto
  com NMS   precisão 97.3%   cobertura 94.9%   IoU média 0.87   cobertura com IoU > 0,75: 84.3%
  sem NMS   precisão 57.3%   cobertura 95.2%   IoU média 0.87   cobertura com IoU > 0,75: 86.6%
1 célula(s) por objeto
  com NMS   precisão 98.9%   cobertura 87.7%   IoU média 0.88   cobertura com IoU > 0,75: 79.9%
  sem NMS   precisão 94.7%   cobertura 87.7%   IoU média 0.88   cobertura com IoU > 0,75: 80.4%
```

Dois resultados para guardar.

**Com 4 células por objeto**, a rede aprende bem, mas as quatro respondem. Sem a supressão de não máximos (NMS), quase metade das caixas é repetida: a precisão cai de 97% para 57%.

**Com 1 célula por objeto**, quase não há repetida, com ou sem NMS. Só que a cobertura cai de 95% para 88%. Uma célula por objeto é pouco exemplo, e a rede aprende menos com as mesmas fotos.

<cena-3d nome="quem-responde"></cena-3d>

Quer as duas vantagens? Treine **duas saídas** no mesmo corpo de rede: uma cobrada com muitas células, para ensinar, e outra com uma só, para usar. É a ideia do YOLOv10.

E a comparação com 2015? Na prova folgada a loss antiga foi tão bem quanto a nova. Na exigente, 82% contra 84%. Diferença pequena, com um treino de cada: não aposte nela. A nossa foto é fácil, com três objetos bem separados. As ideias modernas foram feitas para foto cheia de coisa.

## A borda que não tem certeza

Onde termina um copo borrado? Uma distância só não consegue dizer "uns 6, talvez 7". O YOLOv8 responde cada borda com 16 notas, uma para cada distância de 0 a 15, e a resposta é a média. A **DFL** cobra que a probabilidade fique nos dois números vizinhos da distância certa, aqui 6,3:

```python
import torch

def borda(logits):
    """16 notas, uma para cada distância de 0 a 15. A resposta é a média ponderada."""
    chance = torch.softmax(logits, 0)
    return float((chance * torch.arange(16)).sum()), chance

def perda_dfl(logits, distancia):
    """Cobra probabilidade nos dois inteiros vizinhos da distância certa."""
    baixo = int(distancia)
    peso = distancia - baixo
    log = torch.log_softmax(logits, 0)
    return float(-(1 - peso) * log[baixo] - peso * log[baixo + 1])

x = torch.arange(16.0)
casos = {"borda nítida": -(x - 6.3) ** 2, "borda borrada": -(x - 6.3) ** 2 / 16, "duas bordas possíveis": torch.logaddexp(-(x - 3) ** 2, -(x - 9.6) ** 2)}
for nome, logits in casos.items():
    media, chance = borda(logits)
    print(f"{nome:22} distância {media:.1f}   maior chance {float(chance.max()):.2f}   perda DFL {perda_dfl(logits, 6.3):.2f}")
```

```text
borda nítida           distância 6.3   maior chance 0.52   perda DFL 0.78
borda borrada          distância 6.4   maior chance 0.14   perda DFL 1.96
duas bordas possíveis  distância 6.3   maior chance 0.28   perda DFL 9.58
```

Olhe a última linha. A média deu 6,3, exatamente certa, e a perda é a pior de todas. A rede está dizendo "é 3 ou é 10", e a média caiu no meio por sorte. A DFL vê isso; uma loss que olha só o resultado, não.

## De 2015 até hoje

![Linha do tempo do YOLO, de 2015 a 2026, com a ideia principal de cada versão](/midia/yolo-linha-do-tempo.png)

*Em turquesa e laranja, as versões. O laranja marca as que mudaram quem responde pelo objeto ou como a borda é escrita.*

| Versão | Quem fez | O conserto |
| --- | --- | --- |
| v1 · 2015 | Joseph Redmon e colegas | uma rede, uma passada. Sofre com objetos pequenos em bando |
| v2 · 2016 | Redmon e Farhadi | **âncoras**: 5 formatos prontos por célula, tirados dos dados; a rede só ajusta. Treina em vários tamanhos de foto |
| v3 · 2018 | Redmon e Farhadi | **três escalas**, uma grade para cada tamanho de objeto. A classe vira um "sim ou não" para cada tipo |
| v4 · 2020 | Bochkovskiy, Wang e Liao | junta o que funcionava: CIoU, mosaico de quatro fotos, outra espinha dorsal |
| v5 · 2020 | Ultralytics | sem artigo; ficou famoso por ser fácil de treinar e de usar |
| YOLOX · 2021 | Zheng Ge e colegas | joga fora as âncoras e separa "o que é" de "onde está" em dois ramos |
| v6 · 2022 | Meituan | feito para rodar em fábrica, com modelos prontos para placa pequena |
| v7 · 2022 | Wang, Bochkovskiy e Liao | truques que só existem no treino e não pesam na hora de usar |
| v8 · 2023 | Ultralytics | sem âncoras, a escolha por acordo que você programou e a DFL |
| v9 · 2024 | Wang, Yeh e Liao | cuida para a informação da foto não se perder nas camadas fundas |
| v10 · 2024 | Universidade Tsinghua | duas saídas no treino, uma no uso: **sem NMS** |
| YOLO11 · 2024 | Ultralytics | a mesma receita do v8, com blocos mais leves e um pouco de atenção |
| v12 e v13 · 2025 | Tian e colegas; Lei e colegas | atenção no centro da rede; ligações entre muitos pontos de uma vez |
| YOLO26 · 2026 | Ultralytics | tira a DFL, treina as duas saídas e muda o peso de uma para a outra ao longo do treino |

![Âncoras de formatos prontos em uma célula e três grades, cada uma responsável por um tamanho de objeto](/midia/yolo-ancoras-e-escalas.png)

Três avisos sobre essa tabela.

**O número não é uma linhagem.** Grupos diferentes pegaram o nome. O v7 não é o "pai" do v8, e número maior não quer dizer melhor para o seu caso.

**O círculo se fechou.** O v1 não tinha âncoras. O v2 pôs, o YOLOX e o v8 tiraram. O v8 pôs a DFL, o YOLO26 tirou. Boa ideia tem prazo: a DFL ajudava na precisão e atrapalhava para levar a rede a placas pequenas.

**"Hoje" tem data.** Em dezembro de 2026, o último da Ultralytics que dá para baixar é o YOLO26, de janeiro. O YOLO27 está anunciado para 2027, com números preliminares e sem pesos nem código. Confira na página do projeto antes de escolher.

## O que a loss do YOLO26 está otimizando?

Você já tem todas as peças. São duas saídas, cada uma com a sua loss:

$$
L=\lambda_\text{muitas}\,L_\text{muitas}+\lambda_\text{uma}\,L_\text{uma},\qquad L_\bullet=7{,}5\,L_\text{CIoU}+0{,}5\,L_\text{classe}+1{,}5\,L_\text{distância}
$$

No código, o peso de "muitas" começa em 0,8 e desce até 0,1, enquanto o de "uma" sobe de 0,2 para 0,9. No começo quem ensina é a turma grande; no fim, só importa a saída que você vai usar. $L_\text{distância}$ é o erro simples nas quatro bordas, no lugar da DFL. Há também uma regra para objeto pequeno não ficar sem célula.

Um detalhe para não se enganar: na versão atual do pacote, a saída padrão é a de **muitas**, com NMS. A sem NMS é uma opção, `nms=False`.

## O seu dataset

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

Este programa escreve um dataset completo com as nossas fotos inventadas e depois o confere:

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

De uma linha dessas até a loss são três passos. Multiplique pelo tamanho da foto, veja em que célula cai o centro e escreva ali a resposta certa. É o começo da `perda_v1`.

**Na hora de marcar:**

- Caixa justa, encostando no objeto. A rede copia o seu capricho e o seu desleixo.
- Marque **todos** os objetos da foto. Um copo esquecido vira célula vazia, e a loss castiga a rede por ter acertado.
- Fotografe o que ela vai encontrar: a sua luz, a sua mesa, objeto cortado na borda, objeto atrás de outro.
- Separe `train` e `val` por dia ou por lugar. Vinte quadros do mesmo vídeo espalhados nos dois lados são cola na prova.

**Fotos de graça.** Durante o treino, o programa espelha, clareia, escurece e muda o tamanho das fotos, e corrige as caixas junto. O **mosaico**, à direita na figura, cola quatro fotos em uma: mais objetos por foto, tamanhos variados e fundos misturados.

## Usando um pronto

Os dois blocos daqui são os únicos do capítulo que eu não rodei, porque baixam pesos da internet. Seguem a documentação do YOLO26:

```python
from ultralytics import YOLO

rede = YOLO("yolo26n.pt")                    # o menor da família
for caixa in rede("mesa.jpg")[0].boxes:
    print(rede.names[int(caixa.cls)], float(caixa.conf), caixa.xyxy[0].tolist())
```

Para a sua peça, comece dos pesos prontos e treine com o seu dataset:

```python
rede.train(data="minha_mesa/dados.yaml", epochs=100, imgsz=640)
```

As primeiras camadas já sabem achar borda e canto. O que falta aprender é o seu objeto. Leia a licença antes de pôr em produto: a do pacote é AGPL-3.0, que traz obrigações para quem distribui.

**Quando algo der errado, pergunte à loss.** O treino mostra as partes separadas:

- *A de classe não cai:* rótulo trocado, ou dois tipos parecidos demais.
- *A de caixa não cai:* caixas marcadas com desleixo. A rede não acerta mais que o professor.
- *As duas caem no treino e sobem na validação:* decorou. Mais fotos, mais variadas.
- *Tudo baixo, e o parafuso some:* ele tem 5 pixels na foto que entra na rede. Aumente a resolução ou aproxime a câmera.

## Que nota é essa, o mAP?

É o número que todo YOLO anuncia. Escolha uma IoU mínima, varie o limiar de 0 a 1 e desenhe precisão contra cobertura. A área embaixo dessa curva é o **AP** de uma classe, e a média entre classes é o **mAP**. "mAP50" aceita IoU de 0,5. "mAP50-95" tira a média de dez exigências, de 0,5 a 0,95.

Então 40 de mAP50-95 não quer dizer "acerta 40%". E o mAP foi medido em fotos de rua, gato e pizza. A nota que importa é a das fotos da sua bancada.

## Onde isso falha

- **Dois centros na mesma célula.** No nosso v1, um dos objetos some. Grade mais fina ou mais escalas ajudam.
- **Caixa não é forma.** Uma caneta na diagonal ganha uma caixa quadrada quase vazia. Para pegar, você precisa do ângulo: caixa girada, contorno ou pontos.
- **Tudo tem que virar algum tipo.** O que ela nunca viu também ganha nome, às vezes com nota alta.
- **Foto inventada.** Aqui treino e teste saíram do mesmo programa. O capítulo anterior mostrou o que acontece quando a luz muda.
- **Um treino só de cada.** Diferenças de dois ou três pontos podem ser sorte da semente.

## Experimento

Na `perda_v1`, troque o peso das células vazias de 0,5 para 5. Preveja o que acontece com a confiança e com a cobertura. Depois ponha 0,05 e procure os alarmes falsos.

## Treino rápido

1. Grade de 7 × 7, 2 caixas por célula, 20 classes. Quantos números saem?
2. Centro em (30, 50), células de 8 pixels. Qual célula e quais frações?
3. A rede respondeu $\sqrt w=0{,}25$ em uma foto de 64. Largura?
4. Duas caixas separadas. Quanto vale a IoU? E o gradiente dela?
5. Quem tira caixa repetida em um YOLO sem NMS?
6. Foto de 800 × 600, caixa de 200 × 150 com centro em (400, 450), tipo 1. Escreva a linha do arquivo
7. Com 3 objetos em uma grade de 20 × 20, quantas células estão vazias na regra do v1?

<details>
<summary>Respostas do treino</summary>

1. $49\times(10+20)=1470$
2. Coluna 3, linha 6; $x=0{,}75$ e $y=0{,}25$
3. $64\times0{,}25^2=4$ pixels
4. Zero, e zero: por isso a CIoU
5. Ninguém: a rede foi treinada para só uma célula responder
6. `1 0.5 0.75 0.25 0.25`
7. $400-3=397$

</details>

## Exercícios

**1.** Uma célula vazia diz confiança 0,3. Quanto ela custa? E se as 61 vazias dizem 0,3?

<details>
<summary>Resposta 1</summary>

Uma: $0{,}5\times0{,}09=0{,}045$. As 61: 2,7. É mais do que as três células com objeto custam juntas se disserem zero com IoU de 0,9, que dá $3\times0{,}81=2{,}4$. Por isso baixar tudo é o caminho fácil no começo.

</details>

**2.** Calcule a CIoU de dois quadrados de lado 10, um deslocado 10 para o lado (encostados).

<details>
<summary>Resposta 2</summary>

A IoU é 0. Os centros estão a $d=10$. O retângulo que cobre os dois tem 20 × 10, e $c^2=500$. O formato é igual, então $v=0$. CIoU $=0-100/500=-0{,}2$, e a loss vale 1,2. A CIoU pode ser negativa, e é isso que dá a ladeira.

</details>

**3.** Compare duas células: A tem nota 0,9 e IoU 0,6; B tem nota 0,4 e IoU 0,8. Quem ganha no acordo?

<details>
<summary>Resposta 3</summary>

A: $\sqrt{0{,}9}\times0{,}6^6=0{,}949\times0{,}0467=0{,}044$. B: $\sqrt{0{,}4}\times0{,}8^6=0{,}632\times0{,}262=0{,}166$. Ganha B, com folga: a potência 6 faz a caixa mandar.

</details>

**4.** Uma borda tem 50% de chance na distância 4 e 50% na 5. A distância certa é 4,5. Quanto vale a DFL? Dá para baixar mais?

<details>
<summary>Resposta 4</summary>

$-0{,}5\ln0{,}5-0{,}5\ln0{,}5=0{,}69$. Não dá: esse é o mínimo quando a distância cai bem no meio. A DFL não chega a zero, e o que importa é o quanto ela está acima do mínimo.

</details>

**5.** Por que a v3 usa um "sim ou não" para cada classe em vez de escolher uma entre todas?

<details>
<summary>Resposta 5</summary>

Porque um objeto pode ter dois nomes ao mesmo tempo, como "pessoa" e "mulher". Escolher uma só obriga as notas a brigar entre si. Com um "sim ou não" por classe, cada pergunta é respondida sozinha.

</details>

## Para ir mais fundo

- Redmon e colegas, [You Only Look Once](https://arxiv.org/abs/1506.02640), [YOLO9000](https://arxiv.org/abs/1612.08242) e [YOLOv3](https://arxiv.org/abs/1804.02767). O terceiro é curto e engraçado.
- [YOLOv4](https://arxiv.org/abs/2004.10934), [YOLOX](https://arxiv.org/abs/2107.08430), [YOLOv10](https://arxiv.org/abs/2405.14458) e [YOLOv12](https://arxiv.org/abs/2502.12524).
- [Documentação do YOLO26](https://docs.ultralytics.com/models/yolo26/) e a [página do YOLO27](https://docs.ultralytics.com/models/yolo27/), que diz o que já saiu.

**Próximo:** [11.4 · Vision Transformer](/visao/vision-transformer/)
