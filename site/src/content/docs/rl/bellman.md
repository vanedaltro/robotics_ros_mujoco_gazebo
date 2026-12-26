---
title: "8.3 · Equação de Bellman e programação dinâmica"
description: "Quanto vale estar no meio do corredor? No capítulo anterior gastamos 10 000 tentativas para chegar perto de 3,21. Dá para achar esse número sem sortear nada, só com…"
---

Quanto vale estar no meio do corredor? No capítulo anterior gastamos 10 000 tentativas para chegar perto de 3,21. Dá para achar esse número **sem sortear nada**, só com contas de somar e multiplicar. E, de brinde, sai a melhor decisão em cada casa.

O truque: o valor de um lugar depende do valor dos vizinhos. Quem mora perto da tomada vale muito. Quem mora perto de quem mora perto da tomada também vale. Vamos espalhar essa fofoca pelo corredor até ela parar de mudar.

**Antes de começar:** [MDP e retorno](/rl/mdp-e-retorno/), [LQR](/controle/lqr/) e, para a roda, [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

## A equação de Bellman, em uma linha de raciocínio

Já vimos que $G_t=r_t+\gamma G_{t+1}$: o retorno é a nota de agora mais o futuro descontado. Tire a média dos dois lados. A média do retorno é o valor, então:

$$
V^\pi(s)=\mathbb E\left[r+\gamma V^\pi(s')\right]
$$

Aqui $s'$ é o estado seguinte, sorteado pelo ambiente. A equação diz: **o valor daqui é a nota de agora mais o valor de onde vou parar**, na média.

Essa é a equação de Bellman para uma política fixa. Se em vez de seguir uma política você escolher sempre a melhor ação, aparece um máximo:

$$
V^\star(s)=\max_a\ \mathbb E\left[r+\gamma V^\star(s')\mid s,a\right]
$$

A estrela significa "o melhor possível". O pedaço dentro do máximo tem nome próprio, porque vamos usá-lo muito. É o **valor da ação**:

$$
Q^\star(s,a)=\mathbb E\left[r+\gamma V^\star(s')\mid s,a\right]
$$

$V$ responde "quanto vale estar aqui?". $Q$ responde "quanto vale fazer isto aqui?". Com o $Q$ em mãos, decidir é fácil: escolha a ação de maior $Q$.

## Uma rodada na mão

Há um probleminha. Para saber $V$ da casa 2, preciso do $V$ da casa 1, que depende do $V$ da casa 2. Saída: comece com um chute qualquer e vá corrigindo. O chute mais preguiçoso é zero em tudo.

**Rodada 1, casa 1, ação esquerda.** Com 0,8 chega à tomada. Com 0,2 escorrega para a casa 2, que por enquanto vale zero:

$$
Q=0{,}8\times(10+0{,}9\times0)+0{,}2\times(-1+0{,}9\times0)=7{,}8
$$

Para a direita, os pesos trocam: $0{,}2\times10+0{,}8\times(-1)=1{,}2$. O máximo é 7,8. As casas 2 e 3 valem −1, porque qualquer passo custa 1. A casa 4 vale $0{,}8\times(-1)+0{,}2\times(-10)=-2{,}8$.

**Rodada 2, casa 2, ação esquerda.** Agora os vizinhos já têm valor:

$$
Q=0{,}8\,(-1+0{,}9\times7{,}8)+0{,}2\,(-1+0{,}9\times(-1))=4{,}816-0{,}38=4{,}436
$$

A notícia da tomada chegou à casa 2. Na próxima rodada ela chega à 3. Isso se chama **iteração de valor**, e é um caso de programação dinâmica: guardar respostas de problemas pequenos para montar as grandes.

```python
import numpy as np

GAMA = 0.9
ACOES = [-1, +1]

def nota_e_casa(casa, movimento):
    nova = casa + movimento
    if nova == 0:
        return 10, nova
    if nova == 5:
        return -10, nova
    return -1, nova

def valor_da_acao(V, casa, acao):
    soma = 0
    for chance, movimento in ((0.8, acao), (0.2, -acao)):
        nota, nova = nota_e_casa(casa, movimento)
        soma += chance * (nota + GAMA * V[nova])
    return soma

V = np.zeros(6)                  # as casas 0 e 5 são o fim: valem 0
for rodada in range(1, 41):
    novo = V.copy()
    for casa in range(1, 5):
        novo[casa] = max(valor_da_acao(V, casa, a) for a in ACOES)
    mudanca = np.abs(novo - V).max()
    V = novo
    if rodada in (1, 2, 3, 10, 40):
        print(rodada, V[1:5].round(2), f"mudança {mudanca:.5f}")

for casa in range(1, 5):
    q = [valor_da_acao(V, casa, a) for a in ACOES]
    print(f"casa {casa}: esquerda {q[0]:5.2f}   direita {q[1]:5.2f}")
```

```text
1 [ 7.8 -1.  -1.  -2.8] mudança 7.80000
2 [ 7.62  4.44 -2.22 -3.52] mudança 5.43600
3 [ 8.6   4.09  1.56 -4.4 ] mudança 3.78432
10 [ 8.86  5.95  3.13 -0.54] mudança 0.12618
40 [ 8.87  5.97  3.21 -0.49] mudança 0.00000
casa 1: esquerda  8.87   direita  5.50
casa 2: esquerda  5.97   direita  2.91
casa 3: esquerda  3.21   direita -0.28
casa 4: esquerda -0.49   direita -7.62
```

O 3,21 da casa 3 apareceu, sem nenhum sorteio. E a melhor ação é a esquerda em todas as casas, até na 4, onde o valor é negativo: a situação é ruim, mas ainda é a melhor saída.

Agora em barras, uma rodada por vez. Compare a rodada 2 com a conta que fizemos na mão.

<cena-3d nome="valor-casa-por-casa"></cena-3d>

## Por que a conta converge?

Parece sorte começar do zero e chegar à resposta. Não é. Suponha que a sua tabela esteja errada em no máximo $E$ em qualquer casa.

1. Numa rodada, o valor novo é nota mais $\gamma$ vezes uma média de valores antigos.
2. A nota está certa. O erro só entra pelos valores antigos, que erram no máximo $E$.
3. A média de erros de até $E$ também é de até $E$. Escolher o maior $Q$ não aumenta isso.
4. Tudo está multiplicado por $\gamma$. Logo o erro novo é no máximo $\gamma E$.

Com $\gamma=0{,}9$, cada rodada elimina pelo menos 10% do pior erro. Depois de $k$ rodadas sobra no máximo $\gamma^kE$. O chute inicial não importa; ele é esquecido.

## O LQR estava aqui o tempo todo

Pegue um sistema com um número só: $x'=x+u$. Queremos $x$ perto de zero gastando pouco, com custo $x^2+u^2$ por decisão e sem desconto. Vamos chutar que o custo futuro tem a forma $p\,x'^2$, com $p$ a descobrir. Bellman, agora com mínimo porque é custo:

$$
p_{novo}\,x^2=\min_u\left[x^2+u^2+p\,(x+u)^2\right]
$$

1. Derive em $u$ e iguale a zero: $2u+2p(x+u)=0$.
2. Isole: $u=-\dfrac{p}{1+p}\,x$. Olha aí a realimentação linear. O ganho é $K=p/(1+p)$.
3. Coloque de volta e simplifique: $p_{novo}=1+\dfrac{p}{1+p}$.

Comece com $p=0$ e repita: 1; 1,5; 1,6; 1,615…

```python
p = 0.0
for rodada in range(1, 7):
    ganho = p / (1 + p)
    p = 1 + p - p * ganho
    print(f"rodada {rodada}: p = {p:.4f}")
print(f"ganho final: {p / (1 + p):.4f}")
```

```text
rodada 1: p = 1.0000
rodada 2: p = 1.5000
rodada 3: p = 1.6000
rodada 4: p = 1.6154
rodada 5: p = 1.6176
rodada 6: p = 1.6180
ganho final: 0.6180
```

Essa repetição é a **equação de Riccati** do LQR, com matrizes de tamanho 1. O LQR é iteração de valor num caso camarada: o valor é uma parábola, então em vez de uma tabela basta guardar um número. (E sim, 1,618 é a proporção áurea. Ela aparece onde menos se espera.)

## Agora uma roda de verdade

Uma roda gira num eixo fixo. A inércia é $J=0{,}02$ kg·m², o atrito viscoso é $b=0{,}06$ N·m·s/rad, e a meta é girar a 6 rad/s. A cada $h=50$ ms escolhemos um entre nove torques, de −0,8 a +0,8 N·m.

Com o torque $\tau$ constante durante $h$, a equação $J\dot\omega=\tau-b\omega$ tem solução exata:

$$
\omega'=\alpha\,\omega+(1-\alpha)\frac{\tau}{b},\qquad \alpha=e^{-bh/J}=0{,}861
$$

A recompensa desconta o erro e um pouco do esforço:

$$
r=-(\omega'-6)^2-0{,}05\,\tau^2
$$

A velocidade é contínua, e tabela tem linhas. A saída é escolher 401 velocidades de referência e, entre duas delas, **interpolar**: traçar uma reta de um valor ao outro. É o que `np.interp` faz.

```python
h, J, b = 0.05, 0.02, 0.06       # s, kg·m², N·m·s/rad
a = np.exp(-b * h / J)
torques = np.linspace(-0.8, 0.8, 9)
grade = np.linspace(-14, 14, 401)

def proxima(velocidade, torque):
    return a * velocidade + (1 - a) * torque / b

def nota(nova, torque):
    return -(nova - 6) ** 2 - 0.05 * torque ** 2

chegada = proxima(grade[:, None], torques)
notas = nota(chegada, torques)
V = np.zeros(len(grade))
for rodada in range(1000):
    Q = notas + 0.95 * np.interp(chegada, grade, V)
    novo = Q.max(axis=1)
    mudanca = np.abs(novo - V).max()
    V = novo
    if mudanca < 1e-6:
        break
print("rodadas:", rodada + 1, "  valor em 6 rad/s:", np.interp(6, grade, V).round(3))
```

```text
rodadas: 200   valor em 6 rad/s: -0.541
```

Para decidir, olhamos um passo à frente e somamos o valor de onde vamos cair:

```python
def decidir(velocidade):
    nova = proxima(velocidade, torques)
    return torques[np.argmax(nota(nova, torques) + 0.95 * np.interp(nova, grade, V))]

velocidade = -4.3
velocidades = []
comandos = []
for _ in range(100):
    torque = decidir(velocidade)
    velocidades.append(velocidade)
    comandos.append(torque)
    velocidade = proxima(velocidade, torque)
velocidades = np.array(velocidades)
print("primeiros torques:", np.round(comandos[:9], 1))
print("últimos torques:  ", np.round(comandos[-9:], 1))
print("últimas velocidades:", velocidades[-5:].round(2))
print("erro RMS depois de 2 s:", np.sqrt(np.mean((velocidades[40:] - 6) ** 2)).round(4))
```

```text
primeiros torques: [0.8 0.8 0.8 0.8 0.8 0.8 0.2 0.4 0.4]
últimos torques:   [0.2 0.4 0.4 0.4 0.4 0.2 0.4 0.4 0.4]
últimas velocidades: [6.11 6.18 5.79 5.91 6.01]
erro RMS depois de 2 s: 0.1406
```

Ninguém mandou acelerar no máximo e depois aliviar. Isso saiu da conta.

E por que ela fica oscilando no fim? Para manter 6 rad/s seriam precisos $0{,}06\times6=0{,}36$ N·m, e esse degrau não existe na lista. O melhor plano possível alterna 0,4 e 0,2. Guarde o 0,1406: ele é o **melhor resultado possível** para esse conjunto de torques e essa recompensa, a menos do pequeno erro da grade. No próximo capítulo ele vira a régua do aprendizado.

![Valor de cada velocidade depois de 1, 5, 20 e 200 rodadas, e o torque escolhido para cada velocidade](/midia/rl-iteracao-de-valor.png)

*À esquerda, o valor depois de 1, 5, 20 e 200 rodadas; da quinta em diante as curvas quase se cobrem. À direita, a política em degraus: torque máximo longe da meta, alívio perto dela. Gráfico gerado com o código deste capítulo.*

## Onde isso falha

- **Precisa do modelo.** Usamos as chances do corredor e a equação da roda. Sem elas não dá para calcular a média.
- **A tabela explode.** Uma grandeza com 401 valores dá 401 linhas. Duas dão 160 801. O R180 com pernas tem mais de dez. É a **maldição da dimensionalidade**.
- **A grade tem borda.** Fora de ±14 rad/s o valor é repetido da ponta, e a decisão perde o sentido.

O próximo capítulo resolve o primeiro problema. As redes neurais, dois capítulos adiante, atacam o segundo.

## Experimento

Inclua o torque que falta: `torques = np.append(torques, 0.36)`. Preveja o que acontece com a oscilação e com o erro RMS. Depois rode a parte da roda outra vez.

<details>

<summary>O que aconteceu aqui</summary>

A oscilação some. O 0,36 é exatamente o torque que segura 6 rad/s, porque $0{,}06\times6=0{,}36$. Os últimos comandos viram todos 0,36, e o erro RMS vai de 0,14 para 0. O texto impresso mostra 0,4 porque arredonda.

O programa não ficou mais esperto. Ele ganhou a ferramenta que faltava.

</details>

## Treino rápido

1. Quanto vale um estado, em uma frase?
2. Tenho Q na mão. Como decido?
3. γ = 0,9 e o pior erro é 1. Quanto sobra, no máximo, em duas rodadas?
4. O chute inicial precisa ser bom?
5. Duas grandezas com 100 valores cada. Quantas linhas?

<details>

<summary>Respostas do treino</summary>

1. A nota de agora mais o valor descontado de onde vou parar, na média.
2. Escolho a ação de maior Q.
3. 0,81.
4. Não. Ele é esquecido.
5. 10 mil.

</details>

## Exercícios

**1.** Faça a rodada 2 da casa 1, ação esquerda, com os valores da rodada 1.

<details>

<summary>Resposta 1</summary>

$0{,}8\times10+0{,}2\times(-1+0{,}9\times(-1))=8-0{,}38=7{,}62$. É o que o programa mostra. Note que o valor **caiu** de 7,8 para 7,62: agora sabemos que escorregar tem consequências.

</details>

**2.** Com $\gamma=0{,}9$ e erro inicial de no máximo 10, quantas rodadas garantem erro menor que 0,01?

<details>

<summary>Resposta 2</summary>

Queremos $0{,}9^k\times10<0{,}01$, ou seja, $0{,}9^k<0{,}001$. Aplicando logaritmo, $k>\ln(0{,}001)/\ln(0{,}9)=65{,}6$. Bastam 66 rodadas. Na prática foram bem menos, porque essa é a garantia do pior caso.

</details>

**3.** No sistema $x'=x+u$, o custo vira $x^2+4u^2$. Qual a nova equação para $p$?

<details>

<summary>Resposta 3</summary>

Derivando: $8u+2p(x+u)=0$, logo $u=-\frac{p}{4+p}x$. Substituindo, $p_{novo}=1+\frac{4p}{4+p}$. O esforço ficou mais caro, então o ganho $p/(4+p)$ é menor para o mesmo $p$.

</details>

**4.** Um braço tem 6 juntas, cada uma com ângulo e velocidade. Com só 10 valores para cada grandeza, quantas linhas a tabela teria?

<details>

<summary>Resposta 4</summary>

São 12 grandezas: $10^{12}$ linhas, um trilhão. Guardando 8 bytes por linha, dá 8 TB para uma grade grosseira demais para controlar qualquer coisa.

</details>

**Próximo:** [8.4 · Aprender sem modelo: Monte Carlo, TD e Q-learning](/rl/q-learning/)
