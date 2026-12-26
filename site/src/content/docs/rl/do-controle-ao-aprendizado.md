---
title: "8.1 · Do controle ao aprendizado"
description: "Você calculou o controlador, conferiu os autovalores, rodou a simulação e ficou lindo. Aí liga no robô e ele cai. Descobre depois que o comando demora 80 ms para…"
---

Você calculou o controlador, conferiu os autovalores, rodou a simulação e ficou lindo. Aí liga no robô e ele cai. Descobre depois que o comando demora 80 ms para chegar ao motor, e ninguém tinha contado isso ao modelo.

Dá para o robô descobrir ganhos melhores sozinho, só tentando e recebendo uma nota? Dá. Este capítulo faz isso com um pêndulo e menos de 40 linhas. É a forma mais simples de **aprendizagem por reforço**, ou RL, de *reinforcement learning*.

**Antes de começar:** [média e espalhamento](/matematica/probabilidade/), [simulação passo a passo](/fisica/simulacao-numerica/), [realimentação de estado](/controle/espaco-de-estados/) e [LQR](/controle/lqr/).

## De onde vem um controlador?

Até aqui o livro usou dois caminhos. Agora aparecem mais dois.

| Caminho | O que você precisa ter | Onde ele brilha |
|---|---|---|
| Ajustar na mão | paciência e um robô que aguente erros | PID de uma malha simples |
| Calcular | um modelo razoável | LQR, MPC |
| Imitar | exemplos de um bom controlador | copiar um controlador lento em uma rede rápida |
| Tentar e medir | um simulador e uma nota | quando o modelo é difícil de escrever ou de otimizar |

O quarto caminho não é melhor que os outros. Ele troca **conta** por **tentativas**. Se você tem um bom modelo linear, o LQR entrega o resultado em milissegundos e o RL só vai gastar energia elétrica. O RL compensa quando há contato, folga, saturação ou atraso, isto é, coisas fáceis de simular e chatas de resolver no papel.

## O pêndulo que vai nos acompanhar

Um pêndulo invertido é uma vassoura equilibrada na palma da mão. O estado tem dois números: a inclinação $\varphi$, em rad, e a taxa de inclinação $\omega$, em rad/s. A cada 20 ms escolhemos um comando $a$ entre −1 e 1:

$$
\dot\omega=30\,\operatorname{sen}\varphi-12\,a
$$

O termo $30\,\operatorname{sen}\varphi$, em rad/s², é a gravidade derrubando. O $-12\,a$ é o motor corrigindo. Uma tentativa dura 4 s, ou 200 decisões, e termina antes se a inclinação passar de 0,5 rad, uns 29°.

Cada decisão recebe uma **nota**:

$$
r=1-0{,}8\,\min\left[\left(\frac{\varphi}{0{,}2}\right)^2,\,1\right]-0{,}1\,a^2
$$

Em palavras: ganhe 1 por estar em pé, perca até 0,8 por inclinação e até 0,1 por esforço. Cair desconta 10, uma vez só.

**Uma decisão na mão.** O pêndulo está em 0,1 rad, parado, e escolhemos $a=0{,}5$.

1. Gravidade: $30\,\operatorname{sen}(0{,}1)=2{,}995$ rad/s². Motor: $-12\times0{,}5=-6$. Total: −3,005.
2. Taxa nova: $0+0{,}02\times(-3{,}005)=-0{,}0601$ rad/s.
3. Inclinação nova: $0{,}1+0{,}02\times(-0{,}0601)=0{,}0988$ rad. Está voltando.
4. Nota: $1-0{,}8\times0{,}25-0{,}1\times0{,}25=0{,}775$.

Guarde o código abaixo num arquivo chamado `pendulo.py`. Ele roda muitos pêndulos ao mesmo tempo, uma linha por pêndulo, e será usado em quase toda esta parte do livro.

```python
import numpy as np

DT = 0.02                        # s entre duas decisões
PASSOS = 200                     # 200 decisões = 4 s
QUEDA = 0.5                      # rad (29 graus)
ESCALA = np.array([0.2, 1.0])    # rad e rad/s que viram "1"

def sortear(rng, quantos):
    baixo = [-0.15, -0.3]
    alto = [0.15, 0.3]
    return rng.uniform(baixo, alto, (quantos, 2))

def avancar(estado, acao, empurrao=0.0):
    angulo, taxa = estado[:, 0], estado[:, 1]
    acao = np.clip(acao, -1, 1)
    aceleracao = 30 * np.sin(angulo) - 12 * acao + empurrao
    taxa = taxa + DT * aceleracao
    angulo = angulo + DT * taxa
    return np.stack([angulo, taxa], axis=1)

def recompensa(estado, acao):
    acao = np.clip(acao, -1, 1)
    inclinado = np.minimum((estado[:, 0] / 0.2) ** 2, 1)
    return 1 - 0.8 * inclinado - 0.1 * acao ** 2

def testar(politica, rng, quantos=100):
    """Devolve a soma das notas e quem terminou em pé."""
    estado = sortear(rng, quantos)
    vivo = np.ones(quantos, bool)
    total = np.zeros(quantos)
    for _ in range(PASSOS):
        acao = politica(estado)
        novo = avancar(estado, acao)
        caiu = np.abs(novo[:, 0]) > QUEDA
        total += vivo * (recompensa(estado, acao) - 10 * caiu)
        vivo = vivo & ~caiu
        estado = np.where(vivo[:, None], novo, estado)
    return total, vivo
```

`vivo` marca quem ainda não caiu. A linha com `np.where` congela os caídos, para que não ganhem nota depois da queda.

## Primeiro, sem aprender nada

O controlador mais simples soma dois termos: um ganho vezes a inclinação e outro vezes a taxa. É um PD. Dividimos o estado por `ESCALA` para os dois números ficarem com tamanho parecido.

```python
import numpy as np
from pendulo import ESCALA, testar

def linear(ganhos):
    return lambda estado: estado / ESCALA @ ganhos

tentativas = {
    "motor parado": [0.0, 0.0],
    "meu chute": [3.0, 1.4],
    "sinal trocado": [-3.0, -1.4],
}
for nome, ganhos in tentativas.items():
    nota, em_pe = testar(linear(np.array(ganhos)), np.random.default_rng(1))
    print(f"{nome:14} nota {nota.mean():6.1f}   em pé {em_pe.mean():4.0%}")
```

```text
motor parado   nota    4.7   em pé   0%
meu chute      nota  199.1   em pé 100%
sinal trocado  nota   -4.8   em pé   0%
```

O máximo teórico é 200. Agora o caminho do cálculo. Perto do topo, $\operatorname{sen}\varphi\approx\varphi$, e o LQR usa os mesmos pesos da nota: $0{,}8/0{,}2^2=20$ para a inclinação e 0,1 para o esforço.

```python
from scipy.linalg import solve_discrete_are
from pendulo import DT

A = np.array([[1 + 30 * DT**2, DT], [30 * DT, 1]])
B = np.array([[-12 * DT**2], [-12 * DT]])
Q = np.diag([20.0, 0.0])
R = np.array([[0.1]])
P = solve_discrete_are(A, B, Q, R)
K = np.linalg.solve(R + B.T @ P @ B, B.T @ P @ A)
ganhos_lqr = -K[0] * ESCALA
nota, em_pe = testar(linear(ganhos_lqr), np.random.default_rng(1))
print("ganhos do LQR:", ganhos_lqr.round(2))
print(f"nota {nota.mean():.1f}   em pé {em_pe.mean():.0%}")
```

```text
ganhos do LQR: [2.85 1.38]
nota 199.1   em pé 100%
```

Com o modelo certo, não sobra trabalho para o aprendizado. Então vamos estragar o modelo.

## O atraso que ninguém contou

Esta versão guarda os comandos numa fila. O que o controlador pede agora só chega ao motor algumas decisões depois.

```python
from pendulo import PASSOS, QUEDA, avancar, recompensa, sortear

def testar_atrasado(ganhos, rng, quantos, atraso):
    estado = sortear(rng, quantos)
    fila = [np.zeros(quantos) for _ in range(atraso)]
    vivo = np.ones(quantos, bool)
    total = np.zeros(quantos)
    for _ in range(PASSOS):
        fila.append(estado / ESCALA @ ganhos)
        acao = fila.pop(0)
        novo = avancar(estado, acao)
        caiu = np.abs(novo[:, 0]) > QUEDA
        total += vivo * (recompensa(estado, acao) - 10 * caiu)
        vivo = vivo & ~caiu
        estado = np.where(vivo[:, None], novo, estado)
    return total, vivo

for atraso in range(5):
    nota, em_pe = testar_atrasado(ganhos_lqr, np.random.default_rng(1), 100, atraso)
    print(f"atraso {20 * atraso:2} ms   nota {nota.mean():6.1f}   em pé {em_pe.mean():4.0%}")
```

```text
atraso  0 ms   nota  199.1   em pé 100%
atraso 20 ms   nota  198.8   em pé 100%
atraso 40 ms   nota  197.9   em pé 100%
atraso 60 ms   nota  174.4   em pé 100%
atraso 80 ms   nota   44.1   em pé   1%
```

O LQR aguenta bem até 40 ms. Com 80 ms, 99 de 100 pêndulos caem. A conta não está errada: ela respondeu com perfeição a uma pergunta sobre outro robô.

## Tentar, medir, ficar com os melhores

O algoritmo cabe numa frase: sorteie 16 pares de ganhos, dê nota a cada um, fique com os 4 melhores e sorteie de novo em volta deles.

```mermaid
flowchart LR
  A[Sortear ganhos<br/>em volta do centro] --> B[Testar cada um<br/>no simulador]
  B --> C[Ficar com<br/>os 4 melhores]
  C --> D[Centro e largura<br/>novos]
  D --> A
```

Esse método se chama **entropia cruzada**. Note o que o código **não** recebe: nem a equação, nem o valor do atraso. Só ganhos entram e notas saem.

```python
def aprender(semente, atraso, rodadas=12):
    rng = np.random.default_rng(semente)
    centro = np.zeros(2)
    largura = np.ones(2)
    historia = []
    for _ in range(rodadas):
        candidatos = centro + largura * rng.standard_normal((16, 2))
        notas = []
        for ganhos in candidatos:
            nota, _ = testar_atrasado(ganhos, rng, 10, atraso)
            notas.append(nota.mean())
        melhores = candidatos[np.argsort(notas)[-4:]]
        centro = melhores.mean(axis=0)
        largura = melhores.std(axis=0) + 0.1
        historia.append(np.max(notas))
    return centro, historia

for semente in range(5):
    ganhos, historia = aprender(semente, atraso=4)
    nota, em_pe = testar_atrasado(ganhos, np.random.default_rng(1), 100, 4)
    print(f"semente {semente}   ganhos {ganhos.round(2)}   "
          f"nota {nota.mean():5.1f}   em pé {em_pe.mean():4.0%}")
```

```text
semente 0   ganhos [0.87 0.97]   nota 196.7   em pé 100%
semente 1   ganhos [0.97 0.82]   nota 197.0   em pé 100%
semente 2   ganhos [0.88 1.06]   nota 196.6   em pé 100%
semente 3   ganhos [0.95 0.84]   nota 197.0   em pé 100%
semente 4   ganhos [0.88 0.98]   nota 196.8   em pé 100%
```

**Semente** é o número que inicia o gerador de sorteios. Mesma semente, mesmos sorteios; semente nova, sorte nova. Treinar com cinco é repetir o experimento cinco vezes, e você vai ver isso em quase todo capítulo daqui em diante.

Cinco sorteios diferentes, cinco resultados bons e parecidos. Os ganhos aprendidos são cerca de um terço dos do LQR na inclinação. Faz sentido: quem recebe a notícia atrasada precisa reagir com menos força, senão corrige um tombo que já passou.

Veja as turmas passando. São 16 pares de ganhos por rodada, e na frente fica o duelo com o LQR sob o mesmo atraso.

<cena-3d nome="geracoes-de-pendulos"></cena-3d>

![Três pêndulos: com LQR sem atraso, com LQR e 80 ms de atraso, e com ganhos aprendidos e 80 ms de atraso](/midia/rl-atraso.gif)

*Os três partem de 0,12 rad. O do meio balança cada vez mais, até tombar. Animação gerada com o código deste capítulo.*

Justiça seja feita: se alguém **medisse** os 80 ms, daria para colocar o atraso dentro do modelo e recalcular o LQR, como em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/). O aprendizado não venceu a teoria. Ele só não precisou que alguém percebesse o atraso.

## O dicionário

Você já conhece quase tudo. Só mudam os nomes.

| No controle | No RL | No nosso pêndulo |
|---|---|---|
| controlador | **política**, $\pi$ | $a=\theta_1\varphi/0{,}2+\theta_2\,\omega$ |
| ganhos | **parâmetros**, $\theta$ | os dois números aprendidos |
| planta mais sensores | **ambiente** | `avancar` |
| comando | **ação** | $a$ |
| custo, com sinal trocado | **recompensa**, $r$ | a nota de uma decisão |
| custo total | **retorno**, $G$ | a soma das notas |
| um ensaio | **episódio** | até 4 s, ou até cair |
| sintonia | **treino** | `aprender` |

Controle costuma **minimizar custo**; RL costuma **maximizar recompensa**. É a mesma coisa com um sinal de menos.

## Por que não parar por aqui?

Sortear ganhos funcionou porque eram **dois**. Uma rede neural pequena tem milhares de parâmetros, e chutar milhares de números ao mesmo tempo quase nunca acerta. Além disso, o método só olha a nota final: ele não sabe **qual** das 200 decisões foi a boa. Os próximos capítulos resolvem isso, um problema por vez.

```mermaid
flowchart TD
  A[Escrever o problema: MDP e retorno] --> B[Resolver com modelo: Bellman]
  B --> C[Resolver sem modelo: Q-learning]
  C --> E[DQN]
  D[Redes neurais] --> E
  D --> F[Gradiente de política]
  F --> G[PPO]
  E --> H[SAC]
  F --> H
  G --> I[Recompensa e avaliação]
  H --> I
  I --> J[R180]
  H --> K[RL offline]
  K --> L[Modelos de mundo]
  I --> M[Quadrúpede]
```

## Onde isso falha

- **A nota manda.** O robô aprende o que você **escreveu**, não o que você quis dizer.
- **O simulador também manda.** Aprender num simulador errado dá um campeão de simulador.
- **Aprender por tentativa inclui cair.** No computador é grátis. No robô custa engrenagem.
- **Nada aqui prova estabilidade.** Cem pêndulos em pé são evidência, não teorema.

## Experimento

Troque `atraso=4` por `atraso=0` em `aprender` e na linha do teste. Antes de rodar, responda: os ganhos aprendidos vão superar a nota 199,1 do LQR? Rode e compare.

<details>

<summary>O que aconteceu aqui</summary>

Não superam. Quatro das cinco sementes empatam em 199,1, e uma fica em 199,0. Os ganhos saem bem diferentes entre si, de 1,85 a 3,64 no primeiro, e a nota é a mesma.

Sem atraso, o modelo do LQR está certo, e não sobra nada para aprender.

</details>

## Treino rápido

1. No RL, como se chama o controlador?
2. Custo pequeno corresponde a recompensa grande ou pequena?
3. O modelo está certo e é linear. LQR ou RL?
4. A entropia cruzada recebe a equação do pêndulo?
5. A notícia chega atrasada. Os ganhos sobem ou descem?

<details>

<summary>Respostas do treino</summary>

1. Política.
2. Grande. Só muda o sinal.
3. LQR.
4. Não. Só recebe notas.
5. Descem.

</details>

## Exercícios

**1.** Calcule a nota de uma decisão com $\varphi=0{,}3$ rad e $a=1$.

<details>

<summary>Resposta 1</summary>

A razão $(0{,}3/0{,}2)^2=2{,}25$ passa de 1, então o desconto fica limitado a 0,8. A nota é $1-0{,}8-0{,}1=0{,}1$. Mesmo muito inclinado, continuar em pé ainda rende um valor positivo. Isso é de propósito.

</details>

**2.** Quantas simulações completas o método gasta em um treino?

<details>

<summary>Resposta 2</summary>

São 12 rodadas × 16 candidatos × 10 pêndulos = 1920 episódios. A 4 s cada, dá até 7680 s, pouco mais de 2 h de experiência simulada. Num robô de verdade seriam 2 h com alguém levantando o robô do chão.

</details>

**3.** A saída com 60 ms mostra 100% em pé e nota 174,4, bem abaixo de 199. O que provavelmente acontece com esses pêndulos?

<details>

<summary>Resposta 3</summary>

Eles não caem, mas balançam muito. A inclinação e o esforço grandes descontam nota em cada decisão. "Não caiu" e "está bom" são medidas diferentes; por isso o programa mostra as duas.

</details>

**4.** Troque o sinal da nota sem querer, treinando com `-nota`. O que o robô aprende?

<details>

<summary>Resposta 4</summary>

Aprende a cair rápido. Ficar em pé passaria a valer −1 por decisão, e cair daria +10. O algoritmo está certo; o pedido é que foi péssimo.

</details>

**Próximo:** [8.2 · Decidir em sequência: MDP e retorno](/rl/mdp-e-retorno/)
