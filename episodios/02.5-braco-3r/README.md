# Robótica do Zero 2.5: um braço 3D com três juntas

No episódio 2, o braço inteiro vivia num plano. Agora, uma junta na base escolhe **para onde** esse plano aponta. O ombro e o cotovelo escolhem **até onde e até que altura** a ponta chega. Vamos montar as três matrizes à mão, antes de usar Denavit–Hartenberg no episódio 3.

![Braço em vista 3D ao lado das matrizes. A base roxa é A1, o ombro verde é A2 e o cotovelo laranja é A3. O produto mostra a posição da ponta na última coluna.](assets/braco-3r-matrizes.png)

![Animação da base, ombro e cotovelo. Enquanto as juntas se movem, os ângulos, os elementos das matrizes e a posição da ponta mudam juntos.](assets/braco-3r-matrizes.gif)

## 1. Escolha os eixos antes dos números

O referencial {0} está no chão, com z para cima. A base, em **roxo**, gira em torno de +z e leva o ombro junto; o ombro está a **h = 0,10 m** de altura. A junta do ombro, em **verde**, inclina o primeiro elo de **L₁ = 0,30 m**. A do cotovelo, em **laranja**, inclina o segundo elo de **L₂ = 0,20 m** em relação ao primeiro. Os eixos de inclinação são horizontais e paralelos entre si, mas giram com a base. Nenhuma junta desliza.

Na pose zero, os dois elos apontam para +x. Usamos vetores-coluna e a regra da mão direita. Escolhemos **−y local** para as duas juntas de inclinação: um ângulo positivo faz a ponta subir. No código, os argumentos estão em graus; seno e cosseno recebem radianos.

```mermaid
flowchart LR
  O["{0} Chão"] -->|A1: altura h e giro q1 em +z| S["{1} Ombro"]
  S -->|A2: giro q2 em −y local e avanço L1| E["{2} Cotovelo"]
  E -->|A3: giro q3 em −y local e avanço L2| P["{3} Ponta"]
  classDef base fill:#473767,stroke:#bfacff,color:#fff
  classDef ombro fill:#14554f,stroke:#56e7c6,color:#fff
  classDef cotovelo fill:#6b4925,stroke:#ffc778,color:#fff
  class S base
  class E ombro
  class P cotovelo
```

O rótulo do diagrama caminha da base até a ponta. Cada matriz, quando aplicada a um vetor-coluna, converte as coordenadas no sentido inverso, do frame filho para o pai: A₃ leva {3} a {2}, A₂ leva {2} a {1}, e A₁ leva {1} a {0}.

## 2. Preencha cada 4×4

As três primeiras colunas dão a orientação dos eixos do frame filho. A quarta guarda a posição de sua origem em relação ao pai. A última linha é sempre `[0, 0, 0, 1]`.

Escreva `cᵢ = cos(qᵢ)`, `sᵢ = sin(qᵢ)`. `R` é rotação e `T` é translação homogênea.

**🟣 A₁ | Base**: `Tz(h) @ Rz(q₁)`. O ângulo entra no canto superior esquerdo (giro no plano xy); a altura fixa entra em (linha 3, coluna 4).

```text
[ c₁  −s₁   0   0 ]
[ s₁   c₁   0   0 ]
[  0    0   1   h ]
[  0    0   0   1 ]
```

**🟢 A₂ | Ombro**: `Ry(−q₂) @ Tx(L₁)`. O deslocamento do elo estava no x local; depois da rotação, as projeções no frame pai são `L₁c₂` em x e `L₁s₂` em z. É um triângulo retângulo no plano xz: L₁ é a hipotenusa e essas duas projeções são os catetos com sinal.

```text
[ c₂   0  −s₂   L₁c₂ ]
[  0   1    0      0 ]
[ s₂   0   c₂   L₁s₂ ]
[  0   0    0      1 ]
```

**🟠 A₃ | Cotovelo**: `Ry(−q₃) @ Tx(L₂)`. O formato é igual ao da matriz do ombro. Aqui o ângulo e o comprimento são do segundo elo, e as projeções são medidas **no frame do cotovelo**, não no chão.

```text
[ c₃   0  −s₃   L₂c₃ ]
[  0   1    0      0 ]
[ s₃   0   c₃   L₂s₃ ]
[  0   0    0      1 ]
```

### Antes de substituir os ângulos: a expressão simbólica

![Braço 3R com eixos, elos, juntas e as três matrizes simbólicas coloridas, incluindo x, y e z da ponta](assets/braco-3r-matrizes-simbolicas.png)

A linha 1 da quarta coluna dá **x**, a linha 2 dá **y** e a linha 3 dá **z**. Nas matrizes individuais, essas coordenadas são locais. Em **T₀₃ = A₁ A₂ A₃**, são medidas no mundo. A base usa **+z**; o ombro e o cotovelo usam **−y local**.

## 3. Faça a conta à mão: 90°, 0°, 90°

Primeiro escreva a cadeia na ordem **🟣 base × 🟢 ombro × 🟠 cotovelo**. Mantendo os parênteses de cada junta, a expressão completa é:

```text
T₀₃ = A₁ × A₂ × A₃
    = [Tz(h) × Rz(q₁)] × [Ry(−q₂) × Tx(L₁)] × [Ry(−q₃) × Tx(L₂)]
    = (A₁ × A₂) × A₃
```

![As três matrizes 4×4 coloridas na ordem base, ombro, cotovelo. A segunda linha mostra a matriz intermediária vezes a do cotovelo e destaca linha 2 vezes coluna 4: y igual a 0,30 m.](assets/produto-das-matrizes-3r.png)

No desenho, a segunda linha de A₁A₂ é `[1, 0, 0, 0,30]` e a quarta coluna de A₃ é `[0; 0; 0,20; 1]ᵀ`. Multiplique as posições correspondentes e some: `1×0 + 0×0 + 0×0,20 + 0,30×1 = 0,30 m`. Esse número vai na célula (2, 4), a coordenada y da ponta. Em NumPy, a expressão é `T03 = (A1 @ A2) @ A3`; `*` faria outra operação.

Os parênteses só escolhem qual produto calcular primeiro: `(A₁A₂)A₃ = A₁(A₂A₃)`. A ordem dos fatores não muda. Ao transformar um **ponto**, você lê da direita para a esquerda: A₃ age primeiro, depois A₂, depois A₁.

O ombro mantém o primeiro elo horizontal. O cotovelo levanta o segundo até a vertical. Como a base girou 90°, os 30 cm horizontais agora apontam para +y do chão. Some 10 cm da base e 20 cm do segundo elo: **ponta em (0; 30; 30) cm**.

```text
A₁                        A₂                        A₃
[ 0 −1  0  0    ]         [ 1  0  0  0,30 ]         [ 0  0 −1  0    ]
[ 1  0  0  0    ]    ×    [ 0  1  0  0    ]    ×    [ 0  1  0  0    ]
[ 0  0  1  0,10 ]         [ 0  0  1  0    ]         [ 1  0  0  0,20 ]
[ 0  0  0  1    ]         [ 0  0  0  1    ]         [ 0  0  0  1    ]

T₀₃ = (A₁ A₂) A₃
[ 0 −1  0  0    ]
[ 0  0 −1  0,30 ]
[ 1  0  0  0,30 ]
[ 0  0  0  1    ]
```

Para conferir apenas a posição, passe a origem da ponta por cada matriz, da direita para a esquerda:

1. A₃ leva `(0; 0; 0; 1)` a `(0; 0; 0,20; 1)`.
2. A₂ acrescenta 0,30 m no x desse frame: `(0,30; 0; 0,20; 1)`.
3. A₁ gira o x para o y da base e acrescenta h em z: `(0; 0,30; 0,30; 1)`.

### Checagem independente sem matrizes

O ângulo do segundo elo em relação ao plano horizontal é **q₂ + q₃**. Primeiro some as projeções horizontais e verticais no plano do braço:

```text
r = L₁ cos(q₂) + L₂ cos(q₂ + q₃)
z = h + L₁ sen(q₂) + L₂ sen(q₂ + q₃)
x = r cos(q₁)
y = r sen(q₁)
```

O valor r é a projeção horizontal **com sinal**; não é necessariamente uma distância positiva. Girar a base modifica x e y, mas não z. A matriz continua 4×4 e descreve a pose que o robô alcança. Com três graus de liberdade, não podemos, em geral, escolher três coordenadas de posição e ainda exigir uma orientação arbitrária da ferramenta.

## 4. Laboratório

Execute os exemplos no diretório deste episódio. Os cinco programas aplicam a mesma convenção; o arquivo de testes compara com a conta geométrica e a pose de referência. A simulação usa o mesmo braço, mas mede os resultados pela cadeia de corpos e juntas do MuJoCo. O laboratório foi validado com 32 poses: as cinco linguagens e o MuJoCo produziram as mesmas matrizes dentro de uma tolerância absoluta de 10⁻¹⁰. O wrapper passou no verificador do Gymnasium e reproduziu as 32 posições. Este episódio trata de cinemática direta, não de torque, colisão, controle ou hardware.

```bash
python3 braco_3r.py 90 0 90
bash check.sh

# Validação com MuJoCo e Gymnasium (em um ambiente virtual)
python -m pip install -r requirements-sim.txt
bash check.sh --mujoco
python gym_braco.py
```

![Captura do MuJoCo na pose de referência, com o primeiro elo na horizontal e o segundo na vertical.](assets/mujoco-3r.png)

**Captura do MuJoCo:** pose (90°, 0°, 90°), reproduzível com `python render_mujoco.py` (requer Pillow e um backend gráfico compatível).

O renderizador `animar.py` usa a matemática de `braco_3r.py`, Pillow, fontes DejaVu Sans e FFmpeg para gerar PNG, GIF e MP4. A imagem é uma projeção 3D calculada a partir das juntas, não uma captura do simulador.

### Gazebo Harmonic + ROS 2 Jazzy

No Ubuntu 24.04 com ROS 2 Jazzy e os pacotes `ros-jazzy-ros-gz-sim` e `ros-jazzy-ros-gz-bridge`, rode a partir da raiz do repositório:

```bash
source /opt/ros/jazzy/setup.bash
python3 scripts/verificar-gazebo.py 02.5
# Captura com câmera do Gazebo (requer suporte EGL)
python3 scripts/capturar-gazebo.py 02.5 --saida capturas-gazebo
# Exploração visual (requer interface gráfica)
gz sim episodios/02.5-braco-3r/gazebo/world.sdf
```

O modelo SDF usa o mesmo pedestal de 10 cm e elos de 30 cm e 20 cm. A ponte envia os três ângulos em radianos e recebe tanto o estado das juntas quanto a posição do link `ponta`. A comparação é com a posição medida na simulação, não outra avaliação da fórmula. O mundo usa gravidade zero e controladores de posição para isolar a cinemática; não representa torque, contato nem hardware real.

![Captura real do Gazebo do braço 3R em sua posição inicial, com os dois elos horizontais.](assets/gazebo-3r.png)

**Captura do Gazebo:** câmera nativa (Ogre2/EGL) na pose inicial (0°, 0°, 0°), gravada na [execução do CI](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49895602203). A captura estática não comprova o teste de movimento. Separadamente, o [teste de movimento](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49898897040/job/153779926646) passou em **quatro poses comandadas** por ROS 2, com erro de posição da ponta de 0,00 mm, 6,31 mm, 8,86 mm e 6,40 mm (limite de 10 mm). Na pose da conta à mão, (90°, 0°, 90°), medimos (−0,00319; 0,30368; 0,29599) m contra (0; 0,30; 0,30) m. Esse teste mede o braço em movimento sob controle de posição; não é a comparação cinemática exata de 32 poses prescritas no MuJoCo.

[Consulte as execuções anteriores e futuras do laboratório Gazebo](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/workflows/gazebo-ep025.yml).

**Exercício:** mantenha q₂ = 0° e q₃ = 90°, mas coloque q₁ = −90°. Qual coordenada muda de sinal? Confira no código: a ponta deve ir para `(0; −0,30; 0,30) m`.

[Baixe a animação em MP4](assets/braco-3r-matrizes.mp4) · [Volte ao episódio 2 no LinkedIn](https://www.linkedin.com/pulse/rob%C3%B3tica-do-zero-2-frames-rota%C3%A7%C3%B5es-e-matrizes-santos-daltro-wgauf/) · [Siga para Denavit–Hartenberg](../03-cinematica-direta/) · [Referência: Modern Robotics, transformações homogêneas](https://modernrobotics.northwestern.edu/nu-gm-book-resource/3-3-1-homogeneous-transformation-matrices/)
