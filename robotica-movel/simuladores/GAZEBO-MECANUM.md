# Mecanum no Gazebo Harmonic

Modelo provisório, ainda não executado. A base tem quatro motores e 48 roletes passivos. O controlador muda só a velocidade angular de cada roda. As forças de contato devem produzir o movimento do chassi, sem comando de pose.

```sh
gz sdf -k mecanum.sdf
gz sim -r mecanum.sdf
```

Rodas 0–3: dianteira esquerda, dianteira direita, traseira esquerda, traseira direita. Aplique velocidades em rad/s em `/roda_0` a `/roda_3` com mensagens `gz.msgs.Double`. Por exemplo, para uma translação lateral, os comandos de ensaio são 3, −3, −3, 3; use quatro publicações como `gz topic -t /roda_0 -m gz.msgs.Double -p 'data: 3'`. Inspecione a pose de `base_mecanum` em `/world/mecanum/pose/info`; depois publique zero nas quatro rodas. Reinicie o mundo para comparar marcha reta (3, 3, 3, 3), lateral e giro (−3, 3, −3, 3). São entradas propostas; nenhum deslocamento Gazebo foi medido ainda.
