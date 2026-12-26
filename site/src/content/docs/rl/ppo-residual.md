---
title: "8.12 · R180 · LQR com PPO residual"
description: "O LQR deixa o R180 em pé, mas estaciona longe do ponto quando o centro de massa fica dois milímetros fora do lugar. Uma rede treinada do zero talvez resolvesse isso.…"
---

O LQR deixa o R180 em pé, mas estaciona longe do ponto quando o centro de massa fica dois milímetros fora do lugar. Uma rede treinada do zero talvez resolvesse isso. Só que, nas primeiras tentativas, ela cai em 0,17 s. Dá para ficar com a segurança de um e a esperteza da outra?

**Antes de começar:** [LQR e LQG no R180](/r180/lqr-e-lqg/), [PPO por dentro](/rl/ppo/), [Recompensa, ambiente Gymnasium e avaliação](/rl/recompensa-e-ambiente/) e [Da simulação ao robô: sorteio de domínio](/rl/sim-to-real/).

## O instrutor com pedal próprio

Pense num carro de autoescola. O LQR é o instrutor e dirige bem. A rede é o aluno, com um volante que só mexe um pouquinho. O aluno pode melhorar a curva e não consegue jogar o carro no rio.

Em torque, por roda:

$$
\tau=\operatorname{limita}_{25}\big(\tau_{LQR}+\operatorname{limita}_{10}(\tau_{rede})\big)\ \text{mN·m} .
$$

A rede só aprende o que **falta** ao LQR, o resíduo. Daí o nome: controle residual.

![O LQR decide a 250 Hz, a rede corrige a 125 Hz, e só então vem o limite do motor](/midia/r180-soma-lqr-ppo.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

**À mão:** com o corpo a 2°, o LQR pede 0,262 × 0,0349 = 9,1 mN·m. Com a rede, o total fica entre −0,9 e 19,1. A 20°, o LQR pede 91,5. A rede pode chorar à vontade: o resultado é 25 do mesmo jeito. Perto do equilíbrio ela tem voz, e na emergência quem manda é o LQR.

![As duas parcelas e a soma aplicada](/midia/r180-parcelas-do-torque.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

### A ordem que derrubou 23% dos robôs

Errei isso na primeira versão. Parecia inofensivo limitar o LQR **antes** de somar. Veja a diferença:

```python
import numpy as np

LIMITE = 25.0                                    # mN·m por roda
FATIA = 0.4 * LIMITE                             # o máximo que a rede pode somar

def limitar(valor, maximo):
    return float(np.clip(valor, -maximo, maximo))

def certo(lqr, rede):
    return limitar(lqr + limitar(rede, FATIA), LIMITE)

def errado(lqr, rede):
    return limitar(limitar(lqr, LIMITE) + limitar(rede, FATIA), LIMITE)

for lqr, rede in ((5, 6), (20, 30), (40, -10)):
    print(f"LQR pede {lqr:3d}, rede pede {rede:3d}: certo {certo(lqr, rede):5.1f}   errado {errado(lqr, rede):5.1f} mN·m")
```

Saída:

```text
LQR pede   5, rede pede   6: certo  11.0   errado  11.0 mN·m
LQR pede  20, rede pede  30: certo  25.0   errado  25.0 mN·m
LQR pede  40, rede pede -10: certo  25.0   errado  15.0 mN·m
```

Na última linha o robô está quase caindo e precisa de tudo. A versão errada joga fora o excesso do LQR e depois deixa a rede tirar 10 do que sobrou. Resultado: 23% de quedas onde o LQR sozinho não caía nunca. Some, depois limite.

Os dois robôs abaixo têm o mesmo erro na leitura da inclinação. A correção é a de cinco números que você treina logo adiante. Mude a fatia, chame o sabotador e troque a ordem da conta:

<cena-3d nome="instrutor-com-pedal"></cena-3d>

## O que a rede vê e quanto ela ganha

A rede recebe só o que um robô real teria: posição, velocidade, inclinação, taxa, o torque do LQR e a própria ação anterior. São as três leituras mais recentes, 18 números no total. Uma foto não mostra atraso; três seguidas dão uma pista. Ninguém conta a ela a massa do robô nem o empurrão que vem aí.

Cada decisão em pé vale 1 ponto. Dele saem descontos por distância, velocidade, inclinação, energia e tremedeira. Cair custa 50 e encerra a tentativa. O detalhe que segura tudo: a soma dos descontos **nunca passa de 0,98**. Assim, resistir vale mais que cair até no pior dia. Com descontos maiores, a rede descobre que a queda é um alívio, e aprende a se jogar no chão. Já vi isso acontecer.

## Um robô diferente a cada tentativa

Treinada sempre no mesmo corpo, a rede decora aquele corpo. Então entra o [sorteio de domínio](/rl/sim-to-real/): cada tentativa usa um robô novo.

![O traço vermelho é o robô do projeto](/midia/r180-robos-sorteados.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Massa ±20%, centro de massa até 2 mm para a frente ou para trás e até 8 mm na altura, atrito de 0,4 a 1,0, motor entregando de 75 a 100%, atraso de até 12 ms, erro fixo de inclinação de até 0,7° e dois empurrões de até 3 N. O robô pesa 3,1 N. É um tranco respeitável.

Antes de treinar, vale perguntar o que incomoda o LQR sozinho. Mudei uma coisa de cada vez, soltando a 6°. Massa, atrito e motor fraco ele nem percebe. Na média de 30 robôs sorteados, o centro de massa deslocado o faz parar a 37,5 mm do ponto, e o erro de inclinação, a 16 mm. Com atraso ele treme. Agora a tarefa da rede está clara: **voltar ao ponto com suavidade, sem estragar o equilíbrio**.

## A mesma ideia, pequena o bastante para rodar aqui

O treino do projeto usa PPO e o MuJoCo. Para você sentir o princípio só com NumPy, este programa aprende uma correção de cinco números. **Não é PPO:** é a [entropia cruzada do 8.1](/rl/do-controle-ao-aprendizado/), que sorteia candidatos, guarda os melhores e repete em volta deles. A soma e o limite são os mesmos. Leva cerca de um minuto.

```python
import numpy as np

r, l, I, M, m, g = 0.03, 0.081759, 4.70073e-4, 0.02268, 0.29332, 9.81
LIMITE, FATIA = 0.025, 0.010                     # N·m: motor e parte da correção
K = np.array([-0.09056, -0.08967, -0.26209, -0.02047])   # LQR a 250 Hz
ESCALA = np.array([0.10, 0.30, np.radians(6), 2.0])

def sortear(rng, quantos, faixa=1.0):
    """Cada coluna é um robô um pouco diferente do projeto."""
    u = lambda a, b: rng.uniform(a, b, quantos)
    return {"massa": m * (1 + faixa * u(-0.2, 0.2)), "altura": l + faixa * u(-0.008, 0.008),
            "vies": np.radians(faixa * u(-1.5, 1.5)), "motor": 1 - faixa * u(0, 0.25),
            "inclina": np.radians(faixa * u(-6, 6)), "empurra": faixa * u(-0.25, 0.25)}

def ensaiar(robos, pesos=None, passos=1500, dt=0.004):
    """Devolve a distância até o alvo em cada instante e quem ficou em pé."""
    n = len(robos["massa"])
    estado = np.zeros((4, n))
    estado[2] = robos["inclina"]
    em_pe = np.ones(n, bool)
    distancia = np.zeros((passos, n))
    for k in range(passos):
        lido = estado.copy()
        lido[2] = lido[2] + robos["vies"]                # centro de massa ou sensor fora do lugar
        torque = -K @ lido
        if pesos is not None:
            torque = torque + FATIA * np.tanh(pesos[:4] @ (lido / ESCALA[:, None]) + pesos[4])
        torque = robos["motor"] * np.clip(torque, -LIMITE, LIMITE)
        x, v, phi, w = estado
        massa, altura = robos["massa"], robos["altura"]
        a11, a22 = massa + 1.5 * M, I + massa * altura**2
        a12 = massa * altura * np.cos(phi)
        f1 = 2 * torque / r + massa * altura * np.sin(phi) * w**2
        f2 = massa * g * altura * np.sin(phi) - 2 * torque
        det = a11 * a22 - a12**2
        v = v + dt * (a22 * f1 - a12 * f2) / det
        w = w + dt * (a11 * f2 - a12 * f1) / det
        if k == 500:
            v = v + robos["empurra"]
        estado = np.where(em_pe, [x + v * dt, v, phi + w * dt, w], estado)
        em_pe &= abs(estado[2]) < np.radians(35)
        distancia[k] = estado[0]
    return distancia, em_pe

def nota(robos, pesos):
    distancia, em_pe = ensaiar(robos, pesos)
    erro = distancia**2 / (distancia**2 + 0.05**2)
    return np.mean(1 - 0.5 * erro) - 1.0 * np.mean(~em_pe) - 0.002 * pesos @ pesos

rng = np.random.default_rng(0)
centro, largura = np.zeros(5), np.full(5, 1.0)
for volta in range(25):                                  # sorteia, fica com os melhores, repete
    robos = sortear(rng, 40)
    tentativas = centro + largura * rng.standard_normal((30, 5))
    notas = np.array([nota(robos, p) for p in tentativas])
    melhores = tentativas[np.argsort(notas)[-6:]]
    centro, largura = melhores.mean(0), melhores.std(0) + 0.05

print("pesos aprendidos:", centro.round(2))
prova = np.random.default_rng(999)
dentro, fora = sortear(prova, 400), sortear(prova, 400, 1.5)
for titulo, robos in (("robôs da mesma faixa", dentro), ("50% além da faixa", fora)):
    for nome, pesos in (("LQR", None), ("LQR + correção", centro)):
        distancia, em_pe = ensaiar(robos, pesos)
        fim = 1000 * np.median(abs(distancia[-1, em_pe]))
        print(f"{titulo:22} {nome:15} quedas {100 * np.mean(~em_pe):4.1f}%   distância final mediana {fim:5.1f} mm")
```

Saída:

```text
pesos aprendidos: [ 1.45  0.51 -1.79 -0.66  0.01]
robôs da mesma faixa   LQR             quedas  0.0%   distância final mediana  37.5 mm
robôs da mesma faixa   LQR + correção  quedas  0.0%   distância final mediana   5.6 mm
50% além da faixa      LQR             quedas  0.0%   distância final mediana  59.3 mm
50% além da faixa      LQR + correção  quedas  0.0%   distância final mediana   9.3 mm
```

Cinco números fizeram um estrago ótimo. Aqui ninguém cai porque o modelo é plano e não tem atraso nem ruído. Na vida simulada completa, a história é menos cor-de-rosa.

**Mude e preveja:** com `FATIA = 0.002`, a correção ainda consegue levar o robô ao ponto?

<details>

<summary>O que aconteceu aqui</summary>

Não chega. A distância final vai de 37,5 para 25,7 mm, contra 5,6 mm com a fatia de 0,010. A rede quer corrigir mais e bate no teto que você deu.

Fatia pequena é segura e ajuda pouco. Fatia grande ajuda e pode atrapalhar.

</details>

## O PPO treinando na simulação completa

No projeto, o ambiente está em `sim/rl_env.py` e o treino em `sim/rl_train.py`. Uma rede de duas camadas de 64, um milhão de decisões, alguns minutos de processador comum:

```bash
python -m sim.rl_train residual 0
```

Primeiro o PPO **puro**, que controla o torque inteiro sem LQR:

![Sem treino, 20 mil, 50 mil e 1 milhão de decisões](/midia/r180-treino-ppo-puro.gif)

_Cai em 0,17 s, depois em 2,47 s; com 50 mil já fica em pé. Leonardo Araujo dos Santos, CC BY 4.0._

Agora o **LQR + PPO**, que não cai em nenhuma etapa deste ensaio:

![Sem treino, 50 mil, 150 mil e 1 milhão de decisões](/midia/r180-treino-ppo-residual.gif)

_Termina a 27, 33, 20 e 3 mm do ponto. Leonardo Araujo dos Santos, CC BY 4.0._

Reparou? Com 50 mil decisões ele estava **pior** do que sem treino. Quem desiste cedo vai embora achando que não funciona.

![Retorno durante o treino, três sementes de cada](/midia/r180-curvas-ppo-residual.png)

_O puro sai do chão; o residual já começa no nível do LQR. Leonardo Araujo dos Santos, CC BY 4.0._

## A prova, com um rival de verdade

Comparar a rede só com um LQR qualquer seria covardia. Entra também um LQR **ajustado**, com uma integral e mais exigente na posição. São 200 robôs inéditos, os mesmos para todos, e as três sementes de treino à mostra:

| | Quedas % | Erro no fim, mm | Vibração, mN·m | Quedas % com sorteio 50% mais largo |
| --- | --- | --- | --- | --- |
| LQR | 0 | 49,3 | 3,6 | 30 |
| LQR ajustado | 3 | 17,7 | 4,0 | 66 |
| **LQR + PPO** | 0 / 0 / 0 | 13,3 / 17,8 / 10,2 | 1,9 / 1,7 / 1,7 | 29 / 31 / 32 |
| PPO puro | 0 / 1,5 / 2 | 7,4 / 8,4 / 6,0 | 1,0 / 2,6 / 1,6 | 46 / 54 / 53 |
| LQR + PPO, sem variar o robô | 0 / 0 / 0 | 25,9 / 32,3 / 22,5 | 3,4 / 3,3 / 2,7 | 41 / 31 / 39 |

![Cada ponto é uma semente de treino](/midia/r180-resultado-200-robos.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

O que isso diz:

- a correção cortou o erro no fim de 49 para 10 a 18 mm, com metade da vibração;
- o LQR ajustado chega a 18 mm **sem nenhum treino**, pagando com 3% de quedas;
- a rede pura é a mais precisa, mas cai mais que o LQR e que o LQR + PPO;
- treinar com robôs sorteados valeu a pena: sem isso o erro dobra;
- fora da faixa, LQR + PPO cai tanto quanto o LQR. A rede deu **precisão, não resistência**. Num empurrão forte o motor já está no máximo, e nenhuma rede inventa torque.

Zero quedas em 200 não quer dizer impossível cair. Ainda cabe uma chance real de até 1,5%.

![O mesmo empurrão em três controles](/midia/r180-mesmo-empurrao.gif)

_As marcas laranja são o limite da correção. Leonardo Araujo dos Santos, CC BY 4.0._

## O que ela aprendeu?

Peguei um robô com o centro de massa 1,5 mm à frente e a inclinação medida errada em 0,5°, e olhei as parcelas com ele parado. O LQR pedia −2,8 mN·m, enganado pelos dois. A rede devolvia +2,5. Ela aprendeu a contrariar o chefe quando ele está errado! Depois de um empurrão, faz algo parecido e amacia a volta. Mas não entende a causa, e uma integral bem ajustada resolve a primeira parte com um único número.

E se ela pirar? Troquei a rede por um sabotador que empurra sempre no limite, sempre contra o LQR. Nos 200 robôs, 0% de quedas e 89 mm de erro. O cercado de 10 mN·m funcionou contra este sabotador. Um que oscile na frequência certa pode ser pior.

## Onde isso falha

A rede vê sensores com ruído simples, não o EKF completo. O teste do sabotador vale para a faixa sorteada, em piso plano. E ninguém sai por aí em piso plano para sempre.

## Treino rápido

1. O que a rede residual aprende?
2. O LQR pede 30 e a rede pede −10. O que chega ao motor?
3. E se o LQR for limitado antes de somar?
4. Por que a rede vê três leituras, e não uma?
5. A correção deixou o robô mais resistente a empurrão forte?

<details>

<summary>Respostas do treino</summary>

1. Só o que falta ao LQR.
2. 20 mN·m, na ordem certa: soma, depois limita.
3. Chegam 15, justo quando falta torque.
4. Porque uma foto não mostra atraso.
5. Não. Deu precisão. O motor já estava no máximo.

</details>

## Exercícios

**1.** O LQR pede 18 mN·m e a rede pede −14. O que chega ao motor?

<details>
<summary>Resposta 1</summary>

A rede é cortada em −10. A soma dá 8 mN·m, dentro do limite de 25.

</details>

**2.** Faltam 650 decisões. Cair agora vale −50. Quanto vale resistir no pior caso, com descontos de 0,98? E se os descontos chegassem a 1,5?

<details>
<summary>Resposta 2</summary>

Com 0,98: 650 × 0,02 = +13, melhor que −50. Com 1,5: 650 × (−0,5) = −325. Aí cair logo é a escolha "inteligente", e a rede vai encontrá-la.

</details>

**3.** A correção máxima, 10 mN·m, cancela um erro de quantos graus na inclinação lida pelo LQR?

<details>
<summary>Resposta 3</summary>

0,010/0,262 = 0,038 rad = 2,2°. Os erros sorteados são de até 0,7°, então sobra margem.

</details>

**4.** Por que mostrar as três sementes, e não só a melhor?

<details>
<summary>Resposta 4</summary>

Porque o treino tem sorte. Com a semente 0, o PPO puro não caiu nenhuma vez. Publicada sozinha, pareceria tão segura quanto o residual. As outras duas caíram em 1,5% e 2%.

</details>

**Próximo:** [R180 · Rampas, lombadas e empurrões](/rl/terrenos/)
