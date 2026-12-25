---
title: "5.1 · O que é uma malha de controle"
description: "Você mediu tudo: para o seu carrinho andar a 1 m/s, o motor precisa empurrar com 2 N. Mandou 2 N, funcionou. Aí o chão inclinou um pouquinho e o carrinho perdeu…"
---

Você mediu tudo: para o seu carrinho andar a 1 m/s, o motor precisa empurrar com 2 N. Mandou 2 N, funcionou. Aí o chão inclinou um pouquinho e o carrinho perdeu metade da velocidade. O programa continuou mandando 2 N, muito satisfeito com o próprio trabalho.

O que faltou? Olhar. Neste capítulo a gente faz o programa olhar para o resultado e corrigir o que pediu.

**Antes de começar:** você vai usar força e aceleração ([Massa, força e as leis de Newton](/fisica/leis-de-newton/)) e o passo de Euler ([Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/)).

## O carrinho desta conversa

Um carrinho de massa $m = 8$ kg anda em linha reta. O motor faz uma força $u$, em newtons. O atrito dos eixos puxa para trás com força $b\,v$, onde $v$ é a velocidade em m/s e $b = 2$ N·s/m. Numa subida, a gravidade tira mais uma parte, que aqui se chama $p$, também em newtons.

A segunda lei de Newton junta tudo:

$$
m\,\dot v = u - b\,v - p
$$

O ponto em cima de $v$ quer dizer "taxa de variação no tempo", ou seja, a aceleração, em m/s².

Quando a velocidade para de mudar, $\dot v = 0$, e sobra $u = b\,v + p$. No plano ($p = 0$), para manter 1 m/s é preciso $u = 2 \times 1 = 2$ N. Daí vieram os 2 N da abertura.

E na subida, com $p = 1$ N? Com os mesmos 2 N, temos $2 = 2v + 1$, logo $v = 0{,}5$ m/s. Metade da velocidade, exatamente a decepção que a gente viu.

## Malha aberta: mandar e torcer

Mandar um comando calculado antes e não conferir o resultado se chama **malha aberta**. A torradeira faz isso: conta o tempo e não quer saber da cor do pão.

Não é bobagem. Se o modelo é bom e nada muda, funciona muito bem. O problema é que a malha aberta não tem como saber que algo mudou.

## Malha fechada: medir e corrigir

Agora a gente fecha o circuito. O programa lê a velocidade, compara com a desejada e usa a diferença para decidir a força. A saída volta para a entrada, e o caminho vira um laço: **malha fechada**.

```mermaid
flowchart LR
  R["Referência<br/>1 m/s"] --> S(("−"))
  S -->|"erro e"| C["Controlador<br/>decide"]
  C -->|"comando u"| P["Planta<br/>motor + carrinho"]
  P -->|"velocidade v"| O["o que acontece"]
  P --> M["Sensor<br/>mede"]
  M -->|"medida"| S
  D["rampa, atrito,<br/>empurrão"] --> P
```

Cada caixa tem um nome que vai aparecer no resto do livro:

| Nome                  | O que é                                        | No carrinho               |
| --------------------- | ---------------------------------------------- | ------------------------- |
| **Referência** $r$  | o que você quer                                | 1 m/s                     |
| **Medida**            | o que o sensor diz                             | velocidade lida nas rodas |
| **Erro** $e$        | referência menos medida                        | 1 − v                     |
| **Controlador**       | a conta que transforma erro em comando         | uma linha do seu programa |
| **Comando** $u$     | o que você manda para o motor                  | força em N                |
| **Planta**            | o que é controlado (nada a ver com jardinagem) | motor e carrinho          |
| **Perturbação** $p$ | o que atrapalha sem pedir licença              | a rampa                   |

A conta mais direta que dá para inventar é: quanto maior o erro, maior a força.

$$
u = K_p\,(r - v)
$$

Esse é o **controle proporcional**. O número $K_p$ é o **ganho**. Como o erro está em m/s e a força em N, o ganho tem unidade de N·s/m. Com $K_p = 18$, cada 0,1 m/s de erro vale 1,8 N de empurrão.

## Três voltas da malha, à mão

Bora rodar no papel. O passo de tempo é grande, $h = 0{,}5$ s, só para as contas andarem rápido. O carrinho começa parado, no plano, e queremos 1 m/s com $K_p = 18$.

**Volta 1.** Medida: 0. Erro: 1. Força: 18 × 1 = 18 N. Aceleração: (18 − 2 × 0)/8 = 2,25 m/s². Nova velocidade: 0 + 0,5 × 2,25 = **1,125 m/s**.

**Volta 2.** Medida: 1,125. Erro: −0,125. Força: −2,25 N, ou seja, o motor freia. Aceleração: (−2,25 − 2,25)/8 = −0,5625 m/s². Nova velocidade: 1,125 − 0,281 = **0,844 m/s**.

**Volta 3.** Erro: 0,156. Força: 2,81 N. Aceleração: (2,81 − 1,69)/8 = 0,14 m/s². Nova velocidade: **0,914 m/s**.

Repare: ninguém contou ao programa quanto vale a massa nem o atrito. Ele passou do ponto, percebeu e voltou.

## A mesma coisa em Python

O laço tem três passos: ler, decidir, deixar a física responder. Todo controlador deste livro, até o mais metido, cabe nesse esqueleto.

```python
m, b = 8.0, 2.0        # kg e N·s/m
h = 0.05               # passo de tempo, s

def simular(controlador, rampa=0.0, segundos=30):
    v = 0.0            # velocidade, m/s
    for _ in range(round(segundos / h)):
        medida = v                      # 1. o sensor lê
        u = controlador(1.0, medida)    # 2. o programa decide
        a = (u - b*v - rampa) / m       # 3. a física responde
        v += h * a
    return v

def malha_aberta(ref, medida):
    return b * ref                      # ignora a medida

def malha_fechada(ref, medida):
    return 18.0 * (ref - medida)        # reage ao erro

for nome, c in [("aberta", malha_aberta), ("fechada", malha_fechada)]:
    print(f"{nome:8} plano {simular(c):.3f}   rampa {simular(c, rampa=1.0):.3f} m/s")
```

Saída:

```text
aberta   plano 0.999   rampa 0.500 m/s
fechada  plano 0.900   rampa 0.850 m/s
```

Leia a tabela com calma, porque ela tem uma surpresa. Na rampa, a malha aberta perdeu 0,5 m/s e a fechada perdeu só 0,05. Dez vezes menos estrago. Só que no plano a malha fechada nem chega a 1: ela estaciona em 0,9.

![À esquerda, velocidade no tempo com malha aberta e fechada, com uma rampa a partir de 20 segundos. À direita, o mesmo ganho com passo de 0,05 e de 0,5 segundo.](/midia/malha-aberta-e-fechada.png)

*À esquerda: quando a rampa chega, a malha aberta despenca e a fechada quase não sente. À direita: um spoiler do problema que vem daqui a pouco.*

Ponha os dois carrinhos na mesma ladeira. Depois mexa no ganho e no intervalo entre leituras: a próxima seção e a seguinte explicam o que você vai ver.

<cena-3d nome="aberta-ou-fechada"></cena-3d>

## Por que ela para em 0,9?

Porque o controle proporcional precisa de erro para fazer força. Em 1 m/s cravado, o erro seria zero e a força também. Sem força, o atrito freia. O carrinho então encontra um meio-termo: um erro do tamanho certo para gerar a força que o atrito consome.

Vamos calcular esse ponto. Em regime, $\dot v = 0$ e a força do controlador iguala as perdas:

$$
K_p\,(r - v) = b\,v + p
$$

Abra o parêntese, $K_p r - K_p v = b v + p$. Passe os termos com $v$ para um lado, $K_p r - p = (K_p + b)\,v$. Divida:

$$
v_{\infty} = \frac{K_p\,r - p}{K_p + b}
$$

Com $K_p = 18$, $b = 2$ e $r = 1$: no plano, 18/20 = 0,90. Na rampa, (18 − 1)/20 = 0,85. Os dois valores que o programa imprimiu.

Essa sobra se chama **erro de regime**. Aumentar $K_p$ diminui o erro de regime, mas a fórmula mostra que ele nunca zera: sempre sobra um $b$ no denominador e um $p$ no numerador. Quem resolve isso de vez é o termo integral, no próximo capítulo.

## Então é só pôr um ganho enorme?

Tentador. Antes de rodar o programa abaixo, faça uma aposta: com $K_p = 38$, qual dos dois passos de tempo dá um resultado melhor?

```python
m, b = 8.0, 2.0
for h in (0.05, 0.5):
    for Kp in (6, 18, 38, 78):
        v, historico = 0.0, []
        for _ in range(round(30 / h)):
            v += h * (Kp*(1 - v) - b*v) / m
            historico.append(v)
        print(f"h={h:<4} Kp={Kp:<3} fim {v:10.3g}   maior {max(historico):10.3g}")
```

Saída:

```text
h=0.05 Kp=6   fim       0.75   maior       0.75
h=0.05 Kp=18  fim        0.9   maior        0.9
h=0.05 Kp=38  fim       0.95   maior       0.95
h=0.05 Kp=78  fim      0.975   maior      0.975
h=0.5  Kp=6   fim       0.75   maior       0.75
h=0.5  Kp=18  fim        0.9   maior       1.12
h=0.5  Kp=38  fim  -3.49e+10   maior   2.33e+10
h=0.5  Kp=78  fim   -1.3e+36   maior   3.24e+35
```

Com leituras a cada 0,05 s, ganho maior foi sempre melhor. Com leituras a cada 0,5 s, o ganho 38 mandou o carrinho para trinta e cinco bilhões de metros por segundo, de ré.

O motivo está na conta de um passo. Junte os termos com $v$:

$$
v_{k+1} = \left(1 - \frac{h\,(K_p + b)}{m}\right) v_k + \frac{h\,K_p}{m}\,r
$$

Chame o número entre parênteses de $q$. A cada volta, a distância até o ponto de regime é multiplicada por $q$. Se $q$ está entre −1 e 1, a distância encolhe. Fora disso, cresce. Como $q$ é sempre menor que 1 aqui, o perigo é passar de −1:

$$
1 - \frac{h\,(K_p + b)}{m} > -1 \quad\Longrightarrow\quad K_p < \frac{2m}{h} - b
$$

Com $h = 0{,}5$ s, o limite é 16/0,5 − 2 = 30. Com $h = 0{,}05$ s, é 318. O ganho 38 passou do primeiro limite, e com folga do lado errado: $q = 1 - 0{,}5 \times 40/8 = -1{,}5$. A cada volta o erro troca de lado e fica 50% maior.

O recado vale para qualquer robô: **ganho alto pede leitura rápida**. Quem corrige com força usando informação velha corrige um problema que já mudou. O assunto continua em [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/).

## Onde isso falha

Ela acredita no sensor. Se o sensor de velocidade marca 10% a menos, o controlador empurra mais do que devia, porque acha que o carrinho está lento. Com ganho alto, a leitura fica perto de 1 m/s e a velocidade real, perto de 1,11 m/s, sem ninguém desconfiar de nada. A malha corrige a planta; quem corrige o sensor é a calibração.

Ela também não inventa força. Se a rampa pede 5 N e o motor só faz 3 N, nenhum ganho resolve. Isso é saturação, e ela rende confusão suficiente para ter uma seção só dela no próximo capítulo.

:::caution

Inverter o sinal do erro (medida menos referência) faz o motor empurrar para longe do alvo, cada vez mais forte. Num robô de verdade, teste a primeira malha com as rodas no ar, força limitada e um jeito de desligar ao alcance da mão.

:::

## Treino rápido

1. Quanto o carrinho anda no plano com 3 N fixos?
2. Kp = 8 e alvo de 1 m/s, no plano. Onde ele para?
3. O erro é zero. Quanta força o controle proporcional faz?
4. Leituras a cada 0,1 s. Qual o maior ganho estável do carrinho?
5. O sensor lê 10% a menos e o ganho é alto. A velocidade real fica acima ou abaixo do alvo?

<details>

<summary>Respostas do treino</summary>

1. 3/2 = 1,5 m/s.
2. 8/10 = 0,8 m/s.
3. Nenhuma.
4. 16/0,1 − 2 = 158 N·s/m.
5. Acima.

</details>

## Exercícios

**1.** Com $K_p = 38$ e a rampa de 1 N, calcule a velocidade de regime e confira no programa.

<details>

<summary>Resposta 1</summary>

$v_\infty = (38 - 1)/(38 + 2) = 0{,}925$ m/s. Para conferir, troque 18.0 por 38.0 em `malha_fechada`.

</details>

**2.** Você quer erro de regime de no máximo 2% no plano. Qual é o menor $K_p$? E qual é o maior passo $h$ que ainda é estável com ele?

<details>

<summary>Resposta 2</summary>

O erro relativo no plano é $1 - K_p/(K_p+2) = 2/(K_p+2)$. Para ser no máximo 0,02, precisamos de $K_p + 2 \ge 100$, então $K_p = 98$ N·s/m. Da condição de estabilidade, $h < 2m/(K_p+b) = 16/100 = 0{,}16$ s. Na prática, use bem menos: perto do limite a resposta oscila muito antes de assentar.

</details>

**3.** Troque `medida = v` por `medida = 0.9 * v`, com $K_p = 18$ no plano. Preveja se a velocidade real sobe ou desce, e depois rode.

<details>

<summary>Resposta 3</summary>

Sobe. O controlador enxerga menos velocidade do que existe e empurra mais. A conta: $18(1 - 0{,}9v) = 2v$ dá $v = 18/18{,}2 = 0{,}989$ m/s. Ironia da vida: aqui o sensor ruim ficou mais perto de 1, porque um erro escondeu parte do outro. Com a leitura 10% menor e ganho muito alto, a velocidade iria para 1/0,9 = 1,11 m/s.

</details>

**4.** Junte as duas estratégias: $u = 2r + 18(r - v)$. Quanto dá a velocidade no plano e na rampa? Por que melhorou?

<details>

<summary>Resposta 4</summary>

Em regime, $2 + 18(1 - v) = 2v + p$, então $v = (20 - p)/20$: 1,00 no plano e 0,95 na rampa. A parte calculada cuida do que você já sabe, e a realimentação cuida do que sobrou. Essa dupla tem nome e capítulo próprio: [Feedforward e torque calculado](/controle/feedforward/).

</details>

**Próximo:** [5.2 · PID passo a passo e anti-windup](/controle/pid/)
