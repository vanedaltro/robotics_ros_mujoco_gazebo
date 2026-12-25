---
title: "Parte 7 · R180: equilíbrio sobre duas rodas com pernas"
description: "O R180 cai se você não fizer nada. Ótimo, porque assim ele não deixa ninguém fingir que entendeu. Aqui tudo se junta: modelo, controle, estimação e pernas. Cada…"
---

O R180 cai se você não fizer nada. Ótimo, porque assim ele não deixa ninguém fingir que entendeu. Aqui tudo se junta: modelo, controle, estimação e pernas. Cada capítulo abre com o defeito que o anterior deixou.

A primeira parada é o [MuJoCo](/robo-real/mujoco/), o simulador onde o R180 vive. Vale saber de onde saem os números antes de confiar neles.

Tudo acontece em simulação. Nada desta parte foi testado em hardware.

**Antes de começar:** Lagrange, na Parte 4; PID e LQR, na Parte 5; Kalman, na Parte 6.

São 11 capítulos, em quatro assuntos:

| Assunto | Capítulos | No fim, você consegue |
| --- | --- | --- |
| **O simulador e o robô** | 7.1 a 7.3 | conferir um modelo no MuJoCo e explicar por que o R180 cai |
| **Ficar em pé e andar** | 7.4 a 7.6 | equilibrar, parar no lugar, virar e seguir um caminho |
| **Sentir e planejar** | 7.7 a 7.9 | controlar com sensores imperfeitos e respeitar o limite do motor |
| **Pernas e a escolha** | 7.10 e 7.11 | dobrar as pernas sem vibrar e comparar controles sem se enganar |

**Com pressa?** Do 7.2 ao 7.5 o robô sai do chão e aprende a parar no lugar.

**No fim, você consegue** montar um modelo no MuJoCo, explicar por que cada controlador funciona, onde ele falha e qual escolher para cada tarefa.
