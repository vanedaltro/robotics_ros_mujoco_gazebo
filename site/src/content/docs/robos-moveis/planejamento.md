---
title: "3.8 · Planejamento de caminho e busca em grafos"
description: "A meta está a nordeste. O robô aponta para lá, anda, e dá de cara com a parede. Ele insiste. A parede também."
---

A meta está a nordeste. O robô aponta para lá, anda, e dá de cara com a parede. Ele insiste. A parede também.

Um planejador que só aceita chegar mais perto da meta fica preso exatamente assim, porque às vezes o caminho certo começa indo para o lado errado. Como fazer um programa aceitar o desvio e ainda provar que não existe rota mais curta?

**Antes de começar:** você precisa saber localizar um ponto no mapa ([Referenciais no plano](/robos-moveis/referenciais-no-plano/)). O resto é uma **fila de prioridade**: uma lista que sempre entrega primeiro o item de menor número, não importa a ordem em que entraram. Em Python ela já vem pronta no módulo `heapq`: `heappush` põe um item, `heappop` tira o menor.

## Primeiro truque: engordar a parede e encolher o robô

Testar se um robô inteiro cabe em cada posição dá trabalho. Então a gente troca o problema: faz o robô virar um ponto e engorda cada obstáculo pelo raio do robô. Se o robô é um disco de 0,20 m de raio e a localização erra até 0,05 m, o centro dele não pode chegar a menos de 0,25 m de nada.

O mapa que sobra, com os lugares onde o *centro* pode estar, chama-se **espaço de configuração**. Para um disco ele tem duas coordenadas. Para um chassi retangular tem três, porque o lugar proibido depende do rumo. Usar o círculo que envolve o retângulo simplifica a busca, mas pode fechar um corredor por onde o robô passaria de lado.

O nosso mapa já vem engordado. São 22 colunas por 15 linhas, com células de 0,30 m. A primeira parede sobe do chão até a linha 10. A segunda desce do teto até a linha 5. O robô sai de (1, 2) e quer chegar a (20, 12).

![A rota atravessa as duas passagens livres da grade.](/midia/t63.png)

[Vídeo 3D · Uma rota entre dois obstáculos](/midia/t63.mp4)

## A conta que dá para fazer no dedo

Antes de programar, vamos descobrir a resposta. Cada passo anda uma célula na horizontal ou na vertical.

Na horizontal, de 1 até 20, são 19 passos no mínimo. Na vertical a rota é obrigada a subir da linha 2 até a 11 para passar por cima da primeira parede (9 passos), descer até a 4 para passar por baixo da segunda (7 passos) e subir até a 12 (8 passos). Somando: 19 + 9 + 7 + 8 = 43 passos, ou 12,9 m.

Nenhuma rota pode ser menor que isso. Se o programa devolver 43, ele acertou, e a gente sabe disso sem precisar confiar nele.

## Grafo, Dijkstra e A\*

Trate cada célula livre como um **nó** e cada passo permitido como uma **aresta** de custo 1. Isso é um grafo, e achar rota virou achar o caminho de menor custo entre dois nós.

O algoritmo de **Dijkstra** resolve com uma fila de prioridade: abre sempre o nó mais barato que ainda não foi tratado. Funciona, só que ele se espalha para todos os lados, como água no chão. Procura até no canto oposto à meta.

O **A\*** dá um palpite para essa água. A prioridade de uma célula $n$ passa a ser

$$
f(n)=g(n)+h(n)
$$

onde $g(n)$ é o custo já gasto para chegar em $n$ e $h(n)$ é uma previsão do que falta, a **heurística**. Aqui a previsão é a distância até a meta como se não houvesse parede:

$$
h(n)=|20-\text{coluna}|+|12-\text{linha}|
$$

Na partida, $h=19+10=29$. O custo real é 43. A previsão errou, mas errou para menos, e é isso que importa.

### Por que ele não erra o caminho?

O A\* só garante o ótimo se a previsão for **otimista**: nunca pode dizer que falta mais do que realmente falta. O argumento é curto. Quando a meta sai da fila com custo 43, todo mundo que continua na fila tem $f\ge 43$. Como $h$ nunca exagera, qualquer rota que passe por essas células custa pelo menos 43. Logo, não adianta continuar procurando.

A nossa previsão tem uma propriedade um pouco mais forte, a **consistência**: um passo custa 1 e muda a previsão em no máximo 1, então

$$
h(n)\le 1+h(\text{vizinho})
$$

Com isso $f$ nunca diminui ao longo de um caminho, e cada célula é tratada uma vez só. Se você fizer $h=0$, a previsão some e o A\* vira Dijkstra.

## O código inteiro

Só biblioteca padrão. Repare em `veio_de`: cada célula guarda de onde veio, e no final a gente refaz a rota de trás para frente.

```python
import heapq

COLUNAS, LINHAS = 22, 15
PARTIDA, META = (1, 2), (20, 12)

def livre(celula):
    coluna, linha = celula
    dentro = 0 <= coluna < COLUNAS and 0 <= linha < LINHAS
    parede_1 = 6 <= coluna <= 8 and linha <= 10
    parede_2 = 13 <= coluna <= 15 and linha >= 5
    return dentro and not parede_1 and not parede_2

def previsao(celula):
    """Distância até a meta se não houvesse parede nenhuma."""
    return abs(META[0] - celula[0]) + abs(META[1] - celula[1])

def vizinhos(celula):
    coluna, linha = celula
    for passo_c, passo_l in ((0, 1), (1, 0), (-1, 0), (0, -1)):
        candidata = (coluna + passo_c, linha + passo_l)
        if livre(candidata):
            yield candidata

def buscar(heuristica):
    custo = {PARTIDA: 0}
    veio_de = {}
    fila = [(heuristica(PARTIDA), 0, PARTIDA)]
    abertas = 0
    while fila:
        _, custo_na_fila, atual = heapq.heappop(fila)
        if custo_na_fila > custo[atual]:
            continue                      # entrada velha: já achamos melhor
        abertas += 1
        if atual == META:
            break
        for proxima in vizinhos(atual):
            novo_custo = custo[atual] + 1
            if novo_custo < custo.get(proxima, float("inf")):
                custo[proxima] = novo_custo
                veio_de[proxima] = atual
                prioridade = novo_custo + heuristica(proxima)
                heapq.heappush(fila, (prioridade, novo_custo, proxima))
    caminho = [META]
    while caminho[-1] != PARTIDA:
        caminho.append(veio_de[caminho[-1]])
    return caminho[::-1], abertas

def desenhar(caminho):
    for linha in reversed(range(LINHAS)):
        texto = ""
        for coluna in range(COLUNAS):
            celula = (coluna, linha)
            if celula == PARTIDA:
                texto += "P"
            elif celula == META:
                texto += "M"
            elif celula in caminho:
                texto += "*"
            else:
                texto += "." if livre(celula) else "#"
        print(texto)

rota, abertas_a_estrela = buscar(previsao)
rota_dijkstra, abertas_dijkstra = buscar(lambda celula: 0)
desenhar(rota)
print("passos:", len(rota) - 1, " comprimento:", round(0.30 * (len(rota) - 1), 2), "m")
print("células abertas: A* =", abertas_a_estrela, " Dijkstra =", abertas_dijkstra)
assert len(rota) == len(rota_dijkstra)
```

```
.............###......
.............###......
.............###****M.
.************###*.....
.*....###...*###*.....
.*....###...*###*.....
.*....###...*###*.....
.*....###...*###*.....
.*....###...*###*.....
.*....###...*###*.....
.*....###...*****.....
.*....###.............
.P....###.............
......###.............
......###.............
passos: 43  comprimento: 12.9 m
células abertas: A* = 194  Dijkstra = 260
```

Quarenta e três, como no dedo. E o ganho do A\*? 194 células abertas contra 260. Ajudou, mas não foi milagre.

Mude o mapa e veja a busca refazer a conta:

<cena-3d nome="a-estrela"></cena-3d>

Parte da culpa é dos empates. Numa grade, dezenas de células têm o mesmo $f$, e a nossa fila abre primeiro as que andaram menos. Troque isso guardando `-novo_custo` na fila (e desfazendo o sinal ao ler): entre empatadas, sai na frente quem já andou mais. Neste mapa o número cai para 159. Sem parede nenhuma, cai de 220 para 30, contra 323 do Dijkstra. Um sinal de menos, sete vezes menos trabalho.

![Índices horizontal e vertical do centro da célula ao longo do caminho.](/midia/p63.png)

[Vídeo 2D · Uma rota entre dois obstáculos](/midia/p63.mp4)

**Experimento.** Abra um buraco na primeira parede: faça `parede_1` valer só quando `linha != 3`. Antes de rodar, refaça a conta no dedo. Deve dar 29 passos, exatamente a previsão otimista da partida, porque agora nenhum desvio é desperdiçado.

## Da rota ao movimento: quando estar onde

A rota diz por onde passar, não quando. E um robô não sai de 0 para 0,6 m/s em tempo nenhum. Precisamos de uma função do tempo que comece e termine parada, sem tranco.

Chame de $T$ a duração do trecho (s), de $d$ o comprimento (m) e de $s=t/T$ a fração do tempo que passou. Queremos seis coisas: posição, velocidade e aceleração certas no começo e no fim. Seis condições pedem um polinômio com seis coeficientes, ou seja, de grau cinco:

$$
p(s)=c_0+c_1s+c_2s^2+c_3s^3+c_4s^4+c_5s^5
$$

No início, posição, velocidade e aceleração nulas matam $c_0$, $c_1$ e $c_2$. No fim, em $s=1$, queremos avanço 1, velocidade 0 e aceleração 0:

$$
\begin{aligned}
c_3+c_4+c_5&=1\\
3c_3+4c_4+5c_5&=0\\
6c_3+12c_4+20c_5&=0
\end{aligned}
$$

A solução é $c_3=10$, $c_4=-15$, $c_5=6$. Confira somando: 10 − 15 + 6 = 1. A posição e a velocidade ficam

$$
p=p_0+d\,(10s^3-15s^4+6s^5),\qquad \dot p=\frac{30\,d}{T}\,s^2(1-s)^2
$$

O pico da velocidade acontece no meio, em $s=1/2$, e vale $1{,}875\,d/T$. Quase o dobro da velocidade média. É o preço de sair e chegar com educação.

```python
import numpy as np

def trecho_quintico(inicio, fim, duracao, t):
    s = np.clip(t / duracao, 0, 1)
    avanco = 10 * s**3 - 15 * s**4 + 6 * s**5
    return inicio + (fim - inicio) * avanco

t = np.linspace(0, 3.75, 376)
posicao = trecho_quintico(0.0, 1.2, 3.75, t)
velocidade = np.gradient(posicao, t)
aceleracao = np.gradient(velocidade, t)
print("pico de velocidade:", velocidade.max().round(3), "m/s")
print("pico de aceleração:", abs(aceleracao).max().round(3), "m/s²")
```

```
pico de velocidade: 0.6 m/s
pico de aceleração: 0.493 m/s²
```

Mais formas de suavizar um percurso estão em [Trajetórias suaves](/bracos/trajetorias/).

## Onde isso falha

A grade mente sobre o robô. A rota tem quinas de 90°, e isso só serve para quem para e gira no lugar, como a [base diferencial](/robos-moveis/base-diferencial/). Um carro precisa de arcos com raio mínimo. Para ele existem as curvas de **Dubins** (só para frente) e de **Reeds–Shepp** (com ré).

A grade também explode com a dimensão. Um braço de seis juntas com 100 divisões por junta teria um trilhão de células. Aí a saída é sortear pontos em vez de visitar todos: a **RRT** (árvore aleatória de exploração rápida) cresce ramos na direção de pontos sorteados, e a **RRT\*** refaz ligações para ir encurtando a rota. A RRT, você escreve no [capítulo do MoveIt](/visao/moveit/).

O pacote [Projetos-61-70.zip](/midia/projetos-61-70.zip) traz esta mesma busca em `p63.py` e os fontes das animações. Os números dos arquivos seguem uma edição anterior do livro.

## Treino rápido

1. Robô de 0,20 m de raio, localização com erro de 0,05 m. Quanto engordar a parede?
2. Sem diagonal, qual a previsão otimista de (2, 3) até (7, 1)?
3. Uma célula custou 10 e faltam 6 pela previsão. Quanto vale f?
4. Você fez h = 0. Que algoritmo sobrou?
5. Lei quíntica, 1 m em 2 s. Qual o pico de velocidade?

<details>

<summary>Respostas do treino</summary>

1. 0,25 m.
2. 5 + 2 = 7 passos.
3. 16.
4. O de Dijkstra.
5. 1,875/2 = 0,94 m/s.

</details>

## Exercícios

**1.** Um robô disco tem raio 0,18 m e a localização erra até 0,07 m. Quanto você engorda cada obstáculo?

<details>

<summary>Resposta 1</summary>

0,18 + 0,07 = 0,25 m. O centro do robô não pode chegar a 0,25 m ou menos da parede original.

</details>

**2.** Qual é o menor tempo para a lei quíntica percorrer 1,2 m com velocidade máxima de 0,6 m/s?

<details>

<summary>Resposta 2</summary>

O pico é 1,875 d/T. Então T ≥ 1,875 × 1,2 / 0,6 = 3,75 s. Foi o valor usado no código, e o pico deu 0,600 m/s. A aceleração, 0,493 m/s², tem de ser conferida à parte: respeitar a velocidade não garante nada sobre ela.

</details>

**3.** Permita passos na diagonal, com custo √2. A previsão atual continua otimista?

<details>

<summary>Resposta 3</summary>

Não. Para um deslocamento (1, 1) ela prevê 2, mas o custo real é √2 ≈ 1,41. Ela exagera, e o A\* perde a garantia. Troque por √2 vezes o menor deslocamento mais a diferença entre o maior e o menor. Para (1, 1) dá √2. Para (5, 2) dá 2√2 + 3 ≈ 5,83.

</details>

**4.** Multiplique a previsão por 3 e rode. O que você espera que aconteça com o número de células abertas e com a garantia de rota ótima?

<details>

<summary>Resposta 4</summary>

A busca fica mais gulosa: abre 148 células em vez de 194. A rota continua com 43 passos, mas isso foi sorte deste mapa. A previsão agora exagera, então a garantia acabou. Só sabemos que 43 é ótimo porque fizemos a conta à mão antes.

</details>

**Próximo:** [4.1 · Elos e juntas: do que todo robô é feito](/bracos/elos-e-juntas/)
