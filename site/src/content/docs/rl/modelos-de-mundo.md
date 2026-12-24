---
title: "8.18 · Modelos de mundo: treinar sonhando"
description: "O pêndulo cai uma vez, em menos de um segundo. Uma rede aprende a imitar o mundo, o piloto treina dentro dela e acorda sabendo equilibrar. Até o dia em que o sonho mente."
---

Antes de pular uma poça, você pula na cabeça. Vê onde o pé vai cair, desiste, dá a volta. Tudo isso sem molhar a meia.

O [SAC](/rl/sac/) não faz isso. Ele molha a meia 40 vezes. E o [RL offline](/rl/offline/) só relê o que já aconteceu.

E se o robô aprendesse **como o mundo reage**, e treinasse dentro da própria cabeça? Isso é um **modelo de mundo**. Aqui ele equilibra o pêndulo depois de **uma** queda. E depois a gente vê o sonho mentir na cara dele.

**Antes de começar:** [RL offline](/rl/offline/), [redes neurais](/rl/redes-neurais/) e [programação dinâmica](/rl/bellman/).

:::note[O que foi executado]
Tudo em simulação: o pêndulo desta parte do livro e um robô visto de cima. Nenhum robô de verdade. Quando eu digo "de verdade" aqui, é o simulador, e "sonho" é a rede que tenta imitá-lo. Os programas estão em [modelos-de-mundo.zip](/midia/modelos-de-mundo.zip).
:::

## Aprender o mundo é aprender a prever

O modelo responde uma pergunta só: estou assim, faço isso, **como fico daqui a pouco?**

$$
\hat s_{t+1}=s_t+f_\theta(s_t,\ a_t)
$$

A rede não prevê o estado inteiro, só **quanto ele muda**. Em 20 ms quase nada muda, e assim ela não gasta esforço para aprender que o robô continua onde estava.

E o rótulo vem de graça. Você não precisa dar nota nem mostrar o jeito certo. Basta esperar 20 ms e olhar. Até um tombo é uma ótima aula: ensina como se cai.

O ciclo tem três passos:

1. **Viva** um pouco e grave.
2. **Estude**: treine a rede para prever o que foi gravado.
3. **Sonhe**: treine o piloto só dentro da rede. Depois volte ao 1.

## Um tombo basta

Primeira partida: motor ao acaso. O pêndulo cai em menos de um segundo. São umas 25 linhas, e só.

<cena-3d nome="um-tombo-e-um-sonho"></cena-3d>

No programa, o piloto é uma rede. Como o mundo sonhado também é uma rede, dá para calcular a derivada da nota **através do tempo**: se eu empurrasse um pouco mais agora, quanto melhoraria daqui a 40 passos? No mundo de verdade ninguém te dá essa derivada.

```python
def sonhar(piloto, mundo, passos=300, lote=30):
    """Treina o piloto só com o modelo. Cada partida sonhada usa uma das redes, do começo ao fim."""
    escala, notas = torch.tensor(ESCALA, dtype=torch.float32), []
    for _ in range(passos):
        s = (torch.rand(mundo.quantas, lote, 2) * 2 - 1) * torch.tensor([0.15, 0.3]) / escala
        custo = 0
        for _ in range(HORIZONTE):
            a = torch.tanh(piloto(s))
            custo = custo + (0.8 * s[..., :1].clamp(-2.5, 2.5) ** 2 + 0.1 * a ** 2).mean()
            s = mundo.prever(s, a).clamp(-5, 5)
        piloto.descer(custo)
        notas.append(1 - custo.item() / HORIZONTE)
    return notas[-1]
```

<details>
<summary>mundo.py, completo (usa o pendulo.py do 8.1)</summary>

```python
"""Aprender um pêndulo de mentira com poucos dados, treinar dentro dele e só depois encostar no de verdade."""
import numpy as np
import torch
from pendulo import ESCALA, PASSOS, QUEDA, avancar, recompensa, sortear, testar

torch.set_num_threads(1)
HORIZONTE = 40                                                 # cada sonho dura 40 decisões = 0,8 s


class Redes:
    """Várias redes iguais, com sorteios diferentes, calculadas de uma vez. Entrada: (rede, linha, número)."""
    def __init__(self, quantas, entradas, saidas, largura=48):
        tam = [entradas, largura, largura, saidas]
        self.w = [(torch.randn(quantas, a, b) / a ** 0.5).requires_grad_() for a, b in zip(tam, tam[1:])]
        self.b = [torch.zeros(quantas, 1, b, requires_grad=True) for b in tam[1:]]
        self.opt = torch.optim.Adam(self.w + self.b, lr=3e-3)

    def __call__(self, x):
        for w, b in zip(self.w[:-1], self.b[:-1]):
            x = torch.tanh(x @ w + b)
        return x @ self.w[-1] + self.b[-1]

    def descer(self, perda):
        self.opt.zero_grad()
        perda.backward()
        self.opt.step()


class Mundo:
    """Prevê quanto o estado muda em uma decisão."""
    def __init__(self, quantas):
        self.redes, self.quantas = Redes(quantas, 3, 2), quantas

    def estudar(self, caderno, passos=600):
        x, y = caderno[:, :3], caderno[:, 3:5] - caderno[:, :2]
        self.tamanho = y.std(0) + 1e-6
        for _ in range(passos):                                # cada rede vê um sorteio diferente do caderno
            i = torch.randint(len(x), (self.quantas, 64))
            self.redes.descer(((self.redes(x[i]) - y[i] / self.tamanho) ** 2).mean((1, 2)).sum())

    def prever(self, s, a):
        return s + self.tamanho * self.redes(torch.cat([s, a], -1))


def sonhar(piloto, mundo, passos=300, lote=30):
    """Treina o piloto só com o modelo. Cada partida sonhada usa uma das redes, do começo ao fim."""
    escala, notas = torch.tensor(ESCALA, dtype=torch.float32), []
    for _ in range(passos):
        s = (torch.rand(mundo.quantas, lote, 2) * 2 - 1) * torch.tensor([0.15, 0.3]) / escala
        custo = 0
        for _ in range(HORIZONTE):
            a = torch.tanh(piloto(s))
            custo = custo + (0.8 * s[..., :1].clamp(-2.5, 2.5) ** 2 + 0.1 * a ** 2).mean()
            s = mundo.prever(s, a).clamp(-5, 5)
        piloto.descer(custo)
        notas.append(1 - custo.item() / HORIZONTE)
    return notas[-1]


def politica(piloto):
    def agir(estado):
        with torch.no_grad():
            return torch.tanh(piloto(torch.as_tensor(estado / ESCALA, dtype=torch.float32)[None]))[0, :, 0].numpy()
    return agir


def partida(rng, agir, ruido):
    """Uma partida no pêndulo de verdade. Devolve as linhas do caderno e se ficou em pé."""
    estado, linhas = sortear(rng, 1), []
    for _ in range(PASSOS):
        acao = np.clip(agir(estado) + ruido * rng.normal(size=1), -1, 1)
        novo = avancar(estado, acao)
        linhas.append([*(estado[0] / ESCALA), acao[0], *(novo[0] / ESCALA)])
        estado = novo
        if abs(estado[0, 0]) > QUEDA:
            return linhas, False
    return linhas, True


def aprender(semente, quantas=5, rodadas=8):
    torch.manual_seed(semente)
    rng = np.random.default_rng(semente)
    linhas, em_pe = partida(rng, lambda e: rng.uniform(-1, 1, 1), 0)   # primeira partida: motor ao acaso
    quedas, historia, piloto = int(not em_pe), [], Redes(1, 2, 1)
    for _ in range(rodadas):
        mundo = Mundo(quantas)
        mundo.estudar(torch.tensor(np.array(linhas), dtype=torch.float32))
        sonho = sonhar(piloto, mundo)
        nota, _ = testar(politica(piloto), np.random.default_rng(1))   # só para o gráfico: o robô não vê esta prova
        historia.append((len(linhas), quedas, 200 * sonho, nota.mean()))
        novas, em_pe = partida(rng, politica(piloto), 0.1)
        linhas, quedas = linhas + novas, quedas + int(not em_pe)
    return historia, mundo, piloto
```

</details>

Dez sorteios. A nota máxima é 200:

```text
semente 0:  30 decisões, 1 queda, nota  199   depois  230 decisões, 1 queda, nota  199
semente 1:  23 decisões, 1 queda, nota  199   depois  223 decisões, 1 queda, nota  199
semente 2:  21 decisões, 1 queda, nota  198   depois  221 decisões, 1 queda, nota  199
semente 3:  18 decisões, 1 queda, nota  195   depois  218 decisões, 1 queda, nota  199
semente 4:  38 decisões, 1 queda, nota  199   depois  238 decisões, 1 queda, nota  199
semente 5:  17 decisões, 1 queda, nota  199   depois  217 decisões, 1 queda, nota  199
semente 6:  30 decisões, 1 queda, nota  199   depois  230 decisões, 1 queda, nota  199
semente 7:  20 decisões, 1 queda, nota  199   depois  220 decisões, 1 queda, nota  199
semente 8:  30 decisões, 1 queda, nota  199   depois  230 decisões, 1 queda, nota  199
semente 9:  24 decisões, 1 queda, nota  199   depois  224 decisões, 1 queda, nota  199
```

Uma queda em cada um, a da primeira partida. O SAC, no mesmo pêndulo, precisou de 38 a 52 quedas e de umas 2000 decisões.

Não é mágica, e a comparação não é justa em tudo:

- Aqui o piloto **conhece a fórmula da nota**. O SAC só recebia o número.
- O pêndulo é simples e liso. Vinte e poucos pontos já mostram quase tudo.
- O computador trabalha muito mais por decisão. Troca-se tombo por conta.

Em robô, tombo é caro e conta é barata. É uma boa troca.

## Quanto tempo dá para sonhar?

Cada previsão erra um tiquinho. A seguinte parte do lugar errado e erra em cima do erro. Dei os mesmos comandos ao pêndulo e ao modelo, e medi a diferença:

| Passos sonhados | Erro mediano |
| --- | --- |
| 1 (20 ms) | 0,03° |
| 5 (100 ms) | 0,15° |
| 10 (200 ms) | 0,32° |
| 25 (500 ms) | 1,58° |
| 50 (1000 ms) | 27,72° |

**Na mão.** O pêndulo é instável. Perto do topo, um desvio cresce como $e^{\sqrt{30}\,t}$, porque a gravidade puxa a favor da queda. Em meio segundo, ou 25 passos:

$$
e^{5{,}5\cdot0{,}5}\approx 16
$$

Qualquer errinho fica 16 vezes maior, mesmo que o modelo não erre mais nada. Em 1 segundo, são uns 240.

Mas repare: aqui os comandos eram **fixos**. Quando é o piloto que dirige o sonho, ele vê o desvio e corrige, e o erro não dispara. É a realimentação de sempre, funcionando até dentro da cabeça.

Mesmo assim, o costume é sonhar curto. O programa sonha 0,8 s, volta para um estado novo e sonha de novo. No começo do treino o piloto ainda não corrige nada, e quanto mais longe ele vai, mais perto fica de lugares que o modelo nunca viu.

## Sonhar em imagens

E se o robô não tem um estado prontinho, só uma câmera? A ideia é a mesma, com um passo a mais. Ninguém precisa imaginar ponto por ponto da foto:

1. **Aperte** a foto em poucos números. Aqui, duas fotos de 24 × 24 viram **quatro** números. Duas, porque uma foto parada não mostra velocidade.
2. **Imagine** só com os quatro: como eles mudam com este comando?
3. **Desenhe** de volta, para comparar com a foto que veio.

$$
z_t=\text{apertar}(\text{fotos}),\qquad z_{t+1}=z_t+f_\theta(z_t,a_t),\qquad \text{foto}_t=\text{desenhar}(z_t)
$$

A perda (em inglês, *loss*) compara as fotos imaginadas com as que aconteceram. Ninguém disse à rede que existe ângulo, velocidade ou pêndulo. Ela viu 300 filmes curtos e se virou.

<cena-3d nome="fotos-imaginadas"></cena-3d>

A cena mostra as três partidas que mais balançam, entre 50 que a rede nunca viu. Em todas as 50, o erro mediano do ângulo desenhado foi:

```text
 1 fotos imaginadas: erro mediano  0.04 graus, e em 1 de cada 10 partidas passa de 0.1
 5 fotos imaginadas: erro mediano  0.04 graus, e em 1 de cada 10 partidas passa de 0.1
10 fotos imaginadas: erro mediano  0.09 graus, e em 1 de cada 10 partidas passa de 0.2
20 fotos imaginadas: erro mediano  0.28 graus, e em 1 de cada 10 partidas passa de 1.0
30 fotos imaginadas: erro mediano  0.95 graus, e em 1 de cada 10 partidas passa de 3.3
40 fotos imaginadas: erro mediano  3.01 graus, e em 1 de cada 10 partidas passa de 8.7
58 fotos imaginadas: erro mediano  14.2 graus, e em 1 de cada 10 partidas passa de 21.8
```

Meio segundo de vídeo imaginado, com menos de 1° de erro. Depois a deriva ganha, como antes.

Este é o esqueleto do **Dreamer**. O de verdade acrescenta três coisas: uma [memória](/rl/memoria-e-curriculo/) dentro do $z$, um sorteio para o que não dá para prever, e um crítico, que diz quanto vale o futuro depois que o sonho acaba. Com ele, o time do DayDreamer ensinou um robô de quatro patas de verdade a andar em cerca de uma hora, sem simulador.

<details>
<summary>imagens.py, completo</summary>

```python
"""Um modelo de mundo que só vê imagens: aperta duas fotos em poucos números, imagina o futuro e desenha o que imaginou."""
import time
import numpy as np
import torch
from torch import nn
from pendulo import avancar, sortear
torch.set_num_threads(4)
L = 24
yy, xx = np.mgrid[0:L, 0:L]


def foto(estado):
    """Desenha o pêndulo em 24×24 pontos, de 0 a 1."""
    f = np.asarray(estado)[..., 0][..., None, None] * 1.6             # aumenta o ângulo para caber mais movimento na foto
    px, py = L / 2 - .5 + 17 * np.sin(f), L - 2 - 17 * np.cos(f)
    bx, by = L / 2 - .5, L - 2
    t = np.clip(((xx - bx) * (px - bx) + (yy - by) * (py - by)) / 17 ** 2, 0, 1)
    haste = np.exp(-((xx - bx - t * (px - bx)) ** 2 + (yy - by - t * (py - by)) ** 2) / 0.8)
    return np.maximum(0.6 * haste, np.exp(-((xx - px) ** 2 + (yy - py) ** 2) / 6)).astype(np.float32)


def filmes(rng, quantos, passos):
    """Partidas com um PD fraco e muito tremor. Devolve estados (tempo, partida, 2) e comandos."""
    s, S, A = sortear(rng, quantos), [], []
    tremor = np.zeros(quantos)
    for _ in range(passos):
        tremor = 0.9 * tremor + 0.35 * rng.normal(size=quantos)
        a = np.clip(s / [0.2, 1.0] @ np.array([2.6, 1.0]) + tremor, -1, 1)
        S.append(s); A.append(a)
        s = avancar(s, a)
    return np.array(S), np.array(A, dtype=np.float32)


Z = 4
class Sonhador(nn.Module):
    def __init__(self):
        super().__init__()
        P = 2 * L * L
        self.apertar = nn.Sequential(nn.Linear(P, 128), nn.ELU(), nn.Linear(128, 64), nn.ELU(), nn.Linear(64, Z))
        self.imaginar = nn.Sequential(nn.Linear(Z + 1, 64), nn.ELU(), nn.Linear(64, Z))
        self.desenhar = nn.Sequential(nn.Linear(Z, 64), nn.ELU(), nn.Linear(64, 128), nn.ELU(), nn.Linear(128, L * L))
    def sonho(self, z, acoes):
        Zs = []
        for a in acoes:
            z = z + self.imaginar(torch.cat([z, a[:, None]], -1)); Zs.append(z)
        return torch.stack(Zs)

if __name__ == '__main__':
    t0 = time.time()
    torch.manual_seed(0); rng = np.random.default_rng(0)
    S, A = filmes(rng, 300, 60)
    F = torch.tensor(foto(S)); A = torch.tensor(A)
    m = Sonhador(); opt = torch.optim.Adam(m.parameters(), 2e-3); N = 4000; K = 12
    sch = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, total_steps=N)
    for k in range(N):
        i = torch.randint(300, (64,)); t = int(torch.randint(1, 60 - K, (1,)))
        par = torch.cat([F[t - 1, i], F[t, i]], 1).flatten(1)
        z = m.apertar(par)
        zs = torch.cat([z[None], m.sonho(z, A[t:t + K, i])])
        perda = ((m.desenhar(zs) - F[t:t + K + 1, i].flatten(2)) ** 2).mean()
        opt.zero_grad(); perda.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1.); opt.step(); sch.step()
        if k % 1000 == 999: print(k + 1, perda.item(), f'{time.time()-t0:.0f}s', flush=True)
    torch.save(m.state_dict(), 'imagens.pt')
    S2, A2 = filmes(np.random.default_rng(99), 50, 60); F2 = torch.tensor(foto(S2)); A2 = torch.tensor(A2)
    ang = np.linspace(-.6, .6, 601); G = foto(np.stack([ang, 0 * ang], -1)).reshape(601, -1)
    with torch.no_grad():
        z = m.apertar(torch.cat([F2[0], F2[1]], 1).flatten(1)); D = m.desenhar(m.sonho(z, A2[1:59])).numpy()
    lido = np.stack([ang[(((d[:, None] - G[None]) ** 2).sum(-1)).argmin(1)] for d in D])
    e = np.abs(lido - S2[2:60, :, 0]) * 57.3
    for k in (1, 5, 10, 20, 30, 40, 58): print('sonho de', k, 'fotos: erro mediano de ângulo (graus)', round(float(np.median(e[k - 1])), 2), 'pior 10%', round(float(np.quantile(e[k-1], .9)), 1))
```

</details>

## O dia em que o sonho mente

Agora um robô visto de cima. Ele tem gravados 30 passeios da saída até a meta, todos dando a volta por cima. No meio do mapa há um **atoleiro**, e ali ele anda a 5% da velocidade. Só que ninguém nunca passou por lá, então ninguém gravou.

O modelo aprende com os passeios. O piloto planeja dentro dele, com a [programação dinâmica](/rl/bellman/) do 8.3. E tem uma ideia brilhante: por que dar a volta, se dá para ir reto?

<cena-3d nome="atoleiro-no-atalho"></cena-3d>

A rede nunca viu o meio, e mesmo assim respondeu. Chutou uns 35% da velocidade. Um chute errado, e o piloto foi direto nele.

É a mesma história do [crítico que sonha](/rl/offline/): **quem otimiza procura os erros do modelo**. Quanto melhor o piloto, melhor ele acha a mentira.

### Saber que não sabe

A defesa clássica é treinar várias redes, cada uma com seu sorteio. Onde há dados, elas concordam, porque todas viram a mesma coisa. Onde não há, cada uma chuta de um jeito. A **discordância** vira um medidor de dúvida, e o piloto paga por ela:

$$
\text{custo}=1+\text{medo}\times\text{dúvida}(s,a)
$$

A outra defesa é mais simples: **tente uma vez**, grave o vexame e treine de novo.

```text
20 sorteios, 20 partidas em cada um
medo 0  volta 1: chegam no sonho 100%, de verdade  50%
medo 0  volta 2: chegam no sonho 100%, de verdade  98%
medo 0  volta 3: chegam no sonho 100%, de verdade  88%
medo 5  volta 1: chegam no sonho 100%, de verdade  56%
medo 5  volta 2: chegam no sonho 100%, de verdade 100%
medo 5  volta 3: chegam no sonho 100%, de verdade 100%
medo 20 volta 1: chegam no sonho 100%, de verdade  87%
medo 20 volta 2: chegam no sonho 100%, de verdade  89%
medo 20 volta 3: chegam no sonho 100%, de verdade  95%
na lama, antes de tentar: o modelo prevê 35% da velocidade (a verdade é 5%); dúvida 0.20, e 0.03 onde há dados
```

Cada "volta" é um sonho, uma tentativa de verdade e um treino novo. O que eu leio aí:

- **No sonho, todo mundo chega. Sempre.** Olhar só o sonho não serve para nada.
- **Sem medo, metade se dá mal** na primeira volta. Depois de uma única tentativa, 98% chegam. O tombo ensinou o que faltava.
- **Medo 5 com uma tentativa** foi o melhor: 100%, e continuou assim.
- **Medo sozinho não garante.** Com 20, foram 87% de cara, sem nenhum tombo. Mas às vezes as cinco redes erram juntas, e concordar no erro parece certeza.
- **Mais dados não curam tudo.** Sem medo, a terceira volta foi pior que a segunda: 88%. Cada treino é um sorteio, e a borda do atoleiro é dura para uma rede lisa.

<details>
<summary>atoleiro.py, completo (usa o mundo.py)</summary>

```python
"""O sonho que mente: um atoleiro que ninguém gravou, bem no meio do atalho."""
from multiprocessing import get_context
import numpy as np
import torch
from mundo import Redes

DT, PASSOS, LAMA, META = 0.1, 60, 0.7, np.array([2.0, 0.0])       # robô de até 1,5 m/s; na lama, 5% disso
torch.set_num_threads(1)


def andar(p, a):
    a = a / np.maximum(1, np.linalg.norm(a, axis=-1, keepdims=True))
    na_lama = np.linalg.norm(p, axis=-1, keepdims=True) < LAMA
    return p + DT * 1.5 * a * np.where(na_lama, 0.05, 1)


def passeios(rng, quantos=30):
    """O que foi gravado: gente dando a volta por cima, com a mão trêmula."""
    linhas = []
    for _ in range(quantos):
        p, topo = np.array([-2.0, 0.0]) + rng.normal(0, 0.15, 2), rng.uniform(1.2, 1.8)
        for alvo in (np.array([rng.uniform(-0.6, 0.6), topo]), META):
            for _ in range(25):
                d = alvo - p
                if np.linalg.norm(d) < 0.2:
                    break
                a = d / np.linalg.norm(d) + rng.normal(0, 0.4, 2)
                a /= max(1, np.linalg.norm(a))
                novo = andar(p, a)
                linhas.append([*p, *a, *(novo - p)])
                p = novo
    return linhas


class Mundo:
    """Cinco redes que preveem o passo. A dúvida é quanto elas discordam."""
    def __init__(self, linhas, quantas=5, passos=1500):
        d = torch.tensor(np.array(linhas), dtype=torch.float32)
        self.redes = Redes(quantas, 4, 2)
        for _ in range(passos):
            i = torch.randint(len(d), (quantas, 128))
            self.redes.descer(((self.redes(d[i][..., :4]) - d[i][..., 4:] / 0.1) ** 2).mean((1, 2)).sum())

    def prever(self, p, a):
        x = torch.tensor(np.concatenate([p, a], -1), dtype=torch.float32)
        with torch.no_grad():
            todas = self.redes(x.expand(len(self.redes.b[0]), -1, -1)).numpy() * 0.1
        return p + todas.mean(0), np.sqrt(todas.var(0).sum(-1)) / 0.1


X, Y = np.linspace(-2.6, 2.6, 53), np.linspace(-2, 2, 41)          # casas de 10 cm
CASAS = np.stack(np.meshgrid(X, Y, indexing="ij"), -1).reshape(-1, 2)
RUMOS = np.array([[np.cos(t), np.sin(t)] for t in np.arange(24) * np.pi / 12])


def ler(V, p):
    """Valor em um ponto qualquer, misturando as quatro casas vizinhas."""
    u = np.clip((p[..., 0] + 2.6) / 0.1, 0, 51.999)
    v = np.clip((p[..., 1] + 2.0) / 0.1, 0, 39.999)
    i, j = u.astype(int), v.astype(int)
    u, v = u - i, v - j
    return (1 - u) * ((1 - v) * V[i, j] + v * V[i, j + 1]) + u * ((1 - v) * V[i + 1, j] + v * V[i + 1, j + 1])


def planejar(mundo, medo):
    """Programação dinâmica dentro do sonho: quantas decisões faltam até a meta, em cada casa."""
    p = np.repeat(CASAS, len(RUMOS), 0)
    novo, duvida = mundo.prever(p, np.tile(RUMOS, (len(CASAS), 1)))
    fora = (np.abs(novo[:, 0]) > 2.6) | (np.abs(novo[:, 1]) > 2)
    custo = 1 + medo * duvida + 100 * fora
    V, meta = np.zeros((53, 41)), (np.linalg.norm(CASAS - META, axis=1) < 0.25).reshape(53, 41)
    for _ in range(150):
        V = np.where(meta, 0, (custo + ler(V, novo)).reshape(-1, len(RUMOS)).min(1).reshape(53, 41))

    def piloto(p):
        q = np.repeat(p, len(RUMOS), 0)
        n, d = mundo.prever(q, np.tile(RUMOS, (len(p), 1)))
        return RUMOS[(medo * d + ler(V, n)).reshape(-1, len(RUMOS)).argmin(1)]
    return piloto


def viajar(piloto, passo, semente=1, quantas=20):
    """Vai até a meta com o passo dado: o de verdade ou o sonhado."""
    p = np.array([-2.0, 0.0]) + np.random.default_rng(semente).normal(0, 0.15, (quantas, 2))
    caminho, linhas, chegou = [p], [], np.zeros(quantas, bool)
    for _ in range(PASSOS):
        a = piloto(p)
        novo = np.where(chegou[:, None], p, passo(p, a))
        linhas += np.concatenate([p, a, novo - p], 1)[~chegou].tolist()
        p = novo
        chegou |= np.linalg.norm(p - META, axis=1) < 0.3
        caminho.append(p)
    return np.array(caminho), int(chegou.sum()), linhas


def uma(t):
    medo, semente = t
    torch.manual_seed(semente)
    linhas, saida = passeios(np.random.default_rng(semente)), []
    for _ in range(3):                                              # sonha, tenta uma vez de verdade, aprende
        mundo = Mundo(linhas)
        piloto = planejar(mundo, medo)
        sonho = viajar(piloto, lambda p, a: mundo.prever(p, a)[0])[1]
        lama = mundo.prever(np.zeros((1, 2)), RUMOS[:1])
        gente = mundo.prever(np.array([[0.0, 1.5]]), RUMOS[:1])
        saida.append((sonho, viajar(piloto, andar)[1], lama[0][0, 0] / 0.15, lama[1][0], gente[1][0]))
        linhas = linhas + viajar(piloto, andar, 100, 1)[2]
    return saida


if __name__ == "__main__":
    medos = (0, 5, 20)
    with get_context("spawn").Pool(6) as fila:
        r = np.array(fila.map(uma, [(m, s) for m in medos for s in range(20)], chunksize=1)).reshape(len(medos), 20, 3, 5)
    print("20 sorteios, 20 partidas em cada um")
    for m, x in zip(medos, r):
        for k in range(3):
            print(f"medo {m:<2} volta {k + 1}: chegam no sonho {x[:, k, 0].sum() / 400:4.0%}, de verdade {x[:, k, 1].sum() / 400:4.0%}")
    x = r[0, :, 0]
    print(f"na lama, antes de tentar: o modelo prevê {x[:, 2].mean():.0%} da velocidade (a verdade é 5%); dúvida {x[:, 3].mean():.2f}, e {x[:, 4].mean():.2f} onde há dados")
```

</details>

:::note[Tentei fazer o pêndulo mentir, e ele não quis]
Meu primeiro plano era enganar o sonho com um caderno pobre: um professor que nunca treme. O modelo errou feio a força do motor. Previu 7,5 rad/s², e o certo é 12. E o piloto equilibrou mesmo assim, em todos os sorteios. Controle com realimentação perdoa muito modelo ruim. Foi preciso um atoleiro para a mentira doer.
:::

## Isso não é MPC?

É parente próximo. O [MPC](/controle/mpc/) também imagina o futuro antes de agir. Muda de onde vem o modelo e quando se pensa:

| | Modelo | Quando pensa |
| --- | --- | --- |
| MPC | equação que você escreveu | a cada passo |
| PETS | redes que aprenderam, com dúvida | a cada passo |
| Dreamer | rede que aprendeu, com foto apertada | antes: treina o piloto no sonho |
| PPO no MuJoCo | simulador que alguém escreveu | antes: treina o piloto no simulador |

Se você tem a equação, use a equação. Modelo aprendido é para o que você não sabe escrever: pneu no tapete, pano, água, uma foto.

Dá para juntar também: a equação faz o grosso, e a rede aprende só o **que sobrou**. Precisa de menos dados e erra menos longe deles.

## Onde isso falha

- **Contato.** Bateu, soltou, escorregou: o mundo muda de repente, e rede gosta de coisa lisa. Foi a borda do atoleiro.
- **Sonho comprido sem correção.** Com comandos fixos, o erro cresce rápido em tudo que é instável.
- **Dúvida que não duvida.** Redes parecidas erram parecido. Discordar é um bom sinal de alerta. Concordar não é garantia.
- **O que a loss não vê.** Na foto, um parafuso no chão são dois pontos. A rede pode apertar a imagem e jogar o parafuso fora.
- **O mundo mudou.** Trocou a roda, o sonho é do robô antigo.

No robô, o sonho propõe e a [barreira](/controle/barreiras/) confere.

## Experimento

No `mundo.py`, troque `HORIZONTE = 40` por 5 e depois por 100. Com 5 passos, 0,1 s, dá para perceber que o pêndulo vai cair?

<details>
<summary>O que deu aqui</summary>

```text
horizonte 5    notas  195  198  166  157  198  199
horizonte 40   notas  199  199  198  195  199  199
horizonte 100  notas  199  199  198  196  199  199
```

Com 5 passos ele aprende, mas dois sorteios ficaram para trás, com 157 e 166. Em 0,1 s o tombo ainda não apareceu direito, e o piloto não vê o preço de ser preguiçoso. Com 100, foi tão bem quanto com 40: o piloto corrige dentro do sonho, e o erro não dispara. Só custa mais conta.

</details>

## Treino rápido

1. O que entra e o que sai de um modelo de mundo?
2. Por que prever a mudança, e não o estado?
3. O sonho deu 100%. O que isso prova sobre o robô?
4. Cinco redes concordam. Posso confiar?
5. Por que duas fotos, e não uma?

<details>
<summary>Respostas do treino</summary>

1. Entram estado e ação, sai o próximo estado
2. Porque quase nada muda em um passo, e a mudança é o que interessa
3. Nada, até testar de verdade
4. Mais do que se discordassem, mas podem errar juntas
5. Uma foto parada não mostra velocidade

</details>

## Exercícios

**1.** Um erro de 0,1° cresce como $e^{5{,}5\,t}$. Em quanto tempo ele vira 10°?

<details>
<summary>Resposta 1</summary>

Precisa crescer 100 vezes: $t=\ln(100)/5{,}5=0{,}84$ s. São uns 42 passos.

</details>

**2.** O atalho pelo atoleiro tem 1,4 m de lama. O robô anda a 1,5 m/s, e a 5% disso na lama. Quanto tempo ele perde lá dentro?

<details>
<summary>Resposta 2</summary>

$1{,}4/0{,}075\approx19$ s. A prova dura 6 s. O caminho pela lama nunca chega a tempo.

</details>

**3.** Dar a volta custa 8 passos a mais. O atalho tem 10 passos com dúvida 0,2. A partir de que medo o piloto dá a volta?

<details>
<summary>Resposta 3</summary>

O atalho paga $10\times0{,}2\times\text{medo}=2\times\text{medo}$. Passa de 8 quando o medo passa de 4.

</details>

**4.** O que acontece se o medo for enorme?

<details>
<summary>Resposta 4</summary>

O piloto só anda onde já andou. Vira quase uma cópia do que foi gravado e nunca descobre um caminho melhor. É a coleira apertada do RL offline.

</details>

**5.** Seu robô tem uma equação boa, mas o atrito do piso ninguém sabe. Como usar um modelo de mundo?

<details>
<summary>Resposta 5</summary>

Preveja com a equação e treine a rede só na sobra: $s_{t+1}-\text{equação}(s_t,a_t)$. Onde não houver dados, faça a sobra tender a zero, e você volta para a equação em vez de voltar para um chute.

</details>

## Para ir mais fundo

- Ha e Schmidhuber, [World Models](https://arxiv.org/abs/1803.10122), 2018. O que deu nome à ideia, com um piloto que treina no próprio sonho.
- Chua, Calandra, McAllister e Levine, [Deep Reinforcement Learning in a Handful of Trials](https://arxiv.org/abs/1805.12114), 2018. É o PETS, com as redes que discordam.
- Hafner, Pasukonis, Ba e Lillicrap, [Mastering Diverse Domains through World Models](https://arxiv.org/abs/2301.04104), 2023. É o DreamerV3.
- Wu, Escontrela, Hafner, Goldberg e Abbeel, [DayDreamer](https://arxiv.org/abs/2206.14176), 2022. O sonho em robôs de verdade.

**Próximo:** [8.19 · Quatro patas: ensinar um robô a trotar](/rl/quadrupede/)
