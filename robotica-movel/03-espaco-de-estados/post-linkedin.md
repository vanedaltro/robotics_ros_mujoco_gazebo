Por que o carrinho acelera depois que a gente baixa a meta?

No episódio 3 de Robótica Móvel do Zero, pedi 3 m/s de um motor que só consegue sustentar 2 m/s. Depois baixei a meta para 1 m/s. O PI sem proteção tinha acumulado tanto erro que, no MuJoCo, a velocidade ainda subiu até 1,75 m/s.

Com anti-windup, o tempo de acomodação nessa mesma bancada caiu de 10,89 s para 8,24 s. Mesmos ganhos, mesmo limite de torque. Só mudei quando a integral podia acumular.

No artigo eu mostro como tirar A, B, C e D das forças do carrinho e faço os dois primeiros passos à mão. Tem animação e código em Python, C, C++, Rust e Go. A bancada é de um eixo: o teste não mede aderência do pneu.

Artigo: inserir o link após publicação.
Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/robotica-movel-ep03/robotica-movel/03-espaco-de-estados

#Robótica #Controle #MuJoCo #Python #Engenharia
