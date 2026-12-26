---
title: "8.4 · Aprender sem modelo: Monte Carlo, TD e Q-learning"
description: "No capítulo anterior a gente sabia tudo: a chance de escorregar, a inércia da roda, o atrito. Agora tiraram a ficha técnica. O robô só pode fazer e ver o que…"
---

No capítulo anterior a gente sabia tudo: a chance de escorregar, a inércia da roda, o atrito. Agora tiraram a ficha técnica. O robô só pode **fazer** e **ver o que aconteceu**. Dá para chegar aos mesmos números?

Dá, e o segredo é uma frase: chute um valor, veja o que aconteceu, corrija um pouquinho. Vamos do corredor até uma roda que aprende sozinha a girar a 6 rad/s. No fim, o resultado é comparado com um PI, porque aprendizado sem rival é propaganda.

**Antes de começar:** [Equação de Bellman](/rl/bellman/) e [PID passo a passo e anti-windup](/controle/pid/).

## Jeito 1: esperar o fim e tirar a média

O método de **Monte Carlo** (MC) é o do capítulo de MDP: rode a tentativa até o fim, calcule o retorno a partir de cada casa visitada e tire a média. Simples e honesto. O defeito: só aprende quando a tentativa termina, e cada retorno carrega a sorte de todos os passos.

## Jeito 2: corrigir a cada passo

Bellman diz que o valor daqui deveria ser $r+\gamma V(s')$. Então, depois de **um** passo, já dá para comparar o que eu achava com o que vi:

$$
\delta=\underbrace{r+\gamma V(s')}_{\text{o que o passo sugere}}-\underbrace{V(s)}_{\text{o que eu achava}}
$$

Esse $\delta$ é o **erro de diferença temporal**, ou erro TD. É uma surpresa: positiva se saiu melhor que o esperado, negativa se saiu pior. Corrija só uma fração $\alpha$ dela:

$$
V(s)\leftarrow V(s)+\alpha\,\delta
$$

Aqui $\alpha$ é a **taxa de aprendizagem**. Com $\alpha=1$ você acredita cegamente no último passo. Com $\alpha=0$ não aprende nada.

**Na mão.** O robô acha que a casa 1 vale 7 e a casa 2 vale 4. Ele vai de 2 para 1, com nota −1, $\gamma=0{,}9$ e $\alpha=0{,}05$:

1. O passo sugere $-1+0{,}9\times7=5{,}3$.
2. A surpresa é $5{,}3-4=1{,}3$.
3. O novo valor da casa 2 é $4+0{,}05\times1{,}3=4{,}065$.

Parece pouco. Repita algumas milhares de vezes.

```python
import numpy as np

GAMA = 0.9

def passo(casa, acao, rng):
    if rng.random() < 0.2:
        acao = -acao
    nova = casa + acao
    if nova == 0:
        return nova, 10, True
    if nova == 5:
        return nova, -10, True
    return nova, -1, False

exato = np.array([8.874, 5.967, 3.208, -0.490])
for tentativas in (100, 1000, 10000):
    rng = np.random.default_rng(0)
    soma = np.zeros(6)
    visitas = np.zeros(6)
    V_td = np.zeros(6)
    for _ in range(tentativas):
        casa = rng.integers(1, 5)
        historia = []
        acabou = False
        while not acabou:
            nova, nota, acabou = passo(casa, -1, rng)
            V_td[casa] += 0.05 * (nota + GAMA * V_td[nova] - V_td[casa])
            historia.append((casa, nota))
            casa = nova
        G = 0
        for casa, nota in reversed(historia):
            G = nota + GAMA * G
            soma[casa] += G
            visitas[casa] += 1
    V_mc = soma[1:5] / visitas[1:5]
    print(f"{tentativas:5}   MC {V_mc.round(2)}   TD {V_td[1:5].round(2)}")
print("exato   ", exato.round(2))
```

```text
  100   MC [ 8.81  6.44  2.93 -0.14]   TD [ 8.67  5.58  1.8  -1.41]
 1000   MC [ 8.83  5.89  3.03 -0.79]   TD [ 8.86  6.31  2.66 -0.94]
10000   MC [ 8.9   5.99  3.31 -0.43]   TD [ 9.41  6.86  3.24 -1.02]
exato     [ 8.87  5.97  3.21 -0.49]
```

Os dois rondam o valor exato. Mas olhe o TD com 10 000 tentativas: ele **não** melhorou. Com $\alpha$ fixo, cada passo novo empurra o valor para um lado, e ele fica tremendo em volta da resposta para sempre. Para sossegar, $\alpha$ precisa diminuir ao longo do treino.

| | Monte Carlo | TD |
|---|---|---|
| Quando aprende | no fim da tentativa | a cada passo |
| Usa o próprio chute no alvo? | não | sim, isso se chama *bootstrapping* |
| Defeito principal | muito ruído | herda o erro do chute |

## De valores para decisões

Saber $V$ não basta para decidir. Escolher a melhor ação com $V$ exige prever onde cada ação leva, e perdemos o modelo. A saída é aprender direto o $Q(s,a)$: uma coluna por ação, e a decisão é a maior coluna da linha.

Falta um cuidado. Se o robô fizer sempre o que parece melhor, nunca descobre se a outra ação era boa. A regra mais usada é a **ε-gulosa** (ε é a letra grega épsilon): com probabilidade $\varepsilon$ faça algo aleatório; no resto do tempo, faça o melhor que conhece. É o dilema de quem sempre pede o mesmo prato no restaurante.

Há duas formas de montar o alvo:

$$
\text{SARSA: } r+\gamma\,Q(s',a')\qquad\qquad\text{Q-learning: } r+\gamma\max_{a'}Q(s',a')
$$

O **SARSA** usa a ação $a'$ que o robô vai fazer de verdade, inclusive as aleatórias. O nome vem das letras $s,a,r,s',a'$. O **Q-learning** supõe que dali em diante ele fará sempre o melhor.

```python
def escolher(Q, casa, epsilon, rng):
    if rng.random() < epsilon:
        return rng.integers(2)
    return np.argmax(Q[casa])

def treinar(metodo, epsilon, semente):
    rng = np.random.default_rng(semente)
    Q = np.zeros((6, 2))         # coluna 0: esquerda, coluna 1: direita
    for _ in range(5000):
        casa = rng.integers(1, 5)
        acao = escolher(Q, casa, epsilon, rng)
        acabou = False
        while not acabou:
            nova, nota, acabou = passo(casa, 2 * acao - 1, rng)
            seguinte = escolher(Q, nova, epsilon, rng)
            if metodo == "SARSA":
                futuro = Q[nova, seguinte]
            else:
                futuro = Q[nova].max()
            Q[casa, acao] += 0.02 * (nota + GAMA * futuro - Q[casa, acao])
            casa, acao = nova, seguinte
    return Q

for metodo in ("SARSA", "Q-learning"):
    media = np.mean([treinar(metodo, 0.5, s) for s in range(10)], axis=0)
    print(f"{metodo:10} esquerda {media[1:5, 0].round(2)}   direita {media[1:5, 1].round(2)}")
```

```text
SARSA      esquerda [ 8.45  3.83  0.11 -3.25]   direita [ 3.27 -0.19 -3.95 -8.27]
Q-learning esquerda [ 8.98  5.92  3.01 -0.38]   direita [ 5.57  2.92 -0.33 -7.56]
```

Os dois explorando metade do tempo ($\varepsilon=0{,}5$), e olha a diferença. O Q-learning chegou perto dos valores ótimos calculados por Bellman: 8,87, 5,97, 3,21 e −0,49. O SARSA é mais pessimista, e com razão: ele mede a vida de um robô que age ao acaso metade do tempo ao lado de uma escada.

Quem aprende sobre a política que está usando, como o SARSA, é chamado de **on-policy**. Quem aprende sobre outra, como o Q-learning, é **off-policy**. Guarde os dois nomes: eles vão separar o PPO do SAC.

:::note

Quando a casa nova é um fim, a linha dela no `Q` nunca é atualizada e vale zero. É por isso que o programa não precisa tratar o término à parte. Com redes neurais esse zero não vem de graça, e será preciso escrevê-lo.

:::

## A roda que aprende sozinha

Voltamos à roda do capítulo anterior: inércia 0,02 kg·m², atrito 0,06 N·m·s/rad, uma decisão a cada 50 ms, nove torques, meta de 6 rad/s. A recompensa é a mesma, $r=-(\omega'-6)^2-0{,}05\tau^2$.

A diferença: o algoritmo **não vê** a equação. Ela só serve de simulador. A tabela tem 81 linhas, uma para cada 0,25 rad/s entre −10 e 10, e 9 colunas.

```python
b, J, h = 0.06, 0.02, 0.05
torques = np.linspace(-0.8, 0.8, 9)

def linha(velocidade):
    return int(np.clip(round((velocidade + 10) * 4), 0, 80))

def girar(velocidade, torque, atrito=b):
    a = np.exp(-atrito * h / J)
    return a * velocidade + (1 - a) * torque / atrito

def treinar_roda(semente):
    rng = np.random.default_rng(semente)
    Q = np.zeros((81, 9))
    retornos = []
    for episodio in range(3500):
        epsilon = max(0.04, 0.8 * (1 - episodio / 2500))
        velocidade = rng.uniform(-9, 9)
        total = 0
        for _ in range(50):
            i = linha(velocidade)
            if rng.random() < epsilon:
                j = rng.integers(9)
            else:
                j = np.argmax(Q[i])
            velocidade = girar(velocidade, torques[j])
            nota = -(velocidade - 6) ** 2 - 0.05 * torques[j] ** 2
            alvo = nota + 0.95 * Q[linha(velocidade)].max()
            Q[i, j] += 0.12 * (alvo - Q[i, j])
            total += nota
        retornos.append(total)
    return Q, np.array(retornos)

Q, retornos = treinar_roda(79)
print("retorno médio por bloco de 500:", retornos.reshape(7, 500).mean(axis=1).round(0))
print("células nunca tocadas:", np.sum(Q == 0), "de", Q.size)
```

```text
retorno médio por bloco de 500: [-945. -496. -307. -192. -124. -105.  -92.]
células nunca tocadas: 38 de 729
```

A nota sobe por dois motivos: a tabela melhora **e** a exploração diminui, de 80% para 4% das decisões. Não dá para separar os dois olhando só essa curva. Por isso a avaliação é feita à parte, sem exploração.

Cada episódio é cortado em 50 passos, mas a roda não "morreu". Por isso o último passo mantém o valor futuro no alvo.

O mesmo treino, agora no seu navegador. No fim, a prova dá os números da próxima seção.

<cena-3d nome="roda-que-aprende"></cena-3d>

## E contra um PI?

Dois adversários. O **PI em degraus** só pode usar os mesmos nove torques, então a briga é justa. O **PI contínuo** pode usar qualquer torque até ±0,8 N·m. E um teste surpresa: 25% mais atrito, sem treinar de novo.

```python
def rodar(controle, atrito):
    velocidade = -4.3
    registro = []
    for _ in range(100):
        registro.append(velocidade)
        velocidade = girar(velocidade, controle(velocidade), atrito)
    erro = np.array(registro[40:]) - 6
    return np.sqrt(np.mean(erro ** 2))

class PI:
    def __init__(self, degraus):
        self.soma = 0.0
        self.degraus = degraus

    def __call__(self, velocidade):
        erro = 6 - velocidade
        pedido = 0.12 * erro + self.soma
        torque = np.clip(pedido, -0.8, 0.8)
        if torque == pedido:
            self.soma += 0.5 * h * erro
        if self.degraus:
            torque = round(torque / 0.2) * 0.2
        return torque

def tabela(velocidade):
    return torques[np.argmax(Q[linha(velocidade)])]

for atrito in (0.06, 0.075):
    print(f"atrito {atrito}:  tabela {rodar(tabela, atrito):.4f}   "
          f"PI em degraus {rodar(PI(True), atrito):.4f}   "
          f"PI contínuo {rodar(PI(False), atrito):.4f}")
```

```text
atrito 0.06:  tabela 0.1406   PI em degraus 0.1409   PI contínuo 0.0003
atrito 0.075:  tabela 0.2630   PI em degraus 0.1389   PI contínuo 0.0000
```

Os números são o erro RMS, em rad/s, entre 2 e 5 s.

- **No atrito do treino, a tabela empatou com o ótimo.** Bellman, com o modelo inteiro na mão, deu os mesmos 0,1406.
- **O PI em degraus também empatou.** São 3500 episódios de treino contra dois ganhos.
- **O PI contínuo ganhou de todo mundo.** Os degraus de torque eram o verdadeiro limite, não a inteligência.
- **Com o atrito mudado, a tabela quase dobrou o erro.** Ela decorou uma roda. O PI tem a integral, que acumula o erro e descobre o torque que falta.

Moral: para manter uma roda girando, use um PI. Este exemplo serve para você ver o algoritmo por dentro, com uma resposta certa ao lado para conferir.

## A mesma roda no MuJoCo

O pacote [Projetos-77-82.zip](/midia/projetos-77-82.zip) treina a mesma tabela e a avalia numa junta giratória do [MuJoCo](/robo-real/mujoco/), com passo de 1 ms e 50 passos por decisão. O arquivo `repeticoes.py` repete com cinco sementes e quatro velocidades iniciais, 20 ensaios para cada atrito: a mediana do erro foi 0,1404 rad/s no atrito nominal e 0,2628 com 25% a mais. Não leia isso como 20 confirmações independentes: em regime, todos os ensaios caem quase na mesma oscilação.

![Roda azul com raios verdes e um dourado, ao lado de uma barra que indica o torque](/midia/t79.png)

*O raio dourado mostra o ângulo da roda, e a barra dourada, o torque escolhido pela tabela. O "79" gravado na imagem é a numeração de uma edição anterior.* [Ver a animação 3D](/midia/t79.mp4).

![Velocidade da roda no tempo: verde para o atrito nominal, dourado para 25% a mais](/midia/p79.png)

*As duas curvas sobem juntas e depois serrilham. A dourada, com mais atrito, serrilha abaixo dos 6 rad/s: esse deslocamento é o erro que a tabela não sabe corrigir.* [Ver a animação 2D](/midia/p79.mp4).

Para reproduzir, extraia o pacote, siga o `LEIA-ME.md` e, na pasta dele, rode:

```python
import numpy as np
from p79 import avaliar, treino

Q = treino()
nominal = avaliar(Q)
com_atrito = avaliar(Q, fator=1.25)
for ensaio in (nominal, com_atrito):
    erro = ensaio[40:, 1] - 6
    print(np.sqrt(np.mean(erro ** 2)).round(4))
```

```text
0.1404
0.2628
```

## Onde isso falha

- **Poucas grandezas.** A tabela explode com o número de sensores, como vimos em Bellman.
- **Nada passa de uma linha para outra.** O que o robô aprende em 5,00 rad/s não ajuda em 5,25. Uma rede neural resolve isso, e traz dores próprias.
- **Sem garantia de estabilidade.** Os testes mostram desempenho nos casos testados, e só.
- **A recompensa não é uma restrição.** Se passar de 8 rad/s quebra algo, limite no código. Não confie na nota.

## Experimento

Sorteie o atrito entre 0,05 e 0,09 no começo de cada episódio, passando-o para `girar` durante o treino. Antes de rodar, aposte: o erro com atrito 0,075 vai cair? E o do atrito nominal, vai piorar? Lembre que a tabela não recebe o atrito como informação.

<details>

<summary>O que aconteceu aqui</summary>

Com a semente 79, o erro com atrito 0,075 cai de 0,263 para 0,139. O do atrito nominal piora, de 0,141 para 0,234.

Não conte com isso sempre. Em outras quatro sementes, três deram 0,20 no nominal e 0,23 no outro, e uma ficou igual ao treino sem sorteio. A tabela não sabe qual é o atrito, então escolhe um meio-termo.

</details>

## Treino rápido

1. V(s) = 4, r = −1, γ = 0,9 e V(s′) = 10. Qual a surpresa?
2. Com α = 0, o que o robô aprende?
3. Quem usa o máximo no alvo, SARSA ou Q-learning?
4. Para que serve o ε?
5. Mudou o atrito e a tabela errou mais. O que o PI tem que ela não tem?

<details>

<summary>Respostas do treino</summary>

1. −1 + 9 − 4 = 4.
2. Nada.
3. Q-learning.
4. Para testar, às vezes, uma ação que não parece a melhor.
5. A integral, que descobre o torque que falta.

</details>

## Exercícios

**1.** A célula vale −2, a recompensa foi −0,5 e a maior célula da linha seguinte vale −1. Com $\gamma=0{,}95$ e $\alpha=0{,}12$, qual o novo valor?

<details>

<summary>Resposta 1</summary>

O alvo é $-0{,}5+0{,}95\times(-1)=-1{,}45$. A surpresa é $-1{,}45-(-2)=0{,}55$. O novo valor é $-2+0{,}12\times0{,}55=-1{,}934$.

</details>

**2.** Se o torque ficar fixo em 0,4 N·m, em que velocidade a roda estaciona com cada atrito?

<details>

<summary>Resposta 2</summary>

Parada de acelerar, $\tau=b\,\omega$, logo $\omega=\tau/b$. Com 0,06, dá 6,67 rad/s. Com 0,075, dá 5,33 rad/s. O mesmo comando passa da meta em um caso e fica devendo no outro.

</details>

**3.** Agora a meta pode ser 2, 3, 4, 5 ou 6 rad/s, e a política precisa saber qual. Quantas células a tabela terá?

<details>

<summary>Resposta 3</summary>

O estado vira o par velocidade e meta: $81\times5=405$ linhas. Com 9 ações, são 3645 células. E o treino precisa visitar todas elas. Uma alternativa mais esperta é usar o **erro** até a meta como estado, mas aí o atrito, que depende da velocidade, fica escondido.

</details>

**4.** Um robô treina com $\varepsilon=0{,}1$ perto da beira de uma mesa e, durante o treino, cada queda custa caro. SARSA ou Q-learning?

<details>

<summary>Resposta 4</summary>

SARSA. Ele inclui no valor os tropeços da exploração, então tende a andar longe da beira. O Q-learning aprende o melhor caminho para um robô que não erra, que pode passar rente à beira, e paga as quedas enquanto ainda explora.

</details>

**Próximo:** [8.5 · Redes neurais do zero](/rl/redes-neurais/)
