---
title: "3.6 · Rodas Mecanum: andar de lado"
description: "Você já tentou encaixar o carro numa vaga apertada e pensou: \"era só ele andar meio metro para o lado\". Existe um robô que faz isso. Ele tem quatro rodas comuns no…"
---

Você já tentou encaixar o carro numa vaga apertada e pensou: "era só ele andar meio metro para o lado". Existe um robô que faz isso. Ele tem quatro rodas comuns no lugar de sempre, nenhuma delas vira, e mesmo assim ele desliza para a esquerda como um caranguejo de escritório.

O segredo está na borda da roda. Ela é coberta de **roletes** inclinados a 45°, que giram livres. Como quatro rodas que só giram para a frente e para trás empurram um robô para o lado?

**Antes de começar:** [Base diferencial](/robos-moveis/base-diferencial/), [Matrizes e sistemas lineares](/matematica/matrizes/) e a pseudoinversa de [Mínimos quadrados e SVD](/matematica/minimos-quadrados/).

## A força sai na diagonal

O rolete que toca o chão gira livre em torno do próprio eixo. Livre quer dizer: nessa direção de giro ele não segura nada. O único empurrão que ele transmite é **ao longo do eixo dele**, a 45° da roda.

Então cada roda, ao girar, empurra o robô na diagonal. Some quatro diagonais e veja o que sobra:

![Três vistas de cima do robô, com a força de cada roda na diagonal: para a frente, para a esquerda e girando no lugar](/midia/mecanum-forcas.png)

*Vista de cima, com a frente do robô para o alto da figura. DE e DD são as rodas dianteiras esquerda e direita; TE e TD, as traseiras. O número é o giro de cada roda, em rad/s.*

- **Para a frente:** todas giram igual. As partes laterais se cancelam aos pares e as da frente somam.
- **Para a esquerda:** duas giram para trás e duas para a frente. Agora são as partes da frente que se cancelam.
- **Girar:** um lado para a frente, o outro para trás, como na base diferencial.

Peça um movimento de cada vez e veja quais setas se cancelam.

<cena-3d nome="rodas-mecanum"></cena-3d>

## Da imagem à conta

Use os eixos de sempre: x para a frente, y para a esquerda, giro $\omega$ positivo no sentido anti-horário. O corpo tem velocidades $v_x$ e $v_y$, em m/s, e $\omega$, em rad/s. As medidas:

- $a = 0{,}16$ m: do centro ao eixo dianteiro (ou traseiro);
- $c = 0{,}15$ m: do centro à roda, para o lado;
- $r = 0{,}05$ m: raio da roda.

**Passo 1.** A velocidade, em relação ao chão, do ponto do corpo onde está a roda, em $(p_x, p_y)$, é a do corpo mais o efeito do giro:

$$
\big(v_x - \omega\,p_y,\ \ v_y + \omega\,p_x\big)
$$

**Passo 2.** Na direção do eixo do rolete, chamada $n$, não há escorregamento. A velocidade da roda nessa direção iguala a do corpo. Nas outras direções o rolete gira e deixa passar.

**Passo 3.** Faça a roda dianteira esquerda. Ela está em $(a, c)$ e o rolete que toca o chão aponta para $n = (1, -1)$, a menos de um fator comum. A roda, girando a $\omega_{DE}$, arrasta o ponto de contato a $r\,\omega_{DE}$ na direção x. Projete os dois lados em $n$:

$$
r\,\omega_{DE} = (v_x - \omega c) - (v_y + \omega a) = v_x - v_y - (a + c)\,\omega
$$

Repita para as outras três. Com $D = a + c = 0{,}31$ m:

$$
\begin{bmatrix}\omega_{DE}\\ \omega_{DD}\\ \omega_{TE}\\ \omega_{TD}\end{bmatrix}
= \frac1r
\begin{bmatrix} 1&-1&-D\\ 1&1&D\\ 1&1&-D\\ 1&-1&D \end{bmatrix}
\begin{bmatrix} v_x\\ v_y\\ \omega\end{bmatrix}
$$

**À mão:** 0,2 m/s para a esquerda. $v_y = 0{,}2$ e o resto zero. A primeira roda faz $-0{,}2/0{,}05 = -4$ rad/s, a segunda +4, a terceira +4, a quarta −4. É o desenho do meio.

## O caminho de volta, e uma sobra

Quatro rodas, três movimentos. Se você mede as quatro e quer saber o que o corpo fez, tem uma equação a mais do que precisa. A pseudoinversa dá a resposta que melhor combina as quatro, e fica assim:

$$
\begin{aligned}
v_x &= \tfrac r4(\omega_{DE} + \omega_{DD} + \omega_{TE} + \omega_{TD}) \\
v_y &= \tfrac r4(-\omega_{DE} + \omega_{DD} + \omega_{TE} - \omega_{TD}) \\
\omega &= \tfrac{r}{4D}(-\omega_{DE} + \omega_{DD} - \omega_{TE} + \omega_{TD})
\end{aligned}
$$

E a quarta combinação, dianteiras para a frente e traseiras para trás? Ela não move o corpo. As rodas só brigam entre si e raspam o chão. No papel ela nunca aparece; nos encoders, sim. Quando aparece, é sinal de que alguma roda patinou.

```python
import numpy as np
a, c, r = 0.16, 0.15, 0.05          # meia distância entre eixos, meia bitola, raio (m)
D = a + c
#              vx  vy   ω
J = np.array([[1, -1, -D],          # DE  dianteira esquerda
              [1,  1,  D],          # DD  dianteira direita
              [1,  1, -D],          # TE  traseira esquerda
              [1, -1,  D]]) / r     # TD  traseira direita

def rodas(vx, vy, w):
    return J @ [vx, vy, w]

def corpo(giros):
    v = np.linalg.pinv(J) @ giros
    conflito = giros - J @ v        # o que nenhum movimento do corpo explica
    return v, conflito

def limitar(giros, teto):
    return giros / max(1.0, np.abs(giros).max() / teto)

if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)
    print("frente  ", rodas(0.2, 0, 0))
    print("esquerda", rodas(0, 0.2, 0))
    print("girar   ", rodas(0, 0, 0.5))
    print("volta   ", corpo(np.array([-4, 4, 4, -4.])))
    print("briga   ", corpo(np.array([2, 2, -2, -2.])))
    pedido = rodas(0.4, 0.4, 1.0)
    print("pedido  ", pedido)
    print("cortado ", corpo(np.clip(pedido, -12, 12))[0])
    print("escalado", corpo(limitar(pedido, 12))[0])
```

```text
frente   [4. 4. 4. 4.]
esquerda [-4.  4.  4. -4.]
girar    [-3.1  3.1 -3.1  3.1]
volta    (array([0. , 0.2, 0. ]), array([0., 0., 0., 0.]))
briga    (array([ 0.,  0., -0.]), array([ 2.,  2., -2., -2.]))
pedido   [-6.2 22.2  9.8  6.2]
cortado  [0.273 0.273 0.589]
escalado [0.216 0.216 0.541]
```

A linha "volta" traz a velocidade do corpo e o conflito, que deu zero. Na linha "briga" é o contrário: corpo parado, conflito inteiro.

## Quando o motor não alcança

As três últimas linhas mostram um cuidado. Andar na diagonal girando pediu 22,2 rad/s da roda DD, e o motor só faz 12. O que fazer?

Cortar só essa roda muda a proporção entre andar e girar. O pedido tinha $\omega/v_x = 2{,}5$; cortado, ficou 2,16. O robô segue outra curva. Dividir as **quatro** pelo mesmo número mantém 2,5: é mais lento, mas é o caminho certo. Escolha o caminho.

## O truque de festa: girar andando reto

Uma base diferencial só anda para onde aponta. A Mecanum separa as duas coisas. Para ir sempre na mesma direção do mundo enquanto o corpo gira, basta trocar de referencial a cada passo. Com o robô no ângulo $\psi$:

$$
v_x = \cos\psi\,V_X + \operatorname{sen}\psi\,V_Y, \qquad v_y = -\operatorname{sen}\psi\,V_X + \cos\psi\,V_Y
$$

**Preveja:** no terceiro ensaio abaixo, uma única roda é 3% menor. O robô perde só velocidade, ou perde também o rumo?

```python
import numpy as np
from c36a import rodas, corpo                         # o programa anterior, salvo como c36a.py

def andar(raios=(1, 1, 1, 1), giro=0.6, T=10, h=0.01):
    """vai a 0,2 m/s na direção Y do mundo enquanto gira; raios = fator real de cada roda"""
    x = y = psi = 0.0
    traj = []
    for _ in range(round(T/h)):
        C, S = np.cos(psi), np.sin(psi)
        vx, vy = C*0.0 + S*0.2, -S*0.0 + C*0.2        # mundo -> corpo
        w = rodas(vx, vy, giro) * np.array(raios)
        (ux, uy, om), _ = corpo(w)                    # o que o corpo faz de fato
        x += h*(C*ux - S*uy); y += h*(S*ux + C*uy); psi += h*om
        traj.append((x, y, psi))
    return np.array(traj)

for nome, raios, giro in [("ideal, girando", (1,1,1,1), .6), ("ideal, sem girar", (1,1,1,1), 0),
                          ("DE 3% menor, sem girar", (.97,1,1,1), 0)]:
    x, y, psi = andar(raios, giro)[-1]
    print(f"{nome:24} x {x:+.3f}  y {y:+.3f} m  rumo {np.degrees(psi):+.1f}°")
```

```text
ideal, girando           x -0.000  y +2.000 m  rumo +343.8°
ideal, sem girar         x +0.000  y +2.000 m  rumo +0.0°
DE 3% menor, sem girar   x +0.015  y +1.984 m  rumo -2.8°
```

![Animação: o robô sobe em linha reta enquanto dá quase uma volta em torno de si, com as setas de força mudando a cada instante](/midia/mecanum-girando.gif)

Com rodas perfeitas, dois metros em linha reta e quase uma volta completa. Com uma roda 3% menor, o robô entorta quase 3° em dois metros. E olha que esse é o caso bonzinho, em que as outras três rodas dividem o erro com ela. O programa usa o ângulo real; se ele usasse um ângulo estimado só pelas rodas, o desvio se acumularia como em [Odometria e o erro que se acumula](/robos-moveis/odometria/).

## Onde isso falha

**Piso.** A conta supõe que cada roda tem um único rolete no chão e que ele não escorrega. Tapete, poeira, junta de piso e piso desnivelado (uma roda no ar) quebram a hipótese. É robô de galpão liso, não de quintal.

**Força.** O chão empurra na diagonal, e só uma parte disso vai para onde você quer. Se cada contato aguenta no máximo $\mu N$ na direção do rolete, a parte útil é $\mu N\cos 45°$. Com as quatro rodas no limite, sobra cerca de 71% da tração de uma roda comum, até para andar em frente.

**Montagem.** Vistos de cima, os roletes das quatro rodas formam um **X**. No chão, onde o contato acontece, a inclinação é espelhada, e é a do chão que entra na conta. Se você trocar as rodas de lado e formar um losango, o $D = a + c$ vira $a - c$. Neste robô são 1 cm em vez de 31: ele inverte o lateral e praticamente perde a capacidade de girar.

:::caution

Teste o sinal de cada roda com o robô suspenso antes de pô-lo no chão. Peça "esquerda" e confira: DE e TD para trás, DD e TE para a frente.

:::

## Treino rápido

1. Rodas de 5 cm. Quanto gira cada uma para andar a 0,3 m/s para a frente?
2. E para andar a 0,1 m/s para a esquerda?
3. Dianteiras a 3 rad/s e traseiras a −3 rad/s. O corpo anda?
4. Uma roda precisa de 18 rad/s e o motor só chega a 12. O que fazer?
5. Qual o preço de andar de lado, em força?

<details>

<summary>Respostas do treino</summary>

1. 0,3/0,05 = 6 rad/s, as quatro iguais.
2. DE e TD a −2 rad/s, DD e TE a +2 rad/s.
3. Não. As rodas só brigam entre si.
4. Multiplicar as quatro por 12/18. A direção continua a mesma.
5. Uns 29% a menos de tração, até para a frente.

</details>

## Exercícios

**1.** Calcule os quatro giros para andar a 0,1 m/s para a frente **e** 0,1 m/s para a esquerda. Que rodas trabalham?

<details>

<summary>Resposta 1</summary>

DE: (0,1 − 0,1)/0,05 = 0. DD: 0,2/0,05 = 4. TE: 4. TD: 0. Para andar a 45°, duas rodas puxam e as outras duas ficam paradas, com os roletes rolando.

</details>

**2.** Os encoders dizem (4, 4, 4, 0) rad/s. Qual movimento a pseudoinversa dá? Existe conflito?

<details>

<summary>Resposta 2</summary>

$v_x = 0{,}05 \times 12/4 = 0{,}15$ m/s, $v_y = 0{,}05 \times 4/4 = 0{,}05$ m/s e $\omega = 0{,}05 \times (-4)/(4 \times 0{,}31) = -0{,}161$ rad/s. O conflito é (1, 1, −1, −1). A roda parada não combina com as outras: alguma patinou ou o encoder TD morreu. A estimativa sai com cara de normal, por isso vale vigiar o conflito.

</details>

**3.** Você quer 0,5 m/s para o lado e o motor chega a 12 rad/s. Dá? E girando junto a 0,5 rad/s, qual é o maior $v_y$?

<details>

<summary>Resposta 3</summary>

Só de lado: 0,5/0,05 = 10 rad/s, dá. Girando, a roda mais exigida faz $(v_y + 0{,}31 \times 0{,}5)/0{,}05 \le 12$, então $v_y \le 0{,}6 - 0{,}155 = 0{,}445$ m/s.

</details>

**4.** Deduza a linha da roda traseira direita, em $(-a, -c)$, com rolete na direção $(1, -1)$.

<details>

<summary>Resposta 4</summary>

Velocidade no ponto: $(v_x + \omega c,\ v_y - \omega a)$. Projete em $(1, -1)$: $v_x + \omega c - v_y + \omega a = v_x - v_y + (a + c)\,\omega$. É a quarta linha da matriz.

</details>

**Próximo:** [3.7 · Pneus e dinâmica lateral](/robos-moveis/pneus/)
