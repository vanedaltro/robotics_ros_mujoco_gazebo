---
title: "X1 · Integrais múltiplas e campos vetoriais"
description: "Duas perguntas sobre o mesmo disco. Se ele é uma roda, quanto resiste a girar? Se ele é a área varrida por uma hélice, quanto ar passa por ele?"
---

Duas perguntas sobre o mesmo disco. Se ele é uma roda, quanto resiste a girar? Se ele é a área varrida por uma hélice, quanto ar passa por ele?

Nos dois casos você corta o disco em pedacinhos, pergunta a cada um quanto ele contribui e soma. O que muda é a pergunta. A primeira parte deste capítulo monta essa soma em regiões redondas. A segunda trata de campos: uma seta em cada ponto, como vento ou força, e como descobrir se há uma fonte ou um redemoinho ali.

**Antes de começar:** a integral dupla em retângulo, de [Integrais: somar pequenos pedaços](/matematica/integrais/), e parciais e Jacobiano, de [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/).

## Cortar um disco sem sobrar pontas

Quadradinhos encaixam mal num círculo. Use anéis e fatias, como pizza: cada pedacinho fica entre os raios $r$ e $r+dr$ e entre os ângulos $\theta$ e $\theta+d\theta$. Um lado mede $dr$. O outro é um arco e mede $r\,d\theta$. A área é

$$
dA=r\,dr\,d\theta.
$$

Esse $r$ é o fator que todo mundo esquece. O mesmo intervalo de ângulo cobre muito mais chão longe do centro que perto dele. Teste: $\int_0^{2\pi}\!\int_0^Rr\,dr\,d\theta=2\pi\cdot R^2/2=\pi R^2$. Sem o $r$, sairia $2\pi R$, que nem área é.

Para qualquer mudança de coordenadas, o fator é o módulo do determinante do Jacobiano, porque determinante mede como a área se deforma. Com $x=r\cos\theta$ e $y=r\operatorname{sen}\theta$,

$$
\det\begin{bmatrix}\cos\theta&-r\operatorname{sen}\theta\\\operatorname{sen}\theta&r\cos\theta\end{bmatrix}=r\cos^2\theta+r\operatorname{sen}^2\theta=r.
$$

## Quanto a roda resiste a girar

Massa longe do eixo atrapalha mais: a inércia soma $(\text{distância})^2\,dm$. Num disco uniforme com $\sigma$ kg/m², cada pedacinho tem massa $\sigma r\,dr\,d\theta$:

$$
m=\int_0^{2\pi}\!\!\int_0^R\sigma r\,dr\,d\theta=\pi\sigma R^2,\qquad
I_z=\int_0^{2\pi}\!\!\int_0^Rr^2\,\sigma r\,dr\,d\theta=\frac{\pi\sigma R^4}{2}=\tfrac12mR^2.
$$

Uma roda de 0,2 kg e 0,1 m tem $I=0{,}001$ kg·m². Se toda a massa estivesse na borda, seria o dobro. Para uma peça com espessura uniforme, a integral em $z$ multiplica massa e inércia pelo mesmo fator, e $I/m$ não muda, desde que o eixo seja esse.

## Quanto ar passa

A **vazão** soma velocidade perpendicular vezes área. O ar quase nunca passa por igual. Se a velocidade é máxima no centro e zero na borda, $V(r)=V_0(1-r^2/R^2)$:

$$
q=\int_0^{2\pi}\!\!\int_0^RV_0\left(1-\frac{r^2}{R^2}\right)r\,dr\,d\theta=2\pi V_0\left(\frac{R^2}2-\frac{R^2}4\right)=\frac{\pi R^2V_0}{2}.
$$

A velocidade média é metade da máxima. Quem mede só no centro e multiplica pela área erra por um fator de dois.

```python
import sympy as sp

r, R, sigma = sp.symbols("r R sigma", positive=True)

def integrar_no_disco(f):
    return sp.integrate(2 * sp.pi * r * f, (r, 0, R))

massa = integrar_no_disco(sigma)
inercia = integrar_no_disco(sigma * r**2)
print("massa:", massa)
print("I / m:", sp.simplify(inercia / massa))
print("vazão com V0 = 1:", integrar_no_disco(1 - r**2 / R**2))
```

```text
massa: pi*R**2*sigma
I / m: R**2/2
vazão com V0 = 1: pi*R**2/2
```

**Mude e preveja.** Tire o `r` de dentro da integral e veja as unidades quebrarem. Depois integre de $R/2$ a $R$: um anel com a mesma massa resiste mais ou menos que o disco?

<details>

<summary>O que aconteceu aqui</summary>

Sem o `r`, a massa sai $2\pi R\sigma$, em kg/m. Massa não se mede em kg/m: a unidade denunciou o erro.

O anel resiste **mais**: $I/m=\tfrac58R^2$, contra $\tfrac12R^2$ do disco. Você tirou justamente a massa do miolo, que quase não atrapalhava. A conta completa está no exercício 1.

</details>

## Uma seta em cada ponto

Uma trajetória dá uma posição para cada instante. Um **campo vetorial** dá uma seta para cada lugar: o vento na sala, a força de um ímã, a velocidade da água num cano.

![Um campo e as somas que se fazem sobre ele: massa, fluxo, divergência e rotacional.](/midia/m2.png)

[Assista à animação de 8 segundos](/midia/m2.mp4). O laboratório está em [Modelagem.zip](/midia/modelagem.zip) e as derivações do retângulo, em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

### Somar ao longo de um caminho

O trabalho de uma força $\mathbf F$ sobre um robô que segue $\mathbf p(t)$ soma, a cada instante, a força na direção do movimento:

$$
W=\int_{t_0}^{t_1}\mathbf F(\mathbf p(t))\cdot\dot{\mathbf p}(t)\,dt.
$$

Se a força vem de uma energia potencial, $\mathbf F=-\nabla U$, a regra da cadeia transforma o integrando em $-dU/dt$. A conta inteira vira $U(\text{início})-U(\text{fim})$. O caminho não importa, e uma volta fechada dá zero. Gravidade e mola são assim. Atrito não é: na volta ele cobra de novo.

### Fonte: a divergência

Ponha uma caixinha de lados $\Delta x$ e $\Delta y$ num campo $(u,v)$. O que sai pela direita menos o que entra pela esquerda é aproximadamente $\frac{\partial u}{\partial x}\Delta x\,\Delta y$. Faça o mesmo em cima e embaixo, some e divida pela área:

$$
\nabla\cdot\mathbf F=\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}.
$$

Positiva, sai mais do que entra: há uma torneira ali. Negativa, um ralo.

### Redemoinho: o rotacional

Agora dê a volta na caixinha, no sentido anti-horário, somando o campo na direção em que você anda. Dividido pela área, sobra

$$
(\nabla\times\mathbf F)_z=\frac{\partial v}{\partial x}-\frac{\partial u}{\partial y}.
$$

Imagine uma rodinha de pás solta na água. Se o rotacional não é zero, ela gira em torno de si mesma.

O campo $\mathbf V=(-y,\,x)$ gira em torno da origem como um disco rígido a 1 rad/s. A divergência é 0, sem torneiras. O rotacional é $1-(-1)=2$, o dobro da velocidade angular.

## A soma de dentro é a soma da borda

Encoste duas caixinhas. O que sai de uma pela parede comum entra na outra, e na soma isso se cancela. Só sobrevive a borda de fora. Essa observação, repetida em milhões de caixinhas, dá os grandes teoremas:

| Nome | Dentro | Na borda |
|---|---|---|
| Gauss | integral da divergência | fluxo que sai |
| Green (plano) | integral do rotacional | circulação no contorno |
| Stokes (3D) | fluxo do rotacional numa superfície | circulação na borda dela |

Teste Gauss com $\mathbf F=(xy,\,-x^2)$ no quadrado de lado 1. Divergência: $y$. Integral no quadrado: $1/2$. Agora pela borda: na direita, $x=1$, o fluxo é $\int_0^1y\,dy=1/2$; na esquerda, zero; em cima e embaixo, $-x^2$ é igual, e um cancela o outro. Também $1/2$.

```python
import sympy as sp

x, y = sp.symbols("x y", real=True)
F = sp.Matrix([x * y, -x**2])
D = F.jacobian([x, y])
divergencia = D.trace()
rotacional = D[1, 0] - D[0, 1]

direita_menos_esquerda = sp.integrate(F[0].subs(x, 1) - F[0].subs(x, 0), (y, 0, 1))
topo_menos_base = sp.integrate(F[1].subs(y, 1) - F[1].subs(y, 0), (x, 0, 1))
fluxo = direita_menos_esquerda + topo_menos_base
area = sp.integrate(divergencia, (x, 0, 1), (y, 0, 1))
print("div:", divergencia, "rot:", rotacional)
print("fluxo pela borda:", fluxo, "integral da div:", area)
```

```text
div: y rot: -3*x
fluxo pela borda: 1/2 integral da div: 1/2
```

Em $(1,0)$ a divergência é zero e o rotacional é −3: não há fonte e há giro. São perguntas independentes.

Leve a rodinha de pás e o anel de tinta para passear em cada campo.

<cena-3d nome="campo-e-rodinha"></cena-3d>

Para Green, percorra um círculo de raio $R$ no campo $(-y,x)$. A circulação é $2\pi R^2$, igual a rotacional 2 vezes área $\pi R^2$. Numa força de mola, a volta dá zero:

```python
import sympy as sp

t, R = sp.symbols("t R", positive=True)
p = sp.Matrix([R * sp.cos(t), R * sp.sin(t)])
passo = p.diff(t)
giro = sp.Matrix([-p[1], p[0]])
mola = -2 * p

print("circulação do giro:", sp.integrate(sp.trigsimp(giro.dot(passo)), (t, 0, 2 * sp.pi)))
print("trabalho da mola:", sp.integrate(sp.trigsimp(mola.dot(passo)), (t, 0, 2 * sp.pi)))
```

```text
circulação do giro: 2*pi*R**2
trabalho da mola: 0
```

## Conservação de massa em uma linha

Num volume parado no espaço, sem fontes, a massa só diminui se sair pela borda. Use Gauss para trocar a borda pelo interior e exija que valha em qualquer volume:

$$
\frac{\partial\rho}{\partial t}+\nabla\cdot(\rho\mathbf V)=0.
$$

Se a densidade é constante, sobra $\nabla\cdot\mathbf V=0$. Água num cano que estreita precisa acelerar, e é daqui que isso sai. Girar continua permitido, como no campo $(-y,x)$. A sequência está em [Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/).

## Onde isso falha

Os teoremas pedem campo suave na região **toda**. O campo $(-y,x)/(x^2+y^2)$ tem rotacional zero em todo ponto fora da origem, mas a circulação em volta dela é $2\pi$. Green não quebrou: a origem é um buraco onde o campo explode, e o teorema não foi convidado para lá. A orientação também conta: percorra a borda ao contrário e o sinal troca.

## Treino rápido

1. Dois pedacinhos do disco têm o mesmo $dr$ e o mesmo $d\theta$. Um está a 10 cm do centro, o outro a 20 cm. Qual tem mais área?
2. Uma roda passa de 0,1 m para 0,2 m de raio, com a mesma massa. O que acontece com a inércia?
3. Em um ponto, a divergência é zero e o rotacional não. Há torneira ali? E redemoinho?
4. Você dá uma volta fechada no campo de uma mola e chega onde saiu. Quanto trabalho ela fez?
5. O cano estreita e a densidade da água não muda. O que a água precisa fazer?

<details>

<summary>Respostas do treino</summary>

1. O de 20 cm, com o dobro da área. É o $r$ de $r\,dr\,d\theta$.
2. Fica quatro vezes maior: $I=\tfrac12mR^2$.
3. Torneira, não. Redemoinho, sim: uma rodinha de pás giraria.
4. Zero. A força da mola vem de um potencial, e o caminho não importa.
5. Acelerar. O que entra tem de sair.

</details>

## Exercícios

**1.** Calcule a inércia de um anel plano entre os raios $R/2$ e $R$, em função de sua massa.

<details>
<summary>Resposta 1</summary>

$I=\frac{\pi\sigma}2\left(R^4-\frac{R^4}{16}\right)$ e $m=\pi\sigma\left(R^2-\frac{R^2}4\right)$. A razão é $I/m=\tfrac12\left(R^2+\tfrac{R^2}4\right)=\tfrac58R^2$, maior que $\tfrac12R^2$. Por quilograma, a massa está mais longe.

</details>

**2.** O ar atravessa um disco de 0,1 m de raio com $V=V_0(1-r^2/R^2)$ e $V_0=8$ m/s. Qual a vazão? Que erro comete quem usa 8 m/s em toda a área?

<details>
<summary>Resposta 2</summary>

$\pi\times0{,}01\times8/2\approx0{,}126$ m³/s. Usando 8 m/s em tudo, 0,251 m³/s, o dobro.

</details>

**3.** Calcule divergência e rotacional de $(x,\,y)$ e de $(y,\,0)$. Descreva cada campo.

<details>
<summary>Resposta 3</summary>

$(x,y)$: divergência 2, rotacional 0; tudo foge da origem. $(y,0)$: divergência 0, rotacional −1; camadas que deslizam em velocidades diferentes. As linhas são retas, e mesmo assim a rodinha de pás gira.

</details>

**4.** Uma força $\mathbf F=(y,\,0)$ N age num robô que vai de $(0,0)$ a $(1,1)$ m. Calcule o trabalho indo primeiro em $x$ e depois em $y$, e na ordem inversa. Existe potencial?

<details>
<summary>Resposta 4</summary>

Primeiro em $x$, com $y=0$: a força é zero, e depois o movimento é perpendicular a ela. Trabalho 0. Primeiro em $y$ e depois em $x$, com $y=1$: trabalho 1 J. Depende do caminho, então não há potencial. O rotacional −1 já avisava.

</details>

**5.** Calcule o volume e a altura do centro de massa de um cone uniforme de raio $R$ e altura $H$, com a ponta para cima.

<details>
<summary>Resposta 5</summary>

Na altura $z$ o raio é $R(1-z/H)$ e a área é $\pi R^2(1-z/H)^2$. O volume é $\pi R^2H/3$. O momento $\int z\,dV$ é $\pi R^2H^2/12$. Dividindo, $\bar z=H/4$. Uma base pesada mantém o centro baixo, e cones de trânsito agradecem.

</details>

**Próximo:** [X2 · Base flutuante e subatuação](/aprofundamentos/multicorpos/)
