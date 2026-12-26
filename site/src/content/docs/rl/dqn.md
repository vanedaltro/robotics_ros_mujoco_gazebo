---
title: "8.6 · Da tabela à rede: DQN"
description: "Temos o Q-learning, que aprende sozinho, e a rede neural, que adivinha entre um ponto e outro. Trocar a tabela pela rede parece questão de cinco minutos. Feita do…"
---

Temos o Q-learning, que aprende sozinho, e a rede neural, que adivinha entre um ponto e outro. Trocar a tabela pela rede parece questão de cinco minutos. Feita do jeito ingênuo, a troca produz uma rede que jura que ficar parado vale **6 milhões** de pontos. O máximo possível é 50.

Este capítulo mostra os dois remendos que transformam esse desastre em um algoritmo que equilibra o pêndulo: a **memória** e a **rede-alvo**. O resultado se chama DQN, de *deep Q-network*.

**Antes de começar:** [Q-learning](/rl/q-learning/), [Redes neurais do zero](/rl/redes-neurais/) e o arquivo `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## Trocar a tabela pela rede

A tabela tinha uma linha por estado e uma coluna por ação. A rede recebe o estado e devolve **todas as colunas de uma vez**:

```mermaid
flowchart LR
  A["inclinação<br/>e taxa"] --> B["64 neurônios"] --> C["64 neurônios"] --> D["5 valores Q<br/>um por comando"]
  D --> E["escolher<br/>o maior"]
```

Os cinco comandos são −1, −0,5, 0, 0,5 e 1. O DQN precisa de uma lista de ações, porque escolhe comparando uma por uma.

O alvo é o mesmo do Q-learning, com um detalhe que a tabela dava de graça:

$$
y=r+\gamma\,(1-d)\max_{a'}Q(s',a')
$$

Aqui $d$ vale 1 se o robô **caiu** nesse passo e 0 se não caiu. Quem caiu não tem futuro. A rede não sabe disso sozinha; é preciso zerar.

**Na mão**, com $\gamma=0{,}98$. Um passo rendeu 0,775, e o maior $Q$ do estado seguinte é 12:

- não caiu: $y=0{,}775+0{,}98\times12=12{,}535$;
- caiu, com os 10 de desconto: $y=0{,}775-10=-9{,}225$, e o 12 é ignorado.

A perda compara $Q(s,a)$ com $y$, e a retropropagação faz o resto.

## Por que o jeito ingênuo explode?

Há dois problemas, e nenhum deles existia na tabela.

**O alvo anda junto.** Na tabela, corrigir uma célula não mexe nas outras. Na rede, os pesos são compartilhados: aumentar $Q(s,a)$ aumenta também $Q(s',a')$, que está dentro do alvo. O alvo sobe, a rede persegue, o alvo sobe de novo. É o cachorro correndo atrás do próprio rabo, só que o rabo cresce.

Remendo: calcule o alvo com uma **cópia congelada** da rede, a rede-alvo, e só atualize a cópia de vez em quando. Aqui, a cada 500 decisões.

**Os exemplos são todos parecidos.** Duas decisões seguidas do pêndulo mostram quase o mesmo estado. Treinar só com a última é como estudar para a prova relendo a mesma página: a rede esquece o resto do livro.

Remendo: guarde tudo numa **memória** (*replay buffer*) e estude 64 lembranças sorteadas por vez. De quebra, cada experiência é usada várias vezes. Isso só é permitido porque o Q-learning é off-policy: ele pode aprender com o que uma versão antiga dele fez.

## O programa

Primeiro as peças:

```python
import numpy as np
import torch
from torch import nn
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

torch.set_num_threads(1)
ACOES = np.array([-1.0, -0.5, 0.0, 0.5, 1.0])
GAMA = 0.98

def nova_rede():
    return nn.Sequential(nn.Linear(2, 64), nn.ReLU(),
                         nn.Linear(64, 64), nn.ReLU(),
                         nn.Linear(64, len(ACOES)))

def tensor(x):
    return torch.as_tensor(np.asarray(x), dtype=torch.float32)

def gulosa(rede):
    def politica(estado):
        with torch.no_grad():
            valores = rede(tensor(estado / ESCALA))
        return ACOES[valores.argmax(dim=1).numpy()]
    return politica
```

`ReLU` é outra ativação: deixa passar os positivos e troca os negativos por zero. `no_grad` avisa que ali não precisamos de derivadas.

Agora o treino. São três etapas por decisão: agir e guardar, estudar, e às vezes atualizar a cópia. As opções `com_memoria` e `com_alvo` servem para desligar cada remendo depois.

```python
def treinar(semente, com_memoria=True, com_alvo=True, decisoes=12000):
    torch.manual_seed(semente)
    rng = np.random.default_rng(semente)
    rede = nova_rede()
    congelada = nova_rede()
    congelada.load_state_dict(rede.state_dict())
    otimizador = torch.optim.Adam(rede.parameters(), lr=1e-3)
    S = np.zeros((decisoes, 2))
    A = np.zeros(decisoes, int)
    R = np.zeros(decisoes)
    S2 = np.zeros((decisoes, 2))
    CAIU = np.zeros(decisoes)
    estado = sortear(rng, 1)
    idade = 0
    notas = []

    for k in range(decisoes):
        # 1. agir e guardar
        epsilon = max(0.05, 1 - k / 3000)
        if rng.random() < epsilon:
            acao = ACOES[rng.integers(5, size=1)]
        else:
            acao = gulosa(rede)(estado)
        novo = avancar(estado, acao)
        caiu = abs(novo[0, 0]) > QUEDA
        S[k] = estado[0] / ESCALA
        A[k] = np.argmax(ACOES == acao)
        R[k] = recompensa(estado, acao)[0] - 10 * caiu
        S2[k] = novo[0] / ESCALA
        CAIU[k] = caiu
        idade += 1
        if caiu or idade == PASSOS:
            estado = sortear(rng, 1)
            idade = 0
        else:
            estado = novo

        # 2. estudar 64 lembranças
        if k >= 500:
            if com_memoria:
                lote = rng.integers(0, k + 1, 64)
            else:
                lote = np.array([k])
            professora = congelada if com_alvo else rede
            with torch.no_grad():
                futuro = professora(tensor(S2[lote])).max(dim=1).values
                alvo = tensor(R[lote]) + GAMA * (1 - tensor(CAIU[lote])) * futuro
            previsto = rede(tensor(S[lote]))[torch.arange(len(lote)), torch.as_tensor(A[lote])]
            perda = nn.functional.smooth_l1_loss(previsto, alvo)
            otimizador.zero_grad()
            perda.backward()
            otimizador.step()

        # 3. atualizar a cópia e medir
        if k % 500 == 0:
            congelada.load_state_dict(rede.state_dict())
        if (k + 1) % 2000 == 0:
            nota, _ = testar(gulosa(rede), np.random.default_rng(1))
            notas.append(nota.mean())
    return rede, notas, int(CAIU.sum())
```

Duas observações. A `smooth_l1_loss` é o erro ao quadrado perto de zero e uma reta longe dele; assim um erro gigante não dá um tranco nos pesos. E quando o tempo acaba, `CAIU` continua 0: fim de cronômetro não é queda.

São 12 000 decisões, ou 4 minutos de pêndulo. Cada treino levou cerca de 10 s no computador usado.

```python
def mostrar(nome, **opcoes):
    print(nome)
    for semente in range(5):
        rede, notas, quedas = treinar(semente, **opcoes)
        with torch.no_grad():
            maior = rede(torch.zeros(1, 2)).max().item()
        print(f"  semente {semente}   notas {np.round(notas).astype(int)}   Q parado {maior:.0f}   quedas {quedas}")

mostrar("DQN completo")
```

```text
DQN completo
  semente 0   notas [  4 198 199 198 179 186]   Q parado 19   quedas 95
  semente 1   notas [151 193 199 198 197 196]   Q parado 19   quedas 88
  semente 2   notas [  2 198 194 197 197 175]   Q parado 19   quedas 91
  semente 3   notas [ 19 199 198 198 195 193]   Q parado 19   quedas 92
  semente 4   notas [ 15 195 197 198 192 192]   Q parado 19   quedas 96
```

Cada linha é um treino, e cada número é a nota medida a cada 2000 decisões, sem exploração. O máximo é 200. A última coluna conta as quedas durante o treino. Com 4000 decisões, os cinco já equilibram.

A nota também **desce** no fim em quase todos. Mais treino não é sempre melhor: guarde a melhor versão pelo caminho, não a última.

## O mistério do 19

Um robô parado em pé ganha 1 por decisão para sempre. Com $\gamma=0{,}98$ isso vale $1/(1-0{,}98)=50$. A rede diz 19. Está errada?

Está atrasada. Cada atualização da rede-alvo equivale a uma rodada da [iteração de valor](/rl/bellman/): a notícia do futuro anda um passo por cópia. Entre 500 e 12 000 decisões, houve 23 cópias. Partindo do zero, depois de $k$ rodadas o valor é

$$
1+\gamma+\dots+\gamma^{k-1}=\frac{1-\gamma^k}{1-\gamma}
$$

Com 23 rodadas dá 18,6; com 24, dá 19,2. Bate com os 19. O robô já equilibra com um valor pela metade, porque para decidir só importa **qual coluna é maior**, não o tamanho exato.

## Tirando um remendo de cada vez

```python
mostrar("sem rede-alvo", com_alvo=False)
mostrar("sem memória", com_memoria=False)
```

```text
sem rede-alvo
  semente 0   notas [5 5 5 5 5 5]   Q parado 6303656   quedas 459
  semente 1   notas [1 1 1 1 1 1]   Q parado 9599070   quedas 594
  semente 2   notas [5 5 5 5 5 5]   Q parado 5789908   quedas 467
  semente 3   notas [1 1 1 1 1 1]   Q parado 8332423   quedas 586
  semente 4   notas [1 1 1 1 1 1]   Q parado 11671672   quedas 592
sem memória
  semente 0   notas [ 17 102 185  47   5 187]   Q parado 15   quedas 266
  semente 1   notas [ 56  18  -3  -3 166 195]   Q parado 16   quedas 364
  semente 2   notas [  5  -3  12   8  -2 189]   Q parado 16   quedas 422
  semente 3   notas [  5  29 176  -3  -3 187]   Q parado 17   quedas 461
  semente 4   notas [ 10  99  14 190 188  -3]   Q parado 17   quedas 309
```

![Notas de cinco sementes: com o DQN completo sobem e ficam altas; sem rede-alvo ficam no chão; sem memória sobem e desabam](/midia/rl-dqn.png)

*Cada linha é uma semente. Repare no painel da direita: a nota sobe e despenca várias vezes. Gráfico gerado com o código deste capítulo.*

- **Sem rede-alvo**, os valores disparam para milhões e o pêndulo cai sempre. O cachorro alcançou a órbita.
- **Sem memória**, estudando só a última decisão, ele aprende e esquece. Quatro sementes terminam bem e uma termina no chão. Se só a semente 1 fosse mostrada, no fim do treino, você acharia que a memória é dispensável.

O problema é estudar só o que **acabou** de acontecer, e não estudar pouco por vez. No sorteio do lote, troque 64 por 1: com uma única lembrança, mas sorteada da memória, as cinco sementes terminaram entre 184 e 195.

Esses resultados valem para este pêndulo e estes ajustes. Outros problemas podem tolerar a falta de um dos remendos.

Agora desligue você mesmo. A rede abaixo é a do capítulo, treinando no seu navegador:

<cena-3d nome="dqn-dois-remendos"></cena-3d>

Sem rede-alvo, a superfície inteira passa do teto de 50 e some lá em cima. Sem memória, sobra uma bolinha só por vez, e a nota sobe e desce como elevador. O sorteio é outro, então as notas não serão idênticas às da tabela. A história é a mesma.

## Onde isso falha

- **Só ações em lista.** Um motor aceita qualquer torque. Com 5 degraus dá para equilibrar; com 6 motores seriam $5^6=15\,625$ combinações. Os próximos capítulos tratam ações contínuas.
- **O máximo é otimista.** O $\max$ escolhe justamente as colunas que erraram para cima. Uma correção conhecida, o *Double DQN*, escolhe a ação com uma rede e lê o valor na outra.
- **Nota boa hoje, ruim amanhã.** Avalie sempre com várias sementes e guarde versões.
- **Explorar é cair.** Cada um desses treinos completos derrubou o pêndulo entre 88 e 96 vezes.

## Experimento

Atualize a cópia a cada 50 decisões em vez de 500. Pela fórmula acima, preveja quanto valerá o `Q parado`. O treino fica mais estável ou menos?

<details>

<summary>O que aconteceu aqui</summary>

Perto de 50, que é $1/(1-0{,}98)$. Deu entre 51 e 54, contra 19 antes. O valor chega, porque a cópia é atualizada dez vezes mais.

O robô aprende mais cedo e cai menos da metade das vezes, umas 40 contra 90. Mas a nota balança mais no caminho: no fim, uma semente estava em 155. Rápido e nervoso.

</details>

## Treino rápido

1. O robô caiu nesse passo. Quanto vale o futuro no alvo?
2. Para que serve a rede-alvo?
3. Para que serve a memória?
4. γ = 0,9 e prêmio de 1 para sempre. Qual o teto de Q?
5. O DQN aceita qualquer torque?

<details>

<summary>Respostas do treino</summary>

1. Zero.
2. Para o alvo não correr junto com a rede.
3. Para estudar lembranças variadas, e não só a última.
4. 10.
5. Não. Só os de uma lista.

</details>

## Exercícios

**1.** Quantos pesos tem a rede deste capítulo?

<details>

<summary>Resposta 1</summary>

Primeira camada: $2\times64+64=192$. Segunda: $64\times64+64=4160$. Saída: $64\times5+5=325$. Total: 4677 pesos, para decidir entre 5 comandos. O PD fazia com 2.

</details>

**2.** Uma lembrança tem $r=0{,}9$, sem queda, e a rede-alvo diz [3; 5; 4; 2; 1] para o estado seguinte. Qual o alvo?

<details>

<summary>Resposta 2</summary>

O maior é 5. $y=0{,}9+0{,}98\times5=5{,}8$. A correção vai só para a ação que foi tomada; as outras quatro colunas não têm alvo nessa lembrança.

</details>

**3.** Se alguém marcar o fim do cronômetro como queda, com $d=1$ mas sem descontar os 10, o que acontece com o valor de estar em pé?

<details>

<summary>Resposta 3</summary>

Algumas lembranças de robô em pé passam a ter alvo $y=r\approx1$, em vez de algo perto de 50. Como a rede não vê o relógio, ela mistura os dois casos e subestima o valor de estar em pé. Em [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/) a gente mede esse estrago.

</details>

**4.** Por que o SARSA não poderia usar uma memória com lembranças antigas da mesma forma?

<details>

<summary>Resposta 4</summary>

O alvo do SARSA usa a ação $a'$ que a política **atual** tomaria. Uma lembrança antiga guarda a ação de uma política antiga, talvez aleatória. O alvo misturaria o valor de várias políticas. O Q-learning não usa $a'$ da lembrança: ele recalcula o máximo.

</details>

Para saber mais: Mnih e outros, [Playing Atari with Deep Reinforcement Learning](https://arxiv.org/abs/1312.5602).

**Próximo:** [8.7 · Gradiente de política e ator-crítico](/rl/gradiente-de-politica/)
