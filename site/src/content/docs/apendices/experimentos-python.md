---
title: "Treze experimentos curtos em Python"
description: "Uma roda dá uma volta. No último experimento desta página, um drone inclinado a 20° se endireita sozinho no ar. Entre um e outro são treze blocos de código, cada um…"
---

Uma roda dá uma volta. No último experimento desta página, um drone inclinado a 20° se endireita sozinho no ar. Entre um e outro são treze blocos de código, cada um com menos linhas que a sua lista de abas abertas.

O jogo é sempre o mesmo: **preveja antes de rodar**. Escreva o palpite em um papel, porque a memória da gente é muito generosa com os próprios palpites. Depois rode e compare.

**Antes de começar:** o ambiente de [Preparar o ambiente: Python, NumPy, SymPy e MuJoCo](/apendices/ambiente/). Use um caderno Jupyter, rode a preparação e depois os experimentos em ordem. O 9 precisa do 8, o 12 precisa do 11, e o 13 precisa do 11 e do 12. Os outros só precisam da preparação.

Não precisa entender os treze agora. Cada um tem um link para o capítulo que explica o assunto. Volte aqui quando chegar lá. Tudo nesta página é simulação.

## Preparação

Quatro ferramentas. `simular` resolve as equações e devolve 501 instantes. `grafico` desenha. `jacobiano` mede derivadas mexendo um pouquinho em cada variável. `lqr` calcula um controlador, e você só vai precisar dela a partir do experimento 8.

```python
import matplotlib.pyplot as plt
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve_continuous_are
from scipy.spatial.transform import Rotation

def simular(f, x0, duracao=5):
    s = solve_ivp(f, (0, duracao), x0, t_eval=np.linspace(0, duracao, 501), rtol=1e-8, atol=1e-10)
    assert s.success
    return s.t, s.y

def grafico(t, y, nome):
    plt.figure()
    plt.plot(t, y)
    plt.xlabel("tempo (s)")
    plt.ylabel(nome)
    plt.grid()
    plt.show()

def jacobiano(f, x, h=1e-6):
    """Uma coluna por variável, com diferença para os dois lados."""
    return np.column_stack([(f(x + d) - f(x - d)) / (2 * h) for d in h * np.eye(len(x))])

def lqr(A, B, Q, R):
    P = solve_continuous_are(A, B, Q, R)
    return np.linalg.solve(R, B.T @ P)
```

## 1 · Uma volta

Uma roda de 10 cm de raio parte do repouso e gira cada vez mais rápido, com aceleração angular constante de $4\pi$ rad/s². Somamos a velocidade para achar a distância.

**Preveja:** quantos metros ela anda em 1 s, sabendo que isso dá exatamente uma volta?

```python
raio = 0.1                              # m
t = np.linspace(0, 1, 101)
omega = 4 * np.pi * t                   # rad/s
v = raio * omega
distancia = np.sum((v[1:] + v[:-1]) * np.diff(t) / 2)
print(f"distância: {distancia:.4f} m; uma volta: {2 * np.pi * raio:.4f} m")
assert np.isclose(distancia, 2 * np.pi * raio)
grafico(t, v, "velocidade (m/s)")
```

```
distância: 0.6283 m; uma volta: 0.6283 m
```

Mexa: dobre o raio. A explicação está em [Integrais: somar pequenos pedaços](/matematica/integrais/).

## 2 · Força constante e atrito viscoso

Dois carrinhos, de 1 e 2 kg, recebem 6 N e têm amortecimento de 2 N·s/m.

**Preveja:** qual termina mais rápido? E qual está na frente depois de 1 s?

```python
F, b = 6.0, 2.0                         # N, N·s/m
for massa in [1.0, 2.0]:
    t, (x, v) = simular(lambda t, e: [e[1], (F - b * e[1]) / massa], [0, 0], 8)
    print(f"{massa} kg: v(1 s) = {v[100]:.3f} m/s, v(8 s) = {v[-1]:.3f} m/s")
    assert np.isclose(v[-1], F / b, atol=0.002)
    grafico(t, v, "velocidade (m/s)")
```

```
1.0 kg: v(1 s) = 2.878 m/s, v(8 s) = 3.000 m/s
2.0 kg: v(1 s) = 2.394 m/s, v(8 s) = 2.999 m/s
```

O destino é o mesmo, $F/b=3$ m/s. A massa só muda a pressa. Veja [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

## 3 · Motor de corrente contínua

Um motor sem carga, ligado em 12 V.

**Preveja:** a corrente final será maior ou menor que os 6 A do rotor travado?

```python
V, R, L = 12, 2, 0.05                   # V, ohm, H
k_e, k_t = 0.1, 0.1                     # V·s/rad, N·m/A
J, b = 0.01, 0.02                       # kg·m², N·m·s/rad

def motor(t, e):
    i, w = e
    return [(V - R * i - k_e * w) / L, (k_t * i - b * w) / J]

t, (i, w) = simular(motor, [0, 0])
print(f"corrente {i[-1]:.3f} A, rotação {w[-1]:.3f} rad/s")
print(f"sobra na malha: {V - R * i[-1] - k_e * w[-1]:.4f} V")
assert np.allclose([i[-1], w[-1]], [4.8, 24], atol=0.001)
grafico(t, w, "rotação (rad/s)")
```

```
corrente 4.800 A, rotação 24.000 rad/s
sobra na malha: -0.0000 V
```

A sobra zero é a lei de Kirchhoff fechando a conta. Mexa: ponha `b = 0`. Veja [Eletricidade e motor de corrente contínua](/fisica/eletricidade-e-motor/).

## 4 · As quatro matrizes de um oscilador

Massa de 2 kg, amortecedor de 4 N·s/m, mola de 10 N/m e uma força constante de 2 N.

**Preveja:** onde a massa para? (Dica: em repouso, só a mola segura.)

```python
m, b, k = 2.0, 4.0, 10.0                # kg, N·s/m, N/m
A = np.array([[0, 1], [-k / m, -b / m]])
B = np.array([[0], [1 / m]])
C, D = np.array([[1, 0]]), np.zeros((1, 1))
u = np.array([2.0])                     # N
t, X = simular(lambda t, e: A @ e + B @ u, [0, 0], 10)
y = C @ X + D @ u[:, None]
print("polos:", np.linalg.eigvals(A).round(6), " posição final:", y[0, -1].round(4), "m")
assert abs(y[0, -1] - 0.2) < 0.001
grafico(t, y[0], "posição (m)")
```

```
polos: [-1.+2.j -1.-2.j]  posição final: 0.2 m
```

Mexa: aumente `b` até os dois polos coincidirem. (Deve ser perto de 8,94.) Veja [Estado: a memória do sistema](/fisica/estado/).

## 5 · Duas rodas, uma curva

Rodas de 10 cm de raio, separadas por 40 cm. A direita gira a 7 rad/s e a esquerda a 3 rad/s.

**Preveja:** para que lado o robô vira?

```python
raio, d = 0.1, 0.4                      # m: raio da roda e distância entre rodas
w_dir, w_esq = 7.0, 3.0                 # rad/s
v = raio * (w_dir + w_esq) / 2
w = raio * (w_dir - w_esq) / d

def pose(t, e):
    rumo = e[2]
    return [v * np.cos(rumo), v * np.sin(rumo), w]

t, X = simular(pose, [0, 0, 0], np.pi / 2)
print(f"v = {v:.2f} m/s, giro = {w:.2f} rad/s, chegada (x, y, rumo) =", X[:, -1].round(4))
assert np.allclose(X[:2, -1], [0.5, 0.5])
plt.figure()
plt.plot(X[0], X[1])
plt.axis("equal")
plt.xlabel("x (m)")
plt.ylabel("y (m)")
plt.show()
```

```
v = 0.50 m/s, giro = 1.00 rad/s, chegada (x, y, rumo) = [0.5    0.5    1.5708]
```

Para a esquerda, um quarto de círculo. A roda de fora corre mais. Se você testar uma reta, o `assert` vai reclamar, e com razão: ajuste a chegada esperada também. Veja [Base diferencial: duas rodas, uma curva](/robos-moveis/base-diferencial/).

## 6 · A mesma base, agora com torque

Chassi de 8 kg e inércia de 0,5 kg·m². As perdas são 2 N·s/m no avanço e 0,3 N·m·s/rad no giro. A soma das forças das rodas acelera, e a diferença faz girar, com braço de 20 cm.

**Preveja:** se o rumo estiver um pouquinho torto, o robô desvia de lado quando está andando? E quando está parado?

```python
def base(e, torques):
    x, y, rumo, v, w = e
    f_dir, f_esq = torques / 0.1
    return np.array([
        v * np.cos(rumo),
        v * np.sin(rumo),
        w,
        (f_dir + f_esq - 2 * v) / 8,
        (0.2 * (f_dir - f_esq) - 0.3 * w) / 0.5,
    ])

torques = np.array([0.15, 0.10])        # N·m: direita, esquerda
t, X = simular(lambda t, e: base(e, torques), np.zeros(5))
print("após 5 s: v =", X[3, -1].round(3), "m/s, giro =", X[4, -1].round(3), "rad/s")

reta = np.array([0.0, 0.0, 0.0, 1.0, 0.0])
equilibrio = np.array([0.1, 0.1])
A_base = jacobiano(lambda e: base(e, equilibrio), reta)
B_base = jacobiano(lambda u: base(reta, u), equilibrio)
print("A =\n", A_base.round(4) + 0.0)
print("B =\n", B_base.round(4) + 0.0)
parado = jacobiano(lambda e: base(e, np.zeros(2)), np.zeros(5))
print("efeito do rumo em y: a 1 m/s", A_base[1, 2].round(4), "| parado", parado[1, 2].round(4) + 0.0)
grafico(t, X[3], "velocidade (m/s)")
```

```
após 5 s: v = 0.892 m/s, giro = 0.317 rad/s
A =
 [[ 0.    0.    0.    1.    0.  ]
 [ 0.    0.    1.    0.    0.  ]
 [ 0.    0.    0.    0.    1.  ]
 [ 0.    0.    0.   -0.25  0.  ]
 [ 0.    0.    0.    0.   -0.6 ]]
B =
 [[ 0.    0.  ]
 [ 0.    0.  ]
 [ 0.    0.  ]
 [ 1.25  1.25]
 [ 4.   -4.  ]]
efeito do rumo em y: a 1 m/s 1.0 | parado 0.0
```

Parado, mudar o rumo não o move de lado, e nenhum comando pequeno faz isso. Qualquer pessoa que já fez baliza concorda. Veja [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/).

## 7 · Perna com duas juntas

Dois segmentos de 30 cm. A ponta precisa fazer 100 N para cima.

**Preveja:** qual junta sofre mais, a de cima ou a do meio? E o que a perna perde quando fica esticada?

```python
def ponta(q):
    q1, q2 = q
    return 0.3 * np.array([np.cos(q1) + np.cos(q1 + q2), np.sin(q1) + np.sin(q1 + q2)])

J_perna = jacobiano(ponta, np.array([0.3, -0.8]))
forca = np.array([0.0, 100.0])          # N
giro = np.array([0.2, 0.4])             # rad/s
torque = J_perna.T @ forca
print("torques nas juntas:", torque.round(2), "N·m")
print(f"potência: juntas {torque @ giro:.4f} W, ponta {forca @ (J_perna @ giro):.4f} W")
assert np.isclose(torque @ giro, forca @ (J_perna @ giro))
for q2 in [-0.8, 0.0]:
    esticada = jacobiano(ponta, np.array([0.3, q2]))
    print(f"q2 = {q2:+.1f}: posto de J = {np.linalg.matrix_rank(esticada, tol=1e-6)}")
```

```
torques nas juntas: [54.99 26.33] N·m
potência: juntas 21.5285 W, ponta 21.5285 W
q2 = -0.8: posto de J = 2
q2 = +0.0: posto de J = 1
```

O posto conta em quantas direções independentes a ponta consegue se mover. Esticada, sobra uma só. Veja [Jacobiano e singularidades](/bracos/jacobiano/) e [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/).

## 8 · Equilibrar uma vassoura sobre rodas

Uma base com um peso no alto de uma haste, querendo cair. O controlador empurra a base com uma força horizontal. Os números do problema, todos à mostra:

| Símbolo | Valor | O que é |
| --- | --- | --- |
| $M$ | 3 kg | massa da base |
| $m$ | 2 kg | massa concentrada no alto |
| $\ell$ | 0,5 m | comprimento da haste |
| $Q$ | diag(10, 80, 2, 3) | custo de errar posição, inclinação, velocidade e velocidade angular |
| $R$ | 1 | custo de usar força |
| início | 3° | inclinação na largada |

Os pesos $Q$ e $R$ são uma escolha de projeto. Aqui, inclinar custa oito vezes mais que sair do lugar.

**Preveja:** sem controle, em quanto tempo a inclinação dobra: um décimo de segundo, meio segundo ou dois segundos?

```python
M, m, comprimento, g = 3.0, 2.0, 0.5, 9.81    # kg, kg, m, m/s²
Q_pendulo = np.diag([10, 80, 2, 3])           # custo de x, theta, v, omega
R_pendulo = np.eye(1)                         # custo da força

def pendulo(e, u):
    x, theta, v, w = e
    c, s = np.cos(theta), np.sin(theta)
    H = [[M + m, m * comprimento * c], [m * comprimento * c, m * comprimento**2]]
    lado = [u[0] + m * comprimento * s * w**2, m * g * comprimento * s]
    return np.r_[v, w, np.linalg.solve(H, lado)]

zero = np.zeros(4)
A_pendulo = jacobiano(lambda e: pendulo(e, [0]), zero)
B_pendulo = jacobiano(lambda u: pendulo(zero, u), np.zeros(1))
K_pendulo = lqr(A_pendulo, B_pendulo, Q_pendulo, R_pendulo)
print("sem controle:", np.sort(np.linalg.eigvals(A_pendulo).real).round(3) + 0.0)
print("com controle:", np.sort_complex(np.linalg.eigvals(A_pendulo - B_pendulo @ K_pendulo)).round(3))
print("ganhos K:", K_pendulo.round(2))
t, X = simular(lambda t, e: pendulo(e, -K_pendulo @ e), [0, np.radians(3), 0, 0], 8)
print(f"inclinação: começa em {np.degrees(X[1, 0]):.1f}°, termina em {abs(np.degrees(X[1, -1])):.4f}°")
grafico(t, np.degrees(X[1]), "inclinação (graus)")
```

```
sem controle: [-5.718  0.     0.     5.718]
com controle: [-6.044+0.j    -5.508+0.j    -0.578-0.536j -0.578+0.536j]
ganhos K: [[  -3.16 -121.52   -6.98  -22.55]]
inclinação: começa em 3.0°, termina em 0.0071°
```

O polo $+5{,}718$ é a queda. O tempo para dobrar é $\ln2/5{,}718=0{,}12$ s. Com o controle, todas as partes reais ficam negativas.

A força aqui é idealizada: um motor de verdade também empurra o corpo ao girar a roda, e isso ficou de fora. As equações saem de [Lagrange: a dinâmica pela energia](/bracos/lagrange/), e os ganhos, de [LQR: escolher ganhos por custo](/controle/lqr/).

## 9 · A mesma vassoura, com perna que estica

Agora a haste muda de comprimento. Rode o 8 antes: $M$, $m$, $g$ e os ganhos vêm de lá. Os números novos:

| Símbolo | Valor | O que é |
| --- | --- | --- |
| $\mu$ | 0,6 | atrito entre pneu e chão |
| alvo | 0,52 m | comprimento pedido; começa em 0,50 m |
| rigidez da perna | 120 N/m | quanto ela reage ao erro de comprimento |
| amortecimento da perna | 25 N·s/m | quanto ela freia |
| início | 0,04 rad | inclinação na largada, uns 2,3° |

A força na perna é $U=mg+120\,(0{,}52-L)-25\,\dot L$: segura o peso e corrige o comprimento.

**Preveja:** a roda corre risco de patinar? O chão segura no máximo $\mu N$, e as duas massas juntas pesam uns 49 N.

```python
mu = 0.6                                # atrito do pneu com o chão
alvo = 0.52                             # m, comprimento pedido
k_perna, b_perna = 120.0, 25.0          # N/m, N·s/m

def forcas(e):
    x, theta, v, w, L, dL = e
    F = -K_pendulo[0] @ np.array([x, theta, v, w])
    U = m * g + k_perna * (alvo - L) - b_perna * dL
    return F, U

def perna(t, e):
    x, theta, v, w, L, dL = e
    c, s = np.cos(theta), np.sin(theta)
    F, U = forcas(e)
    H = [[M + m, m * L * c, m * s], [c, L, 0], [s, 0, 1]]
    lado = [F + m * (L * s * w**2 - 2 * dL * c * w), g * s - 2 * dL * w, U / m - g * c + L * w**2]
    dv, dw, d2L = np.linalg.solve(H, lado)
    return [v, w, dv, dw, dL, d2L]

t, X = simular(perna, [0, 0.04, 0, 0, 0.5, 0], 8)
F, U = np.array([forcas(e) for e in X.T]).T
normal = M * g + U * np.cos(X[1])       # o chão segura a base e a perna
folga = mu * normal - np.abs(F)
print(f"comprimento final {X[4, -1]:.4f} m, menor normal {normal.min():.1f} N, menor folga de atrito {folga.min():.1f} N")
assert normal.min() > 0 and folga.min() > 0
grafico(t, X[4], "comprimento (m)")
```

```
comprimento final 0.5200 m, menor normal 48.6 N, menor folga de atrito 26.0 N
```

Sobram 26 N de atrito no pior instante, então o modelo sem patinar se sustenta. Se `folga` ficasse negativa, o resultado bonito do gráfico não valeria nada.

Mexa: abaixe `mu` até o `assert` disparar. Repare que a trajetória *não muda*, porque o modelo não sabe patinar. Só a verificação sabe. O robô completo está em [Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/).

## 10 · Girar solto no espaço

Um corpo com inércias de 0,02, 0,03 e 0,04 kg·m², girando sem nenhum torque.

**Preveja:** a velocidade angular em cada eixo fica constante? E a energia?

```python
I_corpo = np.diag([0.02, 0.03, 0.04])   # kg·m²

def livre(t, w):
    return np.linalg.solve(I_corpo, -np.cross(w, I_corpo @ w))

t, W = simular(livre, [1, 2, 3])
energia = 0.5 * np.sum(W * (I_corpo @ W), axis=0)
print(f"energia {energia[0]:.3f} J, variação {np.ptp(energia):.1e} J")
print("omega_x vai de", W[0].min().round(2), "a", W[0].max().round(2), "rad/s sem nenhum torque")
assert np.ptp(energia) < 1e-6
grafico(t, W[0], "velocidade angular em x (rad/s)")
```

```
energia 0.250 J, variação 3.1e-09 J
omega_x vai de -2.0 a 2.0 rad/s sem nenhum torque
```

A energia não muda, e mesmo assim o corpo cambaleia, trocando giro entre os eixos. Mexa: iguale as três inércias e o cambaleio some. Veja [Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/).

## 11 · Quatro rotores

Um drone de 1,2 kg, com braços de 20 cm e rotores na frente, à esquerda, atrás e à direita. Eixos: x à frente, y à esquerda, z para cima. O número $c=0{,}015$ m diz quanto torque de reação cada newton de empuxo traz de brinde. A matriz `mistura` converte os quatro empuxos em empuxo total e três torques.

**Preveja:** quanto empuxo cada rotor faz para o drone ficar parado no ar? Para rolar, quais mudam?

```python
massa, g, d, c = 1.2, 9.81, 0.2, 0.015  # kg, m/s², m, m
mistura = np.array([[1, 1, 1, 1], [0, d, 0, -d], [-d, 0, d, 0], [c, -c, c, -c]])
pairado = np.array([massa * g, 0.0, 0.0, 0.0])
empuxos = np.linalg.solve(mistura, pairado)
k_f = 1e-5                              # N·s²/rad²
print("empuxo por rotor:", empuxos.round(3), "N")
print("rotação:", np.sqrt(empuxos / k_f).round(1), "rad/s")
assert np.allclose(empuxos, massa * g / 4)
print("com 0,1 N·m de rolagem:", np.linalg.solve(mistura, pairado + [0, 0.1, 0, 0]).round(3), "N")
```

```
empuxo por rotor: [2.943 2.943 2.943 2.943] N
rotação: [542.5 542.5 542.5 542.5] rad/s
com 0,1 N·m de rolagem: [2.943 3.193 2.943 2.693] N
```

Só os rotores da esquerda e da direita mudam, um para cima e outro para baixo. O total fica igual. Veja [Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/).

## 12 · Doze estados, quatro comandos

Rode o 11 antes. O estado empilha posição, velocidade, ângulos (rolagem, arfagem, guinada) e velocidades angulares. As inércias são 0,02, 0,02 e 0,04 kg·m². Os pesos do LQR, na mesma ordem do estado:

| Grupo | Peso em $Q$ |
| --- | --- |
| posição x, y, z | 8, 8, 12 |
| velocidade x, y, z | 3, 3, 5 |
| rolagem, arfagem, guinada | 10, 10, 5 |
| velocidades angulares | 1, 1, 1 |

Em $R$, o empuxo custa 1 e cada torque custa 8.

**Preveja:** medindo só a altitude, quantos dos doze estados dá para descobrir?

```python
I_drone = np.diag([0.02, 0.02, 0.04])   # kg·m²
A_drone, B_drone = np.zeros((12, 12)), np.zeros((12, 4))
A_drone[:3, 3:6] = A_drone[6:9, 9:12] = np.eye(3)
A_drone[3, 7], A_drone[4, 6] = g, -g
B_drone[5, 0] = 1 / massa
B_drone[9:, 1:] = np.linalg.inv(I_drone)

Q_drone = np.diag([8, 8, 12, 3, 3, 5, 10, 10, 5, 1, 1, 1])
R_drone = np.diag([1, 8, 8, 8])
K_drone = lqr(A_drone, B_drone, Q_drone, R_drone)
polos = np.linalg.eigvals(A_drone - B_drone @ K_drone)
print("polo mais lento com controle:", polos.real.max().round(3))
assert polos.real.max() < 0

C_drone = np.eye(12)[[0, 1, 2, 6, 7, 8]]      # mede posição e ângulos
for nome, medidas in [("posição e ângulos", C_drone), ("só altitude", C_drone[2:3])]:
    O = np.vstack([medidas @ np.linalg.matrix_power(A_drone, n) for n in range(12)])
    print(f"{nome}: {np.linalg.matrix_rank(O)} de 12 estados observáveis")
```

```
polo mais lento com controle: -1.52
posição e ângulos: 12 de 12 estados observáveis
só altitude: 2 de 12 estados observáveis
```

Com o altímetro sozinho você descobre a altitude e a velocidade vertical. O drone pode estar deslizando para o vizinho e esse sensor não vai contar. Veja [Dinâmica do quadricóptero](/voo/dinamica-do-drone/) e [Observadores e LQG](/estimacao/lqg/).

## 13 · O drone de verdade (quase)

Rode o 11 e o 12 antes. O controlador foi projetado com o modelo linear, que finge que inclinar não tira sustentação. Agora ele enfrenta o modelo completo, com cada rotor limitado entre 0 e 6 N, largando inclinado. Motores instantâneos, ar parado e estado medido sem ruído: por isso o "quase".

**Preveja:** o modelo linear erra mais em 5° ou em 20°? Quatro vezes mais, ou bem mais que isso?

```python
def voo(t, e):
    rolagem, arfagem, guinada = e[6:9]
    w = e[9:]
    rotacao = Rotation.from_euler("ZYX", [guinada, arfagem, rolagem]).as_matrix()
    empuxos = np.linalg.solve(mistura, pairado - K_drone @ e)
    u = mistura @ np.clip(empuxos, 0, 6)      # cada rotor dá de 0 a 6 N
    aceleracao = rotacao[:, 2] * u[0] / massa - [0, 0, g]
    ca, sa = np.cos(rolagem), np.sin(rolagem)
    cb, tb = np.cos(arfagem), np.tan(arfagem)
    E = np.array([[1, sa * tb, ca * tb], [0, ca, -sa], [0, sa / cb, ca / cb]])
    dw = np.linalg.solve(I_drone, u[1:] - np.cross(w, I_drone @ w))
    return np.r_[e[3:6], aceleracao, E @ w, dw]

assert np.allclose(voo(0, np.zeros(12)), 0)
for graus in [5, 20]:
    inicio = np.zeros(12)
    inicio[6] = np.radians(graus)
    t, completo = simular(voo, inicio)
    _, linear = simular(lambda t, e: (A_drone - B_drone @ K_drone) @ e, inicio)
    diferenca = completo[1] - linear[1]
    print(f"{graus:2d}°: desvio lateral máximo {np.abs(completo[1]).max():.3f} m, erro do linear {1000 * np.abs(diferenca).max():.3f} mm")
    grafico(t, diferenca, "diferença lateral (m)")
```

```
 5°: desvio lateral máximo 0.039 m, erro do linear 0.019 mm
20°: desvio lateral máximo 0.154 m, erro do linear 1.241 mm
```

O ângulo ficou 4 vezes maior, e o erro, 65 vezes. É a cara da aproximação linear: ótima perto do ponto de projeto, e pior bem depressa longe dele. Os números valem para estas condições; dentro de casa, com vento de ventilador, a história é outra. Veja [Controle em torno do pairado](/voo/controle-do-pairado/).

As contas com ângulos usam a ordem ZYX e quebram com arfagem de 90°, em que `np.cos(arfagem)` vira zero no denominador. A saída está em [Quatérnios](/bracos/quaternios/).

## E agora?

Escolha um experimento e resolva o mesmo problema com SymPy e com MuJoCo, na mesma largada e nos mesmos instantes. O 4 é o melhor para começar. Quando dois jeitos independentes concordam, você pode confiar um pouco mais nos dois.

**Próximo:** [Como modelar um sistema físico](/fisica/como-modelar/)
