---
title: "9.10 · Tempo real, SIL e HIL"
description: "Na simulação o robô fica em pé. Na bancada, com os mesmos ganhos, ele treme feito vara verde e cai. Você confere o código linha por linha e não acha nada errado,…"
---

Na simulação o robô fica em pé. Na bancada, com os mesmos ganhos, ele treme feito vara verde e cai. Você confere o código linha por linha e não acha nada errado, porque a conta está certa. Ela só chegou tarde.

Quanto atraso uma malha aguenta antes de virar contra você? Dá para calcular. E dá para testar o software antes de arriscar o hardware.

**Antes de começar:** [amostragem e atraso](/controle/amostragem-e-atraso/) e [autovalores](/matematica/autovalores-e-svd/).

## Um robozinho que recebe cartas atrasadas

Pegue o sistema mais simples possível: uma posição $y$ que anda conforme o comando, $y_{k+1}=y_k+h\,u_k$, com $u_k=-Ky_k$. O período é $h=0{,}02$ s.

Sem atraso, $y_{k+1}=(1-hK)y_k$. Com $K=24$, cada ciclo multiplica o erro por 0,52. Em dez ciclos sobra 0,1%. Ótimo.

Agora o comando demora três ciclos para chegar: $y_{k+1}=y_k-hK\,y_{k-3}$. O controlador continua empurrando para baixo quando o robô já passou do zero, porque está lendo notícia de 60 ms atrás.

```python
import numpy as np

h = 0.02                       # s
TETO = 40.0                    # comando máximo

def simular(ganho, atraso, passos=400):
    y = 1.0
    fila = [0.0] * atraso      # comandos que ainda não chegaram
    historico = []
    for _ in range(passos):
        historico.append(y)
        fila.append(np.clip(-ganho * y, -TETO, TETO))
        y += h * fila.pop(0)
    return np.array(historico)

for ganho, atraso in ((24, 0), (24, 3), (21, 3), (10, 3)):
    y = simular(ganho, atraso)
    print(f"K = {ganho}, atraso {atraso}: maior |y| no fim = {abs(y[-50:]).max():.3f}")
```

```
K = 24, atraso 0: maior |y| no fim = 0.000
K = 24, atraso 3: maior |y| no fim = 1.968
K = 21, atraso 3: maior |y| no fim = 0.017
K = 10, atraso 3: maior |y| no fim = 0.000
```

Com três amostras de atraso, o mesmo ganho faz o erro sair de 1 e ficar indo e voltando em quase 2, para sempre. Ele só não vai ao infinito porque o comando satura em 40. **Curva limitada não é curva que convergiu.** É a vara verde da abertura.

![Verde aplica o comando de imediato. Laranja espera três amostras.](/midia/p59.png)

[Vídeo 2D · A mesma lei com atraso](/midia/p59.mp4) · código no bloco 59 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

## O ganho máximo, deduzido

Queremos o ganho exato em que a oscilação nem cresce nem morre. Procure soluções da forma $y_k=z^k$ para um atraso de $d$ amostras:

$$
z^{d+1}-z^d+hK=0\quad\Longleftrightarrow\quad z^d(z-1)=-hK
$$

Na fronteira, $z$ tem módulo 1: $z=e^{j\theta}$, um ponto no círculo. Precisamos do tamanho e do ângulo de $z-1$. Desenhe os pontos 1 e $z$ no círculo: a corda entre eles mede $2\,\text{sen}(\theta/2)$ e aponta na direção $\pi/2+\theta/2$.

O lado direito, $-hK$, é um número negativo: ângulo $\pi$. Então os ângulos do lado esquerdo têm de somar $\pi$:

$$
d\,\theta+\frac\pi2+\frac\theta2=\pi\quad\Rightarrow\quad\theta=\frac{\pi}{2d+1}
$$

E o tamanho dá o ganho:

$$
(hK)_{\text{máx}}=2\,\text{sen}\!\left(\frac{\pi}{4d+2}\right)
$$

Vamos conferir contra a força bruta, calculando as raízes para cada ganho:

```python
import numpy as np

h = 0.02
for atraso in range(5):
    formula = 2 * np.sin(np.pi / (4 * atraso + 2)) / h
    ganhos = np.arange(1, 120, 0.01)
    estavel = []
    for K in ganhos:
        polinomio = np.r_[1, -1, np.zeros(atraso)]
        polinomio[-1] += h * K
        estavel.append(abs(np.roots(polinomio)).max() < 1)
    print(f"atraso {atraso}: fórmula {formula:6.2f}   busca {ganhos[estavel].max():6.2f}")
```

```
atraso 0: fórmula 100.00   busca  99.99
atraso 1: fórmula  50.00   busca  49.99
atraso 2: fórmula  30.90   busca  30.90
atraso 3: fórmula  22.25   busca  22.25
atraso 4: fórmula  17.36   busca  17.36
```

Uma única amostra de atraso já corta o ganho máximo pela metade. E com três, o limite é 22,25: o nosso 24 estava condenado, e o 21 sobreviveu por pouco, com a oscilação morrendo devagar.

Agora procure você mesmo o ganho em que a vara verde começa.

<cena-3d nome="comando-atrasado"></cena-3d>

**Experimento.** Com atraso 4, escolha um ganho 10% acima e outro 10% abaixo da fórmula. Preveja e rode.

<details>

<summary>O que aconteceu aqui</summary>

O limite é 17,36. Com 19,1, a oscilação cresce 1,5% a cada passo: em 8 s, um erro de 1 passa de 400. Com 15,6 ela morre, e no mesmo tempo sobra 0,002.

Dez por cento separam o robô que assenta do que explode.

</details>

## De onde vem o atraso de verdade

```mermaid
flowchart LR
    S[Sensor mede] --> C[Leitura e filtro]
    C --> F[Espera na fila]
    F --> K[Cálculo]
    K --> T[Envio]
    T --> A[PWM muda]
```

Tudo entre a primeira caixa e a última conta. Para saber quanto dá, registre três horários por ciclo: quando a amostra foi feita, quando o cálculo terminou e quando o comando foi aplicado.

A média desses tempos engana. Meça uma lei de controle de quatro multiplicações, vinte mil vezes:

```python
import time
import numpy as np

K = np.array([8.5, 35.4, 8.4, 2.7])
x = np.array([0.01, 0.02, 0.0, 0.1])
tempos = []
for _ in range(20_000):
    inicio = time.perf_counter()
    comando = float(np.clip(-K @ x, -2, 2))
    tempos.append(time.perf_counter() - inicio)
us = 1e6 * np.array(tempos)
print(f"média {us.mean():.1f} µs, percentil 99,9 {np.percentile(us, 99.9):.1f} µs, pior {us.max():.1f} µs")
```

```
média 2.8 µs, percentil 99,9 7.0 µs, pior 221.0 µs
```

Os seus números serão outros, e mudam a cada execução. A forma da história é a mesma: o pior caso foi quase oitenta vezes a média. O sistema operacional resolveu cuidar da vida dele bem naquela hora.

Por isso **tempo real** não quer dizer rápido. Quer dizer que o prazo é cumprido sempre. Um laço de 5 ms que nunca atrasa vale mais que um de 1 ms que às vezes some por 30.

No R180, simulado no MuJoCo e só com o PD de pitch, 8 ms de atraso ainda funcionam e 12 ms já fazem o robô oscilar. O projeto reserva no máximo 8 ms para tudo, somado.

## Três degraus antes da bancada

| Ensaio | O que roda de verdade | O que é simulado | O que ele pega |
|---|---|---|---|
| **MIL** (*model in the loop*) | só equações | tudo | erro de projeto |
| **SIL** (*software in the loop*) | o programa de controle final | sensores e robô | unidade trocada, sinal invertido, estouro numérico |
| **HIL** (*hardware in the loop*) | a placa de controle final | o robô, em tempo real | prazo perdido, comunicação, interrupções |

Em português: no SIL o seu software pilota um robô de mentira. No HIL a sua placa pilota um robô de mentira, e ela não sabe disso.

O que este capítulo roda é só a simulação de uma fila em Python. Ela mostra o fenômeno, mas SIL exige o programa final, e HIL exige a placa.

### Um roteiro que cabe numa tarde

1. Grave uma trajetória de referência sem falha nenhuma.
2. Coloque um atraso fixo e conhecido. O limite observado bate com o calculado?
3. Injete **uma falha por vez**: pacote perdido, leitura repetida, mensagem fora de ordem, sensor saturado.
4. Para cada falha, anote o maior erro, o tempo fora da tolerância e o maior atraso.
5. Decida, antes de precisar, o que o robô faz quando o prazo estoura.

Sobre o último item: "zerar o motor" é seguro para um carrinho e péssimo para um robô que se equilibra. O plano de emergência depende do robô, e a parte prática está em [Controle em microcontrolador](/robo-real/microcontrolador/).

Sensor lento também pede cuidado: preveja o estado a cada ciclo e use cada medida nova **uma vez só**. Reaproveitar a mesma leitura cinco vezes faz o filtro acreditar cinco vezes mais nela.

## Onde isso falha

A fórmula do ganho vale para este sistema, com atraso constante e sem saturação. Um robô que cai sozinho tolera menos, e atraso que varia pode ser pior que o maior atraso fixo. Use a conta para ter a ordem de grandeza e o ensaio para decidir.

## Treino rápido

1. Período de 20 ms e duas amostras de atraso. Quanto tempo é isso?
2. Sem atraso, com h = 0,02 s e K = 30, por quanto cada ciclo multiplica o erro?
3. A média é 1 ms, o pior caso é 6 ms e o período é 5 ms. Serve?
4. O atraso dobrou. O que fazer com o ganho?
5. Qual ensaio pega um prazo perdido na placa: SIL ou HIL?

<details>

<summary>Respostas do treino</summary>

1. 40 ms.
2. 1 − 0,02 × 30 = 0,4.
3. Não. O pior caso não cabe no período.
4. Cortar mais ou menos pela metade.
5. HIL, porque nele a placa de verdade está rodando.

</details>

## Exercícios

**1.** Com h = 0,02 s, quanto tempo são três amostras? E se o período cair para 5 ms?

<details>

<summary>Resposta 1</summary>

60 ms e 15 ms. Se o atraso em segundos for fixo, reduzir o período aumenta o número de amostras na fila.

</details>

**2.** Qual o maior ganho para h = 10 ms e duas amostras de atraso?

<details>

<summary>Resposta 2</summary>

2 sen(π/10)/0,01 ≈ 61,8 por segundo.

</details>

**3.** Um laço tem média de 1 ms, pior caso de 9 ms e período de 5 ms. Está bom?

<details>

<summary>Resposta 3</summary>

Não. No pior caso ele perde um ciclo inteiro e invade o seguinte. Ou o cálculo cabe em 5 ms sempre, ou o sistema precisa de um plano para o ciclo perdido, já testado.

</details>

**4.** Para atrasos grandes, sen(x) ≈ x. Que regra simples sai da fórmula, em função do atraso total $T=dh$?

<details>

<summary>Resposta 4</summary>

hK ≈ 2π/(4d + 2) ≈ π/(2d), então K·T ≈ π/2 ≈ 1,57. O produto ganho vezes atraso tem teto. Dobrou o atraso, o ganho cai à metade.

</details>

**Próximo:** [9.11 · C++ do zero, para quem vem do Python](/robo-real/cpp-do-zero/)
