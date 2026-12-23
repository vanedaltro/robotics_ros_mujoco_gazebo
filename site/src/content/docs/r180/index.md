---
title: "Parte 7 · R180: equilíbrio sobre duas rodas com pernas"
description: "O R180 cai se você não fizer nada. Ótimo, porque assim ele não deixa ninguém fingir que entendeu. Aqui tudo se junta: modelo, controle, estimação e pernas. Cada…"
---

O R180 cai se você não fizer nada. Ótimo, porque assim ele não deixa ninguém fingir que entendeu. Aqui tudo se junta: modelo, controle, estimação e pernas. Cada capítulo abre com o defeito que o anterior deixou.

A primeira parada é o [MuJoCo](/robo-real/mujoco/), o simulador onde o R180 vive. Vale saber de onde saem os números antes de confiar neles.

Tudo acontece em simulação. Nada desta parte foi testado em hardware.

**Antes de começar:** Lagrange, na Parte 4; PID e LQR, na Parte 5; Kalman, na Parte 6.

**No fim, você consegue** montar um modelo no MuJoCo, explicar por que cada controlador funciona, onde ele falha e qual escolher para cada tarefa.
