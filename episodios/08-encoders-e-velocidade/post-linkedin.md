Robótica do Zero #8 | Quando 4095 vira 2, o braço voltou?

O contador de um encoder de 12 bits deu a volta. O braço avançou três contagens, mas a subtração direta faria o controlador enxergar quase uma volta para trás.

Neste episódio eu mostro a conta à mão e animo a passagem pelo zero. Também simulo pacote perdido: usar 10 ms no lugar dos 20 ms que realmente passaram dobra a velocidade estimada.

Na simulação com ruído, passar de um para quatro intervalos baixou o erro de 26,82 para 6,99°/s. A janela mais longa também reage mais devagar quando a velocidade muda. É essa troca que vale entender antes de pôr um filtro no PID.

O laboratório injeta ruído, quantização e perdas no Python. O artigo também mostra como reaproveitar o mesmo encoder virtual no Gazebo com ROS 2, um caminho que ainda não executei.\n\nCódigo em Python, Go e Rust, com laboratório em MuJoCo e Gymnasium:
https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/08-encoders-e-velocidade

#Robotica #Encoders #MuJoCo #Gymnasium #Python #GoLang #RustLang
