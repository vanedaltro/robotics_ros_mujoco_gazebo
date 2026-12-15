# Roteiro: levar a malha para Gazebo Harmonic + ROS 2 Jazzy

Este roteiro indica os pontos de integração. As métricas do artigo são do modelo analítico e do MuJoCo; não são resultado de Gazebo.

1. No SDF, use uma base fixa ao mundo, um elo uniforme e junta revoluta em +z. Mantenha posição zero na horizontal, gravidade (0, −9,81, 0), massa 0,30 kg, centro em x = 0,15 m, inércia em z no centro 0,00225 kg·m² e damping da junta 0,02 N·m·s/rad. Aplique a mesma posição inicial para os dois modos. Não habilite outro controlador de posição nessa junta.
2. Configure [JointStatePublisher](https://gazebosim.org/api/sim/8/jointcontrollers.html) para expor ângulo e velocidade; alinhe a direção e a unidade com o MJCF. A ponte para ROS usa sensor_msgs/msg/JointState a partir do gz.msgs.Model nesse tópico. Descubra o tópico real do seu modelo com `gz topic -l`.
3. Configure [ApplyJointForce](https://gazebosim.org/api/sim/8/jointforcecmdcomponent.html) para o ombro. Ele recebe gz.msgs.Double no tópico /model/NOME_DO_MODELO/joint/ombro/cmd_force. Use a ponte de std_msgs/msg/Float64 do ROS para o Gazebo. Aplique ±0,60 N·m no controlador antes de publicar; não suponha que o plugin inclua esse limite. Use apenas um produtor de torque.
4. Use /clock com use_sim_time. Para aproximar o exemplo, use passos de 10 ms e uma atualização da malha por passo. Uma ponte ROS assíncrona pode repetir, atrasar ou pular amostras: registre a diferença e não atribua as métricas do MuJoCo a esse caminho. O código do artigo pressupõe Δt fixo; para medir em uma malha irregular, torne Δt parâmetro do integrador e use a diferença entre timestamps adquiridos, sem acumular duas vezes na mesma amostra.
5. Registre timestamp, q, ω, pedido, torque limitado e parcela I. Compare overshoot, acomodação e tempo saturado, acrescentando latência do sensor/ponte. Se comparar com estimativa por encoder/Kalman, mantenha uma execução com estado ideal como referência e dê a ambos os PIDs a mesma entrada.

Referência: [tipos e direções do ros_gz_bridge no Jazzy](https://docs.ros.org/en/jazzy/p/ros_gz_bridge/).
