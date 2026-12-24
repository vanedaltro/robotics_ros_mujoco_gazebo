---
title: "2.13 · Como modelar um sistema físico"
description: "Uma roda gira a dez radianos por segundo. Quanto o robô avança no próximo segundo?"
---

Uma roda gira a dez radianos por segundo. Quanto o robô avança no próximo segundo?

"Raio vezes ângulo", você responde, e está certo se a roda não patinar, se o motor continuar empurrando igual e se nada o frear. São três "se" em uma pergunta de uma linha. Modelar é a arte de escolher esses "se" *de propósito*, em vez de descobri-los quando o robô bate na parede.

Nos capítulos anteriores a gente juntou as peças. Agora vamos montar um modelo do começo ao fim, com uma receita que serve para os próximos.

**Antes de começar:** [Equações de movimento: Newton e Lagrange](/fisica/equacoes-de-movimento/), [Rolamento: da roda ao chão](/fisica/rolamento/), [Estado: a memória do sistema](/fisica/estado/) e [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/).

## A receita

```mermaid
flowchart TD
    P[1. Escreva a pergunta] --> H[2. Escolha hipóteses e eixos]
    H --> D[3. Isole os corpos e desenhe as forças]
    D --> E[4. Escreva os vínculos e as equações: Newton ou Lagrange]
    E --> S[5. Escolha o estado e programe]
    S --> C[6. Confira contra algo independente]
    C -->|discorda| H
    C -->|concorda| V[7. Verifique se as hipóteses se sustentaram]
```

O passo que todo mundo pula é o 7. É também onde mora a surpresa no fim deste capítulo.

## 1 e 2 · Pergunta, hipóteses e eixos

**Pergunta:** onde está e a que velocidade anda um carrinho, nos primeiros quatro segundos depois de um comando do motor?

**Hipóteses:** linha reta, piso plano, rodas sempre no chão e sem patinar. A resistência é viscosa.

**Eixos:** $x$ em metros, positivo para a frente. $\theta$ em radianos, positivo quando a roda gira para avançar. Os dois começam em zero.

![Roda em três dimensões: a marca dourada gira enquanto o centro avança](/midia/t38.png)

[Assistir à animação em 3D, 8 s](/midia/t38.mp4). O número no topo das imagens deste capítulo é de uma edição anterior.

Sem patinar, $x=r\theta$ e $v=r\dot\theta$. Uma variável determina a outra. Se você guardar as duas no programa sem impor essa relação, o integrador vai deixá-las se afastar aos poucos, e o seu robô patina por erro de arredondamento. Agora, se a pergunta fosse "quando o pneu patina?", aí sim precisaríamos das duas.

## 3 e 4 · Isole e escreva

Newton ou Lagrange? Depende da pergunta. Lagrange entrega a equação do movimento sem falar da força no chão. Só que o passo 7 vai cobrar justamente essa força, para saber se a roda patina. Então aqui vamos de Newton, e deixamos a energia para conferir.

Corte o robô em pedaços e olhe um de cada vez. Comece pela roda motriz.

![Forças na roda motriz: torque do motor, tração do chão para a frente e o eixo segurando para trás](/midia/roda-motriz-forcas.png)

O motor aplica um torque $\tau$. O chão responde com a tração $F_t$, que empurra o robô para a frente e tenta frear o giro da roda. Símbolos: $I$ é a inércia de giro das rodas (kg·m²), $r$ o raio (m), $m$ a massa total, rodas incluídas (kg), e $b$ a resistência viscosa (N·s/m).

(Aqui $r$ é o raio da roda, e tração é a força do chão, não a do fio.)

**Giro da roda:**

$$
I\ddot\theta=\tau-rF_t.
$$

**Robô inteiro, para a frente:**

$$
m\dot v=F_t-bv.
$$

Não conhecemos $F_t$, e não precisamos dela. Do rolamento, $\ddot\theta=\dot v/r$. Ponha na primeira e isole a tração:

$$
F_t=\frac{\tau}{r}-\frac{I}{r^2}\,\dot v.
$$

Leve para a segunda e junte os termos com $\dot v$:

$$
\underbrace{\left(m+\frac{I}{r^2}\right)}_{m_e}\dot v=\underbrace{\frac{\tau}{r}}_{F}-bv.
$$

Sobrou uma equação só. A inércia da roda virou **massa equivalente**, $m_e$, e o torque virou uma força de entrada, $F=\tau/r$.

:::caution

$F$ **não é** a força no chão. Durante a aceleração, parte do torque gira a roda, e a tração $F_t$ é menor que $\tau/r$. Elas só empatam em velocidade constante.

:::

Com várias rodas, some $I_i/r_i^2$ na massa e $\tau_i/r_i$ na força.

### Conferindo por Lagrange

Uma coordenada só, $x$, porque $\theta=x/r$. O piso é plano, então $V=0$ e $L$ é só a energia cinética:

$$
L=\tfrac12mv^2+\tfrac12I\left(\frac vr\right)^2=\tfrac12\left(m+\frac{I}{r^2}\right)v^2.
$$

Olha a $m_e$ aí. As três contas do [capítulo anterior](/fisica/equacoes-de-movimento/) dão A $=m_ev$, B $=m_e\dot v$ e C $=0$. Motor e atrito entram do lado direito, $Q=\tau/r-bv$. Resultado: $m_e\dot v=\tau/r-bv$, a mesma equação, sem falar em $F_t$. Dois caminhos que concordam valem mais que um caminho conferido duas vezes.

## 5 · Do papel para o programa

**Estado:** $x$ e $v$. **Entrada:** $F$. **Saídas:** suponha um encoder, que mede $\theta=x/r$, e um acelerômetro ideal, que mede $\dot v$.

$$
\frac{d}{dt}\begin{bmatrix}x\\v\end{bmatrix}=\begin{bmatrix}v\\(F-bv)/m_e\end{bmatrix}
$$

Para chegar às matrizes $A,B,C,D$, use o **Jacobiano**: uma tabela com a derivada de cada linha em relação a cada variável. A segunda linha, $(F-bv)/m_e$, não depende de $x$ (derivada 0), depende de $v$ (derivada $-b/m_e$) e de $F$ (derivada $1/m_e$). Isso dá a segunda linha de $A$, `[0, -b/m]`, e a de $B$, `[1/m]`. O SymPy faz o resto.

**Na mão.** Com $m_e=2$ kg e $b=2$ N·s/m, a segunda linha de $A$ é $[0,\ -1]$ e a de $B$ é $[0{,}5]$. A 1 m/s com 4 N: $\dot v=-1\times1+0{,}5\times4=1$ m/s². Direto da equação: $(4-2\times1)/2=1$. Confere. No código, a letra `m` é a massa equivalente $m_e$, não a massa da balança.

```python
import sympy as sp

x, v, F = sp.symbols("x v F", real=True)
m, b, r = sp.symbols("m b r", positive=True)      # m é a massa equivalente

estado = sp.Matrix([x, v])
entrada = sp.Matrix([F])
aceleracao = (F - b * v) / m
derivada = sp.Matrix([v, aceleracao])
saida = sp.Matrix([x / r, aceleracao])

A = derivada.jacobian(estado)
B = derivada.jacobian(entrada)
C = saida.jacobian(estado)
D = saida.jacobian(entrada)
print("A =", A.tolist())
print("B =", B.tolist())
print("C =", C.tolist())
print("D =", D.tolist())

potencia = m * v * aceleracao - (F * v - b * v**2)
print("balanço de potência:", sp.simplify(potencia))
```

```
A = [[0, 1], [0, -b/m]]
B = [[0], [1/m]]
C = [[1/r, 0], [0, -b/m]]
D = [[0], [1/m]]
balanço de potência: 0
```

O `1/m` em $D$ conta uma história: o acelerômetro sente o comando *na hora*, enquanto o encoder precisa esperar a roda andar. A última linha confirma que o que o motor entrega, menos o que o atrito come, vira energia cinética.

Se o seu programa recebe torque em vez de força, divida $B$ e $D$ por $r$. Se recebe tensão, acrescente o modelo de [Eletricidade e motor de corrente contínua](/fisica/eletricidade-e-motor/).

## 6 · Confira contra algo independente

Com $F$ constante e partida do repouso, já sabemos resolver:

$$
v=\frac Fb\left(1-e^{-t/T}\right),\qquad x=\frac Fb\left[t-T\left(1-e^{-t/T}\right)\right],\qquad T=\frac{m_e}{b}.
$$

![Posição do carrinho ao longo de quatro segundos, com a curva ficando reta](/midia/p38.png)

[Assistir à animação em 2D, 8 s](/midia/p38.mp4). É o caso $m_e=2$ kg, $b=2$ N·s/m e $F=4$ N. A inclinação da curva é a velocidade: começa em zero e tende a 2 m/s. Se a sua simulação já sair inclinada, confira a condição inicial.

```python
from math import exp

massa_equivalente = 2.0   # kg
b = 2.0                   # N·s/m
forca = 4.0               # N
passo = 0.0005            # s

x, v = 0.0, 0.0
for _ in range(2000):
    v += passo * (forca - b * v) / massa_equivalente
    x += passo * v

constante = massa_equivalente / b
x_exata = forca / b * (1 - constante * (1 - exp(-1 / constante)))
v_exata = forca / b * (1 - exp(-1 / constante))
print(f"simulado em 1 s: x = {x:.4f} m, v = {v:.4f} m/s")
print(f"previsto em 1 s: x = {x_exata:.4f} m, v = {v_exata:.4f} m/s")
```

```
simulado em 1 s: x = 0.7362 m, v = 1.2644 m/s
previsto em 1 s: x = 0.7358 m, v = 1.2642 m/s
```

Quatro décimos de milímetro. O programa resolve bem as equações. Isso ainda não diz que as equações descrevem o robô.

## 7 · As hipóteses se sustentaram?

Supusemos que a roda não patina. Agora dá para cobrar: calcule a tração que o modelo *exigiu* e compare com a que o chão *consegue* dar.

```python
def ensaio(torque, normal, mu, m=1.5, r=0.1, I=0.005):
    aceleracao = (torque / r) / (m + I / r**2)
    tracao = torque / r - I / r**2 * aceleracao
    aguenta = tracao <= mu * normal
    return aceleracao, tracao, aguenta

for normal in [15.0, 5.0]:
    a, tracao, aguenta = ensaio(0.4, normal, 0.5)
    print(f"normal {normal:4.1f} N: a = {a:.2f} m/s², tração = {tracao:.2f} N, rolamento válido = {aguenta}")
```

```
normal 15.0 N: a = 2.00 m/s², tração = 3.00 N, rolamento válido = True
normal  5.0 N: a = 2.00 m/s², tração = 3.00 N, rolamento válido = False
```

No segundo caso, o modelo responde 2 m/s² com toda a confiança do mundo, e a resposta não vale nada: o chão só dá 2,5 N. Nenhuma linha do programa avisou. *Você* precisa perguntar.

<cena-3d nome="modelo-confiante"></cena-3d>

**Experimento.** Com normal de 15 N, aumente o torque aos poucos e preveja em que valor a hipótese quebra. (Conta de cabeça: a tração é $3/4$ de $\tau/r$.)

<details>

<summary>Confira a previsão</summary>

O chão dá no máximo $0{,}5\times15=7{,}5$ N. A tração é $\tfrac34\cdot\tau/0{,}1=7{,}5\,\tau$. Empata em $\tau=1$ N·m. Dali em diante, o modelo mente.

</details>

## E os parâmetros?

Separe em duas listas: o que você **mediu** (massa na balança, raio no paquímetro) e o que **ajustou** para a curva bater ($b$, por exemplo). A segunda lista é onde os erros se escondem. Um ensaio em uma só velocidade constante revela $F/b$ e *nada* sobre a massa. Ajuste com um ensaio e valide com outro, de amplitude diferente. O método está em [Identificação de parâmetros](/estimacao/identificacao/).

Quanto importa errar? Pergunte ao modelo. O oscilador de 2 kg, 4 N·s/m e 10 N/m, com a massa 20% maior:

```python
import sympy as sp

m, b, k, u, q, v = sp.symbols("m b k u q v")
f = sp.Matrix([v, (u - b * v - k * q) / m])
A = f.jacobian([q, v])
for massa in [2, sp.Rational(12, 5)]:
    numerica = A.subs({m: massa, b: 4, k: 10})
    print("massa", massa, "kg: autovalores", [sp.N(raiz, 4) for raiz in numerica.eigenvals()])
```

```
massa 2 kg: autovalores [-1.0 - 2.0*I, -1.0 + 2.0*I]
massa 12/5 kg: autovalores [-0.8333 - 1.863*I, -0.8333 + 1.863*I]
```

A oscilação morre 17% mais devagar e fica 7% mais lenta. Já sabemos quanto cuidado a balança merece.

## SymPy como caderno de contas

*É uma folha de consulta. Se você não vai usar o SymPy agora, pule para "Onde isso falha".*

Quatro comandos resolvem quase tudo:

* `sp.symbols` cria letras. `=` em Python dá nome a uma coisa; `sp.Eq(a, b)` escreve uma igualdade;
* `expr.subs({m: 2})` troca letra por valor. Deixe isso para o **fim**, depois de derivar. Antes, você derivaria uma constante;
* `f.jacobian(x)` monta a tabela de derivadas;
* `sp.simplify(esquerda - direita)` deve dar zero. É o seu corretor automático.

Use `sp.Rational(1, 2)` em vez de `0.5` para manter as frações exatas.

**Derivada parcial ou total?** Em $f=v\cos\psi$, a parcial em $\psi$ finge que $v$ está congelado: $-v\sin\psi$. Ao longo do movimento os dois mudam, e a total soma os dois efeitos: $\dot v\cos\psi-v\sin\psi\,\dot\psi$. O Jacobiano usa a parcial. Em [Lagrange](/fisica/equacoes-de-movimento/), as contas A e C são parciais, e a B é total.

### Caderno de derivações: modelos que você vai encontrar adiante

Abra quando chegar ao capítulo correspondente. Cada bloco roda sozinho. A coleção inteira, com 16 derivações que vão do raio de uma roda ao drone, está em [Derivações completas com SymPy](/apendices/derivacoes-sympy/).

<details>

<summary>Curva exata de um robô com velocidade e giro constantes</summary>

Integre a velocidade projetada nos dois eixos. A fórmula da curva divide por ω, e o limite recupera a reta. Usado em [Odometria e o erro que se acumula](/robos-moveis/odometria/).

```python
import sympy as sp

v, w, t, tau = sp.symbols("v omega t tau", positive=True)
x = sp.integrate(v * sp.cos(w * tau), (tau, 0, t))
y = sp.integrate(v * sp.sin(w * tau), (tau, 0, t))
print("curva:", sp.simplify(x), "|", sp.simplify(y))
print("reta:", sp.limit(x, w, 0), "|", sp.limit(y, w, 0))
quarto = {v: sp.Rational(1, 2), w: 1, t: sp.pi / 2}
print("quarto de volta:", x.subs(quarto), y.subs(quarto))
```

```
curva: v*sin(omega*t)/omega | v*(1 - cos(omega*t))/omega
reta: t*v | 0
quarto de volta: 1/2 1/2
```

</details>

<details>

<summary>Base de duas rodas com torques</summary>

O estado é posição, rumo `a`, velocidade e giro; `d` é a distância entre as rodas. A inércia de giro das rodas foi desprezada. As matrizes valem perto de uma reta a 1 m/s. Usado em [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/).

```python
import sympy as sp

x, y, a, v, w, tr, tl = sp.symbols("x y a v w tau_r tau_l")
r, d, m, J, b, c = sp.symbols("r d m J b c", positive=True)
estado = sp.Matrix([x, y, a, v, w])
torques = sp.Matrix([tr, tl])
f = sp.Matrix([
    v * sp.cos(a),
    v * sp.sin(a),
    w,
    ((tr + tl) / r - b * v) / m,
    (d * (tr - tl) / (2 * r) - c * w) / J,
])
valores = {r: sp.Rational(1, 10), d: sp.Rational(2, 5), m: 8, J: sp.Rational(1, 2), b: 2, c: sp.Rational(3, 10)}
reta = {a: 0, w: 0, v: 1}
print("A =", f.jacobian(estado).subs(valores).subs(reta).tolist())
print("B =", f.jacobian(torques).subs(valores).tolist())
```

```
A = [[0, 0, 0, 1, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 1], [0, 0, 0, -1/4, 0], [0, 0, 0, 0, -3/5]]
B = [[0, 0], [0, 0], [0, 0], [5/4, 5/4], [4, -4]]
```

O `1` na segunda linha de $A$ diz que um errinho de rumo vira desvio lateral crescente.

</details>

<details>

<summary>Perna de dois elos: Jacobiano e torque</summary>

O torque nas juntas é $J^\top F$ porque a potência precisa ser a mesma nas juntas e na ponta. Quando `q2 = 0`, o determinante zera: com a perna esticada, ela perde uma direção de movimento. Usado em [Jacobiano e singularidades](/bracos/jacobiano/).

```python
import sympy as sp

q1, q2, w1, w2, Fx, Fy = sp.symbols("q1 q2 w1 w2 Fx Fy", real=True)
l1, l2 = sp.symbols("l1 l2", positive=True)
ponta = sp.Matrix([
    l1 * sp.cos(q1) + l2 * sp.cos(q1 + q2),
    l1 * sp.sin(q1) + l2 * sp.sin(q1 + q2),
])
J = ponta.jacobian([q1, q2])
velocidades = sp.Matrix([w1, w2])
forca = sp.Matrix([Fx, Fy])
torque = J.T * forca
print("det J =", sp.trigsimp(J.det()))
print("potência nas juntas - potência na ponta =", sp.expand(torque.dot(velocidades) - forca.dot(J * velocidades)))
```

```
det J = l1*l2*sin(q2)
potência nas juntas - potência na ponta = 0
```

</details>

<details>

<summary>Pêndulo invertido sobre um carro, com perna fixa e com perna que estica</summary>

Uma base de massa `M` equilibra um corpo de massa `m` na ponta de uma perna. `a` é a inclinação a partir da vertical, `F` empurra a base e `U` estica a perna. A função `lagrange` faz as contas A, B e C de [Newton e Lagrange](/fisica/equacoes-de-movimento/) e já separa as acelerações. Usado em [Lagrange: a dinâmica pela energia](/bracos/lagrange/) e nos projetos com pernas.

```python
import sympy as sp

M, m, g, l = sp.symbols("M m g l", positive=True)
x, a, v, w, F, U = sp.symbols("x a v w F U", real=True)
L, dL = sp.symbols("L dL", real=True)

def lagrange(posicoes, velocidades, forcas, lagrangiana):
    """Devolve H e h de H·aceleração = h."""
    aceleracoes = sp.symbols(f"acc:{len(posicoes)}")
    variaveis = list(posicoes) + list(velocidades)
    taxas = list(velocidades) + list(aceleracoes)

    def derivada_no_tempo(e):
        return sum(sp.diff(e, var) * dvar for var, dvar in zip(variaveis, taxas))

    residuos = []
    for pos, vel, forca in zip(posicoes, velocidades, forcas):
        r = derivada_no_tempo(sp.diff(lagrangiana, vel)) - sp.diff(lagrangiana, pos) - forca
        residuos.append(sp.trigsimp(sp.expand(r)))
    return sp.linear_eq_to_matrix(residuos, *aceleracoes)

def lagrangiana(comprimento, taxa):
    vx = v + taxa * sp.sin(a) + comprimento * w * sp.cos(a)
    vz = taxa * sp.cos(a) - comprimento * w * sp.sin(a)
    cinetica = M * v**2 / 2 + m * (vx**2 + vz**2) / 2
    return cinetica - m * g * comprimento * sp.cos(a)

H, h = lagrange([x, a], [v, w], [F, 0], lagrangiana(l, 0))
print("comprimento fixo: H =", H.tolist())
f = sp.Matrix([v, w, *H.LUsolve(h)])
repouso = {a: 0, w: 0, v: 0, F: 0}
numeros = {M: 3, m: 2, l: sp.Rational(1, 2), g: sp.Rational(981, 100)}
A = f.jacobian([x, a, v, w]).subs(repouso).subs(numeros)
print("autovalores:", [sp.N(raiz, 4) for raiz in A.eigenvals()])

H3, h3 = lagrange([x, a, L], [v, w, dL], [F, 0, U], lagrangiana(L, dL))
equilibrio = {a: 0, v: 0, w: 0, dL: 0, F: 0, U: m * g, L: l}
print("comprimento variável, resíduo com U = mg:", h3.subs(equilibrio).tolist())
G = H3.subs(equilibrio).LUsolve(h3.jacobian([x, a, v, w, L, dL, F, U]).subs(equilibrio))
print("acelerações linearizadas por (x, a, v, w, L, dL, F, U):")
for linha in sp.simplify(G).tolist():
    print(linha)
```

```
comprimento fixo: H = [[M + m, l*m*cos(a)], [l*m*cos(a), l**2*m]]
autovalores: [-5.718, 5.718, 0]
comprimento variável, resíduo com U = mg: [[0], [0], [0]]
acelerações linearizadas por (x, a, v, w, L, dL, F, U):
[0, -g*m/M, 0, 0, 0, 0, 1/M, 0]
[0, g*(M + m)/(M*l), 0, 0, 0, 0, -1/(M*l), 0]
[0, 0, 0, 0, 0, 0, 0, 1/m]
```

O autovalor $+5{,}718$ é a queda: sem controle, a inclinação multiplica por $e$ a cada 0,17 s. Na vertical, esticar a perna não ajuda nem atrapalha o equilíbrio: a última linha está sozinha.

</details>

<details>

<summary>Drone: doze estados e o limite da linearização</summary>

O modelo completo do quadricóptero, linearizado em torno do voo parado, e o erro que a versão linear comete ao inclinar. Usado em [Dinâmica do quadricóptero](/voo/dinamica-do-drone/).

```python
import numpy as np
import sympy as sp

fi, th, psi = sp.symbols("phi theta psi", real=True)
Rx = sp.Matrix([[1, 0, 0], [0, sp.cos(fi), -sp.sin(fi)], [0, sp.sin(fi), sp.cos(fi)]])
Ry = sp.Matrix([[sp.cos(th), 0, sp.sin(th)], [0, 1, 0], [-sp.sin(th), 0, sp.cos(th)]])
Rz = sp.Matrix([[sp.cos(psi), -sp.sin(psi), 0], [sp.sin(psi), sp.cos(psi), 0], [0, 0, 1]])
rotacao = Rz * Ry * Rx
assert sp.trigsimp(rotacao.T * rotacao) == sp.eye(3)

m, g, Ix, Iy, Iz = sp.symbols("m g Ix Iy Iz", positive=True)
posicao = sp.Matrix(sp.symbols("x y z"))
velocidade = sp.Matrix(sp.symbols("vx vy vz"))
angulos = sp.Matrix([fi, th, psi])
omega = sp.Matrix(sp.symbols("p q r"))
T, tx, ty, tz = sp.symbols("T tx ty tz")
eixo_z = sp.Matrix([0, 0, 1])
inercia = sp.diag(Ix, Iy, Iz)

taxas = sp.Matrix([
    [1, sp.sin(fi) * sp.tan(th), sp.cos(fi) * sp.tan(th)],
    [0, sp.cos(fi), -sp.sin(fi)],
    [0, sp.sin(fi) / sp.cos(th), sp.cos(fi) / sp.cos(th)],
])
aceleracao = T * rotacao * eixo_z / m - g * eixo_z
giro = inercia.LUsolve(sp.Matrix([tx, ty, tz]) - omega.cross(inercia * omega))
estado = sp.Matrix([*posicao, *velocidade, *angulos, *omega])
entrada = sp.Matrix([T, tx, ty, tz])
f = sp.Matrix([*velocidade, *aceleracao, *(taxas * omega), *giro])

pairado = dict.fromkeys([*estado, *entrada], 0)
pairado[T] = m * g
assert f.subs(pairado) == sp.zeros(12, 1)
A = f.jacobian(estado).subs(pairado)
B = f.jacobian(entrada).subs(pairado)
print("A:", A.shape, " B:", B.shape, " dvx/dtheta =", A[3, 7], " dvy/dphi =", A[4, 6])

numeros = {m: 1.2, g: 9.81, Ix: 0.02, Iy: 0.02, Iz: 0.04}
exato = sp.lambdify((estado, entrada), f.subs(numeros), "numpy")
A_num = np.array(A.subs(numeros), float)
for graus in [5, 20]:
    x = np.zeros(12)
    x[6] = np.radians(graus)
    completo = exato(x, [1.2 * 9.81, 0, 0, 0]).ravel()
    linear = A_num @ x
    print(f"{graus:2d}°: erro lateral {abs(completo[4] - linear[4]):.4f} m/s², vertical {completo[5]:.3f} m/s²")
```

```
A: (12, 12)  B: (12, 4)  dvx/dtheta = g  dvy/dphi = -g
 5°: erro lateral 0.0011 m/s², vertical -0.037 m/s²
20°: erro lateral 0.0691 m/s², vertical -0.592 m/s²
```

A versão linear acha que inclinar não faz o drone descer. A 20°, ele perde 0,59 m/s² de sustentação.

</details>

## Onde isso falha

Modelo bom não é o mais completo. É o mais simples que ainda responde à pergunta. Se você não sabe para que serve um termo, ele vai atrapalhar a procura do erro. E concordar com um ensaio não prova o modelo: só diz que ele não foi desmentido *ali*. A comparação com o mundo real está em [Da simulação à bancada](/robo-real/identificar-e-validar/).

O material deste capítulo, com notebook e testes, está em [Robotica-38-45.zip](/midia/robotica-38-45.zip): extraia a pasta e siga o `LEIA-ME.md`.

## Treino rápido

Use um carrinho de 3 kg, com $I=0{,}01$ kg·m² nas rodas, raio de 10 cm e sem resistência.

1. A roda girou 8 rad sem patinar. Quanto ele andou?
2. A massa equivalente
3. A aceleração com torque de 0,8 N·m
4. A tração do chão nesse caso
5. O μ mínimo, com normal de 20 N na roda motriz

<details>
<summary>Respostas do treino</summary>

1. $0{,}1\times8=0{,}8$ m
2. $3+0{,}01/0{,}01=4$ kg
3. $F=0{,}8/0{,}1=8$ N, e $8/4=2$ m/s²
4. $8-1\times2=6$ N, que também é $3\times2$
5. $6/20=0{,}3$

</details>

## Exercícios

**1.** Para $m=1{,}5$ kg, $r=0{,}1$ m, $I=0{,}005$ kg·m² e $\tau=0{,}4$ N·m, calcule à mão a aceleração inicial e a tração.

**2.** A normal na roda motriz é 5 N e $\mu=0{,}5$. Que hipótese cai? Que variável a mais permitiria detectar a falha?

**3.** O mesmo carrinho sobe uma rampa de ângulo $\alpha$. O que muda na equação? Que força $F$ o mantém parado?

**4.** Um colega mediu só a velocidade final, 2 m/s com 4 N, e concluiu que a massa é 2 kg. O que ele descobriu de verdade, e que ensaio faltou?

**5.** Aplique os passos 1 a 5 a uma massa pendurada em uma mola com amortecedor. Se $q$ é medido do equilíbrio, por que o peso desaparece?

<details>

<summary>Resposta 1</summary>

$I/r^2=0{,}5$ kg e $m_e=2$ kg. $F=4$ N, então $\dot v=2$ m/s². $F_t=4-0{,}5\times2=3$ N.

</details>

<details>

<summary>Resposta 2</summary>

Cai o rolamento sem patinar: o chão dá 2,5 N e o modelo pediu 3 N. Guarde a velocidade angular da roda como estado separado e compare $r\omega$ com a velocidade do centro, medida por um sensor independente da roda.

</details>

<details>

<summary>Resposta 3</summary>

Entra a parte do peso ao longo da rampa: $m_e\dot v=F-bv-mg\sin\alpha$. Repare: $m_e$ na inércia, mas $m$ no peso, porque o giro não pesa. Parado, $F=mg\sin\alpha$.

Por Lagrange, a rampa entra na energia potencial, $V=mgx\sin\alpha$, e a conta C devolve o mesmo $-mg\sin\alpha$.

</details>

<details>

<summary>Resposta 4</summary>

Ele descobriu $b=F/v=2$ N·s/m. A massa não aparece no regime. Para achar $m_e$, meça a subida: o tempo até 63% da velocidade final é $T=m_e/b$.

</details>

<details>

<summary>Resposta 5</summary>

Com $z$ medido a partir da mola solta, $m\ddot z=mg-kz-b\dot z$. No equilíbrio, $kz_0=mg$. Troque $z=z_0+q$: o $mg$ cancela com $kz_0$ e fica $m\ddot q=-kq-b\dot q$. O peso só escolhe *onde* a massa descansa, não *como* ela balança.

</details>

**Próximo:** [3.1 · Referenciais no plano](/robos-moveis/referenciais-no-plano/)
