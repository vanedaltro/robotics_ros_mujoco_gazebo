# Episódio 10: LQR, LQG e MPC

O PID do episódio 08 tem uma malha para cada coisa. Aqui um único controle olha o estado inteiro: primeiro com ganhos fixos (LQR), depois planejando os próximos 120 ms (MPC).

![Três ajustes do LQR para ir a 10 cm e voltar](assets/lqr-prioridades.gif)

## Os cadernos

| Caderno | Pergunta | O que sai dele |
|---|---|---|
| [10 · LQR](10-lqr.ipynb) | Como trocar precisão por esforço? | três escolhas de peso na mesma manobra |
| [11 · LQG](11-lqg.ipynb) | E sem ver a posição real? | LQR com os filtros do episódio 09 |
| [12 · MPC linear](12-mpc-linear.ipynb) | E se ele souber que o alvo vai mudar? | 12 passos à frente, com limite de torque |
| [13 · MPC não linear](13-nmpc.ipynb) | O modelo completo prevê melhor? | recuperação a partir de 18° |
| [14 · EKF e MPC](14-ekf-mpc.ipynb) | Vale o custo de cálculo? | 30 ensaios, pareados por cenário e semente |

![Recuperação a partir de 18 graus com o MPC não linear](assets/nmpc-18-graus.gif)

## Teoria, se faltar base

- [T11 LQR](../r180/teoria/T11-lqr.ipynb), com exemplo mínimo e controlabilidade
- [MPC no braço](../../episodios/11-mpc/README.md) e [espaço de estados](../artigos/03-espaco-de-estados.md), já na série

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 10-lqr.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
