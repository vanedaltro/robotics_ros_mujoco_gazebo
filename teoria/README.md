# Teoria de apoio

Cadernos curtos para os pontos em que os capítulos dão um salto. Cada um parte de um caso pequeno, faz a conta à mão, confere no computador e termina com um exercício.

| Caderno | Pergunta | Leia depois de |
|---|---|---|
| [01 · Orientação em 3D](01-orientacao-3d.ipynb) | Como descrever para onde a peça aponta no espaço? | [episódio 02](../episodios/02-frames-e-matrizes/artigo.md) e [extra 2.5](../episodios/02.5-braco-3r/README.md) |
| [02 · Força e braço de duas juntas](02-forca-e-braco-de-duas-juntas.ipynb) | Quanto torque faz 1 N na ponta? Como controlar as duas juntas? | [episódio 07](../episodios/07-dinamica-torque/artigo.md) |
| [03 · Estabilidade](03-estabilidade.ipynb) | A malha vai parar, oscilar ou explodir? | [extra 10.5](../episodios/10-5-espaco-de-estado/artigo.md) ou [móvel 03](../robotica-movel/artigos/03-espaco-de-estados.md) |
| [04 · Odometria e incerteza](04-odometria-e-incerteza.ipynb) | Como somar os passos das rodas, e quanto confiar? | [móvel 04](../robotica-movel/artigos/04-duas-rodas-diferencial.md) |
| [05 · Seguir um caminho](05-seguir-um-caminho.ipynb) | Para onde virar o volante agora? | [móvel 05](../robotica-movel/artigos/05-quatro-rodas-ackermann.md) |
| [06 · Aderência](06-aderencia.ipynb) | Quanto o chão deixa acelerar, frear e virar? | [móvel 02](../robotica-movel/artigos/02-o-chao-decide.md) |

A teoria do R180, de Newton e Lagrange ao PPO, fica em [r180/teoria](../robotica-movel/r180/teoria/README.md).

## Um símbolo, vários sentidos

Os capítulos seguem o costume de cada área, então algumas letras se repetem:

| Letra | Pode ser |
|---|---|
| J | Jacobiano (episódios 05 e 10.5) ou inércia da junta (09, 10 e 14) |
| I | inércia (07, 10.5 e 11) ou parcela integral do PID (09) |
| H | acoplamento entre os elos (07), o que o sensor enxerga (08.5) ou função de saída (10.5) |
| r | raio da roda, referência ou recompensa |

## Rodar

```bash
python3 -m venv .venv && source .venv/bin/activate
python -m pip install numpy scipy matplotlib jupyterlab
jupyter lab teoria
```

Os cadernos já vêm executados. As animações precisam do FFmpeg; defina `ver_animacoes = False` no início para dispensá-las. O GitHub não reproduz vídeos embutidos: abra no JupyterLab ou no VS Code.

Tudo aqui é cálculo e simulação. Nada foi medido em hardware.
