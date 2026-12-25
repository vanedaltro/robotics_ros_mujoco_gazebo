---
title: "4.15 · Inércia e rotação de um corpo rígido"
description: "Pegue o celular (com capinha e sobre a cama, por favor) e jogue para cima girando em torno do lado mais curto da tela. Ele sai girando certinho e, no meio do voo, dá…"
---

Pegue o celular (com capinha e sobre a cama, por favor) e jogue para cima girando em torno do lado mais curto da tela. Ele sai girando certinho e, no meio do voo, dá uma cambalhota de lado que você não pediu. Gire em torno do lado comprido, ou como um disco, e a cambalhota some. Quem mandou o celular virar?

Ninguém empurrou. A resposta está em como a massa se espalha pelo corpo, e a mesma conta serve para drones, satélites e pernas de robô.

**Antes de começar:** [rotação e torque](/fisica/rotacao-e-torque/), [rotações em 3D](/bracos/rotacoes-3d/), [autovalores](/matematica/autovalores-e-svd/) e [simulação numérica](/fisica/simulacao-numerica/).

## Um número não basta

Em torno de um eixo só, a inércia era um número: $I=\sum m r^2$, com r a distância até o eixo. No espaço, cada eixo tem a sua distância.

Veja um halter com duas massas de 1 kg em x = +0,3 m e x = −0,3 m, sem haste. Em torno de y, cada massa está a 0,3 m do eixo:

$$
I_y=2\cdot1\cdot0{,}3^2=0{,}18\ \text{kg·m²}
$$

Em torno de z dá o mesmo. Em torno de x, as massas estão em cima do eixo e a inércia é zero. São três números, um por direção.

Agora gire o halter 45° no plano xy. Cada massa continua a 0,3 m do centro, e $0{,}3\cos45°=0{,}2121$: elas vão para (0,2121; 0,2121; 0) e (−0,2121; −0,2121; 0). O que acontece se você girar esse halter torto em torno de x? O momento angular de cada massa é $r\times(m\,\omega\times r)$. Com a identidade $a\times(b\times c)=b(a\cdot c)-c(a\cdot b)$, isso vira

$$
H=\sum m\left[(r\cdot r)\,\omega-r\,(r\cdot\omega)\right]=\underbrace{\sum m\left[(r\cdot r)\,\mathbf 1-rr^T\right]}_{I}\,\omega
$$

onde **1** é a matriz identidade. A inércia é uma matriz 3×3, chamada **tensor de inércia**: entra velocidade angular, sai momento angular. Vamos calcular os dois halteres:

```python
import numpy as np

def inercia_de_pontos(massas, posicoes):
    centro = np.average(posicoes, axis=0, weights=massas)
    I = np.zeros((3, 3))
    for m, p in zip(massas, posicoes):
        r = p - centro
        I += m * (r @ r * np.eye(3) - np.outer(r, r))
    return I

np.set_printoptions(precision=4, suppress=True)
halter = inercia_de_pontos([1, 1], np.array([[0.3, 0, 0], [-0.3, 0, 0]]))
lado = 0.3 * np.cos(np.pi / 4)
torto = inercia_de_pontos([1, 1], np.array([[lado, lado, 0], [-lado, -lado, 0]]))
print(halter)
print(torto)
```

```text
[[0.   0.   0.  ]
 [0.   0.18 0.  ]
 [0.   0.   0.18]]
[[ 0.09 -0.09  0.  ]
 [-0.09  0.09  0.  ]
 [ 0.    0.    0.18]]
```

Os números fora da diagonal são os **produtos de inércia**. Gire o halter torto em torno de x a 1 rad/s: o momento angular é a primeira coluna, (0,09; −0,09; 0). Ele **não aponta na direção do giro**. É por isso que uma roda mal balanceada sacode o eixo: o mancal precisa empurrar o tempo todo para o giro continuar no lugar.

## Todo corpo tem três eixos bem-comportados

Existem direções em que momento angular e giro ficam alinhados: $I\omega=\lambda\omega$. Você já viu essa equação, é a dos [autovetores](/matematica/autovalores-e-svd/). Como I é simétrica, sempre há três dessas direções, perpendiculares entre si. São os **eixos principais**, e os autovalores são os momentos principais.

```python
momentos, eixos = np.linalg.eigh(torto)
print("momentos principais:", momentos)
print("eixos principais nas colunas:\n", eixos)
```

```text
momentos principais: [0.   0.18 0.18]
eixos principais nas colunas:
 [[-0.7071 -0.7071  0.    ]
 [-0.7071  0.7071  0.    ]
 [-0.      0.      1.    ]]
```

O primeiro eixo é a linha das duas massas, a 45°, com inércia zero. E os momentos são os mesmos do halter alinhado: 0, 0,18 e 0,18. O corpo não era torto; torto era o jeito de colocar os eixos nele.

:::note

**Teste rápido para o seu CAD.** Os momentos principais de um corpo real são positivos e nenhum passa da soma dos outros dois. Um tensor com momentos (0,1; 0,1; 0,3) não pertence a objeto nenhum. Desconfie da unidade ou de um sinal trocado.

:::

## E se o eixo não passa pelo centro de massa?

Uma barra fina de 1 kg e 2 m, girando pelo centro, tem $I=mL^2/12=0{,}333$ kg·m². Pela ponta, o centro de massa também passa a circular, a 1 m do eixo, e isso custa mais $md^2=1$ kg·m²:

$$
I_{ponta}=I_{centro}+md^2=1{,}333\ \text{kg·m²}
$$

Para o tensor inteiro, com d indo do centro de massa até o novo ponto:

$$
I_P=I_C+m\left[(d\cdot d)\,\mathbf 1-dd^T\right]
$$

Por que não aparece termo cruzado? Porque, medidas a partir do centro de massa, as posições ponderadas pela massa somam zero. É o que "centro de massa" quer dizer.

```python
def bloco(massa, x, y, z):
    return massa / 12 * np.diag([y**2 + z**2, x**2 + z**2, x**2 + y**2])

def deslocar(I_centro, massa, d):
    d = np.array(d)
    return I_centro + massa * (d @ d * np.eye(3) - np.outer(d, d))

barra = bloco(1, 2, 0, 0)
print("no centro:", np.diag(barra))
print("na ponta: ", np.diag(deslocar(barra, 1, [1, 0, 0])))
```

```text
no centro: [0.     0.3333 0.3333]
na ponta:  [0.     1.3333 1.3333]
```

É assim que se monta a inércia de um robô inteiro: calcule cada peça no centro dela, gire para os eixos do robô com $RI R^T$, desloque para o centro de massa do conjunto e some.

![Eixos paralelos com a mesma barra de 1 kg e 2 m. Neste quadro o eixo está a 0,71 m do centro e a inércia já subiu de 0,33 para 0,84 kg·m².](/midia/a34.png)

No vídeo [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), a partir de 00:30, o eixo desliza e a inércia cresce com o quadrado da distância.

## A equação que gira tudo

No mundo, a lei é curta: o torque é a taxa de variação do momento angular. O problema é que, visto do mundo, o tensor I muda a cada instante, porque o corpo vira.

Nos eixos do corpo, I é constante, mas os próprios eixos giram. Um vetor parado no corpo já se move no mundo com velocidade ω × (vetor). Então a derivada de H ganha essa parcela:

$$
I\dot\omega+\omega\times(I\omega)=\tau
$$

É a **equação de Euler**. O termo $\omega\times(I\omega)$ é o famoso termo giroscópico.

Conta à mão, com I diagonal (0,02; 0,03; 0,04) kg·m², ω = (1, 2, 3) rad/s e nenhum torque:

1. $H=I\omega=(0{,}02;\ 0{,}06;\ 0{,}12)$ kg·m²/s.
2. $\omega\times H=(2\cdot0{,}12-3\cdot0{,}06;\ 3\cdot0{,}02-1\cdot0{,}12;\ 1\cdot0{,}06-2\cdot0{,}02)=(0{,}06;\ -0{,}06;\ 0{,}02)$ N·m.
3. $\dot\omega=-(0{,}06/0{,}02;\ -0{,}06/0{,}03;\ 0{,}02/0{,}04)=(-3;\ 2;\ -0{,}5)$ rad/s².

Torque zero e a velocidade angular muda mesmo assim! De onde vem a energia? De lugar nenhum. A potência do termo giroscópico é $\omega\cdot(\omega\times H)=0{,}06-0{,}12+0{,}06=0$, porque o produto vetorial é perpendicular a ω. Ele muda a direção do giro sem gastar nada.

Bora simular e fiscalizar duas coisas que não podem mudar, a energia e o tamanho de H:

```python
from scipy.integrate import solve_ivp

I = np.diag([0.02, 0.03, 0.04])

def rotacao_livre(t, omega):
    H = I @ omega
    return np.linalg.solve(I, -np.cross(omega, H))

def simular(omega_inicial, duracao=20):
    tempos = np.linspace(0, duracao, 2001)
    return solve_ivp(rotacao_livre, [0, duracao], omega_inicial, t_eval=tempos, rtol=1e-10, atol=1e-12).y

omega = simular([1, 2, 3], 8)
H = I @ omega
energia = 0.5 * np.sum(omega * H, axis=0)
print("aceleração inicial:", rotacao_livre(0, np.array([1, 2, 3])))
print("energia:", energia[0], "variação:", np.ptp(energia) < 1e-8)
print("|H|:", np.linalg.norm(H[:, 0]).round(5), "variação:", np.ptp(np.linalg.norm(H, axis=0)) < 1e-8)
```

```text
aceleração inicial: [-3.   2.  -0.5]
energia: 0.25 variação: True
|H|: 0.13565 variação: True
```

Os `True` dizem que a variação ficou abaixo de 10⁻⁸. Os componentes de H no corpo mudam, mas a seta H fica parada no mundo. Quem dança em volta dela é o corpo. Essa dança se chama **precessão**.

![O momento angular fica fixo no espaço e o eixo do corpo gira ao redor dele. A numeração na imagem é de uma edição anterior.](/midia/b40.png)

![Precessão de um corpo inclinado a 50,3°: o eixo do corpo desenha um cone em torno do momento angular.](/midia/a35.png)

As duas cenas se movem em [Robótica em Manim](/midia/robotica-manim.mp4), em 15:36, e em [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), em 00:45. Elas usam um corpo simétrico, com dois momentos iguais, e por isso o cone é tão regular. Se o giro coincide com o eixo de simetria, o cone fecha e não há precessão.

## A cambalhota do celular

Agora sim. Gire o corpo quase exatamente em torno de cada eixo principal, a 3 rad/s, com um empurrãozinho de 0,01 rad/s nos outros dois:

```python
for eixo in range(3):
    omega_inicial = np.full(3, 0.01)
    omega_inicial[eixo] = 3
    principal = simular(omega_inicial)[eixo]
    print("eixo", eixo + 1, "de", principal.min().round(2), "a", principal.max().round(2), "rad/s")
```

```text
eixo 1 de 3.0 a 3.0 rad/s
eixo 2 de -3.0 a 3.0 rad/s
eixo 3 de 3.0 a 3.0 rad/s
```

Em torno do eixo de menor inércia, tranquilo. Do de maior, tranquilo. Em torno do eixo **do meio**, a velocidade vai de +3 a −3 rad/s: o corpo virou de cabeça para baixo sozinho.

![Velocidade angular no corpo nos três ensaios. No painel do meio, o giro inverte em torno de 7,4 s, 20,5 s e 33,6 s.](/midia/dzhanibekov.png)

Escolha o eixo e espere:

<cena-3d nome="cambalhota"></cena-3d>

Isso é o **efeito Dzhanibekov**, que o cosmonauta Vladimir Dzhanibekov viu em uma porca-borboleta girando em órbita, nos anos 1980. Também é chamado de teorema da raquete de tênis.

Por que justo o do meio? Escreva a equação de Euler por componentes, com $\omega_2=\Omega$ grande e os outros dois pequenos:

$$
\dot\omega_1=\frac{I_2-I_3}{I_1}\,\Omega\,\omega_3,\qquad \dot\omega_3=\frac{I_1-I_2}{I_3}\,\Omega\,\omega_1
$$

Derive a primeira e substitua a segunda:

$$
\ddot\omega_1=\underbrace{\frac{(I_2-I_3)(I_1-I_2)}{I_1I_3}\Omega^2}_{\sigma^2}\ \omega_1
$$

Se $I_1<I_2<I_3$, os dois parênteses são negativos e o produto é positivo. O desvio alimenta a si mesmo e cresce como [exponencial](/matematica/exponencial-e-taylor/). Com os nossos números, σ = 1,06 por segundo: o empurrãozinho dobra a cada 0,65 s. Para o eixo menor ou o maior, os parênteses têm sinais opostos, a conta fica negativa e o desvio só oscila, como uma [mola](/fisica/rampa-atrito-e-mola/).

A energia e |H| continuam constantes durante a cambalhota inteira. Nenhuma lei foi quebrada, só a sua intuição.

## Medir de cima do carrossel

Um acelerômetro preso em um robô que gira está dentro de um carrossel. Seja o a origem móvel e r a posição do ponto medida nos eixos que giram. No mundo:

$$
p=o+Rr
$$

Derive uma vez, lembrando que $\dot R r$ é $\omega\times Rr$:

$$
\dot p=\dot o+\omega\times Rr+R\dot r
$$

Derive de novo. Os dois últimos termos têm coisas que giram, e cada um solta mais um ω ×:

$$
\ddot p=\ddot o+\dot\omega\times Rr+\omega\times(\omega\times Rr)+2\,\omega\times R\dot r+R\ddot r
$$

O 2 aparece porque a mesma parcela vem de dois lugares: a posição relativa muda **e** os eixos que medem a velocidade giram. Passe os termos extras para o outro lado e eles viram acelerações aparentes para quem está no carrossel:

* **Euler**, $-\dot\omega\times r$: aparece quando o giro acelera;
* **centrífuga**, $-\omega\times(\omega\times r)$: aponta para fora;
* **Coriolis**, $-2\,\omega\times\dot r$: empurra de lado quem se move.

Com 2 rad/s em torno de z, um ponto a 0,3 m do eixo andando para fora a 0,4 m/s:

```python
omega = np.array([0, 0, 2.0])
posicao = np.array([0.3, 0, 0])
velocidade_relativa = np.array([0.4, 0, 0])
print("centrífuga:", -np.cross(omega, np.cross(omega, posicao)))
print("Coriolis:  ", -2 * np.cross(omega, velocidade_relativa))
```

```text
centrífuga: [ 1.2 -0.  -0. ]
Coriolis:   [-0.  -1.6 -0. ]
```

São 1,2 m/s² para fora e 1,6 m/s² para a direita, para quem está no carrossel. Um [acelerômetro](/estimacao/imu/) preso longe do eixo mede 1,2 m/s² no sentido contrário, para dentro: é a aceleração que o mantém na curva. Coriolis só aparece se ele se mover em relação ao robô. O filtro que não souber disso vai achar que o robô inclinou.

## Mude e preveja

No laço dos três eixos, troque o empurrão de 0,01 por 0,0001 rad/s. O eixo do meio fica estável? A cambalhota vem antes ou depois?

<details>
<summary>O que aparece</summary>

Continua instável. A primeira virada só atrasa, de 7,4 s para 11,7 s. Dividir o desvio por 100 compra $\ln(100)/1{,}06\approx4{,}3$ s, que é a diferença.

</details>

## Onde isso falha

O corpo rígido não dissipa nada. Combustível balançando, cabos e antenas flexíveis gastam energia por dentro, enquanto |H| continua constante. Aí o corpo procura girar em torno do eixo de **maior** inércia, e até o eixo de menor inércia, que aqui parecia tranquilo, acaba perdendo a estabilidade.

## Treino rápido

1. Massa de 1 kg a 0,5 m do eixo. Qual a inércia?
2. Barra de 1 kg com 0,333 kg·m² no centro. E em um eixo a 0,5 m dali?
3. Momentos principais 1, 2 e 4. Esse corpo existe?
4. Em torno de qual eixo o corpo dá a cambalhota?
5. Quanta potência gasta o termo giroscópico?

<details>

<summary>Respostas do treino</summary>

1. 0,25 kg·m².
2. 0,333 + 0,25 = 0,583 kg·m².
3. Não. 4 passa de 1 + 2.
4. O de inércia intermediária.
5. Nenhuma.

</details>

## Exercícios

**1.** Quatro motores de 0,05 kg ficam nas pontas dos braços de um drone em (±0,2; 0; 0) e (0; ±0,2; 0). Qual a inércia deles em torno de z e em torno de x?

<details>
<summary>Resposta 1</summary>

Em z, os quatro estão a 0,2 m: $4\cdot0{,}05\cdot0{,}04=0{,}008$ kg·m². Em x, só os dois do eixo y contam: $2\cdot0{,}05\cdot0{,}04=0{,}004$ kg·m².

</details>

**2.** Um celular é um bloco de 0,2 kg com 16 × 8 × 0,8 cm. Calcule os três momentos e diga em torno de qual eixo ele dá a cambalhota.

<details>
<summary>Resposta 2</summary>

Lado comprido (x): 1,08 × 10⁻⁴ kg·m². Lado curto da tela (y): 4,28 × 10⁻⁴. Perpendicular à tela (z): 5,33 × 10⁻⁴. O do meio é y, o lado curto da tela, como na abertura do capítulo.

</details>

**3.** Mostre que, girando exatamente em torno de um eixo principal, sem torque, a velocidade angular não muda.

<details>
<summary>Resposta 3</summary>

Nesse caso $I\omega=\lambda\omega$, e $\omega\times\lambda\omega=0$. Sobra $I\dot\omega=0$. Vale até para o eixo do meio, desde que o alinhamento seja perfeito. Na vida real nunca é.

</details>

**4.** Qual torque mantém o halter torto girando a 10 rad/s em torno de x, sem deixar o eixo escapar?

<details>
<summary>Resposta 4</summary>

$H=(0{,}9;\ -0{,}9;\ 0)$ kg·m²/s e $\tau=\omega\times H=(0;\ 0;\ -9)$ N·m, medidos no corpo. No mundo esse torque gira junto com o halter e é sentido como vibração no mancal. Ele cresce com ω².

</details>

**5.** Alguém entregou os momentos principais (0,02; 0,03; 0,06). Você aceita?

<details>
<summary>Resposta 5</summary>

Não. 0,06 é maior que 0,02 + 0,03. Como cada momento soma os quadrados de duas coordenadas, dois deles somados sempre alcançam o terceiro.

</details>

**Próximo:** [4.16 · Trajetórias suaves: Bézier, splines e jerk](/bracos/trajetorias/)
