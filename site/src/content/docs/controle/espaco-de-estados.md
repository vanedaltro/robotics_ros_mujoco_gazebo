---
title: "5.9 · Linearização, polos e realimentação de estado"
description: "Equilibre uma vassoura na palma da mão. Você olha o ângulo, sente a velocidade com que ela cai e mexe a mão para o lado da queda. Se só ligar para o ângulo, a…"
---

Equilibre uma vassoura na palma da mão. Você olha o ângulo, sente a velocidade com que ela cai e mexe a mão para o lado da queda. Se só ligar para o ângulo, a vassoura vence. Se só ligar para ela, você sai andando pela casa.

São quatro informações (ângulo, velocidade da queda, posição e velocidade da mão) e uma mão só. Como transformar isso em quatro números de ganho sem chutar? O caminho tem três paradas: trocar a física curva por uma reta, ler nos polos o que ela faz sozinha e escolher polos melhores.

**Antes de começar:** [Estado: a memória do sistema](/fisica/estado/), [autovalores](/matematica/autovalores-e-svd/) e as derivadas parciais de [Várias variáveis](/matematica/varias-variaveis/).

## Parada 1: trocar a curva pela reta

Perto de um ponto, toda curva suave parece uma reta. Para o seno, perto de zero, a reta é $\operatorname{sen}\theta \approx \theta$, com $\theta$ em radianos. O primeiro pedaço que a gente joga fora é $-\theta^3/6$.

![Seno em verde e reta tangente em laranja, que se afastam quando o ângulo cresce](/midia/b22.png)

*A reta acompanha o seno perto de zero e depois se empolga. A numeração nas imagens deste capítulo é de uma edição anterior. Cena animada em [Robotica Manim](/midia/robotica-manim.mp4), aos 08:24.*

Quanto custa? Um drone que se inclina de $\theta$, com o empuxo segurando o peso no eixo dele, ganha aceleração lateral de $g\operatorname{sen}\theta$. A versão reta é $g\,\theta$.

| Inclinação | Exato (m/s²) | Reta (m/s²) | Erro |
| --- | --- | --- | --- |
| 5° | 0,8550 | 0,8561 | 0,0011 m/s² (0,13%) |
| 20° | 3,3552 | 3,4243 | 0,0691 m/s² (2,1%) |

O ângulo ficou 4 vezes maior e o erro, 64 vezes: é o cubo aparecendo.

![Aceleração lateral exata e linear em função do ângulo](/midia/b45.png)

*Perto do pairado, exato (verde) e linear (laranja) quase se confundem. Animação em [Robotica Manim](/midia/robotica-manim.mp4), aos 17:36. O drone completo está em [Projeto · Drone com MPC](/voo/drone-com-mpc/).*

### Com várias variáveis

Escreva a física como $\dot x = f(x, u)$, onde $x$ é a lista de estados e $u$ o comando. Escolha um ponto de equilíbrio $(x_0, u_0)$, onde $f = 0$, e olhe só os desvios $\delta x = x - x_0$ e $\delta u = u - u_0$:

$$
\delta\dot x \approx A\,\delta x + B\,\delta u, \qquad
A = \frac{\partial f}{\partial x}\bigg|_{0}, \quad B = \frac{\partial f}{\partial u}\bigg|_{0}
$$

Cada número de $A$ responde a uma pergunta: "mexendo só neste estado, quanto muda a taxa daquele?". Derive **primeiro** e substitua o ponto **depois**. Na ordem contrária você deriva uma constante e ganha uma matriz de zeros, muito limpa e muito inútil.

### Quando a reta apaga o movimento

A velocidade lateral de um robô com rodas é $v\operatorname{sen}\psi$. Em volta de $v_0 = 1$ m/s e $\psi = 0$, um pequeno giro $\delta\psi$ já desloca o robô para o lado: a derivada vale $v_0 = 1$. Em volta do **repouso**, $v_0 = 0$, a derivada também é zero. A versão reta jura que o robô parado não consegue andar de lado nunca.

Mas ele consegue: gira um pouco **e** avança um pouco. O efeito é o produto $\delta v\,\delta\psi$. Com $\delta v = 0{,}1$ m/s e $\delta\psi = 0{,}1$ rad, dá cerca de 0,01 m/s. Produto de dois desvios é termo de segunda ordem, justo o que a reta descarta.

Quem guarda esses termos é a **Hessiana**, a tabela das segundas derivadas que você viu em [Várias variáveis](/matematica/varias-variaveis/):

$$
f(x_0 + d) \approx f(x_0) + \nabla f^{\,T} d + \tfrac12\, d^{\,T} H\, d
$$

O exemplo clássico é a sela $x^2 - y^2$: na origem o gradiente é zero, mas a Hessiana tem 2 e −2. Um lado sobe, o outro desce.

![Superfície em forma de sela, com o corte em x subindo e o corte em y descendo](/midia/experimento-1.png)

[Movimento.mp4](/midia/movimento.mp4) · Avance até **00:00** para ver a cena.

```python
import sympy as sp
x, y, dv, dpsi = sp.symbols("x y dv dpsi")
print(sp.hessian(x**2 - y**2, (x, y)).eigenvals())
for v0 in (1, 0):
    f = (v0 + dv) * sp.sin(dpsi)            # velocidade lateral
    zero = {dv: 0, dpsi: 0}
    grad = [f.diff(q).subs(zero) for q in (dv, dpsi)]
    print("v0 =", v0, " gradiente", grad, " Hessiana", sp.hessian(f, (dv, dpsi)).subs(zero).tolist())
```

```text
{2: 1, -2: 1}
v0 = 1  gradiente [0, 1]  Hessiana [[0, 1], [1, 0]]
v0 = 0  gradiente [0, 0]  Hessiana [[0, 1], [1, 0]]
```

Com o robô parado, o gradiente some e a Hessiana fica. Moral: a linearização fala do ponto que você escolheu, e só dele. A conta à mão está em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## A vassoura vira carrinho

Uma base de massa $M = 3$ kg anda sobre um trilho. Em cima dela, uma haste leve de $\ell = 0{,}5$ m com uma bolinha de $m = 2$ kg na ponta. O motor aplica a força $F$, em N, na base. A posição da base é $s$ e o ângulo $\theta$ vale zero em pé.

![Desenho do carrinho com pêndulo e dois gráficos: inclinação e posição da base no tempo, soltando de 3, 15, 35 e 60 graus](/midia/carrinho-pendulo.png)

Newton na horizontal (tudo junto) e na direção em que a bolinha cai:

$$
\begin{aligned}
(M + m)\,\ddot s + m\ell\,(\ddot\theta\cos\theta - \dot\theta^2\operatorname{sen}\theta) &= F \\
\ddot s\cos\theta + \ell\,\ddot\theta &= g\operatorname{sen}\theta
\end{aligned}
$$

Perto de em pé, $\cos\theta \approx 1$, $\operatorname{sen}\theta \approx \theta$ e $\dot\theta^2\operatorname{sen}\theta$ é pequeno demais. Fica

$$
(M+m)\,\ddot s + m\ell\,\ddot\theta = F, \qquad \ddot s + \ell\,\ddot\theta = g\,\theta
$$

Da segunda, $\ell\ddot\theta = g\theta - \ddot s$. Ponha na primeira: $(M+m)\ddot s + m g\theta - m\ddot s = F$. Então

$$
\ddot s = \frac{F - m g\,\theta}{M}, \qquad
\ddot\theta = \frac{(M+m)\,g\,\theta - F}{M\ell}
$$

Leia os sinais. Inclinar para a direita ($\theta > 0$) empurra a base para a esquerda e faz a queda acelerar. Empurrar a base para a direita ($F > 0$) traz a haste de volta. É a mão debaixo da vassoura.

Com o estado $x = [s,\ \theta,\ \dot s,\ \dot\theta]^T$ e $g = 9{,}81$ m/s²:

$$
A = \begin{bmatrix} 0&0&1&0\\ 0&0&0&1\\ 0&-6{,}54&0&0\\ 0&32{,}7&0&0 \end{bmatrix}, \qquad
B = \begin{bmatrix} 0\\0\\ 1/3\\ -2/3 \end{bmatrix}
$$

## Parada 2: o que o sistema faz sozinho

Sem comando, $\dot x = A x$. Procure um movimento que mantém a forma e só muda de tamanho: $x(t) = w\,e^{\lambda t}$. Substituindo, $\lambda w = A w$. São os autovalores de $A$, que em controle atendem por **polos**.

- $\lambda$ negativo: o desvio encolhe.
- $\lambda$ positivo: o desvio cresce.
- $\lambda$ complexo: oscila, e a parte real diz se cresce ou encolhe.

![Desvio no tempo com polo negativo, que decai, e com polo positivo, que cresce](/midia/b31.png)

*Animação em [Robotica Manim](/midia/robotica-manim.mp4), aos 12:00.*

Na haste, $\ddot\theta = 32{,}7\,\theta$ dá $\lambda^2 = 32{,}7$ e $\lambda = \pm 5{,}72$ s⁻¹. O positivo é a queda. No modo puro de queda, em meio segundo o desvio é multiplicado por $e^{5{,}72 \times 0{,}5} \approx 17{,}4$: um grau vira dezessete. Na prática a conta para de valer antes disso, porque o ângulo deixou de ser pequeno.

Isso também diz quanto tempo você tem: o desvio dobra a cada $\ln 2/5{,}72 = 0{,}12$ s. Uma malha que lê o sensor 5 vezes por segundo deixa o desvio triplicar entre uma leitura e outra. No papel ainda dá para segurar; com um pouco de atraso ou um empurrão, vira sorte.

### O motor alcança tudo?

Há um motor e quatro estados. Ele consegue mexer em todos? A força age nas acelerações (coluna $B$); a dinâmica espalha o efeito ($AB$), depois espalha de novo ($A^2B$, $A^3B$). Se essas quatro colunas apontam em quatro direções independentes, o sistema é **controlável**:

$$
\operatorname{posto}\,[\,B \;\; AB \;\; A^2B \;\; A^3B\,] = 4
$$

```python
import sympy as sp
s, th, v, w, F = sp.symbols("s theta v omega F")
M, m, l, g = 3, 2, sp.Rational(1, 2), sp.Rational(981, 100)

# base M, haste sem massa, bolinha m na ponta; theta = 0 é em pé
S, C = sp.sin(th), sp.cos(th)
acel = (F + m*S*(l*w**2 - g*C)) / (M + m*S**2)
alfa = (g*S - acel*C) / l

f = sp.Matrix([v, w, acel, alfa])
x = sp.Matrix([s, th, v, w])
em_pe = {s: 0, th: 0, v: 0, w: 0, F: 0}
A = f.jacobian(x).subs(em_pe)
B = f.diff(F).subs(em_pe)
print("A ="); sp.pprint(A.evalf(5))
print("B =", list(B))
print("polos:", [round(float(p), 4) for p in A.eigenvals(multiple=True)])
Ctr = sp.Matrix.hstack(B, A*B, A**2*B, A**3*B)
print("posto:", Ctr.rank(), "  det:", sp.N(Ctr.det(), 6))
```

```text
A =
⎡0    0    1.0   0 ⎤
⎢                  ⎥
⎢0    0     0   1.0⎥
⎢                  ⎥
⎢0  -6.54   0    0 ⎥
⎢                  ⎥
⎣0  32.7    0    0 ⎦
B = [0, 0, 1/3, -2/3]
polos: [-5.7184, 5.7184, 0.0, 0.0]
posto: 4   det: -19.0096
```

O SymPy partiu das equações completas e chegou nas mesmas matrizes. Fazendo a conta com letras, o determinante é $-g^2/(M^4\ell^4)$: nunca é zero, enquanto houver gravidade. No espaço, sem ela, a haste não cairia, mas também não daria para arrumar a haste e a base com o mesmo motor.

## Parada 3: escolher os polos

**Realimentação de estado** é usar todos os estados, cada um com seu ganho:

$$
u = -K x = -(k_1 s + k_2\theta + k_3\dot s + k_4\dot\theta)
$$

Ponha na dinâmica: $\dot x = (A - BK)\,x$. A matriz mudou, e os polos mudam junto. Se o sistema é controlável, dá para pô-los onde quiser.

![Base móvel com uma massa no alto da haste](/midia/b32.png)

*A base corre para debaixo da massa. Animação em [Robotica Manim](/midia/robotica-manim.mp4), aos 12:24.*

### À mão, com dois estados

Pegue um sistema menor, $\ddot\theta = \alpha\,\theta + \beta\,u$, com $\alpha = 9$ e $\beta = 2$. Com $u = -k_p\theta - k_v\dot\theta$:

$$
\ddot\theta + \beta k_v\,\dot\theta + (\beta k_p - \alpha)\,\theta = 0
$$

Para ter polos em −3 e −4, o polinômio é $(\lambda+3)(\lambda+4) = \lambda^2 + 7\lambda + 12$. Compare termo a termo:

$$
2k_v = 7 \Rightarrow k_v = 3{,}5, \qquad 2k_p - 9 = 12 \Rightarrow k_p = 10{,}5
$$

Com $\theta = 0{,}2$ rad, parado, o comando inicial é $-10{,}5 \times 0{,}2 = -2{,}1$. É o PD de sempre, só que com ganhos calculados.

### Com quatro estados

A mesma comparação de termos, organizada em matrizes, é a **fórmula de Ackermann**: $K = [0\;0\;0\;1]\,\mathcal C^{-1}\,p(A)$, onde $\mathcal C$ é a matriz de controlabilidade e $p$ é o polinômio com os polos que você quer. (É outro Ackermann, não o da direção de carro.)

O teste vem com o modelo **completo**, sem aproximação. **Preveja:** até que inclinação o ganho calculado na reta ainda segura a haste?

```python
import numpy as np
from scipy.linalg import solve_continuous_are
M, m, l, g, h = 3.0, 2.0, 0.5, 9.81, 0.001
A = np.array([[0,0,1,0],[0,0,0,1],[0,-m*g/M,0,0],[0,(M+m)*g/(M*l),0,0]])
B = np.array([[0],[0],[1/M],[-1/(M*l)]])

def polos_para_K(polos):                       # fórmula de Ackermann
    C = np.hstack([B, A@B, A@A@B, A@A@A@B])
    p = np.poly(polos)                         # coeficientes do polinômio desejado
    pA = sum(c*np.linalg.matrix_power(A, 4-i) for i, c in enumerate(p))
    return np.linalg.solve(C.T, [0, 0, 0, 1]) @ pA

def f(x, F):                                   # modelo completo, sem aproximar
    s, th, v, w = x
    S, C = np.sin(th), np.cos(th)
    a = (F + m*S*(l*w*w - g*C)) / (M + m*S*S)
    return np.array([v, w, a, (g*S - a*C)/l])

def soltar(K, graus, T=8):
    x = np.array([0, np.radians(graus), 0, 0])
    forca = desloc = 0
    for _ in range(round(T/h)):
        F = -K @ x
        k1 = f(x, F); k2 = f(x + h/2*k1, F); k3 = f(x + h/2*k2, F); k4 = f(x + h*k3, F)
        x = x + h/6*(k1 + 2*k2 + 2*k3 + k4)
        forca, desloc = max(forca, abs(F)), max(desloc, abs(x[0]))
        if abs(x[1]) > np.pi/2:
            return "caiu"
    return f"pico {forca:6.2f} N, anda até {desloc:.3f} m, termina em {np.degrees(x[1]):+.3f}°"

K = polos_para_K([-1.5, -2, -5, -6])
print("K escolhido por polos:", K.round(3))
print("polos fechados:", np.sort(np.linalg.eigvals(A - B@K[None]).real).round(4))
for graus in (3, 15, 35, 60):
    print(f"{graus:3}°: {soltar(K, graus)}")
P = solve_continuous_are(A, B, np.diag([10, 80, 2, 3]), [[1]])
Kq = (B.T @ P)[0]
print("K do LQR:", Kq.round(4))
for graus in (3, 15):
    print(f"{graus:3}°: {soltar(Kq, graus)}")
```

```text
K escolhido por polos: [ -13.761 -163.181  -21.101  -32.3  ]
polos fechados: [-6.  -5.  -2.  -1.5]
  3°: pico   8.54 N, anda até 0.075 m, termina em +0.000°
 15°: pico  42.72 N, anda até 0.391 m, termina em +0.000°
 35°: pico  99.68 N, anda até 1.105 m, termina em +0.001°
 60°: caiu
K do LQR: [  -3.1623 -121.5209   -6.9801  -22.551 ]
  3°: pico   6.36 N, anda até 0.131 m, termina em +0.007°
 15°: pico  31.81 N, anda até 0.680 m, termina em +0.037°
```

A reta foi generosa: segurou até 35°. Só que olhe a coluna da força antes de comemorar.

Solte a haste e veja quanto a base precisa correr:

<cena-3d nome="vassoura-no-carrinho"></cena-3d>

## A força existe?

A força na base vem do atrito das rodas com o chão. Com coeficiente $\mu = 0{,}6$, o máximo é

$$
\mu\,(M+m)\,g = 0{,}6 \times 5 \times 9{,}81 = 29{,}43 \text{ N}
$$

Soltando a 15°, os dois controladores pedem mais que isso: 42,7 e 31,8 N. O modelo não tem roda, então não reclama; o robô de verdade patinaria. Com a força cortada em 29,43 N, a mesma simulação dá outro resultado: o ganho por polos ainda segura 25° e perde em 30°. O do LQR segura os 30°.

Polos mais rápidos pedem mais força. Então como escolher? O segundo ganho do programa veio de outra pergunta: em vez de "onde ficam os polos?", "quanto incomoda cada erro, e quanto custa a força?". Os pesos ali foram 10 para a posição, 80 para o ângulo, 2 e 3 para as velocidades e 1 para a força. Essa é a ideia do próximo capítulo.

## Onde isso falha

**Falta medir.** $u = -Kx$ precisa dos quatro estados. Se o sensor só informa a posição da base, faltam o ângulo e as duas velocidades. Eles precisam ser medidos ou estimados: [Observadores e LQG](/estimacao/lqg/).

**O motor não alcança.** Existe um teste por modo: se $w^T A = \lambda w^T$ e $w^T B = 0$, aquele modo ignora o motor, e nenhum $K$ mexe nele. Se ele já encolhe sozinho, tudo bem. Se cresce, o problema é mecânico, não de software.

**O sinal trocou.** Quem monta o robô com o motor ao contrário troca $-K$ por $+K$, e o controlador passa a ajudar a queda, com entusiasmo. Teste o sinal com o robô suspenso e torque limitado.

No R180, a mesma receita aparece com medidas reais do projeto: comece por [Ficar em pé: PD de pitch](/r180/pd-de-pitch/) e chegue em [LQR e LQG no R180](/r180/lqr-e-lqg/).

## Treino rápido

1. Quanto vale sen 0,1 na versão reta?
2. Um polo em +2 e outro em −5. O sistema fica parado sozinho?
3. Polo em +0,7 s⁻¹. Em quanto tempo o desvio dobra?
4. São quatro estados e a matriz de controlabilidade tem posto 3. Dá para escolher todos os polos?
5. Para polos em −1 e −2, qual o polinômio?

<details>

<summary>Respostas do treino</summary>

1. 0,1. O valor exato é 0,0998.
2. Não. O +2 cresce.
3. ln 2/0,7 = 1 s.
4. Não. Uma direção ignora o motor.
5. λ² + 3λ + 2.

</details>

## Exercícios

**1.** Dado $A = \begin{bmatrix}0&1\\4&0\end{bmatrix}$, $B = \begin{bmatrix}0\\1\end{bmatrix}$ e $K = [6,\ 3]$, calcule os polos com e sem controle. E se alguém trocar o sinal de $K$?

<details>

<summary>Resposta 1</summary>

Sem controle: $\lambda^2 = 4$, polos ±2. Com controle: $\lambda^2 + 3\lambda + (6 - 4) = 0$, polos −1 e −2. Com sinal trocado: $\lambda^2 - 3\lambda - 10 = 0$, polos 5 e −2. O robô cai mais depressa do que cairia desligado.

</details>

**2.** Para $\ddot\theta = 9\theta + 2u$, calcule os ganhos com polos em −5 e −6. Compare o comando inicial em $\theta = 0{,}2$ rad.

<details>

<summary>Resposta 2</summary>

$(\lambda+5)(\lambda+6) = \lambda^2 + 11\lambda + 30$. Então $k_v = 5{,}5$ e $k_p = 39/2 = 19{,}5$. O comando inicial é −3,9, contra −2,1. Quase o dobro da força para uma resposta mais rápida.

</details>

**3.** Uma base com rodas anda em linha reta a $v_0$. Qual entrada de $A$ liga o erro de rumo à velocidade lateral? O que acontece com ela quando o robô para, e o que isso diz sobre corrigir o erro lateral parado?

<details>

<summary>Resposta 3</summary>

É $\partial(v\operatorname{sen}\psi)/\partial\psi = v_0\cos 0 = v_0$. Parado, vira zero, e o modelo linear perde o controle da posição lateral. O robô real ainda chega lá, mas só manobrando (girar e avançar juntos). É a razão de a lei de [Seguir uma curva](/controle/seguir-uma-curva/) desligar a correção lateral quando a velocidade é zero.

</details>

**4.** Aumente os polos do programa para −3, −4, −10 e −12 e solte a 15°. Preveja: a força sobe quanto? E o deslocamento da base?

<details>

<summary>Resposta 4</summary>

O pico vai de 42,7 para 154 N, e a base anda menos: 0,247 m em vez de 0,391 m. Bonito no gráfico e impossível no chão, que só oferece 29,4 N.

</details>

**Próximo:** [5.10 · LQR: escolher ganhos por custo](/controle/lqr/)
