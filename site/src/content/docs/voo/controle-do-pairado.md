---
title: "V3 · Controle em torno do pairado"
description: "Uma rajada empurra o drone meio metro para o lado. Voltar parece fácil: é só ir para o outro lado. Só que ele precisa inclinar, acelerar, inclinar ao contrário para…"
---

Uma rajada empurra o drone meio metro para o lado. Voltar parece fácil: é só ir para o outro lado. Só que ele precisa inclinar, acelerar, inclinar ao contrário para frear, nivelar e parar no ponto certo, tudo sem perder altura. Quem coordena essa dança?

Neste capítulo a gente faz isso de dois jeitos, com malhas em cascata e com LQR, e depois tenta quebrar os dois: inclinação grande, carga extra, ruído e motor fraco.

**Antes de começar:** [dinâmica do quadricóptero](/voo/dinamica-do-drone/), [PID](/controle/pid/), [espaço de estados](/controle/espaco-de-estados/) e [LQR](/controle/lqr/). Eixos: x à frente, y à esquerda, z para cima.

## O modelo que cabe na cabeça

Parado e nivelado, o empuxo é igual ao peso e os torques são zero. Para o nosso drone de 1,2 kg, 2,943 N em cada rotor. Chame de δ tudo que se afasta disso. Com inclinações pequenas, em radianos, o capítulo anterior se resume a:

$$
\delta\ddot x=g\,\delta\theta,\qquad \delta\ddot y=-g\,\delta\phi,\qquad \delta\ddot z=\frac{\delta T}{m},\qquad \delta\dot\omega=I^{-1}\tau
$$

Cada linha cuida de um eixo e não atrapalha a outra. É por isso que dá para projetar quatro controladores separados: altura, frente e trás, lado e rumo.

Quanto a gente perde com essa simplificação? Duas coisas, e de tamanhos bem diferentes.

* **Na lateral**, trocamos sen θ por θ. O erro é proporcional a θ³.
* **Na vertical**, trocamos cos θ por 1. O erro é proporcional a θ².

```python
import numpy as np
from scipy.linalg import solve_continuous_are

m, g, d, c = 1.2, 9.81, 0.2, 0.015
I = np.diag([0.02, 0.02, 0.04])
mistura = np.array([[1, 1, 1, 1], [0, d, 0, -d], [-d, 0, d, 0], [c, -c, c, -c]])

A = np.zeros((12, 12))
B = np.zeros((12, 4))
A[0:3, 3:6] = np.eye(3)
A[6:9, 9:12] = np.eye(3)
A[3, 7] = g
A[4, 6] = -g
B[5, 0] = 1 / m
B[9:12, 1:4] = np.linalg.inv(I)

for graus in [5, 10, 20]:
    angulo = np.deg2rad(graus)
    erro_lateral = g * (angulo - np.sin(angulo))
    perda_vertical = g * (1 - np.cos(angulo))
    print(graus, "graus: erro lateral", erro_lateral.round(5), "perda vertical", perda_vertical.round(4), "m/s²")
```

```text
5 graus: erro lateral 0.00109 perda vertical 0.0373 m/s²
10 graus: erro lateral 0.00868 perda vertical 0.149 m/s²
20 graus: erro lateral 0.06912 perda vertical 0.5916 m/s²
```

Dobre o ângulo e a perda vertical quadruplica; o erro lateral fica oito vezes maior, mas começa minúsculo. Quem só olhar a posição lateral vai achar o modelo linear excelente enquanto o drone afunda.

![Aceleração lateral exata (g sen θ) e a reta do modelo linear (gθ): coladas perto de zero, separadas longe dele. A numeração na imagem é de uma edição anterior.](/midia/b45.png)

A comparação se anima em [Robótica em Manim](/midia/robotica-manim.mp4), em 17:36.

## Um simulador para apanhar

O controlador é projetado no modelo simples e testado no completo. O simulador abaixo aceita estragos de propósito: massa diferente, motor fraco e sensor ruidoso. Ele continua o bloco anterior.

```python
def corpo_para_mundo(phi, theta, psi):
    cx, sx = np.cos(phi), np.sin(phi)
    cy, sy = np.cos(theta), np.sin(theta)
    cz, sz = np.cos(psi), np.sin(psi)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

def voar(controlador, x0, massa_real=m, teto=6, duracao=5, desvio_do_ruido=0):
    h = 0.002
    gerador = np.random.default_rng(63)
    x = np.array(x0, dtype=float)
    estados, pico = [x], 0
    for k in range(round(duracao / h)):
        medido = x + gerador.normal(0, desvio_do_ruido, 12)
        desvio = controlador(medido, h)
        empuxos = np.linalg.solve(mistura, [m * g, 0, 0, 0] + desvio)
        empuxos = np.clip(empuxos, 0, teto)
        pico = max(pico, empuxos.max())
        forca, *torque = mistura @ empuxos
        phi, theta, psi = x[6:9]
        p, q, r = x[9:12]
        guinada = (np.sin(phi) * q + np.cos(phi) * r) / np.cos(theta)
        angulos = [p + np.sin(theta) * guinada, np.cos(phi) * q - np.sin(phi) * r, guinada]
        aceleracao = corpo_para_mundo(phi, theta, psi)[:, 2] * forca / massa_real - [0, 0, g]
        giro = np.linalg.solve(I, torque - np.cross(x[9:12], I @ x[9:12]))
        x = x + h * np.concatenate([x[3:6], aceleracao, angulos, giro])
        estados.append(x)
    return np.array(estados), pico
```

O estado tem 12 números: posição, velocidade, ângulos e velocidade angular. O alvo é sempre a origem. Os motores aqui respondem na hora, sem o atraso do capítulo [V1](/voo/empuxo-e-mistura/).

## Primeiro jeito: uma malha dentro da outra

É a estrutura mais comum nos drones de verdade. A malha de fora olha a posição e pergunta "que aceleração eu preciso?". A resposta vira inclinação. A malha de dentro só se preocupa em obedecer a essa inclinação.

```mermaid
flowchart LR
  A[Posição desejada] --> B[Malha de posição]
  B -->|inclinação desejada| C[Malha de atitude]
  C -->|torques| D[Mistura]
  B -->|empuxo| D
  D --> E[Drone]
  E -->|ângulos, rápido| C
  E -->|posição, devagar| B
```

**Malha de posição.** Peça $a=-4x-4v$. O erro obedece $\ddot x+4\dot x+4x=0$, cujo polinômio é $(s+2)^2$: dois polos em −2, resposta sem oscilar, com constante de meio segundo. Para obter essa aceleração, inclusive em y, inverta o modelo: $\theta_{alvo}=a_x/g$ e $\phi_{alvo}=-a_y/g$.

**Malha de atitude.** $\tau=I\,(100\,e-20\,\omega)$, com e o erro de ângulo. O polinômio é $(s+10)^2$: polos em −10.

A de dentro é cinco vezes mais rápida. Isso é a alma da cascata: enquanto a de fora pensa, a de dentro já obedeceu. Se as duas tiverem a mesma velocidade, uma corrige a correção da outra e o drone balança.

```python
def cascata(x, h):
    posicao, velocidade, angulos, omega = x[0:3], x[3:6], x[6:9], x[9:12]
    aceleracao = -4 * posicao - 4 * velocidade
    aceleracao[:2] = np.clip(aceleracao[:2], -3, 3)
    theta_alvo = aceleracao[0] / g
    phi_alvo = -aceleracao[1] / g
    erro = np.array([phi_alvo, theta_alvo, 0]) - angulos
    torque = I @ (100 * erro - 20 * omega)
    return np.array([m * aceleracao[2], *torque])

inicio = np.zeros(12)
inicio[:3] = [1.0, 0, -0.5]
estados, pico = voar(cascata, inicio)
for t in [0, 1, 2, 4]:
    linha = estados[round(t / 0.002)]
    print("t =", t, "s  x =", linha[0].round(3), " z =", linha[2].round(3), " arfagem =", np.rad2deg(linha[7]).round(2), "graus")
print("maior empuxo:", pico.round(2), "N")
```

```text
t = 0 s  x = 1.0  z = -0.5  arfagem = 0.0 graus
t = 1 s  x = 0.359  z = -0.221  arfagem = 9.05 graus
t = 2 s  x = 0.099  z = -0.06  arfagem = -0.21 graus
t = 4 s  x = 0.006  z = -0.002  arfagem = 0.08 graus
maior empuxo: 5.07 N
```

O drone começa 1 m à frente do alvo. Primeiro abaixa a traseira para voltar (arfagem negativa), e em 1 s já está com 9° **positivos**, freando. O limite de 3 m/s² no pedido lateral segura a inclinação perto de 17°, onde o modelo linear ainda merece confiança.

Agora é com você. Mude o alvo, apresse a malha de fora ou pendure uma carga nele.

<cena-3d nome="drone-em-cascata"></cena-3d>

![À esquerda, a volta com a cascata: a inclinação inverte antes de o drone chegar. À direita, a altura com 20% de carga extra, assunto do fim do capítulo.](/midia/pairado.png)

## Segundo jeito: o LQR cuida de tudo

Em vez de montar malhas, dê ao [LQR](/controle/lqr/) o modelo inteiro e uma tabela de preços: quanto custa cada erro (Q) e cada comando (R). Ele devolve a matriz K, com 4 linhas e 12 colunas, e o comando é $u=-Kx$. O modelo linear dele é preciso até que ângulo?

```python
Q = np.diag([8, 8, 12, 3, 3, 5, 10, 10, 5, 1, 1, 1])
R_custo = np.diag([1, 8, 8, 8])
P = solve_continuous_are(A, B, Q, R_custo)
K = np.linalg.solve(R_custo, B.T @ P)

def lqr(x, h):
    return -K @ x

def prever_linear(x0, duracao=5, h=0.002):
    x = np.array(x0)
    estados = [x]
    for _ in range(round(duracao / h)):
        x = x + h * (A - B @ K) @ x
        estados.append(x)
    return np.array(estados)

for graus in [5, 20]:
    inicio = np.zeros(12)
    inicio[6] = np.deg2rad(graus)
    real, pico = voar(lqr, inicio)
    diferenca = 1000 * np.abs(real - prever_linear(inicio)).max(axis=0)
    print(graus, "graus: lateral", diferenca[1].round(2), "mm, vertical", diferenca[2].round(2), "mm")
```

```text
5 graus: lateral 0.02 mm, vertical 1.01 mm
20 graus: lateral 1.28 mm, vertical 16.11 mm
```

A vertical erra mais, como a conta de θ² avisou. E 16 mm parece pouco porque o drone passou só um instante inclinado. Mantenha 20° sem corrigir o empuxo e ele cai a 0,59 m/s²: em 2 s, mais de um metro.

![Atitude mantida em 20° com empuxo de pairado: o modelo linear jura que a altura não muda, e o drone desce. A numeração na imagem é de uma edição anterior.](/midia/b50.png)

Essa queda está em [Robótica em Manim](/midia/robotica-manim.mp4), em 19:36.

## E com 20% de carga a mais?

Com a mesma força, 20% mais massa dá uma aceleração $1/1{,}2$ da original: uma queda de 16,7%, e não de 20%.

![Mesma força, massa 20% maior: as duas saem juntas e a mais pesada vai ficando. A numeração na imagem é de uma edição anterior.](/midia/b51.png)

Vídeo em [Robótica em Manim](/midia/robotica-manim.mp4), em 20:00. No pairado o problema é outro: falta sustentação. O peso novo é 14,126 N, ou 3,532 N por rotor, e o controlador continua mandando 11,772 N. Agora estrague uma coisa por vez. Misturar tudo não ensina quem é o culpado.

```python
inicio = np.zeros(12)
inicio[6] = np.deg2rad(5)
casos = {
    "nominal": {},
    "massa +20%": {"massa_real": 1.2 * m},
    "ruído": {"desvio_do_ruido": 0.002},
    "teto de 3,4 N": {"teto": 3.4},
}
for nome, mudanca in casos.items():
    estados, pico = voar(lqr, inicio, duracao=4, **mudanca)
    erro = np.linalg.norm(estados[1000:-1, :3], axis=1).max()
    print(nome, "| erro máximo após 2 s:", erro.round(4), "m | pico por rotor:", pico.round(3), "N")
print("queda prevista com +20%:", (0.2 * m * g / K[0, 2]).round(3), "m")
```

```text
nominal | erro máximo após 2 s: 0.005 m | pico por rotor: 3.67 N
massa +20% | erro máximo após 2 s: 0.6877 m | pico por rotor: 3.67 N
ruído | erro máximo após 2 s: 0.0054 m | pico por rotor: 3.733 N
teto de 3,4 N | erro máximo após 2 s: 0.005 m | pico por rotor: 3.4 N
queda prevista com +20%: 0.68 m
```

Ruído e motor fraco mal fizeram cócegas. A massa afundou o drone 69 cm, e a última linha explica. O LQR é uma mola: só empurra para cima se houver erro. Para gerar os 2,354 N que faltam com um ganho de 3,464 N/m, ele **precisa** ficar 0,68 m abaixo do alvo. Aumentar o ganho diminui o buraco e nunca o fecha.

Quem fecha é a [parte integral](/controle/pid/): some o erro de altura ao longo do tempo e use essa memória para achar o empuxo que falta.

```python
def lqr_com_integral(ganho_integral):
    soma = 0.0

    def controlador(x, h):
        nonlocal soma
        soma += h * x[2]
        desvio = -K @ x
        desvio[0] -= ganho_integral * soma
        return desvio

    return controlador

for ganho in [0, 2]:
    estados, pico = voar(lqr_com_integral(ganho), np.zeros(12), massa_real=1.2 * m, duracao=15)
    z = estados[:, 2]
    print("ganho integral", ganho, "| pior altura:", z.min().round(3), "m | depois de 15 s:", z[-1].round(3), "m")
```

```text
ganho integral 0 | pior altura: -0.688 m | depois de 15 s: -0.68 m
ganho integral 2 | pior altura: -0.512 m | depois de 15 s: 0.001 m
```

Ele ainda cai meio metro antes de aprender. Se você souber o peso da carga, some direto no empuxo ([feedforward](/controle/feedforward/)). Se não souber, estime: é [identificação de parâmetros](/estimacao/identificacao/).

## O mesmo teste em outros robôs

O ensaio de estragar uma coisa por vez vale para qualquer robô. Esta tabela compara a [base diferencial](/robos-moveis/forcas-na-base/) fazendo uma curva, um pêndulo invertido sobre carrinho e o nosso drone. São simulações de 4 s, com passo de 2 ms, erro medido a partir de 2 s e ruído de desvio 0,002 em cada estado. Cada célula traz o maior erro e o pico por atuador.

| Robô | Nominal | Mais 20% de massa | Ruído | Atuador limitado |
| --- | --- | --- | --- | --- |
| Base na curva (m; N·m) | 0,4244; 1,225 | 0,4720; 1,225 | 0,4244; 1,223 | 0,5709; 0,250 |
| Pêndulo (rad; N) | 0,00458; 6,363 | 0,00474; 6,363 | 0,00458; 6,905 | 0,00476; 5,000 |
| Drone (m; N) | 0,00495; 3,670 | 0,68769; 3,670 | 0,00537; 3,733 | 0,00505; 3,400 |

Por que a base erra 0,42 m até no caso nominal? Porque ali ela só controlava velocidade. Ninguém olhava a posição, e o atraso da largada nunca foi recuperado. O remédio está em [seguir uma curva](/controle/seguir-uma-curva/). E note a base limitada: o pico de torque caiu cinco vezes e o erro **cresceu**. Comando menor não é sinal de controle melhor.

Esses quatro segundos também não valem como garantia. Escolha antes uma tolerância, por exemplo 0,10 m para o drone, e anote o primeiro instante em que ela é violada. O drone carregado já começa a janela reprovado.

## Mude e preveja

Na cascata, troque os ganhos de posição de 4 e 4 para 100 e 20, os mesmos polos da malha de atitude. O que deve acontecer com o drone? Rode e olhe os ângulos.

<details>

<summary>O que aparece</summary>

O drone nunca chega. Ele passa do alvo, volta, passa de novo, e em 5 s ainda vai e vem cerca de 1 m para cada lado. A arfagem fica pulando entre −17,5° e +17,5°, que é o limite do pedido. A malha de fora manda inverter antes de a de dentro terminar de obedecer. A altura, que não depende de inclinação, continua ótima.

</details>

## Onde isso falha

Tudo aqui supõe que o drone conhece o próprio estado. Na vida real ele tem [IMU](/estimacao/imu/), GPS e um [observador](/estimacao/lqg/) para juntar os pedaços. O computador também só comanda em instantes [discretos](/controle/amostragem-e-atraso/). E os dois controladores foram projetados para perto do nivelado. Para dar piruetas é preciso trabalhar com a atitude inteira, que é o próximo capítulo.

As derivadas do modelo estão conferidas em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Treino rápido

1. Na cascata, qual malha tem de ser mais rápida, a de posição ou a de atitude?
2. O drone está 1 m à frente do alvo e quase chegando. Para que lado ele inclina?
3. Com carga extra, o LQR estaciona abaixo do alvo. Ele está quebrado?
4. Dobrar o ganho de altura resolve?
5. O modelo linear acerta a posição lateral. Dá para confiar nele na altura também?

<details>

<summary>Respostas do treino</summary>

1. A de atitude, umas cinco vezes. Ela precisa obedecer antes do próximo pedido.
2. Para o lado contrário do movimento: ele já está freando.
3. Não. Ele age como mola: só empurra a mais se houver erro.
4. Só diminui o buraco pela metade. Quem fecha é a integral, ou saber o peso da carga.
5. Menos. A perda vertical cresce com $\theta^2$ e aparece bem antes.

</details>

## Exercícios

**1.** O drone recebe empuxo mg e fica com 10° de arfagem durante 1 s, partindo do repouso. Quanto anda e quanto desce?

<details>
<summary>Resposta 1</summary>

Horizontal: $a=g\sin10°=1{,}703$ m/s², e anda $a/2=0{,}85$ m. Vertical: perde 0,149 m/s² e desce 0,075 m.

</details>

**2.** Quer que a malha de posição tenha os dois polos em −3. Quais ganhos? E qual o mínimo razoável para a de atitude?

<details>
<summary>Resposta 2</summary>

$(s+3)^2=s^2+6s+9$: ganho 9 na posição e 6 na velocidade. Com a regra das cinco vezes, a atitude vai para −15: ganhos 225 e 30.

</details>

**3.** Com o LQR, quanto o drone afunda se a carga extra for de 10%?

<details>
<summary>Resposta 3</summary>

$0{,}1\cdot11{,}772/3{,}464=0{,}34$ m. Metade da carga, metade do buraco, porque ele se comporta como mola.

</details>

**4.** Quando a massa sobe de 1,2 para 1,44 kg e o empuxo continua o mesmo, qual a aceleração inicial?

<details>
<summary>Resposta 4</summary>

$a=11{,}772/1{,}44-9{,}81=-1{,}635$ m/s².

</details>

**5.** Ganho integral demais desestabiliza. Na altura, com m = 1,44 kg, o polinômio é $1{,}44s^3+3{,}649s^2+3{,}464s+k_i$. Até onde $k_i$ pode ir?

<details>
<summary>Resposta 5</summary>

Um polinômio de terceiro grau com coeficientes positivos é estável quando o produto dos dois do meio supera o produto dos extremos: $3{,}649\cdot3{,}464>1{,}44\,k_i$, logo $k_i<8{,}78$. Isso sem contar o atraso dos motores, que reduz bastante o limite.

</details>

**Próximo:** [V4 · Controle geométrico de atitude](/voo/atitude-geometrica/)
