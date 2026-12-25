---
title: "10.5 · Projeto · Perna e roda motriz"
description: "Equilibre um cabo de vassoura na palma da mão. Agora ponha uma dobradiça no meio dele. E a sua mão vira uma roda."
---

Equilibre um cabo de vassoura na palma da mão. Agora ponha uma dobradiça no meio dele. E a sua mão vira uma roda.

É este o projeto: uma perna com joelho, em pé sobre uma roda motorizada. Dois motores, três coisas para controlar, e tudo querendo cair. Você vai montar o modelo, provar que dá para equilibrar, projetar o controle e descobrir quanto motor precisa comprar.

**Antes de começar:** [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/), [Rolamento: da roda ao chão](/fisica/rolamento/), [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) e [LQR: escolher ganhos por custo](/controle/lqr/).

## O robô

- **Roda:** raio $r=0{,}10$ m e inércia $I_w=0{,}01$ kg·m².
- **Base:** 3 kg no eixo da roda.
- **Perna:** dois elos de 1 m, sem massa, com 1 kg na ponta de cada um.
- **Motor 1:** entre a roda e o primeiro elo. **Motor 2:** no joelho.

Três números descrevem a postura, $q=(s,\,a,\,b)$: avanço do eixo, em metros; ângulo do primeiro elo, contado da vertical de **baixo**; e ângulo do joelho, relativo ao primeiro elo. Em pé, $a=\pi$ e $b=0$.

Hipóteses: chão plano, roda que não escorrega nem descola, sem atrito nas juntas.

## A massa que a roda finge ter

A energia da base e da roda, andando a $\dot s$, soma translação e giro. Como $\omega=\dot s/r$:

$$
\tfrac12m_b\dot s^2+\tfrac12I_w\left(\frac{\dot s}{r}\right)^2=\tfrac12\left(m_b+\frac{I_w}{r^2}\right)\dot s^2
$$

**Na mão:** $3+0{,}01/0{,}01=4$ kg. A roda se comporta como 1 kg a mais. Some as duas massas da perna: para o avanço, o robô "pesa" 6 kg.

## Para onde vai o torque da roda?

Esta é a parte que distingue uma roda motorizada de uma mão empurrando a base. O motor 1 gira a roda para um lado e, por reação, empurra a **perna** para o outro.

O ângulo que esse motor realmente percorre é o da roda **em relação ao elo**. A roda positiva gira no sentido horário e o elo, no anti-horário, então o ângulo relativo é $s/r+a$. O trabalho virtual é torque vezes ângulo:

$$
\delta W=\tau_1\,\delta\left(\frac{s}{r}+a\right)+\tau_2\,\delta b
$$

Lendo os coeficientes de $\delta s$, $\delta a$ e $\delta b$:

$$
M(q)\ddot q+h(q,\dot q)+G(q)=B_m\tau,\qquad B_m=\begin{bmatrix}1/r&0\\1&0\\0&1\end{bmatrix}
$$

Aquele 1 na segunda linha é a reação. Esqueça-o, e o seu simulador terá um robô empurrado por um fantasma.

```python
import numpy as np
import sympy as sp

s, a, b = sp.symbols("s a b")                 # avanço (m), ângulo do 1º elo, joelho
vs, va, vb = sp.symbols("vs va vb")           # velocidades
q = sp.Matrix([s, a, b])
v = sp.Matrix([vs, va, vb])
GRAV = sp.Rational(981, 100)
MASSA_BASE, INERCIA_RODA, RAIO = 3, sp.Rational(1, 100), sp.Rational(1, 10)

def ao_longo(angulo):
    return sp.Matrix([sp.sin(angulo), -sp.cos(angulo)])

p1 = sp.Matrix([s, 0]) + ao_longo(a)          # massa de 1 kg no joelho
p2 = p1 + ao_longo(a + b)                     # massa de 1 kg na ponta
J1, J2 = p1.jacobian(q), p2.jacobian(q)
M = sp.diag(MASSA_BASE + INERCIA_RODA / RAIO**2, 0, 0) + J1.T * J1 + J2.T * J2
M = sp.simplify(M)
print("M =", M.tolist())

# termos de velocidade e peso, pela receita de Lagrange
T = (v.T * M * v)[0] / 2
V = GRAV * (p1[1] + p2[1])
momento = M * v
bias = momento.jacobian(q) * v - sp.Matrix([(T - V).diff(x) for x in q])

# cada motor gira com: s/r + a (roda contra o elo) e b (joelho)
Bm = sp.Matrix([s / RAIO + a, b]).jacobian(q).T
print("Bm =", Bm.tolist())
```

```text
M = [[6, 2*cos(a) + cos(a + b), cos(a + b)], [2*cos(a) + cos(a + b), 2*cos(b) + 3, cos(b) + 1], [cos(a + b), cos(b) + 1, 1]]
Bm = [[10, 0], [1, 0], [0, 1]]
```

Lá está o 6. O bloco de baixo, 2 por 2, é exatamente a matriz do braço de dois elos. O que há de novo é a primeira linha: andar com a base mexe a perna, e vice-versa.

## Dá para equilibrar?

Linearizamos em volta da postura em pé. Com $\delta q$ sendo o pequeno desvio:

$$
\delta\ddot q=M_0^{-1}(B_m\tau-K_0\,\delta q)
$$

$K_0$ é a derivada do peso em relação à postura. O estado tem seis números, três posições e três velocidades. Se a matriz de **controlabilidade** tiver posto 6, os motores conseguem mexer em todos eles.

```python
em_pe = {a: sp.pi, b: 0, vs: 0, va: 0, vb: 0}
M0 = np.array(M.subs(em_pe), float)
K0 = np.array(bias.jacobian(q).subs(em_pe), float)

def controlabilidade(atuacao):
    A = np.block([[np.zeros((3, 3)), np.eye(3)],
                  [np.linalg.solve(M0, -K0), np.zeros((3, 3))]])
    B = np.vstack([np.zeros((3, atuacao.shape[1])), np.linalg.solve(M0, atuacao)])
    blocos = [B]
    for _ in range(5):
        blocos.append(A @ blocos[-1])
    return A, B, np.linalg.matrix_rank(np.hstack(blocos))

motores = np.array(Bm, float)
A, B, posto = controlabilidade(motores)
print("dois motores:     posto", posto, "de 6")
print("só o da roda:     posto", controlabilidade(motores[:, :1])[2], "de 6")
print("polos sem controle:", np.sort(np.linalg.eigvals(A).real).round(2))
```

```text
dois motores:     posto 6 de 6
só o da roda:     posto 6 de 6
polos sem controle: [-6.01 -2.83  0.    0.    2.83  6.01]
```

Dois polos positivos: duas maneiras independentes de cair. A mais rápida multiplica o erro por $e$ a cada $1/6{,}01=0{,}17$ s.

A surpresa está na segunda linha: no papel, só o motor da roda bastaria, com o joelho solto. O posto responde "é possível?", não "é sensato?".

## O controle

O LQR recebe os pesos de cada desvio e devolve a matriz $K$. Simulamos com o modelo **completo**, não com o linear:

```python
from scipy.integrate import solve_ivp
from scipy.linalg import solve_continuous_are

pesos = np.diag([5, 60, 50, 2, 4, 3])
P = solve_continuous_are(A, B, pesos, np.eye(2))
K = B.T @ P
print("K =", K.round(1).tolist())
modelo = sp.lambdify([s, a, b, vs, va, vb], (M, bias), "numpy")

def torque(x, limite):
    return np.clip(-K @ x, -limite, limite)

def simular(inclinacao, limite=np.inf, tempo=8):
    def campo(t, x):
        massa, resto = modelo(x[0], x[1] + np.pi, *x[2:])
        aceleracao = np.linalg.solve(massa, motores @ torque(x, limite) - resto.ravel())
        return np.concatenate([x[3:], aceleracao])

    def caiu(t, x):
        return abs(x[1]) - np.pi / 2
    caiu.terminal = True
    inicio = [0, np.radians(inclinacao), 0, 0, 0, 0]
    return solve_ivp(campo, [0, tempo], inicio, events=caiu, rtol=1e-8, atol=1e-10, max_step=0.02)

for inclinacao in (2, 10, 30):
    r = simular(inclinacao)
    maior = np.abs(K @ r.y).max(axis=1)
    fim = "de pé" if r.t[-1] == 8 else f"caiu em {r.t[-1]:.2f} s"
    print(f"{inclinacao:2} graus, sem limite   {fim}   roda {maior[0]:5.1f} N m   "
          f"joelho {maior[1]:5.1f} N m   anda {np.abs(r.y[0]).max():.2f} m")
```

```text
K = [[-2.1, 30.1, 6.4, -3.8, 11.6, 3.6], [-0.8, 13.5, 20.4, -1.7, 6.6, 5.6]]
 2 graus, sem limite   de pé   roda   1.0 N m   joelho   0.5 N m   anda 0.11 m
10 graus, sem limite   de pé   roda   5.2 N m   joelho   2.4 N m   anda 0.56 m
30 graus, sem limite   de pé   roda  15.7 N m   joelho   7.1 N m   anda 1.92 m
```

![Posturas do robô ao se recuperar de 30 graus, ângulos no tempo e comparação de motores de 5 e 3 N m](/midia/perna-roda-motriz.png)

*À esquerda, as posturas em seis instantes: a roda corre para debaixo da perna e depois volta à origem. Gráfico gerado com o código deste projeto.*

Ele anda quase 2 m para se salvar de 30°. É a mesma lógica do cabo de vassoura: para não deixar cair, corra para o lado da queda.

## Quanto motor comprar?

"Sem limite" não está à venda. Vamos procurar a maior inclinação recuperável para cada torque máximo, de 2,5 em 2,5 graus:

```python
for limite in (20, 10, 5, 3):
    maior = 0
    for inclinacao in np.arange(2.5, 90, 2.5):
        r = simular(inclinacao, limite)
        if r.t[-1] < 8 or np.abs(r.y[1:3, -1]).max() > 0.02:
            break
        maior = inclinacao
    print(f"torque até {limite:2} N m   recupera até {maior:4.1f} graus")
```

```text
torque até 20 N m   recupera até 57.5 graus
torque até 10 N m   recupera até 47.5 graus
torque até  5 N m   recupera até 32.5 graus
torque até  3 N m   recupera até 22.5 graus
```

Repare: com 30° o controle **pediu** 15,7 N·m, mas um motor de 5 N·m ainda resolve. Saturar não é cair. Já com 3 N·m, os mesmos 30° terminam no chão.

Solte você mesmo. As linhas vermelhas são o limite do motor, a curva cinza é o que o controle pediu e a turquesa é o que o motor entregou.

<cena-3d nome="vassoura-com-joelho"></cena-3d>

## O que entregar

1. A matriz $M$ e a $B_m$ do **seu** robô, com as suas massas e medidas.
2. O posto de controlabilidade e os polos sem controle.
3. A tabela de torque contra inclinação recuperável.
4. Um caso em que o robô cai, com a explicação.
5. Uma frase dizendo o que o modelo não inclui.

## Onde isso falha

- **Aderência.** O modelo proibiu a roda de escorregar. Uma recuperação rápida exige força no chão, e o piso pode não dar. Veja [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/).
- **Contato.** Nada impede a roda de sair do chão neste código, porque ele nem pergunta.
- **Estado perfeito.** O controle leu seis números exatos. Na vida real, vêm de encoder e IMU, com atraso.
- **Garantia local.** O LQR só promete perto da vertical. Os 57,5° são um resultado de simulação, não uma prova.

## Experimento

Tire a reação: use `Bm` com zero no lugar do 1 da segunda linha, como se uma força externa empurrasse a base. Projete $K$ com esse modelo errado e aplique no robô certo. Ele ainda equilibra 10°? E 30°? A cena acima tem esse controle pronto.

<details>
<summary>O que aconteceu aqui</summary>

Equilibra os dois. E com motor limitado ele até recupera um pouco mais: 37,5° com 5 N·m, contra 32,5° do controle certo. Surpresa? O modelo errado gerou ganhos mais fortes na inclinação, e a realimentação perdoa modelo ruim. O preço aparece em outro lugar: sem limite, os mesmos 30° pedem 19 N·m da roda, e não 15,7.

O LQR prometeu o menor **custo**, com os pesos que você escolheu. Nunca prometeu a maior inclinação recuperável. Mas não abuse: no **simulador**, esquecer a reação continua errado, porque ali não há realimentação para consertar a física.

</details>

## Treino rápido

1. A base tem 3 kg. Por que ela "pesa" 4 no avanço?
2. O motor empurra a roda para um lado. O que acontece com a perna?
3. Quantas maneiras independentes de cair ele tem?
4. O controle pediu 15,7 N·m e o motor só dá 5. A 30°, ele cai?
5. Posto 6 garante que dá para usar na prática?

<details>

<summary>Respostas do treino</summary>

1. A roda também precisa girar, e isso vale 1 kg a mais.
2. Leva um empurrão para o outro. É a reação.
3. Duas, uma para cada polo positivo.
4. Não. Saturar não é cair. Com 3 N·m, aí sim.
5. Não. Diz que é possível, não quanto custa.

</details>

## Exercícios

**1.** Troque a roda por uma de raio 0,05 m, com a mesma inércia. Qual a massa equivalente da base com roda? E o primeiro elemento de $B_m$?

<details>

<summary>Resposta 1</summary>

$3+0{,}01/0{,}0025=7$ kg. $1/r$ passa de 10 para 20: o mesmo torque faz o dobro de força no chão, mas a roda gira o dobro para andar o mesmo tanto.

</details>

**2.** Por que a posição $s$ não aparece em $M$ nem no peso?

<details>

<summary>Resposta 2</summary>

O chão é plano e igual em todo lugar. Mudar de posição não muda inércia nem altura. É por isso também que surgem os dois polos em zero: sem controle, nada traz o robô de volta à origem.

</details>

**3.** O polo mais rápido é 6,01 por segundo. Se o controle atrasar 100 ms, quanto o desvio cresce nesse tempo?

<details>

<summary>Resposta 3</summary>

Nessa direção de queda, $e^{6{,}01\times0{,}1}=1{,}82$: quase dobra antes de qualquer reação. Por isso robô baixinho, que cai depressa, precisa de controle rápido.

</details>

**4.** Com um motor só na roda, o posto continua 6. Por que você ainda colocaria o motor do joelho?

<details>

<summary>Resposta 4</summary>

Posto não mede esforço nem margem. Com o joelho solto, o robô vira um pêndulo duplo invertido, que exige movimentos maiores e mais precisão. E ele não poderia agachar nem escolher a altura.

</details>

**Próximo:** [10.6 · Projeto · Mini motor de física](/projetos/projeto-motor-de-fisica/)
