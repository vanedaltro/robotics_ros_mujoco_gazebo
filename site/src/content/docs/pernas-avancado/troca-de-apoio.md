---
title: "P3 · Corpo inteiro e troca de apoio"
description: "Levante um pé agora. Percebeu? Antes de o pé sair do chão, seu corpo escorregou para o outro lado. Você nem pensou nisso. Se tentar levantar o pé sem essa…"
---

Levante um pé agora. Percebeu? Antes de o pé sair do chão, seu corpo escorregou para o outro lado. Você nem pensou nisso. Se tentar levantar o pé sem essa transferência, cai para o lado dele.

O robô não tem esse reflexo. Ele tem várias tarefas ao mesmo tempo, manter a altura, não tombar, não escorregar, e só alguns motores. Quem decide quem cede? Neste capítulo, um problema de otimização que olha para o corpo inteiro de uma vez.

**Antes de começar:** [ZMP e equilíbrio](/pernas-avancado/zmp/), [programação quadrática](/controle/programacao-quadratica/) e o [projeto de equilíbrio](/projetos/projeto-equilibrio/), que é o robô usado aqui.

## Quanto peso cai em cada roda?

O robô pesa 98,1 N, com as rodas a 0,25 m de cada lado do centro. Desloque o centro de massa em $y$ para a esquerda. A soma das forças dá o peso, e a soma dos momentos dá a divisão:

$$
N_e+N_d=98{,}1,\qquad 0{,}25\,(N_e-N_d)=98{,}1\,y
$$

Resolvendo:

$$
N_e=98{,}1\left(\frac12+\frac{y}{0{,}5}\right),\qquad N_d=98{,}1\left(\frac12-\frac{y}{0{,}5}\right)
$$

Com $y=0$, 49,05 N em cada. Com $y=0{,}24$ m, a roda direita segura só 1,96 N. Com 0,25 m, zero: é a hora de levantar. Antes disso, puxar a perna para cima derruba o robô.

Tente levantar a roda antes e depois de deslocar o corpo.

<cena-3d nome="apoio-em-uma-roda"></cena-3d>

![A roda laranja chega a zero na borda do apoio. O cálculo é quase estático.](/midia/p55.png)

[Vídeo 2D · Quando uma roda descarrega](/midia/p55.mp4)

![Transferência cinemática para uma roda de apoio.](/midia/t55.png)

[Vídeo 3D · Transferência para uma roda](/midia/t55.mp4) · Na cena 3D o movimento é desenhado, não simulado.

### E se o robô acelerar?

É a conta de [Impedância](/pernas-avancado/impedancia/), com os mesmos números. Lá achamos o limite; daqui a pouco ele vira restrição do otimizador. Acelerar de lado também transfere peso. Um corpo de massa $m$, com centro de massa à altura $H$ e apoios a $b$ de cada lado, esbarra em dois limites: tombar, quando uma normal zera ($a=gb/H$), e escorregar ($a=\mu g$). Vale o menor.

```python
import numpy as np

m, g = 10.0, 9.81                      # kg, m/s²
altura, meia_base = 0.60, 0.35         # m
mu = 0.5

limite_tombar = g * meia_base / altura
limite_escorregar = mu * g
a = min(6.0, limite_tombar, limite_escorregar)
N_lado_carregado = m / 2 * (g + altura * a / meia_base)
N_lado_aliviado = m / 2 * (g - altura * a / meia_base)
print(f"tomba em {limite_tombar:.2f}, escorrega em {limite_escorregar:.2f} m/s²")
print(f"pedido 6.00, viável {a:.3f} m/s²; normais {N_lado_carregado:.2f} e {N_lado_aliviado:.2f} N")
```

```
tomba em 5.72, escorrega em 4.91 m/s²
pedido 6.00, viável 4.905 m/s²; normais 91.09 e 7.01 N
```

Este corpo tem base mais larga que o robô, só para o exemplo. Ele escorrega antes de tombar, o que, convenhamos, é a ordem preferível.

## Uma decisão para o corpo inteiro

Agora o robô completo. A cada instante queremos escolher três coisas ao mesmo tempo: as acelerações $a$ de todas as juntas, os comandos $u$ dos motores e as forças $f$ nos pontos de contato.

Elas não são livres. A física amarra as três:

$$
M a+h=Su+J_c^{\mathsf T}f
$$

$M$ é a matriz de massa. $h$ junta gravidade, termos de velocidade, mola e amortecedor. $S$ diz em que junta cada motor age. As seis primeiras linhas, do tronco solto no espaço, não têm motor nenhum. O tronco só acelera se o chão empurrar. É por isso que as forças de contato entram na lista de decisões.

Mais três regras:

- o ponto que toca o chão não acelera: $J_ca+\dot J_cv=0$ (parado, o segundo termo some);
- o chão empurra, não puxa, e o atrito tem limite: $\|f_{lateral}\|\le\mu f_{normal}$;
- os motores têm teto.

E o que queremos vira custo: a soma dos quadrados do que falta para cada tarefa, com um tiquinho de custo para o esforço.

$$
\min_{a,u,f}\ \sum_i w_i\,\|J_ia+\dot J_iv-a_i^{des}\|^2+\epsilon\left(\|u\|^2+\|f\|^2\right)
$$

Regras são inegociáveis; tarefas são desejos com peso. Essa é a diferença entre "não escorregue" e "gostaria de estar a 50 cm de altura". Um peso enorme numa tarefa ainda não faz dela uma regra.

Com o cone de atrito redondo, o problema é um **programa cônico de segunda ordem**. Se você trocar o cone por uma pirâmide de faces retas, vira um QP comum.

## Resolvendo para o robô de verdade (o simulado)

O código usa `equilibrio.py`, do [projeto anterior](/projetos/projeto-equilibrio/), e pede ao MuJoCo as matrizes prontas. Precisa de `cvxpy` instalado. A tarefa é uma aceleração do tronco, sem girar.

```python
import cvxpy as cp
import mujoco
import numpy as np
from equilibrio import em_repouso, modelo       # o robô do projeto de equilíbrio

MU, TORQUE_MAX = 0.6, 2.0
FORCA_MAX = 200.0                               # N, atuador da perna

def resolver(acel_desejada, atrito=MU):
    """acel_desejada: aceleração pedida ao tronco em x, y, z (m/s²)."""
    dados = em_repouso()
    mujoco.mj_forward(modelo, dados)
    nv = modelo.nv
    M = np.empty((nv, nv))
    for i in range(nv):                         # M vezes cada coluna da identidade
        mujoco.mj_mulM(modelo, dados, M[i], np.eye(nv)[i])
    h = dados.qfrc_bias - dados.qfrc_passive    # gravidade, Coriolis, mola e amortecedor
    S = np.zeros((nv, 4))                       # quais juntas têm motor
    for i in range(4):
        S[modelo.jnt_dofadr[modelo.actuator_trnid[i, 0]], i] = 1

    J = []                                      # Jacobiano dos pontos de contato
    for i in range(dados.ncon):
        contato = dados.contact[i]
        corpo = max(modelo.geom_bodyid[contato.geom1], modelo.geom_bodyid[contato.geom2])
        Jp = np.empty((3, nv))
        mujoco.mj_jac(modelo, dados, Jp, None, contato.pos, corpo)
        J.append(Jp)
    n = len(J)
    J = np.vstack(J)

    a, u, forca = cp.Variable(nv), cp.Variable(4), cp.Variable((n, 3))
    regras = [M @ a + h == S @ u + J.T @ cp.vec(forca, order="C"),
              J @ a == 0,                       # o ponto de contato não acelera
              cp.abs(u[[1, 3]]) <= TORQUE_MAX,
              cp.abs(u[[0, 2]]) <= FORCA_MAX]
    for i in range(n):
        regras.append(cp.norm(forca[i, :2]) <= atrito * forca[i, 2])
    tarefa = cp.sum_squares(a[:3] - acel_desejada) + cp.sum_squares(a[3:6])
    economia = 1e-6 * (cp.sum_squares(u) + cp.sum_squares(forca))
    problema = cp.Problem(cp.Minimize(tarefa + economia), regras)
    problema.solve(solver="CLARABEL")
    return problema.status, a.value, u.value, forca.value

if __name__ == "__main__":
    for pedido in ([0, 0, 0], [0, 0, 1.0], [0, 0, -20.0], [0.5, 0, 0]):
        status, a, u, forca = resolver(np.array(pedido, float))
        print(f"pedido x {pedido[0]:3.1f} z {pedido[2]:5.1f} -> tronco x {a[0]:.3f} z {a[2]:6.2f} m/s²; "
              f"cada perna {u[0]:6.2f} N; chão {forca[:, 2].sum():6.2f} N")
```

```
pedido x 0.0 z   0.0 -> tronco x 0.000 z  -0.00 m/s²; cada perna  39.22 N; chão  98.10 N
pedido x 0.0 z   1.0 -> tronco x 0.000 z   1.00 m/s²; cada perna  43.21 N; chão 106.10 N
pedido x 0.0 z -20.0 -> tronco x -0.000 z -12.26 m/s²; cada perna  -9.83 N; chão   0.00 N
pedido x 0.5 z   0.0 -> tronco x 0.000 z  -0.00 m/s²; cada perna  39.22 N; chão  98.10 N
```

Cada linha conta uma história:

1. **Ficar parado.** O chão devolve os 98,1 N do robô, e cada perna faz os 39,2 N que calculamos no projeto anterior. Ninguém contou esses números ao otimizador.
2. **Subir a 1 m/s².** O tronco tem 8 kg, então faltam 8 N, e o chão passa a 106,1 N.
3. **Descer a 20 m/s².** Impossível. O melhor que ele consegue é 12,26 m/s², com o chão em zero: os 98,1 N de peso acelerando os 8 kg do tronco. Mais que isso, só se o chão puxasse.
4. **Andar para a frente sem inclinar.** Zero. Com o tronco em pé, sobre o eixo, qualquer empurrão das rodas o faria girar, e pedimos que não girasse. **Um robô desses precisa se inclinar para acelerar.** O otimizador descobriu sozinho.

Há uma conferência independente: aplicando os comandos das linhas 1, 2 e 4 no MuJoCo, com `mj_forward`, as acelerações do tronco batem na terceira casa decimal.

**Experimento.** Reduza `FORCA_MAX` para 41 N e peça 1 m/s² para cima. Qual linha da física vai mandar no resultado?

<details>
<summary>O que aconteceu aqui</summary>

A vertical do tronco. As pernas batem no teto e sobram $2\times(41-39{,}22)=3{,}56$ N para acelerar 8 kg: saem 0,45 m/s², e não 1.

</details>

## Da conta à marcha

O que está acima resolve **um** instante, parado e com as duas rodas no chão. Não é uma marcha. Para trocar de apoio de verdade, a sequência é:

```mermaid
flowchart LR
    A[Apoio duplo] --> B[Desloca o centro de massa]
    B --> C[Reduz a normal da roda que vai subir]
    C --> D{Contato zerou?}
    D -- não --> C
    D -- sim --> E[Levanta a roda e tira o contato das regras]
    E --> F[Pousa devagar e devolve o contato]
    F --> A
```

O losango é o ponto em que muita simulação trapaceia. Comandar a perna para cima não significa que a roda subiu. Olhe a força **medida**, a folga até o chão e quanto tempo isso durou. Na volta, separe o pico do impacto da força em repouso, e guarde todas as amostras: o pico pode caber entre dois quadros do vídeo.

Quando o contato some, a força dele sai do problema. Para uma roda que rola, a regra na direção do avanço também muda: o ponto de contato fica preso ao chão, mas o centro da roda anda.

Em piso inclinado, normal e atrito são medidos em relação ao plano local. E num salto, o que manda é o impulso total: $m\,\Delta v=\int(\sum N-mg)\,dt$.

Tudo isso, já dentro do laço de simulação, está em [Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/). As cenas e o cálculo estático original estão no bloco 55 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

## Onde isso falha

O otimizador acredita na massa, no atrito e nos contatos que você informou. Se o piso estiver molhado e o μ real for metade, ele pede com toda a segurança uma força que não existe. Use um μ menor que o medido.

## Treino rápido

1. Com o corpo no meio, quanto carrega cada roda?
2. Quem empurra o tronco, se ele não tem motor nenhum?
3. Qual a diferença entre regra e tarefa no otimizador?
4. Por que ele não acelera para a frente sem inclinar?
5. Mandei a perna subir. A roda saiu do chão?

<details>

<summary>Respostas do treino</summary>

1. 49,05 N, metade do peso.
2. O chão, pelas pernas.
3. Regra é cumprida ou não há solução. Tarefa é um desejo com peso.
4. Porque o empurrão das rodas giraria o tronco, e pedimos que não girasse.
5. Só a força medida responde. O comando não prova nada.

</details>

## Exercícios

**1.** Em y = 0,20 m, qual a normal da roda menos carregada?

<details>

<summary>Resposta 1</summary>

98,1 × (0,5 − 0,4) = 9,81 N.

</details>

**2.** Em y = 0,24 m e μ = 0,6, essa roda consegue fazer 2 N de força lateral?

<details>

<summary>Resposta 2</summary>

Não. O teto é 0,6 × 1,962 = 1,18 N, e isso sem gastar atrito para andar. Quem tem de fazer a força é a outra roda.

</details>

**3.** Por que a segunda linha dá 106,1 N, e não 98,1 + 10 × 1 = 108,1 N?

<details>

<summary>Resposta 3</summary>

Porque só o tronco sobe. As pernas e rodas, 2 kg, continuam no chão: a perna telescópica estica. A massa acelerada é 8 kg.

</details>

**4.** Deixe o tronco girar quase de graça: troque `cp.sum_squares(a[3:6])` por `0.001 * cp.sum_squares(a[3:6])`. O pedido de 0,5 m/s² em x passa a ser atendido? E com `1e-6` no lugar de `0.001`?

<details>

<summary>Resposta 4</summary>

Quase nada. Com peso 0,001 saem 0,087 m/s², e o tronco já tomba a 6 rad/s². Com 10⁻⁶ saem 0,497 m/s², ao preço de 34 rad/s². O otimizador troca rotação por avanço, e um instante depois o controlador precisa lidar com isso. É aí que entra planejar no tempo, como no [MPC](/controle/mpc/).

</details>

**Próximo:** [P4 · Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/)
