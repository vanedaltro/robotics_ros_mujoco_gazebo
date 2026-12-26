---
title: "5.15 · Estabilidade, Lyapunov e controle não linear"
description: "Solte uma bolinha dentro de uma tigela. Ela vai parar no fundo. Você não resolveu nenhuma equação e tem certeza absoluta. De onde vem essa certeza?"
---

Solte uma bolinha dentro de uma tigela. Ela vai parar no fundo. Você não resolveu nenhuma equação e tem certeza absoluta. De onde vem essa certeza?

Vem da energia: enquanto a bolinha se mexe, o atrito cobra, e só existe um lugar onde a conta zera. Em 1892, Aleksandr Lyapunov transformou esse palpite em prova. Neste capítulo a gente usa a prova dele num pêndulo, erra o modelo de propósito, satura o motor e vê o que sobra de pé.

**Antes de começar:** [energia](/fisica/energia-e-impulso/), [linearização e polos](/controle/espaco-de-estados/) e [torque calculado](/controle/feedforward/).

## Por que os polos não bastam

Polos contam a história de um sistema linear. O nosso pêndulo tem um seno, e a reta que aproxima o seno só serve perto do zero.

![Limites da linearização: o seno e a reta tangente. A numeração na imagem é de uma edição anterior.](/midia/b22.png)

Em 0,2 rad a diferença entre as duas é menor que 1%. Em 1,4 rad a reta diz 1,40 e o seno diz 0,99. Queremos uma garantia que não dependa de estar pertinho.

## Primeiro, cancele a gravidade

Pêndulo com massa e comprimento iguais a 1, ângulo $q$ (rad), velocidade $v=\dot q$ (rad/s) e torque $\tau$ (N·m):

$$
\ddot q=\tau-9{,}81\sin q
$$

Se eu conheço a gravidade, mando o motor pagar por ela e escolho o resto:

$$
\tau=9{,}81\sin q-4q-3v\quad\Rightarrow\quad\ddot q=-4q-3v
$$

O seno sumiu. Sobrou uma mola com amortecedor, inventada por software. Isso é **linearização por realimentação**, a mesma ideia do torque calculado em braços.

![Plano de fase: em ciano o modelo correto, em laranja a gravidade estimada menor que a real.](/midia/d22.png)

## A tigela, em equação

Precisamos de uma função $V$ que valha zero no alvo, seja positiva em todo o resto e só diminua com o tempo. Use a energia da mola inventada:

$$
V=2q^2+\tfrac12v^2
$$

Quanto ela muda por segundo? Regra da cadeia:

$$
\dot V=4q\,\dot q+v\,\dot v=4qv+v(-4q-3v)=-3v^2
$$

Os termos $4qv$ se cancelaram, e sobrou algo que nunca é positivo. A energia nunca sobe.

![A função V desenhada como uma tigela, com a trajetória descendo até o fundo.](/midia/d23.png)

[Vídeo · Cancelar a não linearidade e descer a tigela, a partir de 00:30](/midia/hd-03-controle.mp4)

Calma, falta um detalhe. $\dot V$ zera sempre que $v=0$, mesmo longe do alvo. O pêndulo pode estacionar no meio da parede da tigela? Não: com $v=0$ e $q\neq0$, a aceleração é $-4q$, e ele sai dali no mesmo instante. O único lugar onde dá para *ficar* com $\dot V=0$ é a origem. Esse argumento tem nome, **princípio de LaSalle**, e completa a prova.

### E se eu errar a gravidade?

```python
import numpy as np
from scipy.integrate import solve_ivp

def pendulo(gravidade_no_controle):
    def derivada(t, x):
        q, v = x
        torque = gravidade_no_controle * np.sin(q) - 4 * q - 3 * v
        return [v, torque - 9.81 * np.sin(q)]
    return derivada

def energia(x):
    q, v = x
    return 2 * q**2 + v**2 / 2

t = np.linspace(0, 5, 501)
for g_usado in (9.81, 7.5):
    x = solve_ivp(pendulo(g_usado), (0, 5), [1.4, 0], t_eval=t, rtol=1e-9, atol=1e-10).y
    V = energia(x)
    subidas = np.sum(np.diff(V) > 1e-8)
    print(f"g no controle {g_usado:5.2f}: V sobe em {subidas} de 500 passos; q final {x[0, -1]:.5f} rad")
```

```
g no controle  9.81: V sobe em 0 de 500 passos; q final 0.00102 rad
g no controle  7.50: V sobe em 41 de 500 passos; q final -0.00098 rad
```

Com a gravidade errada, o pêndulo chega do mesmo jeito, mas a prova quebrou: $V$ sobe em 41 passos. Sobrou no movimento o termo $-2{,}31\sin q$, que aqui até ajuda, porque funciona como mola extra (perto do zero, a rigidez vai de 4 para 6,31).

Guarde a lição: **perder o certificado não é o mesmo que ficar instável**. Só quer dizer que essa função $V$ não prova mais nada. Neste caso outra função provaria; tente a do exercício 4.

Solte o pêndulo e acompanhe a bolinha na tigela. Depois erre a gravidade:

<cena-3d nome="tigela-de-lyapunov"></cena-3d>

### Para sistema linear existe receita

Se $\dot x=Ax$, tente $V=x^{\mathsf T}Px$. Derivando, $\dot V=x^{\mathsf T}(A^{\mathsf T}P+PA)x$. Então escolha uma $Q$ positiva, como a identidade, e resolva

$$
A^{\mathsf T}P+PA=-Q
$$

Essa é a **equação de Lyapunov**. Se todos os polos têm parte real negativa, a solução $P$ existe e é positiva definida, isto é, desenha uma tigela de verdade.

Vamos fazer uma no lápis. A antena de [Números complexos, Laplace e função de transferência](/fisica/laplace/), com massa 1, mola 5 e amortecedor 2, obedece a $\ddot q+2\dot q+5q=0$. Em estados:

$$
A=\begin{bmatrix}0&1\\-5&-2\end{bmatrix},\qquad P=\begin{bmatrix}p_{11}&p_{12}\\p_{12}&p_{22}\end{bmatrix}
$$

Com $Q$ igual à identidade, a equação matricial vira três contas pequenas, uma por posição:

$$
-10p_{12}=-1,\qquad 2p_{12}-4p_{22}=-1,\qquad p_{11}-2p_{12}-5p_{22}=0
$$

A primeira dá $p_{12}=0{,}1$. A segunda, $p_{22}=0{,}3$. A terceira, $p_{11}=1{,}7$. O canto $p_{11}$ é positivo e o determinante também, $1{,}7\cdot0{,}3-0{,}1^2=0{,}5$. Numa matriz 2 × 2 simétrica isso basta: a tigela está de pé.

E ela é melhor que a da energia. Como $Q$ é a identidade, $\dot V=-(q^2+v^2)$, que só zera na origem. Nem precisamos do LaSalle.

Agora vire o sinal do amortecedor, como se ele empurrasse em vez de frear, e peça a mesma conta ao computador:

```python
import numpy as np
from scipy.linalg import solve_continuous_lyapunov

for amortecimento in (2.0, -2.0):
    A = np.array([[0.0, 1.0], [-5.0, -amortecimento]])
    P = solve_continuous_lyapunov(A.T, -np.eye(2))      # atenção: a função pede A transposta
    confere = np.allclose(A.T @ P + P @ A, -np.eye(2))
    print(f"b = {amortecimento:4.1f}: P = {P.round(3).tolist()}, confere? {confere}, "
          f"autovalores de P {np.linalg.eigvalsh(P).round(3)}")
```

```
b =  2.0: P = [[1.7, 0.1], [0.1, 0.3]], confere? True, autovalores de P [0.293 1.707]
b = -2.0: P = [[-1.7, 0.1], [0.1, -0.3]], confere? True, autovalores de P [-1.707 -0.293]
```

Cuidado com a segunda linha. A equação tem solução e a conferência passa, mas os autovalores de $P$ são negativos: a tigela está de cabeça para baixo, e a bolinha rola para fora. Resolver a equação não prova nada sozinho. **Quem prova é o sinal de $P$.**

## O motor tem limite. A garantia também

Agora ganhos mais bravos e um motor que só dá 12 N·m:

$$
\tau_{\text{pedido}}=9{,}81\sin q-16q-8v,\qquad V=8q^2+\tfrac12v^2,\qquad \dot V=-8v^2
$$

A prova vale enquanto o motor entrega o que foi pedido. Até onde isso é garantido? Como $|\sin q|\le|q|$, o pedido nunca passa de $25{,}81|q|+8|v|$. E, dentro da região $V\le c$, temos $|q|\le\sqrt{c/8}$ e $|v|\le\sqrt{2c}$. Junte tudo e exija no máximo 12:

$$
\left(\frac{25{,}81}{\sqrt8}+8\sqrt2\right)\sqrt c\le12\quad\Rightarrow\quad c\le0{,}345
$$

Partindo parado, isso dá $|q_0|\le0{,}208$ rad, uns 12°. Como $V$ não cresce, quem começa nessa região nunca sai dela, e o motor nunca satura.

![Em azul, os estados em que o pedido cabe nos 12 N·m. A elipse é a região certificada. As trajetórias partem de 0,2, 0,5 e 1,1 rad.](/midia/certificado-lyapunov-saturacao.png)

```python
import numpy as np
from scipy.integrate import solve_ivp

LIMITE = 12.0                              # N·m

def pedido(q, v):
    return 9.81 * np.sin(q) - 16 * q - 8 * v

def simular(q0):
    def derivada(t, x):
        q, v = x
        torque = np.clip(pedido(q, v), -LIMITE, LIMITE)
        return [v, torque - 9.81 * np.sin(q)]
    t = np.linspace(0, 3, 301)
    q, v = solve_ivp(derivada, (0, 3), [q0, 0], t_eval=t, rtol=1e-8, atol=1e-10).y
    return q, abs(pedido(q, v)).max()

raiz_c = LIMITE / (25.81 / np.sqrt(8) + 8 * np.sqrt(2))
print(f"certificado: V <= {raiz_c**2:.3f}, ou seja |q0| <= {raiz_c / np.sqrt(8):.3f} rad")
for q0 in (0.2, 0.5, 1.8):
    q, pico = simular(q0)
    print(f"q0 = {q0}: pedido máximo {pico:5.2f}, q final {q[-1]:.1e}")
```

```
certificado: V <= 0.345, ou seja |q0| <= 0.208 rad
q0 = 0.2: pedido máximo  1.49, q final 1.6e-05
q0 = 0.5: pedido máximo  3.68, q final 4.0e-05
q0 = 1.8: pedido máximo 19.25, q final 1.5e-04
```

Repare que 0,5 e 1,8 rad também convergem, embora estejam **fora** do certificado. A de 1,8 rad até satura o motor. A conta é conservadora: ela promete pouco e cumpre tudo. Para o resto da região, temos uma simulação que deu certo, e simulação que deu certo não é prova.

![Verde parte de 0,5 rad. Laranja parte de 1,8 rad e encontra saturação. As duas estão fora da região certificada.](/midia/p52.png)

[Vídeo 2D · Quando o torque chega ao limite](/midia/p52.mp4) · código no bloco 52 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior. As contas de linearização e de energia desta parte do livro também estão, com saída salva, em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Experimento.** Suba o limite para 24 N·m. Antes de rodar: o ângulo certificado dobra ou quadruplica? E o valor de $c$?

<details>

<summary>O que aconteceu aqui</summary>

O ângulo dobra, de 0,208 para 0,415 rad. O $c$ quadruplica, de 0,345 para 1,379, porque a energia cresce com o quadrado do ângulo.

</details>

## Três caixas de ferramentas

### Backstepping: controle um degrau de cada vez

Você quer levar $q$ a zero, mas só manda na aceleração. Finja por um momento que manda na velocidade: escolheria $\alpha=-k_1q$. Como não manda, chame de $z=v-\alpha$ o quanto a velocidade está fora do desejado. Agora derive $V=\tfrac12(q^2+z^2)$:

$$
\dot V=q(z-k_1q)+z\dot z=-k_1q^2+z(q+\dot z)
$$

Escolha $\dot z=-q-k_2z$, o que significa comandar a aceleração $\dot v=\dot\alpha-q-k_2z$. Resultado: $\dot V=-k_1q^2-k_2z^2$. Sobe-se um degrau por vez, carregando a prova junto.

### Modos deslizantes: brigar com o que você não conhece

Suponha $\ddot e=u+d$, com uma perturbação $d$ da qual você só sabe o tamanho máximo. Defina $s=\dot e+\lambda e$. Se $s=0$, o erro morre sozinho como $e^{-\lambda t}$. Então basta empurrar $s$ para zero com força maior que a perturbação:

$$
u=-\lambda\dot e-k\,\text{sinal}(s)\quad\Rightarrow\quad s\dot s=-k|s|+s\,d\le-(k-d_{\max})|s|
$$

Funciona no papel. No motor, a função sinal fica trocando de lado sem parar. O remédio é trocá-la por uma rampa fina em volta do zero.

```python
import numpy as np

def simular(lei, h=0.001, duracao=8.0):
    e, v = 1.0, 0.0
    historico = []
    for k in range(round(duracao / h)):
        perturbacao = 0.8 * np.sin(3 * k * h) + 0.5
        u = lei(e, v)
        v += h * (u + perturbacao)
        e += h * v
        historico.append((e, u))
    return np.array(historico)[-2000:]      # últimos 2 s

def linear(e, v):
    return -4 * e - 4 * v

def deslizante(e, v, espessura=0.02):
    s = v + 2 * e
    return -2 * v - 2.0 * np.clip(s / espessura, -1, 1)

def deslizante_puro(e, v):
    s = v + 2 * e
    return -2 * v - 2.0 * np.sign(s)

for lei in (linear, deslizante, deslizante_puro):
    fim = simular(lei)
    trocas = np.sum(abs(np.diff(fim[:, 1])) > 1)
    print(f"{lei.__name__:16s} erro máx. {abs(fim[:, 0]).max():.4f}   saltos do comando em 2 s: {trocas}")
```

```
linear           erro máx. 0.1866   saltos do comando em 2 s: 0
deslizante       erro máx. 0.0047   saltos do comando em 2 s: 0
deslizante_puro  erro máx. 0.0005   saltos do comando em 2 s: 1365
```

O puro é o mais preciso e dá 1.365 pancadas no motor em dois segundos. A versão com rampa aceita um erro dez vezes maior e deixa a caixa de redução viver.

### Adaptação: aprender o parâmetro andando

Se a massa ou a gravidade são desconhecidas, dá para estimá-las enquanto controla, e a mesma $V$ mostra como atualizar a estimativa sem perder a estabilidade. É o tema de [Controle adaptativo](/aprofundamentos/controle-adaptativo/).

## Onde isso falha

Não existe receita geral para achar $V$. Energia é o melhor primeiro palpite, e às vezes é o único. E toda garantia herda as hipóteses: se o modelo ignora atraso, a prova também ignora, e o robô não.

## Treino rápido

1. V = q² serve como tigela para um pêndulo com posição e velocidade?
2. V̇ é negativa em todo lugar, menos na origem. O que você provou?
3. V sobe em alguns passos. O sistema é instável?
4. P tem autovalores 0,3 e −1. É uma tigela?
5. A perturbação chega a 2. Qual o ganho mínimo do modo deslizante?

<details>

<summary>Respostas do treino</summary>

1. Não. Ela vale zero com q = 0 e qualquer velocidade.
2. Que o sistema vai para a origem.
3. Não dá para saber. Só essa V falhou.
4. Não. É uma sela.
5. Maior que 2.

</details>

## Exercícios

**1.** Com $q=1{,}8$ rad e parado, calcule o torque pedido e a aceleração real com o motor de 12 N·m.

<details>

<summary>Resposta 1</summary>

Pedido: 9,81·sen(1,8) − 16·1,8 ≈ 9,55 − 28,80 = −19,25 N·m. O motor entrega −12, e a aceleração é −12 − 9,55 = −21,55 rad/s². Sem limite seria −28,80 rad/s².

</details>

**2.** Com $V=2q^2+\tfrac12v^2$, quanto vale $\dot V$ se eu esquecer o amortecimento ($-3v$)? O que o pêndulo faz?

<details>

<summary>Resposta 2</summary>

V′ = 0. A energia fica constante e ele oscila para sempre com 2 rad/s. Estável, porque não foge, mas não chega.

</details>

**3.** Resolva a equação de Lyapunov para $\ddot q=-4q-3\dot q$ com $Q$ igual à identidade.

<details>

<summary>Resposta 3</summary>

Com A = [[0, 1], [−4, −3]]: a posição (1,1) dá −8p₁₂ = −1, logo p₁₂ = 1/8. A (2,2) dá 2p₁₂ − 6p₂₂ = −1, logo p₂₂ = 5/24. A (1,2) dá p₁₁ − 3p₁₂ − 4p₂₂ = 0, logo p₁₁ = 29/24. O determinante é 0,236, positivo: a tigela existe.

</details>

**4.** Com a gravidade estimada em 7,5, ache uma $V$ que volte a funcionar.

<details>

<summary>Resposta 4</summary>

O movimento é q″ = −4q − 2,31 sen q − 3v. Some a energia dessa mola extra: V = 2q² + 2,31(1 − cos q) + v²/2. Derivando, V′ = 4qv + 2,31 sen q·v + v·q″ = −3v². Prova recuperada.

</details>

**5.** Na simulação com perturbação, reduza o ganho 2,0 do modo deslizante para 1,0. O que deve acontecer?

<details>

<summary>Resposta 5</summary>

A perturbação chega a 0,8 + 0,5 = 1,3, maior que 1,0. Perto dos picos o controle perde a briga, s sai de zero e o erro cresce até a perturbação aliviar. A condição é k > d máximo.

</details>

**Próximo:** [5.16 · Barreiras: o filtro que não deixa bater](/controle/barreiras/)
