O PID pediu 1,10 N·m. O motor só entregava 0,60. Por que o braço passou do alvo mesmo assim?

No episódio 9 de Robótica do Zero, calculo à mão os primeiros 10 ms de um braço de um elo. Depois comparo o mesmo PID com e sem anti-windup, mantendo os ganhos e o limite do motor fixos.

No nosso laboratório, a ultrapassagem caiu de 7,53° para 3,16°. O tempo para entrar e ficar na faixa de ±0,60° caiu de 1,12 s para 0,83 s. O GIF mostra o braço, o torque e a parcela integral mudando junto.

Código testado em Python, Go, Rust e C, com exemplos em MuJoCo e Gymnasium:
https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/09-pid-anti-windup

#Robotica #PID #Controle #MuJoCo #Gymnasium #ROS2
