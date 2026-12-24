---
title: "Parte 8 · Aprendizagem por reforço"
description: "E se, em vez de projetar o controlador, a gente deixasse o robô tentar, cair e aprender? É o famoso Reinforcement Learning, ou RL. Começamos com uma tabela que cabe…"
---

E se, em vez de projetar o controlador, a gente deixasse o robô tentar, cair e aprender? É o famoso Reinforcement Learning, ou RL. Começamos com uma tabela que cabe na tela e chegamos a uma rede que comanda as rodas e as pernas do R180. Em cada etapa, a mesma pergunta chata: ficou melhor que o controle clássico?

Às vezes sim. Às vezes não, e o livro mostra os dois.

**Antes de começar:** probabilidade e gradiente, na Parte 1, e LQR, na Parte 5.

**No fim, você consegue** transformar um problema em MDP, implementar Q-learning e gradiente de política, treinar com PPO ou SAC, aproveitar dados já gravados, treinar dentro de um modelo aprendido, ensinar um quadrúpede a trotar e avaliar sem se enganar.
