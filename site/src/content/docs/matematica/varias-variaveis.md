---
title: "1.11 · Várias variáveis: gradiente, Jacobiano e linearização"
description: "O robô está numa encosta, com neblina, e quer subir pelo caminho mais íngreme. Ele consegue medir a inclinação andando para a frente e a inclinação andando para o…"
---

O robô está numa encosta, com neblina, e quer subir pelo caminho mais íngreme. Ele consegue medir a inclinação andando para a frente e a inclinação andando para o lado. E na diagonal, precisa medir também?

Não precisa. Aquelas duas medidas já contêm todas as outras, desde que o terreno seja suave. Junte as duas num vetor e ele aponta para a subida mais forte. O nome dele é gradiente, e é a mesma seta que treina redes neurais e ajusta controladores.

**Antes de começar:** derivadas e regra da cadeia, de [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/), produto escalar, de [Vetores](/matematica/vetores/), e matrizes, de [Matrizes e sistemas lineares](/matematica/matrizes/).

## Uma altura para cada ponto do mapa

Uma função de duas variáveis recebe dois números e devolve um. Em código, `altura(x, y)`. Usaremos dois terrenos parecidos. O das contas é

$$
h(x,y)=\frac{x^2+y^2}{4},
$$

com tudo em metros. O das ilustrações a seguir divide por 5 em vez de 4, e o robô fica em $(1;\ 0{,}5)$, a 0,25 m de altura. As ideias são as mesmas, só os números mudam.

![O terreno das ilustrações, (x² + y²)/5, com o robô em (1; 0,5).](/midia/c08.png)

## Uma direção de cada vez

Trave $y$ e ande só em $x$. Sobra uma função de uma variável, e derivar isso você já sabe. O resultado é a **derivada parcial**, escrita com um d arredondado:

$$
\frac{\partial h}{\partial x}=\frac{2x}{4}=\frac x2,\qquad \frac{\partial h}{\partial y}=\frac y2.
$$

Na primeira conta, $y^2/4$ foi tratado como constante e sumiu. Em $(2,1)$ as inclinações são 1 e 0,5: cada metro em $x$ sobe 1 m, e cada metro em $y$ sobe meio.

![Corte paralelo ao eixo x: y está travado e a reta laranja mostra a inclinação.](/midia/c09.png)

![Corte paralelo ao eixo y: a mesma superfície, outra inclinação.](/midia/c10.png)

O **gradiente** empilha as parciais:

$$
\nabla h=\left(\frac{\partial h}{\partial x},\ \frac{\partial h}{\partial y}\right)=\left(\frac x2,\ \frac y2\right).
$$

## E na diagonal?

Primeiro com números. Você está em $(2,1)$, a 1,25 m de altura, e anda 0,1 m na direção $(0{,}6;\ 0{,}8)$, que tem tamanho 1. Chega em $(2{,}06;\ 1{,}08)$, a 1,3525 m. Subiu 0,1025 m em 0,1 m de caminho: inclinação 1,025.

Agora só com as duas medidas que você já tinha, 1 e 0,5: $1\times0{,}6+0{,}5\times0{,}8=1{,}0$. Quase igual, e a diferença some quando o passo encolhe. Por quê?

Ande um passo pequeno $\varepsilon$ na direção unitária $\mathbf d$. Saindo de $\mathbf p=(x,y)$, expanda os quadrados:

$$
\frac{h(\mathbf p+\varepsilon\mathbf d)-h(\mathbf p)}{\varepsilon}=\frac{xd_x+yd_y}{2}+\frac\varepsilon4.
$$

Quando $\varepsilon$ encolhe, sobra $\tfrac x2d_x+\tfrac y2d_y$, que é exatamente $\nabla h\cdot\mathbf d$. A inclinação em qualquer direção é a sombra do gradiente sobre ela.

Como $\nabla h\cdot\mathbf d=\lVert\nabla h\rVert\cos\theta$, o máximo acontece com $\theta=0$: **o gradiente aponta para a subida mais íngreme, e seu módulo é essa inclinação**. No sentido oposto está a descida mais íngreme. A 90° dele você anda em curva de nível, sem subir nem descer.

![Entre todas as direções horizontais, a que se alinha ao gradiente sobe mais rápido.](/midia/c12.png)

O gradiente é uma seta no **mapa**. Ele não aponta para o céu.

```python
import numpy as np

def altura(p):
    x, y = p
    return (x**2 + y**2) / 4

def gradiente(f, p, h=1e-6):
    g = np.zeros(len(p))
    for i in range(len(p)):
        passo = np.zeros(len(p))
        passo[i] = h
        g[i] = (f(p + passo) - f(p - passo)) / (2 * h)
    return g

p = np.array([2.0, 1.0])
g = gradiente(altura, p)
print("gradiente:", g.round(6))
for graus in [0, 26.565, 90, 116.565]:
    a = np.radians(graus)
    d = np.array([np.cos(a), np.sin(a)])
    print(graus, round(g @ d, 3))
```

```text
gradiente: [1.  0.5]
0 1.0
26.565 1.118
90 0.5
116.565 0.0
```

O ângulo do gradiente é 26,565°, e ali está o máximo, $\sqrt{1^2+0{,}5^2}\approx1{,}118$. A função `gradiente` serve para qualquer `f` suave. Guarde-a para conferir contas feitas à mão.

**Mude e preveja.** No ponto $(0,0)$, qual será o gradiente? E para onde aponta a subida mais íngreme?

<details>

<summary>O que aconteceu aqui</summary>

O gradiente é $(0,0)$ e não aponta para lado nenhum. Você está no fundo da tigela: ali o chão é plano.

</details>

## Um plano no lugar da montanha

Com uma variável, a tangente substitui a curva perto do ponto. Com duas, quem substitui é um plano:

$$
h(\mathbf p+\Delta)\approx h(\mathbf p)+\nabla h(\mathbf p)\cdot\Delta.
$$

![O plano tangente acompanha o terreno perto do ponto e se afasta nas bordas.](/midia/c11.png)

O mesmo terreno das contas, com o plano tangente em amarelo e o mapa embaixo. Escolha o ponto e a direção do passo.

<cena-3d nome="encosta-e-gradiente"></cena-3d>

Isso é **linearizar**. Teste em $(2,1)$ com um passo de $(0{,}2;\ -0{,}1)$ m. A previsão é $1\times0{,}2-0{,}5\times0{,}1=0{,}15$ m. O valor real é 0,1625 m. Errou 1,25 cm, e dá para saber de onde veio.

Com uma variável, o primeiro termo que a tangente joga fora é $\tfrac12f''\Delta^2$: metade da curvatura vezes o passo ao quadrado. Com duas, há quatro segundas derivadas, porque cada parcial pode ser derivada em $x$ ou em $y$. No nosso terreno, $\partial h/\partial x=x/2$. Derive em $x$ e dá $1/2$; em $y$, dá 0. Com a outra parcial, $y/2$, dá 0 e $1/2$. Guarde os quatro números numa matriz, a **Hessiana**, e o erro tem a mesma cara de antes:

$$
H=\begin{bmatrix}\dfrac{\partial^2h}{\partial x^2}&\dfrac{\partial^2h}{\partial x\,\partial y}\\[2mm]\dfrac{\partial^2h}{\partial y\,\partial x}&\dfrac{\partial^2h}{\partial y^2}\end{bmatrix},\qquad
\text{erro}\approx\tfrac12\Delta^TH\Delta.
$$

Nosso terreno tem $H=\tfrac12I$, constante, e o erro é exatamente $\tfrac14\lVert\Delta\rVert^2=0{,}05/4=0{,}0125$ m. Metade do passo, um quarto do erro:

```python
import numpy as np

def altura(p):
    return (p[0]**2 + p[1]**2) / 4

p = np.array([2.0, 1.0])
grad = p / 2
for escala in [1, 0.5, 0.25]:
    passo = escala * np.array([0.2, -0.1])
    previsto = grad @ passo
    real = altura(p + passo) - altura(p)
    print(escala, round(previsto, 6), round(real, 6), round(real - previsto, 6))
```

```text
1 0.15 0.1625 0.0125
0.5 0.075 0.078125 0.003125
0.25 0.0375 0.038281 0.000781
```

![O segmento laranja é o erro vertical do plano. No terreno da imagem ele vale o quadrado da distância dividido por 5.](/midia/c14.png)

Se a curvatura não passa de $M$ em nenhuma direção do trecho, o erro nunca passa de $M\lVert\Delta\rVert^2/2$. Aqui $M=1/2$. É uma regra pronta para recusar passos grandes demais.

![Um campo escalar com seu gradiente e a aproximação local.](/midia/m1.png)

[Veja a aproximação em 8 segundos](/midia/m1.mp4). O laboratório completo está em [Modelagem.zip](/midia/modelagem.zip).

## Andando pelo terreno

O robô segue um caminho $\mathbf p(t)$. A que velocidade ele sobe? Troque $\Delta$ por $\dot{\mathbf p}\,\Delta t$ na aproximação e divida por $\Delta t$. Sai a **regra da cadeia** em várias variáveis:

$$
\dot h=\frac{\partial h}{\partial x}\dot x+\frac{\partial h}{\partial y}\dot y=\nabla h\cdot\dot{\mathbf p}.
$$

Cada entrada contribui com "quanto eu importo" vezes "quanto eu mudei". Em $(2,1)$, andando a $(0{,}5;\ 0{,}25)$ m/s, a subida é $1\times0{,}5+0{,}5\times0{,}25=0{,}625$ m/s.

![O robô atravessa o vale: a velocidade vertical soma as duas parcelas e muda de sinal no fundo.](/midia/c13.png)

Se o terreno também muda com o tempo, como numa plataforma que sobe, acrescente $\partial h/\partial t$.

Por fim, a superfície tem uma direção perpendicular a ela, a **normal** $\mathbf n=(-h_x,\ -h_y,\ 1)$, em que $h_x$ e $h_y$ são as parciais. A inclinação do chão em relação à horizontal é $\alpha=\arctan\lVert\nabla h\rVert$. Um chassi apoiado no terreno se alinha com essa normal.

![A normal ao solo comparada com a vertical: é a inclinação que o chassi sente.](/midia/c15.png)

O passeio inteiro está em [Derivadas em 3D](/midia/hd-02-derivadas-3d.mp4).

## Várias saídas: o Jacobiano

Um braço recebe ângulos e devolve $x$ e $y$ da mão. Cada saída tem seu gradiente. Empilhe-os como linhas e você tem o **Jacobiano**:

$$
J=\begin{bmatrix}\partial f_1/\partial q_1&\partial f_1/\partial q_2\\\partial f_2/\partial q_1&\partial f_2/\partial q_2\end{bmatrix},\qquad \dot{\mathbf y}=J\dot{\mathbf q}.
$$

Três saídas e duas entradas dão uma matriz $3\times2$. A coluna $j$ responde: "se eu mexer só na entrada $j$, para onde vai a saída?". É a leitura por colunas que você já conhece.

Exemplo: um ponto sobre uma tigela, dado pela distância $r$ ao eixo e pelo ângulo $a$, está em $(r\cos a,\ r\operatorname{sen}a,\ r^2)$.

**Na mão**, em $r=2$ e $a=0$, uma coluna por vez. Mexendo só em $r$, as derivadas são $(\cos a,\ \operatorname{sen}a,\ 2r)=(1,0,4)$. Mexendo só em $a$, são $(-r\operatorname{sen}a,\ r\cos a,\ 0)=(0,2,0)$. Ponha as duas lado a lado e confira com o programa:

```python
import numpy as np

def tigela(q):
    r, a = q
    return np.array([r * np.cos(a), r * np.sin(a), r**2])

def jacobiano(f, q, h=1e-6):
    colunas = []
    for i in range(len(q)):
        passo = np.zeros(len(q))
        passo[i] = h
        colunas.append((f(q + passo) - f(q - passo)) / (2 * h))
    return np.column_stack(colunas)

q = np.array([2.0, 0.0])
J = jacobiano(tigela, q)
print(J.round(4))
print("velocidade:", (J @ np.array([0.1, 0.5])).round(4))
```

```text
[[1. 0.]
 [0. 2.]
 [4. 0.]]
velocidade: [0.1 1.  0.4]
```

Afastar-se do eixo a 0,1 m/s faz subir a 0,4 m/s. Girar a 0,5 rad/s, a 2 m do eixo, dá 1 m/s de lado. Esse mesmo código calcula o Jacobiano de um braço em [Jacobiano e singularidades](/bracos/jacobiano/).

Linearizar um robô inteiro é isto, e você vai fazer em [Estado: a memória do sistema](/fisica/estado/). Junte em $\mathbf x$ os números que descrevem o robô agora (o ângulo e o giro, por exemplo) e em $\mathbf u$ o que o motor manda. A função $\mathbf f$ devolve a taxa de cada um: $\dot{\mathbf x}=\mathbf f(\mathbf x,\mathbf u)$. Derivar $\mathbf f$ em relação a $\mathbf x$ dá uma matriz, que se chama $A$; em relação a $\mathbf u$, outra, que se chama $B$.

## Fundo, topo ou sela

Onde o gradiente é zero, o terreno está plano naquele ponto. Pode ser fundo, topo ou uma terceira coisa: a **sela**. Em $f=x^2-y^2$, na origem, andar em $x$ sobe e andar em $y$ desce.

![Na sela, os dois cortes têm curvaturas opostas, embora o gradiente seja zero.](/midia/a05.png)

[A sela está no minuto 1:15 do filme](/midia/hd-01-matematica.mp4). A Hessiana denuncia o caso: se $\Delta^TH\Delta$ é positivo em toda direção, é mínimo; se negativo em toda direção, máximo; se depende da direção, sela. Verificar "toda direção" parece trabalhoso, mas bastam os autovalores, tema do próximo capítulo. Quando há zeros entre eles, o teste não decide.

<cena-3d nome="fundo-topo-ou-sela"></cena-3d>

## Onde isso falha

Pode pular na primeira leitura. O resumo: em terreno suave, tudo acima vale; em função com quina ou salto, desconfie do plano.

Ter as duas parciais **não** garante que o plano funcione. Tome $f=xy/(x^2+y^2)$, com valor zero na origem. Nos eixos ela vale zero, então as duas parciais existem e são nulas. O plano prevê zero em volta. Mas na diagonal $y=x$ a função vale 1/2, por mais perto que você chegue. Nem contínua ela é.

A exigência correta é que o erro, dividido pelo tamanho do passo, vá a zero em qualquer direção. A função então se diz **diferenciável**. Parciais contínuas em volta do ponto bastam para isso.

```python
import sympy as sp

x, y, t = sp.symbols("x y t", real=True)
f = x**2 + 2 * x * y
caminho = {x: t, y: t**2}

pela_cadeia = f.diff(x).subs(caminho) * 1 + f.diff(y).subs(caminho) * 2 * t
direto = f.subs(caminho).diff(t)
print(sp.expand(pela_cadeia), "|", sp.expand(direto))

sela = x**2 - y**2
H = sp.hessian(sela, (x, y))
print(H.tolist(), H.eigenvals())

estranha = x * y / (x**2 + y**2)
print("no eixo x:", sp.limit(estranha.subs(y, 0), x, 0))
print("na diagonal:", sp.limit(estranha.subs(y, x), x, 0))
```

```text
6*t**2 + 2*t | 6*t**2 + 2*t
[[2, 0], [0, -2]] {2: 1, -2: 1}
no eixo x: 0
na diagonal: 1/2
```

## Treino rápido

1. As parciais de $f=3x+2y$
2. As parciais de $f=x^2y$
3. As parciais de $f=x\operatorname{sen}y$
4. O gradiente de $x^2+3y^2$ em $(1,1)$
5. A direção unitária de maior subida no item 4
6. A inclinação do item 4 na direção $(0,1)$
7. A Hessiana de $x^2+xy+y^2$
8. O Jacobiano de $(x+y,\ xy)$
9. O Jacobiano de $A\mathbf x$, com $A$ constante
10. $\dot f$ para $f=xy$, com $x=t$ e $y=t^2$

<details>
<summary>Respostas do treino</summary>

1. 3 e 2
2. $2xy$ e $x^2$
3. $\operatorname{sen}y$ e $x\cos y$
4. $(2,\,6)$
5. $(2,6)/\sqrt{40}\approx(0{,}316;\ 0{,}949)$
6. 6
7. $\begin{bmatrix}2&1\\1&2\end{bmatrix}$
8. $\begin{bmatrix}1&1\\y&x\end{bmatrix}$
9. A própria $A$
10. $y\cdot1+x\cdot2t=3t^2$, igual à derivada de $t^3$

</details>

## Exercícios

**1.** Em $(2,1)$, no terreno $(x^2+y^2)/4$, qual a direção em que o robô anda sem subir nem descer? E qual o ângulo do chão com a horizontal?

<details>
<summary>Resposta 1</summary>

Perpendicular a $(1;\ 0{,}5)$: $(-1,2)/\sqrt5$ ou o oposto. O chão está inclinado $\arctan1{,}118\approx48{,}2°$. É bastante; um robô real provavelmente já estaria escorregando.

</details>

**2.** Para $f=x^2+2xy$ ao longo de $(t,\,t^2)$, calcule a taxa em $t=1$ e diga quanto vem de $x$ e quanto de $y$.

<details>
<summary>Resposta 2</summary>

As parciais em $(1,1)$ são $2x+2y=4$ e $2x=2$. As velocidades são 1 e $2t=2$. A taxa é $4+4=8$, metade de cada.

</details>

**3.** A distância a um farol na origem é $d=\sqrt{x^2+y^2}$. Encontre o gradiente. Qual é o módulo dele?

<details>
<summary>Resposta 3</summary>

$\nabla d=(x/d,\ y/d)$, vetor unitário que aponta para longe do farol. Módulo 1: afastar-se um metro aumenta a distância em um metro. Na origem não existe gradiente. Esse é o Jacobiano do sensor de distância que um filtro de localização usa.

</details>

**4.** Linearize $\ddot\theta=\tfrac g\ell\operatorname{sen}\theta+u$ em torno de $\theta=0$, com estado $(\theta,\omega)$. Escreva $A$ e $B$. (É uma haste de cabeça para baixo. Aqui $\mathbf f=(\omega,\ \tfrac g\ell\operatorname{sen}\theta+u)$.)

<details>
<summary>Resposta 4</summary>

$\mathbf f=(\omega,\ \tfrac g\ell\operatorname{sen}\theta+u)$. Derivando e avaliando em zero, $A=\begin{bmatrix}0&1\\g/\ell&0\end{bmatrix}$ e $B=\begin{bmatrix}0\\1\end{bmatrix}$. O cosseno de zero é 1. Em $\theta=180°$ o sinal de $g/\ell$ troca, e o pêndulo de cabeça para baixo vira um pêndulo comum.

</details>

**5.** Faça descida de gradiente em $f=x^2+10y^2$, partindo de $(1,1)$, com passo 0,05 e depois 0,11. O que acontece?

<details>
<summary>Resposta 5</summary>

Em cada passo, $x$ é multiplicado por $1-2p$ e $y$ por $1-20p$. Com 0,05: $x$ encolhe 10% por passo e $y$ zera no primeiro. Com 0,11: o fator de $y$ é −1,2 e ele explode. A direção mais curva limita o passo e a mais plana espera pacientemente. [Otimização: gradiente, Newton e Gauss–Newton](/controle/otimizacao/) resolve essa fila.

</details>

**Próximo:** [1.12 · Autovalores: as direções que a matriz não entorta](/matematica/autovalores-e-svd/)
