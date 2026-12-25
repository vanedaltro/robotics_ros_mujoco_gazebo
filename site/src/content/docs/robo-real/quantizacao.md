---
title: "9.15 · Quantização: fazer a rede caber no chip"
description: "A rede do R180 tem 142.852 números. Em 32 bits ela pesa 571 kB, e o ESP32 inteiro tem 520 kB de RAM. Não cabe. Em 8 bits, cabe, sobra espaço e o robô anda igual."
---

A rede que dirige o R180 tem 142.852 números. Guardados em 32 bits, eles pesam 571 kB. O ESP32 tem 520 kB de RAM **no total**, contando o programa. Não cabe.

E deixar na flash, que tem 4 MB? Cabe, mas a flash é lenta: medi 76,5 ms por decisão. O robô precisa de uma a cada 8.

A saída é gastar menos bits em cada número. Com 8 no lugar de 32, a mesma rede pesa 145 kB, decide em 2,5 ms e o robô cai tanto quanto antes. Isso se chama **quantização**. Neste capítulo você faz a sua, conta por conta, e descobre onde ela quebra.

**Antes de começar:** [Redes neurais do zero](/rl/redes-neurais/), o [LQR do R180](/r180/lqr-e-lqg/) e [Controle em microcontrolador](/robo-real/microcontrolador/).

## Quanto pesa um número

O computador treina com `float32`: 32 bits, ou 4 bytes, por número. É uma régua com milhões de marcas. Um peso de rede não precisa disso tudo.

| Tipo | Bytes | Valores diferentes | A rede do R180 |
|---|---:|---:|---:|
| `float32` | 4 | cerca de 4 bilhões | 571 kB |
| `int16` | 2 | 65.536 | 287 kB |
| `int8` | 1 | 256 | 144 kB |
| 4 bits | 0,5 | 16 | 73 kB |

A conta é só multiplicar: 142.852 × 4 = 571.408 bytes. Os tamanhos menores levam um pouco a mais, porque os vieses continuam em 32 bits.

Caber é metade do problema. A outra é o robô continuar em pé. Escolha os bits e veja as duas coisas:

<cena-3d nome="rede-na-memoria"></cena-3d>

## Uma régua com poucas marcas

Pegue três pesos: 0,80, −0,31 e 0,052. Com 4 bits, só existem os inteiros de −8 a 7. O truque é combinar um **passo** $s$, quanto vale uma marca da régua, e guardar quantas marcas dá cada peso:

$$
q=\text{arredonda}\!\left(\frac{w}{s}\right),\qquad w\approx q\,s
$$

- $w$ é o peso original.
- $q$ é o inteiro que vai para a memória.
- $s$ é um número só, igual para a camada inteira.

O maior peso manda no passo. Para 0,80 caber em 7 marcas, o passo precisa ser de pelo menos 0,80/7 = 0,114. Vamos usar 0,125, que é $2^{-3}$. Já explico por que uma potência de 2.

| Peso | Dividido por 0,125 | Inteiro guardado | Volta como | Erro |
|---:|---:|---:|---:|---:|
| 0,80 | 6,40 | 6 | 0,750 | −0,050 |
| −0,31 | −2,48 | −2 | −0,250 | +0,060 |
| 0,052 | 0,42 | 0 | 0,000 | −0,052 |

Olhe a última linha. O erro é parecido com o dos outros, mas o peso **sumiu**. Quem é pequeno perto do maior paga a conta. Guarde isso, porque é o que vai derrubar o robô daqui a pouco.

Com 8 bits, a mesma conta tem 127 marcas de cada lado, passo $2^{-7}$ = 0,0078, e o 0,052 volta como 0,0547.

```python
import numpy as np

def passo(x, bits):
    """Expoente do menor passo 2^e em que o maior valor ainda cabe."""
    return int(np.ceil(np.log2(np.abs(x).max() / (2 ** (bits - 1) - 1))))

def inteiros(x, bits, e):
    topo = 2 ** (bits - 1)
    return np.clip(np.round(x / 2.0 ** e), -topo, topo - 1).astype(np.int64)

pesos = np.array([0.80, -0.31, 0.052])
for bits in (4, 8):
    e = passo(pesos, bits)
    q = inteiros(pesos, bits, e)
    print(f"{bits} bits, passo 2^{e}: guarda {q}, volta como {(q * 2.0 ** e).round(4)}")
```

```text
4 bits, passo 2^-3: guarda [ 6 -2  0], volta como [ 0.75 -0.25  0.  ]
8 bits, passo 2^-7: guarda [102 -40   7], volta como [ 0.7969 -0.3125  0.0547]
```

Agora com 40 pesos. Mexa nos bits e no passo:

<cena-3d nome="regua-de-degraus"></cena-3d>

Dois erros brigam aqui. Passo **grande** arredonda grosso. Passo **pequeno** corta os pesos que não cabem mais, e eles param na ponta da régua. O melhor passo às vezes corta um ou dois pesos extremos para representar melhor os outros.

## Uma rede pequena para estragar à vontade

A rede do R180 demora para treinar. Para brincar, vamos treinar em segundos uma bem menor, que copia o LQR do [capítulo 7.8](/r180/lqr-e-lqg/). Ela recebe posição, velocidade, inclinação e taxa de inclinação, e devolve o torque de −1 a 1.

```python
from scipy.linalg import expm, solve_discrete_are

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
T, TETO = 0.004, 0.025                         # s entre decisões, N·m por roda
D = np.array([[m + 1.5 * M, m * l], [m * l, I + m * l**2]])
bloco = np.zeros((5, 5))
bloco[0, 1] = bloco[2, 3] = 1
bloco[[1, 3], :4] = np.linalg.solve(D, [[0, -2 * b / r**2, 0, 2 * b / r],
                                        [0, 2 * b / r, m * g * l, -2 * b]])
bloco[[1, 3], 4] = np.linalg.solve(D, [2 / r, -2])
exato = expm(bloco * T)
A, B = exato[:4, :4], exato[:4, 4]

Q, R = np.diag(1 / np.square([0.10, 0.20, np.radians(3), 1.0])), 1 / 0.0125**2
P = solve_discrete_are(A, B[:, None], Q, np.array([[R]]))
K = B @ P @ A / (R + B @ P @ B)

def professor(estado):
    return np.clip(-estado @ K / TETO, -1, 1)

FAIXA = np.array([0.10, 0.40, 0.10, 1.5])      # m, m/s, rad, rad/s

def treinar(n=32, voltas=6000):
    rng = np.random.default_rng(0)
    W = [rng.normal(0, 0.7, (4, n)), rng.normal(0, 0.25, (n, n)), rng.normal(0, 0.1, (n, 1))]
    V = [np.zeros(n), np.zeros(n), np.zeros(1)]
    todos = W + V
    media, quadrado = [0 * p for p in todos], [0 * p for p in todos]
    for k in range(1, voltas + 1):
        x = rng.normal(0, 1, (256, 4))
        h1 = np.maximum(x @ W[0] + V[0], 0)
        h2 = np.maximum(h1 @ W[1] + V[1], 0)
        d3 = 2 * (h2 @ W[2] + V[2] - professor(x * FAIXA)[:, None]) / 256
        d2 = d3 @ W[2].T * (h2 > 0)
        d1 = d2 @ W[1].T * (h1 > 0)
        grads = [x.T @ d1, h1.T @ d2, h2.T @ d3, d1.sum(0), d2.sum(0), d3.sum(0)]
        for p, d, a, c in zip(todos, grads, media, quadrado):      # Adam
            a += 0.1 * (d - a)
            c += 0.001 * (d * d - c)
            p -= 0.003 * (1 - k / voltas) * (a / (1 - 0.9**k)) / (np.sqrt(c / (1 - 0.999**k)) + 1e-8)
    W[0] /= FAIXA[:, None]                     # daqui em diante a entrada é em SI
    return W, V

W, V = treinar()
print("números na rede:", sum(p.size for p in W + V))
for nome, linha in zip(["posição", "velocidade", "inclinação", "taxa"], W[0]):
    print(f"maior peso da {nome:10} {np.abs(linha).max():6.2f}")
```

```text
números na rede: 1249
maior peso da posição     14.48
maior peso da velocidade   3.38
maior peso da inclinação  12.36
maior peso da taxa         1.06
```

São 32 neurônios em cada camada do meio, com ReLU: o negativo vira zero e o positivo passa.

Repare na tabela que saiu. O maior peso da posição é quase 14 vezes o da taxa. Não é porque a posição importa mais. É a **unidade**: 0,1 m é muito, 0,1 rad/s é pouco. E a régua é uma só para a camada toda.

## Quantos bits o robô aguenta?

O programa abaixo arredonda os pesos e também os **sinais**, os números que passam entre as camadas. Depois solta 200 robôs do modelo linear, inclinados em até 5° e fora do lugar em até 10 cm, e anda 6 s.

```python
def frente(estado, W, V, toca=lambda i, x: x):
    x = toca(0, estado)
    x = toca(1, np.maximum(x @ W[0] + V[0], 0))
    x = toca(2, np.maximum(x @ W[1] + V[1], 0))
    return (x @ W[2] + V[2])[..., 0]

def quantizar(W, V, bits_peso, bits_sinal, escala=np.ones(4)):
    novos = [W[0] / escala[:, None], W[1], W[2]]
    novos = [inteiros(w, bits_peso, passo(w, bits_peso)) * 2.0 ** passo(w, bits_peso) for w in novos]
    vistos = {}                                # calibração: o tamanho de cada sinal
    exemplos = np.random.default_rng(5).normal(0, 1, (4000, 4)) * FAIXA
    frente(exemplos * escala, [W[0] / escala[:, None], *W[1:]], V, lambda i, x: vistos.setdefault(i, x))
    e = {i: passo(x, bits_sinal) for i, x in vistos.items()}
    toca = lambda i, x: inteiros(x, bits_sinal, e[i]) * 2.0 ** e[i]
    return lambda estado: frente(estado * escala, novos, V, toca)

def testar(comando, robos=200):
    rng = np.random.default_rng(1)
    s = np.zeros((robos, 4))
    s[:, 0], s[:, 2] = rng.uniform(-0.1, 0.1, robos), np.radians(rng.uniform(-5, 5, robos))
    em_pe, final = np.ones(robos, bool), []
    for k in range(1500):
        s = s @ A.T + np.clip(comando(s), -1, 1)[:, None] * TETO * B
        em_pe &= np.abs(s[:, 2]) < np.radians(35)
        s[~em_pe] = 0
        if k >= 1000:
            final.append(s[em_pe, 0])
    erro = 1000 * np.sqrt(np.mean(np.concatenate(final) ** 2)) if em_pe.any() else np.nan
    return robos - em_pe.sum(), erro

prova = np.random.default_rng(6).normal(0, 1, (4000, 4)) * FAIXA
def linha(nome, comando):
    desvio = np.sqrt(np.mean((np.clip(comando(prova), -1, 1) - professor(prova)) ** 2))
    quedas, erro = testar(comando)
    onde = f"para a {erro:4.1f} mm do lugar" if quedas < 200 else "ninguém ficou em pé"
    print(f"{nome:19}  torque erra {100 * desvio:4.1f}%  {quedas:3} quedas  {onde}")

linha("float", lambda s: frente(s, W, V))
for bits_peso, bits_sinal in ((16, 16), (8, 16), (8, 8), (6, 16), (5, 16), (4, 16)):
    linha(f"pesos {bits_peso:2}, sinais {bits_sinal:2}", quantizar(W, V, bits_peso, bits_sinal))
```

```text
float                torque erra  0.6%    0 quedas  para a  0.6 mm do lugar
pesos 16, sinais 16  torque erra  0.6%    0 quedas  para a  0.6 mm do lugar
pesos  8, sinais 16  torque erra  4.5%    0 quedas  para a  2.3 mm do lugar
pesos  8, sinais  8  torque erra 13.1%    0 quedas  para a 18.2 mm do lugar
pesos  6, sinais 16  torque erra  9.5%    0 quedas  para a  3.9 mm do lugar
pesos  5, sinais 16  torque erra 29.0%    0 quedas  para a 23.0 mm do lugar
pesos  4, sinais 16  torque erra 65.8%  200 quedas  ninguém ficou em pé
```

Leia de cima para baixo. Com 16 bits, nada muda. Com 8, o torque erra mais e o robô nem liga. Com 5, ele fica em pé, mas para longe. Com 4, todos caem.

Entre as duas linhas de 8 bits está uma lição boa: aqui, os **sinais** em 8 bits custaram mais que os pesos. As quatro entradas dividem uma régua só. Nos exemplos, a taxa passa de 5 rad/s, e isso obriga o passo a ser 0,0625. Para a inclinação, 0,0625 rad são 3,6°. O robô só enxerga a própria inclinação de 3,6 em 3,6 graus!

É por isso que muita gente usa pesos de 8 e sinais de 16. A memória quase não sente, porque os sinais são poucos e o espaço deles é reaproveitado.

## Nivelar: o conserto que não custa nada

Voltemos aos pesos da taxa, quase 14 vezes menores que os da posição. Na régua de 4 bits, todos viram zero. O robô fica cego para a velocidade da queda, e aí cai mesmo.

O conserto não mexe em nada do que a rede calcula. Multiplique os pesos da taxa por 8 e divida a taxa por 8 antes de ela entrar:

$$
w\,x=(8w)\,\frac{x}{8}
$$

Os pesos pequenos cresceram e agora usam a régua inteira. De brinde, a taxa encolheu, e a inclinação ganhou marcas mais finas na régua dos sinais.

Escolha o fator de cada entrada para que as quatro tenham pesos de tamanho parecido. Usando só potências de 2, o chip faz essa conta sem erro.

```python
maiores = np.abs(W[0]).max(axis=1)
escala = 2.0 ** np.round(np.log2(maiores / np.median(maiores)))
print("cada entrada é multiplicada por", escala)
for bits_peso, bits_sinal in ((8, 16), (8, 8), (6, 16), (5, 16), (4, 16), (3, 16)):
    linha(f"pesos {bits_peso:2}, sinais {bits_sinal:2}", quantizar(W, V, bits_peso, bits_sinal, escala))
```

```text
cada entrada é multiplicada por [2.    0.5   2.    0.125]
pesos  8, sinais 16  torque erra  1.0%    0 quedas  para a  2.3 mm do lugar
pesos  8, sinais  8  torque erra  2.9%    0 quedas  para a  3.0 mm do lugar
pesos  6, sinais 16  torque erra  6.1%    0 quedas  para a  4.6 mm do lugar
pesos  5, sinais 16  torque erra 14.2%    0 quedas  para a 24.9 mm do lugar
pesos  4, sinais 16  torque erra 18.3%    0 quedas  para a 14.3 mm do lugar
pesos  3, sinais 16  torque erra 88.6%  200 quedas  ninguém ficou em pé
```

O 0,125 da taxa é o nosso "divida por 8". Com pesos de 8 bits, o erro do torque caiu de 4,5% para 1%. E a rede de 4 bits, que derrubava todo mundo, agora segura o robô. Mal, mas segura. O arquivo não cresceu um byte.

Teste você. A rede da cena é exatamente a que você acabou de treinar, agora no modelo completo da queda, com o seno e tudo:

<cena-3d nome="r180-quantizado"></cena-3d>

## A conta só com inteiros

Até aqui a gente **fingiu**: arredondou e continuou em ponto flutuante. No chip, a conta é de inteiros mesmo. Veja um neurônio com três pesos de passo $2^{-7}$ e três entradas de passo $2^{-10}$.

| | Valor | Inteiro |
|---|---:|---:|
| pesos | 0,797, −0,3125, 0,0547 | 102, −40, 7 |
| entradas | 1,5, 2,0, −1,0 | 1536, 2048, −1024 |

1. Multiplique e some: 102 × 1536 − 40 × 2048 − 7 × 1024 = 67.584.
2. Cada produto juntou dois passos: $2^{-7}\times2^{-10}=2^{-17}$. Então 67.584 vale 67.584/131.072 = 0,5156. Com os pesos originais daria 0,528.
3. A próxima camada espera passo $2^{-10}$. Falta dividir por $2^{7}$ = 128: dá 528.

A divisão por 128 é a razão de o passo ser potência de 2. Para o processador, isso é empurrar os bits sete casas para a direita, a operação `>> 7`. Custa um ciclo.

Em C, a camada inteira cabe em poucas linhas:

```c
// pesos: int8, passo 2^-a.  x: int16, passo 2^-b.  desvio: int32, passo 2^-(a+b).
// y sai em int16 com passo 2^-c, e casas = a + b - c, sempre maior que zero.
void camada(const int8_t *pesos, const int32_t *desvio, const int16_t *x,
            int entradas, int saidas, int casas, int16_t *y) {
    for (int i = 0; i < saidas; i++) {
        int32_t soma = desvio[i];
        for (int j = 0; j < entradas; j++) soma += pesos[i * entradas + j] * x[j];
        soma = (soma + (1 << (casas - 1))) >> casas;   // meio passo antes: arredonda
        if (soma < 0) soma = 0;                        // ReLU
        y[i] = soma > 32767 ? 32767 : (int16_t)soma;   // não deixa dar a volta
    }
}
```

O acumulador precisa de 32 bits. Um produto de 8 por 16 bits chega a $2^{7}\times2^{15}=2^{22}$, e cabem 511 deles antes de estourar. Se `soma` fosse `int16_t`, no nosso exemplo o primeiro produto já daria a volta, e um torque para a frente viraria um torque para trás. Sem mensagem de erro.

Vamos conferir a rede inteira assim, sem um único número quebrado entre a entrada e a saída:

```python
def em_inteiros(W, V, escala, bits_peso=8):
    novos = [W[0] / escala[:, None], W[1], W[2]]
    ew = [passo(w, bits_peso) for w in novos]
    qw = [inteiros(w, bits_peso, e) for w, e in zip(novos, ew)]
    vistos = {}
    exemplos = np.random.default_rng(5).normal(0, 1, (4000, 4)) * FAIXA
    frente(exemplos * escala, novos, V, lambda i, x: vistos.setdefault(i, x))
    es = [passo(vistos[i], 16) for i in range(3)]
    qv = [np.round(v / 2.0 ** (a + s)).astype(np.int64) for v, a, s in zip(V, ew, es)]
    def comando(estado):
        x = inteiros(estado * escala, 16, es[0])
        for i in (0, 1):
            soma = x @ qw[i] + qv[i]
            comando.maior = max(comando.maior, np.abs(soma).max())
            casas = es[i + 1] - ew[i] - es[i]
            x = np.clip((soma + (1 << (casas - 1))) >> casas, 0, 32767)
        return (x @ qw[2] + qv[2])[..., 0] * 2.0 ** (ew[2] + es[2])
    comando.maior = 0
    return comando

chip = em_inteiros(W, V, escala)
linha("só inteiros", chip)
finge = quantizar(W, V, 8, 16, escala)
print(f"diferença para a versão que finge: {100 * np.abs(chip(prova) - finge(prova)).max():.3f}% do torque")
print(f"maior soma: {chip.maior:,} de 2.147.483.647".replace(",", "."))
print("memória:", sum(w.size for w in W) + 4 * sum(v.size for v in V), "bytes, contra",
      4 * sum(p.size for p in W + V))
```

```text
só inteiros          torque erra  1.0%    0 quedas  para a  2.3 mm do lugar
diferença para a versão que finge: 0.036% do torque
maior soma: 2.141.522 de 2.147.483.647
memória: 1444 bytes, contra 4996
```

Os vieses ficam em 32 bits de propósito. São poucos, e entram direto na soma, que já tem 32.

## No R180 de verdade

Foi o que fiz com a rede do [capítulo 8.16](/rl/acelerometro-e-professor/). São 296 entradas, duas camadas de 256 e 4 saídas. Quantizei **sem treinar de novo** e soltei 100 robôs simulados por cena, sempre os mesmos:

| Pesos / sinais | Tamanho | Quedas no plano | Na rampa de 15° | Com empurrão de lado |
|---|---:|---:|---:|---:|
| 32 bits | 571 kB | 0 | 10 | 3 |
| 16 / 16 | 287 kB | 0 | 10 | 3 |
| 8 / 16 | 144 kB | 0 | 12 | 3 |
| 8 / 16, nivelada | 144 kB | 0 | 10 | 3 |
| **8 / 16, nivelada, última camada em 16** | **145 kB** | 0 | 8 | 3 |
| 6 / 16, nivelada | 109 kB | 0 | 12 | 5 |
| 4 / 16, nivelada | 73 kB | 99 | 100 | 100 |

A finalista caiu 8 vezes na rampa, contra 10 da original. Ficou melhor? Não. É sorte. Repeti com 300 robôs novos e deu 22 contra 21. É o tipo de empate que o [capítulo de estatística](/matematica/estatistica/) ensina a reconhecer.

Três coisas que levei dali:

- **De 8 bits para cima, o que piora é a precisão, não as quedas.** Com 6 bits o robô já para uns 12 mm mais longe na rampa. Com 4, acabou.
- **Nivelar vale a pena.** Poucos pesos da entrada chegam a 3,4, e a maioria fica perto de 0,15. O nivelamento cortou o erro do torque pela metade.
- **A última camada merece 16 bits.** Ela tem só 1.028 números, e o erro dela vai direto para o motor.

E o tempo, medido em um ESP32 comum, de 240 MHz, com 200 decisões de cada versão:

| Versão | Média | Pior caso |
|---|---:|---:|
| 32 bits, na flash | 76,5 ms | 76,7 ms |
| 8 bits, na flash | 21,2 ms | 21,3 ms |
| 8 bits, na RAM, em C comum | 6,1 ms | 6,8 ms |
| **8 bits, na RAM, com a instrução de multiplicar e somar** | **2,5 ms** | **3,2 ms** |

Compare a segunda linha com a terceira: é a mesma conta, e só mudou **onde os pesos moram**. O processador passava dois terços do tempo esperando a flash. Quantizar não deixou só a conta mais barata. Deixou a rede pequena o bastante para morar perto.

## Quando 8 bits não bastam

| Técnica | O que faz | Quando usar |
|---|---|---|
| Quantizar depois do treino | arredonda a rede pronta, como aqui | sempre comece por ela |
| Um passo por neurônio | cada neurônio, ou canal, ganha a própria régua | camadas com pesos de tamanhos muito diferentes |
| Treinar já quantizada | a rede arredonda durante o treino e aprende a conviver | quando a primeira perde demais, ou abaixo de 8 bits |
| Podar | zera os pesos que quase não contam | só acelera se o programa souber pular os zeros |
| Destilar | uma rede menor copia a grande | quando a rede é grande demais em qualquer formato |

A nossa rede de 1.249 números é uma destilação: um aluno pequeno copiou o professor. O professor era um LQR, que cabe em quatro números, então o exemplo é didático. Trocar o LQR por ela seria piorar o robô com muito esforço.

Você raramente vai escrever a `camada` na mão. Duas bibliotecas fazem isso no ESP32:

- **ESP-DL**, da Espressif. Usa passos em potência de 2, como este capítulo, e aceita 8 bits, 16 bits ou pesos de 8 com sinais de 16. O `esp-ppq` converte redes em ONNX, PyTorch e TensorFlow.
- **TensorFlow Lite Micro**, do Google. O passo é um número qualquer, e os sinais têm também um **ponto zero**, que desloca a régua. É útil depois de uma ReLU, em que metade da régua ficaria vazia.

## Onde isso falha

- **Calibrar com exemplos errados.** O passo dos sinais sai dos exemplos que você mostrou. Se faltou a rampa, a rampa estoura a régua, e o sinal para no topo.
- **Julgar pelo erro médio.** A rede de 5 bits nivelada erra 14% do torque e fica em pé. Outra com o mesmo erro pode cair. Só a malha fechada decide.
- **Estourar o inteiro.** O número não avisa: dá a volta e troca de sinal. Calcule o pior caso da soma antes de escolher o tipo.
- **Conferir só no computador.** O jeito de arredondar o meio muda de um chip para outro. Guarde alguns exemplos com a resposta certa e compare **na placa**.
- **Um robô parado esconde a quantização.** Longe do alvo, os sinais são grandes e o erro some. Perto, o robô fica pulando entre duas marcas da régua.

## Treino rápido

1. Com 8 bits, vão os inteiros de quanto a quanto?
2. O maior peso é 3,0. Qual o menor passo em potência de 2 que serve para 8 bits?
3. Peso 0,3 com passo 0,25: que inteiro é guardado, e como ele volta?
4. Uma rede de 50.000 pesos em `int8` ocupa quanto?
5. Dividir por 256 é empurrar quantos bits para a direita?

<details>

<summary>Respostas do treino</summary>

1. De −128 a 127.
2. 3,0/127 = 0,0236. A potência de 2 logo acima é $2^{-5}$ = 0,03125.
3. 0,3/0,25 = 1,2, que arredonda para 1. Volta como 0,25.
4. 50 kB, mais 4 bytes por viés.
5. Oito, porque $2^8=256$.

</details>

## Exercícios

**1.** Quantize os pesos 1,9, −0,6 e 0,1 com 4 bits. Qual o passo, quais os inteiros e qual peso some?

<details>

<summary>Resposta 1</summary>

1,9/7 = 0,271, então o passo é 0,5. Os inteiros são 1,9/0,5 = 3,8 → 4, −1,2 → −1 e 0,2 → 0. Voltam como 2,0, −0,5 e 0. Some o 0,1.

</details>

**2.** Uma camada tem 1.024 entradas em `int16` e pesos em `int8`. A soma de 32 bits pode estourar?

<details>

<summary>Resposta 2</summary>

Pode. No pior caso são 1.024 × $2^{22}$ = $2^{32}$, e o limite é $2^{31}$. Na prática os sinais não chegam todos ao máximo com o sinal combinado, mas "na prática" não segura robô. Use 64 bits na soma ou reduza os sinais para 15 bits.

</details>

**3.** O maior peso da taxa vale 0,4 e o da posição, 12. Que fator nivela a taxa com a posição, e em que lado da conta ele entra?

<details>

<summary>Resposta 3</summary>

12/0,4 = 30, e a potência de 2 mais próxima é 32. O peso pequeno precisa crescer: 0,4 × 32 = 12,8. Para o produto não mudar, a **entrada** é dividida por 32. Trocar os lados deixaria o peso em 0,0125, ainda pior que antes.

</details>

**4.** No programa, deixe a última camada com 16 bits e as outras com 5. O robô para mais perto do lugar?

<details>

<summary>Dica 4</summary>

Em `quantizar`, troque `bits_peso` por uma lista com três valores. Compare o erro do torque e a distância, e rode com outras sementes antes de comemorar.

</details>

**Próximo:** [9.16 · ESP32: qual placa e o que ela aguenta](/robo-real/esp32/)
