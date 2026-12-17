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

Localize `base_diferencial` na pose publicada pelo mundo. Não use a odometria do controlador como verdade de referência. Envie `linear: {x: 0} angular: {z: 0}` em `/cmd_vel` ao terminar. Para comparação quantitativa, sincronize início e fim com o relógio da simulação e reinicie o mundo por caso. Validação headless no [Gazebo Harmonic em CI](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49941229603/job/153929497652): em reta, x passou de 0,1351 m para 0,4492 m em 2,089 s simulados, com y praticamente zero. Velocidade medida: 0,1503 m/s para referência de 0,1500 m/s. O teste automático não valida curva ou giro em Gazebo.

Reproduza o teste em reta com `bash gazebo_smoke.sh` neste diretório.

## Outros modelos MuJoCo

Execute com o mesmo ambiente Python do primeiro teste, a partir desta pasta.

| Modelo | Script | Resultados locais |
| --- | --- | --- |
| Ackermann | `python mujoco_ackermann.py` | Reta de 3 s: 0,5801 m vs alvo ideal de 0,600 m. Esterço de 30°: (0,5491; 0,1510) m e 31,22° vs (0,5672; 0,1684) m e 33,08°. |
| Mecanum | `python mujoco_mecanum.py` | Em 2 s: 0,326 m longitudinal, 0,294 m lateral e 15,18° de giro praticamente sem translação, em três casos independentes. |
| Bípede com rodas | `python mujoco_bipede_rodas.py` | A partir de 5° de inclinação, termina em −0,03° com controle após 3 s; sem controle, 81,52°, com pico de 90,70°. |

O Ackermann esterça as duas dianteiras com ângulos diferentes e usa transmissão equivalente a um diferencial nas rodas traseiras. O Mecanum tem doze roletes passivos por roda, aproximação geométrica simplificada, e obtém todos os movimentos por contato. No bípede com rodas, as pernas são articuladas, mas se mantêm na mesma configuração nominal: a base tem movimento longitudinal, altura e pitch; não são abordados roll, yaw, marcha ou saltos. O teste de equilíbrio é local, não demonstra robustez nem transferência para hardware.

A versão Gazebo destes três modelos ainda não está disponível. Não há RL no laboratório.
