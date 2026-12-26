---
title: "6.7 · Identificação de parâmetros"
description: "O modelo do seu motor acerta tudo quando ele gira para um lado. Na hora de inverter, erra feio. O que está errado, o valor do atrito ou a fórmula do atrito?"
---

O modelo do seu motor acerta tudo quando ele gira para um lado. Na hora de inverter, erra feio. O que está errado, o valor do atrito ou a fórmula do atrito?

Identificar parâmetros é responder a isso com dados: você mexe no robô, mede, e pergunta quais números fazem a equação combinar com o que aconteceu. Aqui vamos do ajuste de um número só até seis de uma vez, e aprender a desconfiar de um ajuste bonito demais.

**Antes de começar:** [mínimos quadrados](/matematica/minimos-quadrados/), [motor de corrente contínua](/fisica/eletricidade-e-motor/), [ruído e calibração](/estimacao/ruido-e-calibracao/) e [derivadas](/matematica/regras-de-derivacao/).

## Um parâmetro, três medições

Gire um motor em velocidade constante. Sem aceleração, todo o torque vai para vencer o atrito. Se o atrito for viscoso, $\tau=b\,\omega$. Três ensaios sintéticos, inventados para a conta:

| ω (rad/s) | τ (N·m) |
| --- | --- |
| 10 | 0,21 |
| 20 | 0,39 |
| 30 | 0,60 |

Cada linha sozinha dá um b diferente: 0,0210, 0,0195 e 0,0200. Qual usar? Nenhum. Procure o b que deixa a soma dos erros ao quadrado a menor possível:

$$
S(b)=\sum_i(\tau_i-b\,\omega_i)^2
$$

No fundo do vale a derivada é zero:

$$
\frac{dS}{db}=-2\sum_i\omega_i(\tau_i-b\,\omega_i)=0\quad\Rightarrow\quad b=\frac{\sum_i\omega_i\tau_i}{\sum_i\omega_i^2}
$$

Com os números: $2{,}1+7{,}8+18=27{,}9$ em cima, $100+400+900=1400$ embaixo, e $b=0{,}01993$ N·m·s/rad. O denominador já traz um aviso: com o motor parado ele é zero, e não há atrito viscoso para medir.

![Outro conjunto de dados, só para ver a ideia: os segmentos verticais são os resíduos. Este é um quadro do meio da animação: a reta ainda está sendo ajustada, com inclinação 0,377, e o mínimo fica em 0,453. A numeração na imagem é de uma edição anterior.](/midia/b49.png)

A reta procurando o mínimo está em [Robótica em Manim](/midia/robotica-manim.mp4), em 19:12.

### Quanto confiar nesse número?

Se você repetir o ensaio, o ruído muda e b muda junto. Troque $\tau_i=b\omega_i+\varepsilon_i$ na fórmula: o que sobra além do b verdadeiro é uma soma ponderada dos ruídos. Se eles forem independentes, com variância σ², as variâncias se somam:

$$
\operatorname{Var}(\hat b)=\frac{\sigma^2}{\sum_i\omega_i^2}
$$

O chapéu em $\hat b$ quer dizer "estimado". Estimamos σ² pela soma dos resíduos ao quadrado dividida por n − 1, porque um dos n dados foi gasto para achar b. A raiz da variância é o **erro padrão**.

```python
import numpy as np

velocidade = np.array([10, 20, 30])
torque = np.array([0.21, 0.39, 0.60])
b = (velocidade @ torque) / (velocidade @ velocidade)
residuo = torque - b * velocidade
desvio = np.sqrt(residuo @ residuo / (len(torque) - 1))
erro_padrao = desvio / np.sqrt(velocidade @ velocidade)
print("b:", b.round(5), "N·m·s/rad")
print("resíduos:", residuo.round(5))
print("erro padrão:", erro_padrao.round(6))
```

```text
b: 0.01993 N·m·s/rad
resíduos: [ 0.01071 -0.00857  0.00214]
erro padrão: 0.000262
```

Preveja um quarto ensaio, a 40 rad/s: 0,7971 N·m. Se a medição der 0,80, o resíduo é 0,0029 N·m. Três pontos servem para aprender a conta, não para confiar no motor. E o erro padrão só enxerga ruído aleatório. Um sensor de torque que lê 5% a mais desloca b sem deixar rastro nos resíduos.

## O motor de verdade tem três parâmetros

Com inércia J e atrito seco c, a equação fica

$$
\tau=J\dot\omega+b\,\omega+c\,\tanh(\omega/v_s)
$$

A tangente hiperbólica é um interruptor suave: vale −1 para um lado, +1 para o outro e passa pelo zero sem degrau. O $v_s$ diz em que velocidade ela vira. Por enquanto ele é conhecido.

Repare: os três desconhecidos só aparecem multiplicando coisas que você mede. Isso é **linear nos parâmetros**, mesmo com uma tanh no meio. Cada instante vira uma linha de uma matriz X, chamada regressor:

$$
\begin{bmatrix}\dot\omega&\omega&\tanh(\omega/v_s)\end{bmatrix}\begin{bmatrix}J\\b\\c\end{bmatrix}=\tau
$$

Empilhe tudo e o mínimo sai de $X^TX\,p=X^T\tau$, com p o vetor dos parâmetros. O `lstsq` resolve isso sem montar $X^TX$, que piora o arredondamento.

Há um porém: ninguém mede $\dot\omega$ direto, e derivar sinal ruidoso é pedir para sofrer. O truque é **integrar a equação em janelas**. A integral de $J\dot\omega$ é só J vezes a diferença de velocidade entre as pontas:

$$
\int\tau\,dt=J\,(\omega_{fim}-\omega_{início})+b\int\omega\,dt+c\int\tanh(\omega/v_s)\,dt
$$

Vamos criar um motor falso, com parâmetros que só a simulação conhece, e fingir que não sabemos:

```python
J_real, b_real, c_real = 0.02, 0.05, 0.12
h = 0.001

def ensaio(torque_aplicado, semente, duracao=10):
    t = np.arange(0, duracao, h)
    tau = torque_aplicado(t)
    omega = np.zeros(len(t))
    for k in range(len(t) - 1):
        atrito = b_real * omega[k] + c_real * np.tanh(omega[k] / 0.5)
        omega[k + 1] = omega[k] + h * (tau[k] - atrito) / J_real
    ruido = np.random.default_rng(semente).normal(0, 0.05, len(t))
    return t, tau, omega + ruido

def regressor(tau, omega, passo=50, com_atrito_seco=True):
    inicio = np.arange(0, len(tau) - passo, passo)
    fim = inicio + passo
    soma = lambda sinal: h * np.add.reduceat(sinal[: fim[-1]], inicio)
    colunas = [omega[fim] - omega[inicio], soma(omega)]
    if com_atrito_seco:
        colunas.append(soma(np.tanh(omega / 0.5)))
    return np.column_stack(colunas), soma(tau)
```

As janelas têm 50 ms e o `reduceat` soma cada uma. O ruído de velocidade tem desvio de 0,05 rad/s.

## Um ajuste só vale se acertar o que não viu

Ajuste com um ensaio e cobre em outro, com uma entrada bem diferente. O treino usa senos; o teste usa um torque quadrado, que inverte de uma vez. E vamos comparar dois modelos, com e sem atrito seco. A nota é o **RMSE**, a raiz da média dos erros ao quadrado, aqui em N·m.

```python
def treino(t):
    return 0.4 * np.sin(1.3 * t) + 0.25 * np.sin(4.1 * t)

def teste(t):
    return 0.35 * np.sign(np.sin(0.9 * t))

t, tau, omega = ensaio(treino, semente=1)
t_teste, tau_teste, omega_teste = ensaio(teste, semente=2)

for com_atrito_seco in [False, True]:
    X, y = regressor(tau, omega, com_atrito_seco=com_atrito_seco)
    parametros = np.linalg.lstsq(X, y, rcond=None)[0]
    X_novo, y_novo = regressor(tau_teste, omega_teste, com_atrito_seco=com_atrito_seco)
    rmse_treino = np.sqrt(np.mean((y - X @ parametros) ** 2)) / 0.05
    rmse_teste = np.sqrt(np.mean((y_novo - X_novo @ parametros) ** 2)) / 0.05
    print(parametros.round(4), "treino:", rmse_treino.round(4), "teste:", rmse_teste.round(4), "N·m")
```

```text
[0.0196 0.0782] treino: 0.0623 teste: 0.0392 N·m
[0.0195 0.0502 0.1189] treino: 0.0286 teste: 0.0288 N·m
```

O segundo modelo recuperou (0,0195; 0,0502; 0,1189), bem perto de (0,02; 0,05; 0,12), e erra igual no treino e no teste. É o que se espera quando só sobrou ruído.

O primeiro fez outra coisa: sem uma vaga para o atrito seco, empurrou tudo para b, que inchou de 0,05 para 0,078. O número não é um b mal medido. É um b tentando fazer o serviço de dois.

![À esquerda, um ajuste já no mínimo, com os resíduos marcados. À direita, os resíduos no teste: sem atrito seco, os pontos laranja formam um desenho que depende da velocidade; com ele, os verdes viram uma nuvem.](/midia/identificacao.png)

Esse desenho é a pista. **Resíduo com forma é física que faltou no modelo**:

* salta de sinal quando a velocidade inverte: falta atrito seco;
* faz curva com a velocidade: teste uma perda não linear, como arrasto;
* não tem forma nenhuma: pare de inventar termos.

Procure você os dois números, só olhando o resíduo. A escolha "Só ±3 rad/s" é o assunto da próxima seção.

<cena-3d nome="residuo-com-forma"></cena-3d>

## Seus dados conseguem separar os parâmetros?

Torque constante, 10 segundos, milhares de amostras. Deve dar um belo ajuste, não?

```python
def constante(t):
    return np.full(len(t), 0.3)

X_ruim, y_ruim = regressor(*ensaio(constante, semente=3)[1:])
X_bom, y_bom = regressor(tau, omega)
for nome, X in [("constante", X_ruim[20:]), ("variado", X_bom)]:
    normalizado = X / np.linalg.norm(X, axis=0)
    print(nome, np.linalg.svd(normalizado, compute_uv=False).round(3))
print("ajuste com torque constante:", np.linalg.lstsq(X_ruim[20:], y_ruim[20:], rcond=None)[0].round(4))
```

```text
constante [1.415 0.999 0.008]
variado [1.37  1.    0.351]
ajuste com torque constante: [ 0.  -0.   0.3]
```

O ajuste jurou que o motor não tem inércia nem atrito viscoso, só 0,3 N·m de atrito seco. E o resíduo é praticamente zero! Com velocidade constante, 0,05 · 3,6 + 0,12 também dá 0,3. Infinitas combinações explicam os mesmos dados, e a conta escolheu uma.

O sinal de alarme está nos [valores singulares](/matematica/minimos-quadrados/): 0,008 no menor quer dizer que há uma direção no espaço dos parâmetros que os dados quase não enxergam. Divida cada coluna pela sua norma antes de olhar, senão você compara rad/s com rad/s².

Inverter o sentido basta? Não, se o módulo for o mesmo. Com ±1 rad/s, a coluna do sinal é igual à coluna da velocidade:

```python
for modulos in [[1, -1, 1, -1], [1, 2, -1, -2]]:
    X = np.column_stack([modulos, np.sign(modulos)])
    print(modulos, "posto:", np.linalg.matrix_rank(X), "autovalores:", np.linalg.eigvalsh(X.T @ X).round(3))
```

```text
[1, -1, 1, -1] posto: 1 autovalores: [0. 8.]
[1, 2, -1, -2] posto: 2 autovalores: [ 0.292 13.708]
```

Há dois problemas diferentes escondidos aqui:

* **Dados pobres.** O modelo permite separar os parâmetros, o ensaio é que não. Varie velocidade e aceleração.
* **Modelo ambíguo.** Um carrinho solto obedece $\dot v=-(b/m)v$. Dobre b e m e nada muda. Nenhum ensaio solto separa os dois; você precisa aplicar uma força conhecida.

Para quem ajusta com o robô andando, a exigência tem nome, **excitação persistente**. Toda janela de N amostras precisa conter informação em todas as direções:

$$
\sum_{k=t}^{t+N-1}\varphi_k\varphi_k^T\succeq\alpha I,\qquad \alpha>0
$$

φ é uma linha do regressor, em pé. O símbolo ⪰ diz que, escolhida qualquer direção de comprimento 1, a soma das projeções ao quadrado passa de α. Uma hora boa seguida de uma hora parada não conta.

## Ajustar enquanto o robô anda

Guardar todas as amostras e refazer a conta a cada passo não cabe em um microcontrolador. Os **mínimos quadrados recursivos** atualizam a estimativa com uma medição por vez:

$$
K=\frac{P\varphi}{\lambda+\varphi^TP\varphi},\qquad \hat p_{novo}=\hat p+K\,(y-\varphi^T\hat p),\qquad P_{novo}=\frac{P-K\varphi^TP}{\lambda}
$$

Leia o meio: estimativa nova = velha + ganho × surpresa. P mede a dúvida que ainda resta. Começa enorme ("não sei nada") e encolhe. É a mesma ideia do [filtro de Kalman](/estimacao/kalman/), aplicada a parâmetros. O λ é o esquecimento: com 1, tudo conta igual; abaixo de 1, o passado perde peso.

O exemplo abaixo é independente do motor anterior. Usa uma junta com b = 0,40 e c = 0,18, ajusta com 180 amostras e valida com 70. O torque já vem descontado da inércia.

```python
import numpy as np

gerador = np.random.default_rng(14)
k = np.arange(250)
v = 2 * np.sin(0.07 * k) + 0.3 * np.cos(0.31 * k)
X = np.column_stack([v, np.tanh(v / 0.06)])
y = X @ [0.4, 0.18] + gerador.normal(0, 0.015, len(k))

P = 100 * np.eye(2)
estimativa = np.zeros(2)
for linha, medida in zip(X[:180], y[:180]):
    ganho = P @ linha / (1 + linha @ P @ linha)
    estimativa = estimativa + ganho * (medida - linha @ estimativa)
    P = P - np.outer(ganho, linha) @ P

rmse = np.sqrt(np.mean((X[180:] @ estimativa - y[180:]) ** 2))
em_lote = np.linalg.lstsq(X[:180], y[:180], rcond=None)[0]
print("recursivo:", estimativa.round(4))
print("em lote:  ", em_lote.round(4))
print("RMSE nas 70 amostras de validação:", rmse.round(4), "N·m")
```

```text
recursivo: [0.4007 0.1803]
em lote:   [0.4007 0.1803]
RMSE nas 70 amostras de validação: 0.0149 N·m
```

Mesma resposta, sem guardar nada. O RMSE de 0,015 é o próprio ruído que colocamos.

![A cada medida, a estimativa se acomoda. Verde é a parcela viscosa, que vai para 0,40; laranja é o atrito seco, que vai para 0,18. Valores em SI.](/midia/p49.png)

[Assistir à animação da estimativa · 8 s](/midia/p49.mp4). O código original está na seção 49 de `Controle.ipynb`, dentro de [Controle-46-60.zip](/midia/controle-46-60.zip).

:::caution

Esquecimento com robô parado é armadilha. Sem informação nova, dividir P por λ a cada passo faz a dúvida crescer sem parar, e o primeiro ruído joga a estimativa longe. Congele a atualização quando não houver excitação.

:::

## E se o parâmetro estiver dentro da função?

Se $v_s$ também for desconhecido, ele está preso dentro da tanh e a conta deixa de ser linear. Aí entra um otimizador, que parte de um chute e desce o vale, como em [Gauss–Newton](/controle/otimizacao/):

```python
from scipy.optimize import least_squares

gerador = np.random.default_rng(49)
v = np.linspace(-2, 2, 400)
medido = 0.4 * v + 0.18 * np.tanh(v / 0.06) + gerador.normal(0, 0.005, len(v))

def residuos(p):
    viscoso, seco, v_s = p
    return viscoso * v + seco * np.tanh(v / v_s) - medido

ajuste = least_squares(residuos, [0.3, 0.1, 0.1], bounds=([0, 0, 0.001], [2, 2, 1]))
variancia = ajuste.fun @ ajuste.fun / (len(v) - 3)
incerteza = np.sqrt(np.diag(variancia * np.linalg.inv(ajuste.jac.T @ ajuste.jac)))
print("estimativa:", ajuste.x.round(4))
print("erro padrão:", incerteza.round(4))
```

```text
estimativa: [0.3992 0.1807 0.0618]
erro padrão: [0.0005 0.0006 0.0011]
```

O terceiro erro padrão é proporcionalmente o maior: só as poucas amostras perto de velocidade zero falam sobre $v_s$. Teste outros chutes iniciais. Se cada um terminar em um lugar, o vale tem mais de um fundo.

## Massa, centro de massa e tensor de inércia

**Massa.** Robô parado sobre balanças: some as leituras em newtons e divida por g.

**Centro de massa.** É a média das posições dos apoios, ponderada pelas forças. Com 30 N na roda da frente, em x = 0,2 m, e 20 N na de trás, em x = −0,2 m: $x=(30\cdot0{,}2-20\cdot0{,}2)/50=0{,}04$ m. A altura não aparece nessa pose. Incline o robô em um ângulo conhecido e pese de novo.

**Tensor.** O [tensor de inércia](/bracos/corpo-rigido/) tem seis números, e $\tau=I\dot\omega+\omega\times I\omega$ é linear em todos. Para montar o regressor, ligue um coeficiente de cada vez e anote o torque que ele produz:

```python
def matriz(p):
    a, b, c, d, e, f = p
    return np.array([[a, d, e], [d, b, f], [e, f, c]])

def torque_de(I, omega, aceleracao):
    H = omega @ I
    return (aceleracao @ I + np.cross(omega, H)).ravel()

I_real = matriz([0.13, 0.15, 0.20, 0.01, 0.02, 0.01])
gerador = np.random.default_rng(49)
omega, aceleracao = gerador.normal(size=(2, 200, 3))
X = np.column_stack([torque_de(matriz(base), omega, aceleracao) for base in np.eye(6)])
y = torque_de(I_real, omega, aceleracao) + gerador.normal(0, 0.001, len(X))
coeficientes = np.linalg.lstsq(X, y, rcond=None)[0]
momentos = np.linalg.eigvalsh(matriz(coeficientes))
print(matriz(coeficientes).round(4))
print("posto:", np.linalg.matrix_rank(X), "| momentos principais:", momentos.round(4))
print("desigualdade triangular:", bool(momentos[0] + momentos[1] >= momentos[2]))
```

```text
[[0.13   0.01   0.0199]
 [0.01   0.15   0.01  ]
 [0.0199 0.01   0.2001]]
posto: 6 | momentos principais: [0.1228 0.1494 0.2079]
desigualdade triangular: True
```

O posto 6 diz que os giros mexeram em todos os eixos. As duas últimas verificações perguntam se um corpo com esse tensor pode existir.

## Tente derrubar o seu modelo

Um modelo que você só testou onde ele acerta não foi testado. Veja uma previsão ao lado da medição:

![Previsão e medição simulada. O patamar medido fica em 0,72 onde o modelo previa 0,90. A numeração na imagem é de uma edição anterior.](/midia/b52.png)

A cena está em [Robótica em Manim](/midia/robotica-manim.mp4), em 20:24. A razão é 0,72/0,90 = 0,8. Duas histórias explicam isso: um **parâmetro** errado (o ganho é 20% menor) ou uma **estrutura** errada (falta uma perda na equação). Como separar? Corrija o ganho e mude a entrada. Se o ganho novo também acerta o outro ensaio, era parâmetro. Se cada entrada pede um ganho diferente, falta física.

Também dá para refutar modelos com contas de uma linha:

```python
import numpy as np

J = np.array([[0.0, 0.0], [2.0, 1.0]])
alvo = np.array([1.0, 0.0])
juntas = np.linalg.pinv(J) @ alvo
print("posto:", np.linalg.matrix_rank(J), "erro na ponta:", np.linalg.norm(J @ juntas - alvo), "m/s")

atrito, normal, pedido = 0.6, 5 * 9.81, 31.81
print("margem de aderência:", round(atrito * normal - pedido, 2), "N")
```

```text
posto: 1 erro na ponta: 1.0 m/s
margem de aderência: -2.38 N
```

O primeiro teste pede velocidade horizontal a um [braço esticado](/bracos/jacobiano/). O algoritmo devolve a melhor resposta possível, que é não ir. O segundo cobra das rodas mais força do que o [chão segura](/robos-moveis/forcas-na-base/): a hipótese de rolar sem escorregar cai por 2,38 N. Em movimento, a normal muda com o tempo; use a série dela e anote o primeiro instante em que a margem fica negativa.

E as derivadas que você calculou à mão? Compare cada coluna com [diferenças centrais](/matematica/varias-variaveis/). O script `defesa.py`, em [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip), faz isso para três robôs. A última célula de [Derivacoes.ipynb](/midia/derivacoes.ipynb) também.

| Sistema | Entrada e saída | Maior diferença, com passo de 10⁻⁶ |
| --- | --- | --- |
| Base a 1 m/s | dois torques → pose no plano | 2,68 × 10⁻¹¹ |
| Pêndulo em pé | força horizontal → posição e ângulo | 2,73 × 10⁻¹¹ |
| Drone nivelado | empuxo e três momentos → posição e atitude | 3,28 × 10⁻¹⁰ |

Isso prova que a derivada foi bem programada. Não prova que a física está certa, porque os dois caminhos partem da mesma função. Para isso, só medição.

## Mude e preveja

No ensaio do motor, multiplique o torque de treino por 0,3. A velocidade cai para perto da faixa em que a tanh ainda está virando. Antes de rodar, diga qual parâmetro vai sofrer mais e confira pelo menor valor singular.

<details>

<summary>O que aconteceu aqui</summary>

O viscoso, $b$. O menor valor singular cai de 0,32 para 0,05, e a incerteza de $b$ cresce 19 vezes. A do atrito seco cresce perto de 4, e a da inércia também.

A velocidade não passa mais de 1,1 rad/s. Tão devagar, atrito viscoso e atrito seco se parecem, e a conta não sabe a quem dar a culpa. No teste, o erro sobe de 0,029 para 0,071 N·m.

</details>

## Onde isso falha

Mínimos quadrados supõe ruído no torque e velocidade perfeita. No nosso motor o ruído estava na velocidade, que entra em X. Isso puxa a estimativa para um lado, e mais dados não consertam. Repetindo o ensaio de treino com 30 ruídos diferentes, J ficou sempre em torno de 0,0194, com desvio de 0,00007, e nunca chegou a 0,0200. Baixando o ruído de 0,05 para 0,005 rad/s, o ajuste foi a 0,0200.

Resíduos vizinhos no tempo também costumam ser parecidos entre si, e aí o erro padrão calculado aqui sai otimista. E todos os dados desta página são sintéticos: mostram que o algoritmo funciona, não que o seu motor é assim. A medição de verdade começa em [Da simulação à bancada](/robo-real/identificar-e-validar/).

## Treino rápido

1. Um ensaio só: 20 rad/s e 0,4 N·m. Qual o b?
2. O resíduo salta quando a velocidade inverte. O que falta no modelo?
3. Erro pequeno no treino e grande no teste. O que desconfiar?
4. Velocidade constante o ensaio todo. Dá para achar a inércia?
5. Um valor singular quase zero. O que isso diz?

<details>

<summary>Respostas do treino</summary>

1. 0,02 N·m·s/rad.
2. Atrito seco.
3. Do modelo, ou de um treino pobre.
4. Não. Ela só aparece com aceleração.
5. Que há uma combinação de parâmetros que os dados não enxergam.

</details>

## Exercícios

**1.** Um modelo errou +1 e −1 em duas previsões. A média dos erros é zero. Qual o RMSE, e por que a média engana?

<details>
<summary>Resposta 1</summary>

$\sqrt{(1+1)/2}=1$. Os sinais se cancelam na média, mas não ao quadrado. A média serve para outra coisa: mostrar se o modelo erra sempre para o mesmo lado.

</details>

**2.** Você mediu torque só a +2 e −2 rad/s. Por que não dá para separar b de c? Como refazer o ensaio para achar também $v_s$?

<details>
<summary>Resposta 2</summary>

As duas linhas do regressor são opostas e contam a mesma história: $2b+c$. Use vários módulos, com alguns bem acima da transição, para b e c, e alguns dentro dela, para $v_s$. Guarde um trecho para validar.

</details>

**3.** Para velocidades positivas $v_1$ e $v_2$, o determinante de $\begin{bmatrix}v_1&1\\v_2&1\end{bmatrix}$ vale quanto? O que isso diz sobre medir a 10,0 e 10,1 rad/s?

<details>
<summary>Resposta 3</summary>

$v_1-v_2$. Com 10,0 e 10,1 ele é −0,1: existe solução, mas um erro de 0,01 N·m na diferença dos torques vira 0,1 N·m·s/rad em b. Afaste as velocidades.

</details>

**4.** Quer reduzir o erro padrão de b à metade. Quantas medições a mais, na mesma faixa de velocidades? E se dobrar as velocidades?

<details>
<summary>Resposta 4</summary>

O erro cai com $1/\sqrt{\sum\omega_i^2}$. O total precisa ser quatro vezes maior: para cada medição que você já tem, faça mais três. Ou repita as mesmas medições no dobro da velocidade, enquanto o atrito continuar linear.

</details>

**5.** Prepare a defesa de um robô seu: hipóteses, estados, entradas, saídas, ponto de operação, matrizes A, B, C e D e um gráfico que mostre onde o modelo quebra. Que tamanho têm as matrizes A e B da base móvel, do pêndulo e do drone da tabela?

<details>
<summary>Resposta 5</summary>

Base: A 5×5 e B 5×2. Pêndulo: 4×4 e 4×1. Drone: 12×12 e 12×4. Em C, cada linha da identidade escolhe um estado medido, e D é zero. Bons gráficos de limite: erro da base na [curva](/controle/seguir-uma-curva/), tração pedida contra tração disponível e altitude perdida quando o [drone](/voo/controle-do-pairado/) inclina.

</details>

**Próximo:** [6.8 · Estimação de atitude](/estimacao/atitude/)
