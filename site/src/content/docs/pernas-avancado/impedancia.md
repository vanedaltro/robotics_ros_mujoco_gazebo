---
title: "P2 · Impedância e corpo inteiro"
description: "Peça a um braço rígido para encostar em um vidro. Se a posição do vidro estiver errada por 1 mm, ele quebra o vidro tentando obedecer. Uma pessoa, no mesmo caso,…"
---

Peça a um braço rígido para encostar em um vidro. Se a posição do vidro estiver errada por 1 mm, ele quebra o vidro tentando obedecer. Uma pessoa, no mesmo caso, cede. Como programar um robô para ceder na medida certa?

E quando há mais juntas do que tarefas, mais pés do que o necessário e mais desejos do que atrito, quem decide? As duas perguntas são o assunto deste capítulo.

**Antes de começar:** [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/), [Mínimos quadrados e SVD](/matematica/minimos-quadrados/) e [Restrições e programação quadrática](/controle/programacao-quadratica/).

## Finja ser uma mola

Em vez de mandar "vá até aqui custe o que custar", diga ao robô como reagir a um empurrão. Escolha uma massa, um amortecedor e uma mola de mentira:

$$
M\ddot x+B\dot x+Kx=F
$$

$x$ é o desvio em relação ao ponto desejado, em m, e $F$, a força externa, em N. Isso é **controle de impedância**: você não controla a posição nem a força, controla a relação entre elas.

Com o empurrão constante e tudo parado, $x=F/K$. Uma força de 5 N desvia 25 cm se $K=20$ N/m, e 6,25 cm se $K=80$. Para voltar sem oscilar, use o amortecimento crítico, $B=2\sqrt{MK}$. Ele vem de pedir que $Ms^2+Bs+K$ tenha duas raízes iguais, ou $B^2=4MK$.

```python
import numpy as np
from scipy.integrate import solve_ivp

def empurrar(k, massa=1.0, forca=5.0):
    b = 2 * np.sqrt(massa * k)
    def modelo(t, x):
        f = forca if 1 <= t < 2 else 0.0
        return [x[1], (f - b * x[1] - k * x[0]) / massa]
    return solve_ivp(modelo, [0, 4], [0, 0], max_step=0.005, t_eval=np.linspace(0, 4, 401))

for k in [20, 80]:
    sim = empurrar(k)
    print(f"k = {k} N/m: desvio máximo {100 * sim.y[0].max():.2f} cm, parado seria {100 * 5 / k:.2f} cm, no fim {100 * sim.y[0, -1]:.3f} cm")
```

```text
k = 20 N/m: desvio máximo 23.46 cm, parado seria 25.00 cm, no fim 0.032 cm
k = 80 N/m: desvio máximo 6.24 cm, parado seria 6.25 cm, no fim 0.000 cm
```

O empurrão dura 1 s. A mola mole é mais lenta e nem chega aos 25 cm antes de ele acabar.

Endureça a mola, tire o amortecimento e empurre de novo.

<cena-3d nome="mola-virtual"></cena-3d>

![Resposta de duas rigidezes virtuais a uma força](/midia/d26.png)

*A força de 5 N atua de 1 a 2 s. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Controle, a partir de 01:30](/midia/hd-03-controle.mp4).*

Como a mola falsa vira torque? Pela transposta do Jacobiano: $\tau=J^T(-Kx-B\dot x)$, mais a compensação da gravidade. O braço ainda se comporta com a massa que tem. Para trocar também a massa aparente, é preciso medir a força externa. Para ver essa mola esfregando mesa e encaixando pino, vá ao [11.10](/visao/impedancia/).

## Juntas sobrando: duas tarefas ao mesmo tempo

Três juntas e uma tarefa de dois números. Sobra uma liberdade. Seu braço tem isso: mão parada na mesa, cotovelo livre para subir e descer.

A solução de menor velocidade para a tarefa $v$ usa a pseudoinversa, $J^+v$. O movimento que **não** aparece na mão vive no espaço nulo, onde $J\dot q=0$. Para jogar um desejo $z$ qualquer lá dentro, retire dele a parte que a mão sentiria:

$$
N=I-J^+J,\qquad \dot q=J^+v+N\,z
$$

Confira: $JN=J-JJ^+J=0$, por construção da pseudoinversa. A mão não fica sabendo de $z$.

Tente à mão com $J=\begin{bmatrix}1&1&0\\0&1&1\end{bmatrix}$. Quem dá $J\dot q=0$? $\dot q_1=-\dot q_2$ e $\dot q_3=-\dot q_2$: a direção $(1,-1,1)$. Pedir 0,6 rad/s só na primeira junta projeta em um terço disso nas três: $(0{,}2;\ -0{,}2;\ 0{,}2)$.

```python
import numpy as np

J = np.array([[1.0, 1.0, 0.0], [0.0, 1.0, 1.0]])
tarefa = np.array([0.2, -0.1])
inversa = np.linalg.pinv(J)
N = np.eye(3) - inversa @ J                     # projetor no espaço nulo
principal = inversa @ tarefa
secundaria = N @ np.array([0.6, 0.0, 0.0])
print("projetor:\n", (3 * N).round(6) + 0.0, "/ 3")
print("principal:", principal.round(4), " secundária:", secundaria.round(4))
print("efeito das duas na tarefa:", (J @ (principal + secundaria)).round(6))
```

```text
projetor:
 [[ 1. -1.  1.]
 [-1.  1. -1.]
 [ 1. -1.  1.]] / 3
principal: [ 0.1667  0.0333 -0.1333]  secundária: [ 0.2 -0.2  0.2]
efeito das duas na tarefa: [ 0.2 -0.1]
```

A primeira tarefa recebeu exatamente (0,2; −0,1), com ou sem a segunda. A segunda recebeu 0,2 dos 0,6 que pediu. Essa é a hierarquia: a principal manda, a outra leva o que sobra.

![Tarefa secundária no espaço nulo](/midia/d27.png)

*O vetor das juntas muda, mas o efeito na tarefa principal continua igual. A numeração na imagem é de uma edição anterior.*

Cuidado: esse projetor vale para **velocidades**. Projetar torques com ele ainda acelera a tarefa principal, porque a massa mistura as juntas. Para torques, o projetor precisa incluir a matriz de massa.

## O corpo inteiro negocia com o chão

Agora um robô de 10 kg sobre dois pés, um 0,35 m atrás do centro de massa (pé 1) e outro 0,35 m à frente (pé 2). A altura é 0,60 m. Você pede 6 m/s² para a frente. Dá?

Sem girar o tronco e sem mudar a altura, as três equações são:

$$
T_1+T_2=ma,\qquad N_1+N_2=mg,\qquad d(N_1-N_2)=hma
$$

($N_1$ e $N_2$ são as forças normais, não o projetor de antes.)

Some e subtraia as duas últimas:

$$
N_1=\frac m2\left(g+\frac{ha}{d}\right),\qquad N_2=\frac m2\left(g-\frac{ha}{d}\right)
$$

Há dois limites. O pé da frente levanta quando $a=gd/h=5{,}72$ m/s². O atrito total acaba em $a=\mu g=4{,}905$ m/s², com μ = 0,5. O pedido de 6 passa dos dois. O máximo é 4,905.

Em um robô real, ninguém resolve isso à mão. Escreve-se um problema de otimização: chegue o mais perto possível do pedido, obedecendo às leis da física e ao cone de atrito.

```python
import numpy as np
from scipy.optimize import minimize

m, g, h, d = 10.0, 9.81, 0.60, 0.35

def distribuir(pedido, mu=0.5):
    # variáveis: aceleração, T1, N1, T2, N2 (pé 1 atrás, pé 2 na frente)
    def leis(z):
        a, T1, N1, T2, N2 = z
        return [T1 + T2 - m * a, N1 + N2 - m * g, d * (N1 - N2) - h * m * a]
    def folga_do_atrito(z):
        a, T1, N1, T2, N2 = z
        return [mu * N1 - T1, mu * N1 + T1, mu * N2 - T2, mu * N2 + T2]
    def custo(z):
        return (z[0] - pedido)**2 + 1e-6 * np.sum(z[1:]**2)
    livre, empurra = (None, None), (0, None)
    r = minimize(custo, [0, 0, m * g / 2, 0, m * g / 2], method="SLSQP",
                 bounds=[livre, livre, empurra, livre, empurra],
                 constraints=[{"type": "eq", "fun": leis}, {"type": "ineq", "fun": folga_do_atrito}],
                 options={"ftol": 1e-12})
    assert r.success
    return r.x

print("limite do tombo:", round(g * d / h, 4), " limite do atrito:", 0.5 * g)
for pedido in [2.0, 4.0, 6.0]:
    a, T1, N1, T2, N2 = distribuir(pedido)
    print(f"pede {pedido} -> obtém {a:.3f} m/s²   N = {N1:.2f} e {N2:.2f} N   T = {T1:.2f} e {T2:.2f} N")
```

```text
limite do tombo: 5.7225  limite do atrito: 4.905
pede 2.0 -> obtém 2.000 m/s²   N = 66.19 e 31.91 N   T = 10.00 e 10.00 N
pede 4.0 -> obtém 3.999 m/s²   N = 83.33 e 14.77 N   T = 32.60 e 7.39 N
pede 6.0 -> obtém 4.905 m/s²   N = 91.09 e 7.01 N   T = 45.55 e 3.50 N
```

A 2 m/s², o otimizador divide a tração ao meio. A 4, o pé da frente está leve e já no limite (7,39 é metade de 14,77), então o de trás assume. A 6, os dois estão no limite e a aceleração para em 4,905. Dividir a tração igualmente faria o pé da frente escorregar.

Trocando as três leis pela equação de movimento completa e pelos vínculos dos pés, o mesmo programa vira **controle de corpo inteiro**. As variáveis passam a ser acelerações de junta, torques e reações.

### Prioridade não é peso

Você pode impor uma tarefa como igualdade ou pô-la no custo com peso alto. Como igualdade, ela é cumprida à risca, ou o problema fica sem solução. Com peso, ela aceita um errinho para ajudar as outras. Deixe a física e os pés como igualdades, e os desejos no custo. Quem treina políticas vai reconhecer o dilema: pesos no custo são o mesmo que pesos na recompensa, em [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/).

**Experimente:** mude μ para 0,8 e peça 6 m/s². Quem limita agora, o atrito ou o tombo? E o que acontece com $N_2$?

<details>
<summary>O que aconteceu aqui</summary>

Agora é o tombo: sai 5,72 m/s², e o atrito ainda tinha sobra. $N_2$ vai a zero, e o pé de trás carrega os 98,1 N sozinho.

</details>

## Onde isso falha

Uma mola virtual muito dura, com sensor atrasado, oscila ou fica instável ao tocar uma superfície rígida. Molas mais moles são um começo seguro. O problema dos dois pés supõe tronco sem giro e altura fixa. Se o tronco puder girar, há outras soluções, e a conta muda. O próximo capítulo abre essa porta.

## Treino rápido

1. Impedância controla a posição ou a força?
2. 5 N em uma mola de 20 N/m. Quanto ela cede, parada?
3. O que o espaço nulo tem de útil?
4. Por que o pé da frente assume menos tração quando o robô acelera?
5. Peso alto no custo é o mesmo que igualdade?

<details>

<summary>Respostas do treino</summary>

1. Nenhuma das duas. Controla a relação entre elas.
2. 25 cm.
3. Movimento que a mão não sente. Dá para cumprir outra tarefa com ele.
4. Porque ele fica leve, e o atrito dele cai junto.
5. Não. Com peso, a tarefa ainda aceita um errinho.

</details>

## Exercícios

**1.** Você quer que 10 N desviem a ponta 5 cm, com massa aparente de 2 kg e sem oscilar. Quais são K e B?

**2.** Para $J=[1\ \ 1]$ e duas juntas, ache o projetor no espaço nulo e projete $z=(1,0)$.

**3.** Calcule $N_1$ e $N_2$ para 3 m/s². Que μ mínimo permite isso, somando os dois pés?

**4.** Com μ = 0,8, a que altura do centro de massa o tombo passa a ser o primeiro limite?

**5.** Por que o programa retorna 3,999 em vez de 4 no segundo pedido?

<details>
<summary>Resposta 1</summary>

K = 10/0,05 = 200 N/m. B = 2√(2 × 200) = 40 N·s/m.

</details>

<details>
<summary>Resposta 2</summary>

J⁺ = (1/2, 1/2)ᵀ. N = [[1/2, −1/2], [−1/2, 1/2]]. A projeção é (0,5; −0,5), e a soma é zero, como tinha de ser.

</details>

<details>
<summary>Resposta 3</summary>

ha/d = 5,143. N₁ = 74,8 N e N₂ = 23,3 N. μ = a/g = 0,306.

</details>

<details>
<summary>Resposta 4</summary>

O tombo vem antes quando gd/h < μg, ou h > d/μ = 0,4375 m. O robô do exemplo, com 0,60 m, tomba primeiro.

</details>

<details>
<summary>Resposta 5</summary>

O custo tem um segundo termo, 1e−6 vezes as forças ao quadrado. Ele aceita um erro minúsculo na aceleração para gastar menos força. É a diferença entre peso e igualdade, em miniatura.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [P3 · Corpo inteiro e troca de apoio](/pernas-avancado/troca-de-apoio/)
