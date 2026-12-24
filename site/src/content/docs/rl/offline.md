---
title: "8.17 · RL offline: aprender com o que já está gravado"
description: "Seu robô já gravou horas de trabalho, com acertos e tombos. Dá para tirar dali um controlador melhor sem ele cair de novo? Dá, se a rede não puder sonhar."
---

Seu robô trabalhou um mês. Está tudo gravado: o que ele viu, o que fez, quando caiu. Em um HD, na gaveta.

O [SAC](/rl/sac/) precisou de umas 40 quedas para aprender. No simulador, queda é de graça. No robô de verdade, 40 quedas são um robô novo.

E se ele aprendesse só com o que está na gaveta? Isso é **RL offline**. E tem uma pegadinha linda no meio: a rede começa a sonhar.

**Antes de começar:** [Q-learning](/rl/q-learning/) e [SAC](/rl/sac/). Não precisa dos capítulos do R180: se eles pesaram, dá para vir direto do 8.10.

:::note[O que foi executado]
Tudo com o mesmo pêndulo simulado desta parte do livro, e cinco sorteios de cada treino. Nenhum robô de verdade. Os programas estão em [rl-offline.zip](/midia/rl-offline.zip).
:::

## O caderno

Cada linha guarda uma decisão: o estado, o que foi feito, a nota, o estado seguinte e se caiu.

$$
(s,\ a,\ r,\ s',\ \text{caiu})
$$

O SAC já tinha uma memória assim. A diferença é uma só, e muda tudo: o SAC podia **ir lá conferir**. Achou que um comando era ótimo? Tentava, caía, e corrigia a ideia. Aqui o caderno está fechado. Ninguém corrige nada.

Gravei três cadernos de 2000 linhas, que dão 40 segundos de pêndulo:

- **professor**: o LQR, quase sem tremer;
- **piloto mediano**: ganhos fracos e mão trêmula, mas não cai;
- **mistura**: um piloto diferente a cada partida, sorteado. Tem craque e tem desastre.

## O que dá para fazer que copiar não faz

O jeito mais simples é copiar: "nesta situação, faça o que está escrito". É a clonagem, e ela volta em [imitação](/visao/imitacao/). Só que copiar não sabe o que foi bom e o que foi ruim.

Olhe duas viagens gravadas. Uma sai de A e cai na escada. A outra sai de B e chega na tomada. Ninguém nunca foi de A até a tomada.

<cena-3d nome="viagens-emendadas"></cena-3d>

As duas se cruzam. E o Q-learning, só relendo o caderno, **emenda** uma na outra:

```text
rodada 1: valor de A =  -1.00   no cruzamento: descer  -1.00, seguir  -1.00
rodada 2: valor de A =  -1.90   no cruzamento: descer -10.00, seguir  -1.90
rodada 3: valor de A =  -2.71   no cruzamento: descer -10.00, seguir   6.20
rodada 4: valor de A =  -3.44   no cruzamento: descer -10.00, seguir   6.20
rodada 5: valor de A =  -4.10   no cruzamento: descer -10.00, seguir   6.20
rodada 6: valor de A =   1.81   no cruzamento: descer -10.00, seguir   6.20
saindo de A: (0, 2) (1, 2) (2, 2) (3, 2) (4, 2) (5, 2) (6, 2)
```

**Na mão**, de trás para a frente, com $\gamma=0{,}9$ e nota −1 por passo:

- Chegar na tomada vale 10. Uma casa antes: $-1+0{,}9\cdot10=8$.
- No cruzamento, seguir vale $-1+0{,}9\cdot8=6{,}2$. Descer vale −10.
- Mais três casas para trás: 4,58, depois 3,12, depois **1,81**, que é o valor de A.

Quem copia chega no cruzamento e joga uma moeda: metade do caderno desce, metade segue. O Q-learning nem pensa. Isso é o que o RL tem e a cópia não tem.

## Aí a rede começa a sonhar

Na grade, só comparei ações que alguém **fez**. Com uma rede e um motor contínuo, a conta pede o melhor comando entre todos:

$$
y=r+\gamma\,\max_{a'}Q(s',a')
$$

E o caderno só tem alguns. Nos outros, a rede inventa. Se ela inventar para baixo, tudo bem, ninguém escolhe. Se inventar para **cima**, o máximo vai direto lá.

<cena-3d nome="pico-no-vazio"></cena-3d>

O máximo é um caçador de erros. E piora: esse valor inventado entra no alvo de outro estado, que entra no alvo de outro. Com o robô na mão, a primeira tentativa acabaria com a festa. Sem ele, o sonho cresce sozinho.

Dá para saber que é sonho? Às vezes. Aqui a nota é no máximo 1 por decisão. Então nenhum valor passa de

$$
1+\gamma+\gamma^2+\dots=\frac{1}{1-0{,}98}=50.
$$

Guarde esse 50.

## Duas coleiras

**1. Fique perto do caderno.** O ator quer valor alto, mas paga para se afastar do que foi gravado:

$$
\min_\pi\ -\lambda\,Q\bigl(s,\pi(s)\bigr)+\bigl(\pi(s)-a_{\text{caderno}}\bigr)^2
$$

É uma linha a mais no programa. Isso se chama **TD3+BC**: TD3 é um parente do SAC sem o prêmio de entropia, e BC é *behavior cloning*, a clonagem. O $\lambda$ é dividido pelo tamanho médio de $Q$, para a coleira não depender da escala da nota.

**2. Nem pergunte.** O **IQL** nunca avalia uma ação que não está no caderno. Em vez do máximo, ele treina uma segunda rede, $V(s)$, para dizer: "aqui, quem se deu bem tirou quanto?". O truque é uma média torta, que puxa mais para cima do que para baixo:

$$
\text{peso do erro}=\begin{cases}0{,}8 & \text{se } Q>V\\ 0{,}2 & \text{se } Q<V\end{cases}
$$

**Na mão.** No mesmo estado, uma ação gravada valeu 0 e outra valeu 10. A média comum dá 5. A torta para onde os dois puxões empatam: $0{,}8\,(10-V)=0{,}2\,(V-0)$, e $V=8$. Perto do melhor, sem inventar nada.

Depois o ator copia o caderno, mas com peso $e^{3(Q-V)}$. Uma ação 0,5 acima do esperado conta 4,5 vezes. Uma 0,5 abaixo conta 0,22. É clonagem com opinião.

O miolo do treino, com os quatro jeitos juntos:

```python
for _ in range(passos):
    l = caderno[torch.randint(len(caderno), (LOTE,))]
    x, a, nota, x2, caiu = l[:, :2], l[:, 2:3], l[:, 3:4], l[:, 4:6], l[:, 6:7]
    if jeito == "clonar":
        descer("ator", ((ator(x) - a) ** 2).mean())
        continue
    if jeito == "iql":
        with torch.no_grad():
            alvo_v = menor(q_velho, x, a)
        erro = alvo_v - v(x)
        descer("v", (torch.where(erro > 0, tau, 1 - tau) * erro ** 2).mean())
    with torch.no_grad():
        futuro = v(x2) if jeito == "iql" else menor(q_velho, x2, ator_velho(x2))
        alvo = nota + GAMA * (1 - caiu) * futuro
    entrada = torch.cat([x, a], 1)
    descer("q", sum(((c(entrada) - alvo) ** 2).mean() for c in q))
    if jeito == "iql":
        with torch.no_grad():
            vale = torch.exp(beta * (menor(q_velho, x, a) - v(x))).clamp(max=100)
        descer("ator", (vale * (ator(x) - a) ** 2).mean())
    else:
        quer = ator(x)
        valor = menor(q, x, quer)
        perda = -valor.mean()
        if jeito == "perto":
            perda = perda * peso / valor.abs().mean().detach() + ((quer - a) ** 2).mean()
        descer("ator", perda)
```

<details>
<summary>offline.py, completo (usa o pendulo.py do 8.1)</summary>

```python
"""Quatro jeitos de aprender com um caderno pronto, sem encostar no pêndulo."""
import copy
import numpy as np
import torch
from torch import nn
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

torch.set_num_threads(1)
GAMA, PASSO_COPIA, LOTE = 0.98, 0.02, 128


def gravar(rng, piloto, decisoes):
    """Um piloto por partida. Cada linha do caderno: estado (2), ação, nota, estado seguinte (2), caiu."""
    caderno, notas = [], []
    while len(caderno) < decisoes:
        estado, ganhos, ruido, soma = sortear(rng, 1), *piloto(rng), 0.0
        for _ in range(PASSOS):
            acao = np.clip(estado / ESCALA @ ganhos + ruido * rng.normal(size=1), -1, 1)
            novo = avancar(estado, acao)
            caiu = abs(novo[0, 0]) > QUEDA
            nota = recompensa(estado, acao)[0] - 10 * caiu
            caderno.append([*(estado[0] / ESCALA), acao[0], nota, *(novo[0] / ESCALA), caiu])
            estado, soma = novo, soma + nota
            if caiu:
                break
        notas.append(soma)
    return torch.tensor(np.array(caderno[:decisoes]), dtype=torch.float32), np.array(notas)


PILOTOS = {
    "mediano": lambda rng: (np.array([2.0, 0.25]), 0.3),
    "mistura": lambda rng: (rng.uniform([-1, -0.5], [4, 2]), 0.1),
    "professor": lambda rng: (np.array([2.85, 1.38]), 0.02),
}


def rede(entradas, saida=None):
    camadas = [nn.Linear(entradas, 64), nn.ReLU(), nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 1)]
    return nn.Sequential(*camadas, *([saida] if saida else []))


def treinar(jeito, caderno, semente, passos=6000, peso=2.5, tau=0.8, beta=3.0):
    torch.manual_seed(semente)
    ator, q, v = rede(2, nn.Tanh()), nn.ModuleList([rede(3), rede(3)]), rede(2)
    ator_velho, q_velho = copy.deepcopy(ator), copy.deepcopy(q)
    opt = {n: torch.optim.Adam(r.parameters(), lr=1e-3) for n, r in (("ator", ator), ("q", q), ("v", v))}

    def menor(criticos, x, a):
        return torch.min(*[c(torch.cat([x, a], 1)) for c in criticos])

    def descer(nome, perda):
        opt[nome].zero_grad()
        perda.backward()
        opt[nome].step()

    for _ in range(passos):
        l = caderno[torch.randint(len(caderno), (LOTE,))]
        x, a, nota, x2, caiu = l[:, :2], l[:, 2:3], l[:, 3:4], l[:, 4:6], l[:, 6:7]
        if jeito == "clonar":
            descer("ator", ((ator(x) - a) ** 2).mean())
            continue
        if jeito == "iql":
            with torch.no_grad():
                alvo_v = menor(q_velho, x, a)
            erro = alvo_v - v(x)
            descer("v", (torch.where(erro > 0, tau, 1 - tau) * erro ** 2).mean())
        with torch.no_grad():
            futuro = v(x2) if jeito == "iql" else menor(q_velho, x2, ator_velho(x2))
            alvo = nota + GAMA * (1 - caiu) * futuro
        entrada = torch.cat([x, a], 1)
        descer("q", sum(((c(entrada) - alvo) ** 2).mean() for c in q))
        if jeito == "iql":
            with torch.no_grad():
                vale = torch.exp(beta * (menor(q_velho, x, a) - v(x))).clamp(max=100)
            descer("ator", (vale * (ator(x) - a) ** 2).mean())
        else:
            quer = ator(x)
            valor = menor(q, x, quer)
            perda = -valor.mean()
            if jeito == "perto":
                perda = perda * peso / valor.abs().mean().detach() + ((quer - a) ** 2).mean()
            descer("ator", perda)
        with torch.no_grad():
            for novo, velho in ((ator, ator_velho), (q, q_velho)):
                for n, w in zip(novo.parameters(), velho.parameters()):
                    w += PASSO_COPIA * (n - w)
    with torch.no_grad():
        l = caderno[:2000, :2]
        promessa = menor(q, l, ator(l)).mean().item() if jeito != "clonar" else np.nan
    return ator, q, promessa


def politica(ator):
    def agir(estado):
        with torch.no_grad():
            return ator(torch.as_tensor(estado / ESCALA, dtype=torch.float32))[:, 0].numpy()
    return agir
```

</details>

## O placar

`clonar` copia. `solto` é o crítico sem coleira nenhuma. `perto` é o TD3+BC. São cinco sorteios, com um caderno novo em cada um:

```text
caderno mediano: o piloto tirou 193
  clonar  notas  198  198  198  198  198   em pé 100%
  solto   notas   -3   -3   -3   -3   -3   em pé   0%   promete 219388.3, vale  -1.3
  perto   notas  198  198  198  198  198   em pé 100%   promete  44.9, vale  49.7
  iql     notas  198  199  199  198  199   em pé 100%   promete  45.2, vale  49.7
caderno mistura: o piloto tirou 128
  clonar  notas  114  113  120  193  162   em pé  68%
  solto   notas  176  182   -3   -3  190   em pé  60%   promete 14439.1, vale  25.3
  perto   notas  180  188  192  199  198   em pé 100%   promete  41.2, vale  45.4
  iql     notas  195  199  198  199  199   em pé 100%   promete  42.7, vale  45.8
caderno professor: o piloto tirou 199
  clonar  notas  199  199  199  199  199   em pé 100%
  solto   notas   -4   -3   -3   -2   -3   em pé   0%   promete 1289.7, vale  -0.3
  perto   notas  199  199  199  199  199   em pé 100%   promete  45.5, vale  50.0
  iql     notas  199  199  199  199  199   em pé 100%   promete  46.1, vale  50.0
```

O máximo da nota é 200. Agora, com calma:

**Solto, ele sonha.** Com o caderno do piloto mediano, prometeu 219 mil, na média. O teto é 50. Com esse caderno e com o do professor, caiu em todas as partidas.

**O caderno do professor foi o pior para ele.** Parece loucura, mas é lógico: o professor quase não treme, então o caderno só mostra **um** comando por estado. Todo o resto é terra desconhecida. A mistura, cheia de gente ruim, mostrou mais comandos, e lá ele acertou três vezes de cinco.

**Copiar ganhou de graça nos cadernos bons.** Professor ou piloto mediano, copiar deu o mesmo que os métodos com coleira: 198, 199. Só o solto caiu. Se quem gravou já é bom, clone e vá para casa.

**Na mistura, a cópia afunda.** Ela faz a média do craque com o desastre e fica em pé em 68% das partidas. O IQL separou um do outro e ficou em pé em todas, com notas de 195 a 199. O piloto médio tirou 128. Só não passou do melhor piloto que estava lá, que também tirava 199.

<cena-3d nome="quatro-do-mesmo-caderno"></cena-3d>

A cena usa as redes do primeiro sorteio. Na mistura, esse foi um dos três em que o solto se deu bem. Sorte existe, e é por isso que são cinco sorteios.

## Não acredite na promessa

Olhei as promessas do solto, uma por uma, no caderno do professor:

| Sorteio | Promete | Vale de verdade |
| --- | --- | --- |
| 1 | 48,4 | −1,3 |
| 2 | 190,6 | −1,3 |
| 3 | 1.263,0 | −1,3 |
| 4 | 48,4 | 3,9 |
| 5 | 4.898,2 | −1,3 |

Três são fáceis: passou de 50, é mentira. Mas olhe as duas de **48,4**. Parecem ótimas, cabem no teto, e o pêndulo cai igual.

Essa é a parte difícil do RL offline. O número que você tem na mão é a opinião da própria rede sobre ela mesma. Então:

- Promessa acima do teto: jogue fora, sem dó.
- Promessa abaixo do teto: não prova nada.
- Para saber mesmo, teste. Primeiro em simulador. Depois no robô, devagar, com a [barreira](/controle/barreiras/) ligada e alguém no botão.

Também não vale treinar dez redes, testar as dez no robô e ficar com a melhor. Isso já é aprender online, só que escondido.

## Quanto caderno, e que coleira?

```text
mistura   iql     200 linhas  peso 0     notas  189  199  198  112   61   em pé após tranco de 0,6:  64%, de 1,2:  50%
mistura   iql     500 linhas  peso 0     notas   93  181  198  195  189   em pé após tranco de 0,6:  72%, de 1,2:  55%
mistura   perto  2000 linhas  peso 0.1   notas  130  127  158  196  173   em pé após tranco de 0,6:  58%, de 1,2:  15%
mistura   perto  2000 linhas  peso 20    notas  197  198  199    6  198   em pé após tranco de 0,6:  80%, de 1,2:  80%
mistura   perto  2000 linhas  peso 200   notas  182  199   -3   -3  190   em pé após tranco de 0,6:  60%, de 1,2:  60%
professor clonar 2000 linhas  peso 0     notas  199  199  199  199  199   em pé após tranco de 0,6: 100%, de 1,2: 100%
professor iql    2000 linhas  peso 0     notas  199  199  199  199  199   em pé após tranco de 0,6: 100%, de 1,2: 100%
mistura   iql    2000 linhas  peso 0     notas  195  199  198  199  199   em pé após tranco de 0,6:  99%, de 1,2:  71%
LQR do professor, em pé após tranco de 0,6: 100%, de 1,2: 100%
```

- **Caderno pequeno é loteria.** Com 200 linhas, um sorteio deu 199 e outro deu 61.
- **O peso é o $\lambda$.** Pequeno demais, vira cópia, com os mesmos defeitos. Grande demais, a coleira arrebenta e ele volta a sonhar: com 20, um sorteio caiu, e com 200, dois.
- **Empurrão que ninguém gravou.** O tranco de 1,2 rad/s derrubou a rede da mistura em 29% das vezes. O professor e as cópias dele aguentaram todas. Aqui, a rede esticou bem a regra para fora do caderno. Não conte com isso em um robô maior.

:::tip[O que gravar no seu robô, a partir de hoje]
- Estado, comando **que o motor recebeu**, estado seguinte e a hora de cada um.
- As falhas também. Um caderno sem tombo não ensina que tombo é ruim.
- Um pouco de variação de propósito, dentro do que é seguro. Caderno de um comando só é cego.
- A versão do robô: bateria, roda, firmware.

A nota não precisa ser gravada. Ela sai do estado e do comando, então dá para mudar de objetivo depois e reaproveitar tudo.
:::

## Onde isso falha

- **O que ninguém fez.** Ele emenda pedaços gravados. Se ninguém nunca subiu a rampa, a gaveta não sabe subir a rampa.
- **O robô mudou.** O caderno descreve o robô de quando foi gravado.
- **Faltou coluna.** Se o piloto decidiu olhando algo que você não gravou, a rede vai achar que ele agiu por mágica.
- **Atraso.** Se o comando vale 40 ms depois e o caderno não diz isso, ele aprende a culpar a ação errada.
- **Pêndulo é fácil.** São dois números de estado e um de comando. Em um robô com 30 juntas, quase tudo é terra desconhecida, e a coleira importa muito mais.

## Experimento

No `offline.py`, mude `tau` de 0,8 para 0,5 e treine o `iql` na mistura. O que a média deixou de fazer? Depois tente 0,99.

<details>
<summary>O que deu aqui</summary>

```text
tau 0.5   notas  183  198  195  199  199   em pé 100%
tau 0.8   notas  195  199  198  199  199   em pé 100%
tau 0.99  notas  176  198  196  199  197   em pé 100%
```

Com 0,5, a média deixa de ser torta: $V$ vira o que o piloto médio tira. Ainda funciona, porque o peso $e^{3(Q-V)}$ continua preferindo as ações boas, mas o pior sorteio caiu de 195 para 183. Com 0,99, $V$ persegue quase só o maior valor visto, e o pior foi 176. Os outros quatro mal mudaram. Com cinco sorteios, não dá para jurar que 0,8 é o melhor, só que o pêndulo perdoa bastante.

</details>

## Treino rápido

1. Qual é a diferença entre RL offline e a memória do SAC?
2. Com $\gamma=0{,}9$ e nota máxima 1, a rede promete 14. Acredita?
3. Por que o máximo procura justamente os erros?
4. Seu caderno é todo de um piloto ótimo. O que tentar primeiro?
5. O que o IQL nunca faz?

<details>
<summary>Respostas do treino</summary>

1. Offline não pode ir conferir: o caderno está fechado
2. Não. O teto é $1/(1-0{,}9)=10$
3. Porque um erro para cima parece um valor alto
4. Clonar
5. Perguntar o valor de uma ação que não está no caderno

</details>

## Exercícios

**1.** Duas ações gravadas no mesmo estado valeram 4 e 9. Com peso 0,8 para cima e 0,2 para baixo, quanto dá $V$?

<details>
<summary>Resposta 1</summary>

$0{,}8\,(9-V)=0{,}2\,(V-4)$. Então $7{,}2+0{,}8=V$, e $V=8$.

</details>

**2.** Na grade, troque $\gamma$ por 0,5. A ainda vale a pena?

<details>
<summary>Resposta 2</summary>

Tomada 10, depois $-1+5=4$, cruzamento $-1+2=1$, e para trás: −0,5, −1,25 e −1,63. O valor de A fica negativo, mas no cruzamento seguir (1) ainda ganha de descer (−10). O caminho é o mesmo.

</details>

**3.** Por que um caderno com pilotos ruins pode ser melhor que um só com o professor?

<details>
<summary>Resposta 3</summary>

Porque mostra vários comandos no mesmo estado, e o que acontece com cada um. Sem comparação, não há como saber o que é ruim. Mas isso vale para quem separa bom de ruim. Para quem copia, o caderno do professor é melhor.

</details>

**4.** Você quer que o robô gaste menos bateria, e os dados são do ano passado. Precisa gravar de novo?

<details>
<summary>Resposta 4</summary>

Se o comando foi gravado, não. Recalcule a nota de cada linha com o novo custo e treine de novo. Só confira se alguém no caderno já andou de um jeito econômico: ele não inventa o que ninguém fez.

</details>

**5.** Como você colocaria no robô uma rede treinada offline, sem apostar tudo?

<details>
<summary>Resposta 5</summary>

Simulador primeiro. Depois, no robô, a rede só **sugere** enquanto o controlador antigo dirige, e você compara os dois. Então ela assume com limites curtos, barreira ligada e volta automática para o antigo. Tudo isso gravado, claro: é o próximo caderno.

</details>

## Para ir mais fundo

- Levine, Kumar, Tucker e Fu, [Offline Reinforcement Learning: Tutorial, Review, and Perspectives on Open Problems](https://arxiv.org/abs/2005.01643), 2020. O mapa da área.
- Fujimoto e Gu, [A Minimalist Approach to Offline Reinforcement Learning](https://arxiv.org/abs/2106.06860), 2021. É o TD3+BC.
- Kostrikov, Nair e Levine, [Offline Reinforcement Learning with Implicit Q-Learning](https://arxiv.org/abs/2110.06169), 2021. É o IQL.

**Próximo:** [8.18 · Modelos de mundo: treinar sonhando](/rl/modelos-de-mundo/)
