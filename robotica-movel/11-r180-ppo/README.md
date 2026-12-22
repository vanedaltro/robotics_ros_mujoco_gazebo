# Episódio 11: PPO e terrenos

A série combinou só introduzir RL depois de ter referências para comparar. Agora temos. Neste episódio a rede **não** substitui o LQR: ela soma uma correção de até 40% do torque.

![A mesma rampa em quatro momentos do treino](assets/treino-na-rampa.gif)

## Os cadernos

| Caderno | Pergunta | O que sai dele |
|---|---|---|
| [15 · PPO](15-ppo.ipynb) | O que a rede acrescenta a quem já fica em pé? | treino em robôs sorteados e teste em 200 robôs novos |
| [16 · Terrenos](16-terrenos.ipynb) | O que derruba quem nunca caía no plano? | rampa, lombada, piso desigual e empurrão lateral |

![Lombada, piso desigual e empurrão lateral](assets/terrenos.gif)

## O que medimos

| Em 200 robôs sorteados, piso plano | Quedas | Erro final |
|---|---:|---:|
| LQR | 0% | 49 mm |
| LQR ajustado | 3% | 18 mm |
| LQR + PPO, três sementes | 0% | 10 a 18 mm |
| PPO puro, três sementes | 0 a 2% | 6 a 8 mm |

- **A rede melhora a precisão, não a resistência.** Em robôs 50% além da faixa de treino, o PPO puro caiu em 46 a 54% dos ensaios, contra 30% do LQR.
- **O maior ganho nos terrenos veio do sensor.** Conferir as rodas com o giroscópio baixou as quedas do LQR de 32% para 7% na lombada.

As políticas treinadas estão em [`r180/politicas`](../r180/politicas). Para treinar de novo: `cd ../r180 && python -m sim.rl_train residual 0`.

## Teoria, se faltar base

- [T12 PPO](../r180/teoria/T12-ppo.ipynb), com exemplo mínimo
- [Ambiente Gymnasium no braço](../../episodios/15-ponte-para-rl/README.md) e [Sim-to-Real](../../episodios/14-sim-to-real/README.md), da primeira série

## Rodar

Instale o ambiente uma vez, como explica o [README do R180](../r180/README.md#instalar). Depois, nesta pasta:

```bash
jupyter lab 15-ppo.ipynb
# ou repita todas as contas, gráficos e vídeos sem abrir o navegador
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=1200 --inplace *.ipynb
```

Os cadernos já vêm executados. O GitHub não reproduz os vídeos embutidos: abra no JupyterLab ou no VS Code. Use `show_video = False` no início para dispensar FFmpeg e contexto gráfico.

Tudo aqui é simulação com massas e atrito estimados. Não há validação em hardware.

[Roteiro](../README.md) · [Projeto R180](../r180/README.md)
