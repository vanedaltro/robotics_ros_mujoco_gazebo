---
title: "7.11 · Qual controlador escolher"
description: "Já temos PID em cascata, LQR, MPC linear e MPC não linear. Cada um venceu no próprio capítulo, com o robô e o teste que lhe convinham. Isso não é comparação, é…"
---

Já temos PID em cascata, LQR, MPC linear e MPC não linear. Cada um venceu no próprio capítulo, com o robô e o teste que lhe convinham. Isso não é comparação, é propaganda. Então botei todos para fazer a mesma prova, e o favorito mudou no meio do caminho. Qual deles você põe no robô?

**Antes de começar:** [Parar de derivar: PI de velocidade](/r180/pi-de-velocidade/), [MPC linear e não linear no R180](/r180/mpc-no-r180/), [Pernas articuladas e quatro barras](/r180/pernas/) e [Estatística: melhorou ou foi sorte?](/matematica/estatistica/).

## O que é uma prova justa?

Pense numa corrida em que cada corredor escolhe a própria pista e o próprio cronômetro. Todo mundo ganha! Para evitar isso:

- **mesmos robôs.** Sorteei 100, com massa, centro de massa, atrito, atraso, servo, ruído e empurrões diferentes. Os 100 são iguais para todos;
- **ninguém conhece o sorteio.** Os controles usam os números do robô do projeto;
- **ajuste antes, prova depois.** Cada controle foi afinado em 40 robôs de validação, que não aparecem na prova;
- **mesma tarefa.** Oito segundos andando, girando, fazendo curva e mudando de altura.

Entram seis competidores. Dois usam redes treinadas, que só aparecem na Parte 8: "LQR + PPO" soma uma correção aprendida ao LQR, e "rede única" decide tudo sozinha. Por enquanto, trate as duas como caixas fechadas. O filtro de Kalman não compete, porque estima e não controla.

Tudo isto é simulação, e o ajuste não foi perfeitamente igual: o PID teve 144 combinações testadas, e LQR e MPC, 30 cada. Além disso, o melhor PID ficou na borda da grade. Talvez exista um melhor logo ali fora.

## No piso plano, quase todo mundo passa

"Perda" é cair ou ficar a mais de 40 cm do ponto pedido.

| Controle | Perdas | Posição média | Posição no fim | Rumo | Vibração |
| --- | --- | --- | --- | --- | --- |
| PID | 0% | 27,6 mm | **14,4 mm** | 1,7° | **0,6 mN·m** |
| LQR | 0% | 31,6 mm | 26,8 mm | 2,2° | 1,3 mN·m |
| MPC linear | 1% | **23,7 mm** | 19,3 mm | 1,8° | 1,8 mN·m |
| MPC não linear | 0% | 30,8 mm | 24,6 mm | 2,2° | 1,4 mN·m |
| LQR + PPO | 0% | 28,8 mm | 23,6 mm | 1,7° | 1,5 mN·m |
| rede única | 0% | 47,5 mm | 47,9 mm | **0,5°** | 1,1 mN·m |

O MPC linear é o mais preciso no caminho. O PID termina mais perto do ponto, porque soma o erro e não esquece. O LQR parece sem graça. Se a prova parasse aqui, a resposta seria "use MPC".

A rede ganha no rumo, mas com vento a favor: o sensor de rumo simulado tem ruído e nenhuma deriva. Um giroscópio barato deriva.

![O mesmo empurrão de 1,8 N nos seis controles](/midia/r180-seis-controles.gif)

_Todos seguram. O PID se afasta mais, 228 mm, contra 136 a 148 mm dos outros. Leonardo Araujo dos Santos, CC BY 4.0._

## E se o robô não for bem como eu pensei?

Ele não vai ser. Repeti a prova com os sorteios 50% mais largos: massa mais errada, mais atraso, empurrão mais forte. Olhe as perdas em 100 robôs:

| PID | LQR | MPC linear | MPC não linear | LQR + PPO | rede única |
| --- | --- | --- | --- | --- | --- |
| 48 | **21** | 46 | 29 | 38 | 27 |

Virou de cabeça para baixo! Os dois mais precisos perdem quase metade dos robôs, e o sem graça é quem mais fica em pé. Afinar até o osso para um robô conhecido consome a folga que protegeria você de um desconhecido.

### Isso é diferença ou sorte?

Se eu sorteasse outros 100 robôs, os números mudariam. Quanto? Jogue uma moeda honesta 100 vezes e veja que raramente dá 50 exatos. Você já viu a conta em [Estatística](/matematica/estatistica/): para uma chance p medida em n ensaios, o tamanho típico do erro é

$$
\sqrt{\frac{p(1-p)}{n}} .
$$

**À mão:** no LQR, p = 0,21 e n = 100. Fica √(0,21 × 0,79/100) = 0,041. Duas vezes isso dá uns 8 pontos para cada lado, de 13% a 29%. Para o PID, √(0,48 × 0,52/100) = 0,050, de 38% a 58%. As faixas nem se tocam.

O código usa a faixa de Wilson, um pouco melhor que essa conta quando p está perto de 0 ou 1. O teste de Fisher responde outra pergunta: se os dois controles fossem iguais, qual a chance de ver uma diferença ao menos tão grande? Chance pequena, desconfie da igualdade.

```python
from math import sqrt
from scipy.stats import fisher_exact

def faixa95(quedas, total):
    """Intervalo de Wilson: valores da chance real compatíveis com o que vimos."""
    z = 1.96
    p = quedas / total
    centro = (p + z**2 / (2 * total)) / (1 + z**2 / total)
    meia = z * sqrt(p * (1 - p) / total + z**2 / (4 * total**2)) / (1 + z**2 / total)
    return 100 * (centro - meia), 100 * (centro + meia)

fora_da_faixa = {"PID": 48, "LQR": 21, "MPC linear": 46, "MPC não linear": 29, "LQR + PPO": 38, "rede única": 27}
for nome, quedas in fora_da_faixa.items():
    baixo, alto = faixa95(quedas, 100)
    contra_lqr = fisher_exact([[quedas, 100 - quedas], [21, 79]])[1]
    p = "menor que 0,001" if contra_lqr < 0.001 else f"{contra_lqr:.3f}"
    print(f"{nome:15} {quedas:2d} de 100   entre {baixo:4.1f}% e {alto:4.1f}%   p contra o LQR: {p}")
```

Saída:

```text
PID             48 de 100   entre 38.5% e 57.7%   p contra o LQR: menor que 0,001
LQR             21 de 100   entre 14.2% e 30.0%   p contra o LQR: 1.000
MPC linear      46 de 100   entre 36.6% e 55.7%   p contra o LQR: menor que 0,001
MPC não linear  29 de 100   entre 21.0% e 38.5%   p contra o LQR: 0.253
LQR + PPO       38 de 100   entre 29.1% e 47.8%   p contra o LQR: 0.013
rede única      27 de 100   entre 19.3% e 36.4%   p contra o LQR: 0.408
```

PID e MPC linear perdem do LQR, sem muita dúvida. O LQR + PPO, com p = 0,013, também parece pior, mas isso vale para a semente mostrada: das outras duas, uma repete os 38 e a outra perde 31, e aí a diferença some na sorte. Já o MPC não linear e a rede podem estar empatados com ele: 29 contra 21 cabe na sorte. E um aviso para quem adora p-valor: como os mesmos 100 robôs serviram a todos, um teste que compara robô a robô seria mais fino que o de Fisher.

Sorteie outros cem robôs e veja o placar mudar. A cena usa as perdas da tabela como se fossem a chance verdadeira de cada controle:

<cena-3d nome="outros-cem-robos"></cena-3d>

**Mude e preveja:** se fossem 1000 robôs e o PID perdesse 480, a taxa seria a mesma. E a largura da faixa? Chute, depois rode `faixa95(480, 1000)`.

<details>

<summary>O que aconteceu aqui</summary>

Fica três vezes mais estreita: de 38,5–57,7% para 44,9–51,1%. Com dez vezes mais robôs, a largura cai por $\sqrt{10}\approx3{,}2$. Certeza custa caro.

</details>

## Saímos do piso plano

Subir rampa, passar em lombada e levar um tranco de lado, com 50 cenas de cada. Cada robô vale 2 pontos:

| Perdas, % | Rampa | Lombada | Empurrão de lado |
| --- | --- | --- | --- |
| PID | 34 | 42 | 10 |
| LQR | **2** | **18** | 12 |
| MPC linear | 6 | 26 | 16 |
| MPC não linear | 4 | 20 | 16 |
| LQR + PPO | 4 | 28 | 24 |
| rede única | 10 | 28 | 34 |

O que houve com o PID? Minha primeira explicação foi o limite de 8° que ele impõe à própria inclinação: na subida faltaria corpo. Bonita, e **os números não a apoiam**. Testei nas mesmas cenas. Subindo o limite para 12° e 20°, as perdas na rampa foram de 34% para 40% e 52%.

O suspeito mais forte é a pressa. A malha de velocidade desse PID roda a 2 rad/s, e já vimos que o zero do lado direito cobra caro perto daí. Baixei para 1 rad/s: as perdas caíram para 20% na rampa e 32% na lombada. A tendência é a mesma nos dois pisos, mas com 50 cenas cada diferença ainda cabe na sorte. Falta repetir com mais. E o erro de posição subiu para 69 a 74 mm. Nada é de graça neste robô.

## Quanto custa pensar?

Tempo de uma decisão em Python, no meu computador:

| PID | LQR | rede única | MPC linear | LQR + PPO | MPC não linear |
| --- | --- | --- | --- | --- | --- |
| 0,02 ms | 0,02 ms | 0,07 ms | 0,08 ms | 0,10 ms | 1,12 ms |

O robô decide a cada 4 ms (PID e LQR) ou 8 ms (os outros). Num microcontrolador os números mudam, mas a ordem ajuda. O MPC não linear custou mais de dez vezes o linear. Aqui ele usa um integrador mais barato e só duas voltas de correção por decisão, para caber no tempo, então não é idêntico ao do capítulo do MPC.

## O placar

![Cada coluna é uma prova; verde mais forte é o melhor dela](/midia/r180-placar.png)

_A imagem mostra uma versão de cada rede. Leonardo Araujo dos Santos, CC BY 4.0._

Não tem linha toda verde. A escolha depende da sua pergunta:

| Se você quer | Comece com |
| --- | --- |
| entender o robô e vê-lo em pé hoje | PID em cascata, com a malha externa lenta |
| um controle para tudo, sem conhecer bem o robô | **LQR** |
| o caminho mais preciso, com modelo confiável e limites a respeitar | MPC linear |
| manobras longe do equilíbrio | teste o MPC não linear, mas exija ganho: na soltura a 18° ele empatou com o linear |

Eu começaria pelo LQR. Ele perde no gráfico de posição e ganha quando vários parâmetros saem da faixa ao mesmo tempo.

## Onde isso falha

A prova vale para este robô, este sorteio e estes ajustes. Se sua massa é medida na balança e o atraso é conhecido, a coluna "fora da faixa" pesa menos e o MPC volta ao jogo. E nenhum dos seis encostou num motor de verdade.

## Treino rápido

1. Por que usar os mesmos robôs para todos os controles?
2. Um controle perdeu 21 de 100 e o outro, 29. Dá para cravar o melhor?
3. Você faz quatro vezes mais ensaios. A faixa encolhe quanto?
4. Por que olhar as perdas antes da precisão?
5. Qual o preço de afinar até o osso no robô do projeto?

<details>

<summary>Respostas do treino</summary>

1. Para ninguém ganhar por ter pego robôs fáceis.
2. Não. Cabe na sorte.
3. Pela metade.
4. Quem derruba os difíceis só tira média dos fáceis.
5. A folga para um robô diferente.

</details>

## Exercícios

**1.** Um controle perde 6 de 50 cenas, e outro, 9 de 50. Você anunciaria um vencedor?

<details>
<summary>Resposta 1</summary>

Não. São 12% e 18%. O erro típico de cada um é perto de √(0,15 × 0,85/50) = 0,05, ou 5 pontos. A diferença de 6 cabe folgada na sorte (Fisher dá p ≈ 0,58).

</details>

**2.** Zero quedas em 200 ensaios. Dá para escrever "não cai"?

<details>
<summary>Resposta 2</summary>

Não. Procure a chance p em que 200 sucessos seguidos ainda ocorreriam 5% das vezes: (1 − p)²⁰⁰ = 0,05, e p ≈ 3/200 = 1,5%. O certo é dizer "no máximo cerca de 1,5%, com 95% de confiança, nestas condições".

</details>

**3.** Quantos robôs são necessários para que a faixa de um controle com 20% de perdas tenha mais ou menos 3 pontos para cada lado?

<details>
<summary>Resposta 3</summary>

Queremos 2√(0,2 × 0,8/n) = 0,03. Então n = 4 × 0,16/0,0009 ≈ 711 robôs. Precisão em estatística custa ao quadrado.

</details>

**4.** A posição média considera só quem terminou em pé. Por que comparar as perdas primeiro?

<details>
<summary>Resposta 4</summary>

Porque quem derruba os robôs difíceis fica só com os fáceis na média. O MPC linear marca 33 mm fora da faixa e o LQR 44 mm, mas o primeiro deixou de contar 46 robôs e o segundo, 21.

</details>

**Próximo:** [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/)
