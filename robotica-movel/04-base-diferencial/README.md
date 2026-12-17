# Episódio 04 · Base diferencial

Leia [o artigo com a derivação](../artigos/04-duas-rodas-diferencial.md) e confira reta, giro e arco em cinco linguagens:

```sh
python3 ../cinematica/verify.py
```

O teste inclui 12 resultados numéricos, entre eles os três casos diferenciais, em Python, C17, C++20, Rust 2021 e Go. São gabaritos ideais, não uma simulação de contato.

## MuJoCo: do comando às rodas e à pose

```sh
python3 -m pip install mujoco pillow matplotlib
python3 mujoco_odometria.py --csv medicoes-odometria.csv
MUJOCO_GL=egl python3 mujoco_odometria.py --captura captura.png  # Linux headless
python3 plotar_odometria.py medicoes-odometria.csv comparativo.png
python3 animar_diferencial.py ../artigos/assets
```

O script usa o [modelo original da base diferencial](../simuladores/mujoco_diferencial.py). Em ambos os lados, a articulação gira em torno de +y; com contato no ponto inferior da roda e sem escorregar, ângulo positivo corresponde a avanço em +x. Reusamos a geometria do modelo, não um ganho calibrado para um carrinho físico. A pose mundial é obtida do corpo do chassi e expressa em relação à pose no início do comando. As trajetórias das rodas e do comando são integradas pelo arco exato dentro de cada passo, usando a aproximação de velocidade constante naquele intervalo.

- [Resumo validado](resultados.txt), reproduzido em 4.1.0 e 4.2.0 nos valores reportados; arquivo versionado gerado em 4.2.0.
- [CSV](medicoes-odometria.csv): amostra a cada 10 ms e no final de cada caso. A física roda a 1 ms. O código verifica sinais das rodas, poses aproximadas do modelo e valores finitos.
- [Comparativo](../artigos/assets/ep04-mujoco-odometria.png) e [captura real do simulador](../artigos/assets/ep04-mujoco-curva.png). A captura mostra só a base, sem braço. O GIF de reta, giro e curva é uma ilustração cinemática separada.

A tabela não identifica a contribuição isolada do atrito, do rodízio ou de deslizamento. Não houve teste em hardware.

## Gazebo Harmonic

A [bancada de comparação](../04-diferencial-gazebo/) repete os três pares de comandos e mede os ângulos das juntas e a pose mundial sem precisar de câmera. O plugin compilou em Harmonic 8.16.0 e dois testes sintéticos passaram. O Gazebo Transport bloqueou a execução local antes da física; a receita Ubuntu/Jazzy no GitHub Actions preserva os CSVs e logs. Os valores do artigo são apenas do MuJoCo.
