---
title: "11.5 · Vision Transformer: quando a foto vira uma conversa"
description: "Três objetos na mesa, dois iguais e um diferente. Uma criança aponta na hora. A nossa CNN acerta 32%, que é chutar. O que falta nela?"
---

Três objetos na mesa, dois iguais e um diferente. Uma criança aponta o diferente na hora. A nossa CNN, que acha copo e caixa com 96% de cobertura, acerta 32%. É o mesmo que chutar.

Ela sabe o que é cada coisa. O que ela não faz é **comparar** uma ponta da mesa com a outra. O Vision Transformer, ou ViT, nasceu para isso: cada pedaço da foto pode perguntar qualquer coisa para qualquer outro pedaço.

Neste capítulo você corta uma foto em fichas, faz uma atenção na mão, programa um ViT inteiro e põe ele para brigar com a CNN. Já aviso: ele ganha uma e perde outra.

**Antes de começar:** o [mini-YOLO](/visao/yolo/), que vamos reaproveitar, [matrizes](/matematica/matrizes/) e produto escalar, de [vetores](/matematica/vetores/).

## O que a CNN não enxerga

Na CNN, a informação anda de vizinho em vizinho. A última camada da nossa vê 49 × 49 pixels, em uma foto de 64. Parece quase tudo, mas uma célula no canto não vê o canto oposto. E mesmo o que está na beirada do campo chega fraco, depois de passar por seis camadas.

Convolução é telefone sem fio. Atenção é ligar direto.

## A foto vira uma fila de fichas

O transformer foi inventado para texto: uma fila de palavras, cada uma transformada em uma lista de números. Para usar com foto, basta fabricar "palavras". Corte a foto em pedaços e desenrole cada um:

$$
\text{número de fichas}=\frac{\text{largura}\times\text{altura}}{\text{lado}^2}
$$

**Na mão.** Foto de 64 × 64 com pedaços de 8: $4096/64=64$ fichas. O ViT original usava 224 × 224 com pedaços de 16: $196$ fichas. Daí o título do artigo de 2020, "uma imagem vale 16 × 16 palavras".

<cena-3d nome="foto-vira-fichas"></cena-3d>

Cada pedaço tem 64 pixels. Uma multiplicação por matriz troca esses 64 por 32 números, a **ficha**. A mesma matriz para todos os pedaços.

### Falta o endereço

A fila tem um problema: para a atenção, ordem não existe. Embaralhe as fichas e saem as mesmas respostas, embaralhadas. A rede não saberia se o copo está em cima ou embaixo. Confira (este bloco usa o `mini_vit.py`, que você salva em [Monte o seu](#monte-o-seu); pode só ler agora e rodar depois):

```python
import torch
from mini_vit import MiniViT

torch.manual_seed(0)
rede = MiniViT()
fichas, ordem = torch.randn(1, 64, 32), torch.randperm(64)

def passar(x, com_lugar):
    return rede.blocos(x + rede.lugar if com_lugar else x)

for com_lugar in (False, True):
    diferenca = passar(fichas[:, ordem], com_lugar) - passar(fichas, com_lugar)[:, ordem]
    print(f"com endereço: {com_lugar!s:5}   maior diferença ao embaralhar as fichas: {diferenca.abs().max():.6f}")
```

```text
com endereço: False   maior diferença ao embaralhar as fichas: 0.000000
com endereço: True    maior diferença ao embaralhar as fichas: 0.098880
```

O conserto é somar a cada ficha uma lista de números própria daquela posição, o **endereço**. Ninguém escolhe esses números: eles são aprendidos no treino, como qualquer peso.

## Atenção: pergunta, chave e valor

Aqui está o coração da coisa. Cada ficha fabrica três listas, com três matrizes aprendidas:

- **Pergunta** ($q$): o que eu estou procurando?
- **Chave** ($k$): o que eu tenho para oferecer?
- **Valor** ($v$): o que eu conto para quem se interessar?

Pense em uma feira. Você chega com uma pergunta, olha as placas das barracas, que são as chaves, e leva a mercadoria, que é o valor, das que combinam.

"Combinar" é produto escalar: setas para o mesmo lado dão número grande. Depois uma *softmax* transforma as notas em pesos que somam 1, e a resposta é a média dos valores com esses pesos:

$$
\text{Atenção}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d}}\right)V
$$

Dividir por $\sqrt d$ impede que as notas cresçam com o tamanho das listas. Sem isso, a softmax vira "tudo para um só" e o gradiente some.

```python
import numpy as np

pergunta = np.array([1.0, 0.5])                             # o que a ficha do copo procura
chaves = {"outro copo": [1.2, 0.8], "caixa": [-0.9, 0.6], "mesa vazia": [0.1, -0.2]}
valores = {"outro copo": [10, 0], "caixa": [0, 10], "mesa vazia": [0, 0]}

notas = np.array([pergunta @ np.array(c) / np.sqrt(2) for c in chaves.values()])
pesos = np.exp(notas) / np.exp(notas).sum()
for nome, nota, peso in zip(chaves, notas, pesos):
    print(f"{nome:11} nota {nota:5.2f}   peso {peso:.2f}")
print("resposta:", (pesos @ np.array(list(valores.values()))).round(2))
```

```text
outro copo  nota  1.13   peso 0.65
caixa       nota -0.42   peso 0.14
mesa vazia  nota  0.00   peso 0.21
resposta: [6.52 1.38]
```

A ficha do copo perguntou, e 65% da resposta veio do outro copo. Repare que a mesa vazia também levou 21%. Atenção não escolhe: ela **mistura**.

<cena-3d nome="atencao-na-mao"></cena-3d>

**Várias cabeças.** Uma pergunta só é pouco. A ficha se divide em 4 partes, cada uma faz a sua atenção, e no fim tudo se junta. Uma cabeça pode procurar "quem é igual a mim?", outra "o que está ao meu lado?".

**Cada um na sua.** Depois da conversa, cada ficha passa sozinha por uma rede pequena de duas camadas, a mesma para todas. Atenção junta informação; essa conta decide o que fazer com ela.

**O atalho.** Nas duas etapas, o resultado é **somado** ao que a ficha já tinha. Se a conversa não ajudou, a ficha segue como estava, e o gradiente tem um caminho direto para voltar.

![Quatro etapas do ViT: cortar a foto, virar ficha com endereço, passar por blocos de atenção e conta própria, e responder 7 números por ficha](/midia/vit-por-dentro.png)

## Monte o seu

Cabe em uma página. O truque para comparar com o YOLO: a nossa foto tem 64 pedaços e a grade tem 64 células. Então **cada ficha responde pela sua célula**, com os mesmos 7 números e a mesma loss. O ViT de classificação faz diferente: põe na fila uma ficha extra, a *class token*, que ouve todo mundo e responde pela foto inteira.

Salve como `mini_vit.py`, junto do `mesa.py` e do `mini_yolo.py`, do [YOLO por dentro](/visao/yolo/):

```python
import torch
from torch import nn
from mini_yolo import nova_rede

LADO, PEDACO, GRADE = 64, 8, 8                              # 8 x 8 pedaços de 8 x 8 pixels: 64 fichas

class Atencao(nn.Module):
    def __init__(self, d, cabecas):
        super().__init__()
        self.cabecas = cabecas
        self.qkv, self.junta = nn.Linear(d, 3 * d), nn.Linear(d, d)

    def forward(self, x):
        n, fichas, d = x.shape
        q, k, v = self.qkv(x).view(n, fichas, 3, self.cabecas, -1).permute(2, 0, 3, 1, 4)
        self.pesos = (q @ k.transpose(-1, -2) / q.shape[-1] ** 0.5).softmax(-1)      # (n, cabeças, quem olha, para onde)
        return self.junta((self.pesos @ v).transpose(1, 2).reshape(n, fichas, d))

class Bloco(nn.Module):
    def __init__(self, d, cabecas):
        super().__init__()
        self.norma1, self.atencao = nn.LayerNorm(d), Atencao(d, cabecas)
        self.norma2, self.conta = nn.LayerNorm(d), nn.Sequential(nn.Linear(d, 2 * d), nn.GELU(), nn.Linear(2 * d, d))

    def forward(self, x):
        x = x + self.atencao(self.norma1(x))                # conversa com as outras fichas
        return x + self.conta(self.norma2(x))               # pensa sozinha

class MiniViT(nn.Module):
    def __init__(self, saidas=7, d=32, blocos=2, cabecas=4):
        super().__init__()
        self.ficha = nn.Linear(PEDACO ** 2, d)
        self.lugar = nn.Parameter(0.02 * torch.randn(GRADE ** 2, d))       # um endereço aprendido para cada posição
        self.blocos = nn.Sequential(*[Bloco(d, cabecas) for _ in range(blocos)])
        self.fim = nn.Sequential(nn.LayerNorm(d), nn.Linear(d, saidas))

    def forward(self, fotos):
        n = len(fotos)
        pedacos = fotos.view(n, GRADE, PEDACO, GRADE, PEDACO).transpose(2, 3).reshape(n, GRADE ** 2, PEDACO ** 2)
        x = self.blocos(self.ficha(pedacos) + self.lugar)
        return self.fim(x).transpose(1, 2).view(n, -1, GRADE, GRADE)                  # mesmo formato da CNN

class Hibrida(nn.Module):
    """Quatro convoluções da CNN, uma rodada de atenção e a saída."""
    def __init__(self, saidas=7, d=24):
        super().__init__()
        self.olhos = nova_rede()[:8]
        self.lugar = nn.Parameter(0.02 * torch.randn(GRADE ** 2, d))
        self.bloco = Bloco(d, 4)
        self.fim = nn.Sequential(nn.LayerNorm(d), nn.Linear(d, saidas))

    def forward(self, fotos):
        x = self.olhos(fotos).flatten(2).transpose(1, 2)                              # cada célula de 8 x 8 vira uma ficha
        return self.fim(self.bloco(x + self.lugar)).transpose(1, 2).view(len(fotos), -1, GRADE, GRADE)
```

A última classe é uma **híbrida**. As quatro primeiras convoluções da CNN fazem as fichas, e uma única rodada de atenção faz a conversa. Guarde esse nome.

## O duelo

Duas tarefas, três redes, três treinos de cada:

1. **Detectar** os três objetos, como no YOLO.
2. **Achar o diferente:** apontar a célula do objeto que não tem par. Chutar um dos três dá 33%.

São 18 treinos. No meu computador, com nove ao mesmo tempo, levou uns oito minutos.

```python
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import torch
from torch import nn
from mesa import fotografar, lote
from mini_vit import Hibrida, MiniViT
from mini_yolo import abrir, achar, corrigir, nova_rede, perda_v1

REDES = {"CNN": nova_rede, "ViT": MiniViT, "híbrida": Hibrida}

def lote_diferente(rng, quantas):
    """Fotos com dois objetos de um tipo e um do outro. A resposta é a célula do que está sozinho."""
    fotos, respostas = [], []
    while len(fotos) < quantas:
        foto, objetos = fotografar(rng)
        tipos = [o[0] for o in objetos]
        sozinho = [o for o in objetos if tipos.count(o[0]) == 1]
        if len(sozinho) == 1:
            fotos.append(foto)
            respostas.append(8 * int(sozinho[0][2] // 8) + int(sozinho[0][1] // 8))
    return torch.tensor(np.array(fotos))[:, None], torch.tensor(respostas)

def treinar(tarefa, qual, semente, voltas=2500):
    torch.set_num_threads(1)
    torch.manual_seed(semente)
    detectar = tarefa == "detectar"
    juntar = lote if detectar else lote_diferente
    fotos, certas = juntar(np.random.default_rng(0), 12000)
    rede = REDES[qual](7 if detectar else 1)
    otimizador = torch.optim.Adam(rede.parameters(), lr=2e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        s = torch.randint(len(fotos), (32,))
        saida = rede(fotos[s])
        perda = sum(perda_v1(saida, certas[s]).values()) if detectar else nn.functional.cross_entropy(saida.flatten(1), certas[s])
        otimizador.zero_grad()
        perda.backward()
        otimizador.step()
        agenda.step()
    torch.save(rede.state_dict(), f"{tarefa}-{qual}-{semente}.pt")
    novas, certas = juntar(np.random.default_rng(1000), 1000)
    with torch.no_grad():
        saida = rede(novas)
    if detectar:
        caixas, confianca, classes = abrir(saida)
        return corrigir(achar(caixas, confianca[..., None] * classes), certas)[1]     # cobertura
    return (saida.flatten(1).argmax(1) == certas).float().mean().item()

if __name__ == "__main__":
    tarefas = [(t, q, s) for t in ("detectar", "o diferente") for q in REDES for s in range(3)]
    with ProcessPoolExecutor(9) as turma:
        notas = np.array(list(turma.map(treinar, *zip(*tarefas)))).reshape(2, 3, 3)
    print("três treinos de cada     pesos    detectar os 3 objetos    qual é o diferente?")
    for k, (nome, rede) in enumerate(REDES.items()):
        pesos = sum(p.numel() for p in rede(7).parameters())
        print(f"{nome:22} {pesos:7}   " + "   ".join("  ".join(f"{n:4.0%}" for n in sorted(notas[t, k])) + "     " for t in (0, 1)))
```

```text
três treinos de cada     pesos    detectar os 3 objetos    qual é o diferente?
CNN                      20527    95%   96%   97%         31%   32%   33%     
ViT                      21511    78%   81%   82%         78%   79%   79%     
híbrida                  16567    92%   92%   94%         94%   95%   95%
```

Os números de cada bloco são os três treinos, do pior para o melhor.

**Na detecção, a CNN ganha.** 96% contra 81%, com quase o mesmo número de pesos. Achar copo é assunto local, e a CNN já nasce sabendo duas coisas: vizinho importa, e copo é copo em qualquer canto da foto. O ViT tem que **aprender** isso com os exemplos.

**No diferente, a CNN chuta.** O ViT acerta 79%. Também testei uma CNN com mais cinco camadas, 46 mil pesos e campo cobrindo a foto toda: 30%. Alcançar o outro lado, no papel, não garante aprender a comparar.

**A híbrida quase não perde nada.** 92% e 95%, com menos pesos que as outras duas. Convolução para ver de perto, atenção para comparar de longe. Não é por acaso que os detectores recentes misturam os dois.

<cena-3d nome="qual-e-o-diferente"></cena-3d>

## Para onde ela olha?

A atenção deixa uma pista que a convolução não deixa: os pesos dizem quem ouviu quem. Meça em 500 fotos, sempre partindo da ficha no centro de um objeto:

```python
import numpy as np
import torch
from mesa import fotografar
from mini_vit import Hibrida, MiniViT

rng = np.random.default_rng(3000)
fotos, listas = zip(*[fotografar(rng) for _ in range(500)])
fotos = torch.tensor(np.array(fotos))[:, None]

def olhares(camada):
    """Quanto da atenção de um objeto cai nele mesmo, nos outros dois e no resto da foto."""
    pesos = camada.pesos.mean(1).numpy()                    # média das 4 cabeças: (foto, quem olha, para onde)
    conta = np.zeros(3)
    for n, objetos in enumerate(listas):
        celulas = [8 * int(o[2] // 8) + int(o[1] // 8) for o in objetos]
        for eu in celulas:
            linha = pesos[n, eu]
            outros = sum(linha[c] for c in celulas if c != eu)
            conta += [linha[eu], outros, 1 - linha[eu] - outros]
    return conta / (3 * len(listas))

print("de cada olhar...           em si   nos 2 outros   nas outras 61 fichas")
print("se olhasse por igual      " + "   ".join(f"{v:6.1%}" for v in (1 / 64, 2 / 64, 61 / 64)))
for nome, rede, arquivo in (("ViT", MiniViT(1), "o diferente-ViT-0.pt"), ("híbrida", Hibrida(1), "o diferente-híbrida-0.pt")):
    rede.load_state_dict(torch.load(arquivo))
    with torch.no_grad():
        rede(fotos)
    blocos = [b.atencao for b in rede.blocos] if nome == "ViT" else [rede.bloco.atencao]
    for k, camada in enumerate(blocos):
        print(f"{nome}, bloco {k + 1:<14}"[:26].ljust(26) + "   ".join(f"{v:6.1%}" for v in olhares(camada)))
```

```text
de cada olhar...           em si   nos 2 outros   nas outras 61 fichas
se olhasse por igual        1.6%     3.1%    95.3%
ViT, bloco 1                1.3%     2.2%    96.5%
ViT, bloco 2                8.0%    12.5%    79.5%
híbrida, bloco 1            5.0%     7.9%    87.1%
```

O primeiro bloco do ViT não procura objeto nenhum: ainda está descobrindo o que há em cada ficha. No segundo, os outros dois objetos recebem **quatro vezes** o que receberiam por acaso. Na híbrida, as fichas já chegam sabendo o que são, e um bloco basta.

<cena-3d nome="para-onde-olha"></cena-3d>

Cuidado para não ler demais. Peso de atenção mostra de onde veio informação, não **por que** a rede decidiu. E boa parte do olhar vai para mesa vazia mesmo.

## A conta que cresce

Cada ficha olha para todas. Com $n$ fichas são $n^2$ pesos por cabeça, em cada bloco:

| Foto | Pedaço | Fichas | Pesos por cabeça |
| --- | --- | --- | --- |
| 64 × 64 | 8 | 64 | 4 mil |
| 224 × 224 | 16 | 196 | 38 mil |
| 640 × 640 | 16 | 1.600 | 2,6 milhões |
| 640 × 640 | 8 | 6.400 | 41 milhões |

Dobrou a resolução, multiplicou por 16. Por isso muito modelo faz atenção só dentro de janelas, ou só no mapa pequeno do fim da rede, como a nossa híbrida.

## Fome de dados

O artigo original contou a mesma história em outra escala. Treinado só no ImageNet, com 1,3 milhão de fotos, o ViT ficava alguns pontos **abaixo** de uma CNN do mesmo tamanho. Com 303 milhões de fotos, passou na frente. A frase deles, em bom português: treino em larga escala vence o que você embute à mão.

Você não tem 303 milhões de fotos da sua bancada. Então a ordem é: pegue um ViT que **já** viu o mundo e treine só uma saída pequena em cima dele.

## De 2017 até o seu robô

| Ano | Nome | O que trouxe |
| --- | --- | --- |
| 2017 | Transformer | só atenção, para traduzir texto |
| 2020 | DETR | detecção como conjunto: a rede devolve uma lista, e cada objeto casa com uma resposta só. Sem âncora e **sem NMS** |
| 2020 | ViT | a foto cortada em fichas |
| 2020 | DeiT | ViT treinado só com o ImageNet, em um computador e menos de três dias |
| 2021 | Swin | atenção em janelas que se deslocam; o custo cresce com a área, e não com o quadrado dela |
| 2021 | MAE | esconde 75% das fichas e manda a rede adivinhar: aprende sem rótulo |
| 2023 | DINOv2 | fichas que servem para quase tudo sem treinar de novo |
| 2023 | SAM | clique em um ponto e ele recorta o objeto |
| 2023 | RT-DETR | um DETR rápido o bastante para brigar com os YOLOs |
| 2025 | YOLOv12 | atenção no centro de um YOLO |

E no robô? O **OpenVLA**, de 2024, recebe a imagem e uma frase como "ponha a maçã no prato" e devolve o movimento do braço. Os olhos dele são dois ViTs prontos, DINOv2 e SigLIP. As fichas da foto entram na mesma fila das palavras. É aí que a ideia de transformar tudo em ficha paga a conta: foto, texto e movimento viram a mesma coisa.

## Qual eu uso?

- **Achar peça na bancada, poucas fotos, placa pequena:** CNN ou YOLO. É o caso da maioria.
- **A resposta depende da cena toda**, como "a caixa que está sem tampa ao lado do copo cheio": algo com atenção.
- **Poucas fotos e muita variedade:** ViT já treinado, congelado, com uma saída pequena sua em cima.
- **Na dúvida:** o híbrido. Um YOLO recente já é um.

## Onde isso falha

- **Pedaço maior que o objeto.** Um parafuso de 5 pixels vira um cantinho de uma ficha de 16. Aumente a resolução ou diminua o pedaço, e pague a conta.
- **Mudou o tamanho da foto?** Os endereços foram aprendidos para 64 posições. Para outra grade, é preciso esticá-los.
- **Atenção não é explicação.** Um mapa bonito não prova que a rede olhou para a coisa certa.
- **O duelo é pequeno.** Fotos inventadas, 20 mil pesos, uma receita de treino só. Com oito mil voltas e o dobro dos pesos, o ViT subiu para 93% na detecção. A distância diminui quando você paga mais.

## Experimento

Na `lote_diferente`, ponha quatro objetos: três iguais e um diferente. Chutar passa a dar 25%. A híbrida, treinada com três objetos, acerta sem treinar de novo? Preveja antes.

<details>

<summary>O que aconteceu aqui</summary>

Acerta: 95% nos três treinos, o mesmo que com três objetos. A regra que ela aprendeu, "olhe os outros e veja quem não combina", não depende de quantos são. O ViT puro vai a 85%. A CNN fica em 26%, no chute.

</details>

## Treino rápido

1. Foto de 320 × 320 com pedaços de 16. Quantas fichas?
2. E quantos pesos de atenção por cabeça?
3. Três notas iguais. Quais são os pesos depois da softmax?
4. Por que embaralhar as fichas não muda nada sem o endereço?
5. Qual parte do bloco mistura fichas, e qual não mistura?
6. Ficha de 32 números e 4 cabeças. Quantos números tem cada pergunta?

<details>
<summary>Respostas do treino</summary>

1. $20\times20=400$
2. $400^2=160$ mil
3. $1/3$ para cada
4. Porque nota e média não dependem da ordem em que as fichas estão
5. A atenção mistura; a conta própria trata cada ficha sozinha
6. $32/4=8$

</details>

## Exercícios

**1.** Duas fichas, com notas 2 e 0. Calcule os pesos. O que acontece se as notas forem 20 e 0?

<details>
<summary>Resposta 1</summary>

$e^2/(e^2+1)=7{,}39/8{,}39=0{,}88$ e $0{,}12$. Com 20, o primeiro peso é 1 menos dois bilionésimos. A softmax virou um "escolha só este", e o gradiente quase some. É o que a divisão por $\sqrt d$ evita.

</details>

**2.** Os números de $q$ e $k$ são sorteados com média 0 e variância 1. Qual a variância de $q\cdot k$ com $d$ números?

<details>
<summary>Resposta 2</summary>

Cada produto $q_ik_i$ tem média 0 e variância 1. Somando $d$ independentes, a variância é $d$ e o desvio é $\sqrt d$. Dividir por $\sqrt d$ traz de volta para 1, seja qual for o tamanho da lista.

</details>

**3.** Conte os pesos da atenção do nosso ViT: ficha de 32, matriz que faz $q$, $k$ e $v$ juntos, e a matriz que junta as cabeças. Muda com o número de fichas?

<details>
<summary>Resposta 3</summary>

$32\times96+96=3168$ e $32\times32+32=1056$. Total: 4.224. Não muda com o número de fichas, nem com o de cabeças. O que cresce com as fichas é a **conta**, não os pesos.

</details>

**4.** A CNN acerta 32% no diferente. Ela aprendeu alguma coisa?

<details>
<summary>Resposta 4</summary>

Aprendeu a achar objetos. Se ela apontasse uma célula qualquer das 64, acertaria uns 2%. Com 32%, ela aponta um objeto quase sempre, mas não sabe qual dos três.

</details>

**5.** Escreva uma convolução de 3 × 3 como se fosse uma atenção. O que está fixo e o que muda?

<details>
<summary>Resposta 5</summary>

Na convolução, cada ficha ouve só as 9 vizinhas, e o peso depende da **posição** relativa: é sempre o mesmo, em qualquer foto. Na atenção, ela ouve todas, e o peso depende do **conteúdo**: muda a cada foto. A convolução pergunta "o que há à minha esquerda?". A atenção pergunta "onde está quem me interessa?".

</details>

## Para ir mais fundo

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762), o começo de tudo.
- [An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929), o ViT.
- [DETR](https://arxiv.org/abs/2005.12872) e [RT-DETR](https://arxiv.org/abs/2304.08069), detecção sem NMS.
- [Swin](https://arxiv.org/abs/2103.14030), [MAE](https://arxiv.org/abs/2111.06377), [DINOv2](https://arxiv.org/abs/2304.07193) e [SAM](https://arxiv.org/abs/2304.02643).
- [OpenVLA](https://arxiv.org/abs/2406.09246), do pixel ao movimento.

**Próximo:** [11.6 · Guiar o braço pela imagem](/visao/controle-visual/)
