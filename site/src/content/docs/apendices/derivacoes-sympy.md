---
title: "Derivações completas com SymPy"
description: "Você derivou a dinâmica do drone à mão, encheu quatro folhas, e na terceira tem um sinal trocado. Em qual linha? Boa sorte."
---

Você derivou a dinâmica do drone à mão, encheu quatro folhas, e na terceira tem um sinal trocado. Em qual linha? Boa sorte.

O SymPy não troca sinal. Ele também não sabe se a sua equação descreve um drone ou uma torradeira: isso é com você. O combinado desta página é esse. Você escreve a física, ele faz a álgebra, e os dois se vigiam.

São 16 derivações, do raio de uma roda ao voo de um quadricóptero. Cada uma tem um link para o capítulo que explica o assunto. Use esta página como caderno de consulta: abra a que precisar, na hora em que precisar.

**Antes de começar:** o ambiente de [Preparar o ambiente: Python, NumPy, SymPy e MuJoCo](/apendices/ambiente/) e a introdução ao SymPy em [Como modelar um sistema físico](/fisica/como-modelar/).

## Preparação

Use um caderno Jupyter só para esta página, porque as letras são reutilizadas entre os blocos. Rode esta célula e depois as derivações em ordem. Para voltar direto à perna que estica, rode a 11 e a 12. Para voltar ao drone, rode da 13 à 16.

```python
import numpy as np
import sympy as sp

def mostrar(nome, matriz):
    print(nome, "=")
    for linha in sp.Matrix(matriz).tolist():
        print("  ", linha)
```

## Como ler as contas

Uma **variável** pode mudar durante o experimento. Um **parâmetro** fica parado. Em $x=r\theta$, o ângulo muda e o raio não. Para isolar uma letra, faça a mesma operação dos dois lados: divida por $r$ e sai $\theta=x/r$.

Em Python, `=` dá nome a uma coisa. Quem escreve uma igualdade matemática é `sp.Eq`. `subs` troca letras por valores, e `simplify(esquerda - direita)` tem de dar zero quando os dois lados são iguais. Use `sp.Rational(1, 2)` para frações e deixe os decimais para a simulação.

A derivada mede a rapidez da mudança: posição em metros, primeira derivada em m/s, segunda em m/s². A integral soma pedacinhos: cada $v(t)\,\Delta t$ é um deslocamento em metros.

## 1 · Símbolos e equações

Uma roda andou uma distância $x$ sem patinar e girou $\theta$. Qual é o raio dela? Divida $x=r\theta$ por $\theta$, desde que ela tenha girado alguma coisa. Contexto: [Números, unidades e álgebra](/matematica/numeros-e-algebra/) e [Rolamento: da roda ao chão](/fisica/rolamento/).

```python
r, theta, x = sp.symbols("r theta x", positive=True)
rolamento = sp.Eq(x, r * theta)
print("raio:", sp.solve(rolamento, r)[0])
volta = (r * theta).subs({r: sp.Rational(1, 10), theta: 2 * sp.pi})
print("uma volta:", volta, "=", volta.evalf(4), "m")
print("fatorado:", sp.factor(sp.expand((r + theta) ** 2)))
```

```
raio: x/theta
uma volta: pi/5 = 0.6283 m
fatorado: (r + theta)**2
```

`Rational` manteve o $\pi/5$ exato. A última linha é só treino de álgebra: somar metros com radianos não tem sentido físico, e o SymPy não reclamou.

## 2 · Vetores, trigonometria e sistemas

Primeiro, projete a velocidade nos dois eixos. Depois, ache quanto cada roda precisa girar para o robô andar a $v$ e virar a $\omega$. No papel: some as duas equações e uma incógnita some. Contexto: [Vetores](/matematica/vetores/) e [Matrizes e sistemas lineares](/matematica/matrizes/).

```python
v, rumo, w = sp.symbols("v psi omega", real=True)
r, d = sp.symbols("r d", positive=True)
w_dir, w_esq = sp.symbols("w_dir w_esq")
V = sp.Matrix([v * sp.cos(rumo), v * sp.sin(rumo)])
print("2 m/s a 30°:", V.subs({v: 2, rumo: sp.pi / 6}).tolist())
assert sp.trigsimp(V.dot(V) - v**2) == 0
rodas = sp.solve([r * (w_dir + w_esq) - 2 * v, r * (w_dir - w_esq) - d * w], [w_dir, w_esq])
print("direita: ", rodas[w_dir])
print("esquerda:", rodas[w_esq])
```

```
2 m/s a 30°: [[sqrt(3)], [1]]
direita:  (d*omega + 2*v)/(2*r)
esquerda: (-d*omega + 2*v)/(2*r)
```

O `assert` confere Pitágoras: projetar não muda o tamanho da velocidade. Sem giro, $\omega=0$, as duas rodas vão a $v/r$.

## 3 · Como uma derivada nasce

Velocidade média é deslocamento dividido por intervalo. Encolha o intervalo $h$ até quase nada e ela vira a velocidade instantânea. Contexto: [Derivadas: a taxa de variação](/matematica/derivadas/).

```python
t, h = sp.symbols("t h", real=True)
x = 2 * t**2
media = (x.subs(t, t + h) - x) / h
print("média:", sp.cancel(media))
v = sp.limit(media, h, 0)
print("limite:", v, "| aceleração:", sp.diff(x, t, 2))
assert v == sp.diff(x, t)
theta = sp.Function("theta")(t)
r = sp.Symbol("r", positive=True)
print("ponta da roda:", sp.diff(r * sp.cos(theta), t))
```

```
média: 2*h + 4*t
limite: 4*t | aceleração: 4
ponta da roda: -r*sin(theta(t))*Derivative(theta(t), t)
```

Na última linha apareceu $-r\sin(\theta)\,\dot\theta$. O $\dot\theta$ é a regra da cadeia cobrando a parte dela, porque o ângulo também depende do tempo.

## 4 · Integrais e condição inicial

Integrar a velocidade diz *quanto* você andou. Não diz *onde* está. Para isso falta saber de onde saiu, o $x_0$. A letra $\tau$ é o tempo auxiliar que corre de 0 até $t$. Contexto: [Integrais: somar pequenos pedaços](/matematica/integrais/).

```python
t, tau, x0 = sp.symbols("t tau x0")
x = x0 + sp.integrate(4 * tau, (tau, 0, t))
assert sp.diff(x, t) == 4 * t
print("posição:", x, "| em 2 s, saindo de 3 m:", x.subs({x0: 3, t: 2}), "m")
angulo = sp.integrate(4 * sp.pi * tau, (tau, 0, 1))
print("ângulo:", angulo, "rad | distância:", angulo / 10, "m")
```

```
posição: 2*t**2 + x0 | em 2 s, saindo de 3 m: 11 m
ângulo: 2*pi rad | distância: pi/5 m
```

A segunda conta é uma roda de 10 cm de raio que dá exatamente uma volta. É o experimento 1 de [Treze experimentos curtos em Python](/apendices/experimentos-python/), agora sem erro nenhum de arredondamento.

## 5 · Newton e arrasto

Uma força $F$ empurra e o atrito viscoso $bv$ segura: $m\dot v=F-bv$. O SymPy resolve, e a gente confere colocando a solução de volta na equação. Contexto: [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

```python
t, m, b, F = sp.symbols("t m b F", positive=True)
v = sp.Function("v")(t)
newton = sp.Eq(m * sp.diff(v, t), F - b * v)
solucao = sp.dsolve(newton, ics={v.subs(t, 0): 0}).rhs
print("v(t) =", solucao)
print("no fim:", sp.limit(solucao, t, sp.oo))
assert sp.simplify(m * sp.diff(solucao, t) + b * solucao - F) == 0
```

```
v(t) = F/b - F*exp(-b*t/m)/b
no fim: F/b
```

Dobre $m$: a velocidade final não muda, porque não tem $m$ nela. A constante de tempo $m/b$ dobra. Carrinho gordo chega ao mesmo lugar, só que mais tarde.

## 6 · Motor de corrente contínua

Duas leis, uma para cada metade do motor. Kirchhoff no circuito e soma de torques no eixo. Resolva primeiro para as derivadas; depois zere as duas para achar o regime. Contexto: [Eletricidade e motor de corrente contínua](/fisica/eletricidade-e-motor/).

```python
i, w, di, dw, V = sp.symbols("i omega di domega V")
L, R, k_e, k_t, J, b = sp.symbols("L R k_e k_t J b", positive=True)
circuito = L * di + R * i + k_e * w - V
eixo = J * dw + b * w - k_t * i
derivadas = sp.solve([circuito, eixo], [di, dw])
print("di/dt =", derivadas[di])
print("dω/dt =", derivadas[dw])
regime = sp.solve([circuito.subs(di, 0), eixo.subs(dw, 0)], [i, w])
valores = {V: 12, R: 2, k_e: sp.Rational(1, 10), k_t: sp.Rational(1, 10), b: sp.Rational(1, 50)}
print("regime:", [regime[z].subs(valores) for z in (i, w)])
```

```
di/dt = (-R*i + V - k_e*omega)/L
dω/dt = (-b*omega + i*k_t)/J
regime: [24/5, 24]
```

Corrente de 4,8 A e rotação de 24 rad/s, com 12 V. Procure o acoplamento: a rotação entra na conta da corrente por $k_e\omega$, e a corrente entra na conta da rotação por $k_ti$. Cada equação precisa da outra.

## 7 · As primeiras matrizes de controle

Um lembrete antes. Um vetor coluna empilha quantidades em uma ordem fixa. Cada linha da matriz multiplica essas quantidades e soma: para $x=(q,v)$, a linha `[0, 1]` devolve $v$. O **posto** conta quantas direções independentes existem. Um **autovetor** é uma direção que a matriz só estica, e o **autovalor** é o quanto.

O **Jacobiano** guarda as derivadas parciais: cada uma mexe em uma variável e congela as outras. Aplicado a $\dot x=f$ e a $y=h$, ele entrega $A$, $B$, $C$ e $D$. Contexto: [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/).

```python
q, v, u = sp.symbols("q v u")
m, b, k = sp.symbols("m b k", positive=True)
estado, entrada = sp.Matrix([q, v]), sp.Matrix([u])
f = sp.Matrix([v, (u - b * v - k * q) / m])
y = sp.Matrix([q])
A, B = f.jacobian(estado), f.jacobian(entrada)
C, D = y.jacobian(estado), y.jacobian(entrada)
for nome, matriz in [("A", A), ("B", B), ("C", C), ("D", D)]:
    print(nome, "=", matriz.tolist())
print("polos:", list(A.subs({m: 2, b: 4, k: 10}).eigenvals()))
print("posto de (B | AB):", B.row_join(A * B).rank())
```

```
A = [[0, 1], [-k/m, -b/m]]
B = [[0], [1/m]]
C = [[1, 0]]
D = [[0]]
polos: [-1 - 2*I, -1 + 2*I]
posto de (B | AB): 2
```

Posto 2, com dois estados: o sistema é **controlável**. Uma força só consegue levar a massa a qualquer posição *e* velocidade. O `I` é a unidade imaginária, que o livro escreve $j$.

## 8 · Odometria exata

O robô sai com rumo zero, anda a $v$ e gira a $\omega$, os dois constantes. A fórmula da curva divide por $\omega$, e em linha reta isso vira divisão por zero. O limite resolve. Contexto: [Odometria e o erro que se acumula](/robos-moveis/odometria/).

```python
v, w, t = sp.symbols("v omega t", positive=True)
tau = sp.Symbol("tau", real=True)
curva = sp.Matrix([sp.integrate(v * g(w * tau), (tau, 0, t)) for g in (sp.cos, sp.sin)])
print("curva:", sp.simplify(curva).tolist())
print("reta:", curva.applyfunc(lambda e: sp.limit(e, w, 0)).tolist())
print("quarto de volta:", curva.subs({v: sp.Rational(1, 2), w: 1, t: sp.pi / 2}).tolist())
```

```
curva: [[v*sin(omega*t)/omega], [v*(1 - cos(omega*t))/omega]]
reta: [[t*v], [0]]
quarto de volta: [[1/2], [1/2]]
```

A reta termina em $(vt,\ 0)$ e o quarto de círculo em (0,5 m; 0,5 m). No seu programa, trate giro quase zero à parte. O Python não sabe tirar limite sozinho.

## 9 · Robô diferencial com torques

Torque dividido pelo raio dá a força de cada roda. A soma das forças acelera o robô; a diferença, vezes meia bitola, faz girar. Aqui a inércia das rodas foi desprezada. Derive primeiro e só depois ponha a trajetória. Contexto: [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/).

```python
x, y, rumo, v, w, t_dir, t_esq = sp.symbols("x y psi v omega t_dir t_esq")
r, d, m, J, b, c = sp.symbols("r d m J b c", positive=True)
estado, torques = sp.Matrix([x, y, rumo, v, w]), sp.Matrix([t_dir, t_esq])
f = sp.Matrix([
    v * sp.cos(rumo),
    v * sp.sin(rumo),
    w,
    ((t_dir + t_esq) / r - b * v) / m,
    (d * (t_dir - t_esq) / (2 * r) - c * w) / J,
])
valores = {r: sp.Rational(1, 10), d: sp.Rational(2, 5), m: 8, J: sp.Rational(1, 2), b: 2, c: sp.Rational(3, 10)}
mostrar("A", f.jacobian(estado).subs(valores).subs({rumo: 0, w: 0, v: 1}))
mostrar("B", f.jacobian(torques).subs(valores))
base = sp.lambdify((estado, torques), f.subs(valores), "numpy")
print("na reta:", base([0, 0, 0, 1, 0], [0.1, 0.1]).ravel())
```

```
A =
   [0, 0, 0, 1, 0]
   [0, 0, 1, 0, 0]
   [0, 0, 0, 0, 1]
   [0, 0, 0, -1/4, 0]
   [0, 0, 0, 0, -3/5]
B =
   [0, 0]
   [0, 0]
   [0, 0]
   [5/4, 5/4]
   [4, -4]
na reta: [1. 0. 0. 0. 0.]
```

O `1` na segunda linha de $A$ diz que, a 1 m/s, um rumo torto vira desvio lateral. E repare na última linha impressa: a velocidade está em equilíbrio, mas a posição continua mudando. Andar em linha reta é ficar parado em tudo, menos no lugar.

## 10 · Perna articulada

A ponta é a soma de dois vetores, um por segmento. Derive em relação aos ângulos e sai o Jacobiano $J$. O torque vem de exigir que a potência nas juntas seja igual à potência na ponta. Contexto: [Jacobiano e singularidades](/bracos/jacobiano/) e [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/).

```python
a, b, da, db, Fx, Fy = sp.symbols("a b da db Fx Fy", real=True)
l1, l2 = sp.symbols("l1 l2", positive=True)
ponta = sp.Matrix([l1 * g(a) + l2 * g(a + b) for g in (sp.cos, sp.sin)])
J = ponta.jacobian([a, b])
giros, forca = sp.Matrix([da, db]), sp.Matrix([Fx, Fy])
torque = J.T * forca
print("det J =", sp.trigsimp(J.det()))
assert sp.expand(torque.dot(giros) - forca.dot(J * giros)) == 0
print("torques:", torque.tolist())
```

```
det J = l1*l2*sin(b)
torques: [[Fx*(-l1*sin(a) - l2*sin(a + b)) + Fy*(l1*cos(a) + l2*cos(a + b))], [-Fx*l2*sin(a + b) + Fy*l2*cos(a + b)]]
```

Ponha `b = 0`, perna esticada: o determinante zera. As duas juntas passam a empurrar a ponta para o mesmo lado, e ela perde uma direção de movimento.

## Derivada parcial ou total?

Pergunta que derruba muita gente bem na porta de Lagrange. Em $f=v\cos\psi$, mexer só em $\psi$ dá a parcial: $-v\sin\psi$. Ao longo do movimento, $v$ e $\psi$ mudam juntos, e a total soma os dois efeitos: $\dot v\cos\psi-v\sin\psi\,\dot\psi$.

A função `dt` da próxima derivação faz exatamente essa soma, para expressões em que o tempo não aparece sozinho.

## 11 · Euler–Lagrange para uma base que se equilibra

Uma base de massa $M$ carrega um peso $m$ na ponta de uma haste $\ell$. O ângulo $a$ é medido a partir da vertical, para cima. Escreva a energia cinética $T$ pela velocidade do peso e a potencial $V$ pela altura dele, com $\mathcal L=T-V$. Para cada coordenada $q$, com força $Q$, a equação é

$$
\frac{d}{dt}\left(\frac{\partial\mathcal L}{\partial\dot q}\right)-\frac{\partial\mathcal L}{\partial q}=Q.
$$

O código junta tudo na forma $H\ddot q=h$: $H$ multiplica as acelerações e $h$ fica com o resto. Contexto: [Lagrange: a dinâmica pela energia](/bracos/lagrange/).

```python
M, m, g, l = sp.symbols("M m g l", positive=True)
x, a, v, w, F = sp.symbols("x a v omega F", real=True)

def lagrange(posicoes, velocidades, forcas, lagrangiana):
    """Devolve H e h de H * aceleracao = h."""
    aceleracoes = sp.symbols(f"acc:{len(posicoes)}")
    variaveis = [*posicoes, *velocidades]
    taxas = [*velocidades, *aceleracoes]

    def dt(e):                          # derivada total no tempo
        return sum(sp.diff(e, z) * dz for z, dz in zip(variaveis, taxas))

    residuos = [
        sp.trigsimp(sp.expand(dt(sp.diff(lagrangiana, vel)) - sp.diff(lagrangiana, pos) - forca))
        for pos, vel, forca in zip(posicoes, velocidades, forcas)
    ]
    return sp.linear_eq_to_matrix(residuos, *aceleracoes)

def energia(comprimento, taxa):
    vx = v + taxa * sp.sin(a) + comprimento * w * sp.cos(a)
    vz = taxa * sp.cos(a) - comprimento * w * sp.sin(a)
    return M * v**2 / 2 + m * (vx**2 + vz**2) / 2 - m * g * comprimento * sp.cos(a)

H, h = lagrange([x, a], [v, w], [F, 0], energia(l, 0))
mostrar("H", H)
mostrar("h", h)
f8 = sp.Matrix([v, w, *H.LUsolve(h)])
valores = {M: 3, m: 2, l: sp.Rational(1, 2), g: sp.Rational(981, 100)}
parado = {a: 0, w: 0, v: 0, F: 0}
A8 = f8.jacobian([x, a, v, w]).subs(parado).subs(valores)
B8 = f8.jacobian([F]).subs(parado).subs(valores)
mostrar("A", A8)
print("B =", B8.tolist())
print("polos:", [sp.N(p, 4) for p in A8.eigenvals()])
```

```
H =
   [M + m, l*m*cos(a)]
   [l*m*cos(a), l**2*m]
h =
   [F + l*m*omega**2*sin(a)]
   [g*l*m*sin(a)]
A =
   [0, 0, 1, 0]
   [0, 0, 0, 1]
   [0, -327/50, 0, 0]
   [0, 327/10, 0, 0]
B = [[0], [0], [1/3], [-2/3]]
polos: [-5.718, 5.718, 0]
```

O polo $+5{,}718$ s⁻¹ é a queda. O sinal menos em $B$ também merece atenção: empurrar a base para a frente derruba o peso para trás. Você já sabia disso se já equilibrou uma vassoura na mão.

## 12 · Comprimento variável e equilíbrio

Rode a 11 antes. A haste agora estica, e $U$ é a força ao longo dela. O estado fica na ordem $(x,a,v,\omega,L,\dot L)$ e as entradas são $F$ e $U$.

Para linearizar $H\ddot q=h$ em torno do repouso, existe um presente: a variação de $H$ aparece multiplicada pela aceleração de equilíbrio, que é zero. Sobra só derivar $h$. Contexto: [Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/).

```python
L, dL, U = sp.symbols("L dL U", real=True)
H9, h9 = lagrange([x, a, L], [v, w, dL], [F, 0, U], energia(L, dL))
mostrar("H", H9)
mostrar("h", h9)
estado9 = [x, a, v, w, L, dL]
equilibrio = {a: 0, v: 0, w: 0, dL: 0, F: 0, U: m * g, L: l}
assert h9.subs(equilibrio) == sp.zeros(3, 1)
G = H9.subs(equilibrio).LUsolve(h9.jacobian([*estado9, F, U]).subs(equilibrio))
completa = sp.zeros(6, 8)
completa[0, 2] = completa[1, 3] = completa[4, 5] = 1
for origem, destino in enumerate([2, 3, 5]):
    completa[destino, :] = G[origem, :]
A9, B9 = sp.simplify(completa[:, :6]), sp.simplify(completa[:, 6:])
mostrar("A", A9)
mostrar("B", B9)
```

```
H =
   [M + m, L*m*cos(a), m*sin(a)]
   [L*m*cos(a), L**2*m, 0]
   [m*sin(a), 0, m]
h =
   [F + L*m*omega**2*sin(a) - 2*dL*m*omega*cos(a)]
   [-L*m*(2*dL*omega - g*sin(a))]
   [L*m*omega**2 + U - g*m*cos(a)]
A =
   [0, 0, 1, 0, 0, 0]
   [0, 0, 0, 1, 0, 0]
   [0, -g*m/M, 0, 0, 0, 0]
   [0, g*(M + m)/(M*l), 0, 0, 0, 0]
   [0, 0, 0, 0, 0, 1]
   [0, 0, 0, 0, 0, 0]
B =
   [0, 0]
   [0, 0]
   [1/M, 0]
   [-1/(M*l), 0]
   [0, 0]
   [0, 1/m]
```

O `assert` confirma que, em equilíbrio, a perna segura exatamente o peso: $U=mg$. O termo $2\dot L\omega$ em $h$ é o que faz a patinadora girar mais rápido ao fechar os braços. Ele some na versão linear, porque multiplica duas coisas pequenas.

Para comparar com um modelo no [MuJoCo](/robo-real/mujoco/), ponha os estados na mesma ordem e inclua a massa da haste e a inércia da ponta. Aqui a haste não pesa nada.

## 13 · Rotações em 3D

Três rotações em sequência: guinada $\psi$, arfagem $\theta$ e rolagem $\phi$, multiplicadas na ordem ZYX. A terceira coluna do resultado diz para onde aponta o empuxo do drone, visto do chão. Contexto: [Dinâmica do quadricóptero](/voo/dinamica-do-drone/) e [Rotações em 3D](/bracos/rotacoes-3d/).

```python
phi, theta, psi = sp.symbols("phi theta psi", real=True)
co, si = sp.cos, sp.sin
Rx = sp.Matrix([[1, 0, 0], [0, co(phi), -si(phi)], [0, si(phi), co(phi)]])
Ry = sp.Matrix([[co(theta), 0, si(theta)], [0, 1, 0], [-si(theta), 0, co(theta)]])
Rz = sp.Matrix([[co(psi), -si(psi), 0], [si(psi), co(psi), 0], [0, 0, 1]])
rotacao = Rz * Ry * Rx
eixo_z = sp.Matrix([0, 0, 1])
assert sp.trigsimp(rotacao.T * rotacao) == sp.eye(3)
mostrar("direção do empuxo", rotacao * eixo_z)
nivelado = {phi: 0, theta: 0, psi: 0}
mostrar("Jacobiano no nível", (rotacao * eixo_z).jacobian([phi, theta, psi]).subs(nivelado))
```

```
direção do empuxo =
   [sin(phi)*sin(psi) + sin(theta)*cos(phi)*cos(psi)]
   [-sin(phi)*cos(psi) + sin(psi)*sin(theta)*cos(phi)]
   [cos(phi)*cos(theta)]
Jacobiano no nível =
   [0, 1, 0]
   [-1, 0, 0]
   [0, 0, 0]
```

Perto do nível e com guinada zero, o empuxo aponta para $(\theta,\ -\phi,\ 1)$. Arfar leva para a frente, rolar leva para o lado. A linha de zeros avisa que, em primeira ordem, inclinar não custa altitude. Guarde essa mentirinha para a derivação 16.

## 14 · Newton–Euler do quadricóptero

Rode a 13 antes. São doze estados: posição, velocidade, ângulos e velocidades angulares. As entradas são o empuxo total e três torques. A matriz `E` converte o giro medido no corpo em taxa dos ângulos, e quebra com arfagem de 90°, em que há divisão por $\cos\theta=0$. Contexto: [Dinâmica do quadricóptero](/voo/dinamica-do-drone/).

```python
massa, grav, Ix, Iy, Iz = sp.symbols("m g Ix Iy Iz", positive=True)
pos = sp.Matrix(sp.symbols("x y z"))
vel = sp.Matrix(sp.symbols("vx vy vz"))
ang = sp.Matrix([phi, theta, psi])
giro = sp.Matrix(sp.symbols("p q r"))
T, tx, ty, tz = sp.symbols("T tx ty tz")
inercia = sp.diag(Ix, Iy, Iz)
E = sp.Matrix([
    [1, si(phi) * sp.tan(theta), co(phi) * sp.tan(theta)],
    [0, co(phi), -si(phi)],
    [0, si(phi) / co(theta), co(phi) / co(theta)],
])
aceleracao = T * rotacao * eixo_z / massa - grav * eixo_z
alfa = inercia.LUsolve(sp.Matrix([tx, ty, tz]) - giro.cross(inercia * giro))
estado = sp.Matrix([*pos, *vel, *ang, *giro])
entrada = sp.Matrix([T, tx, ty, tz])
voo = sp.Matrix([*vel, *aceleracao, *(E * giro), *alfa])
pairado = dict.fromkeys([*estado, *entrada], 0)
pairado[T] = massa * grav
assert voo.subs(pairado) == sp.zeros(12, 1)
mostrar("aceleração angular", alfa)
```

```
aceleração angular =
   [(Iy*q*r - Iz*q*r + tx)/Ix]
   [(-Ix*p*r + Iz*p*r + ty)/Iy]
   [(Ix*p*q - Iy*p*q + tz)/Iz]
```

Com empuxo $mg$ e tudo mais zerado, nada muda: é o voo pairado. Em um drone simétrico, cada rotor segura $mg/4$. Os produtos como $qr$ fazem um giro em dois eixos criar aceleração no terceiro, mesmo sem torque.

## 15 · Jacobianos no pairado

Rode a 13 e a 14 antes. A ordem importa: derive primeiro, substitua o equilíbrio depois. Ao contrário, você estaria derivando um vetor de zeros, com resultado previsível. A saída medida aqui é posição e ângulos. Contexto: [Dinâmica do quadricóptero](/voo/dinamica-do-drone/) e [Observadores e LQG](/estimacao/lqg/).

```python
A12 = voo.jacobian(estado).subs(pairado)
B12 = voo.jacobian(entrada).subs(pairado)
saida = sp.Matrix([*pos, *ang])
C12, D12 = saida.jacobian(estado), saida.jacobian(entrada)
print("dimensões:", A12.shape, B12.shape, C12.shape, D12.shape)
print("dvx/dtheta =", A12[3, 7], "| dvy/dphi =", A12[4, 6])
mostrar("B", B12)
```

```
dimensões: (12, 12) (12, 4) (6, 12) (6, 4)
dvx/dtheta = g | dvy/dphi = -g
B =
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [1/m, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 0, 0, 0]
   [0, 1/Ix, 0, 0]
   [0, 0, 1/Iy, 0]
   [0, 0, 0, 1/Iz]
```

São as mesmas matrizes que o experimento 12 de [Treze experimentos curtos em Python](/apendices/experimentos-python/) escreve à mão. Confira os sinais de $g$ lá. Antes de comparar com o MuJoCo, alinhe a ordem dos estados, as entradas e o passo de tempo.

## 16 · Da expressão exata à simulação

Rode da 13 à 15 antes. `lambdify` transforma a expressão em função do NumPy. Inclinamos o drone, mantemos o empuxo de pairado e comparamos o modelo completo com o linear. Contexto: [Controle em torno do pairado](/voo/controle-do-pairado/).

```python
numeros = {massa: 1.2, grav: 9.81, Ix: 0.02, Iy: 0.02, Iz: 0.04}
exato = sp.lambdify((estado, entrada), voo.subs(numeros), "numpy")
A_num = np.array(A12.subs(numeros), float)
for graus in (5, 20):
    e = np.zeros(12)
    e[6] = np.radians(graus)
    completo = exato(e, [1.2 * 9.81, 0, 0, 0]).ravel()
    linear = A_num @ e
    print(f"{graus:2d}°: erro lateral {abs(completo[4] - linear[4]):.4f} m/s², vertical {completo[5]:.3f} m/s²")
```

```
 5°: erro lateral 0.0011 m/s², vertical -0.037 m/s²
20°: erro lateral 0.0691 m/s², vertical -0.592 m/s²
```

A aceleração vertical negativa é a mentirinha da derivação 13 aparecendo: o empuxo inclinado segura menos peso. Esses números são de *um instante*. O experimento 13 da outra página mede posição ao longo do tempo, com controle, e por isso não dá para comparar um com o outro.

## Use nos seus projetos

Em cada projeto, guarde três coisas: uma equação derivada à mão, a mesma equação no SymPy e um teste numérico nas mesmas condições. Anote também a ordem dos estados e das entradas. Só compare com o MuJoCo depois de conferir referenciais, unidades e passo de tempo. Metade dos "erros de física" é uma lista em outra ordem.

## Desafio final

Aumente em 20% a massa do peso da derivação 11, sem reescrever nenhuma equação. Preveja: ele cai mais rápido ou mais devagar? Que termos mudam? E a força que a perna da derivação 12 precisa fazer em equilíbrio?

<details>

<summary>Resposta</summary>

Rode a 11 antes.

```python
valores_novos = {**valores, m: sp.Rational(12, 5)}
for nome, p in [("2,0 kg", valores), ("2,4 kg", valores_novos)]:
    A = f8.jacobian([x, a, v, w]).subs(parado).subs(p)
    queda = max(sp.N(z) for z in A.eigenvals())
    empuxo = (m * g).subs(p)
    print(f"{nome}: polo da queda {float(queda):.3f} 1/s, força da perna em equilíbrio {float(empuxo):.2f} N")
```

```
2,0 kg: polo da queda 5.718 1/s, força da perna em equilíbrio 19.62 N
2,4 kg: polo da queda 5.943 1/s, força da perna em equilíbrio 23.54 N
```

Cai um pouco mais rápido. Em $A$ mudam os dois termos da coluna da inclinação, $-gm/M$ e $g(M+m)/(M\ell)$. $B$ não muda, porque só depende de $M$ e $\ell$. A força da perna sobe os mesmos 20%.

</details>

Para transformar outras expressões em funções numéricas, consulte a [referência de lambdify](https://docs.sympy.org/latest/modules/utilities/lambdify.html).

**Próximo:** [Z2 · Símbolos, unidades e convenções](/apendices/simbolos/)
