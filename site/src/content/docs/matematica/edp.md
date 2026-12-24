---
title: "X12 · Equações diferenciais parciais"
description: "Você desliga o motor e a carcaça continua esquentando. Motor desligado! Para entender, uma temperatura só não basta: é preciso saber quanto, onde e quando."
---

O robô termina a tarefa e você desliga o motor. Põe a mão na carcaça: morna. Um minuto depois, está **mais quente**. Com o motor desligado!

Não tem fantasma. A bobina lá dentro estava pelando, e o calor ainda estava a caminho. Para contar essa história, uma temperatura só não basta: é preciso saber quanto, **onde** e **quando**. A incógnita agora depende de duas coisas ao mesmo tempo, e a equação que manda nela tem derivadas nas duas. É uma equação diferencial **parcial**, EDP para os íntimos.

**Antes de começar:** [Equações diferenciais ordinárias](/matematica/edo/), derivada parcial, de [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/), e [Integrais: somar pequenos pedaços](/matematica/integrais/).

## Uma foto e um termômetro

Chame de $u(x,t)$ a temperatura no ponto $x$ de uma barra, no instante $t$. Há dois jeitos de olhar para ela:

* **Congele o tempo** e tire uma foto. Você vê a temperatura ao longo da barra. A inclinação da foto é $\partial u/\partial x$, em °C por metro.
* **Congele o lugar** e deixe um termômetro grudado ali. Você vê a temperatura subir e descer. A taxa é $\partial u/\partial t$, em °C por segundo.

Para encurtar, a gente escreve $u_x$ e $u_t$. Derivando duas vezes, $u_{xx}$ e $u_{tt}$.

**Na mão.** Para $u=x^2+3xt$: congele $t$ e derive em $x$, $u_x=2x+3t$. Congele $x$ e derive em $t$, $u_t=3x$. E de novo em $x$, $u_{xx}=2$.

### O que a segunda derivada está perguntando

Guarde esta leitura, porque ela serve para o capítulo inteiro. Pegue três pontos da foto, separados por $\Delta x$. A segunda derivada é aproximadamente

$$
u_{xx}\approx\frac{u_{\text{esq}}-2u+u_{\text{dir}}}{\Delta x^2}=\frac{2}{\Delta x^2}\left(\frac{u_{\text{esq}}+u_{\text{dir}}}{2}-u\right).
$$

Entre parênteses está "média dos vizinhos menos eu". Com vizinhos a 20 °C e você a 50 °C, dá −30: você está mais quente que a vizinhança. **A segunda derivada no espaço mede o quanto um ponto destoa dos vizinhos.** Cada equação abaixo diz o que acontece com quem destoa.

## Calor: quem destoa é puxado para a média

Corte a barra em fatias. Em [Equações diferenciais ordinárias](/matematica/edo/), a bobina e a carcaça trocavam calor na proporção da diferença. Agora são muitas fatias, e cada uma troca com as duas vizinhas:

$$
\dot u_j=\frac{\alpha}{\Delta x^2}\left(u_{j-1}-u_j\right)+\frac{\alpha}{\Delta x^2}\left(u_{j+1}-u_j\right)=\alpha\,\frac{u_{j-1}-2u_j+u_{j+1}}{\Delta x^2}.
$$

Afine as fatias. À direita aparece a segunda derivada, e nasce a **equação do calor**:

$$
\frac{\partial u}{\partial t}=\alpha\,\frac{\partial^2u}{\partial x^2}.
$$

$\alpha$ é a **difusividade térmica**, em m²/s. Vale $k/(\rho c)$: o quanto o material conduz, dividido pelo quanto ele precisa de calor para esquentar. No alumínio, perto de $10^{-4}$ m²/s. Em plásticos comuns, umas mil vezes menos, e é por isso que motor em suporte impresso cozinha.

**Na mão.** Fatias de 1 cm de alumínio: você a 50 °C, os dois vizinhos a 20 °C. A segunda derivada é $(20-100+20)/0{,}01^2=-600.000$ °C/m². Vezes $10^{-4}$, dá −60 °C por segundo. Você despenca, até ficar parecido com a vizinhança.

As unidades de $\alpha$ já contam um segredo: para o calor atravessar uma distância $L$, o tempo é da ordem de $L^2/\alpha$. O **quadrado** é cruel. Dobrou a distância, quadruplicou a espera.

## Onda: quem destoa é acelerado para a média

Estique a correia dentada de um eixo e dê um peteleco. Um pedacinho de comprimento $dx$ tem massa $\mu\,dx$. A correia puxa pelos dois lados com tração $F_T$, e a força vertical de cada lado é a tração vezes a inclinação ali. Se a correia estivesse reta, os dois puxões se cancelariam. Sobra a **diferença** de inclinação, que é a curvatura:

$$
\mu\,dx\;u_{tt}=F_T\,u_{xx}\,dx\quad\Rightarrow\quad\frac{\partial^2u}{\partial t^2}=c^2\,\frac{\partial^2u}{\partial x^2},\qquad c=\sqrt{\frac{F_T}{\mu}}.
$$

É a segunda lei de Newton, pedacinho por pedacinho. $c$ é a velocidade com que o peteleco viaja, em m/s.

Compare com o calor. O lado direito é o mesmo. A única diferença é um pontinho a mais no tempo: no calor, destoar define a **velocidade**; na onda, a **aceleração**. Quem tem aceleração chega à média embalado e passa direto. Agora em duas dimensões, com a mesma placa e a mesma cutucada:

<cena-3d nome="onda-e-calor"></cena-3d>

A onda vai, bate na borda e volta. O calor só derrete, e nunca desderrete. Rodar a equação da onda de trás para a frente dá outra onda. Rodar a do calor ao contrário seria a mancha se juntando sozinha, e qualquer errinho de medida viraria um pico gigante.

## Transporte: a forma vai embora de carona

Uma nuvem de fumaça passa pelo robô, levada por um vento de velocidade $c$. Se ela só é carregada, sem se espalhar, a concentração obedece a

$$
\frac{\partial u}{\partial t}+c\,\frac{\partial u}{\partial x}=0.
$$

A solução é a forma inicial deslizando: $u(x,t)=f(x-ct)$. Confira com a regra da cadeia: $u_t=-c\,f'$ e $u_x=f'$, e a soma dá zero. Um sensor 3 m adiante, com vento de 1,5 m/s, lê a mesma história com 2 s de atraso. Correia transportadora, água em mangueira e trânsito numa avenida começam por aqui.

Quando o vento carrega o próprio vento, isto é, $c$ vira $u$, a conta complica de verdade. É a origem da dificuldade de [Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/) e de [CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/).

## Laplace e Poisson: quando ninguém mais destoa

Espere bastante. A placa quente, com as bordas mantidas em temperaturas fixas, para de mudar. Com $u_t=0$, sobra

$$
\frac{\partial^2u}{\partial x^2}+\frac{\partial^2u}{\partial y^2}=0.
$$

É a **equação de Laplace**, também escrita $\nabla^2u=0$. Se há uma fonte de calor $f$ espalhada pela placa, o lado direito vira $-f/k$ e ela passa a se chamar **Poisson**.

Na barra, $u_{xx}=0$ só tem solução reta: ponta a 80 °C, ponta a 20 °C, meio a 50 °C. Em duas dimensões, a leitura dos vizinhos fica ótima: **cada ponto é a média da vizinhança**. Daí sai uma consequência que vale ouro. Um ponto lá dentro não pode ser mais baixo que todos os vizinhos, porque a média deles seria maior que ele. Não há buraco no meio do terreno.

### Um campo potencial sem armadilha

Um jeito popular de planejar caminho é inventar uma altura: o destino puxa, os obstáculos empurram, e o robô desce a ladeira. O defeito clássico é que a soma de puxões e empurrões cria buracos, e o robô estaciona no fundo de um corredor em U.

Use Laplace. Ponha altura 1 nas paredes, 0 no destino, e faça cada casa livre ser a média das quatro vizinhas. O único fundo possível é o destino:

```python
import numpy as np

mapa = [
    "####################",
    "#                  #",
    "#      ######      #",
    "#           #      #",
    "#        S  #    G #",
    "#           #      #",
    "#      ######      #",
    "#                  #",
    "####################",
]
casas = np.array([list(linha) for linha in mapa])
parede = casas == "#"
destino = tuple(np.argwhere(casas == "G")[0])
robo = tuple(np.argwhere(casas == "S")[0])

altura = np.ones(casas.shape)
for _ in range(20000):
    vizinhos = sum(np.roll(altura, passo, eixo) for passo in (1, -1) for eixo in (0, 1))
    altura = np.where(parede, 1.0, vizinhos / 4)
    altura[destino] = 0.0

passos = 0
while robo != destino and passos < 200:
    candidatos = [(robo[0] + a, robo[1] + b) for a, b in [(1, 0), (-1, 0), (0, 1), (0, -1)]]
    robo = min(candidatos, key=lambda casa: altura[casa])
    passos += 1
    if robo != destino:
        casas[robo] = "."

print("\n".join("".join(linha) for linha in casas))
print("chegou:", robo == destino, " passos:", passos)
```

```text
####################
#                  #
#      ######      #
#           #      #
#     ...S  #   .G #
#     .     #  ..  #
#     .###### ..   #
#     .........    #
####################
chegou: True  passos: 20
```

O robô começou em S, dentro do U, com o destino G do outro lado da parede, e **saiu para trás** antes de dar a volta. O preço: longe do destino, a altura fica quase igual a 1 em todo lugar, e a ladeira some nas casas decimais. Em mapa grande, isso quebra. [Planejamento](/robos-moveis/planejamento/) traz os métodos mais usados, e a matemática dos campos está em [Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/).

## O que falta dizer: começo e bordas

Uma EDO precisava de um número para escolher a solução. Uma EDP precisa de uma **foto inteira** no começo (duas na onda, posição e velocidade) e de uma regra em cada borda, o tempo todo:

| Condição de contorno | Em contas | Na bancada |
| --- | --- | --- |
| valor fixo (Dirichlet) | $u=20$ | ponta presa num bloco enorme a 20 °C; correia presa na polia |
| fluxo fixo (Neumann) | $u_x=0$ | ponta isolada: nada entra, nada sai |
| mistura (Robin) | $-k\,u_x=h_c\,(u-u_{\text{ar}})$ na ponta direita | ponta resfriada pelo ar |

Trocar a borda muda a resposta tanto quanto trocar a equação. A barra com as pontas em 0 °C esfria até zero. A mesma barra com as pontas isoladas só redistribui o calor e para na média.

## Resolver no papel: o primeiro modo

Barra de alumínio de $L=10$ cm, $\alpha=10^{-4}$ m²/s, pontas presas à temperatura ambiente. Meça $u$ a partir do ambiente, para as pontas ficarem em $u=0$. Tente uma solução que seja um produto: uma forma vezes um tempo,

$$
u(x,t)=X(x)\,T(t).
$$

Ponha na equação do calor: $X\dot T=\alpha X''T$. Divida por $\alpha XT$:

$$
\frac{\dot T}{\alpha T}=\frac{X''}{X}.
$$

Pare aqui e olhe. O lado esquerdo só depende de $t$; o direito, só de $x$. Se você mexer só no $x$, o esquerdo não muda, então o direito também não pode mudar. Os dois são **a mesma constante**. Chame de $-\lambda^2$; o sinal negativo é o que permite às duas pontas serem zero. A EDP virou duas EDOs, que você já sabe resolver:

$$
X''=-\lambda^2X\ \Rightarrow\ X=A\cos\lambda x+B\operatorname{sen}\lambda x,\qquad\dot T=-\alpha\lambda^2T\ \Rightarrow\ T=e^{-\alpha\lambda^2t}.
$$

Agora as bordas. $X(0)=0$ mata o cosseno. $X(L)=0$ exige $\operatorname{sen}\lambda L=0$, então $\lambda=n\pi/L$, com $n=1,2,3\ldots$ Só algumas formas cabem na barra, como só algumas notas cabem numa corda. A primeira é uma lombada:

$$
u_1=B\operatorname{sen}\left(\frac{\pi x}{L}\right)e^{-t/T_1},\qquad T_1=\frac{L^2}{\pi^2\alpha}=\frac{0{,}01}{9{,}87\times10^{-4}}\approx10{,}1\ \text{s}.
$$

A cada 10 s, sobram 37% do calor. A segunda forma, com duas lombadas, morre em $T_1/4$, e a terceira em $T_1/9$. Detalhe fino some depressa, forma larga demora. É o derretimento que você viu na cena.

E se a barra começar toda a 60 °C acima do ambiente, que não é uma lombada? **Fourier** percebeu que dá para montar qualquer forma razoável somando essas senoides. Para achar o tamanho da primeira, multiplique a foto inicial pela lombada e integre, que é o [produto escalar](/matematica/vetores/) das funções:

$$
B_1=\frac2L\int_0^L60\operatorname{sen}\left(\frac{\pi x}{L}\right)dx=\frac{4\cdot60}{\pi}\approx76{,}4.
$$

As formas pares dão zero, por simetria, e as ímpares dão $B_n=240/(n\pi)$. Quantas dessas parcelas importam no centro da barra?

```python
import numpy as np

L, alfa, inicial = 0.10, 1e-4, 60.0

def centro(t, modos):
    total = 0.0
    for n in range(1, 2 * modos, 2):                    # só os ímpares
        tamanho = 4 * inicial / (n * np.pi)
        forma = np.sin(n * np.pi / 2)                   # x = L/2
        total += tamanho * forma * np.exp(-alfa * (n * np.pi / L)**2 * t)
    return total

for t in [0.5, 2, 5, 10, 20]:
    print(f"t = {t:4} s   1 modo: {centro(t, 1):6.2f}   200 modos: {centro(t, 200):6.2f}")
```

```text
t =  0.5 s   1 modo:  72.72   200 modos:  60.00
t =    2 s   1 modo:  62.71   200 modos:  58.51
t =    5 s   1 modo:  46.64   200 modos:  46.34
t =   10 s   1 modo:  28.47   200 modos:  28.47
t =   20 s   1 modo:  10.61   200 modos:  10.61
```

A 0,5 s, um modo só diz bobagem: 73 °C numa barra que nunca passou de 60. A partir de 5 s ele acerta com erro menor que meio grau, e aos 10 s já não dá para distinguir. Depois de um tempinho, **o primeiro modo é a história inteira**. Por isso, modelos simples de temperatura de motor, com uma constante de tempo só, funcionam tão bem.

**E a onda?** A separação é idêntica, só que $\ddot T=-c^2\lambda^2T$ oscila em vez de morrer. A frequência do primeiro modo é $f_1=c/(2L)$. Uma correia com 0,30 m livres, 8 g por metro e 30 N de tração tem $c=\sqrt{30/0{,}008}=61{,}2$ m/s e vibra a 102 Hz. Tem gente que regula a tensão da correia de máquina assim: dá um peteleco e mede a nota com o celular.

## Resolver no computador: fatias de espaço e de tempo

A fórmula bonita pede barra uniforme e borda comportada. No mundo real, volte para as fatias. Com fatias de $\Delta x$ e passos de $\Delta t$, use Euler no tempo:

$$
u_j^{\text{novo}}=u_j+r\left(u_{j-1}-2u_j+u_{j+1}\right),\qquad r=\frac{\alpha\,\Delta t}{\Delta x^2}.
$$

Isso são **diferenças finitas**. Tudo cabe no número $r$, que não tem unidade.

**Na mão.** Uma fatia a 100 °C no meio de fatias a zero, um passo:

| $r$ | Antes | Depois |
| ---: | --- | --- |
| 0,25 | 0, 0, 100, 0, 0 | 0, 25, 50, 25, 0 |
| 0,5 | 0, 0, 100, 0, 0 | 0, 50, 0, 50, 0 |
| 1 | 0, 0, 100, 0, 0 | 0, 100, **−100**, 100, 0 |

Na última linha o ponto quente ficou *mais frio que todo mundo*. Calor nenhum faz isso. Escreva a conta de outro jeito, $u_j^{\text{novo}}=(1-2r)\,u_j+r\,u_{j-1}+r\,u_{j+1}$, e o crime aparece: com $r>\tfrac12$, o seu próprio peso é negativo e aquilo não é mais uma média.

Para ver se o erro cresce, teste a pior foto possível, o zigue-zague $+1,-1,+1,-1$. Cada vizinho vale $-u_j$, então

$$
u_j^{\text{novo}}=u_j+r(-u_j-2u_j-u_j)=(1-4r)\,u_j.
$$

Para não crescer, $|1-4r|\le1$, o que dá a **condição de estabilidade**

$$
\frac{\alpha\,\Delta t}{\Delta x^2}\le\frac12.
$$

É a mesma explosão de Euler de [Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/), agora com o zigue-zague entre vizinhos como o modo mais nervoso. Na nossa barra, com 20 fatias de 5 mm, o limite é $\Delta t=0{,}125$ s. Passe dele e veja:

<cena-3d nome="calor-que-explode"></cena-3d>

```python
import numpy as np

L, alfa, fatias = 0.10, 1e-4, 20
dx = L / fatias

def simular(dt, duracao=20.0):
    u = np.zeros(fatias + 1)
    u[9:12] = 60.0                                      # 3 pontos quentes no meio
    r = alfa * dt / dx**2
    for _ in range(round(duracao / dt)):
        u[1:-1] = u[1:-1] + r * (u[:-2] - 2 * u[1:-1] + u[2:])
    return r, np.abs(u).max()

for dt in [0.01, 0.05, 0.125, 0.13, 0.16]:
    r, maior = simular(dt)
    print(f"dt = {dt:5.3f} s   r = {r:.2f}   maior |u| aos 20 s = {maior:.3g}")
```

```text
dt = 0.010 s   r = 0.04   maior |u| aos 20 s = 2.49
dt = 0.050 s   r = 0.20   maior |u| aos 20 s = 2.48
dt = 0.125 s   r = 0.50   maior |u| aos 20 s = 3.23
dt = 0.130 s   r = 0.52   maior |u| aos 20 s = 1.31e+05
dt = 0.160 s   r = 0.64   maior |u| aos 20 s = 2.27e+24
```

De 0,125 para 0,13 s, a diferença é de 5 milésimos de segundo no passo e de quarenta mil vezes na temperatura. E repare na linha do meio: exatamente no limite ele não explode, mas o zigue-zague também não morre, e a resposta sai 30% errada. Fique com folga.

O preço dói mais do que parece. Cortou $\Delta x$ pela metade para ver melhor? O $\Delta t$ precisa cair **quatro** vezes, e o trabalho total sobe oito. Em duas dimensões, o limite cai para $\tfrac14$. A saída é o método implícito, que resolve um sistema linear por passo e não explode com passo nenhum. Não explodir, claro, não é o mesmo que acertar.

### Informação também tem limite de velocidade

Para transporte e onda, a condição é outra. Em um passo, cada fatia só conversa com a vizinha. Se a fumaça de verdade anda mais que uma fatia por passo, a conta não tem como saber que ela chegou. É a condição **CFL**, de Courant, Friedrichs e Lewy:

$$
C=\frac{c\,\Delta t}{\Delta x}\le1.
$$

Para o transporte com $c>0$, olhe a vizinha de onde vem o vento: $u_j^{\text{novo}}=u_j-C\,(u_j-u_{j-1})$.

```python
import numpy as np

def fumaca(C, vento=1.0, dx=0.1, duracao=5.0):
    x = np.arange(0, 10, dx)
    u = np.where((x > 0.95) & (x < 2.05), 1.0, 0.0)     # nuvem entre 1 e 2 m
    for _ in range(round(duracao * vento / (C * dx))):
        u[1:] = u[1:] - C * (u[1:] - u[:-1])
    return u.max(), (x * u).sum() / u.sum()

for C in [0.5, 1.0, 1.25]:
    pico, meio = fumaca(C)
    print(f"C = {C:4.2f}   pico = {pico:9.3g}   centro da nuvem = {meio:.2f} m")
```

```text
C = 0.50   pico =     0.729   centro da nuvem = 6.50 m
C = 1.00   pico =         1   centro da nuvem = 6.50 m
C = 1.25   pico =  9.52e+05   centro da nuvem = 6.50 m
```

Em 5 s, a 1 m/s, a nuvem que estava em 1,5 m deve chegar a 6,5 m, com pico 1. Com $C=1$ ela chega intacta. Com $C=0{,}5$ chega ao lugar certo, mas **borrada**: a grade inventou uma difusão que o vento não tem. Com $C=1{,}25$ o centro ainda parece certo e o pico virou absurdo. Olhar um número só engana.

**Mude e preveja.** No código do calor, troque `fatias` para 40 e mantenha os mesmos `dt`. Quais linhas explodem agora? (O limite cai para 0,031 s. Só a primeira sobrevive.)

## Uma EDP que toma decisões

Pode pular na primeira leitura. Esta seção é a ponte para a [Parte 8](/rl/), e fica mais fácil depois de [Equação de Bellman e programação dinâmica](/rl/bellman/).

Até aqui $u$ era temperatura ou altura. Agora imagine que $V(x)$ é o **preço de estar no estado $x$**: o custo total até o fim da tarefa, se você fizer tudo do melhor jeito possível daqui para a frente. Quem está perto do alvo paga pouco. Se alguém entregasse esse mapa de preços, controlar seria descer a ladeira.

Como achar $V$? Pense em um passo curto $\Delta t$. O melhor custo daqui é o custo do passo mais o melhor custo de onde você for parar:

$$
V(x)=\min_u\left[\ell(x,u)\,\Delta t+V\big(x+f(x,u)\,\Delta t\big)\right].
$$

$\ell$ é o custo por segundo e $\dot x=f(x,u)$ é o robô, com comando $u$ (que aqui não é mais temperatura). Troque $V$ lá na frente pela tangente, $V+V_xf\,\Delta t$, cancele o $V$ dos dois lados, divida por $\Delta t$ e deixe-o encolher:

$$
0=\min_u\left[\ell(x,u)+\frac{\partial V}{\partial x}\,f(x,u)\right].
$$

É a **equação de Hamilton-Jacobi-Bellman**, HJB. Em português: na melhor escolha, o que você gasta por segundo é exatamente a velocidade com que o preço cai. Não existe desconto escondido. Se a tarefa tem hora para acabar, $V$ também depende do tempo e o zero da esquerda vira $-\partial V/\partial t$.

**Na mão.** Robô de brinquedo $\dot x=u$, custo por segundo $x^2+u^2$: erro custa, esforço também.

1. Derive o que está entre colchetes em $u$: $2u+V_x=0$, então $u=-V_x/2$.
2. Volte com ele: $0=x^2-V_x^2/4$.
3. Chute $V=px^2$. Então $V_x=2px$, e $0=x^2-p^2x^2$. O preço é positivo, logo $p=1$.
4. O comando é $u=-x$. Saiu uma realimentação proporcional, e ninguém a pôs ali.

Com passo $\Delta t$ de verdade, a mesma conta feita em rodadas é a **programação dinâmica**. Ela deve chegar a $p=1$ quando o passo encolhe:

```python
def preco(dt):
    p = 0.0
    for _ in range(round(40 / dt)):
        p = dt + p / (1 + p * dt)
    return p, p / (1 + p * dt)

for dt in [1.0, 0.1, 0.01, 0.001]:
    p, ganho = preco(dt)
    print(f"passo {dt:5} s   p = {p:.4f}   ganho = {ganho:.4f}")
```

```text
passo   1.0 s   p = 1.6180   ganho = 0.6180
passo   0.1 s   p = 1.0512   ganho = 0.9512
passo  0.01 s   p = 1.0050   ganho = 0.9950
passo 0.001 s   p = 1.0005   ganho = 0.9995
```

A primeira linha, 1,618, é o número que aparece em [Equação de Bellman e programação dinâmica](/rl/bellman/), onde esse mesmo problema é resolvido em passos de 1. As outras descem até a resposta da EDP. Com modelo linear e custo quadrático, $V$ é sempre uma parábola e você cai no [LQR](/controle/lqr/).

Então por que não resolver a HJB para tudo? Conte as casas da grade. Com 100 casas por variável, o R180 e seus 4 estados pedem 100 milhões. Um braço de seis juntas tem 12 estados: $10^{24}$. É a **maldição da dimensionalidade**. O aprendizado por reforço entra por essa fresta: em vez de preencher a tabela, treina uma rede para aproximar $V$ só nos lugares por onde o robô passa.

## Onde isso aparece no robô

| Problema | Equação | O que você tira dela |
| --- | --- | --- |
| motor e driver esquentando | calor | quanto tempo dá para abusar da corrente |
| correia, cabo | onda | frequência que não pode ser excitada |
| braço fino, haste de câmera | viga: $\mu\,u_{tt}+EI\,u_{xxxx}=0$ | as vibrações que o controle não vê |
| vento, água, hélice | Navier–Stokes, em [CFD](/aprofundamentos/cfd/) | sustentação, arrasto, rajada |
| caminho entre obstáculos | Laplace | uma ladeira sem buracos falsos |
| melhor decisão | HJB | o mapa de preços |

Na viga aparece a **quarta** derivada. A primeira é a inclinação e a segunda é a curvatura, que pede um momento, como em [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/). As outras duas transformam esse momento em força sobre cada pedacinho. A onda numa viga tem um costume próprio: ondulação curta corre mais que a comprida, e o peteleco se desmancha no caminho.

Na prática, quase ninguém carrega uma EDP dentro do controlador. A gente separa em modos, guarda os dois ou três primeiros e volta a ter um punhado de EDOs. A EDP serve para saber **quais** guardar.

## Onde isso falha

Tudo aqui supôs material uniforme e coeficiente constante. Um motor tem cobre, verniz, ímã e ar em camadas, e quem domina costuma ser o contato entre elas, que ninguém sabe direito quanto vale. Um modelo com dois ou três blocos, ajustado com medições, muitas vezes ganha de uma malha caprichada com dados chutados.

E a equação do calor tem uma mentirinha embutida: ao aquecer uma ponta, a outra sente na mesma hora, ainda que seja um bilionésimo de grau. Velocidade infinita. Na escala de um robô isso não faz diferença, mas é bom saber que todo modelo exagera em algum canto.

## Treino rápido

1. Para $u=x^2t$, calcule $u_x$, $u_t$ e $u_{xx}$.
2. Vizinhos a 40 e 60 °C, e você a 50 °C. Pela equação do calor, você esquenta?
3. A unidade de $\alpha$ em $u_t=\alpha u_{xx}$
4. Barra parada no tempo, pontas a 10 e 90 °C. Temperatura a um quarto do caminho, a partir da ponta fria?
5. Verifique que $u=(x-3t)^2$ resolve $u_t+3u_x=0$.
6. O calor leva 10 s para atravessar uma peça. E uma peça três vezes mais grossa?
7. $\alpha=10^{-4}$ m²/s e $\Delta x=1$ mm. Maior $\Delta t$ estável em 1D?
8. Som no ar a 340 m/s, $\Delta x=1$ cm. Maior $\Delta t$ pela CFL?

<details>
<summary>Respostas do treino</summary>

1. $2xt$, $x^2$ e $2t$
2. Não. Você é a média deles, $u_{xx}=0$, e nada muda
3. m²/s
4. 30 °C
5. $u_t=-6(x-3t)$ e $3u_x=6(x-3t)$. Soma zero
6. 90 s
7. $\Delta x^2/(2\alpha)=10^{-6}/(2\times10^{-4})=0{,}005$ s
8. $0{,}01/340\approx29$ µs

</details>

## Exercícios

**1.** Mostre que $u=e^{-4t}\operatorname{sen}(2x)$ resolve $u_t=u_{xx}$. Que borda ela respeita em $x=0$ e em $x=\pi/2$?

<details>
<summary>Resposta 1</summary>

$u_t=-4u$. Derivando duas vezes em $x$, $u_{xx}=-4e^{-4t}\operatorname{sen}2x=-4u$. São iguais. Em $x=0$, $\operatorname{sen}0=0$; em $x=\pi/2$, $\operatorname{sen}\pi=0$. As duas pontas ficam em zero o tempo todo.

</details>

**2.** Faça à mão dois passos de diferenças finitas com $r=0{,}25$ para as fatias 0, 80, 0, 0, 0, com as pontas fixas em zero.

<details>
<summary>Resposta 2</summary>

A regra é metade de você mais um quarto de cada vizinho. Primeiro passo: 0, 40, 20, 0, 0. Segundo: na segunda fatia, $20+0+5=25$; na terceira, $10+10+0=20$; na quarta, $0+5+0=5$. Fica 0, 25, 20, 5, 0. A soma caiu de 80 para 50, porque a ponta fria está sugando calor.

</details>

**3.** A barra do capítulo é trocada por uma de aço, com $\alpha=1{,}2\times10^{-5}$ m²/s e o mesmo comprimento. Qual é a nova constante de tempo do primeiro modo? Que comprimento de aço teria os mesmos 10,1 s?

<details>
<summary>Resposta 3</summary>

$T_1=0{,}01/(9{,}87\times1{,}2\times10^{-5})\approx84$ s, oito vezes mais lenta. Para voltar a 10,1 s, $L^2$ precisa cair pelo fator $0{,}12$, então $L=0{,}1\sqrt{0{,}12}=0{,}035$ m. Três centímetros e meio de aço isolam no tempo tanto quanto dez de alumínio.

</details>

**4.** A correia do texto vibra a 90 Hz em vez de 102 Hz. Qual é a tração?

<details>
<summary>Resposta 4</summary>

$c=2Lf=0{,}6\times90=54$ m/s e $F_T=\mu c^2=0{,}008\times2.916=23{,}3$ N. A frequência caiu 12% e a tração, 22%, porque ela vai com o quadrado.

</details>

**5.** Resolva a HJB para $\dot x=u$ com custo $x^2+\rho u^2$, com $\rho>0$. O que acontece com o ganho quando o esforço fica caro?

<details>
<summary>Resposta 5</summary>

Do mínimo, $2\rho u+V_x=0$, então $u=-V_x/(2\rho)$. De volta: $0=x^2-V_x^2/(4\rho)$. Com $V=px^2$, $p^2=\rho$ e $p=\sqrt\rho$. O comando é $u=-(p/\rho)x=-x/\sqrt\rho$. Esforço quatro vezes mais caro, ganho pela metade: o controlador fica econômico e preguiçoso.

</details>

**6.** No planejador do capítulo, por que a parede vale 1 e não um empurrão somado, e por que o robô nunca entra nela?

<details>
<summary>Resposta 6</summary>

Porque 1 é o valor máximo e, pela regra da média, toda casa livre ligada ao destino fica abaixo de 1. O robô vai sempre para o vizinho mais baixo, e a parede é o mais alto que existe. Somar empurrões estragaria a regra da média, e os buracos falsos voltariam.

</details>

**Próximo:** [Z1 · Preparar o ambiente: Python, NumPy, SymPy e MuJoCo](/apendices/ambiente/)
