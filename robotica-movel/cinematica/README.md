# Cinemática ideal de três bases móveis
Use metros, segundos e radianos. No chassi, +x aponta para a frente, +y para a esquerda e +z para cima. Guinada positiva é anti-horária vista de cima. As velocidades de roda são assinadas de modo que valores positivos correspondam ao rolamento para a frente.

- **Diferencial:** raio das rodas r, bitola b, velocidades esquerda/direita l,h. A velocidade longitudinal é r(l+h)/2 e a guinada é r(h−l)/b. A integração exata para comandos constantes usa o seno cardinal: Δp = v·dt·sinc(ω·dt/2)·[cos(θ+ω·dt/2), sen(θ+ω·dt/2)]. Para r=0,05, b=0,30, l=2 e h=4, o raio é 0,45 m e após 3π/2 segundos a pose é (0,45 m; 0,45 m; π/2).
- **Ackermann:** o modelo bicicleta usa o ângulo da roda virtual dianteira δ e a distância entre eixos L. A guinada é v·tan(δ)/L no centro do eixo traseiro. Com L=0,60 m e δ=30°, o raio é 1,039 m. Mesmo esterçado, o chassi não gira se v=0.
- **Mecanum em X:** velocidades na ordem dianteira esquerda, dianteira direita, traseira esquerda, traseira direita. k é a soma da meia distância longitudinal e da meia bitola. A matriz roda←chassi é 1/r vezes as linhas (1,−1,−k), (1,+1,+k), (1,+1,−k), (1,−1,+k). A operação inversa usa a pseudoinversa para recuperar (vx, vy, ω); a quarta leitura pode ser redundante e uma inversa cinemática não corrige escorregamento. Inverta os sinais necessários se a montagem ou a convenção do encoder mudar.

`python3 verify.py` compila e executa os exemplos em Python, C17, C++20, Go e Rust 2021 e compara as saídas com 10 linhas analíticas de referência. Requer os compiladores correspondentes no PATH.

A cinemática descreve poses sem modelar torque, atrito, contato real, controlador ou motores. As referências aqui não são resultados medidos em MuJoCo ou Gazebo.
