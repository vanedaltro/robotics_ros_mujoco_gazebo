---
title: "11.4 · YOLO moderno: os consertos, de 2015 até hoje"
description: "O seu YOLO acha o copo, mas a caixa fica frouxa. Por quê? Aqui você troca a loss, muda quem responde pelo objeto, percorre dez anos de versões e usa um pronto."
---

O YOLO do capítulo anterior achou 96% dos objetos. Quando você exigiu caixa justa, caiu para 82%. Para uma garra que vai fechar ali, faltou pouco e faltou tudo.

O que mudou de 2015 para cá foi, em boa parte, uma lista de consertos para defeitos como esse. Vamos ver três deles, um por vez. Os dois primeiros entram no nosso YOLO pequeno, e a gente mede o resultado. Depois a história das versões vira uma tabela que você entende, e você usa um pronto com as suas fotos.

**Antes de começar:** o [YOLO por dentro](/visao/yolo/), com `mesa.py` e `mini_yolo.py` salvos, e a [entropia cruzada](/rl/redes-neurais/).

## Duas palavrinhas antes: logit e softmax

O YOLO de 2015 respondia as notas direto. Os modernos respondem um número solto, de qualquer tamanho, chamado **logit**. Depois uma função o transforma em algo entre 0 e 1. Há duas, e elas respondem perguntas diferentes:

- **Sigmoide**, uma por vez: "é copo, sim ou não?". Logit 0 dá 0,5; logit 2 dá 0,88; logit −2 dá 0,12.
- **Softmax**, todas juntas: "qual destas é?". Faz a exponencial de cada logit e divide pela soma, e o total dá 1. Logits 2 e 0 dão $e^2/(e^2+1)=0{,}88$ e $0{,}12$.

## Conserto 1: cobrar a IoU

A nota da prova é a IoU. Por que não usar $1-\text{IoU}$ como loss?

O arquivo deste capítulo se chama `moderna.py`. Este é o primeiro pedaço. Ele lê a saída da rede nova e calcula a CIoU, que já explico:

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
```

Repare no `abrir`. A caixa agora é dita por quatro distâncias, do centro da célula até cada borda, e a confiança separada sumiu. Sobraram 6 números por célula.

Agora o teste. Solte uma caixa no lugar errado e deixe o gradiente levar até a certa:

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

Encostando, as três funcionam. Longe, com $1-\text{IoU}$, a caixa **não sai do lugar**. A IoU de duas caixas separadas é zero, e continua zero se você mexer um pouquinho. Terreno plano, sem ladeira para descer.

O conserto do conserto se chama **CIoU** e soma dois castigos:

$$
L_\text{caixa}=1-\text{IoU}+\underbrace{\frac{d^2}{c^2}}_{\text{centros longe}}+\underbrace{\alpha v}_{\text{formato diferente}}
$$

- $d$ é a distância entre os centros, e $c$ é a diagonal do menor retângulo que cobre as duas caixas. Longe, esse termo puxa.
- $v$ compara as proporções das duas (aqui ele não é a linha do pixel). O peso $\alpha=v/(1-\text{IoU}+v)$ cresce quando as caixas já se encaixam bem.

Agora há ladeira em qualquer lugar.

<cena-3d nome="loss-da-caixa"></cena-3d>

Repare na curva embaixo da cena. Loss boa é a que tem inclinação onde a rede está errada.

## Conserto 2: quem responde pelo objeto?

Sobra uma decisão, e ela mudou mais que a loss ao longo dos anos: **quais células são cobradas** por cada objeto.

No YOLOv1, uma: a do centro. Mas a vizinha também está em cima do copo e enxerga quase a mesma coisa. Mandar a vizinha dizer "aqui não há nada" é desperdiçar aluno bom.

A regra moderna deixa a rede ajudar a escolher. Entre as células com o centro dentro do objeto, dê a cada uma uma nota de acordo:

$$
\text{acordo}=\text{nota da classe}^{\,0{,}5}\times\text{IoU}^{\,6}
$$

Ganham as que têm tipo certo **e** caixa boa. O expoente 6 faz a caixa pesar muito mais. Compare duas células:

| | Nota do tipo | IoU | Acordo |
| --- | --- | --- | --- |
| A | 0,9 | 0,6 | $0{,}949\times0{,}047=0{,}044$ |
| B | 0,4 | 0,8 | $0{,}632\times0{,}262=0{,}166$ |

Ganha B, com folga, mesmo menos segura do tipo. O YOLOv8 fica com as 10 melhores; na nossa grade pequena, 4 bastam. Cole embaixo, no mesmo arquivo:

```python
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
```

O que cada célula escolhida deve responder? A nota do tipo não é mais 1: é o quanto a caixa dela está boa. Assim uma nota só diz as duas coisas, "é copo" e "a caixa presta". Foi por isso que a confiança pôde sumir.

A loss, na versão mais enxuta: $0{,}5\times$ entropia cruzada no tipo mais $7{,}5\times$ CIoU na caixa. Os dois pesos são os que o código da Ultralytics usa por padrão. O último pedaço do arquivo traz a loss, o treino e a prova:

```python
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

## Conserto 3: a borda que não tem certeza

Onde termina um copo borrado? Uma distância só não consegue dizer "uns 6, talvez 7".

O YOLOv8 deixa a rede dizer. Cada borda ganha 16 notas, uma para cada distância de 0 a 15. A softmax as transforma em chances, e a resposta é a média ponderada. A **DFL** é a loss que cobra essas chances: ela quer tudo nos dois números vizinhos da distância certa. Se a certa é 6,3, o 6 deve levar 70% e o 7, 30%.

Mexa no borrão e no centro do palpite. Depois experimente as duas bordas:

<cena-3d nome="borda-em-notas"></cena-3d>

A mesma conta em código:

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

## Usando um pronto

Os dois blocos daqui são os únicos do capítulo que eu não rodei, porque baixam pesos da internet. Seguem a documentação do YOLO26:

```python
from ultralytics import YOLO

rede = YOLO("yolo26n.pt")                    # o menor da família
for caixa in rede("mesa.jpg")[0].boxes:
    print(rede.names[int(caixa.cls)], float(caixa.conf), caixa.xyxy[0].tolist())
```

Para a sua peça, comece dos pesos prontos e treine com o [dataset que você montou](/visao/yolo/#o-que-você-entrega-para-ela-aprender):

```python
rede.train(data="minha_mesa/dados.yaml", epochs=100, imgsz=640)
```

As primeiras camadas já sabem achar borda e canto. O que falta aprender é o seu objeto. Leia a licença antes de pôr em produto: a do pacote é AGPL-3.0, que traz obrigações para quem distribui.

**Quando algo der errado, pergunte à loss.** O treino mostra as partes separadas:

- *A de classe não cai:* rótulo trocado, ou dois tipos parecidos demais.
- *A de caixa não cai:* caixas marcadas com desleixo. A rede não acerta mais que o professor.
- *As duas caem no treino e sobem na validação:* decorou. Mais fotos, mais variadas.
- *Tudo baixo, e o parafuso some:* ele tem 5 pixels na foto que entra na rede. Aumente a resolução ou aproxime a câmera.

## Onde isso falha

- **Objeto menor que a célula.** Se o centro de nenhuma célula cai dentro dele, a regra do acordo deixa o objeto sem ninguém para responder. É preciso uma exceção, ou uma grade mais fina.
- **Um treino só de cada.** Diferenças de dois ou três pontos podem ser sorte da semente.
- **Ainda é caixa.** Nenhum conserto daqui diz o ângulo da peça.
- **A tabela envelhece.** As ideias duram mais que os números de versão.

## Experimento

No `moderna.py`, treine com 2 e com 8 células por objeto: `python moderna.py 2 8`. Antes de rodar, preveja a precisão sem NMS em cada caso.

<details>

<summary>O que aconteceu aqui</summary>

| Células | Sem NMS | Com NMS |
|---|---|---|
| 1 | 94,7% | 98,9% |
| 2 | 70,7% | 98,4% |
| 4 | 57,3% | 97,3% |
| 8 | 54,5% | 97,7% |

A tabela mostra a precisão. Quanto mais células você treina para responder pelo mesmo objeto, mais respostas repetidas elas dão. Só com uma dá para pensar em aposentar a NMS.

</details>

## Treino rápido

1. Duas caixas separadas. Quanto vale a IoU? E o gradiente dela?
2. Logit 0 na sigmoide. Que chance é essa?
3. Quem tira caixa repetida em um YOLO sem NMS?
4. A distância certa de uma borda é 9,8. Que chances a DFL quer no 9 e no 10?
5. Número de versão maior quer dizer rede melhor para você?

<details>
<summary>Respostas do treino</summary>

1. Zero, e zero: por isso a CIoU
2. 0,5
3. Ninguém: a rede foi treinada para só uma célula responder
4. 20% no 9 e 80% no 10
5. Não. São grupos diferentes, e a nota que vale é a das suas fotos

</details>

## Exercícios

**1.** Calcule a CIoU de dois quadrados de lado 10, um deslocado 10 para o lado (encostados).

<details>
<summary>Resposta 1</summary>

A IoU é 0. Os centros estão a $d=10$. O retângulo que cobre os dois tem 20 × 10, e $c^2=500$. O formato é igual, então $v=0$. CIoU $=0-100/500=-0{,}2$, e a loss vale 1,2. A CIoU pode ser negativa, e é isso que dá a ladeira.

</details>

**2.** Uma borda tem 50% de chance na distância 4 e 50% na 5. A distância certa é 4,5. Quanto vale a DFL? Dá para baixar mais?

<details>
<summary>Resposta 2</summary>

$-0{,}5\ln0{,}5-0{,}5\ln0{,}5=0{,}69$. Não dá: esse é o mínimo quando a distância cai bem no meio. A DFL não chega a zero, e o que importa é o quanto ela está acima do mínimo.

</details>

**3.** Por que a v3 usa um "sim ou não" para cada classe em vez de escolher uma entre todas?

<details>
<summary>Resposta 3</summary>

Porque um objeto pode ter dois nomes ao mesmo tempo, como "pessoa" e "mulher". Escolher uma só obriga as notas a brigar entre si. Com um "sim ou não" por classe, cada pergunta é respondida sozinha.

</details>

**4.** No acordo, troque o expoente 6 por 1. Quem ganha agora entre A e B? O que isso faria com as caixas?

<details>
<summary>Resposta 4</summary>

A: $0{,}949\times0{,}6=0{,}57$. B: $0{,}632\times0{,}8=0{,}51$. Agora ganha A, a de caixa pior. A rede passaria a ensinar com células seguras do tipo e frouxas na caixa, que é o defeito que queríamos consertar.

</details>

## Para ir mais fundo

- Redmon e Farhadi, [YOLO9000](https://arxiv.org/abs/1612.08242) e [YOLOv3](https://arxiv.org/abs/1804.02767). O segundo é curto e engraçado.
- [YOLOv4](https://arxiv.org/abs/2004.10934), [YOLOX](https://arxiv.org/abs/2107.08430), [YOLOv10](https://arxiv.org/abs/2405.14458) e [YOLOv12](https://arxiv.org/abs/2502.12524).
- [Documentação do YOLO26](https://docs.ultralytics.com/models/yolo26/) e a [página do YOLO27](https://docs.ultralytics.com/models/yolo27/), que diz o que já saiu.

**Próximo:** [11.5 · Vision Transformer](/visao/vision-transformer/)
