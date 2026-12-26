---
title: "X5 · Trajetórias linearizadas e sistemas híbridos"
description: "Você calculou um ótimo ganho para o robô andando para o leste. Ele faz uma curva, agora anda para o norte, e o mesmo ganho o joga para fora da pista. Depois ele…"
---

Você calculou um ótimo ganho para o robô andando para o leste. Ele faz uma curva, agora anda para o norte, e o mesmo ganho o joga para fora da pista. Depois ele salta, e no pouso a equação inteira muda em um instante. Como prever pequenos erros quando o chão da conta não para quieto?

São duas situações: o ponto de operação que se move aos poucos e a lei que troca de repente.

**Antes de começar:** [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/), [LQR: escolher ganhos por custo](/controle/lqr/) e [Impacto e restituição](/bracos/impacto/).

## Parte 1 · Linearizar em volta de um caminho

Em vez de um ponto de equilíbrio, escolha uma trajetória de referência $x_0(t)$ com comandos $u_0(t)$. Escreva o estado real como referência mais erro, $x=x_0+\delta x$, e use Taylor **em cada instante**:

$$
\delta\dot x=A(t)\,\delta x+B(t)\,\delta u+r(t),\qquad r=f(x_0,u_0)-\dot x_0
$$

As matrizes mudam com o tempo. O resíduo $r$ só é zero se a referência **obedece ao modelo**. Uma curva bonita desenhada em um editor, que o robô não consegue seguir, vira um empurrão constante. O mesmo acontece quando o planejador integra de um jeito e o controlador de outro.

### Um robô em um arco

O robô diferencial tem estado $(X,Y,\psi)$ e comandos velocidade $v$ e giro $\omega$. Um passo de Euler é $X^+=X+hv\cos\psi$, $Y^+=Y+hv\sin\psi$, $\psi^+=\psi+h\omega$. Derive cada linha:

$$
A_k=\begin{bmatrix}1&0&-hv\sin\psi_k\\0&1&hv\cos\psi_k\\0&0&1\end{bmatrix},\qquad
B_k=h\begin{bmatrix}\cos\psi_k&0\\\sin\psi_k&0\\0&1\end{bmatrix}
$$

Para o leste, $\psi=0$, a velocidade corrige $X$ e o giro corrige $Y$. Para o norte, os papéis se trocam. Um ganho fixo não tem como saber disso.

A solução é a mesma recursão do LQR, de trás para a frente, com as matrizes de cada instante:

$$
K_k=(R+B_k^TP_{k+1}B_k)^{-1}B_k^TP_{k+1}A_k,\qquad
P_k=Q+K_k^TRK_k+(A_k-B_kK_k)^TP_{k+1}(A_k-B_kK_k)
$$

O $x^TP_kx$ continua sendo a função valor: o custo do que falta, agora a partir do instante $k$. E a política ganha um relógio.

```python
import numpy as np

h, N = 0.02, 300                                  # 6 s
u_nominal = np.array([1.0, 0.4])                  # m/s e rad/s

def passo(x, u):
    return x + h * np.array([u[0] * np.cos(x[2]), u[0] * np.sin(x[2]), u[1]])

def matrizes(x, u):
    c, s = np.cos(x[2]), np.sin(x[2])
    A = np.array([[1, 0, -h * u[0] * s], [0, 1, h * u[0] * c], [0, 0, 1]])
    B = h * np.array([[c, 0], [s, 0], [0, 1]])
    return A, B

referencia = [np.zeros(3)]
for _ in range(N):
    referencia.append(passo(referencia[-1], u_nominal))

Q, R = h * np.diag([12, 12, 2]), h * np.diag([1, 0.6])
P = np.diag([60.0, 60.0, 12.0])                   # custo no fim
ganhos = []
for x_ref in reversed(referencia[:-1]):           # do fim para o começo
    A, B = matrizes(x_ref, u_nominal)
    K = np.linalg.solve(R + B.T @ P @ B, B.T @ P @ A)
    malha = A - B @ K
    P = Q + K.T @ R @ K + malha.T @ P @ malha
    ganhos.append(K)
ganhos.reverse()

def rodar(regra):
    x = np.array([0.12, -0.16, 0.05])
    for k in range(N):
        x = passo(x, u_nominal - regra(k) @ (x - referencia[k]))
    return x - referencia[-1]

print("ganho no começo:\n", ganhos[0].round(2))
print("ganho após 4 s:\n", ganhos[200].round(2))
print("erro final, ganho de cada instante:", np.linalg.norm(rodar(lambda k: ganhos[k])[:2]).round(6), "m")
print("erro final, sem correção:", np.linalg.norm(rodar(lambda k: np.zeros((2, 3)))[:2]).round(3), "m")
print("erro final, ganho do começo congelado:", np.linalg.norm(rodar(lambda k: ganhos[0])[:2]).round(3), "m")
```

```text
ganho no começo:
 [[ 3.38 -0.39 -0.21]
 [-0.33  4.23  3.43]]
ganho após 4 s:
 [[ 0.29  3.39 -0.21]
 [-4.24 -0.46  3.45]]
erro final, ganho de cada instante: 2e-06 m
erro final, sem correção: 0.127 m
erro final, ganho do começo congelado: 0.147 m
```

O ganho congelado foi **pior do que não corrigir**. Após 4 s, o robô aponta quase para o norte (1,6 rad), e o ganho certo tem as colunas trocadas.

Agora olhe de novo os dois ganhos. Os números são quase os mesmos, só mudaram de coluna. Se o erro for medido nos eixos **do robô**, frente e lado, um ganho praticamente constante dá conta. É o que faz [Seguir uma curva](/controle/seguir-uma-curva/). Escolher bem o referencial economizou uma tabela de 300 matrizes.

## Parte 2 · Quando a equação troca

Um **sistema híbrido** tem duas memórias: um estado contínuo e um **modo**, como "apoio" ou "voo". Quatro peças o definem:

* a equação de cada modo;
* o domínio, onde o modo vale (no apoio, normal positiva);
* a **guarda**, a condição que dispara a troca, com sentido: altura chegando a zero **descendo**;
* o **salto**, que dá o estado logo depois.

```mermaid
stateDiagram-v2
  Apoio --> Voo: a normal chega a zero
  Voo --> Apoio: a altura chega a zero, descendo
```

A esfera que quica é o exemplo menor. No voo, $\dot h=v$ e $\dot v=-g$. A guarda é $h=0$ com $v<0$. O salto é $(h,v)\to(h,-ev)$.

![Uma esfera perde energia em impactos sucessivos](/midia/t45.png)

▶ [Animação 3D dos impactos, 8 s](/midia/t45.mp4)

### Uma derivada que quase todo mundo erra

Duas esferas caem lado a lado. Uma começa 1 cm mais alto. Qual é a diferença entre elas logo depois da batida?

A derivada do salto é $\mathrm{diag}(1,-e)$. Ela diz que um erro de altura não vira erro de velocidade. Errado. A esfera mais alta bate **depois**. A primeira chega a 6,264 m/s, e a outra quase igual, então o atraso é $0{,}01/6{,}264=1{,}6$ ms. Nesse intervalo, uma já sobe e a outra ainda desce.

Vamos acertar o relógio. Seja $\delta h$ o erro antes da batida e $v^-$ a velocidade de chegada, negativa. O atraso é $\delta t=-\delta h/v^-$. Compare as duas no mesmo instante, logo depois:

* **Altura.** A atrasada desceu com $v^-$ durante $\delta t$ a mais, e a primeira subiu com $-ev^-$. A diferença vira $\delta h+(v^-+ev^-)\,\delta t=-e\,\delta h$.
* **Velocidade.** A atrasada foi acelerada por mais $-g\,\delta t$ antes do salto, que o multiplica por $-e$. A primeira já perdeu $g\,\delta t$ depois do salto. A diferença é $(1+e)\,g\,\delta t=-(1+e)\,g\,\delta h/v^-$.

Junte tudo, com o erro de velocidade, que só é multiplicado por $-e$:

$$
\Xi=\begin{bmatrix}-e&0\\-(1+e)g/v^-&-e\end{bmatrix}
$$

É a **matriz de saltação**. No caso geral, com guarda $\gamma(x)=0$, gradiente $n$, salto $R$ e campos $f^-$ e $f^+$ antes e depois:

$$
\Xi=D_xR+\frac{(f^+-D_xR\,f^-)\,n^T}{n^Tf^-}
$$

Você pode conferir com diferenças finitas, deixando o integrador achar a batida de cada trajetória. Entre eventos, o erro anda com $\Phi(t)=\begin{bmatrix}1&t\\0&1\end{bmatrix}$. Um voo com uma batida é $\Phi(T-t_b)\,\Xi\,\Phi(t_b)$, lido da direita para a esquerda.

```python
import numpy as np
from scipy.integrate import solve_ivp

g, e = 9.81, 0.72

def queda(t, x):
    return [x[1], -g]

def chao(t, x):
    return x[0]

chao.terminal, chao.direction = True, -1

def quicar_uma_vez(inicio, T):
    r = solve_ivp(queda, [0, T], inicio, events=chao, rtol=1e-10, atol=1e-12)
    t_batida = r.t_events[0][0]
    v = r.y_events[0][0, 1]
    resto = T - t_batida
    return np.array([-e * v * resto - g * resto**2 / 2, -e * v - g * resto]), t_batida, v

inicio, T = np.array([2.0, 0.0]), 0.9
_, t_batida, v = quicar_uma_vez(inicio, T)

def voo(t):
    return np.array([[1, t], [0, 1]])

salto = np.diag([1, -e])
saltacao = np.array([[-e, 0], [-(1 + e) * g / v, -e]])
d = 1e-5
medido = np.column_stack([(quicar_uma_vez(inicio + dx, T)[0] - quicar_uma_vez(inicio - dx, T)[0]) / (2 * d)
                          for dx in d * np.eye(2)])
print(f"batida em {t_batida:.5f} s, a {v:.3f} m/s")
print("saltação:\n", saltacao.round(4))
print("medido por diferenças:\n", medido.round(4))
print("com a saltação:\n", (voo(T - t_batida) @ saltacao @ voo(t_batida)).round(4))
print("só com o salto:\n", (voo(T - t_batida) @ salto @ voo(t_batida)).round(4))
```

```text
batida em 0.63855 s, a -6.264 m/s
saltação:
 [[-0.72    0.    ]
 [ 2.6936 -0.72  ]]
medido por diferenças:
 [[-0.0158 -0.1983]
 [ 2.6936  1.    ]]
com a saltação:
 [[-0.0158 -0.1983]
 [ 2.6936  1.    ]]
só com o salto:
 [[ 1.      0.4503]
 [ 0.     -0.72  ]]
```

A saltação acerta as quatro entradas. O salto sozinho erra as quatro, algumas com o sinal trocado. Um LQR ou um filtro de Kalman que atravesse o pouso com a matriz errada vai corrigir para o lado errado.

Solte as duas bolas e acompanhe a diferença de altura antes e depois da primeira batida.

<cena-3d nome="quique-e-zeno"></cena-3d>

![Altura da esfera com quedas e mudanças de velocidade](/midia/p45-gv2gs.png)

▶ [Animação 2D da altura, 8 s](/midia/p45.mp4)

## Parte 3 · Um passo que se repete

Para julgar uma marcha, não olhe o tempo todo. Tire **uma foto por passada**, sempre no mesmo evento: o ápice, ou logo depois do toque do pé esquerdo. A função que leva uma foto à próxima é o **mapa de Poincaré** $P$ (daqui em diante, $P$ é o mapa, não a matriz do LQR). Uma marcha periódica é uma foto que se repete: $P(z^*)=z^*$. Ela é estável se os autovalores da derivada de $P$ têm módulo menor que 1.

Com a esfera, de ápice a ápice, $h^+=e^2h$. Só morre. Dê a ela uma perna que devolve energia a cada contato, um trabalho equivalente a $w$ metros de altura:

$$
P(h)=e^2h+w,\qquad h^*=\frac{w}{1-e^2}
$$

Com $e=0{,}7$ e $w=0{,}51$, $h^*=0{,}51/0{,}51=1$ m. O erro é multiplicado por $e^2=0{,}49$ a cada passo.

E se a perna ajustar o trabalho? Com $w_k=w-K(h_k-h^*)$, o multiplicador vira $e^2-K$. Com $K=0{,}49$, um único passo resolve, se a perna tiver força e se puder.

```python
import numpy as np

e, w, limite = 0.7, 0.51, 1.0                     # restituição, trabalho e trabalho máximo (m)
alvo = w / (1 - e**2)

def proximo(h, K=0.0):
    trabalho = np.clip(w - K * (h - alvo), 0, limite)
    return e**2 * h + trabalho

print("ápice que se repete:", round(alvo, 4), "m")
for K in [0.0, 0.49]:
    alturas = [1.7]
    for _ in range(5):
        alturas.append(proximo(alturas[-1], K))
    print("K =", K, np.round(alturas, 4))
print("de 2,5 m com K = 0,49:", np.round([proximo(2.5, 0.49), proximo(proximo(2.5, 0.49), 0.49)], 4))
```

```text
ápice que se repete: 1.0 m
K = 0.0 [1.7    1.343  1.1681 1.0824 1.0404 1.0198]
K = 0.49 [1.7 1.  1.  1.  1.  1. ]
de 2,5 m com K = 0,49: [1.225 1.   ]
```

De 2,5 m, a conta pediria trabalho negativo. Esta perna só injeta energia, não retira. Então ela espera a batida gastar o excesso e acerta no passo seguinte.

![Duas condições iniciais convergem para um metro](/midia/p45.png)

▶ [Animação 2D em Manim, 8 s](/midia/p45-sjljo.mp4)

Com duas pernas a receita é a mesma, e mais trabalhosa. Escolha a foto, desconte o quanto o robô andou, perturbe uma coordenada por vez, integre até a próxima foto e monte a derivada. Em uma marcha simétrica, troque os nomes das pernas e use meio ciclo.

**Experimente:** no último programa, use K = 1,2. O multiplicador é −0,71. Que cara tem a convergência?

<details>

<summary>O que aconteceu aqui</summary>

Ela pula de um lado para o outro do alvo: 1,7, 0,833, 1,119, 0,916, 1,060, 0,958… O sinal negativo inverte o erro a cada passo, e o 0,71 o encolhe.

O primeiro passo foge da regra: a conta pedia trabalho negativo, e a perna não faz. É uma perna nervosa. Chega, mas depois de muito vaivém.

</details>

## Onde isso falha

**Contato rasante.** A saltação divide pela velocidade de chegada. Se a roda só beija o piso, $v^-\to0$ e a matriz explode. A linearização não serve ali.

**Ordem trocada.** Se uma pequena mudança faz o pé direito tocar antes do esquerdo, há duas sequências e duas derivadas. A média entre elas não representa nenhuma.

**Zeno.** Com $0<e<1$, a esfera faz infinitas batidas em tempo finito. O simulador precisa de um limiar de velocidade para declarar repouso. Teste se o resultado depende dele.

## Treino rápido

1. Você desenhou uma curva que o robô não consegue seguir. O que sobra na conta do erro?
2. O robô anda para o norte. Qual comando corrige o erro para o lado, em $X$?
3. Por que a bola que começa 1 cm mais alta causa um erro de **velocidade** depois da batida?
4. O multiplicador do passo é 0,49. A marcha é estável? E se fosse 1,2?
5. Quando a matriz de saltação não serve?

<details>

<summary>Respostas do treino</summary>

1. O resíduo $r$, um empurrão constante que o ganho não tira.
2. O giro. A velocidade corrige $Y$, que agora é a frente dele.
3. Porque ela bate depois. Por um instante uma já sobe e a outra ainda desce.
4. Com 0,49, sim: o erro cai pela metade a cada passo. Com 1,2, não: ele cresce.
5. No contato rasante, quando a velocidade de chegada é quase zero.

</details>

## Exercícios

**1.** No exemplo de 2 m, quanto atrasa a primeira batida se a esfera começar 1 cm mais alto?

**2.** Com e = 0,72 e 2 m, quais são os dois ápices seguintes? Em quanto tempo acontecem todas as batidas?

**3.** Que trabalho leva de 1,7 m direto a 1 m, com e = 0,7? E de 2,5 m?

**4.** Quais valores de $K$ mantêm a perna estável, sem contar os limites?

**5.** O robô passa por $\psi=\pi$ e o erro de rumo pula de 3,1 para −3,1. O que acontece com o controle e como evitar?

<details>
<summary>Resposta 1</summary>

0,01/6,264 = 0,0016 s, ou 1,6 ms.

</details>

<details>
<summary>Resposta 2</summary>

e² = 0,5184: 1,037 m e 0,537 m. Com t₁ = 0,6386 s, a soma é t₁·(1 + 2e/(1 − e)) ≈ 3,92 s.

</details>

<details>
<summary>Resposta 3</summary>

1 − 0,49 × 1,7 = 0,167 m. De 2,5 m, seria −0,225 m, que a perna não consegue fazer. Com trabalho zero, chega a 1,225 m.

</details>

<details>
<summary>Resposta 4</summary>

|0,49 − K| < 1, então −0,51 < K < 1,49. Entre 0,49 e 1,49 ele converge alternando acima e abaixo do alvo.

</details>

<details>
<summary>Resposta 5</summary>

O controlador pensa que errou quase uma volta e gira com tudo para o lado contrário. Calcule a menor diferença de ângulo com atan2(sen Δψ, cos Δψ) antes de multiplicar pelo ganho.

</details>

**Material para baixar:** [Robotica-38-45.zip](/midia/robotica-38-45.zip) (o arco está em `trajetoria.py`), [Controle-46-60.zip](/midia/controle-46-60.zip) e [Derivacoes.ipynb](/midia/derivacoes.ipynb). Leitura complementar: [matriz de saltação](https://arxiv.org/abs/2306.06862), [LQR ao longo de trajetórias, MIT](https://underactuated.mit.edu/lqr.html) e [mapas de retorno, MIT](https://underactuated.mit.edu/simple_legs.html).

**Próximo:** [X6 · Incerteza e controle robusto](/aprofundamentos/controle-robusto/)
