---
title: "8.10 · Recompensa, ambiente Gymnasium e avaliação"
description: "O pedido ao pêndulo foi: \"incline pouco, gaste pouca energia, não dê trancos\". Ele treinou, treinou, e aprendeu a se jogar no chão o mais rápido possível. Cinco…"
---

O pedido ao pêndulo foi: "incline pouco, gaste pouca energia, não dê trancos". Ele treinou, treinou, e aprendeu a se jogar no chão o mais rápido possível. Cinco sementes, cinco tombos de propósito.

O algoritmo estava certo. **A nota** é que era um contrato com letra miúda. Este capítulo mostra como escrever um contrato melhor, empacotar o problema no formato que as bibliotecas entendem e, por fim, medir o resultado sem se enganar.

**Antes de começar:** [Estatística: melhorou ou foi sorte?](/matematica/estatistica/), [MDP e retorno](/rl/mdp-e-retorno/), [PPO por dentro](/rl/ppo/) e o `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## A nota que ensina a cair

Parece razoável descontar tudo que é ruim, a cada decisão:

$$
r=-\Delta t\left[w_e\,\varphi^2+w_u\,a^2+w_s\left(\frac{a-a_{anterior}}{\Delta t}\right)^2\right]
$$

Aqui $\Delta t$ é o intervalo entre decisões, em segundos, e os $w$ são pesos: da inclinação, da energia e do tranco. É a cara do custo do LQR. Onde está a armadilha?

Toda decisão em pé custa algo. Cair **encerra** a tentativa, e os custos param. Se ninguém cobrar pela queda, ela é a porta de saída.

**Vamos medir a porta.** Com os pesos do programa abaixo, foi calculado o custo médio descontado, com $\gamma=0{,}98$, para pêndulos que partem de posições sorteadas:

| Comportamento | Sem hesitação | Com a hesitação do começo do treino |
|---|---|---|
| LQR, que fica em pé | 0,03 | 0,369 |
| Torque máximo, que cai em 0,3 s | 0,29 | **0,359** |

Leia a primeira coluna: para quem já sabe equilibrar, ficar em pé é muito melhor. Agora a segunda: enquanto a política ainda sorteia muito, só o tremor dos comandos sai mais caro do que cair logo. O aluno começa pela segunda coluna. Ele acha a porta de saída, fica cada vez melhor em usá-la e nunca descobre que havia algo bom do outro lado.

A tabela está aqui, com as duas alavancas na sua mão: a hesitação e a multa por cair.

<cena-3d nome="porta-de-saida"></cena-3d>

## Duas formas de fechar a porta

**1. Pague por estar em pé, e faça o prêmio vencer os descontos.** É a nota que usamos até aqui: +1 por decisão, menos até 0,8 de inclinação e até 0,1 de esforço. No pior passo em pé ainda sobra 0,1. Resistir sempre soma; cair nunca compensa.

**2. Cobre pela queda mais do que custaria continuar.** Faça a conta do pior caso com a nota só de custos. Os pesos são 25, 0,1 e 0,0001, e $\Delta t=0{,}02$ s:

1. Inclinação máxima de 0,5 rad: $25\times0{,}25=6{,}25$.
2. Esforço máximo: $0{,}1\times1=0{,}1$.
3. Tranco máximo, de −1 a 1: $0{,}0001\times(2/0{,}02)^2=1$.
4. Pior passo: $0{,}02\times7{,}35=0{,}147$.
5. Pior passo para sempre: $0{,}147/(1-0{,}98)=7{,}35$.

Uma queda que custa 10 é mais cara que o pior futuro possível. Porta fechada.

Faça essa conta **antes** de treinar. O primeiro ambiente do R180 tinha esse mesmo defeito; a correção usou a primeira forma, com um teste automático que confere o pior caso.

## O formato Gymnasium

Gymnasium é a tomada padrão do RL em Python: escreva o ambiente nesse formato e qualquer biblioteca de treino encaixa. São duas funções:

- `reset(seed)` começa uma tentativa e devolve a primeira observação.
- `step(acao)` avança uma decisão e devolve cinco coisas: observação, nota, `terminated`, `truncated` e um dicionário livre.

`terminated` é fim de verdade. `truncated` é fim do cronômetro. Guarde este arquivo como `ambiente.py`, ao lado do `pendulo.py`:

```python
import gymnasium as gym
import numpy as np
from pendulo import DT, ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear

def nota_limitada(estado, acao, anterior):
    return recompensa(estado, acao)[0]

def nota_so_de_custos(estado, acao, anterior):
    inclinacao = 25 * estado[0, 0] ** 2
    energia = 0.1 * acao[0] ** 2
    tranco = 0.0001 * ((acao[0] - anterior) / DT) ** 2
    return -DT * (inclinacao + energia + tranco)

class Pendulo(gym.Env):
    def __init__(self, nota=nota_limitada, custo_queda=10.0, tempo_vira_queda=False):
        self.nota = nota
        self.custo_queda = custo_queda
        self.tempo_vira_queda = tempo_vira_queda
        self.observation_space = gym.spaces.Box(-20, 20, (2,), np.float32)
        self.action_space = gym.spaces.Box(-1, 1, (1,), np.float32)

    def observar(self):
        return (self.estado[0] / ESCALA).astype(np.float32)

    def reset(self, seed=None, options=None):
        super().reset(seed=seed)
        self.estado = sortear(self.np_random, 1)
        self.anterior = 0.0
        self.decisoes = 0
        return self.observar(), {}

    def step(self, acao):
        nota = self.nota(self.estado, acao, self.anterior)
        self.estado = avancar(self.estado, acao)
        self.anterior = float(acao[0])
        self.decisoes += 1
        caiu = bool(abs(self.estado[0, 0]) > QUEDA)
        tempo = self.decisoes == PASSOS
        nota = float(nota - self.custo_queda * caiu)
        terminou = caiu or (tempo and self.tempo_vira_queda)
        return self.observar(), nota, terminou, tempo and not terminou, {}
```

Os `spaces` declaram o tamanho e os limites do que entra e do que sai. A opção `tempo_vira_queda` é um erro proposital, para medir daqui a pouco.

A biblioteca traz um inspetor, o `check_env`. Rode-o sempre: ele pega tipo errado, observação fora dos limites e semente que não repete.

```python
import numpy as np
import torch
from gymnasium.utils.env_checker import check_env
from ambiente import Pendulo, nota_so_de_custos

torch.set_num_threads(1)
check_env(Pendulo(), skip_render_check=True)
ambiente = Pendulo()
observacao, _ = ambiente.reset(seed=4)
print("começo:", observacao.round(2))
terminou = False
total = 0
while not terminou:
    observacao, nota, terminou, truncou, _ = ambiente.step(np.array([0.0]))
    total += nota
print(f"motor parado: {ambiente.decisoes} decisões, nota {total:.1f}")
```

```text
começo: [0.66 0.01]
motor parado: 18 decisões, nota -3.6
```

## O contraexemplo, rodando

Em vez do nosso PPO, usamos o da biblioteca **Stable-Baselines3**, a mesma que treina o R180. São as peças que você já conhece, testadas por muita gente. Oito pêndulos em paralelo, 80 000 decisões, cerca de 7 s por treino.

```python
from stable_baselines3 import PPO
from stable_baselines3.common.env_util import make_vec_env
from pendulo import DT, ESCALA, PASSOS, QUEDA, avancar, sortear

def treinar(semente, **opcoes):
    ambientes = make_vec_env(Pendulo, 8, seed=semente, env_kwargs=opcoes)
    modelo = PPO("MlpPolicy", ambientes, n_steps=256, batch_size=256, gamma=0.98,
                 learning_rate=1e-3, policy_kwargs=dict(net_arch=[32, 32]),
                 seed=semente, device="cpu")
    return modelo.learn(80_000)

def comando(modelo):
    def politica(estado):
        x = (estado / ESCALA).astype(np.float32)
        acao, _ = modelo.predict(x, deterministic=True)
        return acao[:, 0]
    return politica

def tempo_em_pe(politica, semente=99, quantos=200):
    estado = sortear(np.random.default_rng(semente), quantos)
    vivo = np.ones(quantos, bool)
    tempo = np.zeros(quantos)
    for _ in range(PASSOS):
        novo = avancar(estado, politica(estado))
        tempo += DT * vivo
        vivo = vivo & (np.abs(novo[:, 0]) <= QUEDA)
        estado = np.where(vivo[:, None], novo, estado)
    return tempo.mean(), vivo.mean()

CASOS = {
    "limitada": {},
    "só custos, queda grátis": dict(nota=nota_so_de_custos, custo_queda=0.0),
    "só custos, queda custa 10": dict(nota=nota_so_de_custos),
}
modelos = {}
for nome, opcoes in CASOS.items():
    print(nome)
    for semente in range(5):
        modelo = treinar(semente, **opcoes)
        modelos[nome, semente] = modelo
        tempo, em_pe = tempo_em_pe(comando(modelo))
        print(f"  semente {semente}   {tempo:.2f} s de 4   em pé {em_pe:4.0%}")
```

```text
limitada
  semente 0   4.00 s de 4   em pé 100%
  semente 1   4.00 s de 4   em pé 100%
  semente 2   4.00 s de 4   em pé 100%
  semente 3   4.00 s de 4   em pé 100%
  semente 4   4.00 s de 4   em pé 100%
só custos, queda grátis
  semente 0   0.31 s de 4   em pé   0%
  semente 1   0.31 s de 4   em pé   0%
  semente 2   0.31 s de 4   em pé   0%
  semente 3   0.32 s de 4   em pé   0%
  semente 4   0.31 s de 4   em pé   0%
só custos, queda custa 10
  semente 0   4.00 s de 4   em pé 100%
  semente 1   4.00 s de 4   em pé 100%
  semente 2   4.00 s de 4   em pé 100%
  semente 3   4.00 s de 4   em pé 100%
  semente 4   4.00 s de 4   em pé 100%
```

![Inclinação no tempo para as três notas: duas voltam a zero; com queda grátis o pêndulo atravessa a vertical e tomba do outro lado](/midia/rl-recompensa.png)

*Os cinco treinos de cada nota, partindo de 0,12 rad. No painel do meio, o pêndulo sai de +7°, passa pela vertical e continua: não foi fraqueza, foi escolha. Gráfico gerado com o código deste capítulo.*

Mesma física, mesmo algoritmo, mesmas sementes. Só mudou o contrato.

## E se o cronômetro contar como queda?

Agora o erro proposital. O crítico deveria dizer que ficar parado em pé vale perto de $1/(1-0{,}98)=50$.

```python
parado = torch.zeros(1, 2)
for nome, opcoes in {"certo": {}, "tempo vira queda": dict(tempo_vira_queda=True)}.items():
    valores = []
    for semente in range(3):
        modelo = treinar(semente, **opcoes)
        valores.append(modelo.policy.predict_values(parado).item())
    print(f"{nome:17} valor de estar parado em pé: {np.round(valores, 1)}")
```

```text
certo             valor de estar parado em pé: [49.9 49.9 49.9]
tempo vira queda  valor de estar parado em pé: [37.7 37.8 37.9]
```

Com o erro, o crítico tira um quarto do valor do melhor estado que existe. Ele não vê o relógio; para ele, de vez em quando um robô perfeito morre sem motivo. Quanto mais curto o episódio, pior.

## Avaliar sem se enganar

Todos os nossos pêndulos treinados ficam 100% em pé. Hora de estragar a festa: motor com 60% a 100% da força, e um empurrão de surpresa durante 0,1 s. E o LQR na mesma prova, com os mesmos sorteios.

```python
def lqr(estado):
    return estado / ESCALA @ np.array([2.85, 1.38])

def prova(politica, semente, quantos=1000):
    rng = np.random.default_rng(semente)
    estado = sortear(rng, quantos)
    forca_motor = rng.uniform(0.6, 1.0, quantos)
    momento = rng.integers(20, 100, quantos)
    empurrao = rng.uniform(-30, 30, quantos)
    vivo = np.ones(quantos, bool)
    for k in range(PASSOS):
        acao = forca_motor * np.clip(politica(estado), -1, 1)
        rajada = empurrao * ((k >= momento) & (k < momento + 5))
        novo = avancar(estado, acao, rajada)
        vivo = vivo & (np.abs(novo[:, 0]) <= QUEDA)
        estado = np.where(vivo[:, None], novo, estado)
    return ~vivo

def intervalo(quedas, rng):
    sorteios = rng.choice(quedas, (2000, len(quedas)))
    return np.percentile(100 * sorteios.mean(axis=1), [2.5, 97.5])

rng = np.random.default_rng(0)
quedas_lqr = prova(lqr, 2_000_000)
print(f"LQR            quedas {100 * quedas_lqr.mean():4.1f}%   95%: {intervalo(quedas_lqr, rng).round(1)}")
for semente in range(5):
    quedas = prova(comando(modelos["limitada", semente]), 2_000_000)
    diferenca = quedas.astype(float) - quedas_lqr
    print(f"PPO semente {semente}  quedas {100 * quedas.mean():4.1f}%   95%: {intervalo(quedas, rng).round(1)}   "
          f"menos LQR: {intervalo(diferenca, rng).round(1)}")
```

```text
LQR            quedas 36.6%   95%: [33.6 39.6]
PPO semente 0  quedas 37.5%   95%: [34.5 40.7]   menos LQR: [0.4 1.5]
PPO semente 1  quedas 39.5%   95%: [36.5 42.6]   menos LQR: [1.9 3.9]
PPO semente 2  quedas 39.9%   95%: [37.  42.9]   menos LQR: [2.2 4.5]
PPO semente 3  quedas 37.8%   95%: [34.7 40.8]   menos LQR: [0.6 1.9]
PPO semente 4  quedas 37.1%   95%: [34.2 40. ]   menos LQR: [0.1 1. ]
```

Os 100% viraram mais de 35% de quedas para todo mundo, e o LQR foi um pouco **melhor** que as cinco redes. Elas nunca tinham visto empurrão nem motor fraco no treino.

Duas coisas novas nessa saída:

**O intervalo de 95%.** Com 1000 ensaios, a taxa de quedas ainda tem folga de uns 3 pontos para cada lado. A função `intervalo` descobre isso sorteando os próprios resultados com repetição, 2000 vezes, e olhando quanto a média varia. O nome é *bootstrap*. (Não tem relação com o *bootstrapping* do [Q-learning](/rl/q-learning/), que era usar o próprio chute no alvo.) Se intervalo e comparação em pares são novidade, volte em [Estatística: melhorou ou foi sorte?](/matematica/estatistica/).

**A comparação em pares.** Os intervalos do LQR e do PPO se sobrepõem, e alguém apressado diria que empatou. Mas os dois enfrentaram **os mesmos** empurrões. Comparando ensaio por ensaio, a sorte se cancela, e a diferença fica clara: pequena, porém sempre contra o PPO.

## O protocolo

Copie esta lista para o seu projeto:

1. **Separe três grupos de sementes:** treino, validação para escolher versões e teste para o resultado final. Olhe o teste uma vez só.
2. **Treine várias sementes e mostre todas.** Nada de "a melhor de cinco".
3. **Ajuste o rival também.** Comparar rede treinada com PID mal ajustado é trapaça.
4. **Mesmos sorteios para todos.**
5. **Quedas primeiro, precisão depois.** Meça a precisão de quem ficou em pé, dizendo quantos caíram. Senão, um controlador que derruba os casos difíceis parece preciso.
6. **Teste fora da faixa de treino.** É ali que o robô real mora.
7. **Publique o que deu errado.**

E cuidado com o zero: 0 quedas em 100 ensaios **não** quer dizer que ele nunca cai. A regra dos três dá um limite rápido: com 95% de confiança, a taxa real pode chegar a $3/100=3\%$.

## Onde isso falha

- **O robô acha brechas que você não viu.** Assista aos vídeos, não só aos números. Um erro médio lindo pode esconder uma política que ignora metade dos pedidos.
- **Limites de segurança não moram na nota.** Corrente máxima e fim de curso vão no código, fora do alcance do aprendizado. Um jeito de fazer isso é a [barreira](/controle/barreiras/).
- **Avaliação em simulador** continua sendo sobre o simulador.

## Experimento

Crie um ambiente de treino com o mesmo empurrão e o mesmo motor fraco da prova, sorteados em cada `reset`. Treine cinco sementes e repita a tabela. O PPO passa o LQR? Este é o começo do **sorteio de domínio**, assunto de [Da simulação ao robô](/rl/sim-to-real/).

<details>

<summary>O que aconteceu aqui</summary>

Passa, por pouco e nas cinco sementes: de 32,9% a 34,6% de quedas, contra 36,6% do LQR. Nos mesmos sorteios, a diferença fica abaixo de zero em todos os intervalos.

Antes, sem treinar com empurrão, o PPO perdia em todas. A receita foi treinar com o problema que ele ia encontrar. E mesmo assim um terço cai: motor fraco não se resolve com treino.

</details>

## Treino rápido

1. A nota só tem descontos e cair é de graça. O que o robô aprende?
2. O pior passo custa 0,1 e γ = 0,99. Qual a multa mínima pela queda?
3. Quantas coisas o `step` do Gymnasium devolve?
4. Zero quedas em 100 ensaios. Até quanto pode ser a taxa real?
5. Onde fica o limite de corrente, na nota ou no código?

<details>

<summary>Respostas do treino</summary>

1. A cair logo.
2. Mais de 10.
3. Cinco.
4. Cerca de 3%.
5. No código.

</details>

## Exercícios

**1.** Uma nota paga 0,5 por decisão em pé e desconta até 0,4 por inclinação e até 0,3 por energia. Tem armadilha?

<details>

<summary>Resposta 1</summary>

Tem. No pior passo, $0{,}5-0{,}4-0{,}3=-0{,}2$. Um robô numa situação ruim ganha mais desistindo, se a queda for grátis. Diminua os pesos, aumente o prêmio, ou cobre pela queda mais que $0{,}2/(1-\gamma)$.

</details>

**2.** Com $\gamma=0{,}99$ e pior passo de −0,2, qual o preço mínimo da queda?

<details>

<summary>Resposta 2</summary>

O pior futuro custa $0{,}2/(1-0{,}99)=20$. A queda precisa custar mais de 20. Repare como $\gamma$ entra na conta: com horizonte mais longo, a mesma nota exige uma multa maior.

</details>

**3.** Você fez 300 ensaios e nenhuma queda. O que pode afirmar?

<details>

<summary>Resposta 3</summary>

Que, nas condições sorteadas, a taxa de quedas é provavelmente menor que $3/300=1\%$. Nada sobre condições diferentes das sorteadas.

</details>

**4.** Um colega escolheu a melhor das 20 versões salvas usando as sementes de teste e publicou a nota dela no mesmo teste. Qual o problema?

<details>

<summary>Resposta 4</summary>

A melhor de 20 foi escolhida em parte por sorte **naquelas** sementes, então a nota sai otimista. Escolha na validação e meça no teste, que não participou da escolha.

</details>

**Próximo:** [8.11 · Da simulação ao robô: sorteio de domínio](/rl/sim-to-real/)
