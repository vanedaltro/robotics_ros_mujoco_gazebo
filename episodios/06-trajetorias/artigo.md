# Robótica do Zero #6: trajetórias, do ponto A ao B sem arrancar de uma vez

Até agora aprendemos a encontrar poses. Mas imagine mover uma garra com um copo cheio: não basta que ela chegue ao ponto certo. O **caminho** tem de caber no espaço disponível, e o **ritmo** precisa respeitar limites de velocidade e aceleração. Neste episódio, abrimos o Bloco 2 com as referências que o controlador vai seguir mais adiante.

Vamos fazer duas comparações independentes com o mesmo braço de 30 cm + 20 cm: **(1)** curva em juntas versus reta da ponta; **(2)** o mesmo caminho em juntas em dois ritmos, cúbico e quíntico. Assim dá para enxergar o que muda quando alteramos a geometria e o que muda quando alteramos só o relógio.

## 1. Caminho diz por onde; trajetória diz quando

Chame de **s** o progresso ao longo do caminho: s = 0 no início, s = 1 no fim. Agora escolha s em função de t. A trajetória é **q(s(t))**. Ela pode começar devagar, acelerar no meio e frear no final sem que o caminho mude. Essa separação também permite aumentar o tempo total para respeitar limites sem redesenhar o caminho. [Referência: Modern Robotics, capítulos 9.1 e 9.2](https://modernrobotics.northwestern.edu/nu-gm-book-resource/9-1-and-9-2-point-to-point-trajectories-part-1-of-2/).

Em **juntas**, escolha início A = (0°, 90°) e fim B = (60°, 30°). Interpole q(s) = A + s(B − A). O ombro vai de 0° a 60°, o cotovelo de 90° a 30°. A soma q₁ + q₂ fica em 90°; o segundo elo sempre aponta para cima. O cotovelo desenha um arco, e a ponta desenha um arco deslocado para cima.

Em **XY**, aplique a cinemática direta aos dois extremos e ligue os pontos com uma reta. O início da ponta é (30; 20) cm e o fim é (15; 45,98) cm. Depois use a [IK do episódio 4](../04-cinematica-inversa/artigo.md) em cada ponto da reta e mantenha o mesmo ramo do cotovelo. Uma reta que cruza o buraco do alcance pode ser impossível, mesmo com duas pontas válidas.

### Faça a comparação do ponto médio na mão

- **Meio em juntas:** q = (30°, 60°). A ponta fica em **(25,98; 35,00) cm** pela cinemática direta.
- **Meio em XY:** faça a média dos extremos. A ponta fica em **(22,50; 32,99) cm**.
- A diferença é **4,02 cm** no meio. Numa mesa com obstáculos, essa diferença pode decidir se a garra passa ou não. Mesmo uma reta livre para a ponta não garante que os elos não colidam.

![Os mesmos extremos A e B, com um arco azul para a interpolação em juntas e uma reta verde para a interpolação em XY; os pontos médios ficam separados por cerca de 4 cm](assets/juntas-ou-reta.png)

## 2. Derive os ritmos a partir do que queremos nas extremidades

Use **u = t/T**, com T a duração e 0 ≤ u ≤ 1. Um relógio linear s = u dá velocidade constante durante o trecho. Se o braço estava parado antes e volta a ficar parado depois, a referência de velocidade salta nas duas extremidades.

**Cúbico:** escreva s = a₀ + a₁u + a₂u² + a₃u³. Para começar em s = 0 e com velocidade zero, a₀ = a₁ = 0. Na chegada, s = 1 dá a₂ + a₃ = 1 e a velocidade zero dá 2a₂ + 3a₃ = 0. Portanto a₂ = 3 e a₃ = −2.

**Quíntico:** além de acertar posição e velocidade, imponha aceleração zero no começo e no fim. Isso zera os três primeiros coeficientes. Na chegada, sobram a₃ + a₄ + a₅ = 1, 3a₃ + 4a₄ + 5a₅ = 0 e 6a₃ + 12a₄ + 20a₅ = 0. Resolvendo: a₃ = 10, a₄ = −15 e a₅ = 6.

| Perfil | Progresso s(u) | Velocidade ds/du | Aceleração d²s/du² |
|---|---|---|---|
| Cúbico | 3u² − 2u³ | 6u(1 − u) | 6 − 12u |
| Quíntico | 10u³ − 15u⁴ + 6u⁵ | 30u²(1 − u)² | 60u(1 − u)(1 − 2u) |

Para transformar as derivadas em velocidade e aceleração **no tempo real**, divida por **T** e **T²**, respectivamente. Depois multiplique pelo deslocamento da junta: **q̇ = (B − A) ds/dt**, **q̈ = (B − A) d²s/dt²**. O quíntico evita o salto de aceleração com o repouso antes e depois do trecho; isso não garante continuidade do jerk, a derivada da aceleração. Perfis trapezoidais e curvas em S são outros compromissos entre tempo e suavidade. [Referência: perfis temporais em Modern Robotics](https://modernrobotics.northwestern.edu/nu-gm-book-resource/9-1-and-9-2-point-to-point-trajectories-part-2-of-2/).

## 3. Em dois segundos, o quíntico chega com mais suavidade e corre mais no meio

Para T = 2 s e t = 0,5 s, u = 0,25. No cúbico, s = 0,15625; portanto o ombro já girou **60° × 0,15625 = 9,375°**. No quíntico, s = 0,103515625; o ombro girou **6,211°**. Ambos começam e terminam no mesmo lugar. O quíntico fica para trás no início, depois acelera mais no miolo do percurso.

![Comparação dos perfis no mesmo instante e no mesmo caminho: o braço cúbico já avançou mais no começo](assets/dois-ritmos.png)

![GIF lado a lado de um braço com referência cúbica e outro com quíntica, com relógio, progresso, posição, velocidade e aceleração do ombro](assets/trajetorias-dois-ritmos.gif)

O relógio no desenho marca os 2 s planejados; o GIF reproduz o movimento mais devagar para facilitar a comparação.

| Perfil em 2 s | Pico de velocidade do ombro | Pico de aceleração em módulo | Aceleração no início e no fim, pelo lado do movimento |
|---|---:|---:|---|
| Cúbico | **45°/s** | 90°/s² | +90 / −90°/s² |
| Quíntico | **56,25°/s** | 86,60°/s² | 0 / 0°/s² |

O pico de velocidade ocorre em u = 1/2: a derivada normalizada vale 1,5 no cúbico e 1,875 no quíntico. A aceleração normalizada atinge 6 em módulo no cúbico e 10/√3 no quíntico. Multiplique por 60°/T ou 60°/T² conforme a unidade. O quíntico **não é automaticamente mais lento nem cabe no mesmo limite de velocidade**. Ele concentra mais velocidade no meio do percurso.

## 4. Calcule um tempo que respeite os limites

Se o limite de velocidade por junta é 45°/s e o de aceleração é 120°/s², o quíntico de 2 s viola o primeiro. Para o segmento de juntas, calcule:

```text
T por velocidade ≥ 1,875 × 60° / 45°/s = 2,50 s
T por aceleração ≥ √[(10/√3) × 60° / 120°/s²] ≈ 1,70 s
Escolha o maior limite de todas as juntas: 2,50 s neste exemplo.
```

Em 2,50 s o pico cai para 45°/s e o pico de aceleração para aproximadamente 55,43°/s². Num projeto real, deixe margem. Não reaplique essa conta sem análise à **reta em XY**: a IK não produz um segmento de junta simples, e perto de singularidades o [Jacobiano do episódio 5](../05-jacobiano/artigo.md) pode transformar um passo pequeno da ponta em um giro grande. Para a reta, precisamos verificar as velocidades e acelerações das juntas ao longo do caminho.

## 5. Da fórmula ao código e ao simulador

Em Python, a função abaixo fornece uma referência de posição, velocidade e aceleração `(q, dq, ddq)` em um instante. O planejamento não comanda motor diretamente: mais adiante um controlador vai comparar essa referência com o que os sensores medem.

```python
from trajetoria import juntas, direto, reta

t, T = 0.5, 2.0
q, dq, ddq = juntas(t, T, "quintico")
print("Referência da junta:", q, dq, ddq)
print("Ponta no caminho em juntas:", direto(q))
print("Ponta no caminho em XY:", direto(reta(t, T, "quintico")))
```

[Python](trajetoria.py) · [Go](go/main.go) · [Rust](rust/main.rs) · [CSV com dez referências](perfis.csv) · [Instruções](README.md)

**O que foi testado:** Python, Go e Rust passaram nas mesmas **dez amostras** de posição, velocidade e aceleração da escala. Python também conferiu derivadas numericamente, verificou os limites e testou 101 pontos da reta. No MuJoCo, apliquei **101 poses em cada caminho** (202 no total) e comparei a posição do site da ponta com a referência. O maior erro foi **1,76 × 10⁻¹⁶ m**. Usei mj_forward: é uma verificação geométrica de amostras, não uma medição de seguimento do motor. Gazebo + ROS 2 não foi executado aqui.

**Para praticar:** se você dobrar T sem mudar o percurso, o que acontece com o pico de velocidade e de aceleração? Eles caem para a metade e para um quarto, respectivamente. No próximo episódio, vamos estudar **dinâmica e torque**: agora que temos as referências, o que os motores precisam fazer para que o braço realmente as siga?
