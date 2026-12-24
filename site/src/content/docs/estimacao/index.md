---
title: "Parte 6 · Sensores e estimação"
description: "O giroscópio diz uma coisa, o acelerômetro diz outra, e os dois têm certeza. Em quem o robô acredita? Nos dois, um pouco em cada. Esta parte ensina a calcular esse…"
---

O giroscópio diz uma coisa, o acelerômetro diz outra, e os dois têm certeza. Em quem o robô acredita? Nos dois, um pouco em cada. Esta parte ensina a calcular esse "um pouco".

**Antes de começar:** probabilidade, na Parte 1, e a odometria, na Parte 3. Observadores e LQG pede o LQR, da Parte 5. Estimação de atitude pede rotações e quatérnios, da Parte 4. SLAM em 3D pede rotações e Gauss–Newton.

**No fim, você consegue** calibrar um sensor, combinar medidas pela incerteza de cada uma, escrever um filtro de Kalman e localizar um robô no mapa, até quando ele acorda perdido.
