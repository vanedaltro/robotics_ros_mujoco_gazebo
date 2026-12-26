---
title: "9.23 · Falhas de sensores e atuadores"
description: "Um drone de oito rotores está parado no ar. Um rotor morre. Primeira ideia: os outros sete dividem o peso. A soma das forças fica perfeita, e o drone capota assim mesmo."
---

Um drone de oito rotores está parado no ar. Um rotor morre. Primeira ideia: os outros sete dividem o peso. A soma das forças fica perfeita, e o drone capota assim mesmo.

Faltou combinar com o braço de alavanca. Neste capítulo você calcula o que ainda dá para fazer com o que sobrou, decide quando acreditar que algo quebrou e descobre por que um limite de força pode acabar com uma solução bonita no papel.

**Antes de começar:** [Matrizes e sistemas lineares](/matematica/matrizes/), [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/) e [Restrições e programação quadrática](/controle/programacao-quadratica/). Se quiser saber de onde vem a matriz de mistura, ela é deduzida em [Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/), na trilha de voo. Não precisa ler antes.

## Por que oito rotores?

Um drone precisa comandar quatro coisas: o empuxo total e três torques, de rolagem, arfagem e guinada. Com quatro rotores, são quatro forças para quatro pedidos. Perdeu um, sobram três forças: não dá mais para atender a quatro pedidos independentes. Em geral, a primeira a ser sacrificada é a guinada, e o drone passa a girar em torno de si.

Com oito, há **redundância**: sobra atuador. É com ele que vamos trabalhar. Massa de 2 kg, braços de 0,32 m, rotores numerados de 0 a 7, o zero na frente, um a cada 45°.

Cada rotor $i$ faz uma força $f_i$ para cima, no ângulo $\alpha_i$. O efeito dele cabe em uma coluna:

$$
B_i=\begin{bmatrix}1\\ \ell\sin\alpha_i\\ -\ell\cos\alpha_i\\ 0{,}035\,(-1)^i\end{bmatrix},\qquad y=Bf
$$

De cima para baixo: empuxo, torque em x, torque em y e torque de guinada. O sinal alternado na última linha existe porque rotores vizinhos giram em sentidos opostos.

**Na mão.** Pairando, cada rotor faz $2\times9{,}81/8=2{,}4525$ N. O rotor 0 está em $\alpha=0$, então contribui com $-0{,}32\times2{,}4525=-0{,}785$ N·m no torque em y. Se ele para, essa parcela some, e sobra $+0{,}785$ N·m: o nariz cai. Com inércia de 0,14 kg·m², são $0{,}785/0{,}14=5{,}6$ rad/s² de aceleração angular.

```python
import numpy as np

BRACO = 0.32          # m
GUINADA = 0.035       # N m por N
PESO = 2.0 * 9.81     # N
i = np.arange(8)
angulo = i * np.pi / 4
B = np.vstack([np.ones(8),
               BRACO * np.sin(angulo),
               -BRACO * np.cos(angulo),
               GUINADA * (-1.0) ** i])

pairar = np.full(8, PESO / 8)
quebrado = pairar.copy()
quebrado[0] = 0
print("normal:         ", (B @ pairar).round(3) + 0)
print("rotor 0 parado: ", (B @ quebrado).round(3) + 0)
igual = np.full(8, PESO / 7)
igual[0] = 0
print("peso / 7 iguais:", (B @ igual).round(3) + 0)
```

```text
normal:          [19.62  0.    0.    0.  ]
rotor 0 parado:  [17.168  0.     0.785 -0.086]
peso / 7 iguais: [19.62   0.     0.897 -0.098]
```

Olha a última linha. O peso está certo, e o torque ficou **pior** que antes de "consertar".

## Redistribuir direito

Queremos as forças dos sete rotores saudáveis, $f$, tais que $Af=y$, em que $A$ é $B$ sem a coluna do morto. São quatro equações e sete incógnitas: há infinitas soluções. Escolhemos a de menor soma de quadrados, a pseudoinversa de [Soluções de sobra](/matematica/minimos-quadrados/). Lá ela veio pronta; aqui vai a dedução.

Com o multiplicador de Lagrange $\lambda$:

$$
\mathcal L=\tfrac12f^\top f+\lambda^\top(y-Af)\ \Rightarrow\ f=A^\top\lambda\ \Rightarrow\ AA^\top\lambda=y
$$

$$
f^\star=A^\top(AA^\top)^{-1}y
$$

Essa matriz é a **pseudoinversa**, que o NumPy já calcula:

```python
saudaveis = B[:, 1:]
pedido = np.array([PESO, 0, 0, 0])
forcas = np.linalg.pinv(saudaveis) @ pedido
print("posto:", np.linalg.matrix_rank(saudaveis))
print("forças dos rotores 1 a 7 (N):", forcas.round(2))
print("resultado:", (saudaveis @ forcas).round(3) + 0)
```

```text
posto: 4
forças dos rotores 1 a 7 (N): [3.32 3.68 1.59 2.45 1.59 3.68 3.32]
resultado: [19.62  0.    0.    0.  ]
```

Os vizinhos do morto trabalham mais, e os rotores 3 e 5, lá atrás, aliviam. O **posto** 4 quer dizer que ainda dá para comandar as quatro saídas separadamente.

![Octocóptero com um rotor vermelho parado e barras de força diferentes nos outros](/midia/t75.png)

*As barras são as forças; o rotor vermelho perdeu a tração. O "75" gravado é a numeração de uma edição anterior.* [Animação 3D](/midia/t75.mp4)

## O posto não conhece o limite do motor

Nenhum rotor puxa para baixo, e estes chegam a 6 N no máximo. O problema de verdade é

$$
\min_{0\le f_i\le6}\ \|W(Af-y)\|^2
$$

O peso $W$ importa quando não dá para atender tudo: ele diz o que ceder primeiro. Sem ele, estamos comparando N com N·m, laranja com parafuso. Divida cada linha pelo erro que você tolera nela.

Até quantos rotores podem parar e o drone ainda pairar? Teste todas as combinações:

```python
from itertools import combinations
from scipy.optimize import lsq_linear

for quantos in (1, 2, 3):
    pode = 0
    casos = list(combinations(range(8), quantos))
    for parados in casos:
        ativos = np.delete(B, parados, axis=1)
        solucao = lsq_linear(ativos, pedido, bounds=(0, 6))
        erro = np.linalg.norm(ativos @ solucao.x - pedido)
        pode += erro < 1e-3
    print(f"{quantos} rotor(es) parado(s): paira em {pode} de {len(casos)} combinações")
```

```text
1 rotor(es) parado(s): paira em 8 de 8 combinações
2 rotor(es) parado(s): paira em 20 de 28 combinações
3 rotor(es) parado(s): paira em 16 de 56 combinações
```

Com um, sempre. Com dois, depende de **quais**. E "paira" aqui é só o equilíbrio parado: pode não sobrar força nenhuma para reagir a uma rajada.

<cena-3d nome="octo-sem-rotor"></cena-3d>

O pior segundo rotor é o que está a 90° do primeiro. O rotor que ficou entre os dois bate no teto de 6 N, e o empuxo não chega ao peso. Com o do lado oposto, o drone continua simétrico, e sobra folga.

## Como saber que quebrou?

Redistribuir é a parte fácil. A difícil é decidir **que** falhou e **quem** falhou.

No ensaio do livro, um sensor informa a força do rotor 0. A regra: se pedi mais de 1 N e recebi menos de 0,1 N, suspeito. Seis suspeitas seguidas, confirmo e travo o diagnóstico. Uma leitura boa zera a contagem.

A 200 leituras por segundo, a falha em 2,000 s é confirmada na sexta leitura, em 2,025 s. É uma troca: exigir mais leituras evita alarme falso e aumenta o tempo caindo.

E se quem morreu foi o **sensor** de força? Ele marca zero, o rotor está ótimo, e o programa desliga um motor saudável. Por isso, confirme com outra fonte: corrente, rotação ou a aceleração angular que apareceu no giroscópio. Quando o suspeito é um sensor de posição, a comparação é com a previsão do filtro, assunto de [Sensores imperfeitos e perda de posição](/estimacao/sensores-imperfeitos/).

```mermaid
stateDiagram-v2
  [*] --> Normal
  Normal --> Suspeito: pedi força e não veio
  Suspeito --> Normal: leitura boa
  Suspeito --> Confirmado: 6 leituras seguidas
  Confirmado --> Confirmado: redistribuir e não voltar atrás
```

## O voo

O programa `p75.py` simula altitude e atitude completas. O controle de altura compensa a inclinação:

$$
T=\frac{m\,[g+6(10-z)-4\dot z]}{\max(0{,}5;\ R_{33})}
$$

$R_{33}$ é a fração do empuxo que aponta para cima. O limite de 0,5 evita dividir por quase zero se o drone tombar. O de atitude é um PD no erro de rotação, com a compensação giroscópica do corpo rígido:

$$
M=J\,[-70\,\text{erro de rotação}-15\,\omega]+\omega\times J\omega
$$

Os motores respondem com constante de tempo de 40 ms.

| | Altura mínima | Altura final | Maior inclinação em y |
|---|---:|---:|---:|
| Com redistribuição | 9,984 m | 10,000 m | 1,4° |
| Sem redistribuição | 9,575 m | 9,592 m | 9,8° |

![Altura no tempo: com redistribuição quase não cai; sem ela perde 40 cm e não volta](/midia/p75.png)

*Verde: com redistribuição. Dourado: sem. O controlador é o mesmo; só mudou a matriz de alocação. O "75" é de uma edição anterior.* [Animação 2D](/midia/p75.mp4)

Perder 1,6 cm em vez de 40 é ótimo. Mas o modelo não simula o deslocamento horizontal nem o pouso de emergência, e o sensor de força dele é perfeito.

Para repetir, abra o [Projetos-71-76.zip](/midia/projetos-71-76.zip), siga o `LEIA-ME.md` e rode, na pasta extraída, `python -c "import p75; print(p75.executar(True)[:, 1].min())"`. Troque `True` por `False` para desligar a redistribuição.

## Onde isso falha

- **Pseudoinversa sem limites** pode pedir força negativa. Verifique a faixa e troque para o problema com limites quando estourar.
- **Força mínima não é bateria mínima.** Somar quadrados de forças é uma escolha de conta, não de consumo.
- **Falha parcial.** Uma hélice lascada ainda empurra um pouco. O detector de "tudo ou nada" não a vê.
- **Diagnóstico travado errado.** Depois de confirmado, o sistema não volta. Decida antes quem tem autoridade para reiniciar.

## Experimento

Mude o limite de 6 N para 4 N e repita a contagem de combinações. Preveja primeiro: com um rotor parado, a maior força foi 3,68 N. O que acontece com dois?

<details>

<summary>O que aconteceu aqui</summary>

Com um parado, nada muda: 8 de 8, porque 3,68 N cabem em 4. Com dois, cai de 20 para 8 em 28. Com três, de 16 para nenhuma.

Folga de motor parece desperdício até o dia em que um deles para.

</details>

## Treino rápido

1. Um drone de 3 kg paira com oito rotores. Quanto cada um empurra?
2. O rotor de trás para. O nariz sobe ou desce?
3. Dividir o peso por sete resolve?
4. A matriz tem posto 4. O drone paira com certeza?
5. O detector pede 10 leituras seguidas, a 200 por segundo. Quanto tempo entre a primeira e a última?

<details>

<summary>Respostas do treino</summary>

1. 3 × 9,81/8 = 3,68 N.
2. Sobe: a cauda perdeu quem a segurava.
3. Não. O peso fecha, o torque não.
4. Não. O posto não sabe que o motor tem limite.
5. Nove intervalos de 5 ms: 45 ms.

</details>

## Exercícios

**1.** Se parar o rotor 2, que está em 90°, qual torque aparece?

<details>

<summary>Resposta 1</summary>

Em 90°, $\sin\alpha=1$ e $\cos\alpha=0$. Some a parcela $+0{,}785$ N·m em x, então sobra $-0{,}785$ N·m em x: o drone rola para o lado do rotor morto. Em y, nada.

</details>

**2.** Por que dividir 19,62 N por sete ainda inclina o veículo?

<details>

<summary>Resposta 2</summary>

Cada rotor recebe 2,803 N, mas falta quem equilibre o rotor de trás. O torque em y passa a $0{,}32\times2{,}803=0{,}897$ N·m. A soma das forças está certa; a dos torques, não.

</details>

**3.** Uma segunda falha deixa uma matriz de posto 4. O pairado está garantido?

<details>

<summary>Resposta 3</summary>

Não. O posto ignora os limites. É preciso resolver a alocação para $(19{,}62;\,0;\,0;\,0)$ com forças entre 0 e 6 N, e ainda conferir a reserva para reagir a rajadas.

</details>

**4.** O detector exige 6 leituras a 200 Hz. Quanto a velocidade angular cresce até a confirmação, com 5,6 rad/s² constantes?

<details>

<summary>Resposta 4</summary>

Da falha à sexta leitura passam 25 ms: $5{,}6\times0{,}025=0{,}14$ rad/s, uns 8° por segundo. É pouco. Com 60 leituras seriam 295 ms e 1,65 rad/s, já uma cambalhota começando.

</details>

**Próximo:** [9.24 · A simulação funcionou. E agora?](/robo-real/robo-real/)
