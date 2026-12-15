O braço já chegou na horizontal, está parado e o erro é zero. Quanto torque o PD manda? Zero. Quanto a gravidade pede para mantê-lo ali? 0,44145 N·m no nosso exemplo.

No episódio 10 de Robótica do Zero, calculo esse torque à mão e mostro como somá-lo ao feedback. O GIF compara três respostas do braço, e o laboratório separa o efeito de conhecer a carga do limite físico do motor.

Com 40 g conhecidos, o braço simulado chegou à horizontal. Com 100 g, teria de gerar 0,73575 N·m para se sustentar, mas o motor só entrega 0,60. Nem um modelo perfeito muda essa conta.

Código em Python, Go, Rust e C, com MuJoCo e Gymnasium:
https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/10-feedforward-gravidade

#Robotica #Controle #Feedforward #MuJoCo #Gymnasium #ROS2
