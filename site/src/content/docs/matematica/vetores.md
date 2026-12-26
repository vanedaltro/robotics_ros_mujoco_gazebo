---
title: "1.4 · Vetores"
description: "Duas pessoas empurram a mesma caixa. Uma faz 3 N para a frente, a outra faz 4 N para o lado. Quanto a caixa sente?"
---

Duas pessoas empurram a mesma caixa. Uma faz 3 N para a frente, a outra faz 4 N para o lado. Quanto a caixa sente?

Se você respondeu 7 N, está em boa companhia, mas a caixa discorda. Ela sente 5 N, numa direção que nenhuma das duas escolheu. Forças têm tamanho **e** direção, e números assim não se somam como preço de supermercado. Eles se chamam vetores.

**Antes de começar:** Pitágoras, seno, cosseno e `atan2`, de [Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/).

## Uma seta e uma lista de números

Um **vetor** pode ser visto de dois jeitos. Desenhado, é uma seta: o comprimento diz o tamanho e a ponta diz para onde. Escrito, é uma lista: quanto vale em cada eixo. Para as duas forças, com $x$ para a frente e $y$ para a esquerda,

$$
\mathbf F_1=(3,\,0)\ \text{N},\qquad \mathbf F_2=(0,\,4)\ \text{N}.
$$

O negrito avisa que é vetor. Um número comum, como a massa, é um **escalar**. Para quem programa, vetor é um array em que cada posição tem significado. Por enquanto, todas têm a mesma unidade; no fim do capítulo aparece um caso em que não têm.

Somar é somar posição com posição:

$$
\mathbf F=\mathbf F_1+\mathbf F_2=(3+0,\ 0+4)=(3,\,4)\ \text{N}.
$$

No desenho, encoste o começo da segunda seta na ponta da primeira. A soma vai do início ao fim. Aí aparece um triângulo de catetos 3 e 4, e o tamanho da soma, chamado **módulo** ou **norma**, sai de Pitágoras:

$$
\lVert\mathbf F\rVert=\sqrt{3^2+4^2}=5\ \text{N}.
$$

![As componentes horizontal e vertical formam os catetos, e a resultante é a diagonal.](/midia/vetores.png)

[Veja a soma acontecendo em 9 segundos](/midia/vetores.mp4). O código da animação e do laboratório está em [Fundamentos.zip](/midia/fundamentos.zip).

Multiplicar por um escalar estica a seta: $2\mathbf F=(6,8)$ tem módulo 10. Multiplicar por $-1$ inverte o sentido. Subtrair é somar o oposto, e tem uma leitura muito usada: $\mathbf b-\mathbf a$ é a seta que sai do ponto $\mathbf a$ e chega ao ponto $\mathbf b$. "Alvo menos posição" é o vetor que o robô precisa percorrer.

## Só a direção, por favor

Às vezes você quer saber para onde, sem se importar com quanto. Divida o vetor pelo próprio módulo:

$$
\hat{\mathbf F}=\frac{\mathbf F}{\lVert\mathbf F\rVert}=\left(\frac35,\ \frac45\right)=(0{,}6,\ 0{,}8).
$$

O resultado é um **vetor unitário**: tem módulo 1 e a mesma direção. O chapéu marca isso. As componentes de um unitário no plano são o cosseno e o seno do ângulo, por isso a resultante aponta para $\operatorname{atan2}(0{,}8,\ 0{,}6)\approx53{,}1°$.

O vetor $(0,0)$ não tem direção, e tentar normalizá-lo é dividir por zero. Robô parado em cima do alvo costuma descobrir isso em produção.

```python
import numpy as np

forca = np.array([3.0, 0.0]) + np.array([0.0, 4.0])
modulo = np.linalg.norm(forca)
direcao = forca / modulo
angulo = np.degrees(np.arctan2(forca[1], forca[0]))

print("resultante:", forca, "módulo:", modulo)
print("direção:", direcao, "ângulo:", round(angulo, 1))
```

```text
resultante: [3. 4.] módulo: 5.0
direção: [0.6 0.8] ângulo: 53.1
```

Cuidado com listas comuns: `[3, 0] + [0, 4]` em Python dá `[3, 0, 0, 4]`. Use `np.array`.

## Quanto disso vai na direção que me interessa?

A roda só rola para a frente. Se ela está virada 30°, quanto daquela força de 5 N ajuda a andar? É a sombra da força sobre a linha da roda, e o **produto escalar** calcula essa sombra.

Comece por um caso em que dá para ver a resposta. A força é $(3,4)$ e a direção é $(1,0)$, reto para a frente. A sombra ali só pode ser 3. A conta que acha isso multiplica componente com componente e soma: $3\times1+4\times0=3$. Com letras:

$$
\mathbf a\cdot\mathbf b=a_xb_x+a_yb_y.
$$

Entram dois vetores, sai um número. E esse número tem um significado geométrico:

$$
\mathbf a\cdot\mathbf b=\lVert\mathbf a\rVert\,\lVert\mathbf b\rVert\cos\theta,
$$

em que $\theta$ é o ângulo entre os dois. Por que as duas contas dão o mesmo? (Na primeira leitura, pode pular até a tabela.) Escreva cada vetor com seu ângulo, $\mathbf a=a(\cos\alpha,\operatorname{sen}\alpha)$ e $\mathbf b=b(\cos\beta,\operatorname{sen}\beta)$. A soma dos produtos fica

$$
ab(\cos\alpha\cos\beta+\operatorname{sen}\alpha\operatorname{sen}\beta)=ab\cos(\alpha-\beta),
$$

e a última igualdade é a fórmula do cosseno da soma, com $-\beta$ no lugar de $\beta$.

O sinal conta uma história:

| Produto escalar | Os vetores | Exemplo |
|---|---|---|
| positivo | apontam mais ou menos para o mesmo lado: menos de 90° entre eles | força que acelera |
| zero | são perpendiculares | força que não ajuda nem atrapalha |
| negativo | um puxa contra o outro: mais de 90° entre eles | freio |

### Projetar e ver o que sobra

Se $\hat{\mathbf u}$ é unitário, a parte de $\mathbf F$ na direção dele é $\mathbf F\cdot\hat{\mathbf u}$. Para a roda a 30°, $\hat{\mathbf u}=(0{,}866,\ 0{,}5)$:

$$
\mathbf F\cdot\hat{\mathbf u}=3\times0{,}866+4\times0{,}5=4{,}598\ \text{N}.
$$

O que sobra é a força lateral, que a roda precisa segurar sem escorregar:

$$
\mathbf F_\perp=\mathbf F-(\mathbf F\cdot\hat{\mathbf u})\,\hat{\mathbf u}.
$$

Em números: $(3,\,4)-4{,}598\times(0{,}866,\ 0{,}5)=(3-3{,}982,\ 4-2{,}299)=(-0{,}982,\ 1{,}701)$ N, com tamanho 1,96 N. Confira por Pitágoras: $4{,}598^2+1{,}964^2\approx25$, o quadrado dos 5 N.

```python
import numpy as np

forca = np.array([3.0, 4.0])
rumo = np.radians(30)
frente = np.array([np.cos(rumo), np.sin(rumo)])

util = forca @ frente
sobra = forca - util * frente

print("ao longo da roda:", round(util, 3))
print("sobra lateral:", sobra.round(3))
print("perpendicular?", round(sobra @ frente, 12) == 0)
```

```text
ao longo da roda: 4.598
sobra lateral: [-0.982  1.701]
perpendicular? True
```

O `@` entre dois vetores do NumPy é o produto escalar. Já o `*` multiplica posição com posição e devolve outro vetor. Trocar um pelo outro não dá erro, só dá errado.

![Uma velocidade decomposta em suas sombras nos eixos: cada sombra é um produto escalar. A numeração na imagem é de uma edição anterior.](/midia/b02.png)

O trecho [aos 24 segundos do filme](/midia/robotica-manim.mp4) mostra essas sombras mudando.

**Mude e preveja.** Para que ângulo da roda toda a força é aproveitada? E para qual ela não ajuda em nada? Responda sem rodar, depois teste 53,13° e 143,13°.

<details>

<summary>O que aconteceu aqui</summary>

Em 53,13° a roda aponta para o mesmo lado da força e aproveita os 5 N inteiros. Em 143,13°, que é 90° a mais, sobra zero.

</details>

### O sensor que ficou surdo

Um sensor de força mede só ao longo da direção $\hat{\mathbf s}=(4/5,\ -3/5)$. Aplique $\mathbf F=(3,4)$ N. A leitura é

$$
3\times\frac45-4\times\frac35=\frac{12}{5}-\frac{12}{5}=0.
$$

Há 5 N empurrando e o sensor jura que está tudo calmo. Ele não quebrou: a força é perpendicular ao eixo que ele mede. Leitura zero quer dizer "nada nesta direção", e não "nada".

## O produto que mede giro

Empurre uma porta pela maçaneta e ela abre. Empurre perto da dobradiça e nada. O que importa é a força, a distância e o ângulo entre elas. O **produto vetorial** junta os três. 

Ponha a dobradiça na origem e a mão a 0,4 m dela, em $\mathbf r=(0{,}4,\ 0)$. Empurre de lado, com $\mathbf F=(0,\,5)$ N, e cruze as componentes: $0{,}4\times5-0\times0=2$ N·m. Agora empurre na direção da dobradiça, com $\mathbf F=(-5,\,0)$: $0{,}4\times0-0\times(-5)=0$. A porta nem se mexe. Com letras, no plano:

$$
\tau=r_xF_y-r_yF_x=\lVert\mathbf r\rVert\,\lVert\mathbf F\rVert\operatorname{sen}\theta.
$$

A letra $\tau$ se lê "tau". O $\theta$ é o ângulo entre $\mathbf r$ e $\mathbf F$: de lado, 90°, e o seno é 1. Positivo é giro anti-horário. Empurrando na direção da própria dobradiça, o seno é zero e a porta não se mexe. Essa grandeza é o torque, assunto de [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/).

Em três dimensões a resposta é um vetor, perpendicular aos dois primeiros:

$$
\mathbf a\times\mathbf b=(a_yb_z-a_zb_y,\ \ a_zb_x-a_xb_z,\ \ a_xb_y-a_yb_x).
$$

Para saber o lado, use a mão direita: dedos esticados em $\mathbf a$, dobrando para $\mathbf b$, e o polegar aponta o resultado. Neste livro $x$ aponta para a frente, $y$ para a esquerda e $z$ para cima, e vale $x\times y=z$. Invertendo a ordem, o sinal troca.

```python
import numpy as np

x = np.array([1, 0, 0])
y = np.array([0, 1, 0])
print(np.cross(x, y), np.cross(y, x))

braco = np.array([0.4, 0.0, 0.0])
forca = np.array([0.0, 5.0, 0.0])
print(np.cross(braco, forca))
```

```text
[0 0 1] [ 0  0 -1]
[0. 0. 2.]
```

| | Produto escalar | Produto vetorial |
|---|---|---|
| Responde | quanto na mesma direção? | quanto de giro? |
| Sai | um número | um vetor (no plano, um número com sinal) |
| É zero quando | são perpendiculares | são paralelos |
| A ordem importa? | não | sim, troca o sinal |

Os dois produtos juntos, com a força de 3 N e 4 N e a roda a 30° de antes. A seta $\hat{\mathbf u}$ é a direção da roda; gire e veja quem cresce e quem some.

<cena-3d nome="dois-produtos"></cena-3d>

## Mais de três números

Vetor não precisa caber no espaço. O estado de um robô pode ser (posição, velocidade, inclinação, giro), com quatro componentes e unidades diferentes. A soma e o produto por escalar continuam funcionando. Agora, a norma pede cautela: somar o quadrado de metros com o quadrado de radianos mistura unidades. Antes de medir o "tamanho" de um estado desses, dê um peso a cada componente. [LQR: escolher ganhos por custo](/controle/lqr/) faz isso.

## Onde isso falha

Somar $(3,0)$ medido no referencial do robô com $(0,4)$ medido no referencial da sala dá uma conta sem erro de sintaxe e sem sentido físico. O array não guarda em que eixos foi medido. Escreva isso no nome: `forca_mundo`, `forca_robo`. A conversão entre eles está em [Referenciais no plano](/robos-moveis/referenciais-no-plano/).

## Treino rápido

Use $\mathbf a=(2,\,-1)$ e $\mathbf b=(1,\,3)$.

1. $\mathbf a+\mathbf b$
2. $\mathbf a-\mathbf b$
3. $3\mathbf a$
4. $\lVert\mathbf b\rVert$
5. $\mathbf a\cdot\mathbf b$
6. $a_xb_y-a_yb_x$
7. O vetor unitário de $(0,\,-7)$
8. Um vetor perpendicular a $(2,\,-1)$
9. O vetor que vai do ponto $(1,1)$ ao ponto $(4,5)$, e a distância
10. O ângulo entre $(1,0)$ e $(1,1)$

<details>
<summary>Respostas do treino</summary>

1. $(3,\,2)$
2. $(1,\,-4)$
3. $(6,\,-3)$
4. $\sqrt{10}\approx3{,}16$
5. $2-3=-1$
6. $6-(-1)=7$
7. $(0,\,-1)$
8. $(1,\,2)$, pois $2-2=0$. Troque as componentes e mude um sinal; qualquer múltiplo também serve
9. $(3,4)$, distância 5
10. Cosseno $1/\sqrt2$, logo 45°

</details>

## Exercícios

**1.** Um barco avança a 3 m/s em relação à água, e a correnteza empurra 1 m/s para o lado. Qual a velocidade vista da margem? Em 10 s, quanto ele foi arrastado?

<details>
<summary>Resposta 1</summary>

$(3,1)$ m/s, com módulo $\sqrt{10}\approx3{,}16$ m/s e desvio de $\operatorname{atan2}(1,3)\approx18{,}4°$. Em 10 s foi arrastado 10 m.

</details>

**2.** O robô está em $(1,2)$ m, virado para $(0,1)$. O alvo está em $(4,6)$ m. O alvo está à frente ou atrás? À esquerda ou à direita?

<details>
<summary>Resposta 2</summary>

O vetor até o alvo é $(3,4)$. O produto escalar com o rumo é 4, positivo: à frente. O produto vetorial do rumo com o alvo é $0\times4-1\times3=-3$, negativo: à direita. Dois produtos, e você tem um localizador de alvo sem calcular nenhum ângulo.

</details>

**3.** Decomponha $\mathbf F=(10,\,0)$ N numa parte ao longo de uma rampa de 30° e outra perpendicular a ela.

<details>
<summary>Resposta 3</summary>

$\hat{\mathbf u}=(0{,}866,\ 0{,}5)$ e $\mathbf F\cdot\hat{\mathbf u}=8{,}66$ N. A parte ao longo é $8{,}66\,\hat{\mathbf u}=(7{,}5,\ 4{,}33)$. A sobra é $(2{,}5,\ -4{,}33)$, com módulo 5 N. Confira: $8{,}66^2+5^2=100$.

</details>

**4.** Três cordas puxam um anel parado. Duas fazem $(3,4)$ N e $(-5,1)$ N. Qual é a terceira força?

<details>
<summary>Resposta 4</summary>

Para o anel ficar parado a soma tem de ser zero. A soma das duas é $(-2,5)$, então a terceira é $(2,-5)$ N, com módulo $\sqrt{29}\approx5{,}39$ N.

</details>

**5.** Com SymPy ou no papel, mostre que a sobra $\mathbf F-(\mathbf F\cdot\hat{\mathbf u})\hat{\mathbf u}$ é sempre perpendicular a $\hat{\mathbf u}$. Onde a prova usa que $\hat{\mathbf u}$ é unitário?

<details>
<summary>Resposta 5</summary>

Multiplique por $\hat{\mathbf u}$: $\mathbf F\cdot\hat{\mathbf u}-(\mathbf F\cdot\hat{\mathbf u})(\hat{\mathbf u}\cdot\hat{\mathbf u})$. Como $\hat{\mathbf u}\cdot\hat{\mathbf u}=1$, sobra zero. Se o vetor não for unitário, divida a projeção por $\mathbf u\cdot\mathbf u$. Esquecer essa divisão é um erro clássico.

</details>

**Próximo:** [1.5 · Matrizes e sistemas lineares](/matematica/matrizes/)
