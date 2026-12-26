---
title: "8.2 · Decidir em sequência: MDP e retorno"
description: "Um robozinho está num corredor. Dois passos para um lado tem uma escada; três para o outro, a tomada. O piso é escorregadio, e às vezes ele vai para o lado errado. Ir…"
---

Um robozinho está num corredor. Dois passos para um lado tem uma escada; três para o outro, a tomada. O piso é escorregadio, e às vezes ele vai para o lado errado. Ir para a tomada parece óbvio, mas **quanto vale** estar no meio do corredor, com a bateria acabando e uma escada por perto?

Este capítulo monta a linguagem para responder. Você vai escrever um problema de decisão completo, com cinco ingredientes, e calcular o valor de uma tentativa inteira.

**Antes de começar:** [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/), [Estado: a memória do sistema](/fisica/estado/) e [média e probabilidade](/matematica/probabilidade/).

## O corredor

São seis casas, de 0 a 5. A tomada fica na 0 e a escada na 5. As duas encerram a tentativa.

```mermaid
flowchart LR
  C0["0 · tomada<br/>+10, fim"] --- C1[1] --- C2[2] --- C3[3] --- C4[4] --- C5["5 · escada<br/>−10, fim"]
```

- Em cada casa há duas ações: esquerda (−1) e direita (+1).
- Com chance 0,8 o robô vai para onde mandou. Com chance 0,2 escorrega e vai para o **outro** lado.
- Chegar à tomada dá +10. Cair na escada dá −10. Qualquer outro passo custa −1, porque gasta bateria.

Pronto: isso já é um **processo de decisão de Markov**, ou MDP, de *Markov decision process*.

## Os cinco ingredientes

| Ingrediente | Símbolo | No corredor |
|---|---|---|
| Estados | $s$ | a casa onde o robô está |
| Ações | $a$ | esquerda ou direita |
| Transição | $p(s'\mid s,a)$ | 0,8 para o lado pedido, 0,2 para o outro |
| Recompensa | $r$ | +10, −10 ou −1 |
| Desconto | $\gamma$ | um número entre 0 e 1; já explico |

A barra em $p(s'\mid s,a)$ se lê "dado que". A expressão inteira é a chance de cair no próximo estado $s'$ **dado que** estávamos em $s$ e escolhemos $a$. Exemplo: $p(2\mid3,\text{esquerda})=0{,}8$ e $p(4\mid3,\text{esquerda})=0{,}2$.

Cuidado com a letra: neste livro, $s$ sozinho costuma ser a variável de Laplace. Em RL a tradição usa $s$ para estado, e aqui é sempre estado.

Falta quem escolhe. A **política** $\pi$ é a regra que diz qual ação tomar em cada estado. "Sempre para a esquerda" é uma política. "Jogue uma moeda" também é, só que ruim.

## O que quer dizer "de Markov"?

Quer dizer que o estado atual já conta tudo que importa para prever o próximo. Para saber onde o robô vai parar, basta a casa atual e a ação. Não interessa como ele chegou ali.

É a mesma ideia de estado que você já conhece da dinâmica. E dá para quebrá-la sem perceber:

- **Só o ângulo do pêndulo não basta.** Com 0,1 rad ele pode estar voltando ou caindo. Falta a velocidade.
- **Com atraso, ângulo e velocidade não bastam.** Falta saber quais comandos já foram enviados e ainda não chegaram ao motor.

A saída nos dois casos é a mesma: coloque no estado o que falta. No atraso de 80 ms do capítulo anterior, o estado completo tem o ângulo, a taxa e os quatro últimos comandos. Aí volta a ser Markov.

Na vida real o robô não vê o estado; vê leituras de sensores. Isso se chama MDP **parcialmente observável**, ou POMDP. O truque prático é dar à política as últimas leituras, ou a saída de um [filtro de Kalman](/estimacao/kalman/).

## Quanto vale uma tentativa inteira?

O **retorno** soma as recompensas, mas as futuras valem um pouco menos:

$$
G_t=r_t+\gamma\,r_{t+1}+\gamma^2r_{t+2}+\dots
$$

Aqui $G_t$ é o retorno a partir da decisão $t$, e $r_t$ é a recompensa daquela decisão. Com $\gamma=0{,}9$, um prêmio daqui a um passo vale 90%; daqui a dois, 81%.

**Na mão.** O robô sai da casa 3 e, com sorte, anda 3 → 2 → 1 → 0:

$$
G=-1+0{,}9\times(-1)+0{,}81\times10=6{,}2
$$

Agora com um escorregão no começo, 3 → 4 → 3 → 2 → 1 → 0:

$$
G=-1-0{,}9-0{,}81-0{,}729+0{,}6561\times10=3{,}12
$$

Um único escorregão tirou metade do valor. Ele custou dois passos e ainda empurrou o prêmio para mais longe.

Repare num detalhe que vai mandar no próximo capítulo: dá para calcular **de trás para frente**. Tire a primeira recompensa da soma, e o que sobra é $\gamma$ vezes o retorno do passo seguinte:

$$
G_t=r_t+\gamma\,G_{t+1}
$$

## Por que descontar o futuro?

Três razões, da mais matemática à mais prática.

**A conta fecha.** Ganhar 1 por passo para sempre daria infinito. Com desconto, chame a soma de $S$:

1. $S=1+\gamma+\gamma^2+\dots$
2. Multiplique por $\gamma$: $\gamma S=\gamma+\gamma^2+\dots$
3. Subtraia: $S-\gamma S=1$.
4. Logo $S=\dfrac{1}{1-\gamma}$.

Com $\gamma=0{,}9$, dá 10. Com 0,99, dá 100.

**O robô ganha pressa.** Entre a tomada agora e a tomada depois, ele prefere agora.

**Define até onde ele enxerga.** O número $1/(1-\gamma)$ é o **horizonte**: mais ou menos quantas decisões à frente importam. Se o robô decide a cada 20 ms:

| $\gamma$ | Horizonte em decisões | Em tempo |
|---|---|---|
| 0,9 | 10 | 0,2 s |
| 0,98 | 50 | 1 s |
| 0,99 | 100 | 2 s |
| 0,999 | 1000 | 20 s |

Escolha $\gamma$ pensando em segundos, não no número bonito. Se o robô precisa recuar meio segundo antes de avançar, um horizonte de 0,2 s nunca vai ver a vantagem do recuo.

## Uma tentativa é sorte; a média é informação

O retorno muda a cada tentativa, porque o piso escorrega. O que queremos é a média, chamada de **valor** do estado:

$$
V^\pi(s)=\mathbb E\left[G_t\mid s_t=s\right]
$$

Lê-se: a média do retorno, saindo de $s$ e seguindo a política $\pi$. O símbolo $\mathbb E$ é o valor esperado, a média de infinitas tentativas. Bora estimar com um número finito delas.

```python
import numpy as np

def passo(casa, acao, rng):
    if rng.random() < 0.2:
        acao = -acao
    nova = casa + acao
    if nova == 0:
        return nova, 10, True
    if nova == 5:
        return nova, -10, True
    return nova, -1, False

def retorno(casa, politica, gama, rng):
    total = 0
    peso = 1
    acabou = False
    while not acabou:
        casa, nota, acabou = passo(casa, politica(casa), rng)
        total += peso * nota
        peso *= gama
    return total

def esquerda(casa):
    return -1

rng = np.random.default_rng(0)
print([round(retorno(3, esquerda, 0.9, rng), 2) for _ in range(8)])
```

```text
[0.63, 6.2, -1.39, 0.63, 6.2, 6.2, 3.12, 6.2]
```

Olha os dois valores que fizemos na mão: 6,2 e 3,12. O −1,39 é um robô azarado, que vagou bastante antes de chegar.

```python
rng = np.random.default_rng(0)
for quantos in (10, 100, 1000, 10000):
    amostras = [retorno(3, esquerda, 0.9, rng) for _ in range(quantos)]
    erro = np.std(amostras) / quantos**0.5
    print(f"{quantos:6} tentativas: {np.mean(amostras):5.2f} ± {erro:.2f}")
```

```text
    10 tentativas:  4.02 ± 0.90
   100 tentativas:  3.34 ± 0.38
  1000 tentativas:  3.07 ± 0.13
 10000 tentativas:  3.24 ± 0.04
```

O número depois do ± é o erro típico da média. Ele cai com a raiz do número de tentativas: **dez vezes mais precisão custa cem vezes mais tentativas**. Essa conta chata é o motivo de o RL precisar de tanta simulação.

O valor exato é 3,21. No [próximo capítulo](/rl/bellman/) você o calcula sem sortear nada.

Veja a conta de uma tentativa, passo a passo, e a média chegando:

<cena-3d nome="corredor-escorregadio"></cena-3d>

## Acabou ou só acabou o tempo?

Uma tentativa pode parar por dois motivos bem diferentes:

- **Fim de verdade.** O robô caiu ou chegou. Não existe futuro, e o retorno dali em diante é zero.
- **Fim do cronômetro.** Você parou a simulação aos 4 s com o robô firme em pé. O futuro existe; você só não simulou.

Tratar o segundo como o primeiro ensina que chegar vivo aos 4 s é igual a morrer. O programa precisa de dois avisos separados. Em Gymnasium, a biblioteca que usaremos em [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/), eles se chamam `terminated` e `truncated`.

## Onde isso falha

- **Estado incompleto.** Se falta informação, duas situações diferentes parecem iguais, e a política toma a mesma decisão nas duas.
- **Média esconde desastre.** Uma política com valor alto pode cair da escada uma vez em cem. Conte as quedas à parte.
- **O desconto é uma escolha sua**, não uma lei. Mudar $\gamma$ muda qual política é a melhor.

## Experimento

Crie a política `lambda casa: 1`, que sempre vai para a escada. Preveja o sinal do valor saindo da casa 3 e estime com 10 000 tentativas. O resultado exato, com $\gamma=0{,}9$, é −9,79.

<details>

<summary>O que aconteceu aqui</summary>

Negativo. Rodei quatro sementes com 10.000 tentativas e deu entre −9,77 e −9,83, com erro de 0,02. O exato é −9,79.

</details>

## Treino rápido

1. Recompensas −1 e +10, com γ = 0,9. Qual o retorno?
2. Com γ = 0,98, qual o horizonte em decisões?
3. O estado só tem o ângulo do pêndulo. É Markov?
4. Você quer a média dez vezes mais precisa. Quantas tentativas a mais?
5. O tempo acabou com o robô em pé. Isso é `terminated`?

<details>

<summary>Respostas do treino</summary>

1. −1 + 9 = 8.
2. 50.
3. Não. Falta a velocidade.
4. Cem vezes mais.
5. Não. É `truncated`.

</details>

## Exercícios

**1.** Uma tentativa rende −1, −1 e +10, com $\gamma=0{,}5$. Qual o retorno?

<details>

<summary>Resposta 1</summary>

$-1+0{,}5\times(-1)+0{,}25\times10=1$. De trás para frente: 10, depois $-1+5=4$, depois $-1+2=1$. Mesma resposta.

</details>

**2.** O robô está na casa 1 e pede esquerda. Qual a recompensa média **desse passo**, sem olhar o futuro?

<details>

<summary>Resposta 2</summary>

Com 0,8 chega à tomada (+10). Com 0,2 escorrega para a casa 2 (−1). A média é $0{,}8\times10+0{,}2\times(-1)=7{,}8$.

</details>

**3.** Um robô que decide a cada 8 ms precisa enxergar 1,6 s à frente. Qual $\gamma$ dá esse horizonte?

<details>

<summary>Resposta 3</summary>

São $1{,}6/0{,}008=200$ decisões. De $1/(1-\gamma)=200$ sai $\gamma=1-1/200=0{,}995$.

</details>

**4.** Um carrinho com encoder mede só a posição. Você usa a posição como estado. É Markov?

<details>

<summary>Resposta 4</summary>

Não. Na mesma posição ele pode ir para a frente ou para trás, e o próximo estado depende disso. Acrescente a velocidade, ou pelo menos a posição anterior: com as duas posições e o intervalo de tempo dá para estimar a velocidade.

</details>

**Próximo:** [8.3 · Equação de Bellman e programação dinâmica](/rl/bellman/)
