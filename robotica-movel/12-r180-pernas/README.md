# Episódio 12: pernas articuladas e servos

Até aqui as pernas do R180 eram uma peça só com o corpo. Agora cada uma ganha as quatro barras do CAD e um servo no quadril, e o robô sobe e desce enquanto se equilibra.

![Três flexões completas no MuJoCo](assets/flexao.gif)

| Material | Conteúdo |
|---|---|
| [17 · Pernas](17-pernas.ipynb) | laço fechado no MuJoCo, servo, LQR programado pela altura e ensaios |
| [`quatro_barras`](verificar.py) | a mesma conta de posição em Python, C, C++, Rust e Go |

## A conta à mão

A perna é um quadrilátero: corpo (AD), braço (AB), canela (BC) e biela (DC). Dado o ângulo do servo, B é conhecido. C está à distância BC de B **e** DC de D, ou seja, no encontro de dois círculos. Há duas soluções, e o programa fica com a da montagem real. A roda E é um ponto fixo da canela.

```bash
python verificar.py   # precisa de cc, c++, go e rustc
```

São 50 execuções: dez ângulos nas cinco linguagens, comparados entre si e com as três poses do CAD.

## O que medimos na simulação

| Ensaio | Resultado |
|---|---|
| Pose da roda contra o CAD | erro abaixo de 0,001 mm |
| Soltura a ±3° | recupera, e para a cerca de 18 mm da partida |
| Três flexões de 13 mm | não cai, e as rodas não saem do chão |
| Esforço do servo | 64 de 120 mN·m supostos |

**A surpresa.** Com o LQR do [episódio 10](../10-r180-lqr-e-mpc/), a perna vibra a 35 Hz, porque o servo cede como mola e o controle alimenta a oscilação. A solução foi um LQR mais suave.

## Teoria, se faltar base

- [T13 quatro barras](../r180/teoria/T13-quatro-barras.ipynb) e [T14 a perna como mola](../r180/teoria/T14-perna-mola.ipynb)
- [Perna 2R e equilíbrio](../equilibrio/README.md), já na trilha

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 17-pernas.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

As características do servo SG90 são suposições, testadas em sete variações no caderno. Não há folga, aquecimento nem queda de bateria.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
