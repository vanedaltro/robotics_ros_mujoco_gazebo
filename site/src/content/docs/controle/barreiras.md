---
title: "5.14 · Barreiras: o filtro que não deixa bater"
description: "Seu controlador é ótimo, até o dia em que não é. A barreira fica entre ele e o motor, muda o comando o mínimo possível e impede a batida. Serve até para uma rede neural."
---

Seu controlador é ótimo. Até o dia em que alguém digita a meta errada, ou uma rede neural acorda criativa, e o robô vai com tudo para a parede.

Você poderia escrever um controlador novo, que cuida do caminho **e** da parede. Ou poderia deixar o antigo em paz e pôr um porteiro na saída dele. O porteiro olha cada comando. Está seguro? Passa. Não está? Muda **o mínimo possível** e passa.

Esse porteiro chama **função de barreira de controle**, ou CBF. E a conta dele cabe em uma linha.

**Antes de começar:** [Lyapunov](/controle/lyapunov/) e [programação quadrática](/controle/programacao-quadratica/).

:::note[O que foi executado]
Tudo aqui é simulação em Python, com um ponto que tem inércia. Nenhum robô de verdade foi testado. Os programas estão em [barreiras.zip](/midia/barreiras.zip).
:::

## A tigela virou cerca

Lyapunov prova que você **chega**. A barreira prova que você **não sai**.

Escolha um número $h$ que diz quanta segurança sobra. (Até aqui $h$ era o passo de tempo. Neste capítulo, e em quase todo texto sobre barreiras, é a segurança que sobra.) Positivo é seguro, zero é o limite, negativo é tarde demais. Para um carrinho na frente da parede, serve a distância: $h=d$.

Agora a regra. O $h$ pode cair, mas não depressa demais:

$$
\dot h\ \ge\ -\alpha\,h
$$

Longe da parede, $h$ é grande, e a regra deixa quase tudo. Chegando perto, o tanto que ele pode cair vai encolhendo. No limite, $h=0$ e $\dot h\ge0$: daqui não passa. Quem segue essa regra fica sempre acima de $h_0e^{-\alpha t}$, que nunca chega a zero.

**Na mão.** O carrinho anda a $v$ para a parede, então $\dot h=-v$. A regra vira $v\le\alpha d$. Com $\alpha=1$ e a parede a 50 cm, o teto é 0,5 m/s. A 10 cm, é 0,1 m/s. O piloto pode pisar o quanto quiser.

## Só que o robô tem inércia

Essa conta supõe que o carrinho obedece na hora. O de verdade só freia a 1 m/s².

Com $\alpha=3$, a barreira só reclama quando $3d<1$, ou seja, a 33 cm da parede. E para parar, vindo a 1 m/s, ele precisa de $v^2/2a=50$ cm. Já era. Na batida ainda sobra

$$
v=\sqrt{1-2\cdot0{,}33}=0{,}58\ \text{m/s}.
$$

<cena-3d nome="freio-da-parede"></cena-3d>

O problema não é a regra. É o $h$. A distância não conta toda a história: a 30 cm, parado, está tudo bem, e a 30 cm, a 1 m/s, já é tarde. Então ponha o freio dentro do $h$:

$$
h=d-\frac{v^2}{2a}
$$

É o que sobra **depois** de frear. Agora o limite é o ponto em que ainda dá para parar, e não o ponto em que você encosta.

```text
sem barreira                     bateu a 1.00 m/s
manda na velocidade, alfa 1      parou a 0.0 cm, v = 0.000
manda na velocidade, alfa 3      parou a 0.0 cm, v = 0.000
tem inércia, h = d, alfa 0.5     parou a 0.7 cm, v = 0.004
tem inércia, h = d, alfa 3     bateu a 0.59 m/s
tem inércia, h conta o freio     parou a 2.0 cm, v = 0.010
```

O programa ainda deixa 2 cm de margem e conta com 90% do freio. Você já vai ver por quê.

:::tip[Como saber se o seu h serve?]
Fique bem na borda, com $h=0$, no pior estado possível, e pergunte: existe algum comando que o motor consegue dar e que segura $\dot h\ge0$? Se não existe, a barreira promete o que o robô não pode cumprir. É a pergunta que mais se esquece de fazer.
:::

## Mudar o mínimo possível

Em duas dimensões, "seguro" vira um lado de uma reta. Seja $\mathbf n$ a direção que aponta do pilar para o robô. A regra pede

$$
\mathbf n\cdot\mathbf v\ \ge\ -\alpha h .
$$

Todas as velocidades de um lado valem, e as do outro não. Se o pedido cai do lado errado, ande até a reta pelo caminho mais curto, que é na direção de $\mathbf n$:

$$
\mathbf v=\mathbf v_{\text{pedido}}+\max\bigl(0,\ -\alpha h-\mathbf n\cdot\mathbf v_{\text{pedido}}\bigr)\,\mathbf n
$$

**Na mão.** O robô está a 40 cm do pilar, com $\mathbf n=(-0{,}8;\ 0{,}6)$ e $\alpha=1$. O piloto pede $(1;\ 0)$. Então $\mathbf n\cdot\mathbf v=-0{,}8$, e o permitido é $-0{,}4$. Faltam 0,4:

$$
\mathbf v=(1;\ 0)+0{,}4\,(-0{,}8;\ 0{,}6)=(0{,}68;\ 0{,}24).
$$

Ele freou um pouco **e** desviou para cima. Ninguém mandou desviar. Saiu da conta.

<cena-3d nome="correcao-minima"></cena-3d>

Isso é um [programa quadrático](/controle/programacao-quadratica/) com uma restrição só, e por isso cabe em uma linha. Com vários obstáculos são várias retas, e aí você chama o resolvedor.

## Um porteiro para a rede neural

Agora a parte divertida. Um ponto com inércia precisa contornar um pilar e chegar na meta. Quem dirige é uma rede neural de 110 números que não sabe nada. Ela aprende por tentativa: sorteia 100 redes, vê quais vão melhor, sorteia de novo em volta delas. Os detalhes de [redes](/rl/redes-neurais/) e de [aprendizagem por reforço](/rl/do-controle-ao-aprendizado/) estão na Parte 8. Aqui basta saber que ela aprende errando.

E errar, com robô, custa caro. A barreira entra entre a rede e o motor:

```python
def limite(sobra):
    """Com que velocidade ainda dá para chegar perto. Dentro da margem fica negativo: é para sair."""
    return np.minimum(np.sqrt(2 * FREIO * np.maximum(sobra, 0)), sobra / (2 * DT))

def barreira(p, v, u):
    """Muda u o mínimo possível para que h, na próxima decisão, não caia rápido demais. Tudo em lote."""
    r = p - PILAR
    dist = np.linalg.norm(r, axis=-1, keepdims=True)
    n = r / dist                                                    # aponta do pilar para o robô
    sobra = dist - R - MARGEM
    radial = (v * n).sum(-1, keepdims=True)                         # negativa é chegando
    curva = ((v * v).sum(-1, keepdims=True) - radial ** 2) / dist   # quem passa de lado já vai se afastando
    piso = (1 - ALFA * DT) * (limite(sobra) + radial)               # o menor h aceito daqui a um passo
    baixo, alto = np.full_like(dist, -A_MAX), np.full_like(dist, A_MAX)
    for _ in range(20):                                             # qual é a menor aceleração para fora que serve?
        meio = (baixo + alto) / 2
        nova = radial + DT * meio
        serve = limite(sobra + DT * nova + DT ** 2 * curva / 2) + nova + DT * curva >= piso
        baixo, alto = np.where(serve, baixo, meio), np.where(serve, meio, alto)
    pedido = (u * n).sum(-1, keepdims=True)
    freia = np.clip(np.maximum(pedido, alto), -A_MAX, A_MAX)
    lado = u - pedido * n
    cabe = np.sqrt(A_MAX ** 2 - freia ** 2) / np.maximum(np.linalg.norm(lado, axis=-1, keepdims=True), 1e-9)
    return freia * n + np.minimum(1, cabe) * lado                   # o freio tem prioridade; o resto usa o que sobrou
```

É a mesma ideia, com dois cuidados. O $h$ conta o freio, só que escrito em velocidade: com que rapidez ainda dá para chegar perto. E a conta olha a **próxima decisão**, porque o computador só age a cada 50 ms. Por isso ela procura, por tentativa, a menor aceleração para fora que ainda serve.

<details>
<summary>escudo.py, completo</summary>

```python
"""Um ponto com inércia aprende a chegar na meta. A barreira fica entre a rede e o motor."""
import numpy as np

DT, PASSOS, A_MAX, V_MAX = 0.05, 120, 2.0, 1.5
PILAR, R, META = np.array([0.0, 0.0]), 0.6, np.array([2.0, 0.0])
FREIO, ALFA, MARGEM = 0.8 * A_MAX, 2.0, 0.03             # a barreira conta com 80% do freio e deixa 3 cm

def limite(sobra):
    """Com que velocidade ainda dá para chegar perto. Dentro da margem fica negativo: é para sair."""
    return np.minimum(np.sqrt(2 * FREIO * np.maximum(sobra, 0)), sobra / (2 * DT))

def barreira(p, v, u):
    """Muda u o mínimo possível para que h, na próxima decisão, não caia rápido demais. Tudo em lote."""
    r = p - PILAR
    dist = np.linalg.norm(r, axis=-1, keepdims=True)
    n = r / dist                                                    # aponta do pilar para o robô
    sobra = dist - R - MARGEM
    radial = (v * n).sum(-1, keepdims=True)                         # negativa é chegando
    curva = ((v * v).sum(-1, keepdims=True) - radial ** 2) / dist   # quem passa de lado já vai se afastando
    piso = (1 - ALFA * DT) * (limite(sobra) + radial)               # o menor h aceito daqui a um passo
    baixo, alto = np.full_like(dist, -A_MAX), np.full_like(dist, A_MAX)
    for _ in range(20):                                             # qual é a menor aceleração para fora que serve?
        meio = (baixo + alto) / 2
        nova = radial + DT * meio
        serve = limite(sobra + DT * nova + DT ** 2 * curva / 2) + nova + DT * curva >= piso
        baixo, alto = np.where(serve, baixo, meio), np.where(serve, meio, alto)
    pedido = (u * n).sum(-1, keepdims=True)
    freia = np.clip(np.maximum(pedido, alto), -A_MAX, A_MAX)
    lado = u - pedido * n
    cabe = np.sqrt(A_MAX ** 2 - freia ** 2) / np.maximum(np.linalg.norm(lado, axis=-1, keepdims=True), 1e-9)
    return freia * n + np.minimum(1, cabe) * lado                   # o freio tem prioridade; o resto usa o que sobrou

N = 12
TAMANHO = 6 * N + N + N * 2 + 2
def rede(w, p, v):
    """Seis entradas, doze neurônios, duas saídas. w: (população, TAMANHO)."""
    x = np.concatenate([p / 2, v, (p - PILAR) / np.linalg.norm(p - PILAR, axis=-1, keepdims=True)], -1)
    A, b, C, d = np.split(w, [6 * N, 7 * N, 9 * N], axis=1)
    m = np.tanh(x @ A.reshape(-1, 6, N) + b[:, None])
    u = np.tanh(m @ C.reshape(-1, N, 2) + d[:, None]) * A_MAX
    return u / np.maximum(1, np.linalg.norm(u, axis=-1, keepdims=True) / A_MAX)

def sortear(sorte, n):
    return np.column_stack([sorte.uniform(-2.4, -1.6, n), sorte.uniform(-0.9, 0.9, n)])

def episodios(w, inicio, com_barreira, gravar=False):
    """Todas as redes, todos os inícios, ao mesmo tempo. Devolve nota, batidas, chegadas e correção média."""
    p = np.broadcast_to(inicio, (len(w), *inicio.shape)).copy()
    v, nota = np.zeros_like(p), np.zeros(p.shape[:2])
    bateu, chegou, mexeu, filme = np.zeros(p.shape[:2], bool), np.zeros(p.shape[:2], bool), 0.0, []
    for _ in range(PASSOS):
        u = rede(w, p, v)
        if com_barreira:
            livre, u = u, barreira(p, v, u)
            mexeu += np.linalg.norm(u - livre, axis=-1).mean() / PASSOS
        ativo = (~bateu)[..., None]                                  # bateu, acabou
        v = np.where(ativo, v + DT * u, 0)
        v /= np.maximum(1, np.linalg.norm(v, axis=-1, keepdims=True) / V_MAX)
        p = p + DT * v
        bateu |= np.linalg.norm(p - PILAR, axis=-1) < R
        longe = np.linalg.norm(p - META, axis=-1)
        chegou |= (longe < 0.2) & ~bateu
        nota -= DT * longe + DT * 3 * bateu
        if gravar:
            filme.append(p[0].copy())
    return (nota, bateu, chegou, mexeu, np.array(filme)) if gravar else (nota, bateu, chegou, mexeu)

def treinar(semente, com_barreira, geracoes=40, populacao=100, elite=12):
    """Método da entropia cruzada: sorteia redes, fica com as melhores, sorteia em volta delas."""
    sorte = np.random.default_rng(semente)
    media, desvio, batidas = np.zeros(TAMANHO), np.ones(TAMANHO), []
    for _ in range(geracoes):
        w = media + desvio * sorte.normal(size=(populacao, TAMANHO))
        nota, bateu, *_ = episodios(w, sortear(sorte, 8), com_barreira)
        batidas.append(int(bateu.sum()))
        bons = w[np.argsort(nota.mean(1))[-elite:]]
        media, desvio = bons.mean(0), bons.std(0) + 0.03
    return media, batidas

if __name__ == "__main__":
    prova = sortear(np.random.default_rng(999), 500)
    for treino in (False, True):
        for semente in range(3):
            w, batidas = treinar(semente, treino)
            linha = f"treino {'com' if treino else 'sem'} barreira, semente {semente}: {sum(batidas):5d} batidas em 32000 tentativas"
            for uso in (False, True):
                _, bateu, chegou, mexeu = episodios(w[None], prova, uso)
                linha += f"  | prova {'com' if uso else 'sem'}: bate {100 * bateu.mean():4.1f}%, chega {100 * chegou.mean():5.1f}%"
            print(linha, flush=True)
```

</details>

Foram três treinos sem a barreira e três com ela. Depois, cada rede fez uma prova de 500 partidas novas, sem e com a barreira:

| Treino | Batidas em 32 mil tentativas | Prova sem barreira: bate | Prova com barreira: bate |
| --- | --- | --- | --- |
| sem, sorteio 1 | 7.526 | 1,8 % | 0 % |
| sem, sorteio 2 | 6.200 | 0,6 % | 0 % |
| sem, sorteio 3 | 6.432 | 1,2 % | 0 % |
| com, sorteio 1 | 0 | 99,8 % | 0 % |
| com, sorteio 2 | 0 | 100,0 % | 0 % |
| com, sorteio 3 | 0 | 100,0 % | 0 % |

Durante o treino, a diferença é brutal: milhares de batidas contra **nenhuma**. E, com a barreira ligada na prova, todas as seis chegam sempre.

Agora olhe a coluna do meio.

## As rodinhas da bicicleta

A rede que treinou protegida, quando perde a proteção, bate em até 100% das partidas. A que treinou apanhando quase não bate.

<cena-3d nome="rede-com-rodinhas"></cena-3d>

Faz sentido, se você pensar no que cada uma viveu. A primeira nunca bateu. Então nunca aprendeu que o pilar é um problema: ela mira em cima dele e deixa a barreira fazer a curva. É criança que só andou de bicicleta com rodinha.

A rede não ficou segura. **O conjunto** ficou. Então:

- Treinou com a barreira? Ela vai junto para o robô. Não é acessório de treino, é parte do controlador.
- Quer uma rede que se vire sozinha? Cobre dela, na recompensa, cada vez que a barreira precisar corrigir.
- Se o sensor que alimenta a barreira falhar, pare. Não siga só com a rede.

## Quem quebra a promessa

Matemática é boa, mas o robô não leu. Pus um piloto que **quer** bater, acelerador no fundo, mirando no pilar, 4000 vezes:

```text
sem barreira                          3766 de 4000, a pior a 1.50 m/s
com barreira, decide a cada 50 ms        0 de 4000
  a cada 10 ms                           0 de 4000
  a cada 200 ms                        636 de 4000, a pior a 1.08 m/s
  medida 100 ms atrasada                 0 de 4000
  medida 200 ms atrasada              2580 de 4000, a pior a 1.09 m/s
  idem, margem de 20 cm                  0 de 4000
  freio real é 60% do prometido        593 de 4000, a pior a 0.72 m/s
  idem, contando só com 50%            248 de 4000, a pior a 0.46 m/s
  idem, e margem de 6 cm                 0 de 4000
```

Três jeitos de quebrar, e os três são de engenharia:

- **Decidir devagar.** A cada 200 ms, a 1,5 m/s, ele anda 30 cm às cegas. Aí a margem de 3 cm vira enfeite.
- **Medir tarde.** Com 200 ms de atraso, a barreira protege o lugar onde o robô **estava**. Bateu em mais da metade.
- **Confiar demais no freio.** Piso molhado, bateria fraca, e o freio de verdade é 60% do prometido.

O remédio é pôr o problema dentro do $h$. Para o atraso, mais margem. Para o piso, contar com um freio pior **e** dar mais margem: só o freio pessimista não bastou. Com isso, as batidas voltaram a zero.

:::note[As minhas duas primeiras versões também quebraram]
A primeira só olhava o agora. Nos treinos, foram 15 batidas em 96 mil tentativas, e o piloto que quer bater conseguiu 62 em 4000, uma delas a mais de 1 m/s.

A segunda olhava a próxima decisão, mas previa a posição com a velocidade **antiga**. Passou em todos os testes com alfa 2, e bateu 42 vezes com alfa 0,5. Era menos de um milímetro de erro por passo, e o robô ia deslizando em volta do pilar até encostar.

A prova supõe tempo contínuo e conta exata. O computador não tem nenhum dos dois. Teste com quem quer quebrar.
:::

## Seguro não quer dizer que chega

A barreira só sabe dizer "não por aí". Ela não sabe o caminho.

Ponha um piloto que vai sempre reto para a meta, com o pilar no meio:

```text
empurrão de lado 0.0: chegaram 180 de 181
empurrão de lado 1.0: chegaram 181 de 181
```

De 181 partidas, uma ficou presa: a que vinha exatamente de frente. O piloto empurra para a frente, a barreira empurra para trás, e ninguém empurra de lado. Uma preferência boba, "perto do pilar, vá sempre para o mesmo lado", resolveu.

Aqui era um pilar redondo, e quase todo mundo escorrega para algum lado. Em um beco, em forma de U, não há escorregão que salve. Para isso existe [planejamento](/robos-moveis/planejamento/). A barreira é o último a falar, não o primeiro.

## Onde isso falha

- **O $h$ errado.** A barreira protege o que você escreveu. Se esqueceu o braço esticado do robô, ela deixa o braço bater, com prova e tudo.
- **Duas barreiras que brigam.** "Não chegue perto da parede" e "não chegue perto da pessoa" podem não ter solução juntas. Decida antes quem cede.
- **O que se mexe.** Se o obstáculo anda, a velocidade dele entra no $\dot h$. É o assunto de [gente andando](/robo-real/gente-andando/).
- **Robô que cai.** Frear forte derruba um robô de duas rodas. Para ele, "parar" não é seguro por definição, e o equilíbrio também precisa entrar na conta.
- **Alfa exagerado.** Grande demais, a barreira só acorda na última hora e dá um tranco. Pequeno demais, o robô fica medroso.

:::caution[Isso não é um sistema de segurança certificado]
A barreira é um programa que depende do mesmo sensor e do mesmo computador que podem falhar. Ela diminui muito os acidentes. Não substitui botão de emergência, limite de força nem sensor de segurança.
:::

## Experimento

No `escudo.py`, troque `ALFA = 2.0` por `0.5` e depois por `10`. Quem chega mais devagar? E, no `estresse.py`, alguma delas volta a bater?

<details>
<summary>O que deu aqui</summary>

| Alfa | Batidas do piloto que quer bater | Tempo até a meta, com um piloto normal |
| --- | --- | --- |
| 0,5 | 0 de 4000 | 5,2 s |
| 2 | 0 de 4000 | 4,4 s |
| 10 | 0 de 4000 | 4,4 s |

Nenhuma bate. O alfa pequeno começa a segurar mais cedo e custa uns 0,8 s. Do 2 para o 10, quase nada muda: o freio já manda sozinho.

</details>

## Treino rápido

1. $h=0{,}2$ e $\alpha=2$. Quanto $h$ pode cair por segundo?
2. O pedido já está do lado permitido. O que a barreira faz?
3. Por que $h=d$ não serve para um carrinho com inércia?
4. A rede treinou com a barreira. Posso tirar a barreira no robô?
5. Lyapunov e barreira: qual prova que chega e qual prova que não sai?

<details>
<summary>Respostas do treino</summary>

1. No máximo 0,4 por segundo
2. Nada
3. Porque não conta a velocidade: pode ser tarde para frear
4. Não. Ela pode ter aprendido a depender dela
5. Lyapunov, que chega. Barreira, que não sai

</details>

## Exercícios

**1.** Carrinho a 2 m/s, freio de 4 m/s², parede a 80 cm. Quanto vale $h=d-v^2/2a$? Está seguro?

<details>
<summary>Resposta 1</summary>

$0{,}8-4/8=0{,}3$ m. Está: se frear agora, sobram 30 cm.

</details>

**2.** Com $h=d$, $v_{\max}=1$ m/s e freio de 1 m/s², qual é o maior $\alpha$ que ainda dá tempo de frear?

<details>
<summary>Resposta 2</summary>

Seguir $v=\alpha d$ pede uma freada de $\alpha v$, porque $\dot v=\alpha\dot d=-\alpha v$. No pior caso, $\alpha\cdot1\le1$. Então $\alpha\le1$. O programa bateu com 3 e parou com 0,5.

</details>

**3.** Robô a 20 cm do pilar, $\mathbf n=(0;\ 1)$, $\alpha=1$, pedido $(0{,}5;\ -0{,}6)$. Qual é a velocidade corrigida?

<details>
<summary>Resposta 3</summary>

$\mathbf n\cdot\mathbf v=-0{,}6$, e o permitido é $-0{,}2$. Faltam 0,4: $(0{,}5;\ -0{,}2)$. A parte de lado não muda, e é por isso que ele escorrega em volta do pilar.

</details>

**4.** Sua medida chega 150 ms atrasada, e o robô anda a até 1,5 m/s. Quanto a posição pode estar errada?

<details>
<summary>Resposta 4</summary>

$1{,}5\times0{,}15=0{,}225$ m. É daí que sai o tamanho da margem.

</details>

**5.** Escreva uma recompensa que faça a rede depender menos da barreira.

<details>
<summary>Resposta 5</summary>

Some à recompensa $-c\,\lVert\mathbf u_{\text{corrigido}}-\mathbf u_{\text{rede}}\rVert$. Toda vez que a barreira precisa agir, a rede paga. Ela aprende a contornar antes de ser empurrada. Confira depois, sem a barreira e em simulação, se aprendeu mesmo.

</details>

## Para ir mais fundo

- Ames, Coogan, Egerstedt, Notomista, Sreenath e Tabuada, [Control Barrier Functions: Theory and Applications](https://arxiv.org/abs/1903.11199), 2019. É a porta de entrada.
- [MPC](/controle/mpc/), que põe a restrição dentro do plano em vez de corrigir no fim.

**Próximo:** [6.1 · Ruído e calibração](/estimacao/ruido-e-calibracao/)
