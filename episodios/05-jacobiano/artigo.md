# Robótica do Zero #5: Jacobiano e o que muda quando o braço estica

Você quer que a garra vá **2 cm/s para a direita**. Com o cotovelo dobrado, pode haver uma combinação de velocidades nas juntas que funciona. Agora estique o braço para a direita. Nesse instante, girar o ombro ou o cotovelo só faz a ponta começar a subir ou descer. A direção horizontal desapareceu da lista de movimentos **instantâneos**, mesmo com os dois motores disponíveis.

O **Jacobiano** é a matriz que explica isso. No [episódio 4](../04-cinematica-inversa/artigo.md), a pergunta era “que ângulos alcançam este ponto?”. Agora vamos perguntar “com o braço nesta pose, o que um pequeno giro faz com a ponta?”. É a ponte entre cinemática, controle de velocidade e a cinemática inversa numérica.

## 1. Derive uma coluna por vez

O braço continua com L₁ = 0,30 m e L₂ = 0,20 m. O ombro gira q₁ e o cotovelo gira q₂ em relação ao primeiro elo. Ângulo positivo é anti-horário no plano XY. A cinemática direta da posição, em metros, é:

```text
x = L₁ cos q₁ + L₂ cos(q₁ + q₂)
y = L₁ sen q₁ + L₂ sen(q₁ + q₂)
```

Derive x e y em relação a **q₁**, mantendo q₂ fixo: isso preenche a primeira coluna de J. Depois derive em relação a **q₂**, mantendo q₁ fixo. Na segunda coluna, o termo do primeiro elo dá zero porque ele não depende de q₂. Lembre: derivada de cosseno é −seno, de seno é cosseno, e o ângulo no cálculo está em **radianos**.

```text
                 giro de q₁               giro de q₂
x   [ −L₁ sen q₁ − L₂ sen(q₁ + q₂)     −L₂ sen(q₁ + q₂) ]
y   [  L₁ cos q₁ + L₂ cos(q₁ + q₂)      L₂ cos(q₁ + q₂) ]
```

Outra forma de enxergar: se a ponta P está em (x, y) e a junta tem centro O, girar a junta desloca P numa direção perpendicular a P − O. No plano, rotacionar esse vetor 90° dá **[−(y − Oᵧ); x − Oₓ]**. Para a primeira coluna, O é o ombro; para a segunda, O é o cotovelo. Essa leitura liga cada coluna a uma junta real.

![Braço e matriz lado a lado: a seta azul e a primeira coluna mostram um pequeno giro no ombro; a seta roxa e a segunda coluna mostram o cotovelo](assets/colunas-do-jacobiano.png)

## 2. Faça a conta com 1° na mão

Na pose do episódio 3, **q₁ = 30° e q₂ = 60°**. A ponta está em (0,2598076; 0,3500000) m. Use sen 30° = 0,5, cos 30° = √3/2, sen 90° = 1 e cos 90° = 0:

```text
J = [ −0,350000  −0,200000 ]  m/rad
    [  0,259808   0,000000 ]

Giro de +1° só no ombro:   Δp ≈ J[:, 0] × π/180 ≈ (−0,61; +0,45) cm
Giro de +1° só no cotovelo: Δp ≈ J[:, 1] × π/180 ≈ (−0,35;  0,00) cm
```

Esse “quase” importa: **Δp ≈ J Δq** descreve deslocamentos pequenos. Para um giro grande, calcule a pose nova com a cinemática direta ou atualize J a cada passo. Para velocidades instantâneas, a relação da regra da cadeia é **ṗ = J(q) q̇**. Metros por radiano vezes radianos por segundo dão metros por segundo. Aqui J é o Jacobiano **da posição**; se quisermos também a velocidade angular da garra, acrescentamos a linha [1, 1].

## 3. O que some na singularidade?

Para calcular o determinante, faça J₁₁J₂₂ − J₁₂J₂₁. Os termos em L₂² se cancelam. Sobra L₁ L₂ [sen(q₁ + q₂) cos q₁ − cos(q₁ + q₂) sen q₁] = **L₁ L₂ sen(q₂)**. Ele zera quando q₂ = 0° (estendido) ou 180° (dobrado). A matriz perde **posto**, que é o número de direções diferentes que as colunas alcançam. Aqui ele cai de 2 para 1: as duas colunas passam a apontar na mesma linha, eventualmente em sentidos opostos. Por exemplo, no braço estendido com q₁ = 0°:

```text
J = [ 0     0   ]
    [ 0,50  0,20 ]
```

Qualquer velocidade das juntas dá vₓ = 0 naquele instante. Isso não quer dizer que a ponta jamais possa voltar para dentro: se o braço começa a dobrar, sua posição em x muda em segunda ordem e surge uma direção radial de primeira ordem quando ele sai da singularidade.

![Braço estendido para a direita: todas as velocidades instantâneas da ponta ficam numa linha vertical](assets/braco-estendido.png)

No GIF, fixamos a escala e mudamos o ângulo do cotovelo. No painel da direita, os pontos verdes são velocidades da ponta resultantes dos comandos de junta com norma de 1 rad/s. Esse contorno vira uma linha no braço estendido. O **semieixo** é a distância do centro à borda da elipse, na direção mais curta ou na mais longa. O menor deles mede quanta velocidade conseguimos na direção mais desfavorável sob esse orçamento de velocidade nas juntas. Essa construção é a [elipse de manipulabilidade de Modern Robotics](https://modernrobotics.northwestern.edu/nu-gm-book-resource/5-4-manipulability/).

![GIF: com o braço abrindo, a elipse de velocidades afina até virar uma linha; o menor semieixo e o determinante se aproximam de zero](assets/elipse-singularidade.gif)

## 4. Inverter J perto da borda: compare o preço

Se J for inversível, podemos resolver **J q̇ = v desejada**. Perto de uma singularidade, um comando pequeno pode exigir velocidades desproporcionais nas juntas. Uma opção é **Damped Least Squares (DLS)**: aceitar parte do erro de seguimento para penalizar comandos grandes.

```text
minimizar  ||J q̇ − v||² + λ² ||q̇||²
q̇ = Jᵀ · solve(JJᵀ + λ² I, v)
```

Use uma resolução de sistema linear, não uma inversão explícita em NumPy. λ depende da escala da tarefa; o **0,03** abaixo é uma escolha didática na escala deste Jacobiano de posição, não um ajuste universal nem um limitador de velocidade por si só.

No laboratório, com q₁ = 0°, q₂ = 2° e pedido **v = (20; 0) mm/s**:

| Método | Norma das velocidades das juntas | Erro na velocidade da ponta |
|---|---:|---:|
| Resolver J q̇ = v sem amortecimento | 5,142 rad/s | ≈ 0 mm/s |
| DLS com λ = 0,03 | 0,085 rad/s | 19,667 mm/s |

O DLS reduziu o comando, mas **não entregou quase nada da velocidade pedida**. Isso é um resultado, não uma promessa de desempenho. Num controlador real, dependendo da tarefa, reduza a velocidade desejada, mude a trajetória para longe da borda ou trate os limites explicitamente.

## 5. IK numérica: calcule, dê um passo, repita

Comece com ângulos iniciais. Calcule a ponta, subtraia sua posição do alvo, aplique DLS ao erro para obter Δq, limite o tamanho do passo e recalcule o Jacobiano. Pare ao atingir a tolerância, estagnar ou estourar o orçamento de iterações. É diferente de usar diretamente a fórmula geométrica do episódio 4.

```python
from jacobiano import ik_numerica, direta

q, estado, passos = ik_numerica([0.47, 0.0], [0.0, 0.25])
print(estado, passos, direta(q))
```

O mesmo alvo (0,47; 0) m dá dois resultados no nosso solucionador:

- Partindo de **(0; 0) rad**, o erro só tem componente x e o Jacobiano só permite y; o primeiro passo é zero. O algoritmo informa **estagnação** com 3 cm de erro, embora o alvo seja alcançável.
- Partindo de **(0; 0,25) rad**, ele converge em **8 passos**, com erro de **3,40 × 10⁻⁸ m**.

Isso mostra por que uma semente diferente pode ajudar e por que o método numérico precisa reportar seu estado. O exemplo não escolhe caminho livre de colisão nem substitui os limites físicos.

## 6. A mesma matriz leva força ao motor

E se a ponta precisa **empurrar**? Sem perdas e com o braço parado ou lento, a potência dos motores sai na ponta: τᵀq̇ = Fᵀṗ. Troque ṗ por J q̇. Como a igualdade vale para qualquer q̇:

```text
τ = Jᵀ F
```

F é a força que a ponta faz sobre o mundo. Na pose da seção 2, empurrar 1 N para cima pede **0,260 N·m no ombro e zero no cotovelo**: a força passa pelo eixo do cotovelo e não tem alavanca. O peso do próprio braço é outra parcela, assunto do episódio 7.

A singularidade aparece ao contrário. No braço esticado, a direção em que a ponta não anda é a mesma em que ela segura força **sem torque**. O caderno [Da força na ponta ao controle das duas juntas](../../teoria/02-forca-e-braco-de-duas-juntas.ipynb) desenha as duas elipses e controla o braço completo.

## 7. O que o código confirmou

**NumPy, Go e Rust** conferiram as derivadas em oito poses do mesmo CSV, perturbando uma junta de cada vez em ±10⁻⁶ rad: a coluna i é aproximada por [p(q + h eᵢ) − p(q − h eᵢ)] / (2h), onde eᵢ seleciona a junta. O maior erro por célula ficou abaixo de **3,51 × 10⁻¹¹ m/rad** nas três versões. NumPy também validou o determinante, a estagnação e a convergência do exemplo.

No **MuJoCo**, apliquei as oito poses ao modelo do episódio 1 e comparei as linhas x e y de [mj_jacSite](https://mujoco.readthedocs.io/en/stable/APIreference/APIfunctions.html#mj-jacsite) para o site da ponta com o Jacobiano analítico: as oito bateram, com erro máximo por célula de **5,55 × 10⁻¹⁷ m/rad**. É uma checagem geométrica, não um teste de controle em hardware. A integração Gazebo + ROS 2 não foi executada aqui.

[NumPy e IK iterativa](jacobiano.py) · [Go](go/main.go) · [Rust](rust/main.rs) · [Casos de teste](poses.csv) · [Como rodar](README.md)

**Na mão:** no braço estendido, se q̇₁ = 0,10 rad/s e q̇₂ = −0,25 rad/s, qual é a velocidade instantânea da ponta? Multiplique as duas linhas por esse vetor. As contribuições em y se cancelam, então a ponta está parada naquele instante, embora ambas as juntas estejam girando.

No próximo episódio vamos passar de uma pose isolada para uma **trajetória**, organizando posição e velocidade ao longo do tempo.
