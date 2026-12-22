# R180: o robô dos episódios 08 a 13

Um robô de duas rodas que se equilibra, com uma perna de quatro barras e um servo de cada lado. Esta pasta guarda o que os episódios têm em comum: medidas do CAD, simulação, políticas treinadas, testes e cadernos de teoria.

| Episódio | Assunto | Cadernos |
|---|---|---|
| [08](../08-r180-modelo-e-pid/) | modelo, PD, PI, rumo e trajetória | 01 a 05 |
| [09](../09-r180-sensores-e-ekf/) | odometria, EKF e falhas de sensor | 06 a 09 |
| [10](../10-r180-lqr-e-mpc/) | LQR, LQG e MPC | 10 a 14 |
| [11](../11-r180-ppo/) | PPO somado ao LQR e terrenos | 15 e 16 |
| [12](../12-r180-pernas/) | pernas articuladas e servos | 17 |
| [13](../13-r180-rede-unica/) | uma rede para o robô inteiro | em preparo |

## Instalar

Python 3.12. Nesta pasta:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python verificar.py              # confere as medidas do CAD
python -m unittest discover tests
```

Os vídeos dos cadernos precisam de FFmpeg com H.264.

## O que há aqui

| Caminho | Conteúdo |
|---|---|
| [r180.json](r180.json) | medidas, massas e poses extraídas do CAD, em SI |
| [etapa_a.json](etapa_a.json), [etapa_b.json](etapa_b.json) | hipóteses de contato e motor, e do servo |
| [sim/](sim) | modelo do MuJoCo, controladores, filtros, ambientes de treino e vídeos |
| [teoria/](teoria/README.md) | cadernos curtos de teoria, com animações |
| [politicas/](politicas) | redes treinadas e curvas de treino |
| [visual/](visual) | malhas do CAD simplificadas (desvio de até 0,11 mm), **só para exibição** |
| [referencias/](referencias) | montagem no FreeCAD e guia visual, sob [CC BY 4.0](referencias/LICENCA.md) |
| [R180-V7-Codex.md](R180-V7-Codex.md) | especificação do projeto |

## Imprimir as peças

Exporte STL ou STEP a partir de [R180-V7-Embutido.FCStd](referencias/R180-V7-Embutido.FCStd), que guarda a geometria exata. Não imprima os OBJ de `visual/`: eles estão em metros, agrupam várias peças por elo e foram simplificados para a tela.

## Treinar de novo

```bash
python -m sim.rl_train residual 0   # episódio 11: residual, puro, fixo, terreno ou ajuste
python -m sim.body_train corpo 0    # episódio 13
```

O segundo argumento é a semente. O treino **substitui** o arquivo em `politicas/`.

## O que ainda é hipótese

As massas vêm do volume das peças, não de uma balança. Atrito, atraso, torque contínuo do motor e todo o comportamento do servo são estimativas. Nada foi testado em hardware.

[Roteiro da trilha](../README.md)
