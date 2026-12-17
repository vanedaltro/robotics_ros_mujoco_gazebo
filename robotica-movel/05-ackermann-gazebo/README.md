# Episódio 5: direção Ackermann no Gazebo Harmonic

No SDF, o referencial do link `chassi` é o centro do eixo traseiro (a caixa e seu
centro de massa estão deslocados 30 cm para a frente). A distância entre eixos
é 60 cm, a bitola 30 cm e o raio de cada roda 5 cm. No referencial do carro,
+x aponta para a frente, +y para a esquerda, +z para cima. O solo e as quatro
rodas têm geometrias de contato; a simulação não força uma trajetória.

## Reproduzir

Com Gazebo Harmonic, cabeçalhos de gz-sim8/gz-plugin2, CMake, C++17 e Python 3:
```sh
# No contêiner ROS Jazzy, quando aplicável:
source /opt/ros/jazzy/setup.bash
bash robotica-movel/05-ackermann-gazebo/executar.sh ./saida-ep05
```

O laboratório gera outro SDF a partir do modelo interativo e substitui seu plugin
`AckermannSteering` por `AckermannLab`. O plugin de laboratório aplica as mesmas
velocidades sem depender do instante em que uma mensagem `cmd_vel` chega. O
replay **não é um teste do plugin de fábrica nem da ponte ROS 2**. No modelo
interativo, o limite de esterçamento do plugin foi ajustado para 0,62 rad para
que seu cálculo de raio mínimo não recorte o caso de 30° virtual. Os limites
mecânicos das juntas continuam ±0,7 rad.

Em cada execução: 0,5 s para acomodar o chassi e alinhar rodas dianteiras,
mais 3 s a 0,20 m/s. As rodas dianteiras são passivas na rolagem, mas o ângulo
de suas juntas verticais é controlado. As rodas traseiras recebem referências
diferentes na curva e iguais em reta. Cada CSV contém posição e yaw do chassi
no mundo, ângulos dianteiros e posição das juntas traseiras.

- **Reta:** ângulos dianteiros de 0°; ambas as rodas traseiras a 4 rad/s.
  A referência ideal do centro do eixo traseiro termina em (0,60; 0) m e 0°.
- **Curva esquerda:** 30° é o ângulo da roda *virtual* no centro do eixo
  dianteiro. A roda esquerda aponta mais para dentro e gira em ângulo
  maior do que a direita. O raio ideal é 0,60/tan(30°) ≈ 1,039 m; a pose
  ideal é (0,567; 0,168) m e aproximadamente 33,08°.

O verificador transforma o deslocamento global na pose local do início da
janela (depois do assentamento). As tolerâncias de verificação são 2° nos
ângulos dianteiros, 0,35 rad/s nas velocidades médias das rodas traseiras,
10 cm e 12° na pose registrada. São tolerâncias de um laboratório de física,
não precisão de um protótipo real. O JSON guarda resíduos, não só passa/falha.


## Resultados no GitHub Actions

Reta: 59,58 cm (ideal 60 cm); curva esquerda: (55,76; 16,45) cm e 32,10° (ideal 56,72 cm; 16,84 cm e 33,08°). [Log e medições](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50097957298/job/154461583853).

![Movimento capturado pela câmera real do Gazebo](../assets/ep05-gazebo-real.gif)

A [captura headless](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50097957591) usa a mesma curva com câmera Ogre2. Foram verificados 71 quadros. O aviso de limite posicional no controle de velocidade não invalida essas medições de pose, mas impede tratar o controlador didático como verificação dos fins de curso.
