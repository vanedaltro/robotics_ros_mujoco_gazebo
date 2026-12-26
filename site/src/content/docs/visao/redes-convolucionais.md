---
title: "11.2 · Achar o objeto: redes convolucionais"
description: "Você olha para a bancada e vê um copo. O robô olha e vê 4.096 números. Em qual deles está o copo?"
---

Você olha para a bancada e vê um copo. O robô olha e vê 4.096 números. Em qual deles está o copo?

Em nenhum sozinho. O copo está no **desenho** que os números formam juntos: uma borda clara, redonda, com um miolo escuro. Neste capítulo você faz um programa que aprende esse desenho com exemplos, devolve "copo, no pixel (17, 20), 93% de confiança" e entrega o pixel para a conta do capítulo anterior virar centímetros.

E depois a gente apaga a luz da sala e vê a rede ficar cega.

**Antes de começar:** [Câmera](/visao/camera/), [Redes neurais do zero](/rl/redes-neurais/), que apresenta perda, retropropagação e PyTorch, e [Estatística](/matematica/estatistica/).

## Por que não basta "o que for claro é objeto"?

Vamos inventar uma bancada para ter fotos à vontade, com a resposta certa junto. Cada foto tem 64 × 64 pixels em tons de cinza, de 0 (preto) a 1 (branco), com três objetos sorteados entre copos e caixas. Há também uma caneta, que não é nem um nem outro e está ali para atrapalhar. Salve como `bancada.py`:

```python
"""Fotos inventadas de uma bancada vista de cima: copos, caixas e uma caneta para confundir."""
import numpy as np

LADO = 64                                                   # a foto tem 64 x 64 pixels
V, U = np.mgrid[0:LADO, 0:LADO] + 0.5                       # linha e coluna do centro de cada pixel

def pintar(foto, distancia, tom):
    """Pinta onde a distância até a borda é negativa, com a borda suavizada."""
    dentro = np.clip(0.5 - distancia, 0, 1)
    return foto * (1 - dentro) + tom * dentro

def retangulo(u, v, a, b, giro):
    x = (U - u) * np.cos(giro) + (V - v) * np.sin(giro)
    y = -(U - u) * np.sin(giro) + (V - v) * np.cos(giro)
    return np.maximum(abs(x) - a, abs(y) - b)

def fotografar(rng, luz=(1.0, 1.0), sombra=0.0):
    """Devolve a foto e a lista de objetos: (classe, u, v), com 0 = copo e 1 = caixa."""
    foto = np.full((LADO, LADO), rng.uniform(0.2, 0.35))
    foto = pintar(foto, retangulo(*rng.uniform(8, 56, 2), 14, 1.2, rng.uniform(0, np.pi)), rng.uniform(0.6, 0.9))
    objetos = []
    while len(objetos) < 3:
        u, v = rng.uniform(9, 55, 2)
        if any(np.hypot(u - a, v - b) < 18 for _, a, b in objetos):
            continue
        classe, tamanho, tom = int(rng.integers(2)), rng.uniform(5, 7.5), rng.uniform(0.6, 0.9)
        if classe == 0:                                     # copo: borda clara e boca escura
            raio = np.hypot(U - u, V - v)
            foto = pintar(pintar(foto, raio - tamanho, tom), raio - tamanho + 2.5, 0.35 * tom)
        else:
            foto = pintar(foto, retangulo(u, v, tamanho, 0.8 * tamanho, rng.uniform(0, np.pi)), tom)
        objetos.append((classe, u, v))
    direcao = rng.uniform(0, 2 * np.pi)
    rampa = ((U - 32) * np.cos(direcao) + (V - 32) * np.sin(direcao)) / 32
    foto = foto * rng.uniform(*luz) * (1 + sombra * rng.uniform(0, 1) * rampa)
    return np.clip(foto + rng.normal(0, 0.02, foto.shape), 0, 1).astype(np.float32), objetos
```

Primeira tentativa: "passou de 0,45, é objeto". Mesma bancada, duas luzes:

```python
import numpy as np
from bancada import fotografar

for nome, luz in (("de dia", 1.0), ("no fim da tarde", 0.4)):
    foto, objetos = fotografar(np.random.default_rng(4), luz=(luz, luz))
    print(f"{nome}: {np.mean(foto > 0.45):.0%} dos pixels passam de 0,45   valores de {foto.min():.2f} a {foto.max():.2f}")
```

```text
de dia: 10% dos pixels passam de 0,45   valores de 0.23 a 0.94
no fim da tarde: 0% dos pixels passam de 0,45   valores de 0.04 a 0.40
```

De dia, sobram os objetos (e a caneta, que também é clara). No fim da tarde, nenhum pixel passa, e a bancada fica "vazia". E, mesmo quando funciona, a regra não diferencia copo de caixa. O valor do pixel não serve. O que serve é a **diferença entre vizinhos**.

## Um filtro que passeia

Pegue uma tabelinha de 3 × 3, encoste num pedaço da foto, multiplique número por número e some. Depois ande um pixel e repita. Isso é uma **convolução**, e a tabelinha é o **filtro**.

**Na mão.** O filtro abaixo faz "direita menos esquerda". Encostado numa borda, com 0,2 de um lado e 0,8 do outro:

$$
\begin{bmatrix}-1&0&1\\-1&0&1\\-1&0&1\end{bmatrix}
\quad\text{sobre}\quad
\begin{bmatrix}0{,}2&0{,}2&0{,}8\\0{,}2&0{,}2&0{,}8\\0{,}2&0{,}2&0{,}8\end{bmatrix}
\;\longrightarrow\;3\times(0{,}8-0{,}2)=1{,}8
$$

Num pedaço liso, os dois lados são iguais e a soma dá zero. O filtro só fala quando há borda.

```python
import numpy as np

def filtrar(foto, filtro):
    """Encosta o filtro em cada lugar, multiplica número por número e soma."""
    k = len(filtro)
    linhas, colunas = foto.shape[0] - k + 1, foto.shape[1] - k + 1
    return np.array([[np.sum(foto[i:i + k, j:j + k] * filtro) for j in range(colunas)] for i in range(linhas)])

borda = np.array([[-1, 0, 1]] * 3)                          # direita menos esquerda

foto = np.full((5, 8), 0.2)
foto[:, 4:] = 0.8                                           # escuro à esquerda, claro à direita
print(filtrar(foto, borda)[0].round(2))
print("metade da luz:", filtrar(0.5 * foto, borda)[0].round(2))
print("borda 1 pixel para a esquerda:", filtrar(np.roll(foto, -1, axis=1)[:, :7], borda)[0].round(2))
```

```text
[0.  0.  1.8 1.8 0.  0. ]
metade da luz: [0.  0.  0.9 0.9 0.  0. ]
borda 1 pixel para a esquerda: [0.  1.8 1.8 0.  0. ]
```

Duas coisas para notar. Com metade da luz, a resposta cai pela metade, mas continua **no mesmo lugar**. E, se a borda anda um pixel, a resposta anda junto. O filtro não precisa aprender o copo de novo em cada canto da mesa.

<cena-3d nome="filtro-passeia"></cena-3d>

(Nos livros de matemática, a convolução vira o filtro de cabeça para baixo antes de somar. As bibliotecas de redes não viram, e como o filtro é aprendido, tanto faz.)

## Quem escolhe os números do filtro?

Você não. Os nove números são **pesos**, e a rede acha os melhores pela descida do gradiente, igual a antes. Uma **camada convolucional** tem vários filtros, cada um produzindo o seu mapa. Depois de cada camada vem uma ativação. Aqui usamos a **ReLU**, que troca negativo por zero.

A economia é enorme. Uma camada com 8 filtros de 3 × 3 tem $8\times(9+1)=80$ pesos. Ligar cada pixel a cada saída, como na rede do pêndulo, pediria $4096\times(8\times4096)\approx134$ milhões.

Mas um filtro de 3 × 3 enxerga só 3 pixels de largura, e um copo tem uns 13. A saída é empilhar. A segunda camada olha para vizinhos que já olharam para vizinhos, e a janela cresce. Para crescer mais depressa, algumas camadas andam de dois em dois pixels, o **passo 2**, e o mapa fica com metade do tamanho:

<cena-3d nome="campo-de-visao"></cena-3d>

O pedaço da foto que influencia uma casa da saída é o **campo de visão** daquela casa. Se ele for menor que o objeto, a rede vê uma borda e não sabe de quem é.

## Uma rede que aponta

A nossa rede tem cinco camadas de 3 × 3 e um campo de visão de 25 pixels. Ela recebe a foto de 64 × 64 e devolve uma grade de 16 × 16, com uma casa para cada bloco de 4 × 4 pixels. Em cada casa há quatro números:

- a confiança de que o centro de um **copo** está ali;
- a confiança de que o centro de uma **caixa** está ali;
- dois ajustes finos, em $u$ e $v$, porque o bloco tem 4 pixels e a gente quer precisão melhor que isso.

A confiança sai de uma **sigmoide**, $1/(1+e^{-x})$, que espreme qualquer número entre 0 e 1. Para treinar, desenhamos o mapa ideal, com um morrinho no centro de cada objeto, e usamos a **entropia cruzada**: ela custa $-\ln p$ quando a resposta era "sim" e a rede deu confiança $p$. Dizer 0,99 e acertar custa 0,01. Dizer 0,01 e errar feio custa 4,6.

Para ler a resposta, procure os **picos**: casas maiores que as vizinhas e acima de um limiar. Salve como `detector.py`:

```python
import numpy as np
import torch
from torch import nn
from bancada import fotografar

PASSO = 4                                                   # a saída tem uma casa a cada 4 pixels: 16 x 16

def nova_rede():
    return nn.Sequential(
        nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(),
        nn.Conv2d(8, 16, 3, stride=2, padding=1), nn.ReLU(),    # 64 -> 32
        nn.Conv2d(16, 16, 3, stride=2, padding=1), nn.ReLU(),   # 32 -> 16
        nn.Conv2d(16, 16, 3, padding=1), nn.ReLU(),
        nn.Conv2d(16, 16, 3, padding=1), nn.ReLU(),
        nn.Conv2d(16, 4, 1))                                    # copo, caixa, ajuste em u, ajuste em v

def gabarito(objetos):
    """O que a rede deveria responder para esta foto."""
    alvo, ajuste, vale = np.zeros((2, 16, 16)), np.zeros((2, 16, 16)), np.zeros((16, 16))
    linha, coluna = np.mgrid[0:16, 0:16]
    for classe, u, v in objetos:
        j, i = int(u // PASSO), int(v // PASSO)
        morro = np.exp(-((linha - i) ** 2 + (coluna - j) ** 2) / (2 * 0.7 ** 2))
        alvo[classe] = np.maximum(alvo[classe], morro)
        ajuste[:, i, j] = u / PASSO - j - 0.5, v / PASSO - i - 0.5
        vale[i, j] = 1
    return alvo, ajuste, vale

def lote(rng, quantas, **luz):
    fotos, listas = zip(*[fotografar(rng, **luz) for _ in range(quantas)])
    alvos = [torch.tensor(np.array(a), dtype=torch.float32) for a in zip(*map(gabarito, listas))]
    return torch.tensor(np.array(fotos))[:, None], alvos, listas

def treinar(semente=0, voltas=1500, **luz):
    torch.manual_seed(semente)
    rng = np.random.default_rng(semente)
    rede = nova_rede()
    otimizador = torch.optim.Adam(rede.parameters(), lr=3e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        fotos, (alvo, ajuste, vale), _ = lote(rng, 32, **luz)
        saida = rede(fotos)
        onde = nn.functional.binary_cross_entropy_with_logits(saida[:, :2], alvo, reduction="sum")
        quanto = (abs(saida[:, 2:] - ajuste) * vale[:, None]).sum()
        perda = (onde + quanto) / vale.sum()
        otimizador.zero_grad()
        perda.backward()
        otimizador.step()
        agenda.step()
    return rede

def achar(rede, fotos, limiar=0.5):
    """Para cada foto, a lista de (classe, u, v, confiança)."""
    with torch.no_grad():
        saida = rede(fotos)
        mapa = torch.sigmoid(saida[:, :2])
        pico = (mapa == nn.functional.max_pool2d(mapa, 3, stride=1, padding=1)) & (mapa > limiar)
    achados = [[] for _ in fotos]
    for n, classe, i, j in pico.nonzero().tolist():
        du, dv = saida[n, 2:, i, j].tolist()
        achados[n].append((classe, PASSO * (j + 0.5 + du), PASSO * (i + 0.5 + dv), mapa[n, classe, i, j].item()))
    return achados

def corrigir(achados, listas, perto=3.0):
    """Conta acertos, alarmes falsos, objetos perdidos e guarda os erros de posição, em pixels."""
    acertos, alarmes, perdidos, erros = 0, 0, 0, []
    for vistos, verdade in zip(achados, listas):
        faltam = list(verdade)
        for classe, u, v, _ in sorted(vistos, key=lambda a: -a[3]):
            certos = [o for o in faltam if o[0] == classe and np.hypot(o[1] - u, o[2] - v) < perto]
            if certos:
                faltam.remove(certos[0])
                erros.append(np.hypot(certos[0][1] - u, certos[0][2] - v))
                acertos += 1
            else:
                alarmes += 1
        perdidos += len(faltam)
    return acertos, alarmes, perdidos, np.array(erros)
```

## Funcionou?

Treine com 48 mil fotos inventadas na hora e teste em 500 que a rede nunca viu. No meu computador levou uns dois minutos, sem placa de vídeo.

```python
import numpy as np
import torch
from detector import achar, corrigir, lote, nova_rede, treinar

print("pesos na rede:", sum(p.numel() for p in nova_rede().parameters()))
rede = treinar()                                            # luz sempre igual
torch.save(rede.state_dict(), "luz_fixa.pt")

fotos, _, listas = lote(np.random.default_rng(1000), 500)   # fotos que ela nunca viu
for limiar in (0.1, 0.3, 0.5, 0.7, 0.9):
    acertos, alarmes, perdidos, erros = corrigir(achar(rede, fotos, limiar), listas)
    print(f"limiar {limiar}   precisão {acertos / (acertos + alarmes):6.1%}   cobertura {acertos / (acertos + perdidos):6.1%}   "
          f"erro típico {np.median(erros):.2f} px")
```

```text
pesos na rede: 8276
limiar 0.1   precisão  91.9%   cobertura  99.6%   erro típico 0.21 px
limiar 0.3   precisão  98.7%   cobertura  99.1%   erro típico 0.21 px
limiar 0.5   precisão  99.4%   cobertura  95.7%   erro típico 0.20 px
limiar 0.7   precisão  99.8%   cobertura  80.9%   erro típico 0.19 px
limiar 0.9   precisão 100.0%   cobertura  36.2%   erro típico 0.17 px
```

Duas notas, porque há dois jeitos de errar:

- **Precisão:** do que ela apontou, quanto era verdade? Cai com alarme falso.
- **Cobertura** (*recall*): do que existia, quanto ela achou? Cai com objeto perdido.

O **limiar** troca uma pela outra. Baixo, a rede aponta tudo e às vezes inventa. Alto, só fala quando tem certeza e deixa objeto para trás. Não existe limiar certo sem saber o que custa mais. Para um braço que pega e confere, perder um objeto só atrasa. Para um robô que freia ao ver gente, perder é inaceitável.

E olhe o erro de posição: 0,2 pixel, bem menor que o bloco de 4. É o ajuste fino trabalhando.

## Apague a luz

Agora a prova que importa. Mesma bancada, só muda a iluminação. Ao lado, uma segunda rede, igualzinha, treinada com uma luz sorteada para cada foto:

```python
import numpy as np
import torch
from detector import achar, corrigir, lote, nova_rede, treinar

fixa = nova_rede()
fixa.load_state_dict(torch.load("luz_fixa.pt"))
variada = treinar(luz=(0.3, 1.2), sombra=0.5)               # cada foto com uma luz
torch.save(variada.state_dict(), "luz_variada.pt")

for nome, luz in (("luz do treino", dict(luz=(1, 1))), ("fim da tarde", dict(luz=(0.4, 0.4))), ("abajur de lado", dict(luz=(0.8, 0.8), sombra=0.6))):
    fotos, _, listas = lote(np.random.default_rng(2000), 500, **luz)
    print(nome)
    for qual, rede in (("luz fixa", fixa), ("luz variada", variada)):
        acertos, alarmes, perdidos, _ = corrigir(achar(rede, fotos), listas)
        print(f"  treinada com {qual:11}   precisão {acertos / max(1, acertos + alarmes):6.1%}   cobertura {acertos / (acertos + perdidos):6.1%}")
```

```text
luz do treino
  treinada com luz fixa      precisão  99.6%   cobertura  94.6%
  treinada com luz variada   precisão  99.5%   cobertura  96.8%
fim da tarde
  treinada com luz fixa      precisão   0.0%   cobertura   0.0%
  treinada com luz variada   precisão  99.8%   cobertura  81.5%
abajur de lado
  treinada com luz fixa      precisão  97.8%   cobertura  54.3%
  treinada com luz variada   precisão  99.9%   cobertura  92.0%
```

A rede que tirava 95% foi a **zero** no fim da tarde. Não caiu um pouco: não achou nenhum dos 1.500 objetos. E ela não avisa. Devolve uma lista vazia, com a mesma cara de "a mesa está limpa".

A segunda rede viu luz de todo tipo no treino e continua trabalhando. É o mesmo truque do [sorteio de domínio](/rl/sim-to-real/), agora com a luz no lugar da massa e do atrito.

As duas redes estão aqui, com os pesos que o programa treinou:

<cena-3d nome="detector-ao-vivo"></cena-3d>

Dá para salvar a primeira sem treinar de novo? Em parte. Multiplique cada foto nova para que o brilho médio fique igual ao do treino:

```python
import numpy as np
import torch
from detector import achar, corrigir, lote, nova_rede

fixa = nova_rede()
fixa.load_state_dict(torch.load("luz_fixa.pt"))
CLARO = lote(np.random.default_rng(3000), 500)[0].mean()    # brilho médio das fotos do treino

for nome, luz in (("fim da tarde", dict(luz=(0.4, 0.4))), ("abajur de lado", dict(luz=(0.8, 0.8), sombra=0.6))):
    fotos, _, listas = lote(np.random.default_rng(2000), 500, **luz)
    fotos = fotos * CLARO / fotos.mean(dim=(2, 3), keepdim=True)
    acertos, alarmes, perdidos, _ = corrigir(achar(fixa, fotos), listas)
    print(f"{nome}, com o brilho acertado: precisão {acertos / (acertos + alarmes):.1%}   cobertura {acertos / (acertos + perdidos):.1%}")
```

```text
fim da tarde, com o brilho acertado: precisão 99.4%   cobertura 88.9%
abajur de lado, com o brilho acertado: precisão 97.4%   cobertura 80.7%
```

Uma linha de código tirou a rede do zero. Mas quem viu luz variada ainda ganha com o abajur de lado, porque um número só não conserta uma sombra que muda ao longo da mesa. Use os dois.

## E as redes que a gente baixa pronta?

A nossa aponta o centro. Detectores conhecidos, como os da família YOLO, devolvem um **retângulo** em volta do objeto. Para saber se um retângulo acertou, usa-se a **IoU**: a área em comum dividida pela área total coberta pelos dois.

**Na mão.** Dois quadrados de 20 pixels, um deslocado 5 para o lado. Em comum: $15\times20=300$. No total: $400+400-300=500$. A IoU é 0,6. Iguais dariam 1; separados, 0.

A mesma conta resolve outro problema. Muitos detectores apontam o mesmo copo várias vezes, com retângulos quase iguais. A **supressão de não máximos** fica com o mais confiante e descarta quem se sobrepõe demais a ele:

```python
def iou(a, b):
    """Caixas como (esquerda, topo, direita, base), em pixels."""
    largura = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    altura = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    comum = largura * altura
    area = lambda c: (c[2] - c[0]) * (c[3] - c[1])
    return comum / (area(a) + area(b) - comum)

def sem_repetir(caixas, limite=0.5):
    """Fica com a mais confiante e descarta quem se sobrepõe demais a ela."""
    ficam = []
    for confianca, caixa in sorted(caixas, reverse=True):
        if all(iou(caixa, outra) < limite for _, outra in ficam):
            ficam.append((confianca, caixa))
    return ficam

print("deslocada 5 px:", round(iou((0, 0, 20, 20), (5, 0, 25, 20)), 2))
vistas = [(0.92, (100, 80, 160, 150)), (0.85, (104, 78, 163, 149)), (0.40, (96, 90, 150, 155)), (0.77, (300, 200, 350, 260))]
for confianca, caixa in sem_repetir(vistas):
    print(confianca, caixa)
```

```text
deslocada 5 px: 0.6
0.92 (100, 80, 160, 150)
0.77 (300, 200, 350, 260)
```

Os três primeiros eram o mesmo copo. Sobrou um. Na nossa rede, quem faz esse papel é a busca de picos.

Para objetos de verdade, não comece do zero. Pegue uma rede já treinada com muitas fotos e ajuste só um pouco com as suas, a **transferência de aprendizado**. As primeiras camadas já sabem achar bordas e texturas. Com algumas centenas de fotos marcadas da **sua** bancada, na **sua** luz, costuma dar para começar.

## Do pixel ao braço

Falta juntar com o capítulo anterior: endireite o pixel, faça o raio e corte a mesa.

Cuidado com o que a rede aponta. Vista de cima, ela marca o centro da **boca** do copo, que está mais alta que a mesa. Use a altura da boca no plano da conta, ou a garra vai para o lugar errado.

E não acredite em uma foto só. Exija que o objeto apareça em três fotos seguidas, perto do mesmo lugar, antes de mexer o braço. Um alarme falso raramente se repete no mesmo ponto; o copo, sim.

## Onde isso falha

- **O que ela nunca viu.** Uma tigela vira copo, caixa ou nada. A rede não tem a opção "não sei o que é isso".
- **Confiança não é probabilidade.** "0,93" não quer dizer que acerta 93% das vezes. Para saber, conte os acertos em fotos separadas.
- **Teste parecido demais com o treino.** Vinte fotos do mesmo vídeo são quase a mesma foto. Separe por dia, por bancada ou por câmera, não por sorteio.
- **Objetos encostados ou cobertos.** As nossas fotos nunca têm um copo na frente do outro. As da sua bancada têm.
- **Foto inventada não é foto.** Tudo aqui foi treinado e testado em desenho. A bancada real tem reflexo, borrão e textura que o programa não desenhou.

## Experimento

Tire a segunda camada com passo 2, trocando por passo 1, e ajuste a grade para 32 × 32. O campo de visão diminui para quantos pixels? Preveja o que acontece com a confusão entre copo e caixa, e treine.

<details>

<summary>O que aconteceu aqui</summary>

Para 17 pixels; eram 25. A confusão que eu esperava não veio: em 1.500 objetos, a rede não trocou nenhum copo por caixa, nem antes nem depois. O maior copo tem 15 pixels e ainda cabe em 17.

A posição melhorou um pouco, de 0,20 para 0,17 px. A cobertura com limiar 0,5 caiu de 95,7% para 92,6%.

</details>

## Treino rápido

1. Filtro "direita menos esquerda" num pedaço em que tudo vale 0,7. Resposta?
2. Quantos pesos tem uma camada de 16 filtros de 3 × 3 que recebe 8 mapas?
3. Uma foto de 64 passa por três camadas com passo 2. Que tamanho sai?
4. De 50 apontados, 45 estão certos. Existiam 60 objetos. Precisão e cobertura?
5. IoU de dois quadrados de lado 10, um deslocado 5 para o lado
6. Quanto custa, na entropia cruzada, dar confiança 0,5 a um copo que existe?

<details>
<summary>Respostas do treino</summary>

1. Zero
2. $16\times(8\times9+1)=1168$
3. $64\to32\to16\to8$
4. $45/50=90\%$ e $45/60=75\%$
5. $50/150\approx0{,}33$
6. $-\ln0{,}5\approx0{,}69$

</details>

## Exercícios

**1.** Mostre que somar uma constante a todos os pixels não muda a resposta do filtro de borda. E multiplicar todos por 0,4?

<details>
<summary>Resposta 1</summary>

Os pesos somam zero, então a constante $c$ entra como $c\times0=0$. Multiplicar por 0,4 multiplica a resposta por 0,4. A borda continua lá, mais fraca. Como a rede tem vieses e limiares fixos, treinados com a luz cheia, uma resposta fraca pode não passar. Foi isso que cegou a primeira rede.

</details>

**2.** Calcule o campo de visão da nossa rede, camada por camada.

<details>
<summary>Resposta 2</summary>

Cada camada de 3 × 3 soma 2 vezes a distância, em pixels, entre casas vizinhas da camada de baixo. Essa distância começa em 1 e dobra depois de cada passo 2. Fica $1+2=3$, $3+2=5$, $5+2\times2=9$, $9+2\times4=17$ e $17+2\times4=25$.

</details>

**3.** Um detector tem precisão de 99% por objeto apontado. O robô faz 2.000 coletas por dia. Quantas vezes ele vai buscar algo que não existe?

<details>
<summary>Resposta 3</summary>

Se cada coleta sai de um objeto apontado, umas 20 por dia. É por isso que se confere em várias fotos e com a própria garra: fechou no vazio, tente de novo.

</details>

**4.** Uma equipe testou o detector em 40 fotos e não viu nenhum alarme falso. O que dá para afirmar?

<details>
<summary>Resposta 4</summary>

Pela [regra dos três](/matematica/estatistica/), a taxa de fotos com alarme pode chegar a $3/40=7{,}5\%$, com 95% de confiança, se as fotos forem independentes. É pouco teste para deixar o robô sozinho.

</details>

**5.** Por que a rede precisa dos dois ajustes finos? Qual seria o erro médio, em cada eixo, sem eles?

<details>
<summary>Resposta 5</summary>

Sem eles, a melhor resposta é o centro do bloco. O objeto cai em qualquer ponto dos 4 pixels, então o erro em cada eixo vai de 0 a 2, com média de 1 pixel. Com a câmera do capítulo anterior, em que um pixel vale 2 mm, seriam 2 mm por eixo.

</details>

**Próximo:** [11.3 · YOLO por dentro: da foto à caixa](/visao/yolo/)
