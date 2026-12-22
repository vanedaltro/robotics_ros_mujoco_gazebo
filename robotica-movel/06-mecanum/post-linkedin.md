Um carrinho Mecanum pode passar no teste em reta mesmo com os roletes montados ao contrário.

No episódio 6 de Robótica Móvel do Zero, vimos isso no MuJoCo: a mesma entrada que deveria mandar o carrinho para a esquerda levou a montagem antiga 37,19 cm para a direita. Corrigimos a orientação dos roletes, sem mudar o comando, e ele foi 37,13 cm para a esquerda.

O Gazebo também confirmou os três sentidos com a montagem corrigida. No teste lateral, o ideal era 40 cm. Medimos 37,13 cm no MuJoCo e 34,85 cm no Gazebo, ambos para a esquerda. A matriz acerta o sentido, mas o contato com o chão faz diferença na distância.

No artigo, eu mostro como tirar os sinais da matriz à mão, por que quatro encoders dão só três movimentos independentes e o que acontece quando um motor chega no limite.

Artigo: (link após publicação)
Código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/robotica-movel-ep06/robotica-movel/06-mecanum

#Robótica #Mecanum #EngenhariaDeControle #MuJoCo #Gazebo
