# Robótica do Zero #7: dinâmica, peso e torque no braço robótico

Ponha **100 g** na ponta do braço horizontal. Quanto os motores precisam fazer a mais para impedir que ele caia? No nosso exemplo, o torque de sustentação sobe **40% no ombro** e **100% no cotovelo**. A carga é pequena, mas está longe das juntas. O que importa não é só quanto pesa: é também a distância até o eixo e como o braço está orientado.

No [episódio 6](../06-trajetorias/artigo.md), planejamos posição, velocidade e aceleração. Aqui usamos a **dinâmica inversa** para calcular o torque ideal necessário para produzir essa trajetória. O caminho inverso se chama **dinâmica direta**: dado o torque, encontrar a aceleração. Vamos conferir os dois no MuJoCo, sem fechar uma malha de controle ainda.

## 1. Primeiro, descubra para onde a gravidade puxa

Conservamos a geometria, mas agora o desenho representa um **plano XY vertical**: +y aponta para cima, a gravidade aponta para −y e as juntas giram em torno de +z. O ângulo positivo é anti-horário. Isso é diferente do modelo sem gravidade dos primeiros episódios. Se o braço girasse em uma mesa horizontal, a gravidade ideal não produziria torque em torno dos eixos verticais, embora os suportes continuassem a carregar o peso.

| Elemento | Massa | Centro de massa para a conta |
|---|---:|---|
| Elo 1 | 0,30 kg | 15 cm do ombro |
| Elo 2 | 0,20 kg | 10 cm do cotovelo |
| Carga | 0,10 kg | 20 cm do cotovelo, na ponta |

Tratamos os elos como barras uniformes para a inércia no plano. A carga é uma esfera rígida de raio de 1 cm presa à ponta. As distâncias da tabela são medidas ao longo dos elos. Para calcular torque da gravidade, usamos suas **projeções horizontais** em relação à junta, isto é, a distância perpendicular à linha vertical do peso.

## 2. Calcule à mão: braço parado na horizontal

O peso é **F = mg**. Um peso vertical para baixo colocado a uma distância horizontal x à direita da junta produz momento no sentido horário: **τ_z = −x mg**. Para segurar, o motor aplica o mesmo valor com sinal contrário. Neste exemplo, use g = 9,81 m/s² e distâncias em metros:

```text
Ombro:   9,81 × (0,30 × 0,15 + 0,20 × 0,40 + 0,10 × 0,50)
       = 1,71675 N·m

Cotovelo: 9,81 × (0,20 × 0,10 + 0,10 × 0,20)
        = 0,39240 N·m
```

O ombro sustenta os dois elos e a carga; para achar o torque de atuação no cotovelo, isole a parte **depois** dele: elo 2 e carga. Sem a carga, os números caem para **1,22625 N·m** e **0,19620 N·m**, respectivamente. Em pé com os dois elos alinhados verticalmente, as projeções horizontais zeram e o torque gravitacional também zera no modelo ideal. Isso não elimina as forças nas juntas nem garante que o equilíbrio seja estável.

![Braço horizontal com pesos nos centros de massa e os braços de alavanca a partir do ombro e do cotovelo](assets/torque-na-mao.png)

## 3. Quando o braço se move, a gravidade é só uma parcela

Para o nosso modelo sem contato, atrito ou perdas:

```text
τ = M(q) q̈ + c(q, q̇) + G(q)
```

- **M(q) q̈** é o torque para acelerar. A matriz de massa reflete a inércia dos elos e seu acoplamento. Acelerar uma junta pode exigir torque na outra.
- **c(q, q̇)** reúne os termos de velocidade (Coriolis e centrípetos). Eles desaparecem quando as juntas estão paradas.
- **G(q)** é o torque que compensa a gravidade. Ele pode ser diferente de zero mesmo com velocidade e aceleração zero.

A formulação vem das energias: Com energia cinética K e energia potencial V, a equação de Lagrange é **d/dt(∂K/∂q̇) − ∂K/∂q + ∂V/∂q = τ**.

Teste primeiro em **um** elo. A energia de movimento é K = ½ I q̇², em que I é a inércia em torno da junta, e a de altura é V = mg r sen q. Então ∂K/∂q̇ = I q̇, que derivado no tempo dá I q̈. K não depende de q, e ∂V/∂q = mg r cos q. Resultado: **I q̈ + mg r cos q = τ**. É F = ma para giros, com o peso. Com dois elos a conta é a mesma, mas K passa a depender de q₂, e dessa dependência nascem os termos c. O passo a passo está no [tutorial de Newton e Lagrange](../../robotica-movel/r180/teoria/T00-tutorial-newton-lagrange.ipynb).

 No termo gravitacional, V é a soma de **mg y** para cada centro de massa. Derivar cada altura em relação ao ângulo dá a projeção horizontal. Por exemplo, a carga tem altura **yₚ = L₁ sen q₁ + L₂ sen(q₁ + q₂)**, então sua contribuição ao cotovelo é **mₚgL₂ cos(q₁ + q₂)**. É a mesma conta de alavanca da seção anterior. [Referência: Modern Robotics, capítulo 8](https://modernrobotics.northwestern.edu/chapters/chapter8/).

### Como a massa entra na matriz

Para os centros de massa dos elos uniformes, use rᵢ = Lᵢ/2. A inércia de uma barra fina em torno de seu centro no plano é **Iᵢ = mᵢLᵢ²/12**. Na esfera presa à ponta use **Iₚ = 2mₚR²/5**. Escreva:

```text
K₁ = I₁ + m₁r₁² + (m₂ + mₚ)L₁²
D  = I₂ + m₂r₂² + Iₚ + mₚL₂²
H  = L₁(m₂r₂ + mₚL₂)

M = [ K₁ + D + 2H cos q₂    D + H cos q₂ ]
    [ D + H cos q₂          D            ]
```

Esses termos saem de K = ½Σ(m‖v_cm‖² + Iω²). O produto escalar entre a velocidade gerada pelo ombro e a gerada pela segunda barra traz cos q₂. As velocidades angulares do primeiro e do segundo elo são q̇₁ e q̇₁ + q̇₂. Ao aplicar a regra da cadeia, os produtos de velocidades ficam **c₁ = −H sen(q₂)(2q̇₁q̇₂ + q̇₂²)** e **c₂ = H sen(q₂)q̇₁²**. O código mantém M, c e G separados para dar para conferir cada parcela.

## 4. Mesma trajetória: o que mudou com a carga?

Reaproveitei o segmento quíntico de **(0°, 90°)** para **(60°, 30°)** em 2 s. A soma dos dois ângulos fica em 90°; o segundo elo permanece vertical. Portanto seu peso e o peso da carga não produzem torque de gravidade no cotovelo. Ainda assim, **em movimento o cotovelo pede torque**: o ombro desloca o eixo do cotovelo e os termos de inércia e velocidade entram na conta.

![Amostra da trajetória em movimento com os torques ideais do ombro e cotovelo, com e sem carga](assets/torque-em-movimento.png)

![GIF da mesma referência de movimento; gráficos mostram o torque calculado para o ombro e o cotovelo com e sem 100 g na ponta](assets/torque-com-e-sem-carga.gif)

No meio do movimento (t = 1 s), o cotovelo com carga pede cerca de **0,0100 N·m**, mesmo com G₂ = 0. Os gráficos do GIF usam escalas diferentes para enxergar esse valor pequeno. As curvas são torque de referência calculado, não torque medido de motor.

**E se fizer o mesmo caminho na metade do tempo?** Compare no mesmo progresso. Velocidades dobram e acelerações quadruplicam. Como c é quadrático nas velocidades, **M q̈ + c quadruplica** no modelo ideal, enquanto G continua igual naquela pose. O torque **total** não precisa quadruplicar, pois a parcela gravitacional não mudou. A 25% da trajetória com carga, o ombro sai de **1,375 N·m** (T = 2 s) para **1,551 N·m** (T = 1 s): o componente dinâmico vai de 0,059 para 0,234 N·m sobre uma base de gravidade de 1,317 N·m.

## 5. Código e verificação no simulador

```python
from dinamica import referencia, torque

q, dq, ddq = referencia(t=0.5, T=2.0)
print(torque(q, dq, ddq, carga=0.0))
print(torque(q, dq, ddq, carga=0.10))
```

[Python](dinamica.py) · [Go](go/main.go) · [Rust](rust/main.rs) · [Modelo vertical do MuJoCo](braco-vertical.xml) · [Como rodar](README.md)

Python, Go e Rust passaram nos **seis casos de referência**: gravidade sem e com carga, braço vertical, gravidade com sinal oposto, inércia isolada e acoplamento de velocidades. No MuJoCo, avaliei 101 instantes para cada condição (sem carga e com 100 g), **202 amostras** no total. Comparei o torque com **mj_inverse** e apliquei o torque analítico para recuperar a aceleração com **mj_forward**, sem avançar o tempo. O maior erro foi **6,67 × 10⁻¹⁶ N·m** no torque e **6,88 × 10⁻¹⁴ rad/s²** na aceleração. [Documentação oficial da API do MuJoCo](https://mujoco.readthedocs.io/en/stable/APIreference/APIfunctions.html#mj-inverse).

Isso verifica as equações contra um simulador com o mesmo modelo ideal. Não valida dimensionamento de motores, atrito, colisão ou seguimento de uma trajetória real. Gazebo + ROS 2 e hardware não foram executados neste episódio.

**Tente na mão:** mantenha o primeiro elo horizontal e levante o segundo até ficar vertical. Sem acelerar, qual junta ainda precisa de torque gravitacional? No cotovelo o torque é zero; no ombro, a projeção horizontal do peso do segundo elo e da carga ainda é L₁. No próximo episódio: sensores, ruído e como estimar velocidade a partir de leituras de posição.
