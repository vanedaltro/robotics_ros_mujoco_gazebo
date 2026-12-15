O algoritmo podia estar certo, e ainda assim o braço recebia um comando calculado com uma leitura velha.

No episódio 12 de Robótica do Zero, abro o Bloco 3 com ROS 2 e Gazebo. Separei o braço em três papéis: quem publica posição e velocidade, quem decide o torque, e quem manda esse esforço à junta.

A parte mais importante do laboratório foi interromper as leituras. No replay em MuJoCo, a última amostra chegou em 190 ms e o watchdog zerou o torque em 270 ms. Aos 450 ms o braço estava a −41,44°. Parar de repetir um comando velho e manter o braço seguro são problemas diferentes.

O artigo tem a conta do torque à mão, diagramas, uma animação e um replay testado em Python, Go e Rust. A configuração de ROS 2 e Gazebo está no GitHub como roteiro; os números vieram do MuJoCo, não de uma execução com ROS.

https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/12-ros2-gazebo

#Robotica #ROS2 #Gazebo #MuJoCo #Controle
