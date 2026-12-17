# Espaço de estados e PI com anti-windup

Comece pelo [artigo com a derivação](../artigos/03-espaco-de-estados.md). Rode o [mesmo modelo numérico em cinco linguagens](../mecanica-controle/README.md) antes de comparar a bancada física simulada de um eixo. Aqui não se testa aderência nem hardware.

## MuJoCo

Instale `mujoco` em um ambiente Python. Para captura, instale também `pillow`. A versão do relatório versionado é 4.2.0; 4.1.0 produziu as mesmas métricas nos seis decimais exibidos.

```sh
python3 -m pip install mujoco pillow
python3 mujoco_anti_windup.py --csv medicoes-pi.csv
MUJOCO_GL=egl python3 mujoco_anti_windup.py --captura bancada.png  # Linux headless com EGL
```

O programa registra 4.000 amostras (2.000 por condição), verifica saturação e comparação e imprime o [resumo](resultados.txt). Física RK4 de 1 ms, controle amostrado a cada 10 ms, massa 2 kg, amortecimento viscoso 1 N·s/m. O comando é torque total, com engrenagem de 20/m que equivale à força longitudinal `u / 0,05`. O cenário não tem roda girando nem colisão com o piso: a junta prismática define o único movimento possível.

## Reproduzir as ilustrações

```sh
python3 -m pip install matplotlib pillow
python3 gerar_visuais.py  # requer FFmpeg para o vídeo MP4
```

As curvas e a animação são do modelo de Euler, identificadas como tais. A captura da bancada é do MuJoCo.

## Gazebo Harmonic

A [bancada equivalente](../03-controle-gazebo/README.md) foi compilada com Harmonic 8.16.0. A execução local foi bloqueada no transporte antes da física. O fluxo de CI roda os dois modos e preserva os CSVs e logs, inclusive quando a verificação falha. Até obter esses dados, os números da tabela do artigo se referem apenas ao modelo numérico e ao MuJoCo.
