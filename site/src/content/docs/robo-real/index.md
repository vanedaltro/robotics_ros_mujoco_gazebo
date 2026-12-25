---
title: "Parte 9 · Do modelo ao robô real"
description: "No simulador, a bateria está sempre cheia, a mensagem chega na hora e nenhum fio solta. Aí você liga o robô de verdade. Esta parte prepara o software, o firmware e os…"
---

No simulador, a bateria está sempre cheia, a mensagem chega na hora e nenhum fio solta. Aí você liga o robô de verdade. Esta parte prepara o software, o firmware e os ensaios para esse encontro.

**Antes de começar:** controle e estimação, nas Partes 5 e 6, e o [MuJoCo](/robo-real/mujoco/), que abre a Parte 7.

**No fim, você consegue** organizar nós em ROS 2, descrever o corpo do robô, mandar ele sozinho até a cozinha, desviar de gente andando, decidir o que ele faz quando algo dá errado, mandar torque em um motor sem escovas, escrever C++ para a placa, cumprir prazos em um microcontrolador, encolher uma rede neural até ela caber em um ESP32, ligar sensores e motores nos pinos dele, conversar com eles sem perder mensagem, fazer a placa enxergar gente e planejar um ensaio seguro.
