---
title: "P1 · Dinâmica centroidal e ZMP"
description: "A câmera mostra o tronco do robô bem no meio dos pés. Tudo parece seguro. Mesmo assim, as rodas de trás começam a levantar. O que a foto não conta?"
---

A câmera mostra o tronco do robô bem no meio dos pés. Tudo parece seguro. Mesmo assim, as rodas de trás começam a levantar. O que a foto não conta?

Ela não conta a aceleração. Aqui a gente aprende a resumir um robô cheio de juntas em um ponto e um giro, e a prever onde o chão precisa empurrar.

**Antes de começar:** [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/), [Vínculos, reações e forças de contato](/bracos/vinculos/) e [Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/).

## Até quanto dá para acelerar?

Um robô tem o centro de massa a 0,6 m de altura, no meio de uma base que vai de −0,2 a +0,2 m. Se ele acelera para a frente com $a$, quando começa a tombar para trás?

No limite, todo o apoio está na borda de trás. Pense nas duas forças do chão em torno do centro de massa. A horizontal, $ma$, passa 0,6 m abaixo dele e tende a girar o corpo para trás. A vertical, $mg$, passa 0,2 m atrás dele e tende a girar para a frente. Elas empatam quando

$$
ma\times0{,}6=mg\times0{,}2\quad\Rightarrow\quad a=\frac{0{,}2\times9{,}81}{0{,}6}=3{,}27\ \text{m/s}^2
$$

Passou disso, as rodas da frente levantam. A massa sumiu da conta: um robô mais pesado não tomba menos.

## O ponto onde o chão empurra

Para uma aceleração qualquer abaixo do limite, a força do chão se concentra em um ponto $p$ entre as bordas. A mesma conta dá $ma\,h=mg\,(c_x-p_x)$, ou

$$
p_x=c_x-\frac{h}{g}\,a
$$

Esse ponto é o **ZMP**, do inglês *zero moment point*: o lugar do piso em torno do qual a força do chão não tem momento que tombe o robô. Em piso plano, com contato que só empurra, ele coincide com o centro de pressão e **não sai** da região de apoio. Se a sua conta der um ponto fora, ela está avisando: esse movimento não existe sem tombar.

![O ZMP se desloca para a borda durante a aceleração](/midia/p41.png)

▶ [Animação 2D do ZMP, 8 s](/midia/p41.mp4)

```python
g, h, meia_base = 9.81, 0.6, 0.2
for mu in [0.5, 0.2]:
    borda = meia_base * g / h
    atrito = mu * g
    primeiro = "tombar" if borda < atrito else "escorregar"
    print(f"atrito {mu}: tomba a partir de {borda:.2f} m/s², escorrega a partir de {atrito:.2f} -> primeiro: {primeiro}")

for a in [0.0, 2.0, 4.0]:
    zmp = -h * a / g
    print(f"a = {a} m/s²  ZMP = {zmp + 0.0:.3f} m  margem = {meia_base - abs(zmp):.3f} m")
```

```text
atrito 0.5: tomba a partir de 3.27 m/s², escorrega a partir de 4.91 -> primeiro: tombar
atrito 0.2: tomba a partir de 3.27 m/s², escorrega a partir de 1.96 -> primeiro: escorregar
a = 0.0 m/s²  ZMP = 0.000 m  margem = 0.200 m
a = 2.0 m/s²  ZMP = -0.122 m  margem = 0.078 m
a = 4.0 m/s²  ZMP = -0.245 m  margem = -0.045 m
```

O piso molhado protege do tombo, porque o robô escorrega antes. Não recomendo como estratégia.

Acelere o robô e veja o ponto andar até a borda.

<cena-3d nome="zmp-na-base"></cena-3d>

## Um robô inteiro em duas equações

E quando o robô balança braços e pernas? Some as equações de Newton de todos os elos. As forças entre elos vêm em pares opostos e se cancelam. Sobra só o que vem de fora:

$$
m\,\ddot c=\sum_i f_i-mg\,e_z,\qquad c=\frac1m\sum_i m_ic_i
$$

$c$ é o centro de massa, $f_i$ são as forças de contato e $e_z$ aponta para cima. Os motores não aparecem. **Nenhum motor interno move o centro de massa sozinho**. Ele só consegue isso empurrando o chão.

Para o giro, use o **momento angular** em torno de $c$:

$$
H_c=\sum_i\left[I_i\omega_i+(c_i-c)\times m_i(\dot c_i-\dot c)\right]
$$

Cada elo contribui com o próprio giro e com o fato de andar em volta do centro. A gravidade não tem momento em torno de $c$, então só os contatos, nas posições $r_i$, e torques externos $\tau_i$ mudam esse valor:

$$
\dot H_c=\sum_i\left[(r_i-c)\times f_i+\tau_i\right]
$$

Essas seis equações são a **dinâmica centroidal**. As velocidades dos elos dependem linearmente das velocidades das juntas, então existe uma matriz $A_G(q)$, a matriz de momento centroidal, que dá $(m\dot c,\ H_c)=A_G(q)\,v$, com $v$ juntando as velocidades da base e das juntas.

![Centro de massa sobre uma base com quatro contatos](/midia/t41.png)

▶ [Animação 3D da base com quatro contatos, 8 s](/midia/t41.mp4)

Veja um caminhante de três massas: tronco de 6 kg e duas pernas de 2 kg, uma indo para a frente e a outra ficando para trás.

```python
import numpy as np

massas = np.array([6.0, 2.0, 2.0])
c = np.array([[0.0, 0.0, 0.8], [0.1, 0.1, 0.4], [-0.1, -0.1, 0.4]])
v = np.array([[0.2, 0.0, 0.0], [1.0, 0.0, 0.0], [-0.6, 0.0, 0.0]])
centro = massas @ c / massas.sum()
v_centro = massas @ v / massas.sum()
H = sum(m * np.cross(ci - centro, vi - v_centro) for m, ci, vi in zip(massas, c, v))
print("centro:", centro, " velocidade:", v_centro.round(3))
print("momento linear:", massas @ v, " momento angular:", H.round(3))
```

```text
centro: [0.   0.   0.64]  velocidade: [0.2 0.  0. ]
momento linear: [2. 0. 0.]  momento angular: [ 0.    0.   -0.32]
```

O momento angular vertical não é zero: as pernas tentam torcer o corpo. É por isso que você balança o braço contrário à perna quando anda.

## O ZMP completo

Agora deduza sem supor altura constante nem corpo parado de girar. No piso $z=0$, ponha a força total $F$ em $p$. O momento em torno do centro, no eixo $y$, é

$$
\dot H_y=-c_zF_x-(p_x-c_x)F_z
$$

Com $F_x=m\ddot c_x$ e $F_z=m(g+\ddot c_z)$, isole $p_x$. Faça o mesmo para o lado:

$$
p_x=c_x-\frac{c_z\ddot c_x+\dot H_y/m}{g+\ddot c_z},\qquad
p_y=c_y-\frac{c_z\ddot c_y-\dot H_x/m}{g+\ddot c_z}
$$

Com altura constante e sem mudança de giro, volta a fórmula curta. No voo, o denominador é zero e o ZMP deixa de existir. O que faz sentido: sem chão, não há onde empurrar.

Os termos novos são ferramentas. Girar o tronco ou os braços cria $\dot H$ e desloca o ZMP. É o que você faz quando roda os braços na beira da piscina.

:::note

Quatro pés fazem um retângulo de apoio (e dá para [ensinar um robô a trotar](/rl/quadrupede/) com eles). Duas rodas lado a lado fazem só um **segmento**. Para a frente e para trás, um robô como o R180 não tem base nenhuma, e quem salva é o movimento das rodas. Não empreste a ele o retângulo de um quadrúpede.

:::

## Já estou caindo. Onde ponho o pé?

Trate o robô como uma massa a uma altura fixa $h$, apoiada em um ponto $p$, sem girar. Inverta a fórmula do ZMP:

$$
\ddot x=\omega^2(x-p),\qquad \omega=\sqrt{g/h}
$$

Quanto mais longe do pé, mais rápido cai. Agora defina a combinação $\xi=x+\dot x/\omega$ e derive:

$$
\dot\xi=\dot x+\frac{\ddot x}{\omega}=\dot x+\omega(x-p)=\omega(\xi-p)
$$

Essa variável foge do pé exponencialmente, **a menos que** $p=\xi$. Pisar exatamente em $\xi$ mata a fuga. O corpo desliza até parar em cima do pé. Por isso $\xi$ se chama **ponto de captura**.

Com $h=0{,}8$ m, $\omega=3{,}50$ 1/s. Se o corpo está 5 cm à frente do pé e anda a 0,70 m/s, $\xi=0{,}05+0{,}70/3{,}50=0{,}25$ m.

```python
import numpy as np

g, h = 9.81, 0.8
w = np.sqrt(g / h)
x0, v0 = 0.05, 0.70                    # posição (m) e velocidade (m/s) do centro
captura = x0 + v0 / w
print("ponto de captura:", round(captura, 4), "m")

def posicao(pe, t):
    return pe + (x0 - pe) * np.cosh(w * t) + v0 / w * np.sinh(w * t)

for nome, pe in [("5 cm antes", captura - 0.05), ("no ponto", captura), ("5 cm depois", captura + 0.05)]:
    print(f"pé {nome:12s} x(0,5 s) = {posicao(pe, 0.5):.3f}  x(1 s) = {posicao(pe, 1.0):.3f}  x(1,5 s) = {posicao(pe, 1.5):.3f} m")
```

```text
ponto de captura: 0.2499 m
pé 5 cm antes   x(0,5 s) = 0.314  x(1 s) = 1.024  x(1,5 s) = 4.976 m
pé no ponto     x(0,5 s) = 0.215  x(1 s) = 0.244  x(1,5 s) = 0.249 m
pé 5 cm depois  x(0,5 s) = 0.117  x(1 s) = -0.536  x(1,5 s) = -4.478 m
```

Erre 5 cm e em um segundo você está caindo para um lado ou para o outro. Os 5 m da última coluna são o modelo falando sozinho: o robô já teria caído ou dado outro passo. É esse outro passo que faz a caminhada funcionar. Andar é errar o ponto de captura de propósito, sempre um pouco.

Escolha o tamanho do erro e veja a diferença entre parar, tombar e caminhar.

<cena-3d nome="ponto-de-captura"></cena-3d>

**Experimente:** repita com $h=0{,}4$ m. Robô baixo pisa mais perto ou mais longe? E tem mais ou menos tempo para corrigir?

<details>

<summary>O que aconteceu aqui</summary>

Mais perto: o ponto de captura vai de 0,25 para 0,19 m. E tem menos tempo. O erro dobrava a cada 0,20 s e agora dobra a cada 0,14 s. Se errar o passo em 5 cm, em 1,5 s ele já estaria a mais de 40 m no papel, contra uns 5 m.

</details>

## Onde isso falha

O ZMP dentro do apoio é **necessário** para o contato pensado, mas não basta. Ainda é preciso que o atrito aguente e que os motores tenham torque. O ponto de captura supõe altura fixa, corpo sem giro e um pé que chega lá na hora: atraso, perna curta e roda que continua rolando quebram a conta. Em terreno inclinado ou com mãos apoiadas, a fórmula do piso plano também não serve. Aí se procuram forças de contato viáveis, como em [Impedância e corpo inteiro](/pernas-avancado/impedancia/).

## Treino rápido

1. Um robô mais pesado aguenta acelerar mais antes de tombar?
2. A sua conta deu um ZMP fora dos pés. O que isso quer dizer?
3. Um motor interno move o centro de massa sozinho?
4. Por que você balança o braço contrário à perna?
5. Onde pisar para parar com um passo?

<details>

<summary>Respostas do treino</summary>

1. Não. A massa some da conta. O que importa é a altura e o tamanho da base.
2. Que esse movimento não existe sem tombar.
3. Não. Só empurrando o chão.
4. Para cancelar o giro que as pernas criam no corpo.
5. No ponto de captura: $x+\dot x/\omega$.

</details>

## Exercícios

**1.** Para 10 kg, altura de 0,6 m, aceleração de 2 m/s² e $\dot H_y=3$ N·m, ache o ZMP. Ele fica em ±0,2 m?

**2.** Dois contatos estão em $y=\pm0{,}25$ m. Com $p_y=0{,}10$ m e 100 N de força vertical, quanto cada lado segura?

**3.** Baixar o centro de massa de 0,6 para 0,4 m muda quanto a aceleração máxima antes do tombo?

**4.** Um robô agacha acelerando para baixo a 3 m/s² enquanto acelera para a frente a 2 m/s², com altura de 0,6 m. O ZMP recua mais ou menos que sem agachar?

**5.** Um robô com $h=0{,}8$ m só alcança 0,20 m à frente. Com o corpo em cima do pé, qual é a maior velocidade que ele consegue parar com um passo?

<details>
<summary>Resposta 1</summary>

(0,6 × 2 + 0,3)/9,81 = 0,153 m para trás. Fica dentro, com 4,7 cm de margem. Sem o termo de giro, a margem seria de 7,8 cm.

</details>

<details>
<summary>Resposta 2</summary>

Soma de 100 N e diferença de 100 × 0,10/0,25 = 40 N. O lado positivo segura 70 N e o outro, 30 N.

</details>

<details>
<summary>Resposta 3</summary>

Vai de 3,27 para 4,905 m/s², 50% a mais. Com μ = 0,5, o tombo e o escorregão passam a empatar.

</details>

<details>
<summary>Resposta 4</summary>

Mais: 1,2/(9,81 − 3) = 0,176 m, contra 0,122 m. Com menos carga no chão, a mesma força horizontal pesa mais.

</details>

<details>
<summary>Resposta 5</summary>

v = ω × 0,20 = 3,50 × 0,20 = 0,70 m/s. Acima disso, vai precisar de dois passos ou mais.

</details>

**Material para baixar:** [Robotica-38-45.zip](/midia/robotica-38-45.zip) (siga o LEIA-ME.md) e [Derivacoes.ipynb](/midia/derivacoes.ipynb). Leitura complementar: [modelos simples de caminhada, MIT](https://underactuated.mit.edu/simple_legs.html).

**Próximo:** [P2 · Impedância e corpo inteiro](/pernas-avancado/impedancia/)
