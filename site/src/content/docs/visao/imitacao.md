---
title: "11.9 · Aprender vendo: imitação, difusão e robôs que obedecem frases"
description: "Você mostra 200 vezes como se pega um copo. O robô copia quase perfeito, fecha a mão no ar e sobe todo satisfeito, sem copo nenhum. O que faltou mostrar?"
---

Você mostra 200 vezes como se pega um copo. O robô copia quase perfeito. Aí, na vez dele, fecha a mão no ar e sobe todo satisfeito, sem copo nenhum.

O que faltou mostrar? Faltou mostrar um **erro**. O professor nunca fechou a mão no ar, então ninguém ensinou o que fazer depois.

No [projeto do braço](/visao/projeto-braco-que-ve/), você escreveu cada etapa: achar a peça, virar pixel em metro, descer, fechar. Aqui não tem etapa. Entra uma foto, sai um movimento, e a regra é uma só: faça como o professor. No fim, o mesmo robô vai obedecer a "pegue a caixa", com a receita dos grandes modelos de robô de hoje.

**Antes de começar:** o [projeto do braço](/visao/projeto-braco-que-ve/), que empresta a mesa, e o [Vision Transformer](/visao/vision-transformer/), que empresta a atenção.

## Por que não usar RL?

Dá para usar. Mas pense no copo. Um robô que mexe as juntas ao acaso quase nunca levanta um copo, e sem copo levantado não há recompensa para seguir. Você teria que inventar [recompensas](/rl/recompensa-e-ambiente/) para cada pedacinho do caminho.

Mostrar é mais fácil que dar nota. Quem já ensinou alguém a dirigir sabe. E se as aulas gravadas misturam gente boa e gente ruim, o [RL offline](/rl/offline/) separa.

| | RL | Imitação |
| --- | --- | --- |
| O que você dá | uma nota | exemplos do que fazer |
| Precisa errar muito? | sim, milhões de passos | não para começar |
| Pode passar do professor? | pode | em geral, não |
| Onde quebra | recompensa mal feita | situação que o professor nunca mostrou |

## O caderno do professor

Imitação é aprendizado supervisionado, igual ao do detector. Muda o que está escrito no **rótulo**: em vez de "tem um copo aqui", é "nesta situação, eu faria isto".

![Seis instantes de uma aula: a foto, o que o braço sente e a ação que o professor escolheu](/midia/imitacao-caderno.png)

Cada linha do caderno tem três partes:

- **A foto**, 64 × 64, de uma câmera ao lado da mesa.
- **O corpo**, quatro números: onde a mão está e quanto os dedos estão abertos.
- **A ação**, outros quatro: quanto a mão anda em $x$, $y$, $z$ e se os dedos fecham.

A loss é a distância entre a ação da rede e a do professor:

$$
\min_\theta\;\sum_{i}\big\|\pi_\theta(\text{foto}_i,\text{corpo}_i)-a_i^{\text{professor}}\big\|
$$

O nome disso é **clonagem de comportamento**. Repare no que **não** está aí: a câmera não foi calibrada, ninguém falou em copo, e a loss nem sabe se o copo subiu.

O nosso professor é um programa que trapaceia: lê a posição do copo no simulador. No mundo real, é uma pessoa guiando o braço com um controle.

<details>
<summary>bancada.py, completo (usa o celula.py do projeto)</summary>

```python
"""Uma bancada para aprender por imitação: copo, caixa, uma câmera de lado e um professor que sabe pegar."""
import mujoco as mj
import numpy as np
from celula import juntas, montar

PASSO, PASSOS = 0.03, 40                                    # a mão anda até 3 cm por decisão; 40 decisões, a 10 por segundo
FUNDO, CHEGOU = (0.022, 0.010), 0.008                       # altura da pega (copo, caixa) e distância em que já dá para fechar

class Bancada:
    def __init__(self, camera=(1.0, -0.25, 0.55)):
        self.m = montar((0, 1, 1))
        self.d = mj.MjData(self.m)
        self.desenhista = mj.Renderer(self.m, 64, 64)
        self.apontar(np.array(camera), np.array([0.40, 0.0, 0.08]))

    def apontar(self, olho, alvo):
        """Tira a câmera do teto e põe de lado, olhando para a mesa."""
        z = (olho - alvo) / np.linalg.norm(olho - alvo)
        x = np.cross([0, 0, 1], z)
        x /= np.linalg.norm(x)
        camera = self.m.camera("alto")
        camera.pos[:] = olho
        mj.mju_mat2Quat(camera.quat, np.column_stack([x, np.cross(z, x), z]).ravel())
        camera.fovy[:] = 30

    def sortear(self, rng, alvo=0, com_caixa=False):
        """Começa outro episódio. `alvo` é a peça pedida: 0 é o copo, 1 é a caixa."""
        m, d, self.alvo = self.m, self.d, alvo
        copo = caixa = rng.uniform([0.32, -0.12], [0.52, 0.12])
        while np.linalg.norm(copo - caixa) < 0.11:
            caixa = rng.uniform([0.32, -0.12], [0.52, 0.12])
        if not com_caixa:
            caixa = (-0.6, 0.3)                             # atrás da base, fora da foto
        mj.mj_resetData(m, d)
        self.mao = np.array([0.30, 0.0, 0.22]) + rng.uniform(-1, 1, 3) * [0.05, 0.10, 0.04]
        d.qpos[:5] = d.ctrl[:5] = juntas(*self.mao, np.pi / 2)
        d.qpos[5:7] = d.ctrl[5:7] = 0.04
        d.qpos[7:28] = [*copo, 0.031, 1, 0, 0, 0, *caixa, 0.021, 1, 0, 0, 0, -0.6, -0.3, 0.021, 1, 0, 0, 0]
        mj.mj_forward(m, d)

    def ver(self):
        """O que o aluno recebe: a foto e o que o braço sente (posição da mão e abertura dos dedos)."""
        self.desenhista.update_scene(self.d, "alto")
        foto = self.desenhista.render().astype(np.float32).mean(-1) / 255
        return foto, np.array([*self.mao, self.d.qpos[5] + self.d.qpos[6]], dtype=np.float32)

    def agir(self, acao):
        """Ação: quanto a mão anda em x, y, z (de -1 a 1) e se os dedos fecham (maior que 0,5)."""
        m, d = self.m, self.d
        self.mao = np.clip(self.mao + PASSO * np.clip(acao[:3], -1, 1), [0.22, -0.2, 0.015], [0.60, 0.2, 0.30])
        inicio, fim = d.ctrl[:5].copy(), juntas(*self.mao, np.pi / 2)
        d.ctrl[5:7] = 0.0 if acao[3] > 0.5 else 0.04
        for k in range(50):
            d.ctrl[:5] = inicio + (k + 1) / 50 * (fim - inicio)
            mj.mj_step(m, d)

    def peca(self):
        return self.d.qpos[7 + 7 * self.alvo:10 + 7 * self.alvo]

    def pegou(self):
        return bool(self.peca()[2] > 0.10)

def professor(b):
    """Trapaceia: lê a posição da peça direto do simulador."""
    peca, abertura = b.peca(), b.d.qpos[5] + b.d.qpos[6]
    falta = peca[:2] - b.mao[:2]
    longe = np.linalg.norm(falta)
    acima = b.mao[2] - peca[2]
    if 0.01 < abertura < 0.045 and longe < 0.02 and acima < 0.06:  # já está na mão: sobe
        return np.array([0, 0, 1, 1], dtype=np.float32)
    if longe < CHEGOU and acima < 0:                        # em volta da peça: fecha
        return np.array([0, 0, 0, 1], dtype=np.float32)
    altura = FUNDO[b.alvo] + min(0.10, 3 * max(0, longe - CHEGOU / 2))
    return np.array([*np.clip(np.array([*falta, altura - b.mao[2]]) / PASSO, -1, 1), 0], dtype=np.float32)
```

</details>

O aluno é pequeno. Convoluções olham a foto, o corpo entra do lado, e saem quatro números. Salve como `aluno.py`:

```python
"""O aluno: uma foto e quatro números entram, uma ação sai. Copia o professor e mais nada."""
import numpy as np
import torch
from torch import nn
from bancada import PASSOS, Bancada, professor

PLACA = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
torch.set_num_threads(1)

class Aluno(nn.Module):
    def __init__(self):
        super().__init__()
        self.olhos = nn.Sequential(nn.Conv2d(1, 16, 5, 2, 2), nn.ReLU(), nn.Conv2d(16, 32, 3, 2, 1), nn.ReLU(),
                                   nn.Conv2d(32, 32, 3, 2, 1), nn.ReLU(), nn.Flatten(), nn.Linear(32 * 8 * 8, 64), nn.ReLU())
        self.decide = nn.Sequential(nn.Linear(64 + 4, 128), nn.ReLU(), nn.Linear(128, 64), nn.ReLU(), nn.Linear(64, 4))

    def forward(self, foto, corpo):
        corpo = (corpo - corpo.new_tensor([0.4, 0.0, 0.12, 0.06])) / corpo.new_tensor([0.1, 0.1, 0.1, 0.02])
        return self.decide(torch.cat([self.olhos(foto[:, None]), corpo], 1))

def episodio(b, rng, quem_age):
    """Joga um episódio. Guarda o que foi visto e o que o PROFESSOR faria em cada instante."""
    b.sortear(rng)
    fotos, corpos, certas = [], [], []
    for _ in range(PASSOS):
        foto, corpo = b.ver()
        certa = professor(b)
        fotos.append(foto), corpos.append(corpo), certas.append(certa)
        b.agir(quem_age(foto, corpo, certa))
    return (np.array(fotos), np.array(corpos), np.array(certas)), b.pegou()

def estudar(caderno, semente=0, voltas=4000):
    """Aprendizado supervisionado comum: foto e corpo de um lado, ação do professor do outro."""
    torch.manual_seed(semente)
    fotos, corpos, certas = (torch.tensor(np.concatenate(parte)).to(PLACA) for parte in zip(*caderno))
    rede = Aluno().to(PLACA)
    otimizador = torch.optim.Adam(rede.parameters(), lr=1e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        s = torch.randint(len(fotos), (128,), device=PLACA)
        perda = nn.functional.smooth_l1_loss(rede(fotos[s], corpos[s]), certas[s], beta=0.1)
        otimizador.zero_grad()
        perda.backward()
        otimizador.step()
        agenda.step()
    return rede.cpu()
```


## Copiou bem e foi mal

Treinei com 50, 100, 200 e 400 aulas do professor. Três alunos de cada, 100 copos em lugares novos por aluno. As três últimas linhas são outros jeitos de montar o caderno, que já vou explicar.

São 30 treinos. Com placa de vídeo, no meu computador, passou de quinze minutos.

```python
"""Quatro jeitos de montar o caderno, com o mesmo número de episódios."""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
import torch
from aluno import Aluno, episodio, estudar
from bancada import PASSOS, Bancada

def jogar(tarefa):
    """Dez episódios. Quem age: o professor, o professor com esbarrões ou um aluno (e aí `retoma` diz se o professor termina)."""
    quem, semente, retoma = tarefa
    b, sorte, episodios = Bancada(), np.random.default_rng(semente + 7), []
    aluno = isinstance(quem, dict)
    if aluno:
        rede = Aluno()
        rede.load_state_dict(quem)
    for k in range(10):
        restam = sorte.integers(PASSOS) if retoma else PASSOS                     # por quantos passos o aluno dirige

        def age(foto, corpo, certa):
            nonlocal restam
            restam -= 1
            if aluno and restam >= 0:
                with torch.no_grad():
                    return rede(torch.tensor(foto)[None], torch.tensor(corpo)[None])[0].numpy()
            if quem == "esbarrões" and sorte.random() < 0.2:                      # um passo em cinco sai torto; o caderno anota o certo
                return np.append(sorte.uniform(-1, 1, 3), sorte.integers(2))
            return certa
        episodios.append(episodio(b, np.random.default_rng(semente + k), age))
    return episodios

def turma(simuladores, quem, semente, quantos, retoma=False):
    partes = simuladores.map(jogar, [(quem, semente + k, retoma) for k in range(0, quantos, 10)])
    episodios = [e for parte in partes for e in parte]
    return [e for e, _ in episodios], sum(pegou for _, pegou in episodios)

def erro(rede, caderno):
    with torch.no_grad():
        return np.mean([(rede(torch.tensor(f), torch.tensor(c)) - torch.tensor(a)).abs().mean().item() for f, c, a in caderno])

def aula(simuladores, metodo, semente, quantos):
    inicio = 100_000 * (semente + 1)
    if metodo in ("correção", "retomada"):                  # o aluno age e o professor anota o que faria
        caderno, _ = turma(simuladores, "professor", inicio, quantos // 4)
        for rodada in range(1, 4):
            rede = estudar(caderno, semente)
            caderno += turma(simuladores, rede.state_dict(), inicio + 10_000 * rodada, quantos // 4, metodo == "retomada")[0]
    else:
        caderno, _ = turma(simuladores, metodo, inicio, quantos)
    rede = estudar(caderno, semente)
    torch.save(rede.state_dict(), f"{metodo}-{quantos}-{semente}.pt")
    provas, pegou = turma(simuladores, rede.state_dict(), 900_000, 100)
    return pegou, erro(rede, turma(simuladores, "professor", 950_000, 20)[0]), erro(rede, provas)

if __name__ == "__main__":
    aulas = [("professor", n) for n in (50, 100, 200, 400)] + [("esbarrões", 200), ("correção", 200), ("retomada", 200)]
    with ProcessPoolExecutor(6) as simuladores, ThreadPoolExecutor(3) as salas:
        notas = {a: [salas.submit(aula, simuladores, a[0], s, a[1]) for s in range(3)] for a in aulas}
        print("quem fez o caderno   episódios   pegou o copo em 100   erro no caminho do professor   erro no próprio caminho")
        for (metodo, quantos), alunos in notas.items():
            n = np.array([a.result() for a in alunos])
            print(f"{metodo:20} {quantos:6}      " + "  ".join(f"{int(v):3}" for v in sorted(n[:, 0]))
                  + f"         {np.median(n[:, 1]):.3f}                         {np.median(n[:, 2]):.3f}", flush=True)
```

```text
quem fez o caderno   episódios   pegou o copo em 100   erro no caminho do professor   erro no próprio caminho
professor                50       16   26   26         0.030                         0.845
professor               100       43   44   46         0.021                         0.592
professor               200       59   61   62         0.017                         0.414
professor               400       52   63   77         0.017                         0.420
esbarrões               200       86   86   93         0.023                         0.102
correção                200        0    0    0         0.047                         0.218
retomada                200        0    2   17         0.035                         0.234
```

Cada trio são os três alunos, do pior para o melhor. Olhe as quatro primeiras linhas.

**Mais aulas ajudam, e param de ajudar.** De 50 para 200 aulas, foi de 26 para 61 copos. Com 400, o aluno do meio ficou em 63.

**As duas colunas de erro contam o porquê.** Em cima do caminho do professor, o aluno de 200 aulas erra 0,017 por número. É quase nada. No caminho que ele mesmo faz, erra 0,414: **24 vezes mais**. É a mesma rede. Mudou o lugar.

E que lugar é esse? Contei as falhas dos três alunos de 200 aulas: 118 copos perdidos, e **todos** do mesmo jeito. Os dedos fecham sem o copo no meio, e o braço sobe de mão vazia. No caderno, depois de fechar vem sempre subir. Dedo fechado sem copo não existe lá.

<cena-3d nome="aluno-e-professor"></cena-3d>

## A bola de neve

No detector, errar uma foto não estraga a próxima. Aqui, a sua ação **escolhe** a próxima foto. Um errinho leva a um lugar um pouco diferente das aulas. Lá a rede erra um pouco mais. E assim vai.

Quanto isso custa? Suponha uma chance $\varepsilon$ de errar por passo, em $T$ passos. Se depois do primeiro erro o robô se perde de vez, um erro no passo $t$ estraga todos os $T-t$ seguintes:

$$
\text{passos ruins}\approx\sum_{t=1}^{T}\varepsilon\,(T-t)\approx\frac{\varepsilon T^2}{2}
$$

Com quem sabe voltar, cada erro custa só um punhado de passos, e a conta fica perto de $\varepsilon T$.

**Na mão.** $\varepsilon=1\%$ e $T=40$: $0{,}01\times1600/2=8$ passos perdidos, em média. Com $T=400$, a conta dá 800, o que não cabe em 400 passos: traduzindo, perdeu quase tudo. A tarefa ficou dez vezes mais longa, e o estrago cresceu muito mais que dez: na conta exata do exercício 2, de 7 para 303 passos.

<cena-3d nome="bola-de-neve"></cena-3d>

A cena é um modelo de brinquedo, com números escolhidos por mim. A ideia vale: você pode deixar o robô mais preciso, ou pode ensinar ele a voltar. Voltar costuma sair mais barato.

## Dois jeitos de ensinar a voltar

**Esbarrões.** Enquanto o professor demonstra, dê um empurrão de vez em quando. No nosso caso, um passo em cada cinco sai ao acaso. O caderno anota o que o professor **queria** fazer, não o empurrão. Ele se vê fora do caminho e mostra como volta. O nome do método é DART, de 2017.

Com as mesmas 200 aulas, foi de 61 para **86** copos.

**Correção.** Deixe o **aluno** dirigir, com o professor no banco do lado, anotando o que faria em cada instante. Junte ao caderno, treine de novo, repita. É o DAgger, de 2010:

```mermaid
flowchart LR
  A[Professor mostra] --> B[Treina com o<br/>caderno todo]
  B --> C[Aluno age]
  C --> D[Professor anota<br/>o que faria]
  D --> B
```

O DAgger tem prova matemática: com um professor que o aluno consegue imitar, o erro volta a crescer com $T$, e não com $T^2$. Aí eu rodei, e deu **zero**. Zero nos três alunos.

### Por que deu zero?

Fui olhar um episódio. O aluno chega certinho e para 2 cm acima do copo, para sempre. Naquele ponto o meu professor é cheio de manias: se a mão está uns milímetros torta, ele manda **subir** um pouco; se está certa, manda **descer**. Um pixel da foto vale vários milímetros. O aluno não vê a diferença, responde a média de subir e descer, e a média é ficar parado.

E piora sozinho: parado, ele enche o caderno com dezenas de fotos daquele mesmo lugar.

Tentei a **retomada**: o aluno dirige por um tempo sorteado, e aí o professor assume e termina. É como se faz com robô de verdade. Com 200 aulas, quase nada: 0, 2 e 17 copos.

Faltava caderno e treino. Repeti com 800 aulas e 10 mil voltas, um aluno de cada:

| Quem fez o caderno | Copos em 100 |
| --- | --- |
| professor | 94 |
| esbarrões | **100** |
| correção | 44 |
| retomada | 90 |

O que eu levo daqui:

1. **Esbarrão é barato e funcionou melhor** nas duas rodadas. Comece por ele.
2. **Muita aula também resolve**, porque o aluno mais preciso quase não sai do caminho.
3. **O professor precisa ser imitável.** Se ele decide por algo que a foto não mostra, corrigir mais vezes só anota a mesma confusão. No [professor do R180](/rl/acelerometro-e-professor/) apareceu o mesmo problema, e lá a saída foi dar memória ao aluno.

Um treino por linha é pouco para cravar 94 contra 90. Para 44 contra 100, dá.

:::caution[No robô de verdade]
Esbarrão e aluno solto no comando são movimentos errados de propósito. Limite força, velocidade e área de trabalho, e fique com a mão no botão de emergência.
:::

## A média de dois bons caminhos

Agora outro problema, que mais aula não resolve. Tem um obstáculo no caminho. Metade das vezes o professor passa por cima, metade por baixo. Os dois estão certos. O que a rede aprende?

Com erro quadrático, a resposta que minimiza a loss é a **média**. Duas ações possíveis, $+1$ e $-1$, meio a meio, e a rede responde $a$:

$$
\tfrac12(a-1)^2+\tfrac12(a+1)^2=a^2+1
$$

O mínimo é $a=0$. Bem no meio do obstáculo. A rede não está mal treinada: ela fez exatamente o que você pediu.

### Comece de um rabisco

A saída é parar de pedir **uma** resposta e pedir um **sorteio** entre as boas. Um jeito que dá certo:

1. Sorteie um rabisco, 16 números ao acaso.
2. Pegue um caminho do professor e trace uma reta entre os dois.
3. Pare em um ponto qualquer dessa reta e pergunte à rede: para que lado fica o caminho?

$$
x_t=(1-t)\,\text{rabisco}+t\,\text{caminho},\qquad
\text{loss}=\big\|v_\theta(x_t,t,\text{cena})-(\text{caminho}-\text{rabisco})\big\|^2
$$

Na hora de usar, comece de um rabisco novo e dê dez passinhos para onde a rede manda. Isso é **flow matching**, primo mais simples da **difusão**, a mesma família das redes que desenham imagens. Aqui ela desenha movimento.

Continua sendo erro quadrático, e a rede continua aprendendo uma média. A diferença: é a média das direções **a partir daquele ponto**. No começo ela aponta para o meio. Assim que o rabisco pende para um lado, os caminhos do outro lado deixam de ser prováveis, e a média passa a apontar para um caminho só.

```python
"""Um obstáculo no meio do caminho. Metade das aulas passa por cima, metade por baixo."""
import numpy as np
import torch
from torch import nn

PONTOS, RAIO, ESCALA = 16, 0.15, 0.2
S = torch.linspace(0, 1, PONTOS)

def aulas(quantas, sorte):
    """Cena: centro do obstáculo e altura da chegada. Caminho: 16 alturas, de 0 até a chegada."""
    cena = torch.rand(quantas, 3, generator=sorte) * torch.tensor([0.3, 0.2, 0.4]) - torch.tensor([-0.35, 0.1, 0.2])
    lado = torch.randint(0, 2, (quantas, 1), generator=sorte) * 2 - 1
    folga = RAIO + 0.07 + 0.06 * torch.rand(quantas, 1, generator=sorte)
    no_meio = cena[:, 1:2] + lado * folga - cena[:, :1] * cena[:, 2:]             # quanto sair da reta na altura do obstáculo
    morro = torch.exp(-((S - cena[:, :1]) / 0.22) ** 2) * torch.clamp(6 * S * (1 - S), max=1)
    return cena, (S * cena[:, 2:] + no_meio * morro) / ESCALA                     # dividido por 0,2 para ficar perto de 1

def rede(entra, sai):
    return nn.Sequential(nn.Linear(entra, 128), nn.SiLU(), nn.Linear(128, 128), nn.SiLU(), nn.Linear(128, 128), nn.SiLU(), nn.Linear(128, sai))

def treinar(perda, modelo, sorte, voltas=8000):
    otimizador = torch.optim.Adam(modelo.parameters(), lr=1e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        otimizador.zero_grad()
        perda(modelo, *aulas(256, sorte)).backward()
        otimizador.step()
        agenda.step()
    return modelo

def perda_media(modelo, cena, caminho):
    return ((modelo(cena) - caminho) ** 2).mean()

def perda_fluxo(modelo, cena, caminho):
    ruido, t = torch.randn_like(caminho), torch.rand(len(cena), 1)
    no_meio = (1 - t) * ruido + t * caminho                                       # um ponto da reta entre o rabisco e o caminho
    return ((modelo(torch.cat([cena, no_meio, t], 1)) - (caminho - ruido)) ** 2).mean()

def desenhar(modelo, cena, ruido, passos=10):
    """Parte de um rabisco e anda dez passinhos na direção que a rede manda."""
    x = ruido
    with torch.no_grad():
        for k in range(passos):
            x = x + modelo(torch.cat([cena, x, torch.full((len(x), 1), k / passos)], 1)) / passos
    return x

def corrigir(cena, caminho):
    p = torch.stack([S.expand_as(caminho), ESCALA * caminho], 2)
    fino = torch.cat([p[:, :-1] + f * (p[:, 1:] - p[:, :-1]) for f in (0, 0.25, 0.5, 0.75)], 1)
    bateu = ((fino - cena[:, None, :2]).norm(dim=2) < RAIO).any(1)
    perto = (p[:, :, 0] - cena[:, :1]).abs().argmin(1)
    por_cima = p[torch.arange(len(p)), perto, 1] > cena[:, 1]
    return bateu.float().mean().item(), por_cima.float().mean().item()

if __name__ == "__main__":
    torch.manual_seed(0)
    sorte = torch.Generator().manual_seed(0)
    media, fluxo = treinar(perda_media, rede(3, 16), sorte), treinar(perda_fluxo, rede(3 + 16 + 1, 16), sorte)
    torch.save((media.state_dict(), fluxo.state_dict()), "desvio.pt")
    cena, certo = aulas(1000, torch.Generator().manual_seed(1))
    with torch.no_grad():
        respostas = {"professor": certo, "média (erro quadrático)": media(cena), "fluxo, 10 passos": desenhar(fluxo, cena, torch.randn_like(certo))}
    for nome, caminho in respostas.items():
        bateu, por_cima = corrigir(cena, caminho)
        print(f"{nome:25} bateu em {bateu:6.1%}   passou por cima em {por_cima:4.0%}")
```

```text
professor                 bateu em   0.0%   passou por cima em  52%
média (erro quadrático)   bateu em 100.0%   passou por cima em  57%
fluxo, 10 passos          bateu em   6.6%   passou por cima em  50%
```

O erro quadrático bateu em **todas** as cenas. O fluxo bateu em 6,6% e dividiu os lados meio a meio, como o professor. Não ficou perfeito: alguns rabiscos demoram a se decidir e raspam.

<cena-3d nome="rabisco-vira-caminho"></cena-3d>

### Um pedaço de cada vez

Repare que a rede devolveu o caminho **inteiro**, 16 pontos, e não um passo. Isso se chama **bloco de ações**, e ajuda de dois jeitos. Ela não muda de lado no meio do caminho. E uma tarefa de 400 passos vira 25 decisões, com menos chances para a bola de neve.

O preço é andar de olhos fechados durante o bloco. Por isso costuma-se prever 16, executar uns 8 e olhar de novo.

## Agora com palavras

Ponha um copo **e** uma caixa na mesa. Qual dos dois pegar? A foto não diz. Falta a ordem, e ordem vem em palavras.

No capítulo do ViT, um pedaço de foto virou ficha. Palavra também vira ficha: uma tabela troca cada palavra por uma lista de números. Ponha tudo na mesma fila e deixe a atenção fazer a conversa:

![Foto, frase e corpo viram fichas da mesma fila, passam por dois blocos de atenção, e no fim todas são lidas para decidir o movimento](/midia/mini-vla.png)

Isto é um **VLA**: visão, linguagem e ação. O nosso tem oito palavras no vocabulário e 245 mil pesos. As aulas são com esbarrões, claro. Salve ao lado do `mini_vit.py`:

```python
"""Foto + frase -> movimento. Pedaços da foto, palavras e corpo viram fichas da mesma fila."""
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import torch
from torch import nn
from aluno import PLACA
from bancada import PASSOS, Bancada, professor
from mini_vit import Bloco

VERBOS, PECAS = ("pegue", "quero", "traz", "levanta"), ("o copo", "a caixa")
PALAVRAS = {p: k for k, p in enumerate([*VERBOS, "o", "a", "copo", "caixa"])}
FORA = ("quero o copo", "traz a caixa")                     # estas duas frases nunca aparecem no treino

def em_numeros(frase):
    return [PALAVRAS[p] for p in frase.split()]

class MiniVLA(nn.Module):
    def __init__(self, d=64, blocos=2):
        super().__init__()
        self.olhos = nn.Sequential(nn.Conv2d(1, 16, 5, 2, 2), nn.ReLU(), nn.Conv2d(16, 32, 3, 2, 1), nn.ReLU(), nn.Conv2d(32, d, 3, 2, 1))
        self.palavra, self.corpo = nn.Embedding(len(PALAVRAS), d), nn.Linear(4, d)
        self.lugar = nn.Parameter(0.3 * torch.randn(64 + 3 + 1, d))
        self.blocos = nn.Sequential(*[Bloco(d, 4) for _ in range(blocos)])
        self.resumo = nn.Sequential(nn.LayerNorm(d), nn.Linear(d, 16), nn.Flatten())       # 16 números de cada ficha, lado a lado
        self.decide = nn.Sequential(nn.Linear(68 * 16, 128), nn.ReLU(), nn.Linear(128, 64), nn.ReLU(), nn.Linear(64, 4))

    def forward(self, foto, corpo, frase):
        corpo = (corpo - corpo.new_tensor([0.4, 0.0, 0.12, 0.06])) / corpo.new_tensor([0.1, 0.1, 0.1, 0.02])
        fila = torch.cat([self.olhos(foto[:, None]).flatten(2).transpose(1, 2), self.palavra(frase), self.corpo(corpo)[:, None]], 1)
        return self.decide(self.resumo(self.blocos(fila + self.lugar)))

def jogar(tarefa):
    """Dez episódios. Sem rede, quem age é o professor, com esbarrões. Devolve também qual peça subiu."""
    pesos, semente, frases, pedidas = tarefa
    b, sorte, caderno, subiu = Bancada(), np.random.default_rng(semente + 7), [], []
    if pesos:
        rede = MiniVLA()
        rede.load_state_dict(pesos)
    for k in range(10):
        n = sorte.integers(len(frases))
        frase = em_numeros(frases[n])
        b.sortear(np.random.default_rng(semente + k), alvo=pedidas[n], com_caixa=True)
        for _ in range(PASSOS):
            foto, corpo = b.ver()
            acao = certa = professor(b)
            if pesos:
                with torch.no_grad():
                    acao = rede(torch.tensor(foto)[None], torch.tensor(corpo)[None], torch.tensor([frase]))[0].numpy()
            elif sorte.random() < 0.2:
                acao = np.append(sorte.uniform(-1, 1, 3), sorte.integers(2))
            caderno.append((foto, corpo, frase, certa))
            b.agir(acao)
        subiu.append([b.d.qpos[9] > 0.10, b.d.qpos[16] > 0.10])
    return caderno, subiu

def estudar(caderno, voltas=10000):
    torch.manual_seed(0)
    fotos, corpos, frases, certas = (torch.tensor(np.array(parte)).to(PLACA) for parte in zip(*caderno))
    rede = MiniVLA().to(PLACA)
    otimizador = torch.optim.AdamW(rede.parameters(), lr=5e-4)
    agenda = torch.optim.lr_scheduler.OneCycleLR(otimizador, 5e-4, voltas, pct_start=0.05)
    for _ in range(voltas):
        s = torch.randint(len(fotos), (128,), device=PLACA)
        perda = nn.functional.smooth_l1_loss(rede(fotos[s], corpos[s], frases[s]), certas[s], beta=0.1)
        otimizador.zero_grad()
        perda.backward()
        otimizador.step()
        agenda.step()
    return rede.cpu()

def provar(simuladores, rede, frases, pedidas, semente=900_000, quantos=100):
    partes = simuladores.map(jogar, [(rede.state_dict(), semente + k, frases, pedidas) for k in range(0, quantos, 10)])
    return np.array([s for _, subiu in partes for s in subiu]).sum(0)

if __name__ == "__main__":
    todas = {f"{v} {p}": k for v in VERBOS for k, p in enumerate(PECAS)}
    vistas = {f: k for f, k in todas.items() if f not in FORA}
    with ProcessPoolExecutor(6) as simuladores:
        partes = list(simuladores.map(jogar, [(None, 1000 + k, list(vistas), list(vistas.values())) for k in range(0, 1000, 10)]))
        rede = estudar([linha for caderno, _ in partes for linha in caderno])
        torch.save(rede.state_dict(), "vla.pt")
        print(f"{sum(p.numel() for p in rede.parameters())} pesos, 1000 episódios\n100 mesas para cada frase    subiu o copo   subiu a caixa")
        for frase in ("pegue o copo", "pegue a caixa", *FORA, "pegue a copo", "pegue o caixa"):
            copo, caixa = provar(simuladores, rede, [frase], [int("caixa" in frase)])
            nota = "  (nunca viu)" if frase in FORA else "  (contraditória)" if frase not in todas else ""
            print(f"{frase:15}{nota:18} {copo:7} {caixa:14}", flush=True)
```

```text
244756 pesos, 1000 episódios
100 mesas para cada frase    subiu o copo   subiu a caixa
pegue o copo                           90              0
pegue a caixa                           0             98
quero o copo     (nunca viu)           86              0
traz a caixa     (nunca viu)            0             99
pegue a copo     (contraditória)       20             21
pegue o caixa    (contraditória)        0             49
```

**Ele obedece.** 90 copos e 98 caixas, e em nenhuma dessas mesas subiu a peça errada. Mesma foto, mesmos pesos: quem escolhe é a palavra.

**Frases novas funcionam.** "Quero o copo" e "traz a caixa" nunca apareceram no treino. Ele conhecia "quero" e conhecia "copo", e juntou os dois.

**Agora a pegadinha.** "Pegue a copo" é português errado, mas você entende. Ele não: 20 copos, 21 caixas, e na maioria das vezes nada. No treino, "o" sempre veio com copo e "a" sempre com caixa. Ele aprendeu a escutar o **artigo** também. A nota nas frases certas era ótima e não mostrava isso. Teste o seu robô com a frase que ele não espera.

O primeiro treino que fiz pegou 1 copo em 100. Ele respondia por uma ficha só, com um terço das voltas e endereços fracos demais nas fichas. A atenção sabe comparar, mas dizer **onde** está o copo, em centímetros, ela demora a aprender. É a fome de dados do capítulo do ViT outra vez.

<cena-3d nome="a-frase-manda"></cena-3d>

## Do nosso até o OpenVLA

A planta é a mesma. O tamanho, não:

| | O nosso | OpenVLA (2024) | π0 (2024) |
| --- | --- | --- | --- |
| Pesos | 245 mil | 7 bilhões | 3,3 bilhões |
| Aulas | 1.000 episódios | 970 mil episódios | mais de 10 mil horas |
| Olhos | três convoluções | DINOv2 e SigLIP, já treinados | modelo de visão e linguagem já treinado |
| Palavras | 8 | um modelo de linguagem inteiro | idem |
| Ação | 4 números, com loss de distância | 7 números, cada um em 256 faixas, escritos como se fossem palavras | blocos de 50 ações, por flow matching em 10 passos |
| Ritmo | 10 por segundo | uns 6 por segundo, em uma RTX 4090 | até 50 por segundo |

A ideia que faz o grande ser grande: ele **já chega** sabendo o que é maçã, prato e "ao lado de", porque foi treinado antes com imagens e textos da internet. As aulas de robô só ensinam a mexer o braço.

**Cortar a ação em faixas** também resolve a média dos dois caminhos: em vez de um número, a rede dá uma chance para cada faixa, e "esquerda" e "direita" ficam em faixas diferentes. O preço é a precisão. Com 256 faixas em 6 cm de curso, cada uma tem 0,23 mm. Aqui sobra.

| Ano | Nome | O que trouxe |
| --- | --- | --- |
| 1989 | ALVINN | uma rede aprende a dirigir um carro vendo uma pessoa dirigir |
| 2010 | DAgger | o aluno dirige, o professor corrige |
| 2022 | RT-1 | um transformer só para centenas de tarefas de robô |
| 2023 | Diffusion Policy | o rabisco que vira movimento |
| 2023 | ACT | blocos de ações; tarefas finas com duas mãos e uns 10 minutos de aula |
| 2023 | RT-2 | a ação vira palavra em um modelo que já lia a internet |
| 2023 | Open X-Embodiment | dados de 22 robôs diferentes em um lugar só |
| 2024 | Octo, OpenVLA, π0 | modelos para pegar prontos e ajustar ao seu robô |
| 2025 | SmolVLA, π0.5, GR00T N1, Gemini Robotics | menores, casas novas, humanoides |

## Qual eu uso?

- **Dá para escrever as etapas?** Escreva. O projeto do 11.8 guardou 119 de 120 peças, e quando falha você sabe onde.
- **Difícil de descrever e fácil de mostrar**, como dobrar pano: imitação, com blocos de ações. Comece com umas 50 aulas.
- **Professor que faz de vários jeitos:** difusão ou fluxo. Erro quadrático, não.
- **Várias tarefas pedidas por frase:** ajuste um VLA pronto. Não treine um do zero.
- **Precisa ser melhor que o professor:** comece imitando e termine com [RL](/rl/ppo/).

## Onde isso falha

- **O professor sabe mais que o aluno.** Foi o que zerou a correção. Dê ao aluno tudo o que o professor usa, ou troque de professor.
- **Atalho.** A rede copia o que **acompanha** a ação, não o que causa. Se a sua mão aparece na foto em toda aula, ela aprende a sua mão.
- **Câmera que mudou de lugar.** Aqui ninguém calibrou nada, e por isso mesmo não há o que recalibrar: é gravar mais aulas.
- **Erro baixo não é copo na mão.** Conte copos, em lugares novos.
- **O nosso mundo é gentil:** duas peças, mesma luz, professor que não treme.

## Experimento

Mude a câmera de lugar só na prova: `Bancada(camera=(1.0, -0.20, 0.55))`, 5 cm para o lado. No aluno de esbarrões que eu testei, 86 copos viraram 59. Meça o seu. Depois sorteie a câmera em cada aula, uns 5 cm para cada lado, e treine de novo. Preveja o número antes.

## Treino rápido

1. O que é o rótulo na clonagem de comportamento?
2. $\varepsilon=2\%$ e $T=50$. Quantos passos ruins, se ele nunca se recupera?
3. E se cada erro custar 3 passos?
4. No DAgger, quem age? E quem anota?
5. Metade das aulas diz $+2$, metade diz $0$. O que responde a rede com erro quadrático?
6. Rabisco $0{,}4$, caminho $1{,}0$, $t=0{,}5$. Onde está $x_t$, e qual a direção certa?

<details>
<summary>Respostas do treino</summary>

1. A ação do professor naquela situação
2. $0{,}02\times2500/2=25$, metade da tarefa
3. $0{,}02\times50\times3=3$
4. O aluno age, o professor anota o que faria
5. $+1$, que ninguém mostrou
6. $x_t=0{,}7$, e a direção é $+0{,}6$

</details>

## Exercícios

**1.** Mostre que a resposta que minimiza $\mathbb E[(a-A)^2]$ é a média de $A$. E com $\mathbb E\,|a-A|$?

<details>
<summary>Resposta 1</summary>

Derive: $2\,\mathbb E[a-A]=0$, logo $a=\mathbb E[A]$. Com o valor absoluto, o mínimo é a **mediana**. No caso $\pm1$ meio a meio, qualquer $a$ entre $-1$ e $+1$ dá a mesma loss: trocar de loss não garante que a rede escolha um lado.

</details>

**2.** Faça a conta exata de passos ruins, com $\varepsilon=1\%$ e $T=400$, quando o primeiro erro estraga tudo dali em diante.

<details>
<summary>Resposta 2</summary>

A chance de já ter errado no passo $t$ é $1-0{,}99^t$. Somando de 1 a 400: $400-\sum0{,}99^t=400-99\,(1-0{,}99^{400})\approx400-97=303$. A fórmula $\varepsilon T^2/2$ só vale enquanto $\varepsilon T$ é pequeno.

</details>

**3.** Por que, com esbarrões, o caderno anota a ação do professor e não a executada?

<details>
<summary>Resposta 3</summary>

A executada é o empurrão, um número ao acaso. Se fosse para o caderno, a rede aprenderia a média entre a ação certa e nada. A do professor é a resposta para a pergunta que interessa: estou torto, e agora?

</details>

**4.** No fluxo, o que a rede ideal responde em $t=0$? E em $t$ perto de 1?

<details>
<summary>Resposta 4</summary>

Em $t=0$, $x_0$ é só o rabisco e não diz nada sobre o caminho. A resposta é a média de todos os caminhos menos o rabisco: aponta para o meio. Perto de 1, $x_t$ é quase um caminho, só um lado combina com ele, e a resposta aponta para esse lado.

</details>

**5.** Um robô anda a 0,3 m/s e o bloco tem 16 ações a 20 por segundo. Quanto ele anda sem olhar? E executando só 8?

<details>
<summary>Resposta 5</summary>

$16/20=0{,}8$ s, ou 24 cm. Com 8, são 0,4 s e 12 cm. Compare com o quanto o objeto pode andar nesse tempo.

</details>

## Para ir mais fundo

- [DAgger](https://arxiv.org/abs/1011.0686), com a prova do $T^2$, e [DART](https://arxiv.org/abs/1703.09327), os esbarrões.
- [Diffusion Policy](https://arxiv.org/abs/2303.04137), [Flow Matching](https://arxiv.org/abs/2210.02747) e [ACT](https://arxiv.org/abs/2304.13705).
- [RT-1](https://arxiv.org/abs/2212.06817), [RT-2](https://arxiv.org/abs/2307.15818) e [Open X-Embodiment](https://arxiv.org/abs/2310.08864).
- [OpenVLA](https://arxiv.org/abs/2406.09246), [Octo](https://arxiv.org/abs/2405.12213), [π0](https://arxiv.org/abs/2410.24164) e [SmolVLA](https://arxiv.org/abs/2506.01844), para baixar ou ler antes de escolher.
- [ALVINN](https://publications.ri.cmu.edu/knowledge-based-training-of-artificial-neural-networks-for-autonomous-robot-driving), na página da Carnegie Mellon.

**Próximo:** [11.10 · Encostar sem quebrar](/visao/impedancia/)
