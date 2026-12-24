---
title: "8.14 · R180 · Uma rede para rodas e pernas"
description: "Até aqui o R180 atravessou lombadas com as pernas duras, como quem desce escada de bota de esqui. E o controle virou uma colcha: um LQR para o equilíbrio, um PD para…"
---

Até aqui o R180 atravessou lombadas com as pernas duras, como quem desce escada de bota de esqui. E o controle virou uma colcha: um LQR para o equilíbrio, um PD para o rumo, uma tabela para a altura, uma redezinha por cima. Dá para trocar tudo por **uma** rede que mande nas duas rodas e nas duas pernas, e ainda obedeça quando eu digo onde ficar?

Tudo aqui é no MuJoCo, fora os dois programas curtos em NumPy. Nenhum robô real foi testado.

**Antes de começar:** [R180 · Rampas, lombadas e empurrões](/rl/terrenos/), [Pernas articuladas e quatro barras](/r180/pernas/) e [PPO por dentro](/rl/ppo/).

## Como se dá uma ordem a uma rede?

Uma rede treinada para ficar no ponto zero fica no ponto zero. Você pode gritar "vai para a cozinha", e ela nem sabe que existe um pedido. O remédio é colocar o pedido **na entrada**, junto dos sensores, e sortear pedidos diferentes no treino. O nome é política condicionada.

![Sem ver o pedido, ela para no meio; vendo, vai até ele](/midia/r180-ver-o-pedido.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Mova a bandeira e veja quem obedece:

<cena-3d nome="pedido-na-entrada"></cena-3d>

**Na mão.** O carrinho está no zero e o pedido é 0,8 m. A rede que vê o pedido soma $-4\times0+4\times0{,}8=3{,}2$ e empurra para a frente com quase toda a força. Quando ele chega em 0,8, a soma dá $-3{,}2+3{,}2=0$ e ele para. A que não vê calcula só $-2\times0=0$. Para ela, já chegou.

O programa abaixo acha esses pesos sozinho. A "rede" aqui tem três pesos e aprende sorteando candidatos e guardando os melhores, a [entropia cruzada do 8.1](/rl/do-controle-ao-aprendizado/). Não é PPO, mas o princípio do pedido é o mesmo:

```python
import numpy as np

DT, PASSOS = 0.05, 160

def simular(pesos, pedidos):
    """Um carrinho por linha. A 'rede' tem três pesos: posição, pedido e velocidade."""
    x = np.zeros(len(pedidos))
    v = np.zeros(len(pedidos))
    erro = 0.0
    for _ in range(PASSOS):
        forca = np.tanh(pesos[0] * x + pesos[1] * pedidos + pesos[2] * v)
        v = v + forca * DT
        x = x + v * DT
        erro += np.mean((x - pedidos)**2) + 0.01 * np.mean(forca**2)
    return x, erro / PASSOS

def treinar(pedidos, usar, semente=0):
    """Sorteia pesos, guarda os dez melhores e repete em volta deles."""
    rng = np.random.default_rng(semente)
    centro, largura = np.zeros(3), np.full(3, 2.0)
    for _ in range(40):
        tentativas = (centro + largura * rng.standard_normal((60, 3))) * usar
        custos = [simular(p, pedidos)[1] for p in tentativas]
        melhores = tentativas[np.argsort(custos)[:10]]
        centro, largura = melhores.mean(0), melhores.std(0) + 0.02
    return centro

pedidos = np.random.default_rng(1).uniform(-1, 1, 24)
cega = treinar(pedidos, usar=(1, 0, 1))
informada = treinar(pedidos, usar=(1, 1, 1))
print("pesos (posição, pedido, velocidade):", informada.round(2))
prova = np.array([0.8, -0.6, 0.2])
print("pedidos          ", prova)
print("sem ver o pedido ", simular(cega, prova)[0].round(2))
print("vendo o pedido   ", simular(informada, prova)[0].round(2))

for gama in (0.95, 0.99, 0.995):
    decisoes = 1 / (1 - gama)
    print(f"gama {gama}: olha cerca de {decisoes:.0f} decisões à frente, {0.008 * decisoes:.2f} s no R180")
```

Saída:

```text
pesos (posição, pedido, velocidade): [-4.12  4.08 -2.42]
pedidos           [ 0.8 -0.6  0.2]
sem ver o pedido  [0. 0. 0.]
vendo o pedido    [ 0.79 -0.6   0.2 ]
gama 0.95: olha cerca de 20 decisões à frente, 0.16 s no R180
gama 0.99: olha cerca de 100 decisões à frente, 0.80 s no R180
gama 0.995: olha cerca de 200 decisões à frente, 1.60 s no R180
```

As três últimas linhas são outra conta, sobre $\gamma$, o [desconto](/rl/mdp-e-retorno/) do PPO. Uma recompensa daqui a $1/(1-\gamma)$ decisões já vale só um terço, e é até ali que a rede enxerga de verdade. Com 0,99 e uma decisão a cada 8 ms, são 0,8 s. É pouco para quem precisa atravessar a sala, e muito para quem precisa não cair.

Olhe os pesos: −4,12 na posição e +4,08 no pedido. Ela descobriu sozinha que o que importa é a **diferença** entre os dois. Reinventou o erro, como todo mundo que faz controle. No R180 eu já entrego o erro pronto, visto do robô: quanto falta para a frente, para o lado e de rumo.

**Mude e preveja:** peça 3,0 na prova, bem fora da faixa de treino. Ela chega? (Chega, a 2,98. Com só três pesos, a regra que ela achou vale longe também. Com uma rede grande, não conte com isso.)

## Quatro números para quatro motores

| Entra, nas três últimas leituras | Sai |
| --- | --- |
| inclinações e taxas (IMU), velocidade das rodas | torque comum: andar e equilibrar |
| quanto falta à frente, ao lado e de rumo | torque oposto: girar |
| velocidade, giro e altura pedidos | servos juntos: subir e descer |
| duas ações de torque anteriores e os dois ângulos já suavizados dos servos | servos em oposição: inclinar de lado |

A segunda coluna é o truque do capítulo. Em vez de mandar em cada motor, a rede manda em **somas e diferenças**. Um torque comum de 3 e um oposto de 1 viram 4 em uma roda e 2 na outra: ele anda e vira. Com os servos é igual: juntos, o corpo sobe; em oposição, ele inclina de lado. É a mesma ideia da mistura do [quadrotor](/fisica/quadrotor-por-etapas/).

São 16 números por leitura, 48 no total. Da primeira à última leitura passam 16 ms. A rede tem duas camadas de 128 e decide 125 vezes por segundo. Ela não recebe a posição verdadeira, nem o ângulo real do servo, nem os defeitos do robô sorteado. Aqui não há LQR embaixo: se errar, cai.

Cada tentativa mistura parar, andar, girar, fazer curva e mudar de altura:

![Três pedidos sorteados: caminho, rumo e comprimento da perna](/midia/r180-exemplos-de-pedido.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

### Quanto dar de nota?

Várias tarefas, uma nota só. Se eu descontar demais, volta o problema da rede que prefere cair. Se descontar só longe do ponto, ela estaciona a 20 cm, satisfeita. A nota do R180 tem uma parte que morde perto do ponto e outra que cresce longe:

```python
import numpy as np

curso, bitola = 13.2, 121.0                        # mm: quanto uma perna encurta em relação à outra
print(f"piso de lado que as pernas compensam: {np.degrees(np.arctan(curso / bitola)):.1f}°")

def satura(erro, escala=0.02):
    return erro**2 / (erro**2 + escala**2)

def recompensa(longe, rumo, altura, vivo=True):
    """Só os termos principais. longe em m, rumo em graus, altura em mm de erro."""
    if not vivo:
        return -50.0
    nota = 1.0
    nota -= 0.15 * satura(longe) + 0.20 * min(longe / 0.40, 1)
    nota -= 0.12 * satura(rumo, 6.0)
    nota -= 0.05 * satura(altura, 2.0) + 0.10 * min(altura / 12, 1)
    return nota

for longe in (0.00, 0.02, 0.10, 0.20, 0.40):
    print(f"a {100 * longe:3.0f} cm do ponto: {recompensa(longe, 0, 0):.3f} por decisão")
print(f"tudo errado, mas em pé: {recompensa(9, 999, 999):.2f}   caído: {recompensa(0, 0, 0, vivo=False):.0f}")
```

Saída:

```text
piso de lado que as pernas compensam: 6.2°
a   0 cm do ponto: 1.000 por decisão
a   2 cm do ponto: 0.915 por decisão
a  10 cm do ponto: 0.806 por decisão
a  20 cm do ponto: 0.751 por decisão
a  40 cm do ponto: 0.650 por decisão
tudo errado, mas em pé: 0.38   caído: -50
```

Por pior que esteja, ficar em pé rende. (A nota completa tem mais descontos, e a soma deles vai até 0,96.) Os 6,2° da primeira linha voltam quando as pernas entrarem em cena.

## O tremor que quase matou o treino

O PPO aprende somando ruído às próprias ações: tenta um pouco diferente e vê no que dá. Nas rodas, tudo bem. Nos servos, um ângulo novo a cada 8 ms sacode o robô inteiro. Com muito ruído ele se perdia. Com pouco, a rede nunca descobria para que servem as pernas.

A solução não foi de inteligência artificial, foi de oficina: passar o pedido do servo por uma suavização de 0,1 s. A cada decisão de 8 ms, o servo anda só 8% do que falta. Um tranco para cima e outro para baixo quase se cancelam, e um pedido que insiste passa inteiro. O tremor vira um movimento lento, que ensina. Com a rede já treinada:

| Ruído | Retorno | Perdas |
| --- | --- | --- |
| nenhum | 812 | 0 de 12 |
| nas rodas | 788 | 0 de 12 |
| nos servos, com suavização | 799 | 0 de 12 |
| nos servos, sem suavização | **41** | **12 de 12** |

Foi a linha de código mais barata do projeto.

![Três treinos de 3 milhões de decisões](/midia/r180-curvas-rede-unica.png)

_O máximo possível é 1000. Leonardo Araujo dos Santos, CC BY 4.0._

![O mesmo pedido em quatro momentos do treino](/midia/r180-treino-rede-unica.gif)

_O disco laranja é o ponto pedido; o traço, o rumo. Leonardo Araujo dos Santos, CC BY 4.0._

O ambiente está em `sim/body_env.py`.

## Ela obedece?

Quatro paradas em quadrado, com 40 cm de lado, mudando de altura no caminho:

![O passeio em quadrado](/midia/r180-passeio-em-quadrado.gif)

_A distância média foi 19 mm, e 15 mm com o controle clássico. Leonardo Araujo dos Santos, CC BY 4.0._

Uma versão anterior me enganou direitinho. O erro médio de altura era 2,7 mm, uma beleza! Só que ela ficava sempre em 80 mm, **qualquer** que fosse o pedido. Como a perna inteira só varia uns 13 mm, ignorar a ordem já dava uma média bonita. Desde então, testo cada altura separada:

![Altura pedida e altura feita](/midia/r180-altura-pedida-e-feita.png)

_Na legenda da figura, corpo 0, 1 e 2 são as três sementes da rede. Leonardo Araujo dos Santos, CC BY 4.0._

Na prova de 100 robôs simulados, sorteados, em piso plano, contra o clássico: um LQR com ganhos que mudam com a altura. O **suave** persegue o ponto com calma. O **ajustado** foi afinado para perseguir com mais força.

Atenção à palavra: aqui **perda** é robô perdido, que caiu ou ficou longe demais do pedido, como em [Qual controlador escolher](/r180/comparacao/). Não é a perda que a rede minimiza no treino.

| | Perdas | Posição | Rumo | Perdas com sorteio 50% mais largo |
| --- | --- | --- | --- | --- |
| clássico suave | 3% | 61,2 mm | 3,4° | **11%** |
| clássico ajustado | 0% | **31,6 mm** | 2,2° | 21% |
| rede, três sementes | 0 / 0 / 1% | 47,5 / 56,6 / 49,8 mm | **0,5 / 0,3 / 0,4°** | 27 / 20 / 28% |

Uma rede só dá conta do robô inteiro, o que já é notícia boa. A ruim: ela não é a melhor em posição. O rumo dela tem um desconto: o sensor de rumo simulado não deriva. E repare no clássico suave. Se eu tivesse comparado só com ele, teria anunciado a vitória da rede. Afine o rival antes de comemorar.

## Finalmente, as pernas trabalham

Em piso inclinado para o lado, encolher uma perna e esticar a outra deixa o corpo reto. Experimente até onde vai:

<cena-3d nome="r180-pernas-nivelam"></cena-3d>

O limite é geometria: com 13,2 mm de curso e 121 mm entre as rodas, arctan(13,2/121) = 6,2°. E só na altura do meio. Quem está todo agachado ou todo esticado não tem mais curso para nivelar, e quem gasta o curso nivelando não tem mais altura para ajustar.

No lado clássico, a mesma ideia é uma integral que move uma perna contra a outra: é o "clássico que nivela" da tabela abaixo. A rede continuou o treino nos terrenos. Três em cada oito robôs seguiram no piso plano, para ela não esquecer o que já sabia. Funcionou: no plano, continuou sem perdas.

![Piso inclinado 6°: clássico e rede](/midia/r180-piso-inclinado.gif)

_O corpo fica a 6,1° de lado com o clássico e a 0,1° com a rede. Leonardo Araujo dos Santos, CC BY 4.0._

![O que cada servo faz num piso desigual](/midia/r180-servos-em-oposicao.png)

_Um sobe quando o outro desce. Leonardo Araujo dos Santos, CC BY 4.0._

| 50 cenas por terreno | Perdas na rampa | Lombada | Empurrão de lado | Corpo de lado no piso inclinado |
| --- | --- | --- | --- | --- |
| clássico | 2% | 18% | **12%** | 3,6° |
| clássico que nivela | 2% | 20% | 12% | 0,9° |
| rede só do piso plano | 10% | 28% | 34% | 2,4° |
| rede dos terrenos, três sementes | 2 / 2 / 2% | 12 / 14 / 6% | 30 / 24 / 28% | 0,8° (primeira) |

Treinar nos terrenos ajudou: na rampa a rede foi de 10 para 2% de perdas. Na lombada ela marca menos que o clássico, mas 6 contra 9 robôs em 50 pode ser sorte. E o "clássico que nivela" faz quase a mesma coisa no piso inclinado com **uma linha** de integral. Conte isso ao seu chefe antes de comprar uma placa de vídeo.

![A rede nos quatro desafios, a 80% do máximo](/midia/r180-rede-nos-terrenos.gif)

_No empurrão de lado, ela cai. Leonardo Araujo dos Santos, CC BY 4.0._

## Onde isso falha

No empurrão lateral, e feio: 24 a 30% de perdas contra 12%. E atenção, essa rede **treinou** com empurrões laterais. Do jeito que foi feito, não bastou. Meu palpite é tempo: o tranco dura 0,1 s, e o servo suavizado leva mais ou menos isso para reagir. Errei: quando testei em separado, a culpa era de uma roda que patinava e mentia a velocidade. A história está no [8.16](/rl/acelerometro-e-professor/).

Sobrou também a posição. A rede vê que está a 5 cm do ponto, decisão após decisão, e não se incomoda. Parece alguém sem memória. E é exatamente isso.

## Treino rápido

1. Quantos números entram na rede, e quantos saem?
2. O torque comum é 2 mN·m e o oposto é 2 mN·m. O que cada roda faz?
3. O piso inclina 4° para o lado. As pernas dão conta? Que diferença de comprimento precisam?
4. A rede tira 0,38 por decisão fazendo tudo errado em pé. Por que essa nota não pode ser negativa?
5. Com o pedido fora da entrada, onde a rede estaciona?

<details>
<summary>Respostas do treino</summary>

1. Entram 48, que são 16 em cada uma das três leituras. Saem 4
2. Uma recebe 4 e a outra, 0. O robô gira em torno da roda parada
3. Dão. $121\times\tan4^\circ=8{,}5$ mm, menos que os 13,2 do curso
4. Porque cair logo encerraria o sofrimento, e a rede aprenderia a cair. Em pé tem de valer mais que no chão
5. No meio dos pedidos do treino. É o lugar que erra menos, em média, para quem não sabe o que foi pedido

</details>

## Exercícios

**1.** O piso está inclinado 10° para o lado. Quanto sobra de inclinação no corpo, no melhor caso?

<details>
<summary>Resposta 1</summary>

Cerca de 10 − 6,2 = 3,8°. As pernas já estão no fim do curso.

</details>

**2.** Os pedidos de altura vão de 74 a 86 mm, sorteados por igual. Uma rede fica sempre em 80. Qual o erro médio dela?

<details>
<summary>Resposta 2</summary>

O erro vai de 0 a 6 mm, por igual, e a média é 3 mm. Parece precisão. É desobediência.

</details>

**3.** Quanto vale uma decisão a 5 cm do ponto, com rumo e altura certos?

<details>
<summary>Resposta 3</summary>

Satura(0,05) = 0,0025/0,0029 = 0,862. A nota é 1 − 0,15 × 0,862 − 0,20 × 0,125 = 0,846. A rede perde só 15% por ficar ali. Dá para entender a preguiça.

</details>

**4.** Se a rede decidisse a 250 Hz com γ = 0,99, quantos segundos ela enxergaria?

<details>
<summary>Resposta 4</summary>

Cem decisões de 4 ms: 0,4 s, metade de antes. Mudar o ritmo sem mudar γ encurta a visão.

</details>

**Próximo:** [R180 · Memória, currículo e professor](/rl/memoria-e-curriculo/)
