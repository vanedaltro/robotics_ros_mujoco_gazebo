# Robótica do Zero #3: das juntas à ponta do braço

O ombro girou **30°** e o cotovelo, **60°**. Para onde aponta a garra? **90°**. A leitura do cotovelo é relativa ao primeiro elo, não à mesa. E onde a garra ficou? Vamos descobrir no papel, em código e no MuJoCo.

A **cinemática direta** (*forward kinematics*) transforma as leituras das juntas na **pose** da ferramenta: posição e orientação. É o que permite, por exemplo, dizer onde uma garra está em relação à mesa antes de pegar uma peça.

![Braço 2R com elos e juntas coloridos e a pose da ferramenta na matriz](assets/braco-e-matriz.png)

## 1. Faça a primeira conta sem matriz

O ombro está na origem. +X aponta à direita, +Y para cima no desenho e +Z sai da tela. Os dois eixos de rotação são paralelos a +Z. O ângulo positivo gira no sentido anti-horário. Com as duas juntas em zero, os elos apontam para +X.

Cada elo é a hipotenusa de um triângulo retângulo. Cosseno é cateto adjacente dividido pela hipotenusa, então o avanço horizontal do elo é **L cos θ**. Seno é cateto oposto dividido pela hipotenusa, então a subida é **L sen θ**. Para ângulos fora do primeiro quadrante, seno e cosseno já dão o sinal correto.

O elo 1 tem 30 cm e aponta a θ₁ = 30°. O elo 2 tem 20 cm e aponta a θ₁ + θ₂ = 90° em relação à base. Some as contribuições **no mesmo frame**:

| Trecho | Δx em cm | Δy em cm |
|---|---:|---:|
| Base → cotovelo | 30 × √3/2 ≈ 25,98 | 30 × 1/2 = 15 |
| Cotovelo → ponta | 20 × 0 = 0 | 20 × 1 = 20 |
| Base → ponta | **25,98** | **35,00** |

A ferramenta está em **(25,98; 35,00; 0) cm** e aponta a **90°**. Aqui o frame da ferramenta acompanha o último elo. Uma garra montada inclinada acrescentaria sua própria rotação fixa.

![Projeções dos elos e fórmulas de x e y para a pose de 30 e 60 graus](assets/angulos-e-projecoes.png)

## 2. Preencha a matriz olhando para o braço

Use vetores coluna. **Tᵢⱼ** transforma coordenadas do frame j para o frame i. O frame 0 está na base; o frame 1 tem origem no cotovelo e seu +x acompanha o elo 1; o frame 2 está na ponta e seu +x acompanha o elo 2. Para cada elo, gire θ em torno de z e avance L ao longo do novo x. No frame anterior, esse avanço aparece como **[L cos θ, L sen θ, 0]**: são as três primeiras entradas da última coluna. O bloco 3×3 tem como colunas as direções dos três eixos novos expressas no frame anterior.

```text
                 DIREÇÕES DOS EIXOS          ORIGEM
                [ cos θ    −sen θ    0     L cos θ ]
A(θ,L)       =  [ sen θ     cos θ    0     L sen θ ]
                [   0         0      1        0   ]
                [   0         0      0        1   ]
```

![Em azul e roxo, o ângulo de cada junta entra no bloco de rotação; em laranja, comprimento e ângulo entram na translação](assets/entradas-da-matriz.png)

Monte **A₁ = T₀₁** com 30° e 0,30 m, e **A₂ = T₁₂** com 60° e 0,20 m. Calcule **T₀₂ = A₁ @ A₂**. O produto age da direita para a esquerda sobre o vetor: frame 2 → frame 1 → frame 0. Para calcular o x final na mão, multiplique a primeira linha de A₁ pela última coluna de A₂. Faça o mesmo com a segunda linha para y:

```text
x = (√3/2 × 0,10) − (1/2 × 0,173205…) + 0,259807… = 0,259807… m
y = (1/2 × 0,10) + (√3/2 × 0,173205…) + 0,15      = 0,350000 m
```

As duas parcelas do segundo elo em x se cancelam porque ele aponta na vertical. Para ler a pose da ponta, multiplique T₀₂ pela origem local **[0, 0, 0, 1]ᵀ**: o resultado é a última coluna. O último **1** é a coordenada homogênea que permite incluir a translação, não a altura z. No GIF, acompanhe os ângulos nas juntas e x, y e z na última coluna.

![GIF: as juntas giram e a matriz, as coordenadas da ponta e a orientação mudam em sincronia](assets/cinematica-direta.gif)

## 3. Do plano para 3D: Denavit–Hartenberg clássico

DH é uma convenção para montar frames e descrever uma transformação por elo de uma cadeia serial. Primeiro atribua os eixos a partir das juntas. Depois preencha quatro parâmetros por elo:

| Parâmetro | Operação |
|---|---|
| θᵢ | Rotação em torno do z anterior; variável na junta rotativa |
| dᵢ | Translação ao longo do z anterior; variável na junta prismática |
| aᵢ | Translação ao longo do x do elo, na normal comum aos eixos z |
| αᵢ | Rotação em torno do x do elo; torção entre os eixos z |

Na convenção clássica, **Aᵢ = Rz(θᵢ) Tz(dᵢ) Tx(aᵢ) Rx(αᵢ)**. No nosso braço plano, d e α valem zero. As linhas da tabela, na ordem (θ, d, a, α), são **(θ₁, 0, 0,30 m, 0)** e **(θ₂, 0, 0,20 m, 0)**. Sobram as rotações z e as translações x que já fizemos na mão. Não misture DH clássico com DH modificado: a colocação dos frames e a ordem dos fatores mudam. [Referência: Peter Corke, Robot arm kinematics](https://petercorke.com/rvc3m/iii-robot-manipulators/7-robot-arm-kinematics/).

### Exemplo 3D: do desenho para as células

Na vista em perspectiva, **θ em azul** é o giro ao redor de z₀, **d em amarelo** é o deslocamento ao longo de z₀, **a em verde** é o avanço na direção de x₁ e **α em roxo** é a torção em torno de x₁. Esses quatro passos montam o frame 1 a partir do frame 0. É um exemplo geométrico separado do braço 2R plano: a sequência do GIF constrói o frame; não quer dizer que um robô real possa comandar os quatro parâmetros como juntas.

![Denavit–Hartenberg clássico em perspectiva: θ, d, a e α junto aos eixos do elo; à direita, pontos coloridos ligam parâmetros às células da matriz](assets/dh-classico-3d.png)

Na **última coluna**, entram x = a cos θ, y = a sen θ e z = d. No **bloco 3×3**, θ e α definem para onde apontam os eixos locais. Repare no quarto passo: quando só α muda, y₁ e z₁ giram em torno de x₁, mas a origem O₁ continua no mesmo lugar.

![GIF com os quatro passos do DH clássico em 3D, destacando a cada passo as células da matriz que dependem do parâmetro em movimento](assets/dh-classico-3d.gif)

Com **θ = 35°, d = 0,10 m, a = 0,30 m e α = 55°**, calcule x = 0,30 cos 35° ≈ **0,246 m**, y = 0,30 sen 35° ≈ **0,172 m** e z = **0,100 m**. Para preencher a linha 3 na mão, use o seno e o cosseno de α: **[0; 0,819; 0,574; 0,100]**. As três primeiras colunas da matriz abaixo são direções sem unidade; as três primeiras entradas da última coluna estão em metros.

```text
[ 0,819  −0,329   0,470   0,246 ]
[ 0,574   0,470  −0,671   0,172 ]
[ 0       0,819   0,574   0,100 ]
[ 0       0       0       1     ]
```

Para enxergar uma torção 3D, use θ = 0°, d = 0,10 m, a = 0,30 m e α = 90°. A origem local fica em (0,30; 0; 0,10) m, mas +y local aponta para +z da base. Um ponto a 0,20 m nesse +y local aparece em **(0,30; 0; 0,30) m**. É um teste separado, não uma pose extra do braço plano.

## 4. A mesma conta em Python, Go e Rust

Em NumPy, use **@** para multiplicar matrizes; **\*** multiplica elemento a elemento. Em Go e Rust, a matriz 4×4 é um array fixo e o produto é feito com soma dos produtos de uma linha por uma coluna. Todas as versões conferem o mesmo CSV.

```python
import numpy as np
from cinematica import dh

q1, q2 = np.deg2rad([30, 60])
A1 = dh(q1, 0, 0.30, 0)
A2 = dh(q2, 0, 0.20, 0)
T02 = A1 @ A2
print(T02[:3, 3])  # [0.25980762, 0.35, 0.0] em metros
```

[Código NumPy](cinematica.py) · [Go](go/main.go) · [Rust](rust/main.rs) · [Casos de teste](poses.csv)

## 5. Resultado do laboratório

**NumPy, Go e Rust passaram nas sete poses do CSV.** O teste de torção 3D também passou em NumPy. No MuJoCo, apliquei os ângulos no modelo do episódio 1 e comparei a posição e a matriz de orientação do site da ponta com a conta matricial. As sete poses bateram. O maior erro absoluto em uma coordenada foi **5,55 × 10⁻¹⁷ m**: arredondamento numérico, não precisão medida em hardware.

O teste usa mj_forward: calcula a pose sem avançar o tempo. O GIF também é calculado pelas equações; não simula motores, colisões ou torque. O [episódio 1](../01-elos-e-juntas/README.md) tem o ambiente Gymnasium e o roteiro de Gazebo com ROS 2. Não rodei a integração Gazebo nesta rodada.

**Tente na mão:** θ₁ = 90° e θ₂ = −90°. O primeiro elo sobe; o segundo aponta para +X. Você deve encontrar **(20; 30; 0) cm** e orientação de **0°**. Se não bater, confira o frame do cotovelo, os sinais, as unidades e a ordem do produto.

No próximo episódio, vamos inverter a pergunta: quais ângulos levam a ponta até o alvo? Algumas posições têm duas respostas; outras não têm nenhuma.
