# Laboratório 05: direção Ackermann

O ponto de referência é o centro do eixo traseiro. O eixo local +x aponta para a frente, +y para a esquerda e +z para cima. Ângulo de direção e yaw positivos correspondem à esquerda (anti-horário visto de cima). O ângulo virtual δ pertence à roda imaginária no meio do eixo dianteiro: nenhuma das duas juntas reais precisa ter exatamente esse ângulo.

## Da geometria às quatro rodas

1. Pelo triângulo da bicicleta: tan(δ) = L/R e κ = 1/R = tan(δ)/L. Usamos κ para não dividir por zero em linha reta.
2. Girando em torno do mesmo centro, os lados esquerdo e direito têm velocidades longitudinais v·aE e v·aD, em que aE = 1 − bκ/2 e aD = 1 + bκ/2.
3. Na frente, o cateto lateral adicional é v·Lκ. Portanto δE = atan2(Lκ, aE) e δD = atan2(Lκ, aD). Se δ for positivo, a roda esquerda está dentro da curva e vira mais.
4. Divida as velocidades tangenciais por r para encontrar as rotações em rad/s. Atrás use v·aE e v·aD; na frente use v·hypot(aE, Lκ) e v·hypot(aD, Lκ). Esse fator dianteiro é a hipotenusa. As rodas dianteiras podem ser passivas; a velocidade calculada descreve o rolamento ideal, não implica motor em todas.
5. A partir da origem com yaw zero, θ = vκt. Para κ não nulo, x = sen(θ)/κ e y = [1 − cos(θ)]/κ. As implementações usam a forma equivalente por meio ângulo para evitar cancelamento numérico perto da reta.

Com L = 0,60 m, b = 0,30 m, r = 0,05 m, δ = 30°, v = 0,20 m/s e t = 3 s: R ≈ 1,039 m, δE ≈ 34,01°, δD ≈ 26,77°, θ ≈ 33,08°, x ≈ 0,5672 m, y ≈ 0,1684 m. Se δ = 0, as quatro rodas apontam para a frente e x = 0,60 m. Se v = 0, mudar a direção por si só não faz o chassi girar.

## Rodar e verificar

```sh
python3 ackermann.py 0.2 0.5235987755982988 3
cc -std=c17 ackermann.c -lm -o /tmp/ackermann-c
c++ -std=c++20 ackermann.cpp -o /tmp/ackermann-cpp
go build -o /tmp/ackermann-go ackermann.go
rustc --edition=2021 ackermann.rs -o /tmp/ackermann-rust
python3 verificar.py
```

Cada executável recebe `v delta_rad t` e emite 11 valores CSV, nesta ordem: curvatura [1/m], yaw rate [rad/s], direção esquerda e direita [rad], rodas traseiras esquerda e direita [rad/s], rodas dianteiras esquerda e direita [rad/s], x e y [m], yaw [rad]. Use números finitos em escala física, |δ| ≤ 60° e t ≥ 0. v negativo representa marcha a ré. A referência de poses é sempre (0, 0, 0).

A fixture pode ser recriada com `python3 gerar_fixture.py`. Ela usa distâncias ao centro da curva e compara 12 casos com cinco implementações. Verifica também seis argumentos inválidos por linguagem. Esses são testes cinemáticos determinísticos, não uma reprodução de contato, rigidez, força, atraso, folga, derrapagem ou desempenho real.

## Ligação com espaço de estados

Use s = [x, y, ψ] e u = [v, δ]. O modelo contínuo é não linear: ẋ = v cosψ, ẏ = v senψ, ψ̇ = (v/L) tanδ. Em torno de um ponto nominal, A e B abaixo são Jacobianas, não matrizes de transformação geométrica:

| Linha | A: colunas x, y, ψ | B: colunas v, δ |
| --- | --- | --- |
| ẋ | 0, 0, −v senψ | cosψ, 0 |
| ẏ | 0, 0, v cosψ | senψ, 0 |
| ψ̇ | 0, 0, 0 | tanδ/L, v/(L cos²δ) |

Ao modelar uma trajetória nominal, avalie A e B nessa trajetória e aplique-as aos **desvios**. Se a posição e o yaw fossem medidos diretamente, o modelo de saída teria C = I₃, D = 0. Sensores reais medem outras grandezas; suas equações mudam C e D. Este exemplo trata v e δ como entradas já disponíveis; ao comandar torque, PWM ou um atuador de direção, incorpore a dinâmica correspondente.

## Artigo, animação e simuladores

- [Artigo com diagramas](../artigos/05-quatro-rodas-ackermann.md)
- [Animação](../assets/ep05-reta-e-curva.gif) e fonte `animar_ackermann.py` (Pillow, NumPy, Matplotlib).
- [MuJoCo: instruções, CSV e captura](MUJOCO.md).
- [Gazebo Harmonic: instruções do laboratório e verificador](../05-ackermann-gazebo/).
