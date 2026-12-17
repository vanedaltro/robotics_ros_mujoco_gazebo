# Simuladores de robótica móvel

## Base diferencial

A origem da base fica no meio das duas rodas motrizes; +x aponta para a frente, +y para a esquerda. Raio de 0,05 m e bitola de 0,30 m em ambos os modelos. O apoio dianteiro é uma esfera fixa de baixo atrito, uma aproximação de rodízio. Os modelos incluem contatos: as rodas movem o chassi pelo atrito, não por atribuição direta de pose. Por enquanto, o laboratório isola a base: não há braço montado nestes arquivos.

### MuJoCo

`python -m pip install mujoco`, depois `python mujoco_diferencial.py`. O script comanda a velocidade das rodas e lê a pose mundial do chassi no simulador. Resultado CPU neste teste, medido após 0,50 s de acomodação:

| Caso | x, y, yaw (ideal) | x, y, yaw (simulado) |
| --- | --- | --- |
| Reta | 0,30 m; 0 m; 0° | 0,2518 m; 0 m; 0° |
| Giro | 0 m; 0 m; 90° | −0,0266 m; 0,0059 m; 81,14° |
| Curva | 0,45 m; 0,45 m; 90° | 0,4162 m; 0,4084 m; 85,15° |

O teste aceita erro de posição < 8 cm e de orientação < 0,18 rad. A comparação é didática, não uma calibração do chão. O modelo ideal ignora transitório de partida, perdas e deslizamento.

### Gazebo Harmonic

Execute `gz sim -r diferencial.sdf`. Em outro terminal:

```bash
gz topic -t /cmd_vel -m gz.msgs.Twist -p 'linear: {x: 0.15} angular: {z: 0.3333333}'
gz topic -e -t /world/diferencial/pose/info
```

Localize `base_diferencial` na pose publicada pelo mundo. Não use a odometria do controlador como verdade de referência. Envie `linear: {x: 0} angular: {z: 0}` em `/cmd_vel` ao terminar. Para comparação quantitativa, sincronize início e fim com o relógio da simulação e reinicie o mundo por caso. SDF validado como XML; execução Gazebo ainda não verificada.

## Próximos modelos

- Ackermann: dianteiras esterçam com ângulos diferentes, traseiras rolam; conferir raio pela pose mundial.
- Mecanum: quatro rodas com roletes inclinados espelhados; conferir movimento longitudinal, lateral e giro sem impor a velocidade do chassi.
- Duas rodas com pernas: uma roda na ponta de cada perna articulada; medir inclinação do tronco e estabilidade com controlador clássico antes de RL.
