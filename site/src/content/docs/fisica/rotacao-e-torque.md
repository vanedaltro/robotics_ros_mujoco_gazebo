---
title: "2.4 · Rotação, torque e centro de massa"
description: "Empurre uma porta perto da maçaneta: ela abre com um dedo. Agora empurre colado na dobradiça, com a mesma força. Nada. A porta não ficou mais pesada nesse meio-tempo.…"
---

Empurre uma porta perto da maçaneta: ela abre com um dedo. Agora empurre colado na dobradiça, com a mesma força. Nada. A porta não ficou mais pesada nesse meio-tempo. O que mudou foi *onde* você empurrou.

Até agora o robô era um ponto, e para um ponto isso não faz diferença. Mas rodas giram, pernas giram, e um robô de duas rodas gira para a frente quando você se distrai. Hora de aprender a versão giratória de tudo: velocidade, força, massa e energia.

**Antes de começar:** [Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/), [Vetores](/matematica/vetores/) e [Trabalho, energia e impulso](/fisica/energia-e-impulso/).

## Girar em números

O ângulo $\theta$ é medido em **radianos**. A **velocidade angular** $\omega=\dot\theta$ diz quantos radianos por segundo, e a **aceleração angular** é $\dot\omega=\ddot\theta$, em rad/s².

Um ponto a uma distância $r$ do eixo anda sobre um arco de comprimento $s=r\theta$. Derivando:

$$
v=r\omega.
$$

Na mesma roda, todo mundo tem o mesmo $\omega$, mas quem está longe do eixo corre mais.

## Fazer curva é acelerar

Um robô anda em círculo a exatos 1 m/s. Ele acelera? O velocímetro diz que não. A física diz que sim, porque a velocidade é uma seta, e a seta está girando.

![Velocidade tangente ao círculo e aceleração apontando para o centro, em dois instantes](/midia/aceleracao-centripeta.png)

Vamos calcular essa aceleração derivando duas vezes. A posição em um círculo de raio $r$, com $\omega$ constante, é

$$
x=r\cos(\omega t),\qquad y=r\operatorname{sen}(\omega t).
$$

Derive uma vez. A regra da cadeia solta um $\omega$:

$$
\dot x=-r\omega\operatorname{sen}(\omega t),\qquad \dot y=r\omega\cos(\omega t).
$$

O módulo dessa velocidade é $r\omega$, como esperado. Derive de novo:

$$
\ddot x=-r\omega^2\cos(\omega t)=-\omega^2x,\qquad \ddot y=-r\omega^2\operatorname{sen}(\omega t)=-\omega^2y.
$$

A aceleração é a posição multiplicada por $-\omega^2$. O sinal menos quer dizer: aponta de volta para o centro. Por isso ela se chama **aceleração centrípeta**, "que busca o centro". O tamanho dela:

$$
a_c=\omega^2r=\frac{v^2}{r},
$$

onde o último passo usou $\omega=v/r$.

**Na mão.** A 1 m/s em uma curva de 0,5 m de raio, $a_c=1^2/0{,}5=2$ m/s². Quem fornece essa força é o atrito dos pneus: $\mu mg\geq mv^2/r$. A massa cancela e sobra $\mu\geq2/9{,}81=0{,}204$. A 2 m/s, a velocidade ao quadrado cobra a conta: $\mu\geq0{,}815$. O robô provavelmente vai reto, em direção ao móvel.

Confirmando com diferenças de posição, sem usar a fórmula:

```python
import numpy as np

raio = 0.5         # m
velocidade = 1.0   # m/s
omega = velocidade / raio
h = 1e-4           # s

def posicao(t):
    return raio * np.array([np.cos(omega * t), np.sin(omega * t)])

t = 0.7
aceleracao = (posicao(t + h) - 2 * posicao(t) + posicao(t - h)) / h**2
print("módulo:", round(np.linalg.norm(aceleracao), 3), "m/s²; v²/r =", velocidade**2 / raio)
print("aponta para o centro:", np.allclose(aceleracao, -omega**2 * posicao(t), atol=1e-4))
```

```
módulo: 2.0 m/s²; v²/r = 2.0
aponta para o centro: True
```

:::note

E a força "centrífuga", que joga a gente para fora na curva? Ninguém a faz. É o seu corpo querendo seguir reto enquanto o carro vira. Só aparece nas contas de quem escolhe girar junto com o carro.

:::

## Torque: força com endereço

Voltemos à porta. Empurre com 10 N na maçaneta, a 80 cm da dobradiça: $0{,}8\times10=8$. Empurre com os mesmos 10 N a 5 cm: $0{,}05\times10=0{,}5$. Dezesseis vezes menos. Esse produto, distância vezes força, é o **torque**, letra grega tau. Se a força vier torta, entra também o ângulo:

$$
\tau=r\,F\,\operatorname{sen}\theta.
$$

$r$ é a distância do eixo até onde a força age, $F$ é a força e $\theta$ é o ângulo entre as duas. A unidade é N·m. (O joule também é N·m, mas torque não é energia. Só vira energia multiplicado por um ângulo.)

Por que o seno? Porque só a parte da força *perpendicular* ao braço faz girar. A parte que aponta para a dobradiça apenas empurra a dobradiça. Com 90° o torque é máximo; com 0°, zero.

<cena-3d nome="porta-e-torque"></cena-3d>

![Braço de alavanca em verde e força perpendicular em laranja](/midia/b09.png)

No quadro, a força está a 90° do braço, o caso de torque máximo. A numeração na imagem é de uma edição anterior. [Ver a força girar, em 03:12 do filme](/midia/robotica-manim.mp4).

**Na mão.** Alavanca horizontal de 40 cm, força de 10 N a 30° acima da horizontal. A parte perpendicular é $10\operatorname{sen}30°=5$ N. O torque é $0{,}4\times5=2$ N·m.

### O sinal e o produto vetorial

Torque tem sentido. No plano, com x para a direita e y para cima, a convenção é: anti-horário positivo. Em coordenadas, o torque da força $(F_x,F_y)$ aplicada em $(x,y)$ é

$$
\tau_z=x\,F_y-y\,F_x.
$$

Confira cada termo com o dedo. Uma força para cima, à direita do eixo, gira no anti-horário: positivo. Uma força para a direita, acima do eixo, gira no horário: negativo.

Esse é um pedaço do **produto vetorial** $\vec\tau=\vec r\times\vec F$, que você conheceu em [Vetores](/matematica/vetores/): entram dois vetores e sai um terceiro, perpendicular aos dois. A direção dele é o eixo de giro. Se você trocar a ordem, o sinal troca:

```python
import numpy as np

braco = np.array([0.4, 0.0, 0.0])                          # m
angulo = np.radians(30)
forca = 10 * np.array([np.cos(angulo), np.sin(angulo), 0])  # N

print("r × F =", np.cross(braco, forca).round(3))
print("F × r =", np.cross(forca, braco).round(3))
```

```
r × F = [0. 0. 2.]
F × r = [ 0.  0. -2.]
```

## Centro de massa: onde o peso "mora"

Equilibre uma régua no dedo. Existe um ponto só em que ela não cai: o **centro de massa**. Ali, os torques do lado esquerdo e do lado direito empatam.

Traduza isso em conta. Pedaços de massa $m_i$ nas posições $x_i$, dedo em $\bar x$. O torque de cada peso em torno do dedo é $m_ig(x_i-\bar x)$, e a soma precisa ser zero:

$$
\sum_i m_ig(x_i-\bar x)=0.
$$

Cancele $g$, abra a soma e isole $\bar x$:

$$
\bar x=\frac{\sum_i m_ix_i}{\sum_i m_i}.
$$

É uma média das posições em que os pesados têm voto maior.

**Na mão, com cara de robô.** Um corpo de 100 g centrado sobre o eixo das rodas e uma bateria de 50 g montada 10 mm para a frente. O centro de massa fica em $(100\times0+50\times10)/150=3{,}33$ mm. Pouco? Em um robô de duas rodas, o centro de massa precisa ficar exatamente em cima do eixo. Se está 3,33 mm à frente e 80 mm acima, o corpo só descansa inclinado para trás, em $\arctan(3{,}33/80)=2{,}39°$.

```python
import numpy as np

def centro_de_massa(massas, posicoes):
    return np.average(posicoes, axis=0, weights=massas)

for bateria_x in [-10, 0, 10]:
    posicoes = [(0, 80), (bateria_x, 80)]          # x, z em mm
    x, z = centro_de_massa([100, 50], posicoes)
    inclinacao = np.degrees(np.arctan2(-x, z))
    print(f"bateria em {bateria_x:+3d} mm: G = ({x:+.2f}, {z:.1f}) mm, equilíbrio em {inclinacao:+.2f}°")
```

```
bateria em -10 mm: G = (-3.33, 80.0) mm, equilíbrio em +2.39°
bateria em  +0 mm: G = (+0.00, 80.0) mm, equilíbrio em -0.00°
bateria em +10 mm: G = (+3.33, 80.0) mm, equilíbrio em -2.39°
```

No projeto R180 isso apareceu para valer. Calculando o centro de massa com caixas uniformes, o equilíbrio dá +1,38°. Usando os sólidos do desenho em CAD, dá −0,24°. São 1,62° de diferença só na forma de estimar, e nenhuma das duas foi medida em balança. Deslocar em 1 mm só o miolo do corpo, que é uma parte da massa, muda o equilíbrio em 0,39°.

### Quando a massa é contínua

*Pode pular na primeira leitura. Nada do que vem depois neste capítulo depende deste trecho.*

Se o objeto não vem em pedaços, a gente pica em pedaços infinitesimais $dm$ e a soma vira integral:

$$
\bar x=\frac{\int x\,dm}{\int dm}.
$$

Exemplo, e este bloco você já conhece de [Integrais](/matematica/integrais/): base quadrada de 1 m por 1 m, topo inclinado, altura $h=1+x+y$ metros e densidade uniforme. Onde a altura é maior há mais massa, então o centro deve fugir do meio.

![Prismas de base quadrada preenchendo o volume sob uma superfície inclinada](/midia/c19.png)

Cada coluna laranja tem volume $h\,\Delta x\,\Delta y$. O quadro parou com 12 das colunas, por isso o volume escrito nele (1,4062 m³) ainda é parcial. [Ver a soma se completar, em 00:45 do filme](/midia/hd-03-integrais-3d.mp4).

O volume, integrando primeiro em $x$ e depois em $y$:

$$
V=\int_0^1\!\int_0^1(1+x+y)\,dx\,dy=1+\tfrac12+\tfrac12=2\ \text{m}^3.
$$

Agora cada coluna "vota" com sua posição:

$$
\int_0^1\!\int_0^1x(1+x+y)\,dx\,dy=\tfrac12+\tfrac13+\tfrac14=\tfrac{13}{12}.
$$

Dividindo, $\bar x=\frac{13/12}{2}=\frac{13}{24}\approx0{,}542$ m. Um pouco além do meio, como previsto. Por simetria, $\bar y$ é igual.

```python
import sympy as sp

x, y = sp.symbols("x y")
altura = 1 + x + y
volume = sp.integrate(altura, (x, 0, 1), (y, 0, 1))
momento_x = sp.integrate(x * altura, (x, 0, 1), (y, 0, 1))
print("volume", volume, " primeiro momento", momento_x, " centro x", momento_x / volume)
```

```
volume 2  primeiro momento 13/12  centro x 13/24
```

## Inércia: a teimosia de quem gira

Duas rodas de mesma massa e mesmo raio. Uma é um disco cheio, a outra só tem o aro. Você dá o mesmo torque às duas. Qual gira primeiro?

Antes da conta geral, dois números. Um grão de 1 kg a 10 cm do eixo tem inércia $1\times0{,}1^2=0{,}01$ kg·m². Leve o mesmo grão para 20 cm: $1\times0{,}2^2=0{,}04$. O dobro da distância, quatro vezes a teimosia. De onde sai esse quadrado?

Pense em um grão de massa $m$ a uma distância $r$ do eixo. Para acelerar o giro, uma força tangencial $F=ma=m(r\dot\omega)$ precisa agir nele. O torque dessa força é $rF$:

$$
\tau=r\cdot mr\dot\omega=mr^2\,\dot\omega.
$$

Some todos os grãos. Todos têm o mesmo $\dot\omega$, e as forças internas se cancelam aos pares. Fica

$$
\tau=I\,\dot\omega,\qquad I=\sum_i m_ir_i^2=\int r^2\,dm.
$$

É a segunda lei com roupa de giro. $I$ é o **momento de inércia**, em kg·m². Ele faz o papel da massa, com um detalhe importante: a distância entra *ao quadrado*. Massa longe do eixo custa muito caro.

<cena-3d nome="massa-longe-do-eixo"></cena-3d>

**Aro.** Toda a massa está a uma distância $R$: $I=mR^2$.

**Disco.** Corte em anéis finos de raio $r$ e espessura $dr$. A área do anel é o comprimento vezes a espessura, $2\pi r\,dr$, e a do disco é $\pi R^2$. A massa do anel é a mesma fração da massa total:

$$
dm=m\,\frac{2\pi r\,dr}{\pi R^2}=\frac{2m}{R^2}\,r\,dr.
$$

Então

$$
I=\int_0^R r^2\,\frac{2m}{R^2}r\,dr=\frac{2m}{R^2}\cdot\frac{R^4}{4}=\tfrac12mR^2.
$$

Metade do aro. Com o mesmo torque, o disco ganha o dobro da aceleração angular e vence a corrida.

![Disco cheio à esquerda e aro à direita, com marcas mostrando o quanto cada um girou](/midia/b10.png)

O α da imagem é a aceleração angular, que neste livro escrevemos $\dot\omega$. A numeração é de uma edição anterior. [Ver a corrida em 03:36 do filme](/midia/robotica-manim.mp4).

Para quem não confia em integral, some os anéis:

```python
def inercia_do_disco(massa, raio, aneis):
    """Soma m·distância² de anéis finos com densidade uniforme."""
    largura = raio / aneis
    total = 0.0
    for i in range(aneis):
        distancia = (i + 0.5) * largura
        massa_do_anel = massa * 2 * distancia * largura / raio**2
        total += massa_do_anel * distancia**2
    return total

massa = 2.0   # kg
raio = 0.1    # m
torque = 0.1  # N·m
disco = inercia_do_disco(massa, raio, 1000)
aro = massa * raio**2
print(f"disco: I = {disco:.6f} kg·m², aceleração angular = {torque / disco:.2f} rad/s²")
print(f"aro:   I = {aro:.6f} kg·m², aceleração angular = {torque / aro:.2f} rad/s²")
```

```
disco: I = 0.010000 kg·m², aceleração angular = 10.00 rad/s²
aro:   I = 0.020000 kg·m², aceleração angular = 5.00 rad/s²
```

**Experimento.** Troque 1000 anéis por 2 e preveja se o resultado fica acima ou abaixo. Depois mude o raio para o dobro: por quanto a inércia multiplica?

<details>

<summary>O que aconteceu aqui</summary>

Com 2 anéis dá 0,00875, abaixo dos 0,0100 certos. Cada anel conta a massa toda no meio dele, e a parte de fora, que pesa mais na conta, sai prejudicada.

Com o dobro do raio, a inércia multiplica por 4: vai para 0,04.

</details>

### Mudar o eixo de lugar

Girar uma vareta pelo meio é fácil; pela ponta, nem tanto. Se você conhece a inércia $I_G$ em torno do centro de massa, a inércia em torno de um eixo paralelo, deslocado de $d$, é

$$
I=I_G+md^2.
$$

Por quê? Ponha o centro de massa na origem e o eixo novo em $x=d$. A distância ao quadrado de um grão até o novo eixo é $(x-d)^2+y^2=(x^2+y^2)-2dx+d^2$. Some tudo multiplicado pela massa. A primeira parte é $I_G$, a última é $md^2$. A do meio é $-2d\sum m_ix_i$, que vale zero, porque a origem *é* o centro de massa. Esse resultado é o **teorema dos eixos paralelos**.

Uma vareta de comprimento $L$ tem $I_G=mL^2/12$. Pela ponta, $d=L/2$: $mL^2/12+mL^2/4=mL^2/3$. Quatro vezes mais. É por isso que o motor do ombro sofre tanto e o do punho leva a fama de ágil.

## Energia e momento de quem gira

Cada grão anda a $v=r\omega$ e tem energia $\tfrac12m(r\omega)^2$. Somando todos, o $\omega^2$ sai para fora:

$$
T=\tfrac12\omega^2\sum_i m_ir_i^2=\tfrac12I\omega^2.
$$

O disco de $I=0{,}01$ kg·m² a 20 rad/s guarda $\tfrac12\times0{,}01\times400=2$ J. A potência de um torque é $\tau\omega$, irmã gêmea de $Fv$.

E a quantidade de movimento também tem versão giratória, o **momento angular** $L=I\omega$ (este $L$ não é o comprimento da vareta), que só muda se houver torque externo: $\tau=\dot L$. É o truque da patinadora. Ela fecha os braços, $I$ diminui, e $\omega$ sobe para manter o produto. Pernas de robô em salto fazem o mesmo, querendo ou não.

**Na mão.** Braços abertos, $I=4$ kg·m² a 3 rad/s: $L=12$. Fechou, $I=2$: para o produto continuar 12, $\omega$ vai a 6 rad/s. (A energia dobrou, de 18 J para 36 J. Quem pagou foi o músculo que puxou os braços.)

| Andar em linha | Girar |
| --- | --- |
| posição $x$, velocidade $v$ | ângulo $\theta$, velocidade angular $\omega$ |
| força $F$ | torque $\tau$ |
| massa $m$ | inércia $I$ |
| $F=m\dot v$ | $\tau=I\dot\omega$ |
| $\tfrac12mv^2$ | $\tfrac12I\omega^2$ |
| $p=mv$ | $L=I\omega$ |
| $P=Fv$ | $P=\tau\omega$ |

## Quando ele tomba?

Um robô parado tomba quando a vertical do centro de massa sai de cima da base de apoio. Se o centro está a uma altura $h$ e a uma distância horizontal $c$ da roda de baixo, a rampa limite é a que põe os dois na mesma vertical: $\tan\alpha=c/h$. Robô largo e baixo aguenta mais. Compare com o atrito, $\tan\alpha=\mu_s$: o que for menor decide se ele escorrega ou capota primeiro.

**Na mão.** Rodas a 10 cm do meio e centro de massa a 40 cm do chão: $\arctan(10/40)=14°$. Com $\mu_s=0{,}5$ ele só escorregaria a 26,6°. Esse tomba antes.

Incline a rampa e aposte antes: tombo ou escorregão?

<cena-3d nome="tomba-ou-escorrega"></cena-3d>

## Onde isso falha

$\tau=I\dot\omega$ com um $I$ só vale para giro em torno de um eixo fixo, ou do centro de massa em um movimento plano. Em 3D, a inércia vira uma matriz e aparecem efeitos nada intuitivos, tratados em [Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/). Também supusemos corpo rígido: uma bateria solta dentro do robô muda o centro de massa enquanto você calcula.

## Treino rápido

1. A velocidade na borda de uma roda de 5 cm de raio a 20 rad/s
2. A aceleração centrípeta a 2 m/s em uma curva de 4 m de raio
3. O torque de 20 N a 30 cm do eixo, perpendicular ao braço
4. O centro de massa de 3 kg em $x=0$ e 1 kg em $x=40$ cm
5. A aceleração angular com 0,6 N·m e $I=0{,}2$ kg·m²

<details>
<summary>Respostas do treino</summary>

1. $0{,}05\times20=1$ m/s
2. $2^2/4=1$ m/s²
3. $0{,}3\times20=6$ N·m
4. $(3\times0+1\times40)/4=10$ cm, mais perto do pesado
5. $0{,}6/0{,}2=3$ rad/s²

</details>

## Exercícios

**1.** Um braço de 30 cm segura 0,5 kg na ponta, na horizontal. Qual torque o motor precisa fazer, desprezando a massa do braço? E com o braço a 60° acima da horizontal?

**2.** Três peças de 2, 1 e 1 kg estão em x = 0, 10 e 20 cm. Onde fica o centro de massa?

**3.** Um disco de 2 kg e raio de 10 cm parte do repouso com torque resultante de 0,1 N·m. Em quanto tempo completa uma volta? E um aro igual?

**4.** Uma vareta de 0,3 kg e 40 cm está presa pela ponta e é solta na horizontal. Qual é a aceleração angular inicial?

**5.** Um robô tem centro de massa a 25 cm do chão, no meio de uma base de 20 cm de largura. Com $\mu_s=0{,}5$, ele tomba ou escorrega primeiro em uma rampa lateral?

<details>

<summary>Resposta 1</summary>

Peso: 4,905 N. Na horizontal, $0{,}3\times4{,}905=1{,}47$ N·m. A 60°, a distância horizontal até o eixo cai para $0{,}3\cos60°=0{,}15$ m, e o torque para 0,74 N·m. O pior caso é o braço esticado na horizontal.

</details>

<details>

<summary>Resposta 2</summary>

$(2\times0+1\times10+1\times20)/4=7{,}5$ cm.

</details>

<details>

<summary>Resposta 3</summary>

Com aceleração angular constante, $\theta=\tfrac12\dot\omega t^2$, igualzinho a $\tfrac12at^2$. Disco: $\dot\omega=10$ rad/s² e $t=\sqrt{2\cdot2\pi/10}=1{,}12$ s. Aro: 5 rad/s² e 1,59 s. O dobro da inércia não dobra o tempo; multiplica por $\sqrt2$.

</details>

<details>

<summary>Resposta 4</summary>

O peso age no meio: $\tau=mgL/2$. A inércia pela ponta é $mL^2/3$. Então $\dot\omega=\frac{3g}{2L}=\frac{29{,}43}{0{,}8}=36{,}8$ rad/s². A massa cancela.

</details>

<details>

<summary>Resposta 5</summary>

Tomba quando $\tan\alpha=10/25=0{,}4$, ou 21,8°. Escorrega quando $\tan\alpha=0{,}5$, ou 26,6°. Tomba primeiro. Ironia: um piso mais liso salvaria o robô.

</details>

**Próximo:** [2.5 · Rolamento: da roda ao chão](/fisica/rolamento/)
