---
title: "6.5 · Projeto · Robô localizado por EKF"
description: "Mande o robô fazer um passeio de 18 segundos e pergunte, no fim, onde ele está. Só com os encoders, ele erra por mais de um metro. Com uma IMU e um GPS que erra 9 cm…"
---

Mande o robô fazer um passeio de 18 segundos e pergunte, no fim, onde ele está. Só com os encoders, ele erra por mais de um metro. Com uma IMU e um GPS que erra 9 cm por leitura, o erro cai para 7 cm. Como três sensores ruins dão uma resposta boa?

Neste projeto você monta o filtro completo: rodas, giroscópio e GPS, em um arquivo só.

**Antes de começar:** [Base diferencial](/robos-moveis/base-diferencial/), [Odometria e o erro que se acumula](/robos-moveis/odometria/), [Filtro de Kalman](/estimacao/kalman/) e o Jacobiano de [Várias variáveis](/matematica/varias-variaveis/).

## Quem faz o quê

| Sensor | Mede | Defeito neste ensaio |
|---|---|---|
| Encoders | velocidade das rodas | roda direita lê 1,6% a mais, a esquerda 1,1% a menos |
| Giroscópio | velocidade de giro | viés de 0,006 rad/s e ruído |
| GPS | x e y, duas vezes por segundo | ruído de 9 cm e nada sobre o rumo |

O estado é a pose: $x$, $y$ em metros e o rumo $\psi$ em radianos. Os números são sintéticos, escolhidos para o defeito aparecer rápido.

Por que 1,6% na roda é tão grave? A 0,65 m/s, a direita lê 0,660 e a esquerda 0,643 m/s. A diferença, dividida pela bitola de 0,4 m, dá um giro falso de 0,044 rad/s. Em 18 s, são 0,79 rad, ou 45°. O robô anda reto e pensa que está fazendo curva.

![A odometria faz uma curva diferente da trajetória real](/midia/d08.png)

*Vista de cima. Primeiro erra o rumo, depois a posição. A numeração na imagem é de uma edição anterior.*

## O problema do cosseno

O modelo de movimento é o da odometria:

$$
x^+=x+hv\cos\psi,\qquad y^+=y+hv\sin\psi,\qquad \psi^+=\psi+h\omega
$$

$v$ é a velocidade de avanço, $\omega$ a de giro e $h=0{,}05$ s. O filtro de Kalman propaga a dúvida com $APA^T$, e aqui não existe um $A$: o seno e o cosseno dependem do próprio estado.

A saída é a de sempre: perto do ponto atual, toda curva lisa parece uma reta. O filtro de Kalman **estendido**, ou EKF, faz duas coisas diferentes com a mesma fórmula:

1. a **estimativa** passa pela função verdadeira, com seno e cosseno;
2. a **dúvida** passa pela aproximação linear, o Jacobiano $F$.

Para montar $F$, derive cada equação em relação a cada estado:

$$
F=\begin{bmatrix}1&0&-hv\sin\psi\\0&1&hv\cos\psi\\0&0&1\end{bmatrix},
\qquad P^-=FPF^T+Q
$$

A terceira coluna conta a história toda: quanto a posição erra se o rumo estiver errado. Com $v=0{,}65$ m/s e $\psi=30°$, os termos são −0,0163 e 0,0281 m por rad. Um rumo errado em 0,1 rad (6°) desvia só 3 mm por passo. Em 100 passos na mesma direção, são 32 cm.

A correção é a do capítulo anterior, porque o GPS enxerga x e y direto:

$$
H=\begin{bmatrix}1&0&0\\0&1&0\end{bmatrix},\qquad R=0{,}09^2\,I\ \text{m}^2
$$

O GPS não mede rumo. Mesmo assim o rumo é corrigido, pela covariância que aquela terceira coluna criou: se o robô apareceu mais à esquerda do que o previsto, provavelmente estava virado mais para a esquerda.

```mermaid
flowchart LR
  E["encoders"] --> M["prever a pose a 20 Hz"]
  G["giroscópio"] --> M
  M --> C{"chegou GPS?"}
  C -- "sim, a 2 Hz" --> K["corrigir x, y e rumo"]
  C -- "não" --> M
  K --> M
```

## O programa inteiro

O giro usado na previsão mistura 15% dos encoders com 85% do giroscópio. É uma escolha feita à mão: a IMU sofre menos com o erro de raio.

```python
import numpy as np

def passo_pose(pose, v, w, h):
    x, y, psi = pose
    return np.array([x + h * v * np.cos(psi), y + h * v * np.sin(psi), psi + h * w])

def jacobiano(psi, v, h):
    return np.array([[1, 0, -h * v * np.sin(psi)],
                     [0, 1,  h * v * np.cos(psi)],
                     [0, 0, 1]])

def corrigir(x, P, z, H, R):
    inovacao = z - H @ x
    S = H @ P @ H.T + R
    K = np.linalg.solve(S, H @ P).T
    D = np.eye(len(x)) - K @ H
    return x + K @ inovacao, D @ P @ D.T + K @ R @ K.T

def localizar(periodo_gps, semente=69):
    rng = np.random.default_rng(semente)
    h = 0.05                    # s
    bitola = 0.4                # m
    real = np.zeros(3)
    odometria = np.zeros(3)
    x = np.zeros(3)
    P = 0.002 * np.eye(3)
    Q = np.diag([3e-6, 3e-6, 2e-5])
    H = np.eye(2, 3)            # o GPS vê x e y, não vê o rumo
    R = 0.09**2 * np.eye(2)
    historico = []
    for k in range(360):
        w = 0.28 + 0.12 * np.sin(k * h)
        v_dir = 0.65 + w * bitola / 2
        v_esq = 0.65 - w * bitola / 2
        real = passo_pose(real, (v_dir + v_esq) / 2, (v_dir - v_esq) / bitola, h)

        escala = np.array([1.016, 0.989])       # rodas medidas com erro de raio
        m_dir, m_esq = np.array([v_dir, v_esq]) * escala + rng.normal(0, 0.012, 2)
        v_enc = (m_dir + m_esq) / 2
        w_enc = (m_dir - m_esq) / bitola
        w_imu = w + 0.006 + rng.normal(0, 0.025)
        odometria = passo_pose(odometria, v_enc, w_enc, h)

        w_mix = 0.15 * w_enc + 0.85 * w_imu
        F = jacobiano(x[2], v_enc, h)
        x = passo_pose(x, v_enc, w_mix, h)
        P = F @ P @ F.T + Q
        gps = real[:2] + rng.normal(0, 0.09, 2)
        if (k + 1) % periodo_gps == 0:
            x, P = corrigir(x, P, gps, H, R)
        historico.append(np.r_[real[:2], odometria[:2], x[:2]])
    return np.array(historico)

def rmse_planar(historico, coluna):
    diferenca = historico[:, coluna:coluna + 2] - historico[:, :2]
    return round(np.sqrt(np.mean(np.sum(diferenca**2, axis=1))), 4)

print("só odometria:", rmse_planar(localizar(10), 2), "m")
for periodo in [10, 40, 1000]:
    print("EKF, GPS a cada", periodo, "passos:", rmse_planar(localizar(periodo), 4), "m")
```

```text
só odometria: 1.172 m
EKF, GPS a cada 10 passos: 0.0714 m
EKF, GPS a cada 40 passos: 0.1049 m
EKF, GPS a cada 1000 passos: 0.2447 m
```

O último caso nunca recebe GPS, porque o ensaio tem 360 passos. Ainda assim é bem melhor que a odometria pura, só por causa do giroscópio. E o EKF com GPS a 2 Hz erra menos que o próprio GPS: cada leitura tem erro planar típico de 0,09·√2 ≈ 0,13 m.

Agora ao vivo. O filtro é o mesmo e os sorteios são outros, então os erros ficam parecidos, não idênticos.

<cena-3d nome="ekf-odometria-e-gps"></cena-3d>

![Trajetória real e estimada pelo EKF](/midia/d09.png)

*O erro escrito no quadro é o daquele instante. O RMSE acima resume o percurso inteiro. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Sensores, trecho de 02:00 a 02:30](/midia/hd-01-sensores.mp4)

**Experimente:** faça a roda direita ler 5% a mais. Preveja quem sofre mais: a odometria ou o EKF?

<details>

<summary>O que aconteceu aqui</summary>

A odometria. Com a roda direita a 1,05 e a esquerda em 1,00, ela vai de 1,17 para 2,05 m de erro. O EKF com GPS a cada 10 passos vai de 7 para 10 cm.

Sem GPS, o EKF também sofre: de 24 para 39 cm. O giroscópio ajuda, mas quem segura mesmo é a posição de fora.

</details>

## Dois cuidados antes de levar para um robô

**O ângulo dá a volta.** Aqui o rumo pode crescer sem limite, porque nenhum sensor mede ângulo absoluto. Se você acrescentar uma bússola, 179° e −179° estão a 2° um do outro, e a subtração diz 358°. Traga a inovação para o intervalo de −π a π com `np.arctan2(np.sin(d), np.cos(d))` antes de corrigir.

**Desconfie da leitura absurda.** Calcule $\nu^TS^{-1}\nu$ antes de aceitar o GPS. Com duas medidas honestas, o valor médio é 2 e só 1% das leituras passa de 9,21. Valores altos por muito tempo apontam para viés, ruído declarado pequeno ou modelo errado.

## Onde isso falha

O EKF aproxima a curva por uma reta **no ponto em que ele acha que está**. Se a dúvida no rumo for enorme, a reta é tirada no lugar errado e o filtro pode ficar convencido de uma pose falsa. Ligar o robô sem saber para onde ele aponta é o jeito clássico de cair nessa.

### Convencido, e a 3 metros da verdade

Dá para provocar isso em poucas linhas. Um robô parado mede a distância até dois faróis. Existem **dois** pontos com exatamente as mesmas distâncias, um de cada lado da linha que liga os faróis. O filtro é o mesmo nas duas rodadas. Só muda o palpite inicial.

```python
import numpy as np

farois = np.array([[0.0, 0.0], [4.0, 0.0]])
robo = np.array([1.0, 1.5])
sigma = 0.05                                     # m, em cada distância

for palpite in [(1.5, 0.6), (1.5, -0.6)]:
    rng = np.random.default_rng(3)
    x, P, surpresas = np.array(palpite), np.eye(2), []
    for _ in range(100):
        z = np.linalg.norm(robo - farois, axis=1) + rng.normal(0, sigma, 2)
        d = x - farois
        previsto = np.linalg.norm(d, axis=1)
        H = d / previsto[:, None]
        S = H @ P @ H.T + sigma**2 * np.eye(2)
        K = P @ H.T @ np.linalg.inv(S)
        nu = z - previsto
        x, P = x + K @ nu, (np.eye(2) - K @ H) @ P
        surpresas.append(nu @ np.linalg.solve(S, nu))
    print(f"palpite {palpite}: chegou em ({x[0]:.2f}, {x[1]:.2f})  "
          f"dúvida {100 * np.sqrt(np.trace(P)):.1f} cm  "
          f"surpresa {np.mean(surpresas[50:]):.1f}  "
          f"erro {100 * np.linalg.norm(x - robo):.0f} cm")
```

```text
palpite (1.5, 0.6): chegou em (1.00, 1.50)  dúvida 0.7 cm  surpresa 2.0  erro 0 cm
palpite (1.5, -0.6): chegou em (1.00, -1.50)  dúvida 0.7 cm  surpresa 2.0  erro 300 cm
```

Os dois filtros declaram menos de 1 cm de dúvida. Um deles está a 3 m do robô. E a surpresa, aquele $\nu^TS^{-1}\nu$ que deveria denunciar o erro, dá 2 nos dois, o valor de um filtro saudável. Faz sentido: no ponto espelhado as medidas combinam perfeitamente.

Nenhum número **de dentro** do filtro entrega esse erro. Só informação nova resolve: um terceiro farol fora da linha, um pouco de movimento medido pelas rodas ou um palpite inicial do lado certo.

## O que entregar

Um gráfico com as três trajetórias na mesma escala, o RMSE de cada uma e o da inovação ao longo do tempo. Inclua o trecho em que o GPS falha.

## Treino rápido

1. O que passa pela função verdadeira e o que passa pelo Jacobiano?
2. O GPS mede o rumo?
3. Rumo errado em 0,1 rad por 5 m. Qual o desvio lateral?
4. Bússola em −178° e estimativa de 178°. Qual a inovação?
5. Dúvida de 1 cm garante erro de 1 cm?

<details>

<summary>Respostas do treino</summary>

1. A estimativa pela função, a dúvida pelo Jacobiano.
2. Não. O rumo é corrigido pela covariância.
3. Uns 50 cm.
4. 4°.
5. Não. O filtro pode estar convencido do lugar errado.

</details>

## Exercícios

**1.** O robô começa com 2° de erro no rumo e anda 10 m em linha reta. Quanto erra de lado?

**2.** Derive $F$ para um robô com $\psi=0$. Qual coordenada um erro pequeno de rumo afeta primeiro?

**3.** Compare o GPS a cada 10 e a cada 40 passos, com a mesma semente. O que mais muda além do RMSE?

**4.** Acrescente uma falha: ignore o GPS entre os passos 100 e 220. Desenhe o traço de $P$ ao longo do tempo.

**5.** Por que não usar $F$ para mover a estimativa também, fazendo $x^+=Fx$?

<details>
<summary>Resposta 1</summary>

10 × sen 2° ≈ 0,35 m. Dois graus parecem nada até o corredor acabar.

</details>

<details>
<summary>Resposta 2</summary>

Com ψ = 0, a terceira coluna é (0, hv, 1). Só y é afetado em primeira ordem. O avanço perde apenas hv(1 − cos δ), que é minúsculo.

</details>

<details>
<summary>Resposta 3</summary>

O RMSE sobe de 0,0714 para 0,1049 m. Entre as correções, a dúvida cresce por mais tempo e cada GPS provoca um salto maior na estimativa. Um controlador ligado a ela sente esses saltos.

</details>

<details>
<summary>Resposta 4</summary>

Troque a condição por `(k + 1) % periodo_gps == 0 and not 100 <= k < 220` e guarde `np.trace(P)`. O traço faz um dente de serra pequeno, sobe sem parar durante a falha e cai de uma vez quando o GPS volta. A subida é cada vez mais rápida, porque a dúvida no rumo vira dúvida lateral.

</details>

<details>
<summary>Resposta 5</summary>

F descreve como **pequenos erros** se propagam, não como a pose anda. A função verdadeira não é linear. Além disso, já temos a função exata do modelo: não há motivo para aproximar a estimativa.

</details>

**Para continuar:** o mesmo filtro, com estados a mais e dentro da malha de equilíbrio, está em [Sentir: odometria e EKF na malha](/r180/ekf-embarcado/).

**Próximo:** [6.6 · Observadores e LQG](/estimacao/lqg/)
