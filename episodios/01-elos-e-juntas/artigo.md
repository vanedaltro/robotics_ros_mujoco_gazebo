# Robótica do Zero #1: onde está a ponta do braço?

Se o primeiro elo tem 30 cm e o segundo tem 20 cm, dobrar o cotovelo em 90° deixa a ponta a **50 cm em linha reta da base**? Não. Ela fica **30 cm à direita e 20 cm acima no desenho**. Neste episódio, vamos entender por quê, sem depender de um simulador para descobrir a resposta.

![Braço planar, com um elo na horizontal e outro a 90 graus](assets/01-anatomia.svg)

## 1. O que se move?

- **Elo (link):** uma peça rígida. Aqui temos base fixa, elo 1 e elo 2. A ponta é um ponto marcado no último elo, não uma terceira junta.
- **Junta (joint):** conexão que restringe como duas peças se movem. Uma junta de revolução tem um ângulo independente; uma junta prismática, como uma gaveta ideal, tem um deslocamento independente. Uma junta fixa não acrescenta movimento.
- **Grau de liberdade (DoF):** um número independente necessário para descrever a configuração. O braço planar de cadeia aberta tem **2 DoF**: o ângulo do ombro e o ângulo do cotovelo. Contamos movimentos independentes, não peças nem motores.

A origem fica no ombro, +x para a direita e +y para cima **no desenho visto de cima**. Os dois eixos de rotação apontam para +z. Por convenção, girar no sentido anti-horário é positivo. O ângulo do ombro, q₁, é medido a partir de +x; o do cotovelo, q₂, é medido a partir do **elo 1**. Assim o segundo elo aponta no ângulo absoluto q₁ + q₂.

## 2. Calcule à mão, sem matriz ainda

Comece com **um elo só**. Ele é a hipotenusa de comprimento L, e o ângulo θ fica entre o elo e a horizontal. Ao descer uma linha vertical da ponta até o eixo x, aparecem o cateto horizontal (Δx) e o vertical (Δy).

![Triângulo retângulo com um elo de 20 cm a 30°, mostrando hipotenusa, catetos e fórmulas de seno e cosseno](assets/03-triangulo.png)

Pela definição, `cos(θ) = Δx/L` e `sen(θ) = Δy/L`. Multiplique os dois lados por L: **Δx = L cos(θ)** e **Δy = L sen(θ)**. Um elo de **20 cm a 30°** avança **17,32 cm em x** e **10 cm em y**. No Python, o seno é `sin` e o ângulo entra em radianos.

A figura usa um ângulo agudo para deixar os dois catetos visíveis. Na fórmula geral, os sinais do seno e cosseno indicam para que lado vai cada deslocamento.

Agora some os deslocamentos dos dois elos. O segundo começa no cotovelo e aponta no ângulo absoluto q₁ + q₂:

$$
x = L_1\cos(q_1) + L_2\cos(q_1+q_2)
$$

$$
y = L_1\sin(q_1) + L_2\sin(q_1+q_2)
$$

![As duas projeções e a substituição numérica dos ângulos](assets/02-formulas.svg)

**Exemplo 1: ombro a 0°, cotovelo a 90°.** O primeiro elo anda 30 cm em x e zero em y. O segundo anda zero em x e 20 cm em y. Em metros:

- x = 0,30 × cos 0° + 0,20 × cos 90° = 0,30 × 1 + 0,20 × 0 = **0,30 m**.
- y = 0,30 × sen 0° + 0,20 × sen 90° = 0,30 × 0 + 0,20 × 1 = **0,20 m**.

Se a pergunta for “qual é a distância em linha reta?”, use Pitágoras: √(0,30² + 0,20²) ≈ **0,361 m**. Os 50 cm são o comprimento dos dois elos somados, alcançado em linha reta quando eles estão esticados.

**Exemplo 2: ombro a 90°, cotovelo a −90°.** O primeiro elo sobe 30 cm. O segundo aponta a 90° − 90° = 0°, ou seja, 20 cm à direita. Resultado: **(0,20 m; 0,30 m)**. Se você usar q₂ como se fosse medido pelo mundo, é aqui que a conta sai errada.

| Ombro | Cotovelo | Ponta no plano XY |
| ---: | ---: | ---: |
| 0° | 0° | (0,50; 0,00) m |
| 0° | +90° | (0,30; +0,20) m |
| 0° | −90° | (0,30; −0,20) m |
| +90° | −90° | (0,20; 0,30) m |
| +30° | +60° | (0,259808; 0,35) m |

## 3. A fórmula vira Python

Na mão, usamos graus. As funções trigonométricas do Python recebem radianos. Converta na entrada: 90° = π/2 rad. Comprimentos ficam em metros.

```python
from math import cos, radians, sin

def ponta(q1, q2, l1=0.30, l2=0.20):
    angulo_elo2 = q1 + q2
    x = l1 * cos(q1) + l2 * cos(angulo_elo2)
    y = l1 * sin(q1) + l2 * sin(angulo_elo2)
    return x, y

x, y = ponta(radians(0), radians(90))
print(f"x={x:.2f} m, y={y:.2f} m")
```

### Veja o braço se mover

![Animação do braço 2R: os ângulos do ombro e cotovelo mudam junto com as coordenadas x e y da ponta](assets/braco-animado.gif)

O GIF passa pelos mesmos exemplos que calculamos à mão e pausa neles. As linhas pontilhadas mostram as projeções da ponta nos eixos. É uma animação das equações de cinemática, não uma gravação de um simulador. Para refazer o GIF, veja [o script Python](assets/animar_braco.py).
    
## 4. O que os simuladores realmente conferem?

**MuJoCo + Gymnasium.** O MJCF descreve dois corpos em cadeia e um ponto chamado `ponta`. O ambiente prescreve os ângulos, roda `mj_forward` e lê a posição desse ponto diretamente do MuJoCo. O esperado vem da tabela, não da função usada para consultar o simulador. Obtivemos **5/5 poses** com erro máximo de **5,551 × 10⁻¹⁷ m**. Aqui estamos testando a geometria descrita, não a resposta de motores nem o aprendizado de uma policy.

**Gazebo + ROS 2.** O mundo SDF descreve os mesmos elos. Enviamos referências por tópicos e lemos os ângulos que o simulador publicou, que podem diferir da referência durante o movimento. A bola laranja permite ver a ponta, e o script calcula a posição a partir dos ângulos lidos. Não confundimos isso com uma medição independente da ponta pelo Gazebo. O exemplo e as instruções estão no laboratório; o comando e a leitura das juntas passaram em um [teste de integração em Ubuntu](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49602231659), sem janela gráfica.

Um detalhe importante: no laboratório o braço está em um plano **horizontal**, sem gravidade no modelo. As contas geométricas não mudam se o desenho for visto de outro lado, mas o torque para sustentar o braço muda quando estudamos a dinâmica no plano vertical.

## 5. Exercício para fechar

Sem rodar o código, encontre a ponta com **ombro +30° e cotovelo +60°**. O segundo elo está a 90°. A projeção em x é 0,30 × √3/2 ≈ 0,2598 m; em y, é 0,30 × 1/2 + 0,20 × 1 = 0,35 m. Rode os exemplos e confira.

**Próximo episódio:** o que acontece quando cada elo ganha seu próprio sistema de coordenadas? Vamos escrever rotação e translação em matrizes 3×3, multiplicar na mão e chegar ao mesmo ponto por outro caminho.

[Laboratório, modelos e código Python/Go/Rust](README.md)
