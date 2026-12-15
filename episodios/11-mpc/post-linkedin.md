O braço está quase no alvo. Parece bom, até você olhar a velocidade e perceber que ele não vai parar a tempo.

No episódio 11 de Robótica do Zero, usei as matrizes do extra 10.5 para calcular dois passos de MPC à mão. A primeira decisão foi acelerar e depois frear. Mas só o primeiro comando foi aplicado. Quando a nova leitura chegou com uma velocidade menor, o controlador descartou o freio e refez a conta.

Também comparei o MPC com PID e compensação de gravidade no mesmo braço do MuJoCo. Depois do impulso positivo, foram 27 amostras fora de ±2° com PID contra 4 com MPC. O MPC ainda passou do limite e ficou sem plano cinco vezes. Essa parte é tão importante quanto a melhora: impor um limite no modelo não faz o braço físico parar a tempo.

Tem conta à mão, diagramas, um GIF do replanejamento e código em Python, Go e Rust.

Artigo e laboratório: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/11-mpc

#Robotica #MPC #Controle #MuJoCo #Python
