---
title: "7.10 · Pernas articuladas e quatro barras"
description: "Todo controle até aqui supôs uma perna dura como um cabo de vassoura. Só que o R180 tem um servo em cada perna, e ele abaixa e levanta. Quando soltei as pernas no…"
---

Todo controle até aqui supôs uma perna dura como um cabo de vassoura. Só que o R180 tem um servo em cada perna, e ele abaixa e levanta. Quando soltei as pernas no simulador e liguei o mesmo LQR que funcionava tão bem, o robô ficou em pé... zumbindo. O torque ia e voltava 35 vezes por segundo. O que a perna tem que a conta não viu?

**Antes de começar:** [LQR e LQG no R180](/r180/lqr-e-lqg/), [Cinemática inversa: dois cotovelos](/bracos/cinematica-inversa/) e [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/).

## Comece pela perna mais fácil: um tubo que estica

Imagine uma perna telescópica de comprimento ℓ, inclinada de θ em relação à vertical. A altura da massa é z = ℓ cos θ.

![Uma perna que muda de altura, com trecho fixo e extensão](/midia/b33.png)

_A numeração na imagem é de uma edição anterior. [Veja o trecho em vídeo a partir de 12:48](/midia/robotica-manim.mp4)._

Esticar 2 cm levanta 2 cm? Só com a perna em pé. Se θ fica parado, a altura muda cos θ para cada unidade de ℓ. A 60°, cos θ = 0,5 e os 2 cm viram 1 cm.

Agora ponha essa perna numa base de massa M, na posição s, com a massa m na ponta. A força F empurra a base e a força U estica a perna. Escreva c = cos θ e h = sen θ. A massa está em x = s + ℓh e z = ℓc. Derivando duas vezes e olhando a aceleração em duas direções:

- **ao longo da perna:** $h\ddot s+\ddot\ell-\ell\dot\theta^2$. Nessa direção agem U, para fora, e gc, para dentro;
- **atravessado na perna:** $c\ddot s+\ell\ddot\theta+2\dot\ell\dot\theta$. Aí só o peso age, com gh.

A terceira equação é F empurrando o conjunto inteiro na horizontal. As três juntas:

$$
\begin{aligned}
(M+m)\ddot s+m\ell c\,\ddot\theta+mh\,\ddot\ell&=F+m(\ell h\dot\theta^2-2\dot\ell c\,\dot\theta)\\
c\,\ddot s+\ell\ddot\theta&=gh-2\dot\ell\dot\theta\\
h\,\ddot s+\ddot\ell&=U/m-gc+\ell\dot\theta^2
\end{aligned}
$$

Confira o repouso: em pé e parado, a última dá U = mg. A perna segura o peso, como devia. E o termo 2ℓ̇θ̇ é o truque da patinadora: esticar ou encolher a perna enquanto o corpo gira muda o giro.

Para mudar a altura, a perna se comporta como massa, mola e amortecedor. Com m = 2 kg, b = 25 N·s/m e k = 120 N/m, ζ = 25/(2√240) = 0,807. Num degrau de 50 para 52 cm, ela passa do alvo em 1,37%, ou 0,27 mm.

![Altura simulada e referência](/midia/b36.png)

_A numeração na imagem é de uma edição anterior. [Vídeo a partir de 14:00](/midia/robotica-manim.mp4). As contas em SymPy estão no [caderno de derivações](/midia/derivacoes.ipynb)._

## Com joelho, a conta muda de cara

Numa perna com dois elos e joelho, ninguém estica nada: a altura vem dos ângulos. Com elos de 1 m e dobra β dividida por igual, z = 2 cos(β/2). Perto da perna esticada, a queda vale cerca de β²/4. Para baixar só 2 cm são precisos 16,2° de joelho.

Em geral, com a medido a partir da vertical inferior e b relativo, z = −l₁cos a − l₂cos(a + b). Com a perna toda esticada para cima, as duas derivadas de z dão zero: gire um pouquinho e a altura não muda. É por isso que você descansa com o joelho travado, e é por isso que um controle feito para a telescópica não serve no joelho. Até a ligação dos motores muda. Se o motor da roda está preso na canela e o outro no joelho, os torques entram nas coordenadas (s, a, b) pela matriz

$$
B_m=\begin{bmatrix}1/r&0\\1&0\\0&1\end{bmatrix}.
$$

Os projetos [Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/) e [Duas pernas com rodas](/projetos/projeto-duas-pernas/) levam cada versão até o fim.

## A perna do R180: um servo e um laço fechado

O R180 tem só um servo por perna. Quem dobra o joelho é a geometria: quatro peças ligadas em círculo, o famoso mecanismo de **quatro barras**. O corpo é uma delas. As outras são coxa, biela e canela.

![O servo gira a coxa, a biela puxa a canela e a roda sobe](/midia/r180-quatro-barras.gif)

_À direita, o torque para segurar o peso parado. Leonardo Araujo dos Santos, CC BY 4.0._

Como achar a roda a partir do servo? Passo a passo:

1. o servo gira a coxa, e isso dá o joelho B;
2. o ponto C da canela está a uma distância fixa de B **e** a uma distância fixa do pino D no corpo. Dois círculos;
3. eles se cruzam em dois pontos, e escolhemos o do lado em que a perna foi montada;
4. B e C dizem quanto a canela girou, e a roda vai junto.

Se os círculos não se tocam, a perna não existe naquele ângulo. No robô de verdade, isso é um estalo de plástico.

Mova o servo e acompanhe os quatro passos.

<cena-3d nome="r180-quatro-barras"></cena-3d>

![As três poses, em milímetros](/midia/r180-tres-poses-da-perna.png)

_Origem no eixo do servo. Cinza tracejado: biela e pinos. Leonardo Araujo dos Santos, CC BY 4.0._

### Quanto o servo aguenta?

Pense em energia. Se o servo gira um pouquinho dq, a roda anda dz. Sem atrito, o trabalho do servo é o trabalho do peso: τ dq = F dz. Logo

$$
\tau=F\left|\frac{dz}{dq}\right|,\qquad F=\frac{0{,}29332\times9{,}81}{2}=1{,}44\ \text{N por perna}.
$$

Na pose neutra, dz/dq = 31,1 mm por radiano, e τ = 1,44 × 31,1 = 44,7 mN·m.

```python
import numpy as np

# Pontos da perna na pose neutra, em mm. Origem no eixo do servo, X à frente, Z para cima.
B0, C0, D0, E0 = np.array([(-16.0, -39.0), (-28.0, -39.0), (-25.0, -14.0), (0.0, -81.0)])
BC = np.linalg.norm(C0 - B0)
CD = np.linalg.norm(C0 - D0)

def girar(q, ponto):
    c, s = np.cos(q), np.sin(q)
    return np.array([ponto[0] * c + ponto[1] * s, -ponto[0] * s + ponto[1] * c])

def cruzar_circulos(P, raio_p, Q, raio_q, ramo):
    distancia = np.linalg.norm(Q - P)
    ao_longo = (raio_p**2 - raio_q**2 + distancia**2) / (2 * distancia)
    altura2 = raio_p**2 - ao_longo**2
    if altura2 < 0:
        raise ValueError("o laço não fecha")
    direcao = (Q - P) / distancia
    lado = np.array([-direcao[1], direcao[0]])
    return P + ao_longo * direcao + ramo * np.sqrt(altura2) * lado

RAMO = min((1, -1), key=lambda k: np.linalg.norm(cruzar_circulos(B0, BC, D0, CD, k) - C0))

def eixo_da_roda(q):
    B = girar(q, B0)
    C = cruzar_circulos(B, BC, D0, CD, RAMO)
    antes, agora = C0 - B0, C - B
    giro = np.arctan2(antes[1] * agora[0] - antes[0] * agora[1], antes @ agora)
    return B + girar(giro, E0 - B0)

def derivada(q, h=1e-6):
    return (eixo_da_roda(q + h) - eixo_da_roda(q - h)) / (2 * h)

forca = 0.29332 * 9.81 / 2                            # N em cada perna
for nome, graus in (("estendida", -15.994), ("neutra", 0.0), ("comprimida", 12.8)):
    q = np.radians(graus)
    x, z = eixo_da_roda(q)
    dx, dz = derivada(q)
    print(f"{nome:10} roda em ({x:5.2f}, {z:6.2f}) mm   dx/dq {dx:+5.1f}  dz/dq {dz:+5.1f} mm/rad   servo {forca * abs(dz):4.1f} mN·m")

baixo, alto = np.radians(-18), np.radians(-14)
for _ in range(50):
    meio = (baixo + alto) / 2
    if derivada(meio)[1] < 0:
        baixo = meio
    else:
        alto = meio
print(f"dz/dq troca de sinal em {np.degrees(meio):.2f}°")
```

Saída:

```text
estendida  roda em (-5.44, -86.84) mm   dx/dq +59.5  dz/dq  +2.8 mm/rad   servo  4.1 mN·m
neutra     roda em (-0.00, -81.00) mm   dx/dq  +0.6  dz/dq +31.1 mm/rad   servo 44.7 mN·m
comprimida roda em (-1.01, -72.96) mm   dx/dq  -8.0  dz/dq +40.2 mm/rad   servo 57.9 mN·m
dz/dq troca de sinal em -16.52°
```

Duas surpresas aqui. Quase esticada, a perna segura o peso praticamente de graça, porque dz/dq está perto de zero. É o joelho travado de novo! Mas a −16,52° ela passa do ponto e volta a encolher. E olhe o dx/dq dessa pose: 59,5. O servo gira e a roda anda para a frente em vez de subir. Por isso a perna para de esticar em −12°, perdendo só 0,7 mm de altura.

## Mudou a altura, mudou o equilíbrio

Mover a perna leva a roda para a frente ou para trás. O centro de massa também sai do lugar. O ângulo em que o robô para em pé, então, depende da altura:

| Servo | Inclinação de equilíbrio |
| --- | --- |
| −16° | −2,77° |
| −12° | −0,77° |
| 0° | +1,38° |
| +12,8° | +1,40° |

Quem usa um ganho só, com um equilíbrio só, vai tomar susto a cada flexão. A saída foi calcular nove LQRs, um para cada comprimento, e interpolar no meio do caminho. Chamam isso de **ganho programado**. Nas flexões simuladas, o eixo se afastou 29 mm, contra 90 mm com o ganho fixo.

![Flexões em pé, com o ganho acompanhando a altura](/midia/r180-flexao.gif)

_O servo usa até 64 mN·m dos 120 supostos. Leonardo Araujo dos Santos, CC BY 4.0._

Ele flexiona até em 0,6 s por ciclo sem cair, com o servo em 93 mN·m. Servo, atrito e rigidez são hipóteses minhas. Troquei uma de cada vez, em sete ensaios, e ele ficou em pé em todos.

## E o zumbido?

![À esquerda, o torque com o LQR anterior; à direita, com metade do esforço permitido](/midia/r180-vibracao-35hz.png)

_O título "caderno 10" na imagem se refere ao LQR projetado para a perna rígida. Leonardo Araujo dos Santos, CC BY 4.0._

O servo não é um bloco de aço. Empurre e ele cede um pouco, como mola. Então o R180 é, na verdade, duas massas ligadas por uma mola: embaixo a roda com motor, em cima o corpo. O motor empurra embaixo. O giroscópio sente em cima.

Imagine empurrar um amigo num balanço de olhos fechados, com alguém te avisando atrasado. No ritmo certo, cada empurrão ajuda. Atrasado meio ciclo, o empurrão que devia frear **acelera**. Acima do ritmo natural da mola é isso que acontece: o corpo se move ao contrário do que uma peça rígida faria, e o freio do controle vira acelerador.

![O mesmo empurrão com dois ganhos](/midia/r180-duas-massas-e-mola.gif)

_Câmera lenta, mola exagerada. Leonardo Araujo dos Santos, CC BY 4.0._

Um modelo com 0,1 kg e 0,3 kg já mostra tudo. O ritmo natural é √(k/μ), com μ = 0,1 × 0,3/0,4 = 0,075 kg. Para k = 1500 N/m, √20000 = 141,4 rad/s, ou 22,5 Hz.

```python
import numpy as np

m1, m2 = 0.1, 0.3                                     # kg: roda com motor e corpo

def pior_polo(ganho, mola=1500.0, amortecimento=0.8):
    """O sensor mede a massa 2 e a força entra na massa 1. Positivo: a oscilação cresce."""
    k, c = mola, amortecimento
    A = np.array([[0, 1, 0, 0],
                  [-k / m1, -c / m1, k / m1, c / m1],
                  [0, 0, 0, 1],
                  [k / m2, c / m2, -k / m2, -c / m2]])
    A[1] -= np.array([0, 0, 4 * ganho, ganho]) / m1
    polos = np.linalg.eigvals(A)
    pior = polos[polos.real.argmax()]
    return pior.real, abs(pior.imag) / (2 * np.pi)

reduzida = m1 * m2 / (m1 + m2)
print(f"ritmo natural da perna {np.sqrt(1500 / reduzida) / (2 * np.pi):.1f} Hz")
ganhos = np.arange(0.1, 6, 0.01)
limite = next(kd for kd in ganhos if pior_polo(kd)[0] > 0)
print(f"o tremor começa no ganho {limite:.2f}")
casos = {"ganho 30% acima do limite": {}, "mola 4 vezes mais dura": {"mola": 6000.0},
         "amortecimento dobrado": {"amortecimento": 1.6}}
for nome, troca in casos.items():
    real, hertz = pior_polo(1.3 * limite, **troca)
    print(f"{nome:26} parte real {real:+5.2f}  {'cresce' if real > 0 else 'morre'}, {hertz:.1f} Hz")
```

Saída:

```text
ritmo natural da perna 22.5 Hz
o tremor começa no ganho 4.28
ganho 30% acima do limite  parte real +1.59  cresce, 22.6 Hz
mola 4 vezes mais dura     parte real +1.61  cresce, 45.1 Hz
amortecimento dobrado      parte real -3.74  morre, 22.6 Hz
```

![Com mola, o ganho tem um teto; na peça rígida, não](/midia/r180-limite-do-ganho.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Endurecer a mola não resolveu: o tremor só mudou de nota. Amortecer resolveu. Baixar o ganho também, e foi o que fiz no R180 simulado. O torque que o LQR aceita gastar caiu de 12,5 para 6 mN·m, e a vibração sumiu do ensaio. Filtrar o giroscópio parecia mais esperto e piorou, porque todo filtro atrasa.

**Mude e preveja:** ponha o sensor na mesma massa que recebe a força, trocando `[0, 0, 4 * ganho, ganho]` por `[4 * ganho, ganho, 0, 0]`. O que acontece com o teto? O `next` vai parar com erro, reclamando que não achou nenhum. É essa a resposta.

Para simular o laço no MuJoCo há uma pegadinha. Ele monta o robô como árvore, sem círculos. O laço se fecha com uma restrição do tipo `connect`, que prende um ponto e deixa girar. Com `weld`, que solda, o joelho trava.

## Onde isso falha

Os 35 Hz dependem de um servo que eu supus: 3,0 N·m/rad de rigidez e 0,12 N·m de torque máximo. O servo real tem folga, esquenta e perde força com a bateria. Ele também não conta em que ângulo está de fato, só recebe o pedido. Com o robô montado, a primeira medição é gravar o giroscópio e procurar o pico de frequência.

## Treino rápido

1. A perna está a 60° da vertical e estica 2 cm. Quanto sobe?
2. Por que descansar com o joelho travado cansa menos?
3. dz/dq vale 40 mm/rad e a força é 1,44 N. Qual o torque?
4. A mola ficou quatro vezes mais dura. O tremor sumiu?
5. No MuJoCo, o laço fecha com `connect` ou `weld`?

<details>

<summary>Respostas do treino</summary>

1. 1 cm.
2. Quase esticada, a altura mal muda com o ângulo, e o torque é pequeno.
3. Cerca de 58 mN·m.
4. Não. Só dobrou de frequência.
5. Com `connect`. O `weld` trava o joelho.

</details>

## Exercícios

**1.** O robô ganha 100 g de carga no corpo. Quanto o servo segura na pose comprimida? Passa dos 120 mN·m supostos?

<details>
<summary>Resposta 1</summary>

Cada perna leva 0,39332 × 9,81/2 = 1,93 N. Vezes 40,2 mm dá 77,6 mN·m. Ainda sobra, com o robô parado.

</details>

**2.** Com rigidez de 3,0 N·m/rad, quantos graus o servo cede na pose neutra?

<details>
<summary>Resposta 2</summary>

0,0447/3,0 = 0,0149 rad = 0,85°. No simulador completo deu 0,78°.

</details>

**3.** Na perna telescópica, troque b para 10 N·s/m, com m = 2 kg e k = 120 N/m. Quanto ela passa do alvo num degrau de 2 cm?

<details>
<summary>Resposta 3</summary>

ζ = 10/(2√240) = 0,323. O excesso é $e^{-\pi\zeta/\sqrt{1-\zeta^2}}\approx0{,}34$, uns 6,9 mm. Agora ela quica.

</details>

**4.** Por que uma mola quatro vezes mais dura levou o tremor de 22,6 para 45,1 Hz?

<details>
<summary>Resposta 4</summary>

O ritmo natural vai com a raiz da rigidez, e √4 = 2. A frequência dobra. O controle ideal do exemplo reage igual em qualquer frequência, então acompanha a mola até lá. Um motor real, com atraso, talvez não acompanhasse.

</details>

**Próximo:** [Qual controlador escolher](/r180/comparacao/)
