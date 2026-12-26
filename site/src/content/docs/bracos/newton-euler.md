---
title: "4.11 · Newton–Euler e validação"
description: "Você deduziu a dinâmica do braço, programou e o robô simulado se mexe. Bonito. E se houver um sinal errado escondido em um termo que só aparece quando as duas juntas…"
---

Você deduziu a dinâmica do braço, programou e o robô simulado se mexe. Bonito. E se houver um sinal errado escondido em um termo que só aparece quando as duas juntas giram rápido? O gráfico continua bonito. O braço de verdade, não.

**Como saber se um modelo está certo?** Refaça a conta por outro caminho e compare. Neste capítulo o outro caminho é o de **Newton–Euler**: em vez de energia, forças, elo por elo. Depois colocamos os dois contra um simulador que ninguém aqui escreveu.

**Antes de começar:** [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) e a ideia de que [torque é força vezes braço](/fisica/rotacao-e-torque/).

## O braço, de novo

Tudo o que o código precisa está aqui. Duas hastes sem massa de 1 m, uma massa de 1 kg na ponta de cada uma, em um plano vertical com x para a frente e z para cima. O ângulo $a$ parte da **vertical de baixo** e $b$, do prolongamento do primeiro elo. O sentido positivo leva a massa para o x positivo.

Para cada elo, dois vetores de tamanho 1: a direção da haste, $e=(\operatorname{sen}\theta,-\cos\theta)$, e a direção perpendicular, para onde a massa vai quando o ângulo cresce, $n=(\cos\theta,\operatorname{sen}\theta)$. O ângulo $\theta$ é $a$ no primeiro elo e $a+b$ no segundo.

## Vai e volta

A ideia é a de uma fila de pessoas de mãos dadas. Para saber como o último acelera, comece pelo primeiro e vá somando. Para saber quanto o primeiro puxa, comece pelo último e volte.

```mermaid
flowchart LR
    A[Base] -->|velocidades e acelerações| B[Elo 1]
    B -->|velocidades e acelerações| C[Elo 2]
    C -->|força e momento| D[Cotovelo]
    D -->|força e momento| E[Ombro]
```

**Ida, da base à ponta.** A aceleração de cada massa é a da junta anterior mais duas parcelas: $\alpha\,n$, porque o giro está acelerando, e $-\omega^2e$, que aponta de volta para a junta e curva o caminho. Aqui $\omega$ e $\alpha$ são a velocidade e a aceleração angular do elo **em relação ao chão**: no segundo elo, somam-se as das duas juntas.

**Volta, da ponta à base.** A força em cada junta é a que acelera a sua massa mais tudo o que os elos seguintes pedem. O momento soma o que vem de fora com essa força vezes o comprimento do elo. Como o eixo da junta é perpendicular ao plano, esse momento já é o torque do motor.

## E o peso? O truque do elevador

Em um elevador que sobe acelerando, você se sente mais pesado. Aproveite: finja que a **base acelera para cima com** $g$ e esqueça a gravidade. Uma massa parada em um mundo sem peso, com o chão subindo a 9,81 m/s², precisa exatamente da força que seguraria o seu peso. A gravidade entra em uma única linha.

## Uma volta completa no lápis

Primeiro elo pendurado ($a=0$), cotovelo a 90°, tudo parado.

Ida: nada gira, então as duas massas têm a aceleração da base, 9,81 m/s² para cima. Volta: a massa 2 pede 9,81 N. Ela está 1 m para o lado do cotovelo, logo o torque no cotovelo é **9,81 N·m**. A massa 1 pede mais 9,81 N, e a força no ombro é 19,62 N. O primeiro elo está na vertical, e uma força vertical não faz torque ao longo dele. O ombro recebe só o que veio do cotovelo: **9,81 N·m**.

![À esquerda, as acelerações com a base "subindo". À direita, as forças somadas na volta.](/midia/ida-e-volta.png)

```python
import numpy as np

gravidade = 9.81

def cruz(r, f):
    """Momento de uma força f aplicada na posição r, no plano (N·m)."""
    return r[0] * f[1] - r[1] * f[0]

def newton_euler(a, b, va, vb, aa, ab, inercia=0.0):
    # Ida: da base para a ponta.
    angulos = [a, a + b]
    giros = [va, va + vb]
    aceleracoes_angulares = [aa, aa + ab]
    aceleracao = np.array([0.0, gravidade])      # a base "sobe" com g: truque do elevador
    hastes, aceleracoes = [], []
    for angulo, giro, alfa in zip(angulos, giros, aceleracoes_angulares):
        haste = np.array([np.sin(angulo), -np.cos(angulo)])
        lado = np.array([np.cos(angulo), np.sin(angulo)])
        aceleracao = aceleracao + alfa * lado - giro**2 * haste
        hastes.append(haste)
        aceleracoes.append(aceleracao)

    # Volta: da ponta para a base.
    forca = np.zeros(2)
    momento = 0.0
    torques = [0.0, 0.0]
    for elo in (1, 0):
        forca = forca + 1.0 * aceleracoes[elo]   # massa de 1 kg
        momento = momento + cruz(hastes[elo], forca) + inercia * aceleracoes_angulares[elo]
        torques[elo] = momento
    return np.array(torques)

print("parado, 90° no cotovelo:", newton_euler(0, np.pi / 2, 0, 0, 0, 0).round(4), "N·m")
print("com velocidades 1 e 0,6:", newton_euler(0, np.pi / 2, 1, 0.6, 0, 0).round(4), "N·m")
```

Saída:

```
parado, 90° no cotovelo: [9.81 9.81] N·m
com velocidades 1 e 0,6: [ 8.25 10.81] N·m
```

A primeira linha é a conta do lápis. Na segunda, as juntas giram a velocidade constante e o torque mudou em (−1,56; +1,00) N·m. Ninguém está acelerando as juntas. São os termos centrífugos e de Coriolis, que nesta conta aparecem sozinhos, dentro de $-\omega^2e$.

![Mesmo com taxas constantes de 1 e 0,6 rad/s, os termos de velocidade pedem torque. Os valores mudam com a postura. A numeração na imagem é de uma edição anterior.](/midia/a21.png)

A cena está em [HD-03-Multicorpos.mp4](/midia/hd-03-multicorpos.mp4), em **01:15**.

Faça a ida e depois a volta. Com o giro em zero, é a conta do lápis. Com 1 rad/s, é a segunda linha da saída.

<cena-3d nome="vai-e-volta"></cena-3d>

## Contra Lagrange, em 40 casos

As fórmulas de energia do capítulo anterior, para o mesmo braço, eram

$$
M=\begin{bmatrix}3+2\cos b&1+\cos b\\1+\cos b&1\end{bmatrix},\quad
h=\operatorname{sen}b\begin{bmatrix}-2\dot a\dot b-\dot b^2\\\dot a^2\end{bmatrix},\quad
G=g\begin{bmatrix}2\operatorname{sen}a+\operatorname{sen}(a+b)\\\operatorname{sen}(a+b)\end{bmatrix}
$$

Sorteie posturas, velocidades e acelerações. Poses "redondas", com ângulo zero, escondem erros, porque zeram senos. Números feios não perdoam. Testamos também a volta: com o torque calculado, a dinâmica direta tem de devolver a aceleração de partida.

```python
def matrizes(a, b, va, vb):
    M = np.array([[3 + 2 * np.cos(b), 1 + np.cos(b)], [1 + np.cos(b), 1.0]])
    h = np.sin(b) * np.array([-2 * va * vb - vb**2, va**2])
    G = gravidade * np.array([2 * np.sin(a) + np.sin(a + b), np.sin(a + b)])
    return M, h, G

sorteio = np.random.default_rng(17)
casos = sorteio.normal(size=(40, 6))
pior_torque, pior_aceleracao = 0.0, 0.0
for a, b, va, vb, aa, ab in casos:
    M, h, G = matrizes(a, b, va, vb)
    aceleracao = np.array([aa, ab])
    recursivo = newton_euler(a, b, va, vb, aa, ab)
    lagrange = M @ aceleracao + h + G
    de_volta = np.linalg.solve(M, recursivo - h - G)
    pior_torque = max(pior_torque, np.abs(recursivo - lagrange).max())
    pior_aceleracao = max(pior_aceleracao, np.abs(de_volta - aceleracao).max())
print(f"40 casos: maior diferença {pior_torque:.1e} N·m, ida e volta {pior_aceleracao:.1e} rad/s²")
```

Saída:

```
40 casos: maior diferença 7.1e-15 N·m, ida e volta 6.7e-15 rad/s²
```

Diferença na décima quinta casa: puro arredondamento. Duas deduções que não compartilham uma linha de conta chegaram ao mesmo lugar.

**Mude e preveja:** troque o sinal de `giro**2 * haste` e rode os 40 casos. Depois rode só com `va = vb = 0`. Em qual dos dois testes o erro aparece?

<details>

<summary>O que aconteceu aqui</summary>

Nos 40 casos com velocidade, a diferença pula para 15 N·m. Com `va = vb = 0`, ela fica em $10^{-14}$, e o erro passa despercebido: o termo que você estragou é multiplicado por zero.

Teste parado não acha erro de movimento.

</details>

## Contra o MuJoCo

Os dois métodos vieram da mesma cabeça e do mesmo desenho. Se o desenho estiver errado, os dois erram juntos. Por isso vale um terceiro juiz. O [MuJoCo](/robo-real/mujoco/) calcula a dinâmica por conta própria, a partir de uma descrição do braço. (O capítulo dele abre a Parte 7. Se ainda não instalou, siga [Preparar o ambiente](/apendices/ambiente/) ou só leia a saída.)

Há uma pegadinha. O simulador não aceita massa sem tamanho; usamos esferas de 5 cm de raio. Uma esfera que gira tem inércia própria, $\frac25mr^2$ = 0,001 kg·m². É pouquinho. Será que faz falta?

```python
import mujoco

xml = """
<mujoco>
  <option gravity="0 0 -9.81"/>
  <worldbody>
    <body>
      <joint type="hinge" axis="0 -1 0"/>
      <geom type="sphere" size=".05" mass="1" pos="0 0 -1" contype="0" conaffinity="0"/>
      <body pos="0 0 -1">
        <joint type="hinge" axis="0 -1 0"/>
        <geom type="sphere" size=".05" mass="1" pos="0 0 -1" contype="0" conaffinity="0"/>
      </body>
    </body>
  </worldbody>
</mujoco>
"""
modelo = mujoco.MjModel.from_xml_string(xml)
dados = mujoco.MjData(modelo)
inercia_esfera = 2 / 5 * 1.0 * 0.05**2

for nome, inercia in [("com a inércia das esferas", inercia_esfera), ("massas pontuais", 0.0)]:
    pior = 0.0
    for a, b, va, vb, aa, ab in casos:
        dados.qpos[:] = [a, b]
        dados.qvel[:] = [va, vb]
        dados.qfrc_applied[:] = newton_euler(a, b, va, vb, aa, ab, inercia)
        mujoco.mj_forward(modelo, dados)
        pior = max(pior, np.abs(dados.qacc - [aa, ab]).max())
    print(f"{nome}: maior erro de aceleração {pior:.1e} rad/s²")
```

Saída, no MuJoCo 3.3.7:

```
com a inércia das esferas: maior erro de aceleração 1.4e-14 rad/s²
massas pontuais: maior erro de aceleração 8.0e-03 rad/s²
```

Com a inércia das esferas, concordância até o arredondamento. Sem ela, um erro de 0,008 rad/s². Pequeno, mas centenas de bilhões de vezes maior que o arredondamento. Quando dois modelos discordam por pouco, não aumente a tolerância do teste. Procure a física que falta; quase sempre há uma.

O eixo `0 -1 0` faz o ângulo positivo levar a massa para o x positivo, como no nosso desenho. Com `0 1 0`, todos os sinais inverteriam.

## De brinde, a matriz de massa

O vai e volta entrega torques, não a matriz $M$. Mas dá para extraí-la. Com velocidade zero, o torque é $M\ddot q+G$. Peça aceleração 1 em uma junta e 0 na outra, desconte o peso, e o que sobra é uma coluna de $M$:

```python
def colunas_da_matriz(a, b):
    peso = newton_euler(a, b, 0, 0, 0, 0)
    primeira = newton_euler(a, b, 0, 0, 1, 0) - peso
    segunda = newton_euler(a, b, 0, 0, 0, 1) - peso
    return np.column_stack([primeira, segunda])

print(colunas_da_matriz(0.4, np.pi / 2).round(6))
```

Saída:

```
[[3. 1.]
 [1. 1.]]
```

Bateu com a fórmula para 90°. E sem uma derivada sequer.

## Por que os robôs usam este caminho

Com 2 juntas, tanto faz. Com 7 ou 30, as fórmulas de Lagrange abertas viram páginas. O vai e volta gasta o mesmo punhado de contas por elo: dobrou o número de elos, dobrou o tempo. É por isso que muitos controladores de braço calculam torque assim, centenas de vezes por segundo ou mais. O nome em inglês é *recursive Newton–Euler algorithm*, ou **RNEA**.

Para a matriz de massa e para a simulação há parentes próximos: [CRBA: matriz de massa recursiva](/aprofundamentos/crba/) e [ABA: dinâmica direta recursiva](/aprofundamentos/aba/).

## Onde isso falha

Nosso código é plano. Em 3D, a inércia de um corpo é uma matriz e a equação do giro ganha um termo novo, $I\alpha+\omega\times I\omega$, assunto de [Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/). E concordar com o simulador prova que a **conta** está certa, não que o **robô** é assim. Massa errada na balança, atrito e folga só aparecem na bancada.

## Treino rápido

1. Em que ordem se somam as forças?
2. O ombro gira a 1 rad/s e o cotovelo a 0,5 rad/s. A quanto gira o segundo elo em relação ao chão?
3. Uma massa a 1 m da junta gira a 2 rad/s constantes. Qual a aceleração?
4. Uma massa de 2 kg parada. Que força a base que "sobe" pede?
5. Dobrou o número de elos. E o tempo de conta?

<details>

<summary>Respostas do treino</summary>

1. Da ponta para a base.
2. 1,5 rad/s.
3. 4 m/s², apontando para a junta.
4. 2 × 9,81 = 19,62 N.
5. Dobra também.

</details>

## Exercícios

**1.** Braço esticado na horizontal, parado ($a$ = 90°, $b$ = 0). Faça a ida e a volta no lápis. Quais os torques?

**2.** Braço pendurado e esticado ($a=b=0$), ombro a 1 rad/s constante. A força na junta do ombro aumenta? O torque aumenta?

**3.** Com aceleração (1, 0) rad/s², qual a diferença de torque entre esferas e massas pontuais?

**4.** Seu teste com Lagrange passa sempre que as velocidades são zero e falha quando não são. Onde está o erro?

**5.** Como mudar a função para um braço em um satélite, sem peso? E para um braço de cabeça para baixo, preso no teto?

<details>

<summary>Resposta 1</summary>

Cada massa pede 9,81 N para cima. Cotovelo: 9,81 × 1 = **9,81 N·m**. Ombro: 9,81 + 19,62 × 1 = **29,43 N·m**. São os mesmos valores de G no capítulo anterior.

</details>

<details>

<summary>Resposta 2</summary>

A força aumenta: as massas pedem 1 e 2 N a mais para fazer a curva, somando 3 N além dos 19,62 N do peso. O torque continua **zero**, porque essas forças estão ao longo das hastes. Isso importa para o rolamento, não para o motor.

</details>

<details>

<summary>Resposta 3</summary>

As duas esferas giram a 1 rad/s². O cotovelo sente uma: **0,001 N·m**. O ombro sente as duas: **0,002 N·m**.

</details>

<details>

<summary>Resposta 4</summary>

Nos termos de velocidade: o −ω²e do vai e volta ou o vetor h. Peso e matriz de massa já foram aprovados pelo teste parado. Confira se usou a velocidade total do segundo elo, a soma das duas taxas.

</details>

<details>

<summary>Resposta 5</summary>

No satélite, comece com aceleração da base igual a zero. No teto, nada muda: "pendurado" continua sendo a vertical de baixo, e o peso aponta para o mesmo lado. Só a base mudou de lugar.

</details>

**Próximo:** [4.12 · Vínculos, reações e forças de contato](/bracos/vinculos/)
