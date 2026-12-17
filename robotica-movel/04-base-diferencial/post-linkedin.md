Se a roda direita gira duas vezes mais rápido, por que o robô não vira exatamente os 90° que eu pedi?

No episódio 4 de Robótica Móvel do Zero, calculo a curva à mão: rodas a +2 e +4 rad/s, raio de 5 cm, bitola de 30 cm. O modelo ideal chega a 90°. No MuJoCo, a odometria das rodas indica 88,03°, mas a pose do chassi no mundo mostra 85,17°.

Olhar só para o alvo não diz onde a diferença apareceu. Primeiro comparei o comando com o que as rodas realmente giraram. Depois comparei o que as rodas preveem com o movimento do chassi.

Tem animação de reta, giro e curva, a conta da matriz e código em Python, C, C++, Rust e Go. O laboratório é de simulação, não de hardware.

Artigo: inserir o link após publicação.
Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/robotica-movel-ep04/robotica-movel/04-base-diferencial

#Robótica #Odometria #MuJoCo #RobóticaMóvel #Engenharia
