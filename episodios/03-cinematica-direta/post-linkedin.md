Robótica do Zero #3 | Cinemática direta: das juntas à ponta do braço

O ombro girou 30° e o cotovelo, 60°. Para onde aponta a garra? 90°. A leitura do cotovelo é relativa ao primeiro elo, e é aí que muita conta dá errado.

Neste episódio, começamos pelas projeções de um triângulo, colocamos os números na matriz 4×4 e chegamos à mesma posição no papel, em código e no MuJoCo. No GIF, dá para acompanhar os ângulos nas juntas e ver as coordenadas mudarem na última coluna da matriz.

Também incluí um GIF em 3D para mostrar como θ, d, a e α entram na matriz de Denavit–Hartenberg. A torção α muda a orientação sem deslocar a origem do elo.

As versões em NumPy, Go e Rust passaram pelas mesmas sete poses. No MuJoCo, conferimos também a orientação.

Artigo, GIF e código: https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/blob/main/episodios/03-cinematica-direta/artigo.md

#Robotica #CinematicaDireta #Python #GoLang #RustLang #MuJoCo
