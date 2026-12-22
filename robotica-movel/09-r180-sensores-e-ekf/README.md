# Episódio 09: sensores, Kalman e falhas

No episódio 08 o controle lia a pose perfeita do simulador. Um robô de verdade só tem encoders e uma IMU, com ruído, viés e, às vezes, defeito. Aqui o R180 passa a se guiar pelo que consegue medir.

![Meia-volta guiada pelo EKF: a posição estimada acompanha a real](assets/ekf-curva.gif)

## Os cadernos

| Caderno | Pergunta | O que sai dele |
|---|---|---|
| [06 · Odometria](06-odometria.ipynb) | Onde estou, só com as rodas e a IMU? | odometria pura contra fusão |
| [07 · EKF](07-ekf.ipynb) | Dá para pilotar com a estimativa? | EKF a 250 Hz dentro da malha |
| [08 · Covariâncias](08-covariancias.ipynb) | Quanto confiar em cada sensor? | calibração de Q e R e testes de falha |
| [09 · EKF adaptativo](09-ekf-adaptativo.ipynb) | E quando o sensor mente? | adaptação do viés e proteção do PD |

No GIF abaixo, o giroscópio dá um salto falso. O filtro fixo sai cerca de 10 cm do caminho; o adaptativo quase não sente.

![Salto no giroscópio: EKF fixo contra adaptativo](assets/salto-giroscopio.gif)

## Teoria, se faltar base

- [Kalman e EKF no braço](../../episodios/08-5-kalman/README.md), da primeira série
- [T07 sensores](../r180/teoria/T07-sensores.ipynb), [T08 Kalman](../r180/teoria/T08-kalman.ipynb), [T09 Kalman estendido](../r180/teoria/T09-kalman-estendido.ipynb)
- [T10 MPU6050 e BNO055](../r180/teoria/T10-modulos-imu.ipynb), os módulos previstos para o robô

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 06-odometria.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
