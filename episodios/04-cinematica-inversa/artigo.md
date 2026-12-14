# Robótica do Zero #4: cinemática inversa, dois cotovelos para o mesmo alvo

Coloque um ponto na mesa e peça à garra que chegue até ele. Parece que só existe um jeito de dobrar o braço. No nosso braço de dois elos, o alvo do episódio anterior (25,98 cm; 35,00 cm) admite **duas poses**: **(30°, +60°)** e **(76,83°, −60°)**. A ponta chega ao mesmo lugar, mas a garra aponta para lados diferentes.

Isso é **cinemática inversa** (*inverse kinematics*, IK). Na [cinemática direta](../03-cinematica-direta/artigo.md), entram ângulos e sai a pose. Hoje vamos pedir a **posição** da garra e calcular os ângulos. Pedir também a orientação reduz as soluções: em geral um braço 2R não escolhe livremente x, y **e** a orientação ao mesmo tempo.

![Dois desenhos do braço com o mesmo alvo: cotovelo positivo à esquerda, negativo à direita e setas amarelas com direções diferentes da garra](assets/mesmo-alvo.png)

## 1. Antes dos ângulos, confira se o braço alcança

A mesa é o plano XY, +X à direita e +Y para cima no desenho. O ombro está na origem. Os ângulos positivos giram em sentido anti-horário; q₂ é medido **em relação ao primeiro elo**. Os elos têm comprimentos L₁ = 30 cm e L₂ = 20 cm.

A distância em linha reta da base até o alvo é **r = √(x² + y²)**. O braço todo esticado chega a 50 cm. Todo dobrado, chega a apenas 10 cm da base. Para as juntas livres, o alcance é um **anel: 10 cm ≤ r ≤ 50 cm**. Na base, r = 0: por mais que o cotovelo dobre, os 20 cm do segundo elo não conseguem compensar os 30 cm do primeiro.

![Triângulo com o ângulo interno beta no cotovelo e mapa do anel alcançável entre 10 e 50 cm da base](assets/triangulo-e-alcance.png)

![GIF do triângulo mudando enquanto o alvo vai de 6 a 55 cm. A contagem passa de zero para uma, duas, uma e zero poses, e o mapa mostra a passagem pelo anel.](assets/triangulo-e-alcance.gif)

No GIF, o alvo sai de **6 cm** da base, passa pelas duas bordas e vai até **55 cm**. A linha roxa tracejada mostra a segunda dobra quando ela existe. Conte as poses conforme o ponto anda: **0 → 1 (10 cm) → 2 → 1 (50 cm) → 0**. Nos dois limites o triângulo fica alinhado; fora do anel, os três lados nem fecham.

## 2. A lei dos cossenos encontra o cotovelo

Faça um triângulo ligando base, cotovelo e ponta. Os lados são L₁, L₂ e r. Chame o ângulo **interno** no cotovelo de β. O ângulo da junta, q₂, parte do prolongamento do primeiro elo, então **β = 180° − |q₂|**. Essa é a razão do sinal: cos β = −cos q₂.

```text
Lei dos cossenos: r² = L₁² + L₂² − 2 L₁ L₂ cos β
Substituindo β:  r² = L₁² + L₂² + 2 L₁ L₂ cos q₂
Isolando:        c₂ = cos q₂ = (r² − L₁² − L₂²) / (2 L₁ L₂)
```

Use o alvo **exato** do episódio 3 em centímetros: x = 15√3 e y = 35. Assim r² = 675 + 1225 = 1900 cm² e c₂ = (1900 − 900 − 400) / 1200 = **0,5**. Como cos(+60°) = cos(−60°), o cotovelo aceita os dois sinais. No código, usamos s₂ = ±√(1 − c₂²) e **q₂ = atan2(s₂, c₂)** para distinguir cada ramo.

Se c₂ está fora de [−1, 1], não há solução real. Só arredondamos valores extremamente próximos das bordas para absorver erro numérico; limitar todo valor a esse intervalo faria o código fingir que alcançou um alvo impossível. Na borda externa q₂ = 0; na interna q₂ = ±180°, que descrevem a mesma dobra. Nos dois casos devolvemos uma única pose.

## 3. Encontre o ombro usando dois ângulos

Imagine o ombro em 0° com o cotovelo já dobrado. A ponta relativa à base é **(L₁ + L₂ cos q₂, L₂ sen q₂)**. A direção dessa ponta é ψ. Já a direção do alvo real no plano é φ. Para alinhar os dois, gire o primeiro elo por **φ − ψ**:

```text
φ  = atan2(y, x)
ψ  = atan2(L₂ sen q₂, L₁ + L₂ cos q₂)
q₁ = φ − ψ
```

Use **atan2(y, x)**, não atan(y/x): atan2 considera os sinais de x e y e trata x = 0 sem divisão por zero.

No alvo do episódio 3, φ ≈ **53,41°**. Com q₂ = +60°, o braço imaginário aponta a ψ ≈ +23,41°; com q₂ = −60°, aponta a ψ ≈ −23,41°. Fazendo a subtração:

| Ramo | Ombro q₁ | Cotovelo q₂ | Direção da garra q₁ + q₂ |
|---|---:|---:|---:|
| A | +30,00° | +60,00° | +90,00° |
| B | +76,83° | −60,00° | +16,83° |

![GIF com o mesmo alvo móvel nos dois painéis. Cada braço acompanha o alvo mantendo o próprio ramo de cotovelo; a seta mostra a orientação da garra](assets/dois-ramos.gif)

No GIF, os dois braços seguem o **mesmo alvo móvel**, cada um no seu ramo. Ele não mostra uma troca de ramo com a ponta parada. Interpolar os ângulos de A para B em linha reta não mantém a ponta no alvo.

## 4. Da fórmula ao código: resolva e confira a ida e volta

O solucionador em Python usa só a biblioteca padrão. As versões Go e Rust usam os mesmos alvos e checam a posição de volta com cinemática direta. No repositório temos [Python](inversa.py), [Go](go/main.go), [Rust](rust/main.rs) e o [CSV](alvos.csv).

```python
from math import degrees
from inversa import inversa, direta

alvo = (0.2598076211353316, 0.35)  # metros
for q1, q2 in inversa(*alvo):      # retorna radianos
    print(degrees(q1), degrees(q2), direta(q1, q2))
```

O teste de ida e volta é simples e útil: **alvo → IK → ângulos → FK → posição**. Se a posição final não bate, confira as unidades e a convenção de q₂. Para um alvo inalcançável, o código retorna uma lista vazia; não manda o braço até o ponto mais próximo sem avisar.

## 5. Escolher uma solução é outra decisão

Se o cotovelo só aceita q₂ entre **0° e 180°**, o nosso alvo fica com uma única solução: o ramo A. Se aceita apenas de −5,73° a +5,73° (±0,10 rad), o mesmo alvo fica sem solução permitida. O Python testa esses limites separadamente. O alcance geométrico supõe ausência de limites e obstáculos; colisões, limites de velocidade e segurança do movimento precisam de outras checagens.

Se os dois ramos forem válidos, uma regra prática é escolher o mais próximo dos ângulos atuais, usando diferença angular circular onde a junta gira livremente e respeitando os limites físicos. Verifique também o caminho até a pose. Uma posição final válida não garante uma trajetória válida.

## 6. O que o laboratório mostrou

**Python, Go e Rust passaram nos oito alvos do CSV**: casos com dois ramos, uma única pose e nenhum resultado. Python também conferiu o gabarito dos dois pares de ângulos e o filtro de limites. Apliquei as oito poses alcançáveis produzidas pelo CSV ao modelo do [episódio 1](../01-elos-e-juntas/README.md) no MuJoCo. Comparei o site da ponta com os alvos; o maior erro euclidiano foi **1,14 × 10⁻¹⁶ m**. É uma verificação de geometria numérica, sem simular atuadores, velocidade ou trajetória.

O teste usa mj_forward. O exemplo Gazebo + ROS 2 do episódio 1 não foi executado nesta rodada. As poses de 180° são casos analíticos/MuJoCo; não suponha que o SDF ou o hardware aceite os mesmos limites.

**Para praticar:** peça x = 40 cm, y = 0. Encontre os dois sinais de q₂ e confira se, nas duas soluções, a ponta volta a (40; 0) cm. Depois tente x = 5 cm e explique por que não há resposta. No próximo episódio, vamos estudar o **Jacobiano**: quanto a ponta se move quando uma junta gira um pouquinho, e o que acontece perto das bordas.
