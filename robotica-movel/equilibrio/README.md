# Equilíbrio de um bípede sobre rodas
Comece pelo movimento para frente e para trás, visto de lado. Use um pêndulo invertido sobre uma base horizontal cuja aceleração ideal u pode ser comandada diretamente. As pernas ficam travadas e simétricas, o contato não escorrega e a massa do pêndulo é idealizada. A aceleração u não é torque.

## Da física ao espaço de estados
Seja θ a inclinação do corpo, positiva para a frente, e ℓ a altura efetiva do centro de massa acima do eixo. A equação ideal é θ''=(g·senθ−u·cosθ)/ℓ. Perto de θ=0, use senθ≈θ e cosθ≈1, de modo que θ''=(g·θ−u)/ℓ. Com s=[x,v,θ,ω], temos:

```text
A = [[0,1,0,0],       B = [ 0   ]
     [0,0,0,0],           [ 1   ]
     [0,0,0,1],           [ 0   ]
     [0,0,g/ℓ,0]]         [-1/ℓ ]
s' = A·s + B·u
```

A gravidade amplia a inclinação. Acelerar a base em direção à inclinação faz o apoio buscar o corpo. Com u=k·θ+d·ω, a dinâmica da postura fica θ''+(d/ℓ)θ'+((k−g)/ℓ)θ=0. Para ℓ>0, a postura é localmente estável se k>g e d>0. Isso **não** estabiliza a posição ou a velocidade da base; seria preciso outra malha (ou realimentação do estado completo).

## Experimento
ℓ=0,5 m; g=9,81 m/s²; θ inicial=0,05 rad; ω inicial=0; horizonte de 2 s; passo de 1 ms. Usamos Euler semimplícito: atualizamos as velocidades primeiro e as posições depois.
1. Sem controle (k=0,d=0): o modelo diverge.
2. Com PD (k=18,d=3): θ converge para perto de zero.
3. Com ganho insuficiente (k=9,d=3): o amortecimento não compensa a gravidade. A postura continua instável.

`python3 verify.py` compila e roda Python, C17, C++20, Go e Rust 2021, compara os estados e verifica θ contra a solução contínua. A previsão após grandes inclinações apenas sinaliza a divergência da aproximação linear; **não é um ângulo físico de queda**.

## Onde entram as juntas das pernas?
Podemos calcular a posição do eixo da roda em relação ao quadril no plano x–z: para ângulos medidos do eixo +x para +z, x=L₁cos(q₁)+L₂cos(q₁+q₂) e z=L₁sen(q₁)+L₂sen(q₁+q₂). É a mesma cadeia 2R da série, aplicada à perna. Ao liberar as juntas, muda a geometria e muda a altura efetiva do centro de massa, que não é simplesmente a altura do quadril. Para modelar o robô completo precisamos também de massas, inércias, contatos e dinâmica dos atuadores. Este exemplo não substitui a simulação em MuJoCo ou Gazebo nem representa um robô físico.
