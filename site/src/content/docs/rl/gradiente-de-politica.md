---
title: "8.7 · Gradiente de política e ator-crítico"
description: "O DQN pergunta \"quanto vale cada botão?\" e aperta o melhor. Só que motor não tem botões: ele aceita 0,31 ou 0,3142. E se a gente pulasse essa parte e ajustasse o…"
---

O DQN pergunta "quanto vale cada botão?" e aperta o melhor. Só que motor não tem botões: ele aceita 0,31 ou 0,3142. E se a gente pulasse essa parte e ajustasse **o próprio controlador**, empurrando os ganhos na direção que aumenta a nota?

O problema é calcular essa direção. O simulador tem quedas, limites e, no robô de verdade, contato. Boa sorte derivando isso. A saída é um truque bonito: **não derivar o simulador**. Derivar só a chance de escolher cada ação, que é uma fórmula nossa.

**Antes de começar:** [MDP e retorno](/rl/mdp-e-retorno/), [exponencial e logaritmo](/matematica/exponencial-e-taylor/), [distribuição normal](/matematica/probabilidade/), [Redes neurais do zero](/rl/redes-neurais/) e o `pendulo.py` de [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/).

## Um controlador que hesita de propósito

A política vai **sortear** a ação em torno de uma média:

$$
a=\theta^Tx+\sigma\,\varepsilon
$$

- $x$ é o estado dividido pela escala; $\theta$ são os ganhos.
- $\varepsilon$ é um sorteio normal, de média 0 e desvio 1.
- $\sigma$ é o tamanho da hesitação.

Parece piorar o controlador, e piora. Mas é o sorteio que permite comparar: "dessa vez fui um pouco mais forte, e deu melhor". Sem variação não há o que comparar.

## O truque do logaritmo

Você já viu este truque no fim de [Probabilidade](/matematica/probabilidade/). Aqui ele volta passo a passo, porque agora é ele que treina o robô. E um aviso: daqui em diante, $\log$ é o logaritmo natural, o mesmo $\ln$ da Parte 1. É como os artigos e o PyTorch escrevem.

Pense num problema de uma decisão só. Sorteio $a$, recebo a nota $G(a)$. A nota média é a soma das notas, cada uma vezes a chance de acontecer:

$$
J(\theta)=\int \pi_\theta(a)\,G(a)\,da
$$

Queremos $\nabla_\theta J$, a direção que aumenta $J$.

1. $G(a)$ não depende de $\theta$: a nota de uma ação é a mesma, quem quer que a escolha. Só a chance muda. Então $\nabla J=\int\nabla\pi_\theta(a)\,G(a)\,da$.
2. Isso não é uma média, porque falta o peso $\pi$. Mas a derivada do logaritmo diz que $\nabla\log\pi=\nabla\pi/\pi$, logo $\nabla\pi=\pi\,\nabla\log\pi$.
3. Substitua:

$$
\nabla J=\int\pi_\theta(a)\,G(a)\,\nabla\log\pi_\theta(a)\,da=\mathbb E\left[\,G(a)\,\nabla\log\pi_\theta(a)\,\right]
$$

Virou média, e média a gente estima tentando. O simulador só precisa dizer a nota.

Para a política normal, $\log\pi=-\frac{(a-\theta^Tx)^2}{2\sigma^2}+\text{constante}$. Derivando:

$$
\nabla_\theta\log\pi=\frac{a-\theta^Tx}{\sigma^2}\,x
$$

Em português: se a ação sorteada ficou acima da média e a nota foi boa, suba a média. Se a nota foi ruim, desça.

## Na mão, com um susto

Uma decisão, $x=1$, $\theta=0{,}3$, $\sigma=0{,}4$. A nota é $G=-(a-1)^2$, então o melhor seria $a=1$. O sorteio deu $a=0{,}7$.

1. Empurrão: $(0{,}7-0{,}3)/0{,}4^2=2{,}5$.
2. Nota: $-(0{,}7-1)^2=-0{,}09$.
3. Produto: $-0{,}225$. Negativo: a conta manda **diminuir** $\theta$.

Ué? Fomos na direção certa, e a conta manda voltar. O motivo: todas as notas aqui são negativas, então toda ação parece ruim. Na média de muitas tentativas funciona, porque as piores empurram mais forte para o outro lado. Só que é um jeito barulhento de aprender.

Agora compare com o esperado. A nota média dessa política é $-(0{,}7^2+0{,}4^2)=-0{,}65$. Tirar −0,09 quando se esperava −0,65 é **ótimo**: a vantagem é $+0{,}56$, e o produto vira $2{,}5\times0{,}56=+1{,}4$. Sobe.

```python
import numpy as np

rng = np.random.default_rng(1)
theta = 0.3
sigma = 0.4
for quantas in (100, 10_000, 1_000_000):
    acao = theta + sigma * rng.standard_normal(quantas)
    nota = -(acao - 1) ** 2
    amostras = nota * (acao - theta) / sigma ** 2
    print(f"{quantas:8}   {amostras.mean():.3f} ± {amostras.std() / quantas**0.5:.3f}")
print("exato     ", 2 * (1 - theta))

for nome, peso in {"nota": nota, "nota - média": nota - nota.mean(), "nota + 100": nota + 100}.items():
    amostras = peso * (acao - theta) / sigma ** 2
    print(f"{nome:14} média {amostras.mean():5.2f}   espalhamento {amostras.std():6.1f}")
```

```text
     100   1.277 ± 0.320
   10000   1.424 ± 0.034
 1000000   1.396 ± 0.003
exato      1.4
nota           média  1.40   espalhamento    3.3
nota - média   média  1.40   espalhamento    2.4
nota + 100     média  1.38   espalhamento  247.2
```

Somar 100 a todas as notas não muda qual ação é melhor, mas multiplica o ruído por 75. E tirar a média diminui o ruído **sem mudar a resposta**. Isso não é sorte: o empurrão médio de qualquer política é zero, então multiplicá-lo por uma constante continua dando zero em média.

## Quem merece o crédito?

Num episódio de 200 decisões, qual nota multiplica cada empurrão? Quatro respostas, cada uma melhor que a anterior:

| Método | Peso da decisão $t$ | Ideia |
|---|---|---|
| retorno total | $G_0$ | todas levam o mesmo mérito, descontado desde o início do episódio |
| retorno futuro | $G_t$ | uma decisão não muda o passado |
| menos a média | $G_t-\bar G_t$ | compare com os colegas no mesmo instante |
| ator-crítico | $r_t+\gamma V(s_{t+1})-V(s_t)$ | compare com o esperado **naquele estado** |

Os três primeiros são versões do algoritmo **REINFORCE**. O quarto usa um segundo aprendiz: o **crítico**, que estima o valor $V(s)$. A política vira o **ator**. O peso dele é o erro TD do [Q-learning](/rl/q-learning/), aquela medida de surpresa.

Esse peso tem nome: **vantagem**, $A$. É o quanto a ação foi melhor do que a média do que essa política costuma conseguir ali.

No pêndulo, o crítico será uma parábola nas duas grandezas, a mesma forma do custo do LQR, ajustada por [mínimos quadrados](/matematica/minimos-quadrados/). Com dois ganhos e quatro coeficientes, tudo cabe em NumPy.

```python
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

SIGMA = 0.4
GAMA = 0.98

def coletar(theta, rng, quantos=32):
    estado = sortear(rng, quantos)
    vivo = np.ones(quantos, bool)
    lote = {"x": [], "acao": [], "nota": [], "vivo": []}
    for _ in range(PASSOS):
        x = estado / ESCALA
        acao = x @ theta + SIGMA * rng.standard_normal(quantos)
        novo = avancar(estado, acao)
        caiu = np.abs(novo[:, 0]) > QUEDA
        lote["x"].append(x)
        lote["acao"].append(acao)
        lote["nota"].append(vivo * (recompensa(estado, acao) - 10 * caiu))
        lote["vivo"].append(vivo)
        vivo = vivo & ~caiu
        estado = np.where(vivo[:, None], novo, estado)
    lote = {nome: np.array(lista) for nome, lista in lote.items()}
    lote["fim"] = estado / ESCALA
    lote["vivo_no_fim"] = vivo
    return lote

def retorno_futuro(nota):
    G = np.zeros_like(nota)
    soma = 0
    for t in reversed(range(PASSOS)):
        soma = nota[t] + GAMA * soma
        G[t] = soma
    return G

def parabola(x):
    angulo, taxa = x[..., 0], x[..., 1]
    return np.stack([np.ones_like(angulo), angulo**2, angulo * taxa, taxa**2], axis=-1)

def pesos_das_acoes(metodo, lote, critico):
    G = retorno_futuro(lote["nota"])
    vivo = lote["vivo"]
    if metodo == "retorno total":
        return G[0] * vivo, critico
    if metodo == "retorno futuro":
        return G, critico
    if metodo == "menos a média":
        media = (G * vivo).sum(axis=1) / np.maximum(vivo.sum(axis=1), 1)
        return (G - media[:, None]) * vivo, critico
    V = parabola(lote["x"]) @ critico * vivo
    V_fim = parabola(lote["fim"]) @ critico * lote["vivo_no_fim"]
    V_seguinte = np.vstack([V[1:], V_fim])
    alvo = lote["nota"] + GAMA * V_seguinte
    X = parabola(lote["x"][vivo])
    critico = np.linalg.lstsq(X, alvo[vivo], rcond=None)[0]
    return (alvo - V) * vivo, critico

def gradiente(lote, theta, peso):
    empurrao = (lote["acao"] - lote["x"] @ theta) / SIGMA ** 2
    return ((peso * empurrao)[..., None] * lote["x"]).sum(axis=0).mean(axis=0)
```

Repare em `V_fim`: quem chegou vivo ao fim do cronômetro ainda tem valor futuro; quem caiu, zero.

## Medindo o barulho

O teste fixou uma política mediana, com ganhos 0,8 e 0,3, e calculou o gradiente 250 vezes para cada método, cada vez com 32 episódios novos. A direção correta é aumentar o primeiro ganho, isto é, sinal positivo.

```python
METODOS = ["retorno total", "retorno futuro", "menos a média", "ator-crítico"]
theta = np.array([0.8, 0.3])
for metodo in METODOS:
    critico = np.zeros(4)
    estimativas = []
    for semente in range(300):
        lote = coletar(theta, np.random.default_rng(semente))
        peso, critico = pesos_das_acoes(metodo, lote, critico)
        if semente >= 50:
            estimativas.append(gradiente(lote, theta, peso)[0])
    estimativas = np.array(estimativas)
    print(f"{metodo:15} média {estimativas.mean():5.1f}   espalhamento {estimativas.std():5.1f}   "
          f"sinal certo {np.mean(estimativas > 0):4.0%}")
```

```text
retorno total   média   3.8   espalhamento  83.9   sinal certo  52%
retorno futuro  média  36.2   espalhamento  64.7   sinal certo  72%
menos a média   média  40.0   espalhamento  12.0   sinal certo 100%
ator-crítico    média  42.4   espalhamento   4.5   sinal certo 100%
```

As 50 primeiras coletas ficam de fora para dar tempo de o crítico se ajustar.

![Estimativas do gradiente: com retorno total os pontos se espalham dos dois lados do zero; com ator-crítico formam um grupo apertado e positivo](/midia/rl-ruido-do-gradiente.png)

*Cada ponto é uma coleta de 32 episódios. À esquerda da linha preta, o método mandaria mexer o ganho para o lado errado. Gráfico gerado com o código deste capítulo.*

Com o retorno total, acertar o **sinal** foi quase cara ou coroa. O crítico deixou o espalhamento 19 vezes menor, com os mesmos dados.

Nem tudo é lucro. Os métodos 2 e 3 miram praticamente a mesma média. O primeiro, não: `G[0]` desconta tudo desde o começo do episódio, então a decisão $t$ entra com peso $\gamma^t$, e a média verdadeira dele fica perto de 10, não de 40. O 3,8 é essa média menor com muito ruído em cima (erro de uns 5).

Já o crítico confia num chute, e se o chute for ruim a média dele sai **torta**. O nome técnico é viés. Menos ruído em troca de algum viés: essa barganha volta no PPO.

## Treinar

```python
def treinar(metodo, semente, rodadas=40, passo=0.1):
    rng = np.random.default_rng(semente)
    theta = np.zeros(2)
    critico = np.zeros(4)
    curva = []
    for _ in range(rodadas):
        lote = coletar(theta, rng)
        curva.append(lote["nota"].sum(axis=0).mean())
        peso, critico = pesos_das_acoes(metodo, lote, critico)
        direcao = gradiente(lote, theta, peso)
        theta = theta + passo * direcao / np.linalg.norm(direcao)
    return theta, np.array(curva)

for metodo in METODOS:
    finais = []
    rapidez = []
    for semente in range(8):
        theta, curva = treinar(metodo, semente)
        nota, _ = testar(lambda estado: estado / ESCALA @ theta, np.random.default_rng(1))
        finais.append(nota.mean())
        rapidez.append(int(np.argmax(curva > 150)) if curva.max() > 150 else 40)
    print(f"{metodo:15} notas finais {np.round(finais).astype(int)}   rodada em que passou de 150: {rapidez}")
```

```text
retorno total   notas finais [199 199 198 199 197 199 198 196]   rodada em que passou de 150: [17, 19, 19, 21, 38, 9, 11, 9]
retorno futuro  notas finais [199 199 199 199 199 199 198 198]   rodada em que passou de 150: [7, 12, 9, 8, 21, 9, 9, 11]
menos a média   notas finais [199 199 199 199 199 199 199 199]   rodada em que passou de 150: [7, 7, 8, 8, 13, 7, 9, 9]
ator-crítico    notas finais [199 199 199 199 199 199 199 199]   rodada em que passou de 150: [9, 8, 10, 10, 12, 11, 9, 7]
```

Todos aprendem. O retorno total foi o mais lento na maioria das sementes e o mais irregular. E o ator-crítico, campeão do ruído, **não** foi mais rápido que tirar a média: a cada rodada damos um passo de tamanho fixo, e com 32 pêndulos a direção de ambos já era boa. Além disso, o crítico começa do zero e palpita mal nas primeiras rodadas. A vantagem dele aparece em tarefas longas, com poucos robôs por coleta.

Três dos quatro métodos, subindo o mesmo morro ao mesmo tempo.

<cena-3d nome="subida-do-gradiente"></cena-3d>

## Onde isso falha

- **Dados descartáveis.** O gradiente vale para a política que coletou os dados. Mudou a política, os dados velhos deixam de valer. Cada rodada joga fora 32 episódios. É a dor que o PPO alivia.
- **Passo grande demais derruba tudo.** Aqui o tamanho foi fixo e pequeno.
- **Só acha o topo do morro mais próximo.** Se ficar imóvel paga bem, ele pode aprender a ficar imóvel.
- **Hesitação fixa.** Com $\sigma$ constante, a ação treme para sempre no treino. Na avaliação use só a média.

## Experimento

Troque `quantos=32` por 4 em `coletar` e repita a medição do barulho. Preveja o espalhamento de cada método. Dica: com 8 vezes menos episódios, o erro da média cresce por $\sqrt8\approx2{,}8$.

<details>

<summary>O que aconteceu aqui</summary>

Os espalhamentos crescem perto de 2,8 vezes, a não ser no caso da média:

| Método | 32 episódios | 4 episódios |
|---|---|---|
| retorno total | 83,9 | 244,6 |
| retorno futuro | 64,7 | 188,6 |
| menos a média | 12,0 | 26,5 |
| ator-crítico | 4,5 | 11,2 |

Com 4 episódios, o retorno total acerta o sinal em 50% das vezes: é cara ou coroa. O ator-crítico ainda acerta em 100%.

</details>

## Treino rápido

1. Por que a política sorteia em vez de repetir a média?
2. Ação acima da média e vantagem positiva. O que muda?
3. Somar 100 a todas as notas muda a melhor ação?
4. Quem é o ator e quem é o crítico?
5. Os dados da política antiga servem para sempre?

<details>

<summary>Respostas do treino</summary>

1. Sem variação não há o que comparar.
2. A média sobe.
3. Não. Só aumenta o ruído.
4. O ator escolhe; o crítico estima o valor.
5. Não. Mudou a política, coleta de novo.

</details>

## Exercícios

**1.** Com $\theta=0{,}3$, $\sigma=0{,}4$ e $x=1$, o sorteio deu $a=0{,}1$, com vantagem −0,16. Para onde $\theta$ vai?

<details>

<summary>Resposta 1</summary>

O empurrão é $(0{,}1-0{,}3)/0{,}16=-1{,}25$. Vezes −0,16 dá $+0{,}2$. Sobe: agir mais fraco foi pior que o esperado, então aja mais forte.

</details>

**2.** Um passo rendeu $r=1$, com $\gamma=0{,}9$, $V(s_t)=5$ e $V(s_{t+1})=6$. Qual a vantagem de um passo? E se o robô tivesse caído nesse passo, ainda com $r=1$?

<details>

<summary>Resposta 2</summary>

Sem queda: $1+0{,}9\times6-5=1{,}4$. Com queda, não há futuro: $1-5=-4$. O mesmo passo vai de boa surpresa a péssima.

</details>

**3.** Por que o crítico não pode receber a ação como entrada e continuar servindo de comparação neutra?

<details>

<summary>Resposta 3</summary>

A prova de que descontar não muda a média usa o fato de o desconto ser o mesmo para todas as ações daquele estado. Aí ele sai da média e multiplica zero. Se o desconto depende da ação, não sai, e o gradiente fica enviesado.

</details>

**4.** O que acontece com o empurrão quando $\sigma$ fica muito pequeno?

<details>

<summary>Resposta 4</summary>

A diferença $a-\theta^Tx$ é da ordem de $\sigma$, e dividimos por $\sigma^2$. O empurrão cresce como $1/\sigma$ e o gradiente fica cada vez mais barulhento. Com $\sigma=0$ não há sorteio, nem comparação, nem aprendizado.

</details>

**Próximo:** [8.8 · PPO por dentro](/rl/ppo/)
