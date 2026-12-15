Robótica do Zero #8.5 | O encoder ficou mudo. O robô parou de estimar?

No capítulo, faço a conta de Kalman à mão: prevejo posição e velocidade, corrijo se chegar leitura e mantenho a previsão se o pacote faltar. Depois saio do ângulo direto e mostro o EKF com seno, cosseno e Jacobiana.

No exemplo sintético, KF e EKF ficaram praticamente empatados em erro de posição. Para um encoder que já fornece ângulo, eu começaria pelo KF simples. O EKF passa a fazer sentido quando o próprio sensor mede uma função não linear do estado.

Diagrama animado e código em Python, Go, Rust e C: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/08-5-kalman

#Robotica #KalmanFilter #EKF #Sensores #Python #RustLang #GoLang #Embedded