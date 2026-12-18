Nosso robô ficou em pé. E foi embora.

No episódio 7 de Robótica Móvel do Zero, o PD corrigiu a inclinação, mas o robô não tinha nenhum motivo para voltar ao ponto de partida. No modelo reduzido, depois de 5 segundos, a base estava a 86,37 cm do início e ainda se movia. Com LQR e feedback de posição e velocidade, ficou a menos de 1 mm do início.

No MuJoCo, repetimos a pergunta com torque nas rodas: o PD terminou 57,42 cm à frente. A realimentação de estado ajustada para torque voltou praticamente ao ponto inicial. No Gazebo, o PD ajustado terminou em pé, mas 25,43 cm à frente; com LQR, a base voltou a menos de 1 mm da origem. São duas simulações diferentes, não um teste em hardware.

No artigo eu mostro a conta de uma perna de dois elos, como montar A e B e o que o LQR faz na prática. O laboratório tem Python, C, C++, Rust e Go.

Artigo: inserir link depois da publicação.
Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/robotica-movel-ep07/robotica-movel/07-equilibrio-rodas

#Robótica #EngenhariaDeControle #LQR #MuJoCo #Gazebo
