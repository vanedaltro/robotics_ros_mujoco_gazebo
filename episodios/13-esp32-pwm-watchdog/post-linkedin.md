O primeiro teste do nosso braço robótico com ESP32 não usa motor. Usa um LED. 💡

No episódio 13 de Robótica do Zero, calculamos o torque do ombro à mão e transformamos a magnitude em PWM: +0,189245 N·m vira duty 323, cerca de 31,5%.

Depois interrompemos as leituras. No replay, a última amostra válida chega aos 100 ms. A duplicata não renova o prazo. Aos 180 ms, o LED apaga. Quando os dados válidos voltam, o duty volta a mudar.

No MuJoCo, a mesma pausa revela por que o teste com LED importa: no instante da recuperação, o braço estava a −11,61°, contra −0,43° com leituras contínuas. Apagar o PWM é simples; decidir o que é seguro para um braço de verdade é outro problema.

São seis testes e um replay que bate em Python, C, Go e Rust. A etapa seguinte é medir o PWM na placa; o ESP32 físico ainda não foi testado.

No artigo, deixei a conta, os diagramas e o GIF com o passo a passo.

Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/13-esp32-pwm-watchdog

#Robótica #ESP32 #MuJoCo #Gymnasium #SistemasEmbarcados
