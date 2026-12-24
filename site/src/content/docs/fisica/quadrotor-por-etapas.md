---
title: "2.12 · Quadrotor por etapas: Newton e Lagrange"
description: "Quatro hélices, seis movimentos, tudo ligado com tudo. Em vez de encarar o quadrotor de uma vez, comece com uma hélice presa em uma haste e solte um movimento por etapa."
---

Quatro hélices e seis movimentos: subir, andar para dois lados e girar de três jeitos. Tudo ligado com tudo. Tente escrever a equação de um quadrotor de uma vez e você vai travar na segunda linha.

Então não faça de uma vez. Prenda **uma** hélice em uma haste, em que ela só sobe e desce. Ache a fórmula. Solte mais um movimento, ache a próxima. Na quarta etapa a haste some, e o quadrotor já está pronto.

<cena-3d nome="quatro-bancadas"></cena-3d>

**Antes de começar:** [equações de movimento](/fisica/equacoes-de-movimento/), onde estão os cinco passos de Newton e as contas A, B e C de Lagrange, e [rotação e torque](/fisica/rotacao-e-torque/). Eixos: x à frente, y à esquerda, z para cima.

| Etapa | O que está solto | Motores | Peça |
| --- | --- | --- | --- |
| 1 | altura $z$ | 1 | motor com hélice, 0,3 kg |
| 2 | $z$ e o giro $\psi$ em torno da haste | 2 | barra com dois motores, 0,6 kg |
| 3 | $z$ e a inclinação $\phi$ | 2 | a mesma barra, com um pino |
| 4 | tudo | 4 | duas barras cruzadas, 1,2 kg |

As letras gregas são ângulos: $\psi$ (psi) é o rumo e $\phi$ (fi) é a inclinação de lado.

## Etapa 1: uma hélice na haste

A haste deixa a hélice subir e descer, e mais nada. Uma coordenada: a altura $z$.

### Quanto a hélice empurra?

Isso não sai de Newton nem de Lagrange. Sai da bancada. Solte a hélice com uma rotação, meça a aceleração, troque a rotação e repita:

<cena-3d nome="helice-na-haste"></cena-3d>

**Ache a fórmula.** Meça em 300, 400, 500, 600 e 700 rad/s. Os pontos fazem uma curva, e curva é ruim de adivinhar. Troque o eixo para $\Omega^2$, a rotação ao quadrado. Virou reta. Então o empuxo $f$ cresce com o **quadrado** da rotação:

$$
f=k_f\,\Omega^2
$$

O $k_f$ é um número daquela hélice. Ele sai da inclinação da reta:

```python
import numpy as np

rotacao = np.array([300, 400, 500, 600, 700])            # rad/s
medida = np.array([-6.81, -4.48, -1.48, 2.19, 6.52])     # m/s², lidas na cena

inclinacao, zero = np.polyfit(rotacao**2, medida, 1)
print(f"aceleração = {inclinacao:.3e} · Ω² {zero:+.2f}")
print(f"k_f = 0,3 kg × inclinação = {0.3 * inclinacao:.2e} N·s²/rad²")
print(f"rotação que segura no ar: {np.sqrt(-zero / inclinacao):.1f} rad/s")
```

```text
aceleração = 3.333e-05 · Ω² -9.81
k_f = 0,3 kg × inclinação = 1.00e-05 N·s²/rad²
rotação que segura no ar: 542.6 rad/s
```

Olhe onde a reta corta o eixo vertical: −9,81. Com a hélice parada, só sobra a gravidade. A bancada achou o $g$ sozinha.

### Com Newton

Duas forças na direção em que ela anda: o empuxo para cima e o peso para baixo.

$$
m\ddot z=f-mg\qquad\Longrightarrow\qquad\ddot z=\frac{k_f\,\Omega^2}{m}-g
$$

**Na mão.** O peso é $0{,}3\times9{,}81=2{,}94$ N. A 600 rad/s o empuxo é $10^{-5}\times360.000=3{,}6$ N. Sobram 0,66 N para 0,3 kg: 2,19 m/s² para cima. É o ponto que você mediu.

### Com Lagrange

- energia cinética: $T=\tfrac12m\dot z^2$
- energia potencial: $V=mgz$
- força do motor na coordenada $z$: $Q=f$

As contas: A é $m\dot z$, B é $m\ddot z$, C é $-mg$. De $B-C=Q$ sai $m\ddot z+mg=f$. A mesma equação.

:::note[E a haste, não faz nada?]
Faz. O ar freia a hélice, e a reação tenta girar o motor para o outro lado. A haste segura. Como ela só **segura**, não aparece na conta de $z$. Na próxima etapa a gente solta esse giro, e ele cobra a conta.
:::

## Etapa 2: dois motores, e a barra gira

Agora uma barra com um motor em cada ponta, enfiada na haste. Ela sobe, desce e gira. São duas coordenadas: $z$ e $\psi$.

O que faz a barra girar? A tal reação do ar. Ela é proporcional ao empuxo: nas nossas hélices, 0,015 N·m para cada newton. Chame esse número de $c$. O sentido da reação é o **contrário** do giro da hélice.

<cena-3d nome="barra-que-sobe-e-gira"></cena-3d>

**Ache a fórmula.** Três testes, do mais fácil ao mais esquisito:

1. Ponha 2,94 N nos dois. A barra para, no ar e no giro.
2. Ponha 3,40 à esquerda e 2,60 à direita. A soma quase não mudou, e a barra gira.
3. Volte para 2,94 nos dois e aperte **Hélices no mesmo sentido**. A soma ainda segura o peso, mas a barra dispara a girar.

<details>
<summary>O que cada teste contou</summary>

O primeiro diz que a **soma** manda na altura: $2\times2{,}94=5{,}89$ N, o peso de 0,6 kg. O segundo diz que a **diferença** manda no giro, quando as hélices giram em sentidos opostos. No terceiro as duas reações apontam para o mesmo lado e se somam, em vez de se cancelar.

</details>

### Com Newton

Uma equação para a altura e uma para o giro. A segunda é a irmã da primeira: torque = inércia × aceleração angular. $f_E$ é o empuxo da esquerda, $f_D$ o da direita e $I_z$ a inércia da barra em torno da haste, 0,02 kg·m².

$$
m\ddot z=f_E+f_D-mg,\qquad I_z\ddot\psi=c\,(f_E-f_D)
$$

**Na mão.** Com 3,40 e 2,60 N, $\ddot z=6{,}00/0{,}6-9{,}81=0{,}19$ m/s² e $\ddot\psi=0{,}015\times0{,}80/0{,}02=0{,}6$ rad/s². No mesmo sentido, com 2,943 N em cada, o torque vira $0{,}015\times5{,}886=0{,}088$ N·m e o giro acelera 4,4 rad/s². Em dois segundos já são quase uma volta e meia por segundo.

### Com Lagrange

Duas energias de movimento, uma de subir e outra de girar:

$$
T=\tfrac12m\dot z^2+\tfrac12I_z\dot\psi^2,\qquad V=mgz
$$

| | Para $z$ | Para $\psi$ |
| --- | --- | --- |
| A | $m\dot z$ | $I_z\dot\psi$ |
| B | $m\ddot z$ | $I_z\ddot\psi$ |
| C | $-mg$ | 0 |
| Q | $f_E+f_D$ | $c\,(f_E-f_D)$ |

As mesmas duas equações. O zero na linha C diz uma coisa boba e útil: girar no lugar não muda a altura, então a gravidade não opina sobre o rumo.

### O que a haste está escondendo

Com 3,40 e 2,60 N, a ponta esquerda é puxada para cima com mais força. A barra quer tombar, com torque de $0{,}2\times0{,}80=0{,}16$ N·m. É **13 vezes** o torque que a faz girar. A haste segura tudo isso calada.

Ou seja: esta barra, solta, não conseguiria girar sem tombar. Guarde esse defeito. É ele que explica por que o quadrotor tem quatro hélices, e não duas.

## Etapa 3: a barra inclina

Troque o encaixe por um pino. A barra não gira mais em torno da haste, mas inclina de lado. Coordenadas: $z$ e $\phi$, positivo quando a esquerda sobe.

Tudo muda por um motivo: o empuxo está **preso à barra**. Se ela inclina, ele inclina junto.

<cena-3d nome="barra-que-inclina"></cena-3d>

**Ache a fórmula.** Você está vendo a barra por trás. Deixe em 30° e 5,89 N, que é o peso dela.

1. A barra afunda. Aumente o empuxo até ela parar de cair. Quanto deu?
2. Repita com 45°. E com 10°.
3. Aperte **Tirar a haste** e veja para onde ela vai.

<details>
<summary>O que você achou</summary>

A 30° precisa de 6,80 N, a 45° de 8,32 N e a 10° de 5,98 N. Divida o peso por cada um: 0,87, 0,71 e 0,98. São os cossenos dos ângulos. Só a parte vertical do empuxo segura o peso.

Sem a haste, a barra foge para o lado que está mais **baixo**. A força que a haste segurava virou aceleração.

</details>

### Com Newton

Separe o empuxo total $F=f_E+f_D$ em duas partes, como na [rampa](/fisica/leis-de-newton/):

- para cima: $F\cos\phi$
- de lado: $F\operatorname{sen}\phi$, na direção de $-y$

A inclinação é um torque: a força da esquerda, com braço $d=0{,}2$ m, contra a da direita. $I$ é a inércia da barra para tombar, também 0,02 kg·m².

$$
m\ddot z=F\cos\phi-mg,\qquad I\ddot\phi=d\,(f_E-f_D)
$$

E de lado? Com a haste, ela empurra de volta com $F\operatorname{sen}\phi$ e a barra não sai do lugar. Tire a haste e essa força fica sem resposta:

$$
m\ddot y=-F\operatorname{sen}\phi
$$

**Na mão.** A 30°, com 5,886 N: na vertical, $5{,}886\times0{,}866=5{,}10$ N contra 5,886 de peso. Faltam 0,79 N, e a barra cai a 1,31 m/s². De lado são 2,94 N, ou 4,9 m/s². É muita coisa: é assim que um drone anda.

### Com Lagrange

O pino passa pelo centro de massa, então inclinar não muda a altura do centro:

$$
T=\tfrac12m\left(\dot y^2+\dot z^2\right)+\tfrac12I\dot\phi^2,\qquad V=mgz
$$

As contas A, B e C são as de sempre. A novidade é o $Q$. Para achar cada um, dê um **passinho** em uma coordenada, segure as outras e pergunte quanto trabalho os motores fizeram:

| Passinho | Trabalho dos motores | $Q$ |
| --- | --- | --- |
| $z$ sobe um pouco | só a parte vertical empurra nessa direção | $F\cos\phi$ |
| $y$ anda um pouco | só a parte de lado, e ela é contra | $-F\operatorname{sen}\phi$ |
| $\phi$ aumenta um pouco | a esquerda sobe, a direita desce | $d\,(f_E-f_D)$ |

Com a haste, $y$ não muda nunca. Então $y$ não é coordenada: apague a linha do meio, e a força da haste nem é citada. **Quer saber se a haste aguenta? Newton. Quer só o movimento? Lagrange.**

O computador confere as três etapas de uma vez:

```python
import sympy as sp

t = sp.symbols("t")
m, g, d, c, I, Iz = sp.symbols("m g d c I I_z", positive=True)
f, fe, fd = sp.symbols("f f_E f_D")
y, z, phi, psi = (sp.Function(nome)(t) for nome in ("y", "z", "phi", "psi"))

def aceleracao(T, V, q, Q):
    """As contas A, B e C do capítulo 2.11, com a força Q do outro lado."""
    L, v = T - V, q.diff(t)
    equacao = L.diff(v).diff(t) - L.diff(q) - Q
    return sp.expand(sp.solve(equacao, v.diff(t))[0])

def energia_de(*pares):
    return sum(inercia * q.diff(t)**2 for inercia, q in pares) / 2

V, soma, torque = m * g * z, fe + fd, d * (fe - fd)
passo1 = energia_de((m, z))
passo2 = energia_de((m, z), (Iz, psi))
passo3 = energia_de((m, y), (m, z), (I, phi))

for nome, T, q, Q in [
    ("1  z'' ", passo1, z, f),
    ("2  z'' ", passo2, z, soma),
    ("2  psi''", passo2, psi, c * (fe - fd)),
    ("3  z'' ", passo3, z, soma * sp.cos(phi)),
    ("3  y'' ", passo3, y, -soma * sp.sin(phi)),
    ("3  phi''", passo3, phi, torque),
]:
    print(nome, "=", sp.factor(aceleracao(T, V, q, Q) + (g if q == z else 0)),
          "- g" if q == z else "")
```

```text
1  z''  = f/m - g
2  z''  = (f_D + f_E)/m - g
2  psi'' = -c*(f_D - f_E)/I_z 
3  z''  = (f_D + f_E)*cos(phi(t))/m - g
3  y''  = -(f_D + f_E)*sin(phi(t))/m 
3  phi'' = -d*(f_D - f_E)/I 
```

O SymPy escreve $-(f_D-f_E)$ onde a gente escreveu $f_E-f_D$. É a mesma coisa.

## Etapa 4: cruze duas barras

Pegue duas barras da etapa 3 e cruze. Uma aponta para a frente, a outra para o lado. Some:

| | Uma barra | Duas cruzadas |
| --- | --- | --- |
| massa | 0,6 kg | 1,2 kg |
| inércia para rolar ou arfar | 0,02 | 0,02: a outra barra está em cima do eixo, e quase não conta |
| inércia para girar no rumo | 0,02 | 0,04: as duas contam |

E o defeito da etapa 2? O truque é este: **na mesma barra, as duas hélices giram igual; na outra barra, giram ao contrário**. Para mudar o rumo, acelere uma barra inteira e desacelere a outra. Cada barra continua com as pontas iguais, e nada tomba.

Numere os motores: 1 na frente, 2 à esquerda, 3 atrás, 4 à direita.

| Comando | Conta | De onde veio |
| --- | --- | --- |
| empuxo total $F$ | $f_1+f_2+f_3+f_4$ | etapa 1 |
| rolar $\tau_x$ | $d\,(f_2-f_4)$ | etapa 3 |
| arfar $\tau_y$ | $d\,(f_3-f_1)$ | etapa 3, na outra barra |
| girar no rumo $\tau_z$ | $c\,(f_1-f_2+f_3-f_4)$ | etapa 2 |

Rolar é inclinar de lado. Arfar é baixar ou levantar o nariz. Solte o drone e dê um toque em cada motor:

<cena-3d nome="quadrotor-em-toques"></cena-3d>

**Ache a fórmula.**

1. **Rolar** usa ±0,3 N em dois motores. **Girar** usa ±1,5 N nos quatro. Qual dos dois mexe mais?
2. Faça o drone ir na diagonal, para a frente e para a direita.
3. Tente fazê-lo ir para a frente **sem** inclinar.

<details>
<summary>O que você achou</summary>

1. Rolar inclina uns 31°; girar, com muito mais força, vira só uns 12°. O braço de 0,2 m é 13 vezes maior que o $c$ de 0,015 m, e a inércia do rumo é o dobro. Todo quadrotor é ágil para inclinar e preguiçoso para virar.
2. Some os toques: −0,3 no motor 1, +0,3 no 2, +0,3 no 3 e −0,3 no 4.
3. Não dá. Nivelado, todo o empuxo aponta para cima. São seis movimentos e quatro motores: dois movimentos sempre pegam carona nos outros.

</details>

### Com Newton

Para a posição, é a etapa 3 em duas direções. Com ângulos pequenos e o rumo em zero:

$$
\ddot x\approx g\,\theta,\qquad \ddot y\approx-g\,\phi,\qquad \ddot z=\frac{F-mg}{m}
$$

$\theta$ (teta) é a arfagem: nariz para baixo, $\theta$ positivo, vai para a frente.

Para o giro, com ângulos pequenos **e giro lento**, são três cópias da mesma conta:

$$
I_x\ddot\phi=\tau_x,\qquad I_y\ddot\theta=\tau_y,\qquad I_z\ddot\psi=\tau_z
$$

Com isso já dá para projetar um controle que paira. É o modelo do [capítulo V3](/voo/controle-do-pairado/).

### Quando gira rápido, aparece uma visita

Role e gire no rumo ao mesmo tempo, e o drone **arfa** sem ninguém pedir. É o termo giroscópico, o mesmo que faz uma roda girando resistir quando você tenta virá-la. Chame de $p$, $q$ e $r$ as velocidades de rolar, arfar e girar, medidas nos eixos do drone:

$$
\begin{aligned}
I_x\dot p&=\tau_x+(I_y-I_z)\,q\,r\\
I_y\dot q&=\tau_y+(I_z-I_x)\,p\,r\\
I_z\dot r&=\tau_z+(I_x-I_y)\,p\,q
\end{aligned}
$$

**Na mão.** Rolando a 2 rad/s e girando a 3 rad/s, com os torques em zero: $\dot q=(0{,}04-0{,}02)\times2\times3/0{,}02=6$ rad/s². Meia dúzia de rad/s² do nada. Parado ou devagar, é velocidade vezes velocidade, e some.

### Com Lagrange

*Pode pular na primeira leitura. Volte depois de [rotações em 3D](/bracos/rotacoes-3d/).*

As coordenadas são seis: $x$, $y$, $z$, $\phi$, $\theta$, $\psi$. As energias têm a mesma cara de antes:

$$
T=\tfrac12m\left(\dot x^2+\dot y^2+\dot z^2\right)+\tfrac12\left(I_xp^2+I_yq^2+I_zr^2\right),\qquad V=mgz
$$

O detalhe está em $p$, $q$ e $r$. Eles **não** são $\dot\phi$, $\dot\theta$ e $\dot\psi$. O giro é medido no corpo, e os ângulos, na escada de rotações que levou do chão até ele:

$$
p=\dot\phi-\dot\psi\operatorname{sen}\theta,\qquad
q=\dot\theta\cos\phi+\dot\psi\operatorname{sen}\phi\cos\theta,\qquad
r=-\dot\theta\operatorname{sen}\phi+\dot\psi\cos\phi\cos\theta
$$

Nivelado, os senos somem e vira $p=\dot\phi$, $q=\dot\theta$, $r=\dot\psi$. Inclinado, os ângulos entram na energia. Aí as contas B e C ganham produtos de velocidades pela regra do produto, como o Coriolis do pêndulo de mola. **É dali que sai o termo giroscópico**, sem você citar a palavra giroscópio.

Na mão são duas páginas. O programa faz as contas A, B e C, voa 2 s com cada modelo e compara. O que ele chama de `W` é a tabela das três fórmulas acima, e `teto` é a direção do empuxo:

```python
import numpy as np
import sympy as sp
from scipy.integrate import solve_ivp

m, g, d, c = 1.2, 9.81, 0.2, 0.015
I = np.diag([0.02, 0.02, 0.04])
mistura = np.array([[1, 1, 1, 1], [0, d, 0, -d], [-d, 0, d, 0], [c, -c, c, -c]])

# --- as peças da geometria, com letras
phi, theta, psi = angulos = sp.symbols("phi theta psi")
taxas = sp.Matrix(sp.symbols("dphi dtheta dpsi"))
Rx, Ry, Rz = sp.rot_ccw_axis1(phi), sp.rot_ccw_axis2(theta), sp.rot_ccw_axis3(psi)
R = Rz * Ry * Rx                                     # corpo para mundo
W = sp.Matrix([[1, 0, -sp.sin(theta)],               # giro do corpo = W · taxas
               [0, sp.cos(phi), sp.sin(phi) * sp.cos(theta)],
               [0, -sp.sin(phi), sp.cos(phi) * sp.cos(theta)]])
teto = sp.lambdify([angulos], R[:, 2])
W_de = sp.lambdify([angulos], W)

# --- Lagrange: só a energia de giro tem trabalho. As contas B e C viram M·acel + resto
giro = W * taxas
T_giro = (giro.T * sp.Matrix(I) * giro)[0] / 2
A = sp.Matrix([T_giro.diff(v) for v in taxas])
C = sp.Matrix([T_giro.diff(q) for q in angulos])
M_de = sp.lambdify([angulos], A.jacobian(taxas))
resto_de = sp.lambdify([angulos, list(taxas)], A.jacobian(angulos) * taxas - C)

def lagrange(t, x, empuxos):
    v, ang, vel_ang = x[3:6], x[6:9], x[9:12]
    T, *torque = mistura @ empuxos(t)
    acel = T * teto(ang).ravel() / m - [0, 0, g]
    Q = W_de(ang).T @ torque
    return np.r_[v, acel, vel_ang, np.linalg.solve(M_de(ang), Q - resto_de(ang, vel_ang).ravel())]

def newton(t, x, empuxos, com_giroscopio=True):
    v, ang, w = x[3:6], x[6:9], x[9:12]
    T, *torque = mistura @ empuxos(t)
    acel = T * teto(ang).ravel() / m - [0, 0, g]
    giroscopio = np.cross(w, I @ w) * com_giroscopio
    return np.r_[v, acel, np.linalg.solve(W_de(ang), w), np.linalg.solve(I, torque - giroscopio)]

# --- um voo torto de propósito: os quatro empuxos variam durante 2 s
def empuxos(t):
    return 3.1 + 0.12 * np.sin([3 * t, 4 * t + 1, 5 * t + 2, 6 * t + 3])

inicio = np.r_[np.zeros(6), 0, 0, 0, 0.6, 0.4, 3.0]  # parado, mas já girando
ajuste = dict(args=(empuxos,), rtol=1e-10, atol=1e-12)
N = solve_ivp(newton, (0, 2), inicio, **ajuste).y[:, -1]
L = solve_ivp(lagrange, (0, 2), inicio, **ajuste).y[:, -1]
sem = solve_ivp(newton, (0, 2), inicio, rtol=1e-10, atol=1e-12, args=(empuxos, False)).y[:, -1]

print("posição final, Newton   (m):", N[:3].round(3))
print("posição final, Lagrange (m):", L[:3].round(3))
print(f"diferença: {np.abs(N[:3] - L[:3]).max():.0e} m")
print("ângulos finais (graus):     ", np.degrees(N[6:9]).round().astype(int))
print("sem o termo giroscópico (m):", sem[:3].round(3))
```

```text
posição final, Newton   (m): [ 6.279  0.528 -0.213]
posição final, Lagrange (m): [ 6.279  0.528 -0.213]
diferença: 8e-12 m
ângulos finais (graus):      [  0  28 346]
sem o termo giroscópico (m): [10.74  -0.965 -4.207]
```

Dois caminhos, o mesmo lugar, com uma diferença menor que um átomo. O MuJoCo, com o mesmo corpo e os mesmos motores, chega a 1 mm dali.

Olhe a última linha. Sem o termo giroscópico, o drone vai parar a mais de 6 m do lugar certo em dois segundos. Neste voo ele gira a 3 rad/s o tempo todo. No pairado calmo, jogar o termo fora não faria diferença.

## O mapa inteiro

| Etapa | Fórmula nova | O que ela ensina |
| --- | --- | --- |
| 1 | $m\ddot z=k_f\Omega^2-mg$ | empuxo cresce com o quadrado da rotação |
| 2 | $I_z\ddot\psi=c\,(f_E-f_D)$ | o ar cobra em giro, e hélices opostas se cancelam |
| 3 | $m\ddot y=-F\operatorname{sen}\phi$ | inclinar é o único jeito de andar |
| 4 | $I_y\dot q=\tau_y+(I_z-I_x)\,p\,r$ | girar em dois eixos mexe no terceiro |

Esta receita serve para qualquer robô complicado: prenda quase tudo, ache uma fórmula, confira na bancada e solte mais um movimento. É também como se testa um drone de verdade. Ninguém solta o primeiro protótipo no meio da sala.

## Onde isso falha

- **O motor não obedece na hora.** Aqui o empuxo muda no instante em que você pede. Na vida real leva uns 50 ms. O [V1](/voo/empuxo-e-mistura/) põe esse atraso.
- **Não tem ar freando.** A hélice da etapa 1 aceleraria para sempre em uma haste sem fim. Arrasto e vento estão no [V2](/voo/dinamica-do-drone/).
- **A haste não tem atrito.** Na bancada real, a hélice só começa a subir depois de vencer o atrito, e a reta não corta o eixo em −9,81.
- **O pino passa pelo centro de massa.** Se passar acima dele, a barra vira um pêndulo e volta sozinha. Se passar abaixo, tomba sozinha. Bancada com o pino no lugar errado mente.
- **Nariz a 90°.** Ali os três ângulos travam, e a conta divide por zero. O [V4](/voo/atitude-geometrica/) resolve sem eles.

## Treino rápido

1. A hélice de 0,3 kg faz 4,2 N. Qual é a aceleração?
2. Dobre a rotação. Por quanto o empuxo é multiplicado?
3. A barra tem 4 N em cada ponta, com hélices opostas. Ela gira?
4. A barra está a 60°. Que empuxo segura os 5,89 N de peso?
5. Quais motores você acelera para o quadrotor rolar com a esquerda para cima?

<details>
<summary>Respostas do treino</summary>

1. $4{,}2/0{,}3-9{,}81=4{,}19$ m/s² para cima
2. Por 4
3. Não. A diferença é zero. Ela sobe a $8/0{,}6-9{,}81=3{,}52$ m/s²
4. $5{,}89/\cos60^\circ=11{,}8$ N, o dobro
5. Só o 2. E tire a mesma força do 4, para não subir junto

</details>

## Exercícios

**1.** Prenda um peso extra de 0,1 kg na hélice da etapa 1. Que rotação a segura no ar? E o que muda na reta do gráfico?

<details>
<summary>Resposta 1</summary>

O peso vira $0{,}4\times9{,}81=3{,}92$ N e $\Omega=\sqrt{3{,}92/10^{-5}}=626$ rad/s. A reta fica menos inclinada, porque a inclinação é $k_f/m$. Ela continua cortando o eixo em −9,81: na queda livre a massa não importa.

</details>

**2.** Na etapa 2, a barra tem de subir a 1 m/s² e girar a 0,3 rad/s². Quais são os dois empuxos?

<details>
<summary>Resposta 2</summary>

Soma: $0{,}6\times(9{,}81+1)=6{,}486$ N. Diferença: $0{,}02\times0{,}3/0{,}015=0{,}4$ N. Então $f_E=3{,}443$ e $f_D=3{,}043$ N. Ponha 3,44 e 3,04 na cena e confira.

</details>

**3.** Ache, por Lagrange, as equações da etapa 3 se o pino passar a uma altura $h$ **acima** do centro de massa. O pino só sobe e desce na haste.

<details>
<summary>Resposta 3</summary>

Chame de $z$ a altura do pino. O centro de massa fica em $y=h\operatorname{sen}\phi$ e $z-h\cos\phi$. A energia cinética é $\tfrac12m(\dot z^2+2h\dot z\dot\phi\operatorname{sen}\phi+h^2\dot\phi^2)+\tfrac12I\dot\phi^2$, e a potencial é $mg(z-h\cos\phi)$. As contas dão

$$
m\ddot z+mh\left(\ddot\phi\operatorname{sen}\phi+\dot\phi^2\cos\phi\right)+mg=F\cos\phi
$$

$$
(I+mh^2)\ddot\phi+mh\,\ddot z\operatorname{sen}\phi+mgh\operatorname{sen}\phi=d\,(f_E-f_D)
$$

Com $h=0$ voltam as do texto. O termo $mgh\operatorname{sen}\phi$ é o do pêndulo: a barra volta sozinha.

</details>

**4.** Um drone tem as quatro hélices girando no mesmo sentido. Ele consegue pairar? O que acontece?

<details>
<summary>Resposta 4</summary>

Segurar o peso, consegue. Mas o torque no rumo vira $0{,}015\times11{,}77=0{,}177$ N·m, sempre para o mesmo lado, e o giro acelera $0{,}177/0{,}04=4{,}4$ rad/s². Não há combinação de empuxos positivos que cancele isso sem apagar todos.

</details>

**5.** No programa da etapa 4, troque o giro inicial `0.6, 0.4, 3.0` por `0.02, 0.01, 0.0`. O termo giroscópico ainda importa?

<details>
<summary>Resposta 5</summary>

Quase nada: a posição final muda uns 3 cm em 2 s, contra 6 m do voo do texto. Giro lento vezes giro lento é um número pequeno. É por isso que o controle de pairado ignora esse termo e dorme tranquilo.

</details>

**Próximo:** [2.13 · Como modelar um sistema físico](/fisica/como-modelar/)
