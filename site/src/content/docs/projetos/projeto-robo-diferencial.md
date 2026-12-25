---
title: "10.1 · Projeto · Robô diferencial autônomo"
description: "Já temos a rota do A, a base com duas rodas e a odometria. Separados, todos funcionam. Agora junte: o robô vê o ponto seguinte à esquerda, acelera, vira tarde e raspa…"
---

Já temos a rota do A\*, a base com duas rodas e a odometria. Separados, todos funcionam. Agora junte: o robô vê o ponto seguinte à esquerda, acelera, vira tarde e raspa a quina que o planejador contornou com tanto capricho.

Neste projeto você liga as peças e faz o robô atravessar o mapa inteiro com encoders ruidosos. No fim, a gente mede duas coisas diferentes: onde ele **acha** que está e onde ele **está**.

**Antes de começar:** [planejamento de caminho](/robos-moveis/planejamento/), [base diferencial](/robos-moveis/base-diferencial/) e [odometria](/robos-moveis/odometria/).

```mermaid
flowchart LR
    A[Rota do A*] --> B[Próximo ponto]
    B --> C[Controlador]
    C --> D[Rodas]
    D --> E[Robô real]
    E --> F[Encoders e posição externa]
    F --> G[Pose estimada]
    G --> C
```

## O robô

Raio da roda $R=0{,}08$ m (o $r$ da [base diferencial](/robos-moveis/base-diferencial/)), bitola $d=0{,}38$ m (distância entre as rodas). Com as velocidades de giro $\omega_L$, da esquerda, e $\omega_R$, da direita, em rad/s:

$$
v=\frac R2(\omega_L+\omega_R),\qquad \Omega=\frac Rd(\omega_R-\omega_L)
$$

Somar as rodas dá o avanço; subtrair dá o giro. A pose anda assim:

$$
\dot x=v\cos\psi,\qquad \dot y=v\,\text{sen}\,\psi,\qquad \dot\psi=\Omega
$$

E o motor não obedece na hora: $\dot\omega=(\omega_{pedida}-\omega)/0{,}07$. Contando as duas rodas, são cinco estados físicos.

O robô não anda de lado. Para entrar num corredor transversal, ele precisa primeiro apontar para lá.

![O robô orienta o chassi antes de entrar no corredor seguinte.](/midia/t65.png)

[Vídeo 3D · Distância restante até a meta](/midia/t65.mp4)

## A lei de controle, e de onde sai cada número

Chame de $\rho$ a distância até o próximo ponto e de $\alpha$ o erro de rumo, isto é, quanto falta girar para apontar para ele.

$$
v_d=\min(0{,}6;\ 2\rho)\,\max(0,\cos\alpha)^4,\qquad \Omega_d=\text{limita}(4\alpha,\,-2,\,2)
$$

$$
\omega_{L}=\frac{v_d-d\,\Omega_d/2}{R},\qquad \omega_{R}=\frac{v_d+d\,\Omega_d/2}{R}
$$

Nada disso caiu do céu:

| Número | Por que esse valor |
|---|---|
| 0,6 m/s | exige 7,5 rad/s das rodas; o limite é 10, e sobra um pouco para corrigir o rumo |
| $2\rho$ | a menos de 30 cm do ponto, a velocidade cai junto com a distância, com constante de 0,5 s |
| $4\alpha$ | corrige o rumo com constante de 0,25 s, umas 3,5 vezes mais lento que o motor de 0,07 s |
| $\cos^4\alpha$ | com 45° de erro sobra um quarto da velocidade; com 90° ou mais, ele só gira |
| 7,5 cm | raio de chegada, maior que o ruído da posição somado à freada |

O erro de rumo é calculado com `arctan2(sen, cos)`. Sem isso, um robô apontando para 179° que precisa ir para −179° daria uma volta quase completa para corrigir 2°.

## Quem conta onde ele está

O controlador nunca vê a pose real. Ele usa uma estimativa que soma os encoders, com ruído de 0,03 rad/s. A cada dez ciclos chega uma posição externa com ruído de 1,2 cm, e a estimativa anda 30% da diferença. É um observador simples, com ganho escolhido à mão. O rumo não recebe correção nenhuma.

## A missão completa

```python
import numpy as np

RAIO, BITOLA = 0.08, 0.38                    # m
TAU = 0.07                                   # s, resposta das rodas
H = 0.02                                     # s, ciclo de controle
RODA_MAX = 10.0                              # rad/s
CAPTURA = 0.075                              # m, "cheguei no ponto"

# Quinas da rota do A*, em metros
ROTA = 0.30 * np.array([[1, 2], [1, 11], [12, 11], [12, 4], [16, 4], [16, 12], [20, 12]])

def mover(pose, rodas):
    x, y, rumo = pose
    v = RAIO * (rodas[0] + rodas[1]) / 2
    giro = RAIO * (rodas[1] - rodas[0]) / BITOLA
    return pose + H * np.array([v * np.cos(rumo), v * np.sin(rumo), giro])

def comandar(pose_estimada, alvo):
    delta = alvo - pose_estimada[:2]
    distancia = np.linalg.norm(delta)
    erro = np.arctan2(delta[1], delta[0]) - pose_estimada[2]
    erro = np.arctan2(np.sin(erro), np.cos(erro))        # menor volta
    v = min(0.6, 2 * distancia) * max(0, np.cos(erro)) ** 4
    giro = np.clip(4 * erro, -2, 2)
    rodas = np.array([v - BITOLA * giro / 2, v + BITOLA * giro / 2]) / RAIO
    return np.clip(rodas, -RODA_MAX, RODA_MAX), distancia

def missao(seed=5, usar_gps=True):
    rng = np.random.default_rng(seed)
    real = np.r_[ROTA[0], 0.0]
    estimada = real.copy()
    rodas = np.zeros(2)
    alvo = 1
    registro = []
    for ciclo in range(5000):
        if usar_gps and ciclo % 10 == 0:
            medida = real[:2] + rng.normal(0, 0.012, 2)
            estimada[:2] += 0.3 * (medida - estimada[:2])
        comando, distancia = comandar(estimada, ROTA[alvo])
        if distancia < CAPTURA:
            alvo += 1
            if alvo == len(ROTA):
                break
            continue
        rodas = rodas + H / TAU * (comando - rodas)
        real = mover(real, rodas)
        estimada = mover(estimada, rodas + rng.normal(0, 0.03, 2))   # encoder com ruído
        registro.append(np.r_[real, estimada])
    return np.array(registro), rodas

registro, rodas = missao()
real, estimada = registro[:, :3], registro[:, 3:]
print(f"tempo: {len(registro) * H:.1f} s")
print(f"distância real até a meta: {100 * np.linalg.norm(real[-1, :2] - ROTA[-1]):.1f} cm")
print(f"pior erro da estimativa: {100 * np.linalg.norm(real[:, :2] - estimada[:, :2], axis=1).max():.1f} cm")
print(f"velocidade ao encerrar: {RAIO * rodas.mean():.2f} m/s")
```

```
tempo: 26.0 s
distância real até a meta: 7.7 cm
pior erro da estimativa: 1.2 cm
velocidade ao encerrar: 0.17 m/s
```

Ele chegou, com um asterisco. A missão termina quando a **estimativa** entra no raio de 7,5 cm; o robô real estava a 7,7 cm. E ainda andava a 0,17 m/s. O programa disse "cheguei" com o carro em movimento, como quem já desliga o telefone descendo do ônibus.

![O desvio contorna os obstáculos, mesmo quando afasta o robô da meta.](/midia/p65.png)

[Vídeo 2D · Distância restante até a meta](/midia/p65.mp4)

Repare no gráfico: a distância até a meta **sobe** em alguns trechos. É o preço do desvio, e é por isso que um controlador que só persegue a meta ficaria preso na parede.

O código de origem, com as animações, está em `p65.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro. Naquela execução, o maior desvio em relação à rota foi de 5,9 cm.

**Experimento.** Mude uma coisa por vez e preveja antes:

| Mudança | Tempo | Distância final |
|---|---|---|
| original | 26,0 s | 7,7 cm |
| `CAPTURA = 0.02` | 29,9 s | 0,7 cm |
| $\cos\alpha$ no lugar de $\cos^4\alpha$ | 25,2 s | 7,7 cm |
| `TAU = 0.30` | 27,5 s | 6,8 cm, encerrando a 0,35 m/s |

O raio de 2 cm dá mais precisão, mas chega perto do ruído do sensor. Com um sensor pior, o robô ficaria rodeando o ponto sem nunca se dar por satisfeito.

## Será que o sensor externo faz falta?

Em 20 sementes, com e sem a posição externa, a distância final típica foi igual: 7,6 cm. O pior caso foi de 8,3 cm com ela e de 10,4 cm sem ela. Diferença pequena, e há um motivo: o ruído do encoder aqui tem média zero, e em 26 segundos ele quase se cancela. Encoder real erra sempre para o mesmo lado, porque uma roda é um pouco maior que a outra. Teste isso no exercício 3.

Veja isso acontecer. Aqui a roda esquerda é um pouco maior do que o robô pensa, e o fantasma laranja é onde ele acha que está. (O ruído é outro sorteio, então os centímetros mudam um pouco em relação ao texto.)

<cena-3d nome="cheguei-ou-achei"></cena-3d>

## Onde isso falha

O robô é um ponto que segue linhas, e a folga até a parede veio do mapa engordado. Se o desvio passar da folga, bate. Também não há freada final: para estacionar de verdade, acrescente um modo que mande zero e espere as rodas pararem.

## Treino rápido

1. O que faz o robô girar no lugar: somar ou subtrair as rodas?
2. Quem o controlador obedece: a pose real ou a estimada?
3. Com 90° de erro de rumo, quanto ele avança?
4. A posição externa corrige o quê, e deixa o quê de fora?
5. O programa disse "cheguei". O robô está parado na meta?

<details>

<summary>Respostas do treino</summary>

1. Subtrair. A soma dá o avanço, a diferença dá o giro.
2. A estimada. A real ele nunca vê.
3. Nada. O cosseno zera a velocidade e ele só gira.
4. Corrige x e y. O rumo fica sem correção.
5. Não necessariamente. A estimativa entrou no raio, e ele ainda andava a 0,17 m/s.

</details>

## Exercícios

**1.** Calcule os comandos das rodas para v = 0,4 m/s e Ω = 1 rad/s. Satura?

<details>

<summary>Resposta 1</summary>

A parcela do giro é 0,38 × 1/2 = 0,19 m/s. Esquerda: 0,21/0,08 = 2,63 rad/s. Direita: 0,59/0,08 = 7,38 rad/s. As duas cabem nos 10.

</details>

**2.** O comando vai a zero com o robô a 0,6 m/s em linha reta. Quanto ele ainda anda?

<details>

<summary>Resposta 2</summary>

A velocidade cai como 0,6·e^(−t/0,07). A área embaixo é 0,6 × 0,07 = 0,042 m. Mais de metade do raio de chegada.

</details>

**3.** Faça a roda esquerda real ter 1% a mais de raio, sem contar para a estimativa. Preveja o que acontece com e sem posição externa.

<details>

<summary>Resposta 3</summary>

O rumo real passa a derivar para a direita em relação ao estimado, sempre para o mesmo lado. A 0,6 m/s são 0,006 m/s de diferença entre as rodas, ou 0,016 rad/s de giro. A posição externa segura x e y, mas o rumo estimado continua errado, porque nada o corrige. Com a semente 5 deu 11 cm da meta com a posição externa e 1,03 m sem ela, e nos dois casos o programa disse "cheguei". Um filtro como o [EKF](/estimacao/ekf/) corrige também o rumo.

</details>

**4.** Escreva um teste que reprove a missão se o robô real sair mais de 15 cm da rota.

<details>

<summary>Resposta 4</summary>

Para cada posição real, calcule a distância a cada segmento da rota (projete no segmento e limite a projeção entre 0 e o comprimento), fique com a menor e compare o máximo com 0,15 m. Use a pose real, nunca a estimada: o teste existe para pegar a estimativa mentindo.

</details>

**Próximo:** [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/)
