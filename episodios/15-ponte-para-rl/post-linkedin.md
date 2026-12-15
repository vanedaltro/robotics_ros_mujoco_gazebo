O braço chegou perto do alvo. Mas passou rápido demais. Você marcaria como sucesso?

No episódio 15 de Robótica do Zero, transformei o mesmo braço em um ambiente Gymnasium. Mostro como observação, torque, recompensa e limite de tempo viram código. E faço a primeira recompensa à mão, antes de colocar qualquer rede neural no meio.

No MuJoCo, o MPC discreto teve erro angular médio menor: 8,23° contra 9,77°. Mas só conseguiu sustentar a posição em 15 de 48 cenários. O PID cumpriu o critério nos 48. A métrica que você escolhe muda o que chama de “melhor”.

O artigo traz um GIF dos dois braços, a diferença entre terminated e truncated e os cuidados para comparar uma futura política de Reinforcement Learning com os controladores clássicos. O teste foi em simulação; ainda não houve treino de uma política nem teste em um robô físico.

Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/15-ponte-para-rl

#Robótica #ReinforcementLearning #Gymnasium #MuJoCo #Controle
