Dois braços começam em 0°. O encoder diz a mesma coisa nos dois, e os motores recebem o mesmo torque. Então por que um sobe e o outro desce?

Faltava uma informação: a velocidade.

No extra 10.5 de Robótica do Zero, a gente calcula à mão o próximo movimento da junta e transforma essa conta nas matrizes A, B, C e D. Depois, no braço de dois elos, eu mostro onde o Jacobiano entra e por que ele não é a matriz que prevê o movimento no tempo.

O detalhe que me fez gostar deste laboratório: na mesma pose, a aproximação do Jacobiano errou só 0,0164 mm com uma mudança pequena, mas 57,74 mm com uma maior. As duas pontas aparecem lado a lado no diagrama.

O código está em Python/NumPy, Go e Rust, com validação no MuJoCo e um GIF que mostra os ângulos mudando.

Artigo com o cálculo: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/blob/main/episodios/10-5-espaco-de-estado/artigo.md
Código e instruções: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/10-5-espaco-de-estado

#Robotica #Controle #StateSpace #MuJoCo #Python
