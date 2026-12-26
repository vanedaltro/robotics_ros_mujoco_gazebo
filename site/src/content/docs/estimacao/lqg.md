---
title: "6.6 · Observadores e LQG"
description: "Dois drones seguem caminhos horizontais diferentes, na mesma altura. A única leitura que você recebe é a do altímetro de cada um. Qual está qual? Impossível saber: os…"
---

Dois drones seguem caminhos horizontais diferentes, na mesma altura. A única leitura que você recebe é a do altímetro de cada um. Qual está qual? Impossível saber: os dois mandam exatamente o mesmo número.

Antes de projetar um filtro ou um controle, vale perguntar se a informação está lá. Depois a gente fecha a malha usando a **estimativa** no lugar do estado, que é o que todo robô de verdade faz.

**Antes de começar:** [Filtro de Kalman](/estimacao/kalman/), [LQR: escolher ganhos por custo](/controle/lqr/) e os polos de [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/).

![Drone A e drone B com a mesma altitude](/midia/b46.png)

*Os caminhos diferem, a altitude é igual. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Robótica em Manim, a partir de 18:00](/midia/robotica-manim.mp4)

## O que o sensor enxerga?

Escreva a medida como $y=Cx$, em que $x$ é o estado e $C$ escolhe o que é medido. Um carrinho tem estado posição e velocidade. Medindo a posição, $C=[1\ \ 0]$.

E a velocidade? Não está em $C$, mas aparece se você olhar a leitura **ao longo do tempo**. Sem comando, $\dot x=Ax$. Derivando a medida:

$$
y=Cx,\qquad \dot y=CAx,\qquad \ddot y=CA^2x\ \ldots
$$

Empilhe as linhas. Se der para resolver o sistema e recuperar todo o $x$, o estado é **observável**. Isso acontece quando o posto, o número de linhas independentes, é igual ao número de estados.

$$
\mathcal O=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}
$$

Para o carrinho, $A=\begin{bmatrix}0&1\\0&0\end{bmatrix}$ e $CA=[0\ \ 1]$. As linhas são [1 0] e [0 1]: posto 2, tudo visível. Medindo só a velocidade, $C=[0\ \ 1]$ e $CA=[0\ \ 0]$: posto 1. A posição de partida nunca aparece.

No drone linearizado em torno do pairado, com 12 estados, medir posição e os três ângulos dá posto 12. Medir só a altitude dá posto **2**: altura e velocidade vertical, mais nada. Era o que o exemplo da abertura mostrava. Com x e z distinguimos os dois caminhos da figura, mas ainda falta y para localizar em 3D.

## Um simulador que se corrige

Se a informação existe, como extraí-la? Rode no computador uma cópia do modelo, com o mesmo comando enviado ao robô. Quando a cópia discordar do sensor, puxe-a de volta. Esse é o **observador de Luenberger**:

$$
\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)
$$

$L$ é o ganho do observador e $y-C\hat x$ é a mesma inovação do Kalman. Subtraia essa equação de $\dot x=Ax+Bu$. O comando desaparece, e o erro $e=x-\hat x$ segue sozinho:

$$
\dot e=(A-LC)\,e
$$

Quem decide se o erro morre são os polos de $A-LC$. No carrinho,

$$
A-LC=\begin{bmatrix}-l_1&1\\-l_2&0\end{bmatrix}\quad\Rightarrow\quad s^2+l_1s+l_2=0
$$

Para polos em −4 e −5, queremos $(s+4)(s+5)=s^2+9s+20$. Então $l_1=9$ e $l_2=20$. É a mesma conta de escolher ganhos de controle, com linhas e colunas trocadas. Essa simetria tem nome: **dualidade**.

```python
import numpy as np

def matriz_observabilidade(A, C):
    linhas = [C]
    for _ in range(len(A) - 1):
        linhas.append(linhas[-1] @ A)
    return np.vstack(linhas)

A = np.array([[0.0, 1.0], [0.0, 0.0]])     # posição e velocidade
mede_posicao = np.array([[1.0, 0.0]])
mede_velocidade = np.array([[0.0, 1.0]])
print("medindo posição, posto:", np.linalg.matrix_rank(matriz_observabilidade(A, mede_posicao)))
print("medindo velocidade, posto:", np.linalg.matrix_rank(matriz_observabilidade(A, mede_velocidade)))

L = np.array([[9.0], [20.0]])
print("polos do erro:", np.linalg.eigvals(A - L @ mede_posicao))

estado = np.array([0.0, 1.0])              # posição (m), velocidade (m/s)
estimativa = np.array([0.0, 0.0])
h = 0.001
for k in range(1001):
    if k in [0, 200, 500, 1000]:
        print(f"t={k * h:.1f} s  velocidade estimada {estimativa[1]:.3f}")
    surpresa = estado[0] - estimativa[0]
    estimativa = estimativa + h * (A @ estimativa + L[:, 0] * surpresa)
    estado = estado + h * (A @ estado)
```

```text
medindo posição, posto: 2
medindo velocidade, posto: 1
polos do erro: [-5. -4.]
t=0.0 s  velocidade estimada 0.000
t=0.2 s  velocidade estimada 0.225
t=0.5 s  velocidade estimada 0.652
t=1.0 s  velocidade estimada 0.936
```

Em um segundo, a velocidade de 1 m/s foi descoberta só olhando a posição.

A cópia desta cena sai 60 cm atrás do robô e parada. Troque o sensor e veja o que cada um consegue descobrir:

<cena-3d nome="copia-que-persegue"></cena-3d>

Por que não pôr os polos em −100 e acabar logo com isso? Porque o ruído $n$ do sensor entra no erro como $-Ln$. Ganho grande é ouvido apurado: escuta o robô e também o chiado. O filtro de Kalman é exatamente um observador que escolhe $L$ pesando esses dois lados, com $Q$ e $R$.

Se algum modo for invisível mas morrer sozinho, ainda dá para trabalhar. Isso se chama **detectabilidade**.

## Fechar a malha com a estimativa

O LQR pede o estado completo, $u=-Kx$. A gente não tem o estado completo. Então faz a coisa mais cara de pau possível: usa a estimativa como se fosse a verdade.

$$
u=-K\hat x
$$

LQR mais Kalman se chama **LQG** (linear, quadrático, gaussiano).

```mermaid
flowchart LR
  P["robô"] --> S["sensor + ruído"]
  S --> K["filtro de Kalman"]
  K -- "estado estimado" --> C["LQR"]
  C -- "comando u" --> P
  C -- "mesmo comando" --> K
```

Isso é seguro? Escreva o comando em função do erro: $\hat x=x-e$, logo $u=-Kx+Ke$. Junte as duas dinâmicas:

$$
\begin{bmatrix}\dot x\\\dot e\end{bmatrix}=
\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}
\begin{bmatrix}x\\e\end{bmatrix}
$$

Olhe o zero no canto: o erro não depende do estado. Em uma matriz triangular em blocos, os polos são os dos blocos da diagonal. Os do controle continuam sendo os do controle e os do observador continuam sendo os do observador. Você pode projetar cada um em separado. É o **princípio da separação**.

![O regulador recebe a estimativa](/midia/d24.png)

*No começo a estimativa está longe da verdade e o observador a puxa de volta com as leituras. A numeração na imagem é de uma edição anterior.*

## LQG em 40 linhas

Um carrinho parte de 1 m e deve voltar a zero. Só medimos a posição, com ruído de 0,1 m. O programa resolve duas equações de Riccati: uma dá $K$, a outra dá $L$. Compare as duas chamadas: a segunda usa as matrizes transpostas, é a dualidade em ação.

```python
import numpy as np
from scipy.linalg import solve_discrete_are

h = 0.05
A = np.array([[1.0, h], [0.0, 1.0]])
B = np.array([[h**2 / 2], [h]])
C = np.array([[1.0, 0.0]])
Q_ruido = np.diag([1e-5, 4e-4])
R_ruido = np.array([[0.1**2]])

P = solve_discrete_are(A, B, np.diag([20.0, 2.0]), np.eye(1))
K = np.linalg.solve(np.eye(1) + B.T @ P @ B, B.T @ P @ A)
S = solve_discrete_are(A.T, C.T, Q_ruido, R_ruido)
L = S @ C.T @ np.linalg.inv(C @ S @ C.T + R_ruido)

polos_controle = np.linalg.eigvals(A - B @ K)
polos_erro = np.linalg.eigvals(A @ (np.eye(2) - L @ C))
print("K =", K.round(3), " L =", L[:, 0].round(4))
print("controle:", polos_controle.round(5), "módulo", abs(polos_controle).max().round(3))
print("erro:    ", polos_erro.round(5), "módulo", abs(polos_erro).max().round(3))

def simular(desvio_sensor):
    rng = np.random.default_rng(77)
    x = np.array([1.0, 0.0])
    estimativa = np.zeros(2)
    comandos = []
    for _ in range(160):
        y = C @ x + rng.normal(0, desvio_sensor, 1)
        estimativa = estimativa + L @ (y - C @ estimativa)
        u = -K @ estimativa
        comandos.append(u[0])
        x = A @ x + B @ u + rng.multivariate_normal([0.0, 0.0], Q_ruido)
        estimativa = A @ estimativa + B @ u
    return np.sqrt(np.mean(np.square(comandos)))

for desvio in [0.1, 0.2]:
    print(f"sensor ±{desvio} m: comando RMS {simular(desvio):.4f} m/s²")
```

```text
K = [[4.117 3.151]]  L = [0.135 0.186]
controle: [0.91865+0.06062j 0.91865-0.06062j] módulo 0.921
erro:     [0.92787+0.06402j 0.92787-0.06402j] módulo 0.93
sensor ±0.1 m: comando RMS 0.8560 m/s²
sensor ±0.2 m: comando RMS 0.8835 m/s²
```

Em tempo discreto, estável quer dizer polo **dentro** do círculo de raio 1. Os dois pares estão dentro: 0,921 e 0,930. O sensor pior fez o motor trabalhar mais sem melhorar nada. É o chiado passando pelo ganho.

![A velocidade é inferida pelo histórico da posição](/midia/d25.png)

*O segundo estado não é medido. Veja a estimativa alcançar a curva real. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Controle, trecho de 01:00 a 01:30](/midia/hd-03-controle.mp4)

**Experimente:** parta com a estimativa certa, `np.array([1.0, 0.0])`. O comando RMS sobe ou desce?

<details>

<summary>O que aconteceu aqui</summary>

Desce: de 0,856 para 0,603 m/s² com o sensor bom, e de 0,884 para 0,652 com o ruim. O filtro já não gasta os primeiros segundos descobrindo onde está.

</details>

## O relógio também pode esconder coisas

Lembra do oscilador medido a cada meia volta, em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/)? A segunda leitura é sempre a primeira com o sinal trocado, qualquer que seja a velocidade: duas fotos, uma informação só. O posto 1 daquela conta é exatamente falta de observabilidade. Por isso, recalcule o posto depois de escolher o período de amostragem.

## Onde isso falha

A separação vale para o modelo linear e exato. Se o motor satura, o observador precisa receber o comando **que saiu de fato**, não o que o LQR pediu. E um sensor que mente derruba a dupla: no R180 simulado, um salto no giroscópio de pitch levou o erro de chegada do LQG de 1,6 para 55 mm. A versão que recusa leituras absurdas ficou em 1,1 mm. A história completa está em [LQR e LQG no R180](/r180/lqr-e-lqg/).

:::note

**Ponte com aprendizado por reforço.** Um agente que só vê parte do estado tem o mesmo problema dos dois drones. O LQG resolve com um filtro. Em RL, dá para empilhar as últimas observações ou dar memória à rede.

:::

## Treino rápido

1. Só há odômetro de velocidade. Dá para descobrir a posição?
2. São 4 estados e o posto é 4. O que isso quer dizer?
3. Polos do observador em −3 e −3, no carrinho. Quais os ganhos?
4. Pressa demais no observador. Qual o preço?
5. O motor saturou. Que comando o observador recebe?

<details>

<summary>Respostas do treino</summary>

1. Não.
2. Que tudo é observável.
3. l₁ = 6 e l₂ = 9.
4. Ele passa a seguir o ruído.
5. O que saiu de fato.

</details>

## Exercícios

**1.** Um pêndulo linearizado tem $\ddot\theta=-9\theta$. Medindo só a velocidade angular, o estado é observável? Compare com o carrinho.

**2.** Escolha $l_1$ e $l_2$ para o observador do carrinho ter dois polos em −10.

**3.** No código do observador, dobre a rapidez: polos em −8 e −10. Quanto vale a velocidade estimada em 0,2 s? E se o sensor tiver ruído?

**4.** Um drone tem GPS e barômetro, mas nenhuma medida de rumo. No modelo do pairado, o rumo é observável?

**5.** Por que o observador precisa receber o comando $u$?

<details>
<summary>Resposta 1</summary>

C = [0 1] e CA = [−9 0]. Posto 2: é observável. No pêndulo, a posição gera aceleração, então deixa rastro na velocidade. No carrinho, a posição não influencia nada.

</details>

<details>
<summary>Resposta 2</summary>

(s + 10)² = s² + 20s + 100. Então l₁ = 20 e l₂ = 100.

</details>

<details>
<summary>Resposta 3</summary>

Use L = [18, 80]. A estimativa em 0,2 s sobe para 0,533 m/s em vez de 0,225. Com ruído, a velocidade estimada treme muito mais: l₂ quadruplicou.

</details>

<details>
<summary>Resposta 4</summary>

Não. No modelo linear com guinada inicial zero, posição e altitude revelam rolagem e arfagem, porque elas aceleram o drone. A guinada não acelera nada, e o posto fica em 10 de 12: faltam o rumo e sua taxa.

</details>

<details>
<summary>Resposta 5</summary>

Sem u, a cópia não sabe por que o robô acelerou e trata o próprio comando como surpresa. O termo Bu deixa de se cancelar na conta do erro.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb), com as verificações de Riccati, observador e amostragem.

**Próximo:** [6.7 · Identificação de parâmetros](/estimacao/identificacao/)
