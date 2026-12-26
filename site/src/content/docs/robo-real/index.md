---
title: "Parte 9 · Do modelo ao robô real"
description: "No simulador, a bateria está sempre cheia, a mensagem chega na hora e nenhum fio solta. Aí você liga o robô de verdade. Esta parte prepara o software, o firmware e os…"
---

No simulador, a bateria está sempre cheia, a mensagem chega na hora e nenhum fio solta. Aí você liga o robô de verdade. Esta parte prepara o software, o firmware e os ensaios para esse encontro.

**Antes de começar:** controle e estimação, nas Partes 5 e 6, e o [MuJoCo](/robo-real/mujoco/), que abre a Parte 7.

São 25 capítulos, em cinco assuntos. Dá para entrar pelo que você precisa agora:

| Assunto | Capítulos | No fim, você consegue |
| --- | --- | --- |
| **ROS, navegação e decisão** | 9.1 a 9.6 | descrever o robô, mandar ele sozinho até a cozinha, desviar de gente e decidir o que fazer quando algo dá errado |
| **Motores** | 9.7 a 9.9 | escolher motor, bateria e redução, e mandar torque em um motor sem escovas |
| **Programar a placa** | 9.10 a 9.14 | escrever C++ para o chip e cumprir o prazo em todo ciclo |
| **ESP32, sensores e comunicação** | 9.15 a 9.21 | escolher a placa, ligar sensores e motores, conversar sem perder mensagem e fazer a placa enxergar gente |
| **Da simulação à bancada** | 9.22 a 9.25 | ligar a bateria sem se queimar, medir o robô de verdade, aguentar uma falha e planejar um ensaio seguro |

**Com pressa?** Para um robô de rodas com ESP32, comece por [motores e baterias](/robo-real/motores-e-baterias/), [C++ do zero](/robo-real/cpp-do-zero/), [ESP32](/robo-real/esp32/), [os pinos](/robo-real/pinos-e-barramentos/) e [bateria e fusível](/robo-real/bateria-e-seguranca/). Depois, [monte o seu](/projetos/projeto-robo-de-verdade/). Para um robô no simulador, fique nos seis primeiros.
