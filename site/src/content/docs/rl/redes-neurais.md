---
title: "8.5 · Redes neurais do zero"
description: "A tabela do capítulo anterior tinha uma mania irritante: o que aprendia em 5,00 rad/s não servia para nada em 5,25. Precisamos de algo que aprenda em alguns pontos e…"
---

A tabela do capítulo anterior tinha uma mania irritante: o que aprendia em 5,00 rad/s não servia para nada em 5,25. Precisamos de algo que aprenda em alguns pontos e **adivinhe com bom senso** entre eles. É isso que uma rede neural faz.

Você vai montar uma com NumPy, calcular as derivadas na mão, ensiná-la a copiar um LQR e depois ver um jeito fácil de formar um aluno que tira nota máxima na prova e derruba o robô.

**Antes de começar:** [Regras de derivação](/matematica/regras-de-derivacao/), principalmente a regra da cadeia, [gradiente](/matematica/varias-variaveis/), [Matrizes](/matematica/matrizes/) e o arquivo `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## Um neurônio é uma conta curta

Multiplique cada entrada por um peso, some tudo, some mais um número e entorte o resultado:

$$
y=\tanh(w_1x_1+w_2x_2+b)
$$

- $x_1,x_2$ são as entradas; aqui, inclinação e taxa.
- $w_1,w_2$ são os **pesos**: quanto cada entrada importa.
- $b$ é o **viés**: desloca a curva para o lado.
- $\tanh$ é a **ativação**: uma curva em S que sai de −1 e chega a 1.

Sem a parte torta, uma pilha de neurônios seria só uma conta linear disfarçada. O $\tanh$ é o que permite curvas.

Reparou que um neurônio é um PD com saturação suave? Pesos são ganhos. Você já fez redes de um neurônio sem saber.

## Aprender é descer uma ladeira

Para ensinar, precisamos de uma medida de erro, a **perda**. A mais comum é o erro ao quadrado: $L=(y-y_{alvo})^2$.

Vamos ensinar um neurônio com um peso só, sem viés. Entrada $x=1$, alvo 1, peso inicial $w=0{,}5$.

1. Saída: $y=\tanh(0{,}5)=0{,}4621$.
2. Perda: $(0{,}4621-1)^2=0{,}2893$.
3. Quanto a perda muda se eu mexer no peso? Regra da cadeia, de fora para dentro:

$$
\frac{dL}{dw}=\underbrace{2(y-y_{alvo})}_{-1{,}0758}\times\underbrace{(1-y^2)}_{0{,}7864}\times\underbrace{x}_{1}=-0{,}846
$$

O termo do meio é a derivada do $\tanh$. O resultado é negativo: aumentar $w$ diminui a perda. Então ande contra a derivada, com um passo pequeno $\eta=0{,}1$:

$$
w\leftarrow w-\eta\,\frac{dL}{dw}=0{,}5+0{,}0846=0{,}5846
$$

```python
import numpy as np

w, entrada, alvo = 0.5, 1.0, 1.0
for volta in range(3):
    saida = np.tanh(w * entrada)
    perda = (saida - alvo) ** 2
    derivada = 2 * (saida - alvo) * (1 - saida ** 2) * entrada
    print(f"w {w:.4f}   saída {saida:.4f}   perda {perda:.4f}   derivada {derivada:.4f}")
    w = w - 0.1 * derivada
```

```text
w 0.5000   saída 0.4621   perda 0.2893   derivada -0.8460
w 0.5846   saída 0.5260   perda 0.2247   derivada -0.6857
w 0.6532   saída 0.5738   perda 0.1816   derivada -0.5717
```

A perda cai a cada volta. É a mesma [descida do gradiente](/controle/otimizacao/) da parte de controle. Não há segredo além deste; o resto é fazer isso com muitos pesos sem se perder.

## Duas camadas e o caminho de volta

Nossa rede tem 2 entradas, 16 neurônios no meio e 1 saída:

```mermaid
flowchart LR
  A["inclinação e taxa<br/>2 números"] -->|"W1, b1"| B["16 neurônios<br/>com tanh"]
  B -->|"W2, b2"| C["comando<br/>1 número"]
```

Para a frente, são duas contas com matrizes: `meio = tanh(x @ W1 + b1)` e `saída = meio @ W2 + b2`.

Para trás, a regra da cadeia passa por cada etapa na ordem inversa. É a **retropropagação**, ou *backpropagation*:

1. Erro na saída: $2(y-y_{alvo})$, dividido pelo número de exemplos, porque a perda é uma média.
2. Culpa de cada neurônio do meio: o erro da saída vezes o peso que liga os dois, vezes a derivada do $\tanh$.
3. Derivada de cada peso: a culpa de quem **recebe** vezes o valor que **entrou** por aquele peso.

Essas três linhas aparecem no código como `erro_saida`, `erro_meio` e `gradiente`. O professor será o LQR que calculamos, com comando limitado a ±1.

```python
def nova_rede(rng, neuronios=16):
    W1 = rng.normal(0, 0.7, (2, neuronios))
    b1 = np.zeros(neuronios)
    W2 = rng.normal(0, 0.25, (neuronios, 1))
    b2 = np.zeros(1)
    return [W1, b1, W2, b2]

def frente(rede, x):
    W1, b1, W2, b2 = rede
    meio = np.tanh(x @ W1 + b1)
    return meio, meio @ W2 + b2

def tras(rede, x, alvo):
    W1, b1, W2, b2 = rede
    meio, saida = frente(rede, x)
    erro_saida = 2 * (saida - alvo) / len(x)
    erro_meio = (erro_saida @ W2.T) * (1 - meio ** 2)
    perda = np.mean((saida - alvo) ** 2)
    gradiente = [x.T @ erro_meio, erro_meio.sum(axis=0),
                 meio.T @ erro_saida, erro_saida.sum(axis=0)]
    return perda, gradiente

def professor(x):
    return np.clip(x @ np.array([[2.85], [1.38]]), -1, 1)

rng = np.random.default_rng(0)
rede = nova_rede(rng)
x = rng.uniform(-1, 1, (8, 2))
perda, gradiente = tras(rede, x, professor(x))
for nome, pesos, calculado in zip(["W1", "b1", "W2", "b2"], rede, gradiente):
    posicao = (0,) * pesos.ndim
    original = pesos[posicao]
    pesos[posicao] = original + 1e-5
    acima, _ = tras(rede, x, professor(x))
    pesos[posicao] = original - 1e-5
    abaixo, _ = tras(rede, x, professor(x))
    pesos[posicao] = original
    print(f"{nome}  para trás {calculado[posicao]:9.6f}   cutucando {(acima - abaixo) / 2e-5:9.6f}")
```

```text
W1  para trás  0.041236   cutucando  0.041236
b1  para trás -0.044597   cutucando -0.044597
W2  para trás  0.130641   cutucando  0.130641
b2  para trás  1.175332   cutucando  1.175332
```

A segunda metade do programa é um teste que vale ouro: **cutuque** um peso, veja quanto a perda muda e compare com a derivada calculada. Se os números batem, a álgebra está certa. Um sinal trocado aqui não dá erro nenhum; só dá um robô que nunca aprende.

Os pesos começam sorteados de propósito. Se todos começassem iguais, os 16 neurônios receberiam a mesma correção para sempre, e você teria um neurônio repetido 16 vezes.

## Copiar um LQR

Isso se chama **aprendizagem por imitação**: sorteie situações, pergunte ao professor o que fazer e ajuste a rede. As entradas já estão divididas por `ESCALA`, então ±1,5 na primeira quer dizer ±0,3 rad.

```python
from pendulo import ESCALA, testar

def imitar(semente, menor, maior, voltas=4000):
    rng = np.random.default_rng(semente)
    rede = nova_rede(rng)
    for volta in range(voltas):
        x = rng.uniform(menor, maior, (64, 2))
        perda, gradiente = tras(rede, x, professor(x))
        for pesos, derivada in zip(rede, gradiente):
            pesos -= 0.1 * derivada
        if volta + 1 in (1, 100, 1000, 4000):
            print(f"  volta {volta + 1:4}   perda {perda:.4f}")
    return rede

def dirigir(rede):
    return lambda estado: frente(rede, estado / ESCALA)[1][:, 0]

completo = imitar(0, [-1.5, -3], [1.5, 3])
x = np.random.default_rng(9).uniform([-1.5, -3], [1.5, 3], (2000, 2))
erro = np.sqrt(np.mean((frente(completo, x)[1] - professor(x)) ** 2))
nota, em_pe = testar(dirigir(completo), np.random.default_rng(1))
print(f"erro em pontos novos {erro:.3f}   nota {nota.mean():.1f}   em pé {em_pe.mean():.0%}")
```

```text
  volta    1   perda 2.8069
  volta  100   perda 0.0315
  volta 1000   perda 0.0036
  volta 4000   perda 0.0012
erro em pontos novos 0.036   nota 199.1   em pé 100%
```

Em menos de um segundo a rede copiou o LQR: erro típico de 0,036 num comando que vai de −1 a 1, medido em pontos que ela **nunca viu**. No pêndulo, empatou com o professor.

Cada volta usou 64 exemplos sorteados, um **minilote**. A derivada fica um pouco ruidosa, mas é barata.

## O aluno nota dez que derruba o robô

Agora o professor só dá aulas quando o robô já está caindo para a frente: inclinação entre 0,6 e 1,5 na escala, taxa entre 0 e 3.

```python
so_queda = imitar(0, [0.6, 0], [1.5, 3])
nota, em_pe = testar(dirigir(so_queda), np.random.default_rng(1))
print(f"nota {nota.mean():.1f}   em pé {em_pe.mean():.0%}")
```

```text
  volta    1   perda 4.3485
  volta  100   perda 0.0016
  volta 1000   perda 0.0001
  volta 4000   perda 0.0000
nota -0.6   em pé 0%
```

A perda foi a **zero**, melhor que a do aluno anterior. E todos os pêndulos caem.

O que houve? Nessas aulas a resposta certa era sempre "torque máximo". A rede aprendeu a dizer 1 para qualquer pergunta parecida. Com o robô reto, em que o professor diria 0, ela responde 0,76.

![Comando em função da inclinação: a rede com aulas completas segue o professor; a rede treinada só em quedas pede comando positivo até do lado negativo](/midia/rl-imitacao.png)

*A faixa laranja é onde o segundo aluno teve aula. Dentro dela, acerta. Fora, inventa. Gráfico gerado com o código deste capítulo.*

Treine os dois alunos aqui. O sorteio dos pesos é outro, mas a história é a mesma.

<cena-3d nome="rede-copia-o-lqr"></cena-3d>

Essa é a lição para guardar: **a perda só mede onde houve aula**. Todo o RL adiante sofre com isso, porque os exemplos vêm dos lugares por onde o próprio robô passou.

## Agora com PyTorch

Escrever `tras` na mão ensina, mas cansa. O PyTorch anota as contas feitas para a frente e calcula as derivadas sozinho em `backward`. É o que usaremos daqui em diante. Para instalar, veja [Preparar o ambiente](/apendices/ambiente/).

```python
import torch
from torch import nn

torch.manual_seed(0)
rede = nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 1))
otimizador = torch.optim.Adam(rede.parameters(), lr=0.01)
rng = np.random.default_rng(0)
for volta in range(4000):
    x = rng.uniform([-1.5, -3], [1.5, 3], (64, 2))
    entrada = torch.tensor(x, dtype=torch.float32)
    alvo = torch.tensor(professor(x), dtype=torch.float32)
    perda = ((rede(entrada) - alvo) ** 2).mean()
    otimizador.zero_grad()
    perda.backward()
    otimizador.step()
print(f"perda final {perda.item():.4f}")
print("pesos na rede:", sum(p.numel() for p in rede.parameters()))
```

```text
perda final 0.0009
pesos na rede: 65
```

Traduzindo as três linhas do meio, que você verá dezenas de vezes:

- `zero_grad()` apaga as derivadas da volta anterior. Sem isso elas se acumulam.
- `backward()` faz o caminho de volta.
- `step()` mexe nos pesos.

O **Adam** é uma descida do gradiente que ajusta o tamanho do passo de cada peso conforme o histórico das derivadas dele. Costuma funcionar sem muita sintonia, e por isso virou o padrão.

## Onde isso falha

- **Fora dos dados, a rede chuta** com a mesma cara de confiança.
- **Passo grande demais explode; pequeno demais não anda.** Se a perda virar `nan`, comece diminuindo o passo.
- **Entradas com escalas muito diferentes** atrapalham. Dividir por uma escala antes, como fizemos, resolve boa parte.
- **Uma rede boa em imitar** nunca foi obrigada a ser estável. O teste em malha fechada é que manda.
- **Rede maior não é grátis.** Num microcontrolador, cada peso custa memória e tempo. A [quantização](/robo-real/quantizacao/) faz a rede caber.

## Experimento

Troque `neuronios=16` por 2 e depois por 64. Preveja o erro em pontos novos em cada caso. O formato do professor é uma rampa com dois cantos: dois neurônios bastam?

<details>

<summary>O que aconteceu aqui</summary>

Com 2, o erro é 0,036, igual ao dos 16. A rampa tem dois cantos, e dois neurônios bastam.

Com 64, o treino explode e sai `nan`. Mais neurônios somam gradientes maiores, e o passo 0,1 fica grande demais. Com passo 0,05 ela aprende e erra 0,045. Rede maior não é só trocar o número.

</details>

## Treino rápido

1. Um neurônio com tanh parece qual controlador?
2. A derivada da perda deu negativa. O peso sobe ou desce?
3. Por que não começar com todos os pesos iguais?
4. A perda foi a zero e o robô caiu. Como pode?
5. Uma camada com 3 entradas e 4 neurônios. Quantos parâmetros?

<details>

<summary>Respostas do treino</summary>

1. Um PD com saturação suave.
2. Sobe.
3. Os neurônios aprenderiam todos a mesma coisa.
4. A perda só mede onde houve aula.
5. 3 × 4 + 4 = 16.

</details>

## Exercícios

**1.** Um neurônio tem $w_1=2$, $w_2=1$ e $b=0$. As entradas são 0,1 e −0,2. Qual a saída?

<details>

<summary>Resposta 1</summary>

A soma é $2\times0{,}1+1\times(-0{,}2)=0$, e $\tanh(0)=0$. É um PD parado: a inclinação pede correção, mas o robô já está voltando na medida certa.

</details>

**2.** Mostre de onde vêm os 65 pesos da rede.

<details>

<summary>Resposta 2</summary>

Primeira camada: $2\times16=32$ pesos mais 16 vieses. Segunda: $16\times1=16$ pesos mais 1 viés. Total: $32+16+16+1=65$.

</details>

**3.** Se um neurônio está com $y=0{,}999$, quanto vale a derivada do $\tanh$? O que isso faz com o aprendizado?

<details>

<summary>Resposta 3</summary>

$1-0{,}999^2=0{,}002$. O gradiente que passa por ali fica 500 vezes menor. O neurônio saturou e quase não aprende. É um dos motivos para começar com pesos pequenos.

</details>

**4.** A perda de treino é 0,0001 e a perda em dados novos é 0,2. O que você faria?

<details>

<summary>Resposta 4</summary>

A rede decorou os exemplos, o chamado **sobreajuste**, ou os dados novos vêm de outra região. Primeiro compare as faixas das entradas dos dois conjuntos. Se forem iguais, colete mais exemplos ou use uma rede menor. Se forem diferentes, o problema é a cobertura das aulas.

</details>

**Próximo:** [8.6 · Da tabela à rede: DQN](/rl/dqn/)
