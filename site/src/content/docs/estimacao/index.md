---
title: "Parte 6 · Sensores e estimação"
description: "O giroscópio diz uma coisa, o acelerômetro diz outra, e os dois têm certeza. Em quem o robô acredita? Nos dois, um pouco em cada. Esta parte ensina a calcular esse…"
---

O giroscópio diz uma coisa, o acelerômetro diz outra, e os dois têm certeza. Em quem o robô acredita? Nos dois, um pouco em cada. Esta parte ensina a calcular esse "um pouco".

**Antes de começar:** probabilidade, na Parte 1, e a odometria, na Parte 3. Observadores e LQG pede o LQR, da Parte 5. Estimação de atitude pede rotações e quatérnios, da Parte 4. SLAM em 3D pede rotações e Gauss–Newton.

São 12 capítulos, em cinco assuntos:

| Assunto | Capítulos | No fim, você consegue |
| --- | --- | --- |
| **Quanto cada sensor erra** | 6.1 a 6.3 | separar viés de ruído, calibrar e misturar dois sensores |
| **Kalman e observadores** | 6.4 a 6.6 | estimar o que ninguém mediu e fechar a malha com a estimativa |
| **Descobrir o modelo** | 6.7 | tirar massa, inércia e atrito dos dados |
| **Atitude, mapa e lugar** | 6.8 a 6.11 | saber para onde o robô aponta, onde ele está e como é o lugar |
| **Quando o sensor some** | 6.12 | atravessar um apagão sem acreditar em absurdo |

**Com pressa?** Os cinco primeiros levam um robô de rodas até um EKF com encoder, IMU e GPS.

**No fim, você consegue** calibrar um sensor, combinar medidas pela incerteza de cada uma, escrever um filtro de Kalman e localizar um robô no mapa, até quando ele acorda perdido.
