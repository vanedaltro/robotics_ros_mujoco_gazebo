O braço simulado chega ao alvo. Aí você coloca 60 gramas na ponta e o controle já não consegue manter a posição horizontal.

A conta do episódio 14 explica por quê: o elo precisa de 0,44145 N·m. Com essa carga, precisa de 0,61803 N·m, mas o limite do exemplo é 0,60 N·m. Aumentar o ganho não cria torque.

No laboratório, ajustei um controlador no braço ideal e outro variando carga, atrito, atraso e erro de leitura. Em 64 cenários reservados, o erro médio caiu de 15,88° para 13,09°. Mas os dois completaram o critério final em 37/64 casos e falharam em todos os cenários extremos. Menos erro médio não é o mesmo que mais sucessos.

O artigo mostra a conta, um GIF com os braços lado a lado e como planejar a transferência para uma bancada real. O estudo foi feito em simulação; nenhum robô físico foi testado.

Código em Python, Rust, Go e C: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/14-sim-to-real

#Robótica #SimToReal #MuJoCo #Controle #Engenharia
