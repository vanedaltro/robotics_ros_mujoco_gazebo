---
title: "4.13 · Impacto e restituição"
description: "Solte uma bola de 1 m. Ela volta até 36 cm, depois 13, depois 5. No ar, a velocidade muda aos poucos. No chão, muda de repente: era para baixo, virou para cima. O que…"
---

Solte uma bola de 1 m. Ela volta até 36 cm, depois 13, depois 5. No ar, a velocidade muda aos poucos. No chão, muda de repente: era para baixo, virou para cima. O que acontece nesse instante, e como um programa lida com ele?

Robô com pernas leva dezenas dessas pancadas por minuto. Bora entender uma.

**Antes de começar:** [Trabalho, energia e impulso](/fisica/energia-e-impulso/) e [Vínculos, reações e forças de contato](/bracos/vinculos/).

## Uma bola, três contas

Massa de 1 kg, altura de 1 m.

1. **Chegada.** Da energia, $v=\sqrt{2gh}=\sqrt{19{,}62}=4{,}43$ m/s, para baixo. Com o eixo para cima, $v^-=-4{,}43$. O sinal $^-$ quer dizer "logo antes", e o $^+$, "logo depois".
2. **Saída.** Suponha que ela devolva 60% da velocidade: $v^+=0{,}6\times4{,}43=2{,}66$ m/s.
3. **Altura de volta.** $h'=v^2/(2g)=0{,}36$ m.

Os 60% são o **coeficiente de restituição** $e$, entre 0 (gruda) e 1 (devolve tudo):

$$
v_n^+=-e\,v_n^-
$$

O índice $n$ lembra que só vale para a velocidade **normal**, perpendicular ao chão. A altura depende da velocidade ao quadrado. Por isso a fração que volta é $e^2$: com $e=0{,}6$, volta 36%.

![Trajetória de uma massa que quica](/midia/b35.png)

*No desenho, e = 0,7, e a massa recupera 49% da altura a cada batida. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Robótica em Manim, a partir de 13:36](/midia/robotica-manim.mp4).*

E a força da pancada? Depende da duração, que não conhecemos. O que dá para calcular é o **impulso**, força vezes tempo, igual à mudança de momento:

$$
P=m(v^+-v^-)=-m(1+e)\,v^-
$$

Aqui, $P=1\times(2{,}66+4{,}43)=7{,}09$ N·s. Se a batida durar 5 ms, a força média é 1.400 N, 145 vezes o peso da bola. É por isso que engrenagem quebra em queda e não em caminhada.

![Trajetória e massa com restituição 0,6](/midia/a31.png)

*O exemplo desta página, em 3D. ▶ [Vídeo · Contato, a partir de 01:45](/midia/hd-04-contato.mp4).*

Mude a restituição e a duração da batida:

<cena-3d nome="bola-que-quica"></cena-3d>

```python
g, e, massa = 9.81, 0.6, 1.0
altura = 1.0
for quique in range(4):
    chegada = -(2 * g * altura)**0.5
    saida = -e * chegada
    impulso = massa * (saida - chegada)
    altura = saida**2 / (2 * g)
    print(f"{quique + 1}: chega {chegada:.2f}, sai {saida:.2f} m/s, impulso {impulso:.2f} N·s, sobe {altura:.3f} m")
```

```text
1: chega -4.43, sai 2.66 m/s, impulso 7.09 N·s, sobe 0.360 m
2: chega -2.66, sai 1.59 m/s, impulso 4.25 N·s, sobe 0.130 m
3: chega -1.59, sai 0.96 m/s, impulso 2.55 N·s, sobe 0.047 m
4: chega -0.96, sai 0.57 m/s, impulso 1.53 N·s, sobe 0.017 m
```

Para onde foi a energia? Calor, som e deformação. A perda por batida é $\tfrac12m(1-e^2)(v_n^-)^2$.

## Achar o instante da batida

Avançar o tempo em passos fixos tem um problema: a bola pode estar acima do chão em um passo e enterrada no seguinte. O integrador do SciPy resolve isso com um **evento**, uma função que ele procura zerar.

```python
from scipy.integrate import solve_ivp

def queda(t, x):
    return [x[1], -9.81]

def toca_o_chao(t, x):
    return x[0]

toca_o_chao.terminal = True      # pare aqui
toca_o_chao.direction = -1       # só quando a altura estiver diminuindo

t, x = 0.0, [1.0, 0.0]
for quique in range(3):
    trecho = solve_ivp(queda, [t, t + 5], x, events=toca_o_chao, rtol=1e-9, atol=1e-12)
    t = trecho.t[-1]
    chegada = trecho.y[1, -1]
    x = [0.0, -0.6 * chegada]
    print(f"impacto em {t:.5f} s, chega a {chegada:.4f} m/s")
```

```text
impacto em 0.45152 s, chega a -4.4294 m/s
impacto em 0.99335 s, chega a -2.6577 m/s
impacto em 1.31845 s, chega a -1.5946 m/s
```

O `direction = -1` faz diferença. Ao sair do chão, a altura também é zero, e sem ele o programa registraria uma batida na decolagem.

O evento contrário, **perder** o apoio, usa outra função: a normal $N=m(g+\ddot z_G)$, calculada sem cortar em zero. Quando ela cruza zero descendo, tire o vínculo e integre em voo.

## Dois discos se encontram

Nem sempre existe um chão. Dois discos andam em linha reta. Seja $d$ o vetor do primeiro ao segundo e $u$ a velocidade relativa. Eles se tocam quando a distância entre os centros é a soma dos raios. Elevando ao quadrado:

$$
(u\cdot u)\,t^2+2(d\cdot u)\,t+d\cdot d-(r_1+r_2)^2=0
$$

É uma equação de segundo grau em $t$, como as de [Números, unidades e álgebra](/matematica/numeros-e-algebra/). Queremos a menor raiz, que é a entrada. A outra é a saída, se eles se atravessassem. Dois casos sem batida: se $d\cdot u\ge0$, estão se afastando; se o discriminante é negativo, passam ao largo.

No exemplo, $d=(2{,}5;\ 0{,}28)$, $u=(-4;\ 0)$ e a soma dos raios é 0,6 m. A equação é $(2{,}5-4t)^2+0{,}28^2=0{,}36$. Então $2{,}5-4t=\sqrt{0{,}2816}=0{,}5307$ e $t=0{,}4923$ s.

![O segmento branco liga os centros dos discos](/midia/d44.png)

*Primeira raiz: o instante de contato. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Física, trecho de 01:00 a 01:30](/midia/hd-05-fisica.mp4).*

Na batida, um disco empurra o outro com o mesmo impulso $P$, em sentidos opostos, na direção da normal. Cada velocidade muda $P/m$. A velocidade relativa normal muda $P(1/m_1+1/m_2)$ e precisa ir de $v_n$ para $-e\,v_n$. Logo

$$
P=\frac{-(1+e)\,v_n^-}{1/m_1+1/m_2}
$$

```python
import numpy as np

def tempo_de_impacto(d, u, soma_raios):
    a = u @ u
    b = 2 * d @ u
    c = d @ d - soma_raios**2
    if b >= 0 or b * b < 4 * a * c:
        return np.inf                      # afastando, ou passa sem tocar
    return (-b - np.sqrt(b * b - 4 * a * c)) / (2 * a)

def colidir(v1, v2, n, m1, m2, e):
    vn = (v2 - v1) @ n
    if vn >= 0:
        return v1, v2
    impulso = -(1 + e) * vn / (1 / m1 + 1 / m2)
    return v1 - impulso * n / m1, v2 + impulso * n / m2

p1, v1, m1 = np.array([-1.7, 0.0]), np.array([3.0, 0.0]), 1.0
p2, v2, m2 = np.array([0.8, 0.28]), np.array([-1.0, 0.0]), 2.0
t = tempo_de_impacto(p2 - p1, v2 - v1, 0.6)
normal = (p2 + t * v2 - p1 - t * v1) / 0.6
u1, u2 = colidir(v1, v2, normal, m1, m2, e=0.8)

print("impacto em", round(t, 6), "s, normal", normal.round(3))
print("velocidades depois:", u1.round(3), u2.round(3))
print("momento antes e depois:", m1 * v1 + m2 * v2, (m1 * u1 + m2 * u2).round(12) + 0.0)
print("velocidade normal:", round((v2 - v1) @ normal, 3), "->", round((u2 - u1) @ normal, 3))
print("energia:", 0.5 * m1 * v1 @ v1 + 0.5 * m2 * v2 @ v2, "->",
      round(0.5 * m1 * u1 @ u1 + 0.5 * m2 * u2 @ u2, 3), "J")
```

```text
impacto em 0.492335 s, normal [0.884 0.467]
velocidades depois: [-0.755 -1.981] [0.877 0.991]
momento antes e depois: [1. 0.] [1. 0.]
velocidade normal: -3.538 -> 2.83
energia: 5.5 -> 3.998 J
```

O momento total não mudou, a velocidade normal inverteu com 80% do valor e a energia caiu. Três testes, e os três passaram.

![A componente normal inverte e diminui](/midia/d45.png)

*Sem atrito, a parte tangencial não muda. A numeração na imagem é de uma edição anterior.*

Desalinhe os discos e veja a direção do empurrão mudar:

<cena-3d nome="dois-discos-se-batem"></cena-3d>

**Experimente:** ponha $e=1$. A energia final deveria ser 5,5 J. Confira.

<details>

<summary>O que aconteceu aqui</summary>

Dá 5,5 J antes e depois. A velocidade normal só troca de sinal, de −3,538 para +3,538 m/s. Nada virou calor.

</details>

## E quando quem bate é um braço?

Em um corpo articulado, a pancada no pé chega ao joelho, ao quadril e ao tronco. A receita é a mesma, com matrizes. Seja $J$ a linha do Jacobiano que dá a velocidade normal do ponto de contato:

$$
M(v^+-v^-)=J^TP,\qquad Jv^+=-e\,Jv^-
\quad\Rightarrow\quad
P=-\frac{(1+e)\,Jv^-}{JM^{-1}J^T}
$$

$JM^{-1}J^T$ é quanto a velocidade do ponto muda por unidade de impulso. O inverso dele é a **massa efetiva**: a massa que o chão sente. Nos dois discos, era $1/(1/m_1+1/m_2)$. Uma perna esticada bate "mais pesada" que uma perna dobrada. Seu joelho sabe disso.

### O atrito entra na batida

Um disco de 1 kg e raio 0,1 m chega ao chão andando a 2 m/s para o lado e descendo a 1 m/s, sem girar. O ponto de baixo raspa a 2 m/s. O atrito freia o disco **e** faz girar.

Seja $P_t$ o impulso tangencial e $I=0{,}005$ kg·m² a inércia. O ponto de contato muda de velocidade em $(1/m+r^2/I)P_t=3P_t$. Para parar de raspar, seria preciso $P_t=-2/3$ N·s. Com impulso normal de 1 N·s e μ = 0,4, o máximo é 0,4. Então ele continua raspando.

```python
import numpy as np

M = np.diag([1.0, 1.0, 0.005])                     # disco: massa, massa, inércia
J = np.array([[0.0, 1.0, 0.0], [1.0, 0.0, 0.1]])   # normal; tangencial
v = np.array([2.0, -1.0, 0.0])                     # vx, vy, giro
resposta = np.linalg.solve(M, J.T)
P = np.linalg.solve(J @ resposta, -J @ v)
print("para parar o deslizamento seria preciso:", P[1].round(3), "N·s")
P[1] = np.clip(P[1], -0.4 * P[0], 0.4 * P[0])
v_novo = v + resposta @ P
print("com atrito 0,4:", P, " velocidades:", v_novo, " ponto de contato:", (J @ v_novo).round(3))
```

```text
para parar o deslizamento seria preciso: -0.667 N·s
com atrito 0,4: [ 1.  -0.4]  velocidades: [ 1.6  0.  -8. ]  ponto de contato: [0.  0.8]
```

O disco saiu a 1,6 m/s, girando a 8 rad/s, e o ponto de baixo ainda desliza a 0,8 m/s.

## Conferir a contabilidade

Em uma simulação com quedas e batidas, feche a conta de energia:

$$
r=E_f-E_i-W_{\text{entrada}}+D_{\text{viscosa}}+\sum D_{\text{impacto}}
$$

$W$ é o trabalho dos motores, $D$ são as perdas, todas positivas. O resíduo $r$ deveria ser zero. Rode com metade do passo: se o resíduo cair, era erro numérico. Se não cair, falta uma força na sua conta.

## Onde isso falha

"Instantâneo" é uma invenção útil. A pancada real dura alguns milésimos de segundo, as peças deformam e $e$ muda com a velocidade e o material. Simuladores como o MuJoCo tratam o contato como algo levemente macio. Nesse caso, a perda já está dentro do modelo: somar $D_{\text{impacto}}$ de novo contaria a mesma batida duas vezes.

## Treino rápido

1. Chega a 4 m/s com e = 0,5. Sai a quanto?
2. E que fração da altura volta?
3. Um corpo de 2 kg chega a 3 m/s e gruda. Qual o impulso?
4. Esse impulso em 10 ms. Qual a força média?
5. Com e = 1, quanta energia se perde?

<details>

<summary>Respostas do treino</summary>

1. 2 m/s.
2. 0,25, um quarto.
3. 6 N·s.
4. 600 N.
5. Nenhuma.

</details>

## Exercícios

**1.** Uma bola solta de 2 m volta a 0,5 m. Qual é $e$?

**2.** Um corpo de 2 kg chega a 3 m/s em um piso com $e=0{,}6$. Quanta energia perde?

**3.** Teste `tempo_de_impacto` com d = (2, 0), u = (1, 0) e com d = (2, 1), u = (−1, 0). Por que os dois dão infinito?

**4.** Duas massas de 2 e 1 kg têm velocidades −2 e 1 m/s, e o vínculo pede $v_1+v_2=0$ depois de um choque com $e=0$. Ache o impulso, as velocidades e a energia perdida.

**5.** No disco com atrito, que μ mínimo faz o ponto de contato parar de deslizar?

**6.** A bola quica infinitas vezes em tempo finito. Some os tempos de voo para h = 1 m e e = 0,6.

<details>
<summary>Resposta 1</summary>

e² = 0,5/2 = 0,25, então e = 0,5.

</details>

<details>
<summary>Resposta 2</summary>

Antes: 9 J. Depois: 0,36 × 9 = 3,24 J. Perda: 5,76 J.

</details>

<details>
<summary>Resposta 3</summary>

No primeiro, d·u = 2 > 0: os discos se afastam. No segundo, eles passam a 1 m de distância lateral, mais que os 0,6 m da soma dos raios.

</details>

<details>
<summary>Resposta 4</summary>

J = [1 1], Jv = −1 e JM⁻¹Jᵀ = 1/2 + 1 = 1,5. P = 1/1,5 = 2/3. As velocidades são −2 + 1/3 = −5/3 e 1 + 2/3 = 5/3 m/s. A energia cai de 4,5 para 4,167 J: perda de 1/3 J.

</details>

<details>
<summary>Resposta 5</summary>

São necessários 2/3 N·s com normal de 1 N·s, então μ ≥ 0,667.

</details>

<details>
<summary>Resposta 6</summary>

A primeira queda dura 0,4515 s. Cada voo seguinte dura 2 × 0,4515 × eⁿ. A soma é 0,4515·(1 + 2e/(1 − e)) = 0,4515 × 4 = 1,806 s. Um simulador baseado só em eventos trava ali, porque as batidas ficam infinitamente próximas. O fenômeno tem nome, comportamento de Zeno, e volta em [Trajetórias linearizadas e sistemas híbridos](/aprofundamentos/sistemas-hibridos/).

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb), com a verificação do impacto generalizado e do disco com atrito.

**Próximo:** [4.14 · Quatérnios](/bracos/quaternios/)
