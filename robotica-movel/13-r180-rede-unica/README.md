# Episódio 13: uma rede para o robô inteiro

No episódio 11 a rede corrigia o LQR. Aqui ela fica sozinha: recebe os sensores e o que você quer, e comanda as duas rodas e os dois servos.

![O controle clássico e a rede única seguem o mesmo caminho e mudam de altura](assets/caminho.gif)

| Caderno | Pergunta |
|---|---|
| [18 · Rede única](18-rede-unica.ipynb) | Uma rede consegue equilibrar, ir a um ponto, girar e mudar a altura? |
| [19 · Terrenos com pernas](19-terrenos-com-pernas.ipynb) | Pernas que se mexem ajudam em piso irregular? |
| [20 · Comparação](20-comparacao.ipynb) | PID, LQR, MPC, LQR com PPO ou rede única: qual usar? |
| [21 · Memória, currículo e professor](21-memoria-curriculo-professor.ipynb) | Como fazer a rede errar menos a posição? |

## O que medimos

100 robôs sorteados que não entraram no treino nem nos ajustes. Perda é cair ou ficar a mais de 40 cm do ponto. "Robô diferente" é um sorteio 50% além da faixa de treino. O empurrão lateral usa 50 robôs.

| | Posição | Rumo | Perdas | Perdas, robô diferente | Perdas, empurrão lateral |
|---|---:|---:|---:|---:|---:|
| PID | 28 mm | 1,7° | 0% | 48% | **10%** |
| LQR | 32 mm | 2,2° | 0% | **21%** | 12% |
| MPC linear | **24 mm** | 1,8° | 1% | 46% | 16% |
| Rede do zero (caderno 18, três sementes) | 48 a 57 mm | **0,3 a 0,5°** | 0 a 1% | 20 a 28% | 34% (uma semente) |
| Rede com memória e professor (caderno 21, três sementes) | 32 a 33 mm | 0,4° | 0% | 27 a 35% | 20 a 32% |

**A rede única ainda não vence os clássicos em tudo.** Ela ganha no rumo e na altura, empata com o LQR na posição e perde no empurrão lateral.

Com o centro de massa fora do lugar, quem soma o erro volta ao ponto. Os outros param ao lado dele:

![LQR, LQR com soma, rede do caderno 18 e rede nova depois de um empurrão](assets/centro-de-massa.gif)

Em piso inclinado, a rede treinada nos terrenos encurta uma perna e mantém o corpo reto:

![Num piso inclinado, a rede encurta uma perna](assets/inclinado.gif)

## Treinar de novo

Estes comandos substituem as redes salvas.

```bash
cd ../r180
python -m sim.body_train corpo 0          # caderno 18, piso plano
python -m sim.body_train corpo_terreno 0  # caderno 19, continua nos terrenos
python -m sim.arena_tune                  # caderno 20, ajusta PID, LQR e MPC
python -m sim.single_train 0              # caderno 21, professor e depois PPO
```

## Teoria, se faltar base

- [T12 PPO](../r180/teoria/T12-ppo.ipynb), [T15 uma rede, muitos pedidos](../r180/teoria/T15-rede-unica.ipynb) e [T16 memória e currículo](../r180/teoria/T16-memoria-e-curriculo.ipynb)

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 18-rede-unica.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
