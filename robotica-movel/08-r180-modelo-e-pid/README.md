# Episódio 08: o R180, do modelo ao PID

O [episódio 07](../artigos/07-duas-rodas-com-pernas.md) equilibra um bípede sobre rodas genérico. A partir daqui o robô é um só, o **R180**: 316 g, 176 mm de altura, duas rodas motorizadas e medidas tiradas do CAD. Neste episódio as pernas ficam travadas.

![O R180 avança, para e volta de ré no MuJoCo](assets/avanco-e-re.gif)

## Os cadernos

| Caderno | Pergunta | O que sai dele |
|---|---|---|
| [01 · Modelo](01-modelo.ipynb) | Por que o robô cai? | equações por Newton e por Lagrange, queda e pulso de torque |
| [02 · PD](02-pd.ipynb) | Como impedir a queda? | linearização e ganhos por alocação de polos |
| [03 · PI](03-pi.ipynb) | Como ficar em pé **e** parar? | malha de velocidade em cascata |
| [04 · Yaw](04-yaw.ipynb) | Como virar sem cair? | torque diferencial com prioridade para o equilíbrio |
| [05 · Trajetória](05-trajetoria.ipynb) | Como chegar a uma pose? | malha de posição X, Y e rumo |

```mermaid
flowchart LR
  P["Posição"] --> V["PI de velocidade"] --> T["PD de inclinação"] --> S["Soma e limite"]
  Y["PD de rumo"] --> S --> M["Rodas"]
```

![Seguir um desvio com e sem a malha de posição](assets/trajetoria.gif)

## Teoria, se faltar base

- [Tutorial ilustrado de Newton e Lagrange](../r180/teoria/T00-tutorial-newton-lagrange.ipynb), do zero, e o resumo [T01](../r180/teoria/T01-resumo-newton-lagrange.ipynb)
- [T02 centro de massa](../r180/teoria/T02-centro-de-massa.ipynb), [T03 amostragem e atraso](../r180/teoria/T03-amostragem-e-atraso.ipynb), [T04 por que ele recua antes de avançar](../r180/teoria/T04-recuar-para-avancar.ipynb)
- [T05 motor DC](../r180/teoria/T05-motor-dc.ipynb), [T06 giro diferencial](../r180/teoria/T06-giro-diferencial.ipynb)

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 01-modelo.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
