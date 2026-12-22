# Robótica Móvel do Zero 05: quatro rodas, dois ângulos e uma curva

No episódio anterior, o carrinho de duas rodas virava mudando a velocidade de cada lado. Ele conseguia até girar no próprio lugar. Agora imagine um carrinho de quatro rodas com direção na frente. Se as duas rodas dianteiras virassem para a esquerda exatamente 30°, elas tenderiam a seguir arcos incompatíveis. Qual delas precisa virar mais?

![Animação: à esquerda o carro segue reto, à direita a direção de 30° produz uma curva](../assets/ep05-reta-e-curva.gif)

## 1. Antes da matriz: encontre o triângulo

Vamos desenhar o carro de cima. O eixo +x aponta para a frente do robô, +y para a esquerda e +z para cima. A pose é medida no **centro do eixo traseiro**, indicado pelo ponto azul. A distância entre eixos é L = 0,60 m, a bitola b = 0,30 m é medida entre os centros das rodas de um mesmo eixo, e cada pneu tem raio r = 0,05 m.

![Geometria Ackermann: o centro de giro, a bitola e o entre-eixos determinam o ângulo de cada roda](../assets/ep05-geometria.png)

Na curva ideal sem derrapagem lateral, todas as rodas descrevem círculos em torno do mesmo **centro instantâneo de giro**. Cada pneu aponta na tangente do seu círculo. Se prolongarmos a direção perpendicular ao plano de rolamento de cada roda, as linhas se encontram nesse centro. Como as rodas traseiras não esterçam, ele fica sobre o prolongamento do eixo traseiro.

Dá para entender em dois passos:

1. Substitua as duas rodas dianteiras por uma roda virtual no meio do eixo dianteiro. O triângulo retângulo tem catetos L (entre-eixos) e R (do centro do eixo traseiro ao centro de giro). O ângulo da direção virtual é δ, então **tan(δ) = L/R**.
2. Recoloque as rodas reais. A interna fica b/2 mais perto do centro de giro e a externa, b/2 mais longe. Para uma curva à esquerda, **tan(δE) = L/(R − b/2)** e **tan(δD) = L/(R + b/2)**. Numa curva à direita os lados se invertem, e os ângulos têm sinal negativo.

**Conta à mão:** se δ = 30°, R = 0,60 / tan(30°) ≈ 1,039 m. A roda esquerda usa R − 0,15 ≈ 0,889 m: arctan(0,60/0,889) ≈ **34,01°**. A direita usa R + 0,15 ≈ 1,189 m: arctan(0,60/1,189) ≈ **26,77°**. Os 30° são do modelo bicicleta, não de um dos pneus.

O mesmo raciocínio explica a diferença de velocidade. Em uma curva, as rodas dão a volta em torno do centro de giro com a **mesma taxa angular do chassi**. Mas distância por segundo é taxa de giro × raio do arco. A 0,20 m/s no centro do eixo traseiro, os arcos traseiros pedem cerca de 0,171 e 0,229 m/s, ou **3,42 e 4,58 rad/s** ao dividir pelo raio do pneu. As dianteiras seguem arcos maiores, com raios calculados por Pitágoras; no MuJoCo do laboratório elas são passivas e giram pelo contato.

## 2. Da direção à pose, na mão e no código

A curvatura é κ = tan(δ)/L, em 1/m. O estado é s = (x, y, θ), a entrada é u = (v, δ) e as equações são:

- ẋ = v cos(θ)
- ẏ = v sen(θ)
- θ̇ = v tan(δ)/L = vκ

A 0,20 m/s, com δ = 30°, θ̇ ≈ 0,19245 rad/s. Após 3 s desde a origem: θ ≈ 0,57735 rad = **33,08°**. O mesmo círculo dá x = R sen(θ) ≈ **56,72 cm** e y = R [1 − cos(θ)] ≈ **16,84 cm**. Se δ = 0, a curvatura é zero: o movimento é reto, x = 60 cm. Se v = 0, o modelo permite apontar as rodas, mas o chassi não muda de rumo. Isso diferencia o carro Ackermann da base diferencial, que pode ter v = 0 com θ̇ diferente de zero.

Uma forma estável de calcular os ângulos das rodas sem dividir pela curvatura, inclusive em reta:

```python
from math import atan2, radians, tan

L, b = 0.60, 0.30
v, delta = 0.20, radians(30)
kappa = tan(delta) / L
delta_e = atan2(L * kappa, 1 - b * kappa / 2)
delta_d = atan2(L * kappa, 1 + b * kappa / 2)
taxa_giro = v * kappa
```

Use radianos nas funções trigonométricas do código. O modelo didático pressupõe rolamento ideal e geometria válida; não é um controlador de direção para veículo real nem um modelo de escorregamento.

## 3. Onde entram A, B, C, D?

No capítulo 3 vimos um modelo linear do motor. Aqui o sistema é **não linear**, porque tem senos, cossenos e tangente. Para usar matrizes constantes, escolhemos uma condição nominal e aproximamos pequenos desvios. Usaremos uma reta a v₀ = 0,20 m/s com θ₀ = δ₀ = 0. Trabalhamos com desvios da trajetória nominal, que já anda para a frente.

![Mapa A e B: cada linha é uma taxa, cada coluna é um desvio de estado ou de comando](../assets/ep05-matrizes.png)

| Taxa de desvio | A: Δx | A: Δy | A: Δθ | B: Δv | B: Δδ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Δẋ | 0 | 0 | 0 | 1 | 0 |
| Δẏ | 0 | 0 | 0,20 | 0 | 0 |
| Δθ̇ | 0 | 0 | 0 | 0 | 0,3333 |

- **A descreve a influência do estado.** A derivada de v sen(θ) em relação a θ é v cos(θ). Em reta, dá v₀ = 0,20: um erro pequeno de rumo se acumula lateralmente.
- **B descreve a influência das entradas.** Derivando v tan(δ)/L em relação a δ, em reta obtemos v₀/L = 0,3333. Aumentar a direção muda a taxa de giro se o veículo já estiver andando.
- **C e D descrevem a saída escolhida.** Se observarmos a pose ideal completa, C é a identidade 3×3 e D é zero 3×2. Isso não quer dizer que os encoders meçam x, y e θ diretamente. Usar somente encoders é outro modelo de saída e exige estimar a pose por odometria.

Como usar no controle: referência de velocidade → erro medido → controlador PI → comando do motor → rodas → encoder → medição de volta. Em paralelo, o controlador de trajetória usa erro lateral e de rumo para pedir direção. O caderno [Seguir um caminho](../../teoria/05-seguir-um-caminho.ipynb) constrói três desses controladores. Em simulação, impor v e δ ideais pula a dinâmica desses atuadores: A e B acima descrevem a **cinemática**, não a corrente do motor, folgas ou limites. A matriz de pose planar do episódio anterior continua útil para trocar de referencial; ela não é a matriz A do controle.

## 4. Laboratório: da conta ao chão simulado

O [laboratório no GitHub](../05-ackermann/) inclui uma referência comum em Python, C, C++, Rust e Go, modelos de simulação e o código da própria animação. Compare sempre o mesmo ponto do carro: usar o centro do chassi para uma medição e o centro do eixo traseiro para a outra produz uma diferença até com rolamento perfeito.

![Captura real do renderizador MuJoCo: carro Ackermann com quatro rodas durante a curva](../assets/ep05-mujoco.png)

![Gravação real do MuJoCo: reta, esquerda e direita, com posição e rumo medidos durante a simulação](../assets/ep05-mujoco-real.gif)

A gravação mostra os três ensaios do motor de física. Os valores abaixo dos quadros medem o eixo traseiro; não são números da animação cinemática da abertura.

| Comando, 3 s a 0,20 m/s | Ideal: x / y | MuJoCo: x / y | Ideal / MuJoCo: rumo |
| --- | --- | --- | --- |
| Reta | 60,00 / 0,00 cm | 58,08 / 0,00 cm | 0,00° / 0,00° |
| Esquerda, δ = +30° | 56,72 / 16,84 cm | 54,81 / 15,28 cm | 33,08° / 31,45° |
| Direita, δ = −30° | 56,72 / −16,84 cm | 54,81 / −15,28 cm | −33,08° / −31,45° |

O maior resíduo de posição no MuJoCo foi **2,47 cm**. O teste usou quatro pneus em contato, rodas dianteiras passivas, atuadores traseiros, assentamento de 0,5 s e passo físico de 1 ms. À esquerda, a direção medida foi **33,88° e 26,64°**. Pequenas diferenças em rodas, servos e contato se acumulam; esse experimento não isola uma causa única.

### Gazebo Harmonic: teste reproduzido no GitHub Actions

![Gravação real do Gazebo: as rodas dianteiras amarelas esterçam e o carro descreve a curva à esquerda](../assets/ep05-gazebo-real.gif)

O [teste de movimento no Gazebo](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50097957298/job/154461583853) passou em reta e curva à esquerda, com 3.001 amostras por caso. Na reta, medimos **59,58 cm** contra **60,00 cm** previstos. Na curva, medimos **(55,76; 16,45) cm e 32,10°**, contra **(56,72; 16,84) cm e 33,08°** ideais. A diferença final foi de **1,04 cm** e **0,98°**.

O vídeo vem de uma [câmera do próprio Gazebo](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50097957591), em uma execução separada do mesmo ensaio. Neste teste, o laboratório envia referências diretamente às juntas; o resultado não valida o plugin padrão de direção, a ponte ROS 2 nem os limites mecânicos do hardware. O erro menor neste ensaio não demonstra que o Gazebo seja mais fiel ao robô real. [Código e roteiro do Gazebo](../05-ackermann-gazebo/).

**Conclusão:** a geometria já prevê qual roda deve virar mais, quais velocidades pedir e onde esperar o eixo traseiro após 3 segundos. O simulador mostra o que o modelo ideal não captura. Não há validação de hardware. No próximo episódio, o Mecanum muda a pergunta: como mover o chassi de lado sem primeiro virar?

Referências: [LaValle, modelo cinemático do carro](https://msl.cs.uiuc.edu/~lavalle/planning/ch13.pdf#page=6) e [Gazebo Sim, AckermannSteering](https://gazebosim.org/api/sim/8/classgz_1_1sim_1_1systems_1_1AckermannSteering.html).
