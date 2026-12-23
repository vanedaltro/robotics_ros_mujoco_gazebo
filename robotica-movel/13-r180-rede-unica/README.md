# Episódio 13: uma rede para o robô inteiro

No episódio 11 a rede corrigia o LQR. Aqui ela fica sozinha: recebe os sensores e o que você quer, e comanda as duas rodas e os dois servos.

![O controle clássico e a rede única seguem o mesmo caminho e mudam de altura](assets/caminho.gif)

| Caderno | Pergunta |
|---|---|
| [18 · Rede única](18-rede-unica.ipynb) | Uma rede consegue equilibrar, ir a um ponto, girar e mudar a altura? |
| [19 · Terrenos com pernas](19-terrenos-com-pernas.ipynb) | Pernas que se mexem ajudam em piso irregular? |
| [20 · Comparação](20-comparacao.ipynb) | PID, LQR, MPC, LQR com PPO ou rede única: qual usar? |
| [21 · Memória, currículo e professor](21-memoria-curriculo-professor.ipynb) | Como fazer a rede errar menos a posição? |
| [22 · Acelerômetro e professor que conhece o robô](22-imu-e-professor.ipynb) | Dá para vencer os clássicos com uma rede só? |
| [23 · Rampa e lombada](23-rampa-e-lombada.ipynb) | Dá para cair menos nos terrenos sem perder precisão? |

## Onde chegamos: caderno 23

A rede do caderno 22 continuou o treino com mais rampas e lombadas, repetindo as cenas que perdeu. São 300 robôs novos por terreno e 100 na última coluna.

| | Posição na rampa | Perdas na rampa | Perdas na lombada | Perdas, robô diferente |
|---|---:|---:|---:|---:|
| LQR com giro e soma | 29 mm | **0,7%** | 6% | 15% |
| MPC com soma | 18 mm | 6% | 10% | 47% |
| Rede do caderno 22, três sementes | 14 a 15 mm | 3 a 5% | 6 a 7% | 15 a 17% |
| **Rede com reforço, três sementes** | **14 a 15 mm** | 2 a 3% | 4 a 5% | 15 a 17% |
| Rede com PPO, só uma semente | 23 mm | 1,3% | **2%** | 16% |

**A rede é mais precisa e empata com o LQR na lombada, mas ainda perde para ele na rampa.** A versão com PPO empata também na rampa e fica menos precisa. Ela saiu em uma de três tentativas.

Em cima, a mesma rampa antes e depois do reforço. Embaixo, uma rampa em que a rede ainda cai e o LQR passa:

![Rede do caderno 22, rede com reforço e LQR subindo rampas](assets/rampa.gif)

## A base: caderno 22

Quando uma roda patina, a velocidade medida dá um salto. O acelerômetro da IMU resolve isso, e **todos** os controles abaixo o usam. São 100 robôs novos, e 50 por terreno.

| | Posição | Rumo | Perdas | Perdas, robô diferente | Empurrão lateral | Rampa | Lombada |
|---|---:|---:|---:|---:|---:|---:|---:|
| PID | 27 mm | 1,7° | 1% | 36% | 4% | 36% | 56% |
| LQR com giro e soma | 29 mm | 2,1° | 0% | 17% | 2% | **0%** | **6%** |
| MPC com soma | 19 mm | 1,5° | 3% | 42% | 2% | 4% | 16% |
| **Rede única, três sementes** | **17 mm** | 1,4 a 1,5° | 0% | **13 a 16%** | 2% | 4 a 8% | 8 a 12% |

**A rede é a mais precisa e a que junta melhor precisão e resistência, mas não vence em tudo.** Contra o LQR, a diferença nos robôs muito diferentes pode ser sorte, e na rampa e na lombada ela perde mais. Com 300 robôs, no caderno 23, a desvantagem na lombada sumiu e a da rampa ficou.

Um robô mais pesado, torto, com motor fraco e atraso leva um empurrão. O MPC cai:

![LQR, MPC, rede nova e rede do caderno 21 depois de um empurrão](assets/professor.gif)

## Antes do acelerômetro: cadernos 18 a 21

100 robôs sorteados que não entraram no treino nem nos ajustes. Perda é cair ou ficar a mais de 40 cm do ponto. "Robô diferente" é um sorteio 50% além da faixa de treino. O empurrão lateral usa 50 robôs.

| | Posição | Rumo | Perdas | Perdas, robô diferente | Perdas, empurrão lateral |
|---|---:|---:|---:|---:|---:|
| PID | 28 mm | 1,7° | 0% | 48% | **10%** |
| LQR | 32 mm | 2,2° | 0% | **21%** | 12% |
| MPC linear | **24 mm** | 1,8° | 1% | 46% | 16% |
| Rede do zero (caderno 18, três sementes) | 48 a 57 mm | **0,3 a 0,5°** | 0 a 1% | 20 a 28% | 34% (uma semente) |
| Rede com memória e professor (caderno 21, três sementes) | 32 a 33 mm | 0,4° | 0% | 27 a 35% | 20 a 32% |

**Nesses cadernos a rede única ainda perdia para os clássicos.** Ela ganha no rumo e na altura, empata com o LQR na posição e perde no empurrão lateral.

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
python -m sim.imu_train 0                 # caderno 22, professor que conhece o robô
python -m sim.imu_train 0 reforco         # caderno 23, repete as cenas perdidas
python -m sim.imu_polish 0                # caderno 23, tentativa com PPO
```

## Teoria, se faltar base

- [T12 PPO](../r180/teoria/T12-ppo.ipynb), [T15 uma rede, muitos pedidos](../r180/teoria/T15-rede-unica.ipynb), [T16 memória e currículo](../r180/teoria/T16-memoria-e-curriculo.ipynb) e [T17 professor e fusão de sensores](../r180/teoria/T17-professor-e-fusao.ipynb)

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
