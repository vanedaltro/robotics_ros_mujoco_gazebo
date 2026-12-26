---
title: "1.3 · Triângulos, ângulos e o círculo"
description: "O robô está apontado 30° para a esquerda e anda a 2 m/s. Quanto ele avança para a frente e quanto escapa para o lado?"
---

O robô está apontado 30° para a esquerda e anda a 2 m/s. Quanto ele avança para a frente e quanto escapa para o lado?

Dividir ao meio não funciona, e somar as duas partes também não dá 2. A resposta é 1,73 m/s para a frente e 1 m/s para o lado, e ela sai de um triângulo. Seno e cosseno são só isso: a parte vertical e a parte horizontal de uma seta. O resto deste capítulo é tirar o mistério desses dois nomes.

**Antes de começar:** frações, raízes e isolar variáveis, de [Números, unidades e álgebra](/matematica/numeros-e-algebra/), e leitura de gráficos, de [Funções e gráficos](/matematica/funcoes-e-graficos/).

## Pitágoras, em quatro triângulos

Um triângulo com um canto de 90° é retângulo. O lado oposto a esse canto é a **hipotenusa**, sempre o maior. Os outros dois são os **catetos**. Com catetos $a$ e $b$ e hipotenusa $c$:

$$
a^2+b^2=c^2.
$$

Por quê? Monte um quadrado de lado $a+b$ com quatro cópias do triângulo nos cantos. No meio sobra um quadrado inclinado de lado $c$. Agora compare as áreas:

$$
(a+b)^2=4\cdot\frac{ab}{2}+c^2\quad\Longrightarrow\quad a^2+2ab+b^2=2ab+c^2.
$$

O $2ab$ sai dos dois lados e fica o teorema. Com catetos 3 e 4, $c=\sqrt{9+16}=5$. Um robô que anda 3 m para a frente e 4 m para o lado termina a 5 m de onde saiu.

<cena-3d nome="quatro-triangulos"></cena-3d>

## Seno, cosseno e tangente

Amplie o triângulo 3-4-5 para 6-8-10. Os lados dobraram, os ângulos não mudaram, e a divisão $3/5$ continua igual a $6/10$. Triângulos com os mesmos ângulos são **semelhantes**, e as razões entre os lados dependem só do ângulo. Como elas são úteis demais, ganharam nome:

$$
\cos\theta=\frac{\text{cateto junto ao ângulo}}{\text{hipotenusa}},\qquad
\operatorname{sen}\theta=\frac{\text{cateto em frente}}{\text{hipotenusa}},\qquad
\tan\theta=\frac{\text{em frente}}{\text{junto}}=\frac{\operatorname{sen}\theta}{\cos\theta}.
$$

A letra $\theta$ (teta) é o nome habitual de um ângulo. No triângulo 3-4-5, para o ângulo ao lado do cateto 3, temos $\cos\theta=0{,}6$, $\operatorname{sen}\theta=0{,}8$ e $\tan\theta=4/3$.

No código, a função seno se chama `sin`. Nas equações deste livro você pode encontrar $\operatorname{sen}$ ou $\sin$. É sempre a mesma função, com passaporte diferente.

Três ângulos merecem ser lembrados. O de 45° vem de um quadrado cortado na diagonal: catetos 1 e 1, hipotenusa $\sqrt2$. Os de 30° e 60° vêm de um triângulo de lados iguais a 2 cortado ao meio: catetos 1 e $\sqrt3$, hipotenusa 2.

| $\theta$ | $\operatorname{sen}\theta$ | $\cos\theta$ | $\tan\theta$ |
|---:|---:|---:|---:|
| 0° | 0 | 1 | 0 |
| 30° | 1/2 | $\sqrt3/2\approx0{,}866$ | 0,577 |
| 45° | $\sqrt2/2\approx0{,}707$ | 0,707 | 1 |
| 60° | 0,866 | 1/2 | 1,732 |
| 90° | 1 | 0 | não existe |

Em 90° a tangente dividiria por zero. Guarde isso, porque vai morder daqui a pouco.

## De volta ao robô torto

A velocidade de 2 m/s é a hipotenusa. A parte para a frente fica junto do ângulo e a parte lateral fica em frente:

$$
v_x=2\cos30°=1{,}73\ \text{m/s},\qquad v_y=2\operatorname{sen}30°=1\ \text{m/s}.
$$

Confira com Pitágoras: $1{,}73^2+1^2\approx3+1=4=2^2$. Os pedaços não somam 2 porque andam em direções diferentes.

![A seta da velocidade e suas sombras nos dois eixos. A numeração na imagem é de uma edição anterior.](/midia/b02.png)

No filme, [as componentes aparecem aos 24 segundos](/midia/robotica-manim.mp4).

## Radianos: medir o ângulo com a própria roda

Uma roda de 10 cm girou. Quanto ela andou? Com graus você precisa de um fator de conversão. Com radianos, não.

Pegue um barbante do tamanho do raio e deite sobre a borda. O ângulo que ele cobre é 1 **radiano**, uns 57,3°. O ângulo em radianos é, por definição, comprimento do arco dividido pelo raio:

$$
\theta=\frac sr\quad\Longrightarrow\quad s=r\theta.
$$

A volta completa tem arco $2\pi r$, então vale $2\pi$ rad. Daí $180°=\pi$ rad e

$$
\theta_{\rm rad}=\theta_{\rm graus}\times\frac{\pi}{180}.
$$

Com 30°, dá $30\times\pi/180=\pi/6\approx0{,}524$ rad. Para voltar, use a fração virada: $\pi/6\times180/\pi=30°$.

Metro dividido por metro não sobra unidade. Por isso "rad" some nas contas, e $r\omega$ com $\omega$ em rad/s dá m/s direto.

![Em uma volta, a roda deixa no chão um arco do tamanho do próprio contorno. A numeração na imagem é de uma edição anterior.](/midia/roda.png)

```python
import math

def avanco(raio_m, voltas):
    angulo_rad = 2 * math.pi * voltas
    return raio_m * angulo_rad

print(round(avanco(0.10, 1), 4))
print(round(avanco(0.10, 0.5), 4))
print(round(avanco(0.10, -0.5), 4))
```

```text
0.6283
0.3142
-0.3142
```

Meia volta avança $\pi/10\approx0{,}314$ m. Meia volta para trás recua o mesmo tanto. [A animação da roda](/midia/robotica-manim.mp4) está no começo do filme, e a dedução em SymPy está no caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb).

:::caution

`math.sin`, `np.cos` e companhia esperam **radianos**. `math.sin(30)` não é 0,5: é o seno de 30 radianos, quase cinco voltas, e vale −0,988.

:::

## O círculo de raio 1

Triângulo só alcança ângulos entre 0° e 90°. Robô gira mais do que isso. A saída é desenhar um círculo de raio 1 e soltar um ponto nele. Partindo da direita e girando no sentido anti-horário, o ponto está em

$$
(\cos\theta,\ \operatorname{sen}\theta).
$$

Cosseno é a sombra no eixo horizontal, seno é a sombra no vertical. Funciona para qualquer ângulo, e os sinais vêm de graça: à esquerda o cosseno é negativo, embaixo o seno é negativo.

![À esquerda, seno e cosseno como sombras de um ponto no círculo de raio 1. À direita, os mesmos valores ao longo de uma volta.](/midia/mat-circulo.png)

Arraste o ângulo e olhe a mesma volta de três lados diferentes.

<cena-3d nome="circulo-gera-seno"></cena-3d>

Três fatos saem direto do desenho. Pitágoras no triângulo de hipotenusa 1 dá

$$
\operatorname{sen}^2\theta+\cos^2\theta=1.
$$

Refletir o ponto para baixo troca o sinal do seno e não mexe no cosseno: $\operatorname{sen}(-\theta)=-\operatorname{sen}\theta$ e $\cos(-\theta)=\cos\theta$. E uma volta completa não muda nada: $\theta$ e $\theta+2\pi$ são a mesma direção.

Essa última parece inofensiva. Um robô em 179° que quer ir a −179° está a 2° do alvo. Se o programa só subtrair, encontra −358° e manda dar quase uma volta inteira para o lado errado. O conserto usa a própria frase de cima: some uma volta e nada muda. $-358°+360°=2°$, e o robô gira só dois graus.

<cena-3d nome="menor-giro"></cena-3d>

## Voltar do ponto para o ângulo

Você conhece as componentes e quer o ângulo. A tangente é $y/x$, e a função que a desfaz é o arco tangente. Só que a divisão esquece os sinais: $(-1)/(-1)$ e $1/1$ dão 1, e um ponto está exatamente do lado oposto do outro. Em 90°, ainda há a divisão por zero.

`atan2(y, x)` recebe as duas componentes separadas e acerta o quadrante. Repare que o $y$ vem **primeiro**.

```python
import math

velocidade = 2.0
rumo = math.radians(30)
vx = velocidade * math.cos(rumo)
vy = velocidade * math.sin(rumo)
print("componentes:", round(vx, 4), round(vy, 4))
print("módulo:", round(math.hypot(vx, vy), 4))

for x, y in [(1, 1), (-1, 1), (-1, -1)]:
    errado = math.degrees(math.atan(y / x))
    certo = math.degrees(math.atan2(y, x))
    print((x, y), "atan:", round(errado), "atan2:", round(certo))
```

```text
componentes: 1.7321 1.0
módulo: 2.0
(1, 1) atan: 45 atan2: 45
(-1, 1) atan: -45 atan2: 135
(-1, -1) atan: 45 atan2: -135
```

Com `atan` puro, um alvo atrás do robô vira um alvo na frente. Ele parte animado na direção oposta.

**Mude e preveja.** Troque o rumo para 120°. Antes de rodar, diga os sinais de `vx` e `vy`. Depois teste `math.atan2(1, 0)`: que ângulo sai e por que `atan(1 / 0)` nem roda?

<details>

<summary>O que aconteceu aqui</summary>

`vx` negativo e `vy` positivo: sai −1,0 e +1,73 m/s. O robô anda para trás e para a esquerda.

`atan2(1, 0)` dá 90°. Já `1 / 0` quebra antes de o `atan` ser chamado: não existe número para dividir. O `atan2` recebe os dois lados separados e não precisa da divisão.

</details>

## Quando o triângulo não tem canto reto

Um braço tem dois elos, um de 3 e outro de 4. A mão está à distância $d$ do ombro. Qual o ângulo do cotovelo? Aqui não há 90° garantido, e Pitágoras ganha um termo de correção. É a **lei dos cossenos**:

$$
d^2=a^2+b^2-2ab\cos\gamma,
$$

em que $\gamma$ (gama) é o ângulo entre os lados $a$ e $b$.

Teste com os elos de 3 e 4, em três posturas que dá para conferir no olho:

| Cotovelo $\gamma$ | $9+16-24\cos\gamma$ | $d$ |
|---|---:|---:|
| 180°, esticado | $25+24=49$ | 7, a soma dos elos |
| 90° | $25-0=25$ | 5, o velho Pitágoras |
| 0°, dobrado sobre si | $25-24=1$ | 1, a diferença dos elos |

A correção é isso: abrir o cotovelo aumenta a distância, fechar diminui.

De onde vem a fórmula? (Na primeira leitura, pode pular até o código.) Ponha o cotovelo na origem e o lado $a$ deitado sobre o eixo horizontal. A ponta de $a$ está em $(a,0)$ e a ponta de $b$ em $(b\cos\gamma,\ b\operatorname{sen}\gamma)$. A distância entre elas, por Pitágoras:

$$
\begin{aligned}
d^2&=(a-b\cos\gamma)^2+(b\operatorname{sen}\gamma)^2\\
&=a^2-2ab\cos\gamma+b^2\cos^2\gamma+b^2\operatorname{sen}^2\gamma\\
&=a^2+b^2-2ab\cos\gamma.
\end{aligned}
$$

Com $\gamma=90°$ o cosseno é zero e volta Pitágoras. Isolando o cosseno, a gente encontra o cotovelo:

```python
import math

def angulo_do_cotovelo(l1, l2, distancia):
    cosseno = (l1**2 + l2**2 - distancia**2) / (2 * l1 * l2)
    return math.degrees(math.acos(cosseno))

print(round(angulo_do_cotovelo(3, 4, 5), 2))
print(round(angulo_do_cotovelo(0.3, 0.3, 0.3), 2))
print(round(angulo_do_cotovelo(0.3, 0.3, 0.6), 2))
```

```text
90.0
60.0
180.0
```

Ângulo de 180° é braço esticado. Peça uma distância maior que a soma dos elos e o módulo do cosseno passa de 1: `acos` acusa erro de domínio. É o jeito da matemática dizer que o braço não alcança. Esse cálculo é o coração de [Cinemática inversa: dois cotovelos](/bracos/cinematica-inversa/).

## Somar ângulos

O segundo elo de um braço gira por cima do primeiro. Então aparece $\cos(\alpha+\beta)$, que **não** é $\cos\alpha+\cos\beta$. As fórmulas corretas são

$$
\cos(\alpha+\beta)=\cos\alpha\cos\beta-\operatorname{sen}\alpha\operatorname{sen}\beta,
$$

$$
\operatorname{sen}(\alpha+\beta)=\operatorname{sen}\alpha\cos\beta+\cos\alpha\operatorname{sen}\beta.
$$

Teste com 30° e 60°: $0{,}866\times0{,}5-0{,}5\times0{,}866=0$, que é mesmo o cosseno de 90°. Não precisa decorar agora. Em [Matrizes e sistemas lineares](/matematica/matrizes/) elas saem sozinhas de duas rotações seguidas.

## Quando o ângulo é o tempo

Faça o ponto do círculo girar sem parar e anote só a altura. O desenho é a onda à direita da figura.

Uma junta balança 0,2 rad para cada lado, 2 vezes por segundo. Cada balanço completo é uma volta do ponto no círculo, e uma volta são $2\pi$ rad. Duas voltas por segundo dão $4\pi\approx12{,}6$ rad/s. Então o ângulo da junta é

$$
y(t)=0{,}2\operatorname{sen}(12{,}6\,t).
$$

Quase toda vibração de robô começa a ser descrita assim. Com letras:

$$
y(t)=A\operatorname{sen}(\omega t+\varphi).
$$

| Letra | Nome | Na junta |
|---|---|---|
| $A$ | **amplitude**, o quanto vai para cada lado | 0,2 rad |
| $f$ | frequência, balanços por segundo | 2 Hz |
| $T=1/f$ | período, o tempo de um balanço | 0,5 s |
| $\omega=2\pi f$ (ômega) | frequência angular | 12,6 rad/s |
| $\varphi$ (fi) | fase, o ponto de partida no círculo | 0 |

Juntando as duas do meio, $T=2\pi/\omega$.

## Onde isso falha

`acos` e `asin` ficam nervosos perto das pontas. Uma conta que deveria dar 1 pode sair 1,0000000000000002 por arredondamento, e o programa para. Limitar o valor entre −1 e 1 resolve o arredondamento, mas também esconde um alvo realmente fora de alcance. Verifique o alcance antes e só então limite.

## Treino rápido

1. Catetos 6 e 8. Hipotenusa?
2. Hipotenusa 13 e um cateto 5. O outro cateto?
3. 90° em radianos.
4. $\pi/6$ rad em graus.
5. Um arco de 0,5 m numa roda de raio 0,25 m. Ângulo em radianos?
6. Uma força de 10 N a 60° do chão. Componentes?
7. Em que quadrante está um ângulo com cosseno negativo e seno positivo?
8. $\operatorname{sen}\theta=0{,}6$, com $\theta$ entre 0° e 90°. $\cos\theta$?
9. Período de $\operatorname{sen}(10t)$.
10. Qual a menor correção para ir de 170° a −170°?

<details>
<summary>Respostas do treino</summary>

1. 10
2. $\sqrt{169-25}=12$
3. $\pi/2\approx1{,}571$
4. 30°
5. 2 rad
6. 5 N na horizontal e 8,66 N na vertical
7. No segundo, entre 90° e 180°
8. $\sqrt{1-0{,}36}=0{,}8$
9. $2\pi/10\approx0{,}628$ s
10. +20°, passando por 180°

</details>

## Exercícios

**1.** Um robô vai de $(0,0)$ até $(\sqrt3,\,1)$ metros. Qual a distância e para que ângulo ele deve apontar?

<details>
<summary>Resposta 1</summary>

Distância $\sqrt{3+1}=2$ m. Ângulo `atan2(1, sqrt(3))`, que é 30°. Confira de volta: $2\cos30°=\sqrt3$ e $2\operatorname{sen}30°=1$.

</details>

**2.** Uma roda de 10 cm de raio dá meia volta com o robô apontado para 30°. Quanto ele se desloca em $x$ e em $y$?

<details>
<summary>Resposta 2</summary>

O avanço é 0,31416 m. Em $x$, $0{,}31416\times0{,}86603=0{,}27207$ m. Em $y$, $0{,}31416\times0{,}5=0{,}15708$ m. A soma dos quadrados devolve $0{,}31416^2$.

</details>

**3.** A que distância está o alvo de uma câmera a 1,5 m de altura, inclinada 30° para baixo, mirando o chão?

<details>
<summary>Resposta 3</summary>

A altura é o cateto em frente ao ângulo de 30°. A distância no chão é $1{,}5/\tan30°\approx2{,}60$ m. Com 5° em vez de 30°, seriam 17,1 m: perto da horizontal, um erro pequeno no ângulo vira um erro enorme no chão.

</details>

**4.** Escreva `menor_diferenca(alvo, atual)`, em radianos, que devolva um valor entre $-\pi$ e $\pi$.

<details>
<summary>Resposta 4</summary>

`d = alvo - atual` e `return math.atan2(math.sin(d), math.cos(d))`. O seno e o cosseno ignoram voltas inteiras, e o `atan2` devolve o ângulo mais curto. De 170° para −170° sai +20°.

</details>

**5.** Um braço tem dois elos de 0,3 m. A mão está em $(0{,}3,\ 0{,}3)$ m, com o ombro na origem. Qual o ângulo interno do cotovelo?

<details>
<summary>Resposta 5</summary>

$d^2=0{,}09+0{,}09=0{,}18$. O cosseno é $(0{,}18-0{,}18)/0{,}18=0$ e o ângulo é 90°. Os dois elos formam os lados de um quadrado.

</details>

**6.** Encontre $\cos75°$ sem calculadora de cossenos, usando $75=45+30$.

<details>
<summary>Resposta 6</summary>

$0{,}7071\times0{,}8660-0{,}7071\times0{,}5\approx0{,}2588$. Somar $\cos45°+\cos30°$ daria 1,57, impossível para um cosseno.

</details>

**Próximo:** [1.4 · Vetores](/matematica/vetores/)
