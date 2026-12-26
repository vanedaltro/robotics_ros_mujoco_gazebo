---
title: "8.8 · PPO por dentro"
description: "O gradiente de política tem um hábito caro: coleta 32 episódios, dá um passo e joga tudo fora. Dá vontade de reaproveitar os mesmos dados dez vezes. Só que, sem…"
---

O gradiente de política tem um hábito caro: coleta 32 episódios, dá **um** passo e joga tudo fora. Dá vontade de reaproveitar os mesmos dados dez vezes. Só que, sem cuidado, o robô equilibra na rodada 25 e está no chão na 35.

O PPO, de *proximal policy optimization*, é a coleira que permite reaproveitar sem fugir. É também o algoritmo que treina o R180 mais adiante. Aqui você vai montá-lo inteiro em um arquivo, treinar em segundos e testar se a coleira segura mesmo. Spoiler: nem sempre.

**Antes de começar:** [Gradiente de política e ator-crítico](/rl/gradiente-de-politica/), [Redes neurais do zero](/rl/redes-neurais/) e o `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## Dados velhos, política nova

Os dados foram coletados pela política **antiga**. Depois do primeiro passo de ajuste, já temos uma **nova**. Quanto cada decisão guardada ainda diz sobre ela? Medimos pela razão das chances:

$$
\rho=\frac{\pi_{nova}(a\mid s)}{\pi_{antiga}(a\mid s)}
$$

- $\rho=1$: a nova escolheria essa ação com a mesma chance.
- $\rho=1{,}5$: a ação ficou 50% mais provável.
- $\rho=0{,}5$: ficou pela metade.

No código, calculamos o logaritmo das duas chances e fazemos $\rho=e^{\log\pi_{nova}-\log\pi_{antiga}}$. Dividir números minúsculos direto daria erro de arredondamento.

## O corte

O PPO **maximiza** a média deste objetivo, em que $A$ é a vantagem:

$$
L=\mathbb E\left[\min\left(\rho A,\ \operatorname{limite}(\rho,\,1-\epsilon,\,1+\epsilon)\,A\right)\right],\qquad\epsilon=0{,}2
$$

Três casos, na mão:

1. **Ação boa que ficou muito provável.** $A=1$, $\rho=1{,}4$. O primeiro termo dá 1,4; o segundo, 1,2. O mínimo é 1,2. Aumentar mais $\rho$ não rende nada: acabou o incentivo.
2. **Ação ruim que ficou pouco provável.** $A=-1$, $\rho=0{,}6$. Os termos são −0,6 e −0,8. O mínimo é −0,8. Também acabou o incentivo.
3. **Ação ruim que ficou mais provável.** $A=-1$, $\rho=1{,}4$. Os termos são −1,4 e −1,2. O mínimo é −1,4: o castigo continua inteiro, e a política é puxada de volta.

```python
def nota_ppo(razao, vantagem):
    limitada = max(0.8, min(1.2, razao))
    return min(razao * vantagem, limitada * vantagem)

for razao, vantagem in [(1.4, 1), (1.1, 1), (0.6, -1), (1.4, -1)]:
    print(f"razão {razao}   vantagem {vantagem:2}   objetivo {nota_ppo(razao, vantagem):.1f}")
```

```text
razão 1.4   vantagem  1   objetivo 1.2
razão 1.1   vantagem  1   objetivo 1.1
razão 0.6   vantagem -1   objetivo -0.8
razão 1.4   vantagem -1   objetivo -1.4
```

![Animação do objetivo do PPO sendo desenhado](/midia/84.gif)

![Quadro final: para vantagem positiva, a curva fica plana acima de 1,2; para vantagem negativa, fica plana abaixo de 0,8](/midia/ppo-corte-final.png)

*A animação começa vazia; o quadro parado mostra o final. Eixo horizontal: razão. Vertical: objetivo. As partes planas são onde não há incentivo para continuar. O "84" gravado é a numeração de uma edição anterior.* [Vídeo · O corte do PPO · 14 s](/midia/cap84.mp4) · [Código da animação em Manim](/midia/fontes-manim-83-88.zip), classe `Cap84`.

Leia com atenção: o corte **tira o incentivo**, não coloca uma parede. Os pesos são compartilhados, e a correção pedida por uma decisão pode arrastar as outras para longe. Guarde isso para o experimento lá embaixo.

## Vantagem com memória: GAE

No capítulo anterior, a vantagem de um passo era $\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$. Pouco ruído, mas confia muito no crítico. O retorno completo é o contrário: não confia em ninguém e treme muito.

O **GAE** (*generalized advantage estimation*) fica no meio, somando as surpresas futuras com peso cada vez menor:

$$
A_t=\delta_t+\gamma\lambda\,\delta_{t+1}+(\gamma\lambda)^2\delta_{t+2}+\dots=\delta_t+\gamma\lambda\,A_{t+1}
$$

Com $\lambda=0$ sobra só um passo. Com $\lambda=1$ vale o retorno completo menos $V(s_t)$. O usual é 0,95.

**Na mão.** Duas surpresas, $\delta_0=1$ e $\delta_1=0{,}5$, com $\gamma\lambda=0{,}98\times0{,}95=0{,}931$. De trás para frente: $A_1=0{,}5$ e $A_0=1+0{,}931\times0{,}5=1{,}466$.

Dois cuidados, e errar qualquer um deles estraga o treino em silêncio:

- **Caiu:** o futuro vale zero.
- **Acabou o tempo:** o futuro vale $V$ do último estado, porque o robô continuaria em pé. Mas a soma **para** ali, para não misturar com o episódio seguinte.

## O algoritmo inteiro

```mermaid
flowchart LR
  A["coletar 2048 decisões<br/>com a política atual"] --> B["calcular<br/>vantagens"]
  B --> C["10 passadas em lotes de 256:<br/>ator e crítico"]
  C --> D["jogar os<br/>dados fora"]
  D --> A
```

Cada passada pelos dados se chama **época**. A perda que o programa minimiza junta duas partes:

$$
\text{perda}=-L+c\,\left(V(s)-V_{alvo}\right)^2
$$

O sinal de menos transforma maximizar em minimizar. O alvo do crítico é $A_t+V(s_t)$. O peso $c=0{,}005$ é pequeno porque os valores aqui chegam a 50, e o quadrado deles esmagaria o resto.

Muitas implementações somam ainda um prêmio de **entropia**, que paga a política por continuar variada. Este problema não precisou.

```python
import numpy as np
import torch
from torch import nn
from torch.distributions import Normal
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

torch.set_num_threads(1)
GAMA, LAMBDA = 0.98, 0.95
ROBOS, COLETA = 16, 128          # 16 x 128 = 2048 decisões por rodada

def tensor(x):
    return torch.as_tensor(np.asarray(x), dtype=torch.float32)

def nova_rede():
    return nn.Sequential(nn.Linear(2, 32), nn.Tanh(),
                         nn.Linear(32, 32), nn.Tanh(), nn.Linear(32, 1))

class Agente:
    def __init__(self, semente, passo):
        torch.manual_seed(semente)
        self.ator = nova_rede()
        self.critico = nova_rede()
        self.log_sigma = nn.Parameter(torch.tensor(-0.7))
        with torch.no_grad():
            self.ator[-1].weight *= 0.01
            self.ator[-1].bias *= 0
        pesos = [*self.ator.parameters(), *self.critico.parameters(), self.log_sigma]
        self.otimizador = torch.optim.Adam(pesos, lr=passo)

    def distribuicao(self, x):
        return Normal(self.ator(x)[..., 0], self.log_sigma.exp())

    def politica(self, estado):
        with torch.no_grad():
            return self.ator(tensor(estado / ESCALA))[:, 0].numpy()
```

O tamanho da hesitação, $\sigma$, agora também é aprendido. Guardamos o logaritmo dele, porque $e^{\text{qualquer coisa}}$ é sempre positivo. A última camada do ator começa quase zerada para o robô não nascer dando trancos.

```python
def coletar(agente, rng, estado, idade):
    lote = {nome: [] for nome in ("x", "acao", "nota", "caiu", "fim", "seguinte")}
    for _ in range(COLETA):
        x = estado / ESCALA
        with torch.no_grad():
            acao = agente.distribuicao(tensor(x)).sample().numpy()
        novo = avancar(estado, acao)
        caiu = np.abs(novo[:, 0]) > QUEDA
        idade = idade + 1
        fim = caiu | (idade == PASSOS)
        lote["x"].append(x)
        lote["acao"].append(acao)
        lote["nota"].append(recompensa(estado, acao) - 10 * caiu)
        lote["caiu"].append(caiu)
        lote["fim"].append(fim)
        lote["seguinte"].append(novo / ESCALA)
        estado = np.where(fim[:, None], sortear(rng, ROBOS), novo)
        idade = np.where(fim, 0, idade)
    lote = {nome: tensor(np.array(lista)) for nome, lista in lote.items()}
    return lote, estado, idade

def vantagens(agente, lote):
    with torch.no_grad():
        V = agente.critico(lote["x"])[..., 0]
        V_seguinte = agente.critico(lote["seguinte"])[..., 0]
        logp = agente.distribuicao(lote["x"]).log_prob(lote["acao"])
    delta = lote["nota"] + GAMA * (1 - lote["caiu"]) * V_seguinte - V
    A = torch.zeros_like(delta)
    soma = 0
    for t in reversed(range(COLETA)):
        soma = delta[t] + GAMA * LAMBDA * (1 - lote["fim"][t]) * soma
        A[t] = soma
    return A, A + V, logp
```

Os dois cuidados estão em duas linhas diferentes: `caiu` zera o valor futuro, e `fim` corta a soma.

```python
def melhorar(agente, lote, corte, limite_kl):
    A, alvo, logp_antiga = vantagens(agente, lote)
    x = lote["x"].reshape(-1, 2)
    acao = lote["acao"].reshape(-1)
    alvo = alvo.reshape(-1)
    logp_antiga = logp_antiga.reshape(-1)
    A = A.reshape(-1)
    A = (A - A.mean()) / A.std()
    for _ in range(10):
        for j in torch.randperm(len(acao)).split(256):
            distribuicao = agente.distribuicao(x[j])
            razao = (distribuicao.log_prob(acao[j]) - logp_antiga[j]).exp()
            limitada = razao.clamp(1 - corte, 1 + corte)
            objetivo = torch.min(razao * A[j], limitada * A[j]).mean()
            erro_critico = ((agente.critico(x[j])[:, 0] - alvo[j]) ** 2).mean()
            perda = -objetivo + 0.005 * erro_critico
            agente.otimizador.zero_grad()
            perda.backward()
            agente.otimizador.step()
        with torch.no_grad():
            kl = (logp_antiga - agente.distribuicao(x).log_prob(acao)).mean().item()
        if kl > limite_kl:
            break
    return kl

def treinar(semente, passo=1e-3, corte=0.2, limite_kl=np.inf, rodadas=40):
    rng = np.random.default_rng(semente)
    agente = Agente(semente, passo)
    estado = sortear(rng, ROBOS)
    idade = np.zeros(ROBOS, int)
    curva = []
    quedas = 0
    for _ in range(rodadas):
        lote, estado, idade = coletar(agente, rng, estado, idade)
        quedas += int(lote["caiu"].sum())
        melhorar(agente, lote, corte, limite_kl)
        nota, _ = testar(agente.politica, np.random.default_rng(1))
        curva.append(nota.mean())
    return agente, np.array(curva), quedas
```

A **KL** é uma medida de quanto a política nova se afastou da antiga: zero quando são iguais. Por enquanto só medimos; `limite_kl` começa infinito.

```python
for semente in range(5):
    agente, curva, quedas = treinar(semente)
    nota, em_pe = testar(agente.politica, np.random.default_rng(2))
    print(f"semente {semente}   rodadas 1, 3, 5, 10, 40: {curva[[0, 2, 4, 9, 39]].round().astype(int)}   "
          f"em pé {em_pe.mean():4.0%}   quedas no treino {quedas}")
```

```text
semente 0   rodadas 1, 3, 5, 10, 40: [  6  28 198 198 199]   em pé 100%   quedas no treino 300
semente 1   rodadas 1, 3, 5, 10, 40: [  5  16 192 199 199]   em pé 100%   quedas no treino 340
semente 2   rodadas 1, 3, 5, 10, 40: [  5  12 194 199 199]   em pé 100%   quedas no treino 363
semente 3   rodadas 1, 3, 5, 10, 40: [  6  14 184 198 199]   em pé 100%   quedas no treino 361
semente 4   rodadas 1, 3, 5, 10, 40: [  6  14 175 198 199]   em pé 100%   quedas no treino 362
```

Cinco de cinco, em cerca de 8 s cada. Na quinta rodada, com umas 10 000 decisões, o pêndulo já equilibra, e **continua** equilibrando até o fim.

## A coleira segura mesmo?

Vamos provocar. Duas mudanças: tirar o corte, e usar um passo de aprendizagem 10 vezes maior. Vamos chamar de **recaída** uma nota abaixo de 150 em qualquer rodada depois da décima, quando todos já deveriam saber equilibrar.

```python
CASOS = {
    "passo 0.001, com corte": dict(passo=1e-3),
    "passo 0.001, sem corte": dict(passo=1e-3, corte=np.inf),
    "passo 0.01, com corte": dict(passo=1e-2),
    "passo 0.01, corte e KL": dict(passo=1e-2, limite_kl=0.02),
    "passo 0.01, sem corte": dict(passo=1e-2, corte=np.inf),
}
for nome, opcoes in CASOS.items():
    curvas = np.array([treinar(semente, **opcoes)[1] for semente in range(5)])
    recaidas = np.sum(curvas[:, 10:].min(axis=1) < 150)
    print(f"{nome:24} recaídas {recaidas} de 5   nota final {curvas[:, -1].round().astype(int)}")
```

```text
passo 0.001, com corte   recaídas 0 de 5   nota final [199 199 199 199 199]
passo 0.001, sem corte   recaídas 3 de 5   nota final [199 195 193 193 199]
passo 0.01, com corte    recaídas 5 de 5   nota final [ -1  -5  -3 175  36]
passo 0.01, corte e KL   recaídas 2 de 5   nota final [ -5 198 198 198 199]
passo 0.01, sem corte    recaídas 5 de 5   nota final [-3 -3 -3 -3 -3]
```

![Cinco painéis com a nota por rodada: com passo pequeno e corte as curvas sobem e ficam; com passo grande elas sobem e desabam](/midia/rl-ppo.png)

*Cada linha é uma semente. No terceiro painel, o corte está ligado e mesmo assim tudo desaba depois de dezenas de rodadas boas. Gráfico gerado com o código deste capítulo.*

O que dá para tirar daqui:

- **Com passo pequeno, o corte pareceu ajudar.** Nestas cinco sementes, o corte foi de 3 recaídas para nenhuma.
- **Com passo grande, o corte não salvou ninguém.** Ele tira o incentivo de cada amostra, mas não limita quanto a rede inteira anda.
- **Parar quando a KL passa de 0,02** foi de 5 para 2, sem resolver tudo.

Com cinco sementes, diferenças desse tamanho ainda podem ser sorte. E o problema é de brinquedo. Em um teste à parte, com outra política e poucos dados, o corte com passo pequeno até **atrapalhou**: 75% das execuções tiveram recaída com ele, contra 31% sem. Com passo grande aconteceu o contrário: 12% com corte, 56% sem. Coleira é coleira; quem escolhe o tamanho do passo é você.

Veja a coleira trabalhando. Cada bolinha é uma decisão guardada, e o PPO treina de verdade no seu navegador:

<cena-3d nome="ppo-coleira"></cena-3d>

Com corte, a superfície fica plana depois das linhas laranja, e mesmo assim várias bolinhas passam para o outro lado. Umas passaram no embalo do último passo; outras foram arrastadas pelas vizinhas, porque os pesos são os mesmos. Suba o passo para 0,01 e espere. A nota passa dezenas de rodadas perto de 200 antes de desabar.

## Quais botões mexer primeiro?

| Botão | Aqui | Sintoma de que está errado |
|---|---|---|
| Passo do otimizador | 0,001 | grande: aprende rápido e desaba |
| Decisões por rodada | 2048 | poucas: curva serrilhada |
| Épocas | 10 | muitas: KL dispara |
| Corte $\epsilon$ | 0,2 | raramente é o culpado |
| $\gamma$ | 0,98 | pequeno: não enxerga a consequência |
| $\lambda$ | 0,95 | perto de 1: mais ruído |

Na dúvida, comece pelo passo. E salve a melhor versão durante o treino.

## Onde isso falha

- **Gasta muita simulação.** Dados velhos vão para o lixo a cada rodada. O próximo algoritmo guarda tudo.
- **Uma semente não prova nada.** O caso "passo 0,001, sem corte" termina com nota alta nas cinco sementes; só a curva revela as quedas no meio.
- **O objetivo não é a nota.** Um objetivo do PPO subindo não garante robô melhor. Acompanhe a nota de avaliação.

O caminho até um robô real, com variação de massa, atrito e atraso, está em [LQR com PPO residual](/rl/ppo-residual/) e em [Da simulação ao robô: sorteio de domínio](/rl/sim-to-real/).

## Experimento

Na função `vantagens`, troque `lote["caiu"]` por `lote["fim"]`. Agora o fim do cronômetro conta como queda. O pêndulo ainda aprende? E o valor que o crítico dá para o estado parado, sobe ou desce?

<details>

<summary>O que aconteceu aqui</summary>

Aprende. As cinco sementes ficam 100% em pé, com notas finais de 194 a 199. O valor do estado parado desce de 50 para 39.

O crítico passou a achar que o mundo acaba aos 4 segundos. Aqui o pêndulo perdoou. Em tarefas longas, esse pessimismo muda a decisão.

</details>

## Treino rápido

1. O que quer dizer uma razão de 1?
2. A = 1, ρ = 1,3 e ε = 0,2. Qual o objetivo?
3. O corte impede a política de fugir?
4. GAE com λ = 0. Quantas surpresas entram?
5. O treino aprende e depois desaba. Em que botão você mexe primeiro?

<details>

<summary>Respostas do treino</summary>

1. A política nova escolhe aquela ação com a mesma chance da antiga.
2. 1,2.
3. Não. Só tira o incentivo.
4. Uma.
5. No passo do otimizador.

</details>

## Exercícios

**1.** Com $\epsilon=0{,}2$, $A=2$ e $\rho=1{,}5$, qual o objetivo? E com $A=-2$?

<details>

<summary>Resposta 1</summary>

Com $A=2$: o mínimo entre 3 e 2,4 é **2,4**; o corte agiu. Com $A=-2$: o mínimo entre −3 e −2,4 é **−3**; o castigo fica inteiro, porque uma ação ruim ficou mais provável.

</details>

**2.** Surpresas de três passos: 0, 0 e −10 (a queda). Com $\gamma\lambda=0{,}931$, qual a vantagem do primeiro passo? E se $\lambda=0$?

<details>

<summary>Resposta 2</summary>

De trás para frente: −10; −9,31; −8,67. O primeiro passo recebe parte da culpa. Com $\lambda=0$, a vantagem dele é 0: a culpa só chega aos passos anteriores aos poucos, através do crítico.

</details>

**3.** Por que a vantagem é normalizada, subtraindo a média e dividindo pelo desvio?

<details>

<summary>Resposta 3</summary>

Para o tamanho do passo não depender da escala da nota. Se alguém multiplicar todas as recompensas por 100, o ajuste do ator continua do mesmo tamanho. Subtrair a média é o desconto que reduz o ruído.

</details>

**4.** Um colega mostra um PPO com 199 na última rodada, uma semente, e quer mandar para o robô. O que você pede?

<details>

<summary>Resposta 4</summary>

A curva inteira, não só o fim; mais sementes; o número de quedas em condições que não apareceram no treino; e a comparação com um controlador clássico nas mesmas condições. É o assunto de [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/).

</details>

Para saber mais: Schulman e outros, [Proximal Policy Optimization](https://arxiv.org/abs/1707.06347) e [Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438); [PPO no Spinning Up](https://spinningup.openai.com/en/latest/algorithms/ppo.html).

**Próximo:** [8.9 · SAC: aprender com entropia](/rl/sac/)
