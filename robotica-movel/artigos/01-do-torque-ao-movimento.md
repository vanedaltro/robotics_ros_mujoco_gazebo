# Robótica Móvel do Zero 01: do torque ao movimento

Dois carrinhos recebem o mesmo comando de torque, mas um chega mais longe que o outro. Como explicamos a diferença? Para responder, vamos sair da geometria do nosso braço 3R e calcular, à mão, o que faz uma base começar a andar.

## Antes da conta: força e torque

**Força** é um empurrão ou puxão, com intensidade e direção. Mede-se em newtons (N). A soma de todas as forças é a força resultante. Pela segunda lei de Newton, `F_resultante = m·a`: se a força resultante sobre um carrinho de 2 kg for 2 N para a frente, a aceleração será 1 m/s² nessa direção.

**Torque** mede o efeito de giro de uma força em torno de um eixo. A unidade é newton-metro (N·m). O módulo é `|τ| = F·d_perp = r·F·sen(θ)`. O raio `r` liga o eixo ao ponto de aplicação, `θ` é o ângulo entre esse raio e a força, e `d_perp` é a menor distância do eixo à linha de ação da força.

Imagine uma porta. Se a linha do empurrão passa pela dobradiça, `d_perp = 0` e o torque é zero, mesmo com uma força de 2 N. Se os mesmos 2 N atuam perpendicularmente a 10 cm do eixo, `|τ| = 2 × 0,10 = 0,20 N·m`. O sentido do giro depende de onde e para onde você empurra.

![Força resultante e torque em torno de um pivô, com as fórmulas ilustradas](assets/forca-versus-torque.png)

![Animação: mantendo 2 N, o torque vai de zero a 0,20 N·m quando a distância perpendicular aumenta para 10 cm](assets/forca-versus-torque.gif)

## Conheça o carrinho

Cada roda motriz tem seu próprio motor. O rodízio dianteiro é passivo: apoia o chassi, mas não recebe torque do motor. A origem da base fica entre as rodas: **+x** aponta para a frente, **+y** para a esquerda e **+z** para cima. As rodas giram em torno do eixo transversal, paralelo a y.

![Base diferencial em perspectiva e vista superior, com motores, eixos, bitola e dimensões](assets/carrinho-diferencial-cotas.svg)

Na base diferencial de referência do MuJoCo, o chassi mede **22 × 21 × 4,4 cm**, cada roda tem **raio de 5 cm e largura de 3,2 cm**, e a **bitola é de 30 cm** entre os centros das rodas. O rodízio é aproximado por uma esfera de raio 1,2 cm, com centro 9,5 cm à frente e 4 cm abaixo do eixo. No movimento reto ideal, o raio entra em `v = r·ω`; a bitola só entra na conta do giro quando usarmos velocidades diferentes nas duas rodas.

O braço 3R é uma montagem ilustrativa. Neste episódio, os testes de MuJoCo e Gazebo isolam o movimento longitudinal com uma junta prismática. Eles não simulam o braço nem o contato dos pneus. O modelo com rodas e contato fica no [laboratório de base diferencial](../simuladores/mujoco.md).

## 1. Pose, velocidade e aceleração

Marque com fita a posição do centro do eixo no chão. Em linha reta, `x` é a distância percorrida, `v` diz quão rápido essa posição muda, e `a` diz quão rápido muda a velocidade. Com o carrinho andando a velocidade constante, `a = 0`, mesmo enquanto `x` continua mudando.

```text
torque no eixo (N·m)
        ↓ dividir pelo raio, no modelo reduzido
força motora equivalente (N)
        ↓ descontar perdas e dividir pela massa efetiva
aceleração (m/s²)
        ↓ acumular ao longo do tempo
velocidade (m/s) → posição (m) → matriz de pose
```

A matriz de pose responde *onde o carrinho está*. As equações de movimento respondem *como ele chegou lá*.

## 2. Da roda ao chão

Em piso plano, suponha que as duas rodas motrizes recebam torques iguais, rolem sem deslizar e tenham raio `r`. A relação geométrica é `v = r·ω`: uma volta completa avança `2πr`. Para uma roda de 5 cm, são cerca de 31,4 cm por volta.

Com duas rodas idênticas em linha reta, podemos combinar as equações da translação e da rotação:

```text
F_contato − b·v = m·a                 (chassi + rodas, translação)
τ_total − r·F_contato = 2·I·a/r       (duas rodas, α = a/r)

Logo:
(m + 2·I/r²)·a = τ_total/r − b·v
```

- `I`: inércia de **cada** roda em torno do eixo, em kg·m².
- `m`: massa total que se desloca, em kg.
- `m_ef = m + 2I/r²`: massa efetiva. A parcela extra representa a energia necessária para pôr as rodas para girar; não adicionamos massa física.
- `b`: perda efetiva proporcional à velocidade, em N·s/m. É uma simplificação, não o limite de aderência do pneu.

Repare na diferença: `τ_total/r` é a força **equivalente** do motor neste modelo. A força real de contato também depende de quanto torque acelera as próprias rodas. Se a aderência for insuficiente, a condição de rolamento deixa de valer: a roda pode girar mais sem o carrinho andar na mesma proporção.

## 3. Fazendo a conta

Use `r = 0,05` m, torque de 0,05 N·m em cada roda e partida do repouso. A força motora equivalente é `0,10 / 0,05 = 2` N.

Para chegar à massa efetiva de 2 kg no código, usamos 1,20 kg de massa total e 0,001 kg·m² de inércia por roda. A parcela de rotação é `2 × 0,001 / 0,05² = 0,80 kg`. No carrinho pesado, só a massa total muda para 3,20 kg.

Sem perdas, com massa efetiva de 2 kg, `a = 2 / 2 = 1` m/s². Após um segundo, a velocidade é 1 m/s e a posição é `½ · 1 · 1² = 0,50` m. Com 4 kg, os mesmos 2 N produzem 0,50 m/s² e apenas 0,25 m no mesmo intervalo.

| Massa efetiva | Perda viscosa | Velocidade em 1 s | Deslocamento em 1 s |
| --- | --- | --- | --- |
| 2 kg | 0 N·s/m | 1,000 m/s | 0,500 m |
| 4 kg | 0 N·s/m | 0,500 m/s | 0,250 m |
| 2 kg | 1 N·s/m | 0,787 m/s | 0,426 m |
| 4 kg | 1 N·s/m | 0,442 m/s | 0,230 m |

![O carrinho de 2 kg alcança 50 cm e o de 4 kg alcança 25 cm em um segundo](assets/mesmo-torque-distancias.gif)

A tabela é **referência analítica**, não resultado de hardware. Para `b > 0` e partida do repouso, `v(t) = (F/b) · (1 − exp(−bt/m_ef))` e `x(t) = (F/b) · [t − (m_ef/b) · (1 − exp(−bt/m_ef))]`, com `F = τ_total/r`. Um teste útil é fazer `b = 0` e conferir o resultado simples antes de acrescentar perdas.

## 4. Onde entra a matriz que já conhecemos?

Quando andamos em linha reta, com a origem no ponto inicial e sem mudar a orientação, o deslocamento `x` entra na última coluna da matriz de pose:

```text
T_mundo_base = [1 0 0 x]
               [0 1 0 0]
               [0 0 1 0]
               [0 0 0 1]

T_mundo_ponta = T_mundo_base · T_base_montagem · A1 · A2 · A3
```

Se o braço está travado e a ponta começa 30 cm à frente da origem da base, após 1 s ela fica a 80 cm da origem do mundo no exemplo leve e a 55 cm no pesado. As matrizes das juntas são idênticas: o termo que mudou foi `x` na matriz da base.

![Quatro passos: torque de 0,10 N·m, 2 N equivalentes, aceleração de 1 m/s² e x de 0,50 m na matriz](assets/torque-ate-matriz.png)

## 5. O primeiro modelo de estado já está aqui

Escolha `s = [x, v]ᵀ` e `u = τ_total`. A primeira taxa é `x_dot = v`; a segunda é `v_dot = −(b/m_ef)·v + u/(r·m_ef)`. Logo:

```text
A = [0       1  ]     B = [     0      ]
    [0  −b/m_ef ]         [1/(r·m_ef) ]

Se o sensor mede só posição: C = [1 0], D = 0.
```

Agora a distinção fica concreta: trocar a massa muda `B`, a sensibilidade ao torque, e muda `A` se `b ≠ 0`. Não muda o formato de `T`. Vamos usar essa diferença para projetar controle em malha fechada, quando medimos a velocidade e corrigimos o torque em vez de deixá-lo fixo.

## 6. Do papel ao código

Em Python, o caso sem perdas é quase a conta anotada no papel:

```python
r = 0.05          # m
m_ef = 2.0        # kg
tau_total = 0.10  # N·m
t = 1.0           # s
a = tau_total / (r * m_ef)
v = a * t
x = 0.5 * a * t**2
print(f'{x=:.3f} m, {v=:.3f} m/s')  # x=0.500 m, v=1.000 m/s
```

**Exercício:** deixe tudo igual e dobre o tempo para 2 s. Sem perdas, a velocidade dobra, mas a distância quadruplica: o carrinho de 2 kg chega a 2 m. Agora acrescente o arrasto e confira por que essa regra para a distância deixa de valer.

## 7. Experimento para levar aos simuladores

O [laboratório nas cinco linguagens](../01-forcas-e-movimento/) reproduz os quatro casos da tabela. O teste MuJoCo também conferiu os quatro, usando uma junta prismática para isolar o mesmo modelo reduzido. Isso valida a equação de movimento nesse experimento, não o contato de pneus. No [Gazebo Harmonic](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49941783543/job/153931434831), verificamos outra previsão do mesmo modelo: com força de 2 N e arrasto de 1 N·s/m, a velocidade se aproxima de `F/b = 2 m/s`. A pose do mundo aferiu **1,9958 m/s** depois que o sistema se aproximou do regime, diferença de cerca de 0,21%. Esse teste não reproduz a tabela de 1 segundo nem mede aderência dos pneus.

1. Rode os casos analíticos com o carrinho partindo do repouso.
2. Compare posição e velocidade com o mesmo torque, raio, tempo e massa efetiva; registre passo de integração, inércia, contato e modo de acionamento. Um motor comandado por velocidade faz outro experimento.
3. Use a pose no mundo fornecida pelo simulador para medir deslocamento. Depois altere uma variável de cada vez: carga, perda ou aderência. Se aparecer patinagem, acompanhe a diferença entre `r·ω` e `v`.

O próximo episódio entra em **mecânica de verdade**: forças no chão, atrito, centro de massa e por que adicionar o braço muda mais do que a posição da ponta.

[Roteiro completo e repositório da série](../README.md)
