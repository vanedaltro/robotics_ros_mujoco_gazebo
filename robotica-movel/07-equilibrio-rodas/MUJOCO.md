# Episódio 7: o robô ficou em pé. Mas parou no lugar?

## Reproduzir

```sh
python -m pip install 'mujoco==4.2.0'
python simular_mujoco.py                # CSV e verificações
python -m pip install 'Pillow>=10'
MUJOCO_GL=egl python simular_mujoco.py --render  # Linux headless, com FFmpeg e fontes DejaVu
ffmpeg -y -i ep07-mujoco-pd-estado.mp4 -filter_complex_threads 1 \
  -vf 'fps=12,scale=900:-2,split[a][b];[a]palettegen[p];[b][p]paletteuse' \
  -loop 0 ep07-mujoco-pd-estado.gif
```

O modelo tem duas pernas físicas de 12 + 12 cm e duas rodas de raio de 5 cm, unidas ao mesmo chassi. O movimento é **planar**: o chassi pode avançar, subir e inclinar, mas não guina nem tomba lateralmente. Servos em quadril e joelho pedem a postura nominal durante todo o ensaio; não são juntas travadas. Deixamos o modelo assentar por 0,5 s, inclinamos o chassi e compensamos a altura do pivô pela projeção da perna nominal para não criar um vão inicial sob as rodas. Começamos com velocidade nula. Não há empurrão aplicado.

Cada roda recebe o mesmo comando τ, limitado a ±0,70 N·m **por roda**. Com x em metros e θ em radianos, o PD usa τ = 3θ + 0,30θ̇. A segunda malha usa τ = 3θ + 0,30θ̇ + 1,2x + 1,0v: são ganhos ajustados para a demonstração, **não os ganhos do LQR** do modelo reduzido. Os estados vêm do simulador, sem ruído, atraso ou estimador. O modelo reduzido recebe aceleração da base; este recebe torque nas rodas. Não se espera igualdade numérica entre os dois modelos.

| Medida em +5°, após 5 s | PD só de inclinação | Realimentação de quatro estados |
|---|---:|---:|
| Ângulo final | +0,148° | +0,000085° |
| Posição final | +57,42 cm | < 0,01 cm de erro absoluto |
| Velocidade final | +15,71 cm/s | < 0,01 cm/s em módulo |
| Pico de deslocamento | 57,42 cm | 2,37 cm |
| Pico de torque por roda | 0,2618 N·m | 0,2618 N·m |

O passo é de 1 ms. Os limites, posições, inclinação e contato de ambas as rodas com o solo são checados a cada passo, para inclinações iniciais +5° e −5°. Nenhum dos dois controles saturou ou perdeu contato nesses ensaios. O CSV exporta uma amostra a cada 10 ms de +5°; a câmera usa uma pose a cada 50 ms e a faixa amarela marca x = 0. Não são testes de robustez nem validação em hardware real.

![Captura real do MuJoCo aos 5 segundos: PD deslocado, malha de quatro estados junto à partida](ep07-mujoco-pd-estado.png)
