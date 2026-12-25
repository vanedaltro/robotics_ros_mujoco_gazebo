---
title: "8.11 · Da simulação ao robô: sorteio de domínio"
description: "Ajustei um controle no simulador até ele errar só 1,4 mm. Perfeito! Depois mudei o robô um pouquinho, do jeito que um robô de verdade muda: massa um pouco diferente,…"
---

Ajustei um controle no simulador até ele errar só 1,4 mm. Perfeito! Depois mudei o robô um pouquinho, do jeito que um robô de verdade muda: massa um pouco diferente, motor mais fraco, resposta alguns milissegundos atrasada. Ele caiu em 29% das tentativas. O simulador tinha mentido?

Não. Ele respondeu direitinho à pergunta errada. Eu perguntei "qual o melhor controle para **este** robô?" e queria saber qual o melhor para **o meu**, que ninguém mediu ainda.

**Antes de começar:** [LQR: escolher ganhos por custo](/controle/lqr/), o modelo do R180 em [O modelo: por que ele cai](/r180/modelo/) e [Identificação de parâmetros](/estimacao/identificacao/).

## Treine para uma família, não para um robô

Se você só dirigiu o próprio carro, estranha a embreagem de qualquer outro. Quem trabalha em estacionamento se vira com todos, sem ser brilhante em nenhum. O **sorteio de domínio** transforma o controle em manobrista: a cada tentativa, o simulador inventa um robô plausível.

Em símbolos, chame de ξ a lista do que é incerto (massa, atraso, atrito) e de J o custo de um controle K naquele robô. O ajuste comum minimiza J(K, ξ₀), com um ξ₀ só. O sorteio minimiza a média:

$$
\min_K\ \frac{1}{N}\sum_{i=1}^{N}J(K,\xi_i),\qquad \xi_i\ \text{sorteado da faixa em que você acredita}.
$$

**À mão:** o controle A custa 1 no robô do projeto e 100 num robô com atraso, porque cai. O controle B custa 3 e 5. Olhando só o projeto, A vence de 1 a 3. Na média, A marca 50,5 e B marca 4. Mudou a pergunta, mudou o vencedor.

Isso serve para treinar rede, como vamos fazer nos próximos capítulos, e também para escolher dois numerozinhos de um LQR. Vou usar o LQR, que roda em segundos. O robô do código é o R180 visto de lado: rodas de raio `r` e massa `M`, corpo de massa `m` com o centro a uma altura `l` e inércia `I`. Os quatro estados são posição, velocidade, inclinação e taxa.

## Três gavetas que não se misturam

| Gaveta | Para que serve |
| --- | --- |
| ajuste | escolher os ganhos |
| reservados | dizer quanto o escolhido vale, na mesma faixa, com robôs que ele nunca viu |
| estresse | descobrir onde quebra, com a faixa dobrada |

Se você espiar os reservados e voltar para ajustar, eles viram ajuste. Aí acabou a prova.

```python
import numpy as np
from scipy.linalg import expm, solve_discrete_are

r, l, I, M, m, g = 0.03, 0.081759, 4.70073e-4, 0.02268, 0.29332, 9.81
DT, LIMITE = 0.004, 0.025
D = np.array([[m + 1.5 * M, m * l], [m * l, I + m * l**2]])
gravidade, motor = np.linalg.solve(D, [0, m * g * l]), np.linalg.solve(D, [2 / r, -2])
bloco = np.zeros((5, 5))
bloco[0, 1] = bloco[2, 3] = 1
bloco[1, 2], bloco[3, 2] = gravidade
bloco[1, 4], bloco[3, 4] = motor
exato = expm(bloco * DT)
Ad, Bd = exato[:4, :4], exato[:4, 4:]

def lqr(posicao, esforco):
    Q = np.diag(1 / np.square([posicao, 0.20, np.radians(3), 1.0]))
    R = np.array([[1 / esforco**2]])
    P = solve_discrete_are(Ad, Bd, Q, R)
    return np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)[0]

def mundos(rng, quantos, faixa):
    """faixa = 0 é o robô do projeto; 1 é a faixa em que acredito; 2 é o dobro dela."""
    u = lambda a, b: rng.uniform(a, b, quantos)
    return {"massa": m * (1 + faixa * u(-0.2, 0.2)), "altura": l + faixa * u(-0.008, 0.008),
            "vies": np.radians(faixa * u(-1.5, 1.5)), "motor": 1 - faixa * u(0, 0.25),
            "atraso": np.rint(faixa * u(0, 3)).astype(int), "atrito": faixa * u(0, 2e-4),
            "inclina": np.radians(u(-6, 6)), "empurra": u(-0.25, 0.25)}

def ensaiar(K, mundo, passos=1250):
    n = len(mundo["massa"])
    x, v, phi, w = np.zeros(n), np.zeros(n), mundo["inclina"].copy(), np.zeros(n)
    fila = np.zeros((passos + 8, n))
    em_pe, soma = np.ones(n, bool), np.zeros(n)
    massa, altura = mundo["massa"], mundo["altura"]
    a11, a22 = massa + 1.5 * M, I + massa * altura**2
    for k in range(passos):
        pedido = -(K[0] * x + K[1] * v + K[2] * (phi + mundo["vies"]) + K[3] * w)
        fila[k + 7] = np.clip(pedido, -LIMITE, LIMITE)
        torque = mundo["motor"] * fila[k + 7 - mundo["atraso"], np.arange(n)]
        U = 2 * (torque - mundo["atrito"] * (v / r - w))
        a12 = massa * altura * np.cos(phi)
        f1 = U / r + massa * altura * np.sin(phi) * w**2
        f2 = massa * g * altura * np.sin(phi) - U
        det = a11 * a22 - a12**2
        v = v + em_pe * DT * (a22 * f1 - a12 * f2) / det + em_pe * (k == 400) * mundo["empurra"]
        w = w + em_pe * DT * (a11 * f2 - a12 * f1) / det
        x, phi = x + em_pe * v * DT, phi + em_pe * w * DT
        em_pe = em_pe & (abs(phi) < np.radians(35))
        soma += np.minimum(abs(x), 0.3)
    return soma / passos, em_pe

def custo(K, mundo):
    erro, em_pe = ensaiar(K, mundo)
    return np.mean(np.where(em_pe, erro, 1.0))            # cair vale como 1 m de erro

grade = [(p, e) for p in (0.005, 0.01, 0.02, 0.05, 0.1) for e in (0.0125, 0.025, 0.05, 0.1, 0.2, 0.4)]
rng = np.random.default_rng(0)
so_projeto, variados = mundos(rng, 60, 0.0), mundos(rng, 60, 1.0)
escolhas = {nome: min(grade, key=lambda par: custo(lqr(*par), treino))
            for nome, treino in (("só o robô do projeto", so_projeto), ("robôs sorteados", variados))}

prova = np.random.default_rng(12345)
provas = {"projeto": mundos(prova, 500, 0.0), "reservados": mundos(prova, 500, 1.0), "estresse 2x": mundos(prova, 500, 2.0)}
for nome, par in escolhas.items():
    print(f"ajustado com {nome}: posição {par[0]} m, esforço {1000 * par[1]:g} mN·m")
    for titulo, mundo in provas.items():
        erro, em_pe = ensaiar(lqr(*par), mundo)
        print(f"   {titulo:12} quedas {100 * np.mean(~em_pe):5.1f}%   erro médio de quem ficou em pé {1000 * erro[em_pe].mean():5.1f} mm")
```

Saída:

```text
ajustado com só o robô do projeto: posição 0.005 m, esforço 400 mN·m
   projeto      quedas   0.0%   erro médio de quem ficou em pé   1.4 mm
   reservados   quedas  28.6%   erro médio de quem ficou em pé   4.7 mm
   estresse 2x  quedas  55.6%   erro médio de quem ficou em pé   8.5 mm
ajustado com robôs sorteados: posição 0.01 m, esforço 400 mN·m
   projeto      quedas   0.0%   erro médio de quem ficou em pé   2.0 mm
   reservados   quedas   2.0%   erro médio de quem ficou em pé   6.6 mm
   estresse 2x  quedas  26.8%   erro médio de quem ficou em pé  11.9 mm
```

![Quedas e erro nas três provas](/midia/r180-ajuste-nominal-e-sorteado.png)

_Simulação plana do R180, 500 robôs por prova. Leonardo Araujo dos Santos, CC BY 4.0._

No robô do projeto, o ajuste sorteado é **pior**: 2,0 mm contra 1,4. É o preço do seguro. Nos reservados as quedas despencam de 28,6 para 2,0%. O erro médio continua maior, quase todo porque os ganhos são mais baixos: nos 357 robôs que os dois seguram, dá 6,4 mm contra 4,7. Os robôs difíceis que só ele segura pesam pouco.

Cem robôs de uma vez, os mesmos para os dois ajustes. Troque o ajuste, depois abra a faixa.

<cena-3d nome="robos-sorteados"></cena-3d>

Dois avisos que valem mais que a tabela:

- os dois ajustes escolheram esforço de 400 mN·m, a **borda** da grade. Talvez o melhor esteja fora dela. Num projeto sério, eu alargaria e repetiria;
- com a faixa dobrada, 27% ainda caem. O sorteio protege contra o que você imaginou, não contra tudo.

**Mude e preveja:** qual incerteza é a vilã? Deixe só uma variável sorteada e o resto como no projeto. Chute antes de rodar. A resposta está no exercício 2, e não é a massa.

## Quando o sorteio não salva

Um resultado de outra bancada, também simulada, com um braço robótico em vez de um robô de rodas. O estudo está no repositório [robotics_ros_mujoco_gazebo](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo), episódio 14. Ele testou uma grade de 150 ganhos de duas formas: em 16 mundos nominais e em 48 variados.

| | Erro RMS no nominal | Erro RMS nos reservados | Sucessos nos reservados | Sucessos no estresse |
| --- | --- | --- | --- | --- |
| ajuste nominal | 6,05° | 15,88° | 37 de 64 | 0 de 24 |
| ajuste sorteado | 8,54° | 13,09° | 37 de 64 | 0 de 24 |

O erro médio nos reservados caiu 17,6%. A taxa de sucesso não se mexeu. Se o autor mostrasse só a primeira coluna boa, seria uma história de triunfo. Mostrou as duas, e aprendemos mais: melhorar a média não é cruzar a linha de chegada. Também ali o ajuste nominal parou na borda da grade.

No R180 aparece um parente disso, já no próximo capítulo. A rede residual de [R180 · LQR com PPO residual](/rl/ppo-residual/), treinada com sorteio e somada ao LQR, caiu em 0% dos robôs simulados da faixa e em cerca de 30% quando a faixa cresceu 50%, igual ao LQR sozinho. Sorteio nenhum aumenta o torque do motor.

## Quanto sortear?

Pouco, e o robô real fica de fora. Muito, e o controle vira medroso: ocupa-se tanto de robôs absurdos que fica ruim no seu. O tamanho da faixa sai de medida, não de coragem:

1. **Meça o que for barato.** Massa é na balança. Não sorteie ±20% do que dá para saber com ±1%.
2. **Sorteie o que sobrou de dúvida.** Atrito, folga, rigidez do servo, atraso.
3. **Inclua o que muda com o dia.** Bateria cheia e vazia, piso, temperatura.
4. **Olhe a queda, depois a média.** E mostre as duas.
5. **Se falhar no estresse, pergunte por quê.** Falta torque? Falta sensor? Nesse caso, treinar mais não ajuda.

## O primeiro dia no robô de verdade

Tudo que o livro mostra do R180 é simulação. Nenhum desses controles tocou num motor. Quando chegar a hora, eu faria nesta ordem:

1. rodas no ar, conferindo o sinal de cada sensor e de cada motor;
2. gravar o giroscópio parado e com o motor girando, para medir ruído e vibração;
3. medir o atraso, do sensor até o torque;
4. robô preso por um cordão, torque limitado, LQR conservador;
5. comparar o que aconteceu com o que o simulador previa e corrigir a **simulação**;
6. só então a rede, com o LQR pronto para assumir se a inclinação passar do limite ou se ela não responder.

O passo 5 é o que todo mundo pula. [Da simulação à bancada](/robo-real/identificar-e-validar/) trata dele com calma.

## Onde isso falha

O sorteio só varia o que existe no modelo. Folga de engrenagem, pneu que cola no chão e cabo que enrosca não estão neste código, então nenhum sorteio os encontra. O simulador não avisa o que esqueceu. O robô avisa, geralmente caindo.

## Treino rápido

1. Para que servem os robôs reservados?
2. O ajuste com sorteio é melhor no robô do projeto?
3. Você pode pesar o robô. Ainda sorteia ±20% de massa?
4. Qual incerteza derrubou mais robôs?
5. A folga da engrenagem não está no simulador. O sorteio protege contra ela?

<details>

<summary>Respostas do treino</summary>

1. Para dar nota a um ajuste que nunca os viu.
2. Não. Lá ele perde um pouco.
3. Não. Sorteie só a dúvida que sobrou.
4. O atraso.
5. Não.

</details>

## Exercícios

**1.** Um controle custa 2 no robô do projeto, 2 num robô leve e 80 num robô com atraso. Outro custa 6, 7 e 8. Quem vence no ajuste nominal? E na média?

<details>
<summary>Resposta 1</summary>

No nominal vence o primeiro, 2 contra 6. Na média, o primeiro marca 84/3 = 28 e o segundo, 21/3 = 7. Vence o segundo.

</details>

**2.** Sorteie uma variável de cada vez para o controle ajustado só no projeto. Qual derruba mais robôs?

<details>
<summary>Resposta 2</summary>

O atraso, de longe: 27% de quedas sozinho, na média de 20 sorteios de 500 robôs (de 22 a 31%, conforme o sorteio). Motor fraco dá uns 4,5% e altura do centro de massa, uns 3%. Massa, atrito e viés de inclinação, zero. O controle afinado no projeto tem ganhos cerca de duas vezes maiores na posição, e ganho alto não tolera atraso. A primeira coisa a medir no robô é o tempo de resposta, não o peso.

</details>

**3.** Foram 10 quedas em 500 reservados. Qual a incerteza dessa taxa de 2%?

<details>
<summary>Resposta 3</summary>

√(0,02 × 0,98/500) = 0,0063. Com dois desvios, algo perto de 0,7 a 3,3%. Longe dos 28,6%, então a diferença é real.

</details>

**4.** Depois de ver os reservados, você muda a grade e repete tudo. Pode publicar o novo resultado com os mesmos reservados?

<details>
<summary>Resposta 4</summary>

Não sem avisar. Eles já influenciaram sua decisão. Sorteie outros com uma semente nova e use os antigos como parte do ajuste.

</details>

**Próximo:** [8.12 · R180 · LQR com PPO residual](/rl/ppo-residual/)
