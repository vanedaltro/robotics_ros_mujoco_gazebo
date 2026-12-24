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
| [24 · Degrau e meia rampa](24-degrau-e-meia-rampa.ipynb) | Por que o PPO falhava, e o robô aguenta um degrau e uma roda só na rampa? |
| [25 · Empurrão lateral](25-empurrao-lateral.ipynb) | Dá para corrigir uma fraqueza sem a rede esquecer o resto? |
| [26 · Segurar as pernas](26-segurar-as-pernas.ipynb) | O que o LQR faz melhor no empurrão, e dá para ensinar? |
| [27 · Parar na rampa](27-parar-na-rampa.ipynb) | Dá para parar no ponto da rampa sem cair mais? Passar na prova basta? |

**O que falta:** o [plano da rede única](PLANO-REDE-UNICA.md) reúne as dificuldades, o que não funcionou e as próximas etapas, cada uma com um critério para dizer que acabou.

## Onde chegamos: caderno 27

**Nenhuma rede é melhor que o LQR em tudo.** A recomendada é a do caderno 26, `corpo_imu_pernas_1`: não perde em quedas em nenhuma cena, e na rampa máxima para 0,6 mm mais longe do ponto. O caderno 27 tentou corrigir isso e trocou um problema por outro:

| Rampa de 15°, 1.800 robôs | Quedas | Posição contra o LQR |
|---|---:|---:|
| LQR com giro e soma | 172 | |
| **Rede do caderno 26** | 157 | 0,6 ± 0,6 mm mais longe |
| Rede do caderno 27, semente 1 | 198 | 3,4 ± 0,6 mm mais perto |

A rede do 27 chegou a passar na prova final, com 600 robôs. A piora nas quedas só ficou clara com 1.800. O caderno mostra como desconfiar de um resultado assim, e as duas tentativas de conserto que não bastaram.

Em cima, uma rampa em que a aula ajuda. Embaixo, uma em que atrapalha:

![Rede do caderno 26 e rede do caderno 27 na rampa máxima](assets/parar-na-rampa.gif)

## A segunda aula: caderno 26

No empurrão, a rede nivelava o corpo cedo demais e tombava para o outro lado. Ela aprendeu a esperar meio segundo. São robôs novos, com o terreno no tamanho máximo: 600 no empurrão e na rampa, 300 nas outras cenas.

| Quedas (erro de posição) | LQR com giro e soma | MPC com soma | **Rede nova** | Contra o LQR |
|---|---:|---:|---:|---|
| Empurrão lateral 2,5 N, em 600 | 40 (32 mm) | 48 (22 mm) | 34 (23 mm) | empata em quedas, ganha em posição |
| Rampa 15°, em 600 | 54 (31 mm) | 113 (24 mm) | 42 (33 mm) | empata em quedas, **perde em posição** |
| Lombada 12 mm | 107 (34 mm) | 175 (30 mm) | 79 (25 mm) | ganha |
| Degrau 50 mm | 15 (48 mm) | 24 (47 mm) | 4 (43 mm) | ganha |
| Meia rampa 50 mm | 16 (35 mm) | 26 (27 mm) | 0 (28 mm) | ganha |
| Plano | 0 (29 mm) | 8 (19 mm) | 0 (18 mm) | empata em quedas, ganha em posição |
| Robô 50% além da faixa | 51 (40 mm) | 134 (25 mm) | 48 (29 mm) | empata em quedas, ganha em posição |

**A rede não perde do LQR em quedas em nenhuma cena. Falta um item: na rampa máxima, ela para 2,3 mm mais longe do ponto.** As três sementes deram o mesmo veredito. O MPC é mais preciso em algumas cenas e cai mais em todas.

Em cima, o mesmo empurrão antes e depois da aula. Embaixo, um em que o LQR cai e a rede passa:

![Rede antes e depois da aula das pernas, e LQR, no empurrão lateral](assets/pernas.gif)

## A primeira aula: caderno 25

O caderno 24 deixou uma fraqueza: o empurrão lateral forte. Aqui o professor corrige só o torque das rodas logo depois do empurrão, e no resto a rede imita a si mesma. São robôs novos, 600 no empurrão e 300 nas outras cenas, com o terreno no tamanho máximo.

| Quedas (erro de posição) | LQR com giro e soma | MPC com soma | Rede antes | **Rede depois da aula** |
|---|---:|---:|---:|---:|
| Empurrão lateral 2,5 N, em 600 | **32** (32 mm) | 40 (22 mm) | 88 (25 mm) | 49 (24 mm) |
| Rampa 15° | 25 (31 mm) | 71 (23 mm) | 18 (32 mm) | 26 (31 mm) |
| Lombada 12 mm | 105 (33 mm) | 151 (31 mm) | 60 (26 mm) | **69** (23 mm) |
| Degrau 50 mm | 13 (48 mm) | 20 (47 mm) | 1 (42 mm) | **3** (40 mm) |
| Meia rampa 50 mm | 17 (35 mm) | 36 (26 mm) | 1 (28 mm) | **0** (28 mm) |
| Plano | 0 (31 mm) | 2 (20 mm) | 0 (20 mm) | 0 (20 mm) |
| Robô 50% além da faixa | 52 (44 mm) | 143 (28 mm) | 31 (34 mm) | **38** (34 mm) |

Em negrito, quem cai claramente menos entre o LQR e a rede depois da aula.

**A rede ganha do LQR em quedas em quatro cenas, empata em duas e ainda perde no empurrão lateral.** As três sementes da aula deram resultado parecido.

Em cima, um empurrão que derrubava a rede e não derruba mais. Embaixo, um em que ela ainda cai e o LQR passa:

![Rede antes e depois da aula, e LQR, no empurrão lateral](assets/lateral.gif)

## Cenas novas: caderno 24

São duas cenas novas: cair de um degrau de 50 mm e andar com uma roda na rampa e a outra no chão. Cada linha tem 300 robôs novos, com o terreno **sempre no tamanho máximo**. Por isso há mais quedas que nas tabelas abaixo. Entre parênteses, o erro de posição.

| Quedas em 300 | LQR com giro e soma | MPC com soma | PPO novo | PPO do caderno 23 |
|---|---:|---:|---:|---:|
| Rampa 15° | 26 (31 mm) | 65 (23 mm) | 18 (42 mm) | 21 (31 mm) |
| Lombada 12 mm | 110 (34 mm) | 180 (27 mm) | **69** (18 mm) | **69** (25 mm) |
| Degrau 50 mm | 12 (46 mm) | 19 (45 mm) | **3** (23 mm) | **3** (42 mm) |
| Meia rampa 50 mm | 20 (35 mm) | 37 (27 mm) | **1** (23 mm) | **3** (29 mm) |
| Empurrão lateral 2,5 N | **18** (32 mm) | **18** (21 mm) | 42 (24 mm) | 37 (24 mm) |
| Plano | 1 (29 mm) | 8 (19 mm) | 0 (21 mm) | 0 (18 mm) |
| Robô 50% além da faixa | 46 (43 mm) | 132 (26 mm) | 50 (35 mm) | 40 (32 mm) |

Em negrito, as diferenças claras de quedas entre as redes e o LQR.

**A rede do caderno 23 ganha do LQR ou empata em tudo, menos no empurrão lateral forte.** A nova também perde em posição na rampa. As duas são a melhor de três sementes: o PPO ainda não funciona em qualquer uma.

À esquerda o LQR, à direita o PPO novo. Nas duas primeiras cenas o LQR cai, e na última quem cai é a rede:

![LQR e PPO novo na meia rampa, no degrau e no empurrão lateral](assets/degrau.gif)

## Antes, com o tamanho sorteado: caderno 23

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
python -m sim.imu_train 0 cenas           # caderno 24, aula com o degrau e a meia rampa
python -m sim.imu_safe 0                  # caderno 24, PPO com a queda mais cara
python -m sim.imu_exam 24                 # caderno 24, prova final
python -m sim.imu_lateral 0               # caderno 25, aula do empurrão lateral
python -m sim.imu_exam 25                 # caderno 25, prova final
python -m sim.imu_lateral 1 pernas        # caderno 26, aula das pernas
python -m sim.imu_exam 26                 # caderno 26, prova final
python -m sim.imu_lateral 1 parado        # caderno 27, aula do robô parado
python -m sim.imu_lateral 1 limpo         # caderno 27, tentativa de tirar as quedas a mais
python -m sim.imu_exam 27                 # caderno 27, prova final
python -m sim.imu_gaps                    # plano, defeitos que o treino ainda não simula
python -m sim.drive                       # plano, motor por tensão com a compensação do firmware
python -m sim.quantize quedas             # plano, a rede em 8 e 16 bits, como no ESP32-S3
python -m sim.pilotar                     # firmware, pilotar o robô com o controlador do ESP32 em C; com a placa, --usb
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
