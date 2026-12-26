---
title: "4.10 · Dinâmica do braço de dois elos"
description: "Ligue só o motor do cotovelo. O ombro, sem motor nenhum, sai andando para trás. Não é curto-circuito nem assombração: os dois elos conversam, e mexer em um mexe no…"
---

Ligue só o motor do cotovelo. O ombro, sem motor nenhum, sai andando para trás. Não é curto-circuito nem assombração: os dois elos conversam, e mexer em um mexe no outro.

**Que torque preciso para mover o braço do jeito que eu quero?** A resposta tem três parcelas: uma para acelerar as massas, uma por causa das velocidades e uma para segurar o peso. Juntas, formam a equação mais usada da robótica:

$$
M(q)\,\ddot q+h(q,\dot q)+G(q)=\tau
$$

**Antes de começar:** a [receita de Lagrange](/bracos/lagrange/) e o [Jacobiano](/bracos/jacobiano/). [Matrizes e sistemas lineares](/matematica/matrizes/) ajudam a ler o resultado.

## O braço e o zero dos ângulos

Duas hastes sem massa, de 1 m, com uma massa de 1 kg na ponta de cada uma. O braço se move em um plano vertical. O zero mudou em relação aos capítulos de geometria:

* $a$, do ombro, parte da **vertical de baixo**. Com $a=0$, o braço pende em repouso;
* $b$, do cotovelo, continua partindo do prolongamento do primeiro elo.

![À esquerda, os zeros dos ângulos. À direita, a energia do braço solto: constante com o modelo completo e inventada quando se esquece o termo h.](/midia/braco-angulos-e-energia.png)

Uma haste no ângulo $\theta$ aponta para $e(\theta)=(\operatorname{sen}\theta,-\cos\theta)$. As massas estão em

$$
p_1=e(a),\qquad p_2=e(a)+e(a+b)
$$

![As duas massas e os ângulos medidos da vertical. A numeração na imagem é de uma edição anterior.](/midia/a16.png)

Em 3D, com a câmera girando, a geometria fica mais clara: [veja a animação de 8 s](/midia/t39.mp4).

![O segundo elo herda a rotação do primeiro. A numeração na imagem é de uma edição anterior.](/midia/t39.png)

## Primeira peça: a matriz de massa

A energia cinética soma as duas massas. Os vetores de velocidade se somam **antes** de elevar ao quadrado.

![As setas são as velocidades das duas massas. Girar só o ombro move as duas. A numeração na imagem é de uma edição anterior.](/midia/a17.png)

A massa 1 anda a $\dot a$ (raio de 1 m). A massa 2 soma a velocidade do cotovelo, $\dot a$, com a do segundo elo, $\dot a+\dot b$. Entre as duas direções há um ângulo $b$. O quadrado de uma soma de vetores traz o termo cruzado com o cosseno:

$$
T=\tfrac12\dot a^2+\tfrac12\left[\dot a^2+(\dot a+\dot b)^2+2\cos b\;\dot a(\dot a+\dot b)\right]
$$

Abra os parênteses e junte por $\dot a^2$, $\dot a\dot b$ e $\dot b^2$. O resultado cabe em $T=\frac12\dot q^TM\dot q$, com

$$
M=\begin{bmatrix}3+2\cos b&1+\cos b\\1+\cos b&1\end{bmatrix}
$$

em kg·m². Leia assim: $M_{11}$ é a inércia que o ombro sente com o cotovelo travado. Braço esticado, 5. Braço dobrado sobre si, 1. É o bailarino que fecha os braços para girar mais rápido.

![O raio da segunda massa até o ombro encolhe quando o cotovelo dobra. A numeração na imagem é de uma edição anterior.](/midia/a18.png)

![A inércia vista pelo ombro cai de 5 para 1 kg·m² conforme o cotovelo dobra. A numeração na imagem é de uma edição anterior.](/midia/p39.png)

[A curva se desenha nesta animação de 8 s](/midia/p39.mp4).

O $M_{12}$, fora da diagonal, é o acoplamento: a conversa entre os elos. Com o cotovelo a 90° o cosseno some, mas ele ainda vale 1, porque o segundo elo gira com $\dot a+\dot b$.

Como $v_i=J_i\dot q$, também vale $M=\sum_i m_iJ_i^TJ_i$. O determinante é $2-\cos^2b$, nunca menor que 1. Então $M$ sempre pode ser invertida, até com o braço esticado. A ponta perde uma direção de velocidade ali, mas as massas não perdem a inércia.

## Segunda peça: o peso

Com altura positiva para cima, $V=-g[2\cos a+\cos(a+b)]$. Derive em relação a cada ângulo:

$$
G=g\begin{bmatrix}2\operatorname{sen}a+\operatorname{sen}(a+b)\\\operatorname{sen}(a+b)\end{bmatrix}
$$

Atenção ao sinal: $G$ é o torque que **os motores** fazem para segurar a pose. O torque que a gravidade causa é $-G$.

![Alturas das massas e seus pesos. A numeração na imagem é de uma edição anterior.](/midia/a19.png)

## Terceira peça: a que todo mundo esquece

A matriz $M$ muda com a postura. Quando você deriva $M\dot q$ no tempo, aparece $M\ddot q$ e também $\dot M\dot q$. A receita ainda subtrai a derivada de $T$ em relação aos ângulos. O que sobra é

$$
h=\operatorname{sen}b\begin{bmatrix}-2\dot a\dot b-\dot b^2\\\dot a^2\end{bmatrix}
$$

Vamos conferir a segunda linha no papel, com calma. A derivada de $T$ em $\dot b$ é $(1+\cos b)\dot a+\dot b$. No tempo, ela dá as acelerações e mais $-\operatorname{sen}b\,\dot a\dot b$. A derivada de $T$ em relação a $b$ é $-\operatorname{sen}b\,(\dot a^2+\dot a\dot b)$. Subtraia: o $\dot a\dot b$ se cancela e fica $\operatorname{sen}b\,\dot a^2$.

Os termos com quadrado de uma velocidade são os **centrífugos**: gire o ombro e o antebraço quer abrir. O termo com produto de duas velocidades é o de **Coriolis**. Eles existem mesmo com as juntas a velocidade constante.

## O computador monta tudo

```python
import sympy as sp

a, b, va, vb, aa, ab = sp.symbols("a b va vb aa ab")     # ângulos, velocidades, acelerações
g = sp.symbols("g", positive=True)
q = sp.Matrix([a, b])
v = sp.Matrix([va, vb])
acel = sp.Matrix([aa, ab])

def ao_longo(angulo):
    return sp.Matrix([sp.sin(angulo), -sp.cos(angulo)])

p1 = ao_longo(a)
p2 = p1 + ao_longo(a + b)
v1 = p1.jacobian(q) * v
v2 = p2.jacobian(q) * v

T = sp.trigsimp(sp.expand((v1.dot(v1) + v2.dot(v2)) / 2))
V = g * (p1[1] + p2[1])

def gradiente(f, variaveis):
    return sp.Matrix([f.diff(x) for x in variaveis])

momento = gradiente(T, v)
derivada_total = momento.jacobian(q) * v + momento.jacobian(v) * acel
equacao = derivada_total - gradiente(T, q) + gradiente(V, q)

M = sp.simplify(equacao.jacobian(acel))
G = gradiente(V, q)
quadraticos = sp.simplify(sp.expand(equacao - M * acel - G))
print("M =", M.tolist())
print("h =", quadraticos.tolist())
print("G =", G.tolist())
print("det M =", sp.simplify(M.det()))
```

Saída:

```
M = [[2*cos(b) + 3, cos(b) + 1], [cos(b) + 1, 1]]
h = [[vb*(-2*va - vb)*sin(b)], [va**2*sin(b)]]
G = [[g*(2*sin(a) + sin(a + b))], [g*sin(a + b)]]
det M = sin(b)**2 + 1
```

As três peças bateram com o papel. O determinante também: $1+\operatorname{sen}^2b$ é o mesmo que $2-\cos^2b$.

## Duas perguntas para a mesma equação

**Dinâmica inversa:** sei o movimento, quero o torque. Só multiplicar e somar. Serve para controle. **Dinâmica direta:** sei o torque, quero a aceleração. Resolve um sistema linear. Serve para simulação.

![A ponta segue a trajetória pedida; o torque calculado, colocado de volta no modelo, devolve a mesma aceleração. A numeração na imagem é de uma edição anterior.](/midia/a22.png)

Agora o mistério do ombro que anda sozinho. Cotovelo a 90°, tudo parado, peso compensado, e 1 N·m só no cotovelo:

```python
import numpy as np
from scipy.integrate import solve_ivp

def termos(estado):
    a, b, va, vb = estado
    c = np.cos(b)
    M = np.array([[3 + 2 * c, 1 + c], [1 + c, 1.0]])
    h = np.sin(b) * np.array([-2 * va * vb - vb**2, va**2])
    G = 9.81 * np.array([2 * np.sin(a) + np.sin(a + b), np.sin(a + b)])
    return M, h, G

def direta(estado, torque):
    M, h, G = termos(estado)
    return np.linalg.solve(M, torque - h - G)

def inversa(estado, aceleracao):
    M, h, G = termos(estado)
    return M @ aceleracao + h + G

parado = np.array([0.0, np.pi / 2, 0.0, 0.0])
M, h, G = termos(parado)
torque = G + np.array([0.0, 1.0])                 # segura o peso e soma 1 N·m no cotovelo
print("com acoplamento:", direta(parado, torque).round(3), "rad/s²")
print("só a diagonal:  ", (np.array([0.0, 1.0]) / np.diag(M)).round(3), "rad/s²")
```

Saída:

```
com acoplamento: [-0.5  1.5] rad/s²
só a diagonal:   [0. 1.] rad/s²
```

O ombro acelera a −0,5 rad/s² sem motor. Ignorar o acoplamento erraria as duas juntas, inclusive a que tem motor: 1,0 em vez de 1,5.

## O teste da energia

Solte o braço sem motor e sem atrito. A soma $T+V$ tem de ficar parada. E se alguém esquecer o $h$?

```python
def energia(estado):
    a, b, va, vb = estado
    M, _, _ = termos(estado)
    v = np.array([va, vb])
    return v @ M @ v / 2 - 9.81 * (2 * np.cos(a) + np.cos(a + b)) + 3 * 9.81

def solto(t, estado):
    return np.concatenate([estado[2:], direta(estado, np.zeros(2))])

def sem_h(t, estado):
    M, _, G = termos(estado)
    return np.concatenate([estado[2:], np.linalg.solve(M, -G)])

partida = [0.87, -0.34, 0.0, 0.0]
for nome, modelo in [("modelo completo", solto), ("esquecendo h", sem_h)]:
    voo = solve_ivp(modelo, (0, 4), partida, rtol=1e-10, atol=1e-12)
    energias = [energia(estado) for estado in voo.y.T]
    print(f"{nome}: energia inicial {energias[0]:.3f} J, variação {np.ptp(energias):.1e} J")
```

Saída:

```
modelo completo: energia inicial 8.314 J, variação 9.4e-10 J
esquecendo h: energia inicial 8.314 J, variação 1.7e+00 J
```

Sem $h$, a energia passeia 1,7 J sem motivo. É o gráfico do começo do capítulo.

![Energia potencial vira movimento e volta; a soma não muda. A numeração na imagem é de uma edição anterior.](/midia/a20.png)

Todas essas cenas estão em [HD-03-Multicorpos.mp4](/midia/hd-03-multicorpos.mp4): os corpos em **00:00**, as velocidades em **00:15**, a inércia em **00:30**, o peso em **00:45**, a energia em **01:00** e a trajetória da ponta em **01:30**.

Solte os dois braços e compare a energia:

<cena-3d nome="energia-do-braco"></cena-3d>

**Mude e preveja:** comece com $b$ = 0 e $a$ = 0,87. O cotovelo continua reto enquanto o braço cai? Aposte antes.

<details>

<summary>O que aconteceu aqui</summary>

Não continua. Em 0,1 s ele já dobrou 2°, e em 0,4 s chega a 21°. Ninguém tocou no cotovelo: foi o movimento do primeiro elo que torceu o segundo.

</details>

## Perto do repouso, tudo fica linear

Para projetar controle, interessa o comportamento em torno de uma pose. No braço pendurado, com ângulos pequenos, os termos quadráticos somem e o seno vira o próprio ângulo:

$$
M_0\ddot q+K_0q=\tau,\qquad M_0=\begin{bmatrix}5&2\\2&1\end{bmatrix},\quad K_0=g\begin{bmatrix}3&1\\1&1\end{bmatrix}
$$

Ponha posição e velocidade no estado $x=(q,\dot q)$ e a equação vira $\dot x=Ax+B\tau$:

$$
A=\begin{bmatrix}0&I\\-M_0^{-1}K_0&0\end{bmatrix},\qquad B=\begin{bmatrix}0\\M_0^{-1}\end{bmatrix}
$$

Se os sensores leem só os ângulos, $C=[I\;\;0]$ e $D=0$. Com um motor a menos, muda só o número de colunas de $B$.

```python
M0 = np.array([[5.0, 2.0], [2.0, 1.0]])
K0 = 9.81 * np.array([[3.0, 1.0], [1.0, 1.0]])
A = np.block([[np.zeros((2, 2)), np.eye(2)], [-np.linalg.solve(M0, K0), np.zeros((2, 2))]])
frequencias = np.sort(np.abs(np.linalg.eigvals(A).imag))[::2]
print("bloco inferior de A:\n", A[2:, :2].round(2))
print("frequências:", frequencias.round(3), "rad/s   períodos:", (2 * np.pi / frequencias).round(2), "s")

instantes = np.linspace(0, 2, 201)
for amplitude in (0.10, 0.05):
    inicio = np.array([amplitude, 0, 0, 0])
    real = solve_ivp(solto, (0, 2), inicio, t_eval=instantes, rtol=1e-10, atol=1e-12).y
    local = solve_ivp(lambda t, x: A @ x, (0, 2), inicio, t_eval=instantes, rtol=1e-10, atol=1e-12).y
    print(f"solto de {amplitude:.2f} rad: maior diferença {np.abs(real - local)[:2].max():.6f} rad")
```

Saída:

```
bloco inferior de A:
 [[ -9.81   9.81]
 [  9.81 -29.43]]
frequências: [2.397 5.787] rad/s   períodos: [2.62 1.09] s
solto de 0.10 rad: maior diferença 0.000462 rad
solto de 0.05 rad: maior diferença 0.000058 rad
```

Há dois jeitos naturais de balançar: um lento, com os elos juntos, e um rápido, um contra o outro. E a metade da amplitude deu um oitavo do erro. O primeiro termo desprezado do seno é cúbico, e meio ao cubo é um oitavo: sinal de que a linearização está certa.

:::note

Em uma pose que **acelera**, não dá para derivar só o lado direito. De $M\ddot q=r$, a derivada em relação a um estado $z$ é $M\,\partial_z\ddot q=\partial_zr-(\partial_zM)\,\ddot q$. Resolva esse sistema em vez de inverter $M$ simbolicamente. No repouso, o último termo é zero.

:::

## Longe do repouso, ninguém adivinha

Solte o braço duas vezes, sem motor e sem atrito, com **um décimo de grau** de diferença no cotovelo. Mesma equação, nenhum sorteio. Quanto as duas quedas se afastam? Aposte antes de rodar.

```python
instantes = np.linspace(0, 10, 1001)

def soltar(a, extra):
    inicio = [a, a + np.radians(extra), 0, 0]
    return solve_ivp(solto, (0, 10), inicio, t_eval=instantes, rtol=1e-11, atol=1e-12).y

for a in (0.3, 2.5):
    distancia = np.degrees(np.abs(soltar(a, 0.1)[1] - soltar(a, 0)[1]))
    picos = [f"{distancia[:100 * fim + 1].max():.1f}°" for fim in (2, 5, 10)]
    print(f"largada de {a} rad: maior diferença até 2, 5 e 10 s:", *picos)
```

```text
largada de 0.3 rad: maior diferença até 2, 5 e 10 s: 0.1° 0.1° 0.1°
largada de 2.5 rad: maior diferença até 2, 5 e 10 s: 0.1° 4.6° 156.7°
```

Solto de perto do repouso, nada acontece: um décimo continua um décimo. Solto lá do alto, as duas quedas começam iguais e, em 10 s, os cotovelos discordam em quase meia volta. Isso é **caos**: as regras são exatas, mas qualquer diferença na largada cresce depressa.

Tem consequência prática. Simulei o mesmo par até 15 s e mudei só a tolerância do integrador, de 10⁻¹¹ para 10⁻⁹. A maior diferença passou de 1131° para 1155°. Ou seja, nesse regime nem o computador concorda com ele mesmo, e comparar simulador e robô ângulo a ângulo não faz sentido. Compare a energia, que continua obrigada a fechar. Ou feche uma malha: o motor corrige a cada instante e não precisa adivinhar 10 s à frente.

## Aprofundamento: Coriolis sem adivinhar

Pode pular na primeira leitura. Para um robô com muitas juntas, $h$ sai direto das derivadas de $M$. Escreve-se $h=C\dot q$, com os **símbolos de Christoffel**:

$$
C_{ij}=\sum_k c_{ijk}\,\dot q_k,\qquad c_{ijk}=\tfrac12\left(\frac{\partial M_{ij}}{\partial q_k}+\frac{\partial M_{ik}}{\partial q_j}-\frac{\partial M_{jk}}{\partial q_i}\right)
$$

Há várias matrizes $C$ que dão o mesmo $h$. Esta tem uma virtude: $\dot M-2C$ é antissimétrica, ou seja, igual a menos a própria transposta. Multiplicar uma matriz assim pela mesma velocidade dos dois lados dá sempre zero. Traduzindo: Coriolis troca energia entre os elos, mas não cria nem destrói nada. No papel, $\frac{d}{dt}(T+V)=\dot q^T\tau$: só os motores mudam a energia.

```python
C = sp.sin(b) * sp.Matrix([[-vb, -va - vb], [va, 0]])
print("C·v = h:", sp.simplify(C * v - quadraticos) == sp.zeros(2, 1))
M_simbolica = sp.Matrix([[3 + 2 * sp.cos(b), 1 + sp.cos(b)], [1 + sp.cos(b), 1]])
S = M_simbolica.diff(b) * vb - 2 * C
print("dM/dt - 2C antissimétrica:", sp.simplify(S + S.T) == sp.zeros(2))
```

Saída:

```
C·v = h: True
dM/dt - 2C antissimétrica: True
```

Essa propriedade sustenta muitas provas em [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/).

## Aprofundamento: trocar velocidade por momento

Também dá para pular. O **momento conjugado** é $p=\partial L/\partial\dot q=M\dot q$. Trocando velocidades por momentos, a energia total vira uma função só, o **hamiltoniano**:

$$
H(q,p)=\tfrac12p^TM^{-1}p+V(q),\qquad \dot q=\frac{\partial H}{\partial p},\qquad \dot p=-\frac{\partial H}{\partial q}+\tau
$$

Duas consequências práticas. Se uma coordenada não aparece em $H$ e ninguém a empurra, o momento dela é constante. Em um braço horizontal, sem gravidade, o ângulo do ombro não aparece em $H$: o momento de rotação total se conserva mesmo com o cotovelo abrindo e fechando. E, sem motor e sem atrito, $H$ não muda, porque $\dot H=\frac{\partial H}{\partial q}\dot q+\frac{\partial H}{\partial p}\dot p=0$.

Empilhando $z=(q,p)$, o caso sem forças cabe em $\dot z=\mathcal J\,\nabla H$, com $\mathcal J$ formada pelos blocos $[0,I]$ e $[-I,0]$ (não é o Jacobiano). A taxa de variação de qualquer outra grandeza $F(q,p)$ é $\nabla F^T\mathcal J\,\nabla H$, o **colchete de Poisson**. Se ele é zero, $F$ se conserva.

O pêndulo dá o desenho clássico. Com $H=p^2/(2I)+mg\ell(1-\cos q)$, energia abaixo de $2mg\ell$ balança; acima, dá voltas completas; exatamente em $2mg\ell$ está a **separatriz**, a fronteira que passa pela posição invertida. O atrito faz a trajetória descer de uma curva para outra, a uma taxa $b\dot q^2$, em que $b$ aqui é o coeficiente de atrito, não o ângulo.

## Aprofundamento: o integrador também mente

O modelo pode estar perfeito e a simulação ainda inventar energia. Tome uma massa de 1 kg em uma mola de 1 N/m, com $H=(q^2+p^2)/2$. Nesta seção, $h$ é o **passo de tempo**, não o vetor da equação do braço. O método de Euler comum usa os valores antigos para tudo. Abra os quadrados e veja que a cada passo a energia é multiplicada por $1+h^2$. Sempre cresce.

Uma troca mínima resolve: atualize $p$ primeiro e use o $p$ **novo** para andar com $q$. É o **Euler simplético**. Ele conserva exatamente $q^2+p^2-h\,qp$, uma prima da energia, para $0<h<2$. A energia verdadeira só oscila em uma faixa estreita.

```python
h = 0.1
explicito = np.array([1.0, 0.0])
simpletico = np.array([1.0, 0.0])
energia_explicita, energia_simpletica = [], []
for passo in range(401):
    energia_explicita.append(explicito @ explicito / 2)
    energia_simpletica.append(simpletico @ simpletico / 2)
    posicao, momento_p = explicito
    explicito = np.array([posicao + h * momento_p, momento_p - h * posicao])
    posicao, momento_p = simpletico
    momento_p = momento_p - h * posicao
    simpletico = np.array([posicao + h * momento_p, momento_p])
print(f"Euler explícito: energia de 0,5 a {energia_explicita[-1]:.2f}")
print(f"Euler simplético: maior desvio {max(abs(np.array(energia_simpletica) - 0.5)):.4f}")
```

Saída:

```
Euler explícito: energia de 0,5 a 26.76
Euler simplético: maior desvio 0.0263
```

![A energia do Euler explícito dispara; a do simplético fica presa perto do valor inicial. A numeração na imagem é de uma edição anterior.](/midia/p10.png)

[A mesma cena em movimento, 8 s](/midia/p10.mp4). Por que ele se comporta? A matriz do passo tem determinante 1: não estica nem encolhe áreas no plano $(q,p)$. Outros métodos estão em [Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/).

## Onde isso falha

Massas pontuais em hastes sem massa existem só no papel. Em um braço real, use o centro de massa e a inércia de cada elo; a forma da equação não muda, só os números. Atrito de engrenagem, folga e elos flexíveis também ficaram de fora, e em redutores grandes o atrito pode pesar mais que o $h$. Se a ponta toca o chão, entra mais uma força, $J_c^TF_c$, e a equação passa a ser $M\ddot q+h+G=\tau+J_c^TF_c$.

![Perna apoiada: o chão empurra o pé e a velocidade do ponto de apoio é zero. A numeração na imagem é de uma edição anterior.](/midia/a23.png)

Essa cena fecha o [vídeo](/midia/hd-03-multicorpos.mp4), em **01:45**. Continue por aí em [Vínculos, reações e forças de contato](/bracos/vinculos/). O uso da equação para controlar o braço está em [Feedforward e torque calculado](/controle/feedforward/).

## Treino rápido

1. Cotovelo a 90°. Quanto vale M₁₁?
2. E com o braço dobrado sobre si?
3. Braço pendurado e parado. Que torque segura o peso?
4. As juntas estão paradas. Quanto vale h?
5. Sem motor e sem atrito, a energia da simulação sobe. De quem desconfiar?

<details>

<summary>Respostas do treino</summary>

1. 3 kg·m².
2. 3 − 2 = 1 kg·m².
3. Nenhum.
4. Zero. Ele só existe com velocidade.
5. Do termo h ou do integrador.

</details>

## Exercícios

**1.** Braço pendurado em repouso. Você aplica 1 N·m só no **ombro**. Quais as acelerações?

**2.** Mesmo caso, com o cotovelo travado por um parafuso. Qual a aceleração do ombro? Por que não basta apagar a segunda resposta do exercício 1?

**3.** Que torques seguram o braço esticado na horizontal ($a$ = 90°, $b$ = 0)?

**4.** Cotovelo a 90°, taxas constantes de 1 rad/s no ombro e 0,6 rad/s no cotovelo. Quanto vale $h$?

**5.** Com Euler explícito, passo de 0,2 e energia inicial 0,5, quanto o oscilador acusa depois de 50 passos?

**6.** Mostre que $M$ é sempre positiva definida, isto é, que nenhuma velocidade não nula tem energia zero.

<details>

<summary>Resposta 1</summary>

Resolva 5α₁ + 2α₂ = 1 e 2α₁ + α₂ = 0: **(1, −2) rad/s²**. O antebraço fica para trás, sem motor nenhum no cotovelo.

</details>

<details>

<summary>Resposta 2</summary>

Com α₂ = 0, a primeira linha dá 5α₁ = 1, ou **0,2 rad/s²**. O parafuso faz um torque (0,4 N·m) para satisfazer a segunda linha. Ele muda o problema antes de resolvê-lo; não é só ignorar uma resposta.

</details>

<details>

<summary>Resposta 3</summary>

G = 9,81 × (2 + 1; 1) = **(29,43; 9,81) N·m**.

</details>

<details>

<summary>Resposta 4</summary>

h₁ = −(2 × 1 × 0,6 + 0,36) = **−1,56 N·m** e h₂ = **1 N·m**. Os motores precisam desses torques só para manter as velocidades constantes, além do peso.

</details>

<details>

<summary>Resposta 5</summary>

0,5 × (1 + 0,04)⁵⁰ = **3,55**, sete vezes a energia real.

</details>

<details>

<summary>Resposta 6</summary>

O elemento M₂₂ = 1 é positivo e o determinante, 2 − cos²b, é pelo menos 1. Para uma matriz simétrica 2×2, isso basta. Pela física: a energia só seria zero com as duas massas paradas, o que exige as duas taxas nulas.

</details>

Cadernos para baixar: [Robotica-38-45.zip](/midia/robotica-38-45.zip) traz o braço em espaço de estados, [Controle-46-60.zip](/midia/controle-46-60.zip) traz o oscilador, e [Derivacoes.ipynb](/midia/derivacoes.ipynb), a conferência simbólica.

**Próximo:** [4.11 · Newton–Euler e validação](/bracos/newton-euler/)
