# Robótica do Zero #2: frames, rotações e matrizes

O braço de dois elos do [episódio 1](../01-elos-e-juntas/artigo.md) continua o mesmo: 30 cm no ombro e 20 cm no cotovelo. A novidade é escrever, numa única matriz, **onde está a origem de cada frame e para onde apontam seus eixos**.

![A mesma ponta em dois grids: (20; 0) cm no cotovelo e (30; 20) cm na base](assets/mesmo-ponto.png)

## 1. Um ponto, dois sistemas de coordenadas

O ponto a 20 cm do cotovelo ao longo do segundo elo pode ser escrito como (0,20; 0) no frame que acompanha o elo. Se o cotovelo estiver em (0,30; 0) na base e o elo estiver girado 90°, o mesmo ponto estará em (0,30; 0,20) na base. O ponto não mudou; mudou o referencial usado para descrevê-lo. Chamamos de **T(base, elo 2)** a pose desse frame vista da base: a origem fica no cotovelo e o eixo x segue o **segundo** elo. Para converter coordenadas, a direção da operação é **cotovelo → base**: entram números medidos a partir do cotovelo, saem números medidos a partir da base.

Usaremos vetores coluna. O ângulo positivo gira do eixo +x para +y, em sentido anti-horário visto do +z. Em código, ângulos em radianos e distâncias em metros.

## 2. Da rotação à matriz homogênea

![O braço ao lado da matriz. A seta azul é a coluna do eixo x local, a roxa é a coluna do eixo y local e as projeções laranja são a coluna de posição](assets/robo-colunas.png)

Leia a figura por colunas: **① x local** é (0; 1) na base, **② y local** é (−1; 0) na base, e **③ posição** é (0,30; 0,20) em metros. As duas primeiras colunas são direções, não comprimentos dos elos.

Os eixos de um frame girado de θ, vistos no frame de referência, são (cos θ, sen θ) e (−sen θ, cos θ). O eixo y girado é o eixo x girado rotacionado mais 90°: (a, b) vira (−b, a). Colocar os dois eixos nas duas primeiras colunas dá a rotação. Acrescentar a origem (tₓ,tᵧ) na terceira coluna inclui a translação. O 1 em [x,y,1] faz a translação entrar na multiplicação.

```text
             [ cos θ   −sen θ   tₓ ] [ x ]   [ x cos θ − y sen θ + tₓ ]
T(θ,t) · p = [ sen θ    cos θ   tᵧ ] [ y ] = [ x sen θ + y cos θ + tᵧ ]
             [   0        0      1 ] [ 1 ]   [            1            ]
```

Para transformar uma **direção** (um deslocamento entre dois pontos), use [dx,dy,0]: ela roda, mas não recebe translação.

## 3. Faça a conta à mão

![Braço, juntas e matrizes lado a lado: A₁ é a transformação entre cotovelo e base, A₂ entre ponta e cotovelo, e o produto posiciona a ponta na base](assets/robo-composicao.png)

Use a transformação de cada elo A(q,L)=R(q)·Dₓ(L). Isso quer dizer “o deslocamento de comprimento L segue o eixo que a junta já girou”. A coluna de translação é (L cos q, L sen q). Escrevemos T = A(q₁,L₁)·A(q₂,L₂). O frame do meio também fica no cotovelo, mas segue o **primeiro** elo. É outro frame, diferente do da seção 1: ligá-los é girar q₂, e T(base, elo 2) = A₁·R(q₂). Por isso a ponta é (0,20; 0) lá e (0; 0,20) aqui, na última coluna de A₂.

Para aplicar T ao ponto da ponta, o fator da direita age primeiro; na leitura de frames, a cadeia liga ponta → cotovelo → base.

Para q₁=0°, q₂=90°, substitua cos 0°=1, sen 0°=0, cos 90°=0 e sen 90°=1:

```text
        A₁                    A₂                      T
[ 1   0   0,30 ]     [ 0  −1   0    ]      [ 0  −1   0,30 ]
[ 0   1   0    ]  ×  [ 1   0   0,20 ]   =  [ 1   0   0,20 ]
[ 0   0   1    ]     [ 0   0   1    ]      [ 0   0   1    ]
```

A entrada x da última coluna é 1×0 + 0×0,20 + 0,30×1 = **0,30**. A entrada y é 0×0 + 1×0,20 + 0×1 = **0,20**. Multiplicar por [0,0,1] (origem do frame da ponta) seleciona essa coluna.

Agora mude o ombro para +90° e o cotovelo para −90°. As rotações se cancelam. A₁ contribui (0; 0,30); a translação local de A₂, (0; −0,20), é girada +90° por A₁ e se torna (0,20; 0). A soma dá **(0,20; 0,30)**, com orientação final zero. Em geral, a translação composta é t₁+R₁t₂.

## 4. Por que a ordem não pode mudar?

Experimente com o ponto (1; 0). Primeiro desloque 2 em +x, depois gire 90°: (1;0) → (3;0) → **(0;3)**. Inverta: (1;0) → (0;1) → **(2;1)**. R·D e D·R são transformações distintas. Trace as duas setas no papel antes de rodar o código.

![A ordem muda o resultado](assets/ordem.svg)

### Veja a matriz mudar

![GIF do braço e da matriz, com x, y e z rotulados e a posição destacada na última coluna](assets/braco-matriz-xyz.gif)

Na 3×3 do braço plano, a terceira coluna recebe x e y. No quadro 4×4 da animação, a quarta coluna recebe x, y e z; z é zero neste exemplo. O [quadro fixo](assets/onde-preencher-xyz.png) mostra onde preencher cada valor. Esta é uma animação das equações, não uma gravação do simulador. [Script gerador](assets/animar_matriz_xyz.py).

## 5. O que muda em 3D?

O bloco de rotação vira 3×3 e a translação tem três entradas: T = [[R, t], [0,0,0,1]], uma matriz 4×4 aplicada a [x,y,z,1]. A direção de um eixo e a ordem dos giros passam a importar também dentro de R: em geral, girar em x e depois em z difere de inverter esses giros. A regra de composição dos frames é a mesma.

## 6. Do papel ao simulador

O [laboratório](README.md) lê as mesmas cinco poses de referência do episódio 1. O Python usa multiplicação matricial explícita, e Go e Rust repetem a conta. A opção MuJoCo + Gymnasium compara com o site da ponta lido do simulador, não com outra chamada da mesma fórmula. O modelo Gazebo + ROS 2 é o mesmo do episódio 1: a leitura de juntas serve para inspecionar os ângulos; a ponta calculada por esse leitor não é medição independente de Gazebo.

### A mesma multiplicação em Python, Go e Rust

| Implementação | Produto matricial |
| --- | --- |
| [Python + NumPy](matrizes_numpy.py) | `T = elo(q1, 0.30) @ elo(q2, 0.20)` |
| [Python puro](matrizes.py) | `T = mm(elo(q1, .30), elo(q2, .20))` |
| [Go](go/main.go) | `t := mult(elo(q1, 0.30), elo(q2, 0.20))`, usando `[3][3]float64` |
| [Rust](rust/main.rs) | `let t = mult(elo(q1, 0.30), elo(q2, 0.20));`, usando `[[f64; 3]; 3]` |

No NumPy, `@` faz o produto de matrizes; `*` multiplica elemento por elemento. Em Go e Rust, a função `mult` implementa a mesma regra de linha por coluna, sem dependências externas. Os quatro exemplos usam o mesmo CSV com cinco poses. A versão NumPy confere também as matrizes completas contra Python puro e as duas ordens do exemplo acima.

**Exercício:** use 30° no ombro e 60° no cotovelo. Antes de olhar o CSV, calcule a última coluna e explique por que a segunda contribuição para x é zero. Resultado: **(0,259808; 0,35) m**.

Referência: [Modern Robotics: transformações homogêneas](https://modernrobotics.northwestern.edu/nu-gm-book-resource/3-3-1-homogeneous-transformation-matrices/).
