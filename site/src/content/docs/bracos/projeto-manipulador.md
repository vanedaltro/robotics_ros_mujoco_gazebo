---
title: "4.19 · Projeto · Manipulador de seis juntas"
description: "A ponta do braço chega ao lugar certo, com a orientação certa e sem estourar nenhum motor. No meio do caminho, o cotovelo acerta uma bola que ninguém avisou que…"
---

A ponta do braço chega ao lugar certo, com a orientação certa e sem estourar nenhum motor. No meio do caminho, o cotovelo acerta uma bola que ninguém avisou que estava ali. O que o seu programa verificou, e o que ele esqueceu?

Neste projeto você junta quase tudo da Parte 4: monta um braço de seis juntas, resolve a cinemática inversa, segue uma trajetória suave por torque e testa colisão.

**Antes de começar:** [Jacobiano e singularidades](/bracos/jacobiano/), [Rotações em 3D](/bracos/rotacoes-3d/) e [Trajetórias suaves](/bracos/trajetorias/).

## Por que seis juntas?

Uma pose no espaço tem seis números: três de posição e três de orientação. Com seis juntas, dá para acertar todos, desde que o alvo esteja ao alcance e o braço não esteja em uma postura singular.

![Braço de seis juntas buscando uma pose](/midia/d38.png)

*Observe a ponta e também a orientação dela. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Trajetórias, a partir de 02:00](/midia/hd-04-trajetorias.mp4).*

O nosso braço tem eixos z, y, y, x, y, x e elos de 35, 45, 38, 12, 13 e 12 cm. A soma é 1,55 m. Um alvo a 3 m está fora de alcance, e isso se descobre com uma soma, antes de qualquer iteração.

## Etapa 1 · Onde está a ponta?

Percorra o braço da base à ponta. Em cada junta, gire o referencial em torno do eixo dela e ande o comprimento do elo. Guarde a origem $o_i$ e o eixo $z_i$ de cada junta, já no referencial da base.

Isso entrega o Jacobiano de graça. Se só a junta $i$ gira a 1 rad/s, a ponta $p$ descreve um círculo em torno do eixo, e a ferramenta gira com ele:

$$
J_{v,i}=z_i\times(p-o_i),\qquad J_{\omega,i}=z_i
$$

Cada junta é uma coluna. As três primeiras linhas são velocidade da ponta e as três últimas, velocidade angular.

### Outro caminho: produto de exponenciais

Você também pode partir da pose $M_0$ da ferramenta com o braço em repouso e mover uma junta por vez, começando pela **última**. Cada movimento multiplica o resultado pela esquerda, até chegar à base:

$$
T(q)=e^{S_1q_1}e^{S_2q_2}\cdots e^{S_nq_n}M_0
$$

$S_i$ é a matriz que descreve o eixo da junta $i$ no repouso, e $e^{S_iq_i}$ é girar $q_i$ em torno dele. É o parafuso do aprofundamento de [Rotações em 3D](/bracos/rotacoes-3d/). Se você pulou aquela parte, leve só a ideia: um giro depois do outro. Teste no papel com dois elos de 1 m, $q_1=90°$ e $q_2=-90°$. A segunda junta gira a ponta, de (2, 0) para (1, −1), em torno de (1, 0). A primeira leva (1, −1) para (1, 1). O programa concorda:

```python
import numpy as np
from scipy.linalg import expm

def gerador(a):
    return np.array([[0, -1, 0], [1, 0, -a], [0, 0, 0]], float)   # giro em torno de (a, 0)

repouso = np.eye(3)
repouso[0, 2] = 2                                 # ponta em (2, 0) com q = 0
T = expm(gerador(0) * np.pi / 2) @ expm(gerador(1) * -np.pi / 2) @ repouso
print(T.round(3) + 0.0)
```

```text
[[1. 0. 1.]
 [0. 1. 1.]
 [0. 0. 1.]]
```

A última coluna diz (1, 1), e a parte 2 × 2 diz que a ferramenta voltou à orientação original.

## Etapa 2 · Quão errado eu estou?

Para a posição, subtraia. Para a orientação, não: subtrair matrizes de rotação não dá uma rotação. Pergunte qual giro leva a orientação atual $R$ até a desejada $R_d$. É $R_dR^T$, e o vetor de rotação dele é o erro.

:::note

$R_dR^T$ mede o erro no referencial da **base**, e combina com o Jacobiano acima. $R^TR_d$ mede no referencial da **ferramenta** e pede outro Jacobiano. Misturar os dois faz o braço dançar sem convergir. Escolha um e anote.

:::

O passo é o dos mínimos quadrados amortecidos, com um freio $\lambda$:

$$
\Delta q=J^T(JJ^T+\lambda^2I)^{-1}e
$$

Ainda limitamos o tamanho do passo a 0,12 rad, porque o Jacobiano só vale perto de onde foi calculado.

```python
import numpy as np
from scipy.spatial.transform import Rotation

eixos = np.eye(3)[[2, 1, 1, 0, 1, 0]]       # z, y, y, x, y, x
elos = np.array([[0, 0, 0.35], [0.45, 0, 0], [0.38, 0, 0],
                 [0.12, 0, 0], [0.13, 0, 0], [0.12, 0, 0]])   # m

def cinematica(q):
    ponta = np.zeros(3)
    R = np.eye(3)
    origens = []
    eixos_mundo = []
    for angulo, eixo, elo in zip(q, eixos, elos):
        origens.append(ponta.copy())
        eixos_mundo.append(R @ eixo)
        R = R @ Rotation.from_rotvec(angulo * eixo).as_matrix()
        ponta = ponta + R @ elo
    colunas = [np.r_[np.cross(z, ponta - o), z] for z, o in zip(eixos_mundo, origens)]
    return ponta, R, np.column_stack(colunas)

def erro_de_pose(q, ponta_alvo, R_alvo):
    ponta, R, _ = cinematica(q)
    giro = Rotation.from_matrix(R_alvo @ R.T).as_rotvec()
    return np.r_[ponta_alvo - ponta, giro]

q = np.array([-0.35, -0.95, 1.36, 0.15, -0.55, 0.10])
ponta_alvo, R_alvo, _ = cinematica([0.6, -0.75, 1.05, 0.85, -0.65, -0.6])

direcao = np.arange(6) / 10                 # teste do Jacobiano
p0, R0, J = cinematica(q)
p1, R1, _ = cinematica(q + 1e-6 * direcao)
numerico = np.r_[p1 - p0, Rotation.from_matrix(R1 @ R0.T).as_rotvec()] / 1e-6
print("maior diferença no Jacobiano:", f"{abs(numerico - J @ direcao).max():.1e}")

for iteracao in range(150):
    erro = erro_de_pose(q, ponta_alvo, R_alvo)
    if iteracao % 4 == 0 or np.linalg.norm(erro) < 1e-6:
        print(f"{iteracao:2d}  posição {np.linalg.norm(erro[:3]):.2e} m  rotação {np.linalg.norm(erro[3:]):.2e} rad")
    if np.linalg.norm(erro) < 1e-6:
        break
    J = cinematica(q)[2]
    passo = J.T @ np.linalg.solve(J @ J.T + 0.035**2 * np.eye(6), erro)
    q = q + passo / max(1, np.linalg.norm(passo) / 0.12)

print("menor valor singular na chegada:", round(np.linalg.svd(cinematica(q)[2], compute_uv=False)[-1], 4))
print("alcance máximo:", round(np.linalg.norm(elos, axis=1).sum(), 2), "m")
```

```text
maior diferença no Jacobiano: 1.7e-07
 0  posição 8.36e-01 m  rotação 5.48e-01 rad
 4  posição 5.84e-01 m  rotação 3.83e-01 rad
 8  posição 3.18e-01 m  rotação 2.07e-01 rad
12  posição 9.06e-02 m  rotação 5.69e-02 rad
16  posição 1.66e-05 m  rotação 7.06e-06 rad
17  posição 7.98e-07 m  rotação 3.34e-07 rad
menor valor singular na chegada: 0.1559
alcance máximo: 1.55 m
```

Até a iteração 12, o limite de passo segura a corrida. Depois o erro despenca. Repare no teste do Jacobiano, na primeira linha: faça sempre, porque um sinal trocado ali vira horas de confusão depois.

![Erro de posição e de orientação por iteração](/midia/d39.png)

*O eixo vertical mostra a ordem de grandeza. Os erros linear e angular aparecem separados. A numeração na imagem é de uma edição anterior, e um índice da fórmula ficou cortado: é a parte linear do Jacobiano, J com índice v, i.*

### Metros contra radianos

O código somou metros com radianos como se fossem iguais. Funciona, mas é uma escolha escondida. Se a ferramenta tem 20 cm, um erro de 0,05 rad move a ponta dela 1 cm. Então faz sentido multiplicar os radianos por $L=0{,}2$ m antes de somar. Com $W=\mathrm{diag}(1,1,1,L,L,L)$, o passo vira

$$
(J^TW^TWJ+\lambda^2I)\,\Delta q=J^TW^TWe
$$

Veja o que o freio e os pesos fazem perto de uma singularidade, em um Jacobiano inventado cuja última direção quase não existe (0,001):

```python
import numpy as np

J = np.diag([0.6, 0.5, 0.35, 1.0, 0.7, 0.001])
erro = np.array([0.01, 0, 0, 0, 0, 0.05])        # 1 cm e 0,05 rad
pesos = np.diag([1, 1, 1, 0.2, 0.2, 0.2])        # L = 0,2 m
WJ = pesos @ J
direto = np.linalg.solve(J, erro)
amortecido = np.linalg.solve(WJ.T @ WJ + 0.03**2 * np.eye(6), WJ.T @ pesos @ erro)
print("inversão direta:", direto.round(4))
print("com pesos e freio:", amortecido.round(5))
```

```text
inversão direta: [1.67e-02 0.00e+00 0.00e+00 0.00e+00 0.00e+00 5.00e+01]
com pesos e freio: [0.01663 0.      0.      0.      0.      0.00222]
```

A inversão direta manda a última junta girar **50 rad**, quase oito voltas, para corrigir 3 graus. Com o freio, ela praticamente desiste dessa direção e corrige o resto. Desistir, aqui, é a resposta sensata.

## Etapa 3 · Mover por torque

Esta etapa usa um controle que você só vai estudar na Parte 5. Por enquanto, basta a ideia: o modelo calcula o torque para o movimento pedido, e uma mola com amortecedor corrige o erro.

Agora o braço ganha massa: seis cápsulas de 0,35 kg, no MuJoCo. A referência é um perfil quíntico de 2 s nas juntas. O controle é o torque calculado de [Feedforward e torque calculado](/controle/feedforward/): aceleração desejada, mais 225 vezes o erro de posição, mais 30 vezes o de velocidade, tudo multiplicado pela matriz de massa, somando gravidade e termos de velocidade. Cada motor aguenta 25 N·m.

Por que 225 e 30? O erro passa a obedecer a $\ddot e+30\dot e+225e=0$, que é $(s+15)^2$: volta sem oscilar, com constante de tempo de 1/15 s.

## Etapa 4 · A bola no caminho

Repita o ensaio com uma esfera de 10 cm de raio em (0,70; 0,14; 0,50) m. A simulação para no primeiro contato.

Extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e rode na pasta que contém `veiculos.py`. A instalação está em [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

```python
from veiculos import braco

for obstaculo in [False, True]:
    ensaio = braco(obstaculo)
    tempo = ensaio[-1, 0]
    contatos = int(ensaio[-1, 19])
    pico = abs(ensaio[:, 13:19]).max()
    print(f"obstáculo: {obstaculo}  fim em {tempo:.3f} s  contatos: {contatos}  pico de torque: {pico:.2f} N·m")
```

```text
obstáculo: False  fim em 2.999 s  contatos: 0  pico de torque: 11.27 N·m
obstáculo: True  fim em 0.931 s  contatos: 1  pico de torque: 10.71 N·m
```

![Um elo do braço encosta na barreira](/midia/experimento-7.png)

*O contato é de um elo, e não da ponta. ▶ [Vídeo · Movimento, a partir de 01:30](/midia/movimento.mp4).*

![Resultados numéricos do ensaio com barreira](/midia/ensaio-4.png)

No instante da batida, em 0,931 s, a ferramenta está perto de (1,000; 0,002; 0,609) m, longe da esfera. Um programa que só vigiasse a ponta diria que está tudo bem. **Verifique todos os elos, ao longo de todo o caminho.** Aqui o ensaio detecta e para. Achar um desvio é outro problema, o de [Planejamento de caminho e busca em grafos](/robos-moveis/planejamento/) e, para o braço inteiro, o do [MoveIt](/visao/moveit/).

Vigie primeiro só a ponta, depois o braço inteiro:

<cena-3d nome="cotovelo-na-bola"></cena-3d>

## Etapa 5 · Essa postura aguenta o peso?

Duas posturas podem alcançar o mesmo ponto e ceder de formas muito diferentes. Trate cada junta como uma mola de rigidez $K$. Uma força $F$ na ponta gera torque $J^TF$, que torce as juntas em $K^{-1}J^TF$, que move a ponta:

$$
\delta x=JK^{-1}J^TF
$$

Em um braço de dois elos de 1 m, com 5 N para baixo na ponta:

```python
import numpy as np

K = np.diag([200.0, 100.0])                 # rigidez das juntas (N·m/rad)
forca = np.array([0.0, -5.0])               # peso na ponta (N)
for nome, a, b in [("dobrado", 0.3, 1.6), ("esticado", 0.3, 0.1)]:
    J = np.array([[-np.sin(a) - np.sin(a + b), -np.sin(a + b)],
                  [np.cos(a) + np.cos(a + b), np.cos(a + b)]])
    desvio = J @ np.linalg.solve(K, J.T @ forca)
    print(nome, (1000 * desvio).round(1), "mm")
```

```text
dobrado [  4.3 -15.2] mm
esticado [  50.1 -130.4] mm
```

Esticado, ele cede quase nove vezes mais para baixo. A conta ignora a flexão dos próprios elos e supõe pequenos deslocamentos.

**Experimente:** no código da Etapa 2, tire o limite de passo e conte as iterações. Depois tire também o freio.

<details>

<summary>O que aconteceu aqui</summary>

Sem o limite de passo, cai de 17 para 7 iterações. Sem o freio também, para 6.

Então para que servem? Aqui o braço está longe da singularidade, e o robô é só uma conta. Num braço de verdade, um passo sem limite é um tranco. E perto da singularidade, sem freio, o tranco é enorme.

</details>

## Onde isso falha

A cinemática inversa por iterações acha **uma** solução, a mais próxima do chute inicial. Pode ser a que atravessa a mesa. Ela também não conhece limites de junta nem obstáculos, a menos que você os inclua, como em [Restrições e programação quadrática](/controle/programacao-quadratica/).

## Treino rápido

1. Alvo a 2 m da base. Vale a pena iterar?
2. Você mediu a rotação com $R_dR^T$. O Jacobiano fica em que eixos?
3. Junta de 100 N·m/rad com torque de 5 N·m. Quanto ela torce?
4. O que o freio λ faz perto de uma singularidade?
5. A ponta passou longe da bola. O caminho está livre?

<details>

<summary>Respostas do treino</summary>

1. Não. O alcance é 1,55 m.
2. Nos da base.
3. 0,05 rad.
4. Desiste da direção perdida em vez de pedir 50 rad.
5. Só se todos os elos também passaram.

</details>

## Entregue

**1.** O teste do Jacobiano por diferenças finitas, com três direções diferentes.

**2.** A tabela de erros de posição e orientação, separados, por iteração. Explique por que uma soma única esconderia informação.

**3.** Uma tentativa com alvo a 3 m. O que o seu programa deve fazer, e o que ele faz se você não testar o alcance?

**4.** Mova a esfera 30 cm para o lado e diga se o contato some. Que outros pontos do braço você verificaria?

<details>
<summary>Resposta 1</summary>

Com passo de 1e−6, espere diferenças perto de 1e−7. Diferença de ordem 1 indica sinal ou referencial trocado. Se só a metade de baixo errar, o suspeito é o erro de orientação.

</details>

<details>
<summary>Resposta 2</summary>

Metros e radianos não se somam sem um comprimento de referência. Uma norma de 0,05 pode ser 5 cm fora do lugar ou 3 graus de inclinação, e a tarefa pode tolerar só um deles.

</details>

<details>
<summary>Resposta 3</summary>

Deve recusar antes de iterar, porque 3 m > 1,55 m. Sem o teste, as 150 iterações acabam com um erro grande de posição. Um programa sem limite de iterações ficaria preso ali. O teste é necessário, mas não suficiente: um alvo dentro de 1,55 m ainda pode ser inalcançável com a orientação pedida.

</details>

<details>
<summary>Resposta 4</summary>

Não some, para nenhum dos dois lados. Com a esfera em y = 0,44 m, o braço bate mais tarde, em 1,384 s. Em y = −0,16 m, ele já começa encostado. Para livrar o caminho, 5 cm para baixo bastam. Verifique cada cápsula inteira, o braço contra ele mesmo, a base e a ferramenta com o que ela carrega.

</details>

**Material para baixar:** [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [5.1 · O que é uma malha de controle](/controle/malha-de-controle/)
