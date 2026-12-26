---
title: "8.9 · SAC: aprender com entropia"
description: "O PPO derrubou o pêndulo de 300 a 363 vezes em cada treino. No simulador, tudo bem. Se cada queda custasse uma engrenagem, a conversa seria outra. Dá para aprender com…"
---

O PPO derrubou o pêndulo de 300 a 363 vezes em cada treino. No simulador, tudo bem. Se cada queda custasse uma engrenagem, a conversa seria outra. Dá para aprender com 40 quedas?

Dá, guardando **todas** as experiências, como o DQN, mas com ações contínuas, como o PPO. E com uma ideia nova: pagar o robô para continuar em dúvida enquanto a dúvida for útil. É o SAC, de *soft actor-critic*.

**Antes de começar:** [DQN](/rl/dqn/), [Gradiente de política e ator-crítico](/rl/gradiente-de-politica/), [PPO por dentro](/rl/ppo/) e o `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## Quanto vale ficar em dúvida?

A **entropia** mede a indecisão de uma política:

$$
\mathcal H=-\mathbb E\left[\log\pi(a\mid s)\right]
$$

Quem sempre escolhe a mesma ação, entre várias, tem entropia zero. Quem distribui as chances tem entropia alta. O SAC maximiza a recompensa **mais** um prêmio pela entropia:

$$
\text{nota do passo}=r+\alpha\,\mathcal H
$$

O número $\alpha$ é a **temperatura**: quanto a gente paga pela indecisão. (Atenção: no Q-learning, $\alpha$ era a taxa de aprendizagem. A literatura reaproveita a letra sem dó.)

Para sentir o efeito, imagine três ações com valores 10, 9 e 2. A política que maximiza valor mais entropia escolhe cada uma com chance proporcional a $e^{Q/\alpha}$:

```python
import numpy as np

acoes = {"frear um pouco": 10.0, "frear muito": 9.0, "acelerar": 2.0}
Q = np.array(list(acoes.values()))
for alfa in (0.1, 1.0, 10.0):
    chance = np.exp((Q - Q.max()) / alfa)
    chance = chance / chance.sum()
    entropia = -np.sum(chance * np.log(chance + 1e-300))
    print(f"alfa {alfa:4}   chances {chance.round(3)}   entropia {entropia:.3f}")
```

```text
alfa  0.1   chances [1. 0. 0.]   entropia 0.000
alfa  1.0   chances [0.731 0.269 0.   ]   entropia 0.584
alfa 10.0   chances [0.425 0.384 0.191]   entropia 1.047
```

Com temperatura baixa, só a melhor sobrevive. Com temperatura 1, as duas freadas continuam em teste e a ideia péssima some. Com 10, o robô vira turista. A exploração fica **esperta**: ele duvida onde as opções são parecidas, e não onde uma delas é obviamente ruim.

## Três peças

**1. Dois críticos, e vale o pior.** O crítico $Q(s,a)$ recebe estado e ação e devolve um valor. Vimos no DQN que escolher o máximo é otimista: premia justamente os erros para cima. O SAC treina dois críticos com sorteios iniciais diferentes e usa o **menor**.

**2. Cópias que andam devagar.** Em vez de copiar a rede de vez em quando, a cada passo as cópias andam 0,5% na direção das redes atuais.

**3. O alvo.** Juntando tudo, com $d=1$ para queda:

$$
y=r+\gamma\,(1-d)\left[\min_i Q_i(s',a')-\alpha\log\pi(a'\mid s')\right]
$$

A ação $a'$ é sorteada pela política **atual**, não lida da memória. Por isso o algoritmo é off-policy e pode estudar lembranças velhas.

**Na mão:** $r=2$, críticos 5 e 4, $\log\pi=-0{,}5$, $\alpha=0{,}2$, $\gamma=0{,}99$.

1. O menor crítico: 4.
2. Prêmio de entropia: $-0{,}2\times(-0{,}5)=0{,}1$.
3. Alvo: $2+0{,}99\times4{,}1=6{,}059$.
4. Se tivesse caído: só $2$.

Já o ator minimiza $\alpha\log\pi(a\mid s)-\min_iQ_i(s,a)$: procure ações de valor alto, sem ficar decidido demais. Aqui não usamos o truque do logaritmo do capítulo de gradiente de política. Escrevemos a ação como média mais desvio vezes sorteio, e a derivada passa **por dentro do crítico**, que é uma rede nossa. Isso se chama **reparametrização**, e costuma ser bem menos barulhento.

## Espremer a ação entre −1 e 1

A normal sorteia qualquer número; o motor aceita de −1 a 1. O SAC sorteia $z$ e aplica $a=\tanh(z)$. Só que espremer muda a densidade: muitos $z$ diferentes se amontoam perto de $a=1$. A correção vem da derivada do $\tanh$:

$$
\log\pi(a)=\log\mathcal N(z)-\log(1-a^2)
$$

Com várias ações, some uma correção por ação. E não programe essa fórmula ao pé da letra:

```python
import torch
from torch.nn.functional import softplus

z = torch.tensor([1.0, 5.0, 10.0])
ingenuo = torch.log(1 - torch.tanh(z) ** 2)
estavel = 2 * (0.693147 - z - softplus(-2 * z))
print("ingênuo:", ingenuo.numpy().round(3))
print("estável:", estavel.numpy().round(3))
```

```text
ingênuo: [-0.868 -8.614   -inf]
estável: [ -0.868  -8.614 -18.614]
```

Em $z=10$, o $\tanh$ arredonda para 1 exato, e o logaritmo de zero destrói o treino. A segunda forma é a mesma conta reescrita: $1-\tanh^2z=4/(e^z+e^{-z})^2$. O 0,693147 é $\log2$, e `softplus(x)` calcula $\log(1+e^x)$.

## O programa

```python
import copy
from torch import nn
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

torch.set_num_threads(1)
GAMA = 0.98

def tensor(x):
    return torch.as_tensor(np.asarray(x), dtype=torch.float32)

def nova_rede(entradas, saidas):
    return nn.Sequential(nn.Linear(entradas, 64), nn.ReLU(),
                         nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, saidas))

def sortear_acao(ator, x):
    media, log_sigma = ator(x).chunk(2, dim=-1)
    sigma = log_sigma.clamp(-5, 1).exp()
    z = media + sigma * torch.randn_like(media)
    logp = -0.5 * ((z - media) / sigma) ** 2 - sigma.log() - 0.5 * np.log(2 * np.pi)
    logp = logp - 2 * (np.log(2) - z - softplus(-2 * z))
    return torch.tanh(z), logp

def politica(ator):
    def agir(estado):
        with torch.no_grad():
            media = ator(tensor(estado / ESCALA))[:, :1]
        return torch.tanh(media)[:, 0].numpy()
    return agir
```

O ator devolve dois números: a média e o logaritmo do desvio. No SAC a hesitação depende do estado. Na avaliação usamos só a média.

A temperatura também é ajustada sozinha: se a política está decidida demais, $\alpha$ sobe; se está indecisa demais, desce. A meta usual é entropia igual a −1 por ação. Negativa? Com ações contínuas pode: é uma distribuição bem concentrada.

```python
class SAC:
    def __init__(self, semente, alfa=None, criticos=2):
        torch.manual_seed(semente)
        self.ator = nova_rede(2, 2)
        self.criticos = nn.ModuleList(nova_rede(3, 1) for _ in range(criticos))
        self.atrasados = copy.deepcopy(self.criticos)
        self.opt_ator = torch.optim.Adam(self.ator.parameters(), lr=1e-3)
        self.opt_criticos = torch.optim.Adam(self.criticos.parameters(), lr=1e-3)
        self.ajusta_alfa = alfa is None
        self.log_alfa = torch.tensor(np.log(alfa or 0.2), dtype=torch.float32, requires_grad=True)
        self.opt_alfa = torch.optim.Adam([self.log_alfa], lr=1e-3)

    def menor_q(self, criticos, x, acao):
        entrada = torch.cat([x, acao], dim=1)
        return torch.stack([rede(entrada) for rede in criticos]).min(dim=0).values

    def estudar(self, x, acao, nota, seguinte, caiu):
        alfa = self.log_alfa.exp().detach()
        # críticos: aproximar Q do alvo
        with torch.no_grad():
            acao2, logp2 = sortear_acao(self.ator, seguinte)
            futuro = self.menor_q(self.atrasados, seguinte, acao2) - alfa * logp2
            alvo = nota + GAMA * (1 - caiu) * futuro
        entrada = torch.cat([x, acao], dim=1)
        perda = sum(((rede(entrada) - alvo) ** 2).mean() for rede in self.criticos)
        self.opt_criticos.zero_grad()
        perda.backward()
        self.opt_criticos.step()
        # ator: Q alto sem perder a variedade
        nova_acao, logp = sortear_acao(self.ator, x)
        perda = (alfa * logp - self.menor_q(self.criticos, x, nova_acao)).mean()
        self.opt_ator.zero_grad()
        perda.backward()
        self.opt_ator.step()
        # temperatura: entropia alvo = -1 (uma ação)
        if self.ajusta_alfa:
            perda = -(self.log_alfa.exp() * (logp.detach() - 1)).mean()
            self.opt_alfa.zero_grad()
            perda.backward()
            self.opt_alfa.step()
        # cópias andam 0,5% em direção às redes
        with torch.no_grad():
            for novo, velho in zip(self.criticos.parameters(), self.atrasados.parameters()):
                velho += 0.005 * (novo - velho)
```

O ciclo de treino é o do DQN: agir, guardar, estudar um lote sorteado. As 500 primeiras ações são aleatórias, para encher a memória.

```python
def treinar(semente, decisoes=6000, **opcoes):
    rng = np.random.default_rng(semente)
    agente = SAC(semente, **opcoes)
    memoria = np.zeros((decisoes, 7))
    estado = sortear(rng, 1)
    idade = quedas = 0
    curva = []
    for k in range(decisoes):
        if k < 500:
            acao = rng.uniform(-1, 1, (1, 1))
        else:
            with torch.no_grad():
                acao = sortear_acao(agente.ator, tensor(estado / ESCALA))[0].numpy()
        novo = avancar(estado, acao[:, 0])
        caiu = abs(novo[0, 0]) > QUEDA
        nota = recompensa(estado, acao[:, 0])[0] - 10 * caiu
        memoria[k] = [*(estado[0] / ESCALA), acao[0, 0], nota, *(novo[0] / ESCALA), caiu]
        idade += 1
        quedas += int(caiu)
        if caiu or idade == PASSOS:
            estado = sortear(rng, 1)
            idade = 0
        else:
            estado = novo
        if k >= 500:
            lote = tensor(memoria[rng.integers(0, k + 1, 64)])
            agente.estudar(lote[:, :2], lote[:, 2:3], lote[:, 3:4], lote[:, 4:6], lote[:, 6:7])
        if (k + 1) % 1000 == 0:
            resultado, _ = testar(politica(agente.ator), np.random.default_rng(1))
            curva.append(resultado.mean())
    return agente, np.array(curva), quedas

def mostrar(nome, **opcoes):
    print(nome)
    for semente in range(5):
        agente, curva, quedas = treinar(semente, **opcoes)
        alfa = agente.log_alfa.exp().item()
        print(f"  semente {semente}   notas {curva.round().astype(int)}   quedas {quedas}   alfa final {alfa:.3f}")

mostrar("alfa automático")
```

```text
alfa automático
  semente 0   notas [ 32 199 199 199 199 199]   quedas 38   alfa final 0.016
  semente 1   notas [ 34 199 199 199 198 198]   quedas 38   alfa final 0.019
  semente 2   notas [ 42 195 199 199 197 198]   quedas 43   alfa final 0.018
  semente 3   notas [ 20 197 199 199 199 199]   quedas 44   alfa final 0.017
  semente 4   notas [  7 195 199 199 199 198]   quedas 52   alfa final 0.020
```

No seu computador os números podem mudar um pouco; o desenho da história, não.

Com 2000 decisões, 40 segundos de pêndulo, as cinco sementes já equilibram. E com 38 a 52 quedas, em vez das 300 a 363 do PPO.

![Nota contra número de decisões: o SAC chega perto de 200 com 2 mil, o DQN com 4 mil e o PPO com cerca de 10 mil](/midia/rl-comparacao.png)

*Cinco sementes de cada algoritmo, com os programas desta parte do livro. O eixo conta decisões no simulador, não tempo de computador.*

Não saia dizendo que o SAC é o melhor. O PPO colheu dados de 16 pêndulos ao mesmo tempo, com ajustes que ninguém otimizou para economizar decisões. E o SAC faz um estudo completo, com três redes, **a cada decisão**:

| | PPO | SAC |
|---|---|---|
| Dados velhos | joga fora | reaproveita |
| Gargalo | número de simulações | contas nas redes |
| Combina com | simulador rápido, muitos robôs em paralelo | simulador lento, ou robô real |
| Ações | contínuas ou em lista | contínuas |

O R180 usa PPO porque a simulação dele é barata e roda em paralelo.

## Mexendo na temperatura e nos críticos

```python
mostrar("alfa quase zero", alfa=1e-6)
mostrar("alfa 5", alfa=5.0)
mostrar("um crítico só", criticos=1)
```

```text
alfa quase zero
  semente 0   notas [198 185 198 197 196 196]   quedas 51   alfa final 0.000
  semente 1   notas [149 196 199 192 198 198]   quedas 39   alfa final 0.000
  semente 2   notas [ 43 112 199 193 199 199]   quedas 30   alfa final 0.000
  semente 3   notas [ -3 198 198 199 198 195]   quedas 93   alfa final 0.000
  semente 4   notas [  5 194 199 190 189 199]   quedas 60   alfa final 0.000
alfa 5
  semente 0   notas [  8   7  22 107 198 199]   quedas 144   alfa final 5.000
  semente 1   notas [  6   7  36 179 197 198]   quedas 143   alfa final 5.000
  semente 2   notas [  5   9  28 196 196 198]   quedas 145   alfa final 5.000
  semente 3   notas [  4   7  23 173 198 199]   quedas 149   alfa final 5.000
  semente 4   notas [  6   7  16 188 197 199]   quedas 146   alfa final 5.000
um crítico só
  semente 0   notas [ 15 199 199 198 199 199]   quedas 46   alfa final 0.016
  semente 1   notas [ 41 199 198 199 198 197]   quedas 36   alfa final 0.017
  semente 2   notas [ 80 194 199 197 194 199]   quedas 48   alfa final 0.020
  semente 3   notas [ 12 199 199 199 198 198]   quedas 45   alfa final 0.016
  semente 4   notas [  7 187 198 199 197 196]   quedas 57   alfa final 0.018
```

- **Sem prêmio de entropia**, a sorte manda: a semente 0 acertou já nas primeiras 1000 decisões, e a 3 caiu 93 vezes. As curvas também oscilam mais.
- **Prêmio alto demais**, e ele passa quase metade do treino se divertindo com a indecisão. Aprende, mas só depois de umas 145 quedas.
- **Um crítico só** foi tão bem quanto dois. Neste problema de duas entradas, a peça mais famosa do SAC não fez falta. Em tarefas maiores ela costuma importar, mas este teste não mostra isso.

Acompanhe a dúvida virando decisão. O SAC abaixo treina ao vivo, com os mesmos números do programa:

<cena-3d nome="sac-temperatura"></cena-3d>

A crista mostra o melhor comando para cada inclinação. No automático, a temperatura começa em 0,2 e cai para perto de 0,02, e as bolinhas se juntam na crista. Com a temperatura fixa em 5, elas ficam passeando, e o contador de quedas passa de 100.

## Onde isso falha

- **Só memória, sem robô.** Se ele não puder mais ir conferir, a rede sonha. É o assunto de [RL offline](/rl/offline/).
- **Memória velha em robô mudado.** Se a bateria descarregou ou você trocou a roda, as lembranças antigas descrevem outro robô.
- **A escala da recompensa mexe na temperatura.** Multiplicar as notas por 10 é como dividir $\alpha$ por 10. O ajuste automático ajuda.
- **Muitas peças, muitos erros silenciosos.** Sinal da entropia, correção do $\tanh$, indicador de queda: teste cada fórmula com números feitos à mão, como fizemos com o 6,059.
- **Menos quedas não é zero quedas.** Aprender direto no robô real ainda pede proteção independente.

## Experimento

Faça dois estudos por decisão em vez de um: repita o bloco `lote = ...` e `agente.estudar(...)`. O número de quedas cai? Preveja também o tempo de treino.

<details>

<summary>O que aconteceu aqui</summary>

Cai de umas 43 para 32 quedas em média. E o robô aprende mais cedo: na primeira medida, a nota fica entre 128 e 198, contra 7 a 42.

O computador estuda o dobro. Vale quando cada queda custa mais que o computador, como num robô de verdade.

</details>

## Treino rápido

1. Temperatura alta deixa a política mais decidida?
2. Os dois críticos dizem 8 e 6. Qual entra no alvo?
3. Por que o SAC pode estudar lembranças velhas?
4. Para que serve o tanh na ação?
5. Simulador rápido e mil robôs em paralelo. PPO ou SAC?

<details>

<summary>Respostas do treino</summary>

1. Não. Deixa mais indecisa.
2. 6.
3. Porque é off-policy.
4. Para caber no limite do motor, de −1 a 1.
5. PPO costuma combinar mais.

</details>

## Exercícios

**1.** Recalcule o alvo do exemplo com críticos 3 e 7 e $\log\pi=1$.

<details>

<summary>Resposta 1</summary>

O menor é 3. O termo de entropia é $-0{,}2\times1=-0{,}2$: a ação foi muito provável, então há desconto. $y=2+0{,}99\times2{,}8=4{,}772$.

</details>

**2.** Um logaritmo de probabilidade pode ser positivo?

<details>

<summary>Resposta 2</summary>

De **probabilidade**, não, porque ela não passa de 1. De **densidade**, sim. Uma ação contínua concentrada num intervalo de largura 0,1 tem densidade perto de 10, e $\ln10=2{,}3$.

</details>

**3.** Por que o SAC sorteia de novo a ação $a'$ em vez de usar a que está na memória?

<details>

<summary>Resposta 3</summary>

Queremos o valor da política **atual**. A ação guardada foi escolhida por uma versão antiga. Sorteando de novo, a transição velha serve só para dizer aonde se chega e com qual nota, o que não depende de quem escolheu.

</details>

**4.** Quantas quedas por hora de pêndulo o SAC teve na semente 0? Você deixaria isso rodar num robô de verdade?

<details>

<summary>Resposta 4</summary>

São 6000 decisões de 20 ms, ou 120 s, com 38 quedas. Isso dá 1140 por hora, mas quase todas estão no começo. Sem amarra, colchão e corte de torque independente, não. Uma saída melhor é começar com um controlador clássico que já equilibra e aprender só uma correção, como no [LQR com PPO residual](/rl/ppo-residual/).

</details>

Para saber mais: Haarnoja e outros, [Soft Actor-Critic](https://arxiv.org/abs/1801.01290), e [SAC no Spinning Up](https://spinningup.openai.com/en/latest/algorithms/sac.html).

**Próximo:** [8.10 · Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/)
