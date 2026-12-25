---
title: "Parte 8 · Aprendizagem por reforço"
description: "E se, em vez de projetar o controlador, a gente deixasse o robô tentar, cair e aprender? É o famoso Reinforcement Learning, ou RL. Começamos com uma tabela que cabe…"
---

E se, em vez de projetar o controlador, a gente deixasse o robô tentar, cair e aprender? É o famoso Reinforcement Learning, ou RL. Começamos com uma tabela que cabe na tela e chegamos a uma rede que comanda as rodas e as pernas do R180. Em cada etapa, a mesma pergunta chata: ficou melhor que o controle clássico?

Às vezes sim. Às vezes não, e o livro mostra os dois.

**Antes de começar:** probabilidade e gradiente, na Parte 1, e LQR, na Parte 5.

São 19 capítulos, em seis assuntos:

| Assunto | Capítulos | No fim, você consegue |
| --- | --- | --- |
| **Decidir em sequência** | 8.1 a 8.4 | escrever um problema como MDP e aprender com uma tabela |
| **Redes que aprendem a agir** | 8.5 a 8.9 | montar DQN, PPO e SAC e saber o que cada peça faz |
| **Nota, prova e sorteio** | 8.10 e 8.11 | escrever uma recompensa sem brecha e medir com honestidade |
| **O R180 aprende** | 8.12 a 8.16 | somar uma rede ao LQR e depois trocar o LQR por ela |
| **Dados gravados e sonhos** | 8.17 e 8.18 | aprender sem robô por perto |
| **Quatro patas** | 8.19 | ensinar um quadrúpede a trotar |

**Com pressa?** Leia do 8.1 ao 8.5, depois 8.7, 8.8 e 8.10. Com isso você treina e avalia um PPO.

**No fim, você consegue** transformar um problema em MDP, implementar Q-learning e gradiente de política, treinar com PPO ou SAC, aproveitar dados já gravados, treinar dentro de um modelo aprendido, ensinar um quadrúpede a trotar e avaliar sem se enganar.
