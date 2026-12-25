---
title: "11.8 · Projeto: o braço que vê, pega e guarda"
description: "Três peças jogadas na mesa, uma câmera no alto e um braço. Copo vai para um lado, caixa para o outro. Sem ninguém dizer onde estão."
---

Três peças jogadas na mesa, uma câmera no alto e um braço. Copo vai para um lado, caixa para o outro. Sem ninguém dizer onde estão.

Você já tem todas as partes. A câmera, a rede, o Jacobiano, a garra. Falta a parte que ninguém conta: fazer elas trabalharem juntas, e descobrir o que acontece quando uma delas mente para as outras.

**Antes de começar:** os capítulos desta parte (o de Vision Transformer pode esperar), [cinemática inversa](/bracos/cinematica-inversa/) e o [MuJoCo](/robo-real/mujoco/).

**Você vai entregar** um programa que limpa a mesa sozinho e uma tabela honesta de quando ele falha.

## O plano

```mermaid
flowchart LR
  A[Sai da frente<br/>e fotografa] --> B{Tem peça?}
  B -- não --> F[Mesa vazia]
  B -- sim --> C[Pixel vira metro<br/>e metro vira junta]
  C --> D[Desce, fecha,<br/>levanta]
  D --> E{Veio?}
  E -- não --> A
  E -- sim --> G{Ainda está<br/>na mão?}
  G -- não --> A
  G -- sim --> H[Guarda]
  H --> A
```

Repare: toda seta termina em outra foto. O robô nunca confia no que **acha** que fez. Ele olha de novo.

![A célula no MuJoCo, a foto de 64 pixels com as caixas da rede, o recorte de uma peça e a face de cima com os dois eixos](/midia/braco-que-ve.png)

## Etapa 1 · A célula de trabalho

Braço de cinco juntas: giro da base, ombro, cotovelo, punho e rolagem da mão. Dois dedos que correm em trilhos, com força limitada a 8 N cada. Câmera a 80 cm de altura, vendo um quadrado de 36 cm na mesa.

A cinemática inversa sai no papel, porque a garra sempre aponta para baixo. O giro da base é $\operatorname{atan2}(y,x)$. Sobram dois elos em um plano, o triângulo da [cinemática inversa](/bracos/cinematica-inversa/), com o punho 14 cm acima da ponta dos dedos. O ângulo do punho completa os 90°, e a rolagem acerta a direção dos dedos.

Duas facilidades que eu me dei, para você saber: `gravcomp="1"` tira o peso do braço, como se o controlador já compensasse a gravidade, e os elos não batem em nada, só os dedos.

<details>
<summary>celula.py, completo</summary>

```python
"""A célula de trabalho: mesa, braço de 5 juntas, garra, câmera no alto e três peças soltas."""
import mujoco as mj
import numpy as np

L1, L2, PULSO, BASE = 0.30, 0.30, 0.14, 0.25                # braço, antebraço, pulso até a ponta dos dedos, altura do ombro (m)
MEIO, LADO = np.array([0.42, 0.0]), 0.36                    # centro e lado do quadrado que a câmera vê na mesa
ALTURA = 0.80                                               # altura da câmera
ALTO = (0.06, 0.04)                                         # altura do copo e da caixa
BANDEJA = (np.array([0.10, 0.40]), np.array([0.10, -0.40])) # copos de um lado, caixas do outro

def bandeja(k, cor):
    x, y = BANDEJA[k]
    return f'<geom type="box" pos="{x} {y} 0.002" size=".13 .10 .002" rgba="{cor}"/>'

def peca(k, classe):
    forma = 'type="cylinder" size=".018 .03"' if classe == 0 else 'type="box" size=".026 .016 .02"'
    boca = '<geom type="cylinder" size=".012 .0005" pos="0 0 .0301" rgba=".15 .15 .15 1" contype="0" conaffinity="0" mass="0"/>' if classe == 0 else ""
    return f'<body name="p{k}" pos="0 0 1"><freejoint/><geom name="g{k}" {forma} mass=".08" friction="0.8 .01 .001" condim="4"/>{boca}</body>'

def montar(classes=(0, 1, 1)):
    fovy = np.degrees(2 * np.arctan(LADO / 2 / ALTURA))
    junta = 'type="hinge" damping="1" armature=".01"'
    return mj.MjModel.from_xml_string(f"""<mujoco>
    <option timestep=".002" integrator="implicitfast" cone="elliptic" impratio="10"/>
    <visual><global offwidth="256" offheight="256"/><headlight ambient=".3 .3 .3" diffuse=".3 .3 .3"/></visual>
    <default><geom rgba=".8 .8 .8 1"/></default>
    <worldbody>
      <light name="luz" pos=".4 .3 1.5" dir="0 -.2 -1" diffuse=".6 .6 .6" castshadow="true"/>
      <geom name="mesa" type="plane" size="1 1 .1" rgba=".25 .27 .28 1"/>
      {bandeja(0, ".15 .55 .5 1")}{bandeja(1, ".75 .45 .1 1")}
      <camera name="alto" pos="{MEIO[0]} {MEIO[1]} {ALTURA}" xyaxes="0 -1 0 1 0 0" fovy="{fovy}"/>
      <body name="base" gravcomp="1"><geom type="cylinder" size=".05 .1" pos="0 0 .1" contype="0" conaffinity="0"/>
        <joint name="giro" {junta} axis="0 0 1"/>
        <body pos="0 0 {BASE}" gravcomp="1"><joint name="ombro" {junta} axis="0 1 0"/>
          <geom type="capsule" fromto="0 0 0 {L1} 0 0" size=".025" mass="1" contype="0" conaffinity="0"/>
          <body pos="{L1} 0 0" gravcomp="1"><joint name="cotovelo" {junta} axis="0 1 0"/>
            <geom type="capsule" fromto="0 0 0 {L2} 0 0" size=".02" mass=".7" contype="0" conaffinity="0"/>
            <body pos="{L2} 0 0" gravcomp="1"><joint name="punho" {junta} axis="0 1 0"/>
              <geom type="capsule" fromto="0 0 0 {PULSO - .07} 0 0" size=".015" mass=".2" contype="0" conaffinity="0"/>
              <body pos="{PULSO - .06} 0 0" gravcomp="1"><joint name="rolagem" {junta} axis="1 0 0"/>
                <geom type="box" size=".01 .05 .015" mass=".1" contype="0" conaffinity="0"/>
                <body name="dedo_e" pos=".035 0 0" gravcomp="1"><joint name="dedo_e" type="slide" axis="0 1 0" range="0 .04" damping="5"/>
                  <geom type="box" size=".025 .004 .009" pos="0 .004 0" mass=".03" friction="0.8 .01 .001" condim="4"/></body>
                <body name="dedo_d" pos=".035 0 0" gravcomp="1"><joint name="dedo_d" type="slide" axis="0 -1 0" range="0 .04" damping="5"/>
                  <geom type="box" size=".025 .004 .009" pos="0 -.004 0" mass=".03" friction="0.8 .01 .001" condim="4"/></body>
              </body></body></body></body></body>
      {"".join(peca(k, c) for k, c in enumerate(classes))}
    </worldbody>
    <actuator>
      <position joint="giro" kp="200" kv="20"/><position joint="ombro" kp="300" kv="30"/><position joint="cotovelo" kp="200" kv="20"/>
      <position joint="punho" kp="60" kv="6"/><position joint="rolagem" kp="20" kv="2"/>
      <position joint="dedo_e" kp="400" kv="10" forcerange="-8 8"/><position joint="dedo_d" kp="400" kv="10" forcerange="-8 8"/>
    </actuator></mujoco>""")

def espalhar(m, d, rng):
    """Põe as peças em lugares sorteados, sem encostar uma na outra."""
    mj.mj_resetData(m, d)
    d.qpos[:5] = d.ctrl[:5] = REPOUSO
    d.qpos[5:7] = d.ctrl[5:7] = 0.04
    postos = []
    for k in range(3):
        while True:
            p = MEIO + rng.uniform(-0.125, 0.125, 2)
            if all(np.linalg.norm(p - q) > 0.10 for q in postos):
                break
        postos.append(p)
        giro = rng.uniform(0, np.pi)
        d.qpos[7 + 7 * k:14 + 7 * k] = [*p, m.geom(f"g{k}").size[1 if m.geom(f"g{k}").type[0] == mj.mjtGeom.mjGEOM_CYLINDER else 2] + 0.001,
                                        np.cos(giro / 2), 0, 0, np.sin(giro / 2)]
    mj.mj_forward(m, d)

def juntas(x, y, z, giro):
    """Cinemática inversa com a garra apontando para baixo e os dedos fechando na direção `giro`."""
    base = np.arctan2(y, x)
    r, h = np.hypot(x, y), z + PULSO - BASE                  # onde fica o punho, visto do ombro
    c = np.clip((r * r + h * h - L1 ** 2 - L2 ** 2) / (2 * L1 * L2), -1, 1)
    dobra = np.arccos(c)
    ombro = -np.arctan2(h, r) - np.arctan2(L2 * np.sin(dobra), L1 + L2 * np.cos(dobra))
    rolagem = (base + np.pi / 2 - giro + np.pi / 2) % np.pi - np.pi / 2       # meia volta dá na mesma: escolha a menor
    return np.array([base, ombro, dobra, np.pi / 2 - ombro - dobra, rolagem])

REPOUSO = juntas(0.18, 0.0, 0.30, np.pi / 2)
```

</details>

Teste antes de seguir. Ponha as juntas calculadas em quatro pontos sorteados e compare a ponta dos dedos com o alvo. Aqui o erro deu zero na quarta casa. Se o seu não der, não vá adiante: tudo depois vai parecer culpa da visão.

## Etapa 2 · Os olhos

A rede é o mini-YOLO do [capítulo 11.3](/visao/yolo/), sem mudar uma linha, com a loss de 2015. Por que não a moderna? Porque as peças aqui são pequenas, uns 7 pixels, menores que uma célula. Muitas vezes **nenhuma** célula tem o centro dentro da peça, e a regra moderna deixaria o objeto sem ninguém para responder. É o problema do objeto pequeno, ao vivo.

O dataset sai de graça. O simulador sabe onde pôs cada peça, então o programa tira a foto **e** escreve a caixa certa. Para a rede não decorar uma cena só, cada foto sorteia luz, sombra e cores.

A caixa da rede diz onde está a peça, mais ou menos, e não diz o giro. Para o braço, isso é pouco. A segunda parte do programa recorta a peça na foto grande, de 256 pixels, separa a face de cima, que é a mais clara, e mede o centro e o eixo mais curto. É a [covariância](/matematica/probabilidade/) dos pixels: os dedos fecham na direção em que eles se espalham **menos**.

```python
"""Foto do MuJoCo -> peças na mesa: (classe, x, y, giro, nota)."""
import mujoco as mj
import numpy as np
import torch
from celula import ALTO, ALTURA, LADO, MEIO, espalhar, montar
from mini_yolo import abrir, achar, nova_rede, perda_v1

GRANDE = 256                                                # a câmera entrega 256 x 256; a rede olha uma cópia de 64 x 64

def fotografar(desenhista, d):
    desenhista.update_scene(d, "alto")
    return desenhista.render().astype(np.float32).mean(-1) / 255

def encolher(foto):
    return foto.reshape(64, 4, 64, 4).mean((1, 3))

def para_mesa(u, v, altura):
    """Pixel da foto de 64 -> metros, no plano que está a `altura` da mesa."""
    s = LADO / 64 * (ALTURA - altura) / ALTURA
    return MEIO + s * np.array([32 - v, 32 - u])            # o alto da foto é +x do robô; a esquerda é +y

def para_foto(x, y, altura):
    s = LADO / 64 * (ALTURA - altura) / ALTURA
    return 32 - (y - MEIO[1]) / s, 32 - (x - MEIO[0]) / s, s

def rotulos(d, classes):
    """O simulador sabe onde está tudo: a caixa certa sai de graça."""
    linhas = []
    for k, classe in enumerate(classes):
        x, y = d.qpos[7 + 7 * k:9 + 7 * k]
        w, _, _, z = d.qpos[10 + 7 * k:14 + 7 * k]
        u, v, s = para_foto(x, y, ALTO[classe])
        if classe == 0:
            largura = altura = 0.036 / s
        else:
            c, n = abs(np.cos(2 * np.arctan2(z, w))), abs(np.sin(2 * np.arctan2(z, w)))
            largura, altura = (0.052 * n + 0.032 * c) / s, (0.052 * c + 0.032 * n) / s
        linhas.append((classe, u, v, largura, altura))
    return linhas

def sortear_visual(m, rng):
    """Luz, sombra e cores diferentes a cada foto."""
    m.light("luz").pos[:] = [rng.uniform(-0.1, 0.9), rng.uniform(-0.6, 0.6), rng.uniform(1.0, 2.0)]
    m.light("luz").dir[:] = np.append(MEIO, 0) - m.light("luz").pos
    m.light("luz").diffuse[:] = rng.uniform(0.3, 0.8)
    m.vis.headlight.ambient[:] = rng.uniform(0.15, 0.4)
    m.geom("mesa").rgba[:3] = rng.uniform(0.1, 0.4)
    for k in range(3):
        m.geom(f"g{k}").rgba[:3] = rng.uniform(0.6, 1.0)

def lote_mujoco(quantas, semente):
    rng = np.random.default_rng(semente)
    fotos, listas = [], []
    for inicio in range(0, quantas, 100):                   # a cada 100 fotos, outra mistura de peças
        classes = rng.integers(0, 2, 3)
        m = montar(classes)
        d = mj.MjData(m)
        with mj.Renderer(m, GRANDE, GRANDE) as desenhista:
            for _ in range(100):
                espalhar(m, d, rng)
                sortear_visual(m, rng)
                foto = encolher(fotografar(desenhista, d)) + rng.normal(0, 0.02, (64, 64))
                fotos.append(np.clip(foto, 0, 1))
                listas.append(rotulos(d, classes))
    return torch.tensor(np.array(fotos), dtype=torch.float32)[:, None], torch.tensor(np.array(listas), dtype=torch.float32)

def treinar(fotos, objetos, voltas=2500):
    torch.manual_seed(0)
    rede = nova_rede()
    otimizador = torch.optim.Adam(rede.parameters(), lr=2e-3)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(otimizador, voltas)
    for _ in range(voltas):
        sorteio = torch.randint(len(fotos), (32,))
        perda = sum(perda_v1(rede(fotos[sorteio]), objetos[sorteio]).values())
        otimizador.zero_grad()
        perda.backward()
        otimizador.step()
        agenda.step()
    return rede

def detectar(rede, pequenas, limiar=0.4):
    with torch.no_grad():
        caixas, confianca, classes = abrir(rede(pequenas))
    return achar(caixas, confianca[..., None] * classes, limiar)

def procurar(rede, foto, plano=None):
    """Acha as peças e, dentro de cada caixa, mede centro e giro na foto grande."""
    pecas = []
    pequena = torch.tensor(encolher(foto), dtype=torch.float32)[None, None]
    for classe, caixa, nota in detectar(rede, pequena)[0]:
        u, v, l, a = caixa.tolist()
        folga = 1.5
        c0, c1 = int(max(0, 4 * (u - l / 2 - folga))), int(min(GRANDE, 4 * (u + l / 2 + folga)))
        l0, l1 = int(max(0, 4 * (v - a / 2 - folga))), int(min(GRANDE, 4 * (v + a / 2 + folga)))
        recorte = foto[l0:l1, c0:c1]
        claro = recorte > (recorte.max() + np.median(foto)) / 2                 # a face de cima é a parte clara
        lin, col = np.nonzero(claro)
        u, v = (c0 + col.mean() + 0.5) / 4, (l0 + lin.mean() + 0.5) / 4
        x, y = para_mesa(u, v, ALTO[classe] if plano is None else plano)
        giro = 0.0
        if classe == 1:                                                         # os dedos fecham no lado curto
            _, eixos = np.linalg.eigh(np.cov(np.array([-lin, -col])))           # -linha é +x do robô; -coluna é +y
            giro = np.arctan2(eixos[1, 0], eixos[0, 0]) % np.pi
        pecas.append((classe, x, y, giro, nota))
    return pecas
```

```python
import numpy as np
import torch
from mini_yolo import corrigir
from olhos import detectar, lote_mujoco, treinar

fotos, objetos = lote_mujoco(6000, semente=1)
rede = treinar(fotos, objetos)
torch.save(rede.state_dict(), "olhos.pt")
novas, certas = lote_mujoco(500, semente=2)
p, c, m = corrigir(detectar(rede, novas), certas)
print(f"em 500 fotos novas: precisão {p:.1%}   cobertura {c:.1%}   IoU média {m:.2f}")
```

```text
em 500 fotos novas: precisão 99.7%   cobertura 98.4%   IoU média 0.83
```

Medi também o que interessa ao braço, em 100 mesas novas: erro típico de **0,3 mm** no centro e de 0,2° no giro. A foto de 64 acha, a de 256 mede.

## Etapa 3 · A rotina

Agora a ordem do capítulo da garra virou código. Duas conferências, as duas pelo mesmo motivo: se os dedos fecharam até o fim, não há nada entre eles.

```python
"""Olhar, pegar, conferir, guardar. E olhar de novo."""
import mujoco as mj
import numpy as np
import torch
from celula import BANDEJA, REPOUSO, espalhar, juntas, montar
from mini_yolo import nova_rede
from olhos import GRANDE, fotografar, procurar, sortear_visual

class Robo:
    def __init__(self, m, d, gravar=None):
        self.m, self.d, self.gravar = m, d, gravar

    def ir(self, alvo, segundos, dedos=None):
        """Leva as juntas até `alvo` com partida e chegada suaves."""
        inicio = self.d.ctrl[:5].copy()
        if dedos is not None:
            self.d.ctrl[5:7] = dedos
        passos = round(segundos / self.m.opt.timestep)
        for k in range(passos):
            s = (k + 1) / passos
            self.d.ctrl[:5] = inicio + (10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5) * (alvo - inicio)
            mj.mj_step(self.m, self.d)
            if self.gravar:
                self.gravar(self.d)

    def esperar(self, segundos, dedos=None):
        self.ir(self.d.ctrl[:5].copy(), segundos, dedos)

    def reta(self, de, ate, giro, segundos):
        """Linha reta na mesa: várias cinemáticas inversas pelo caminho."""
        for s in np.linspace(0, 1, 6)[1:]:
            self.ir(juntas(*(np.array(de) + s * (np.array(ate) - de)), giro), segundos / 5)

    def abertura(self):
        return self.d.qpos[5] + self.d.qpos[6]

    def pegar(self, classe, x, y, giro):
        """Devolve True se a peça veio junto."""
        z = 0.022 if classe == 0 else 0.010
        self.ir(juntas(x, y, 0.12, giro), 1.0, dedos=0.04)
        self.reta((x, y, 0.12), (x, y, z), giro, 0.8)
        self.esperar(0.1)
        self.esperar(0.4, dedos=0.0)                        # fecha: a força é limitada a 8 N por dedo
        self.reta((x, y, z), (x, y, 0.12), giro, 0.8)
        return self.segurando()

    def segurando(self):
        return self.abertura() > 0.01                       # dedos fechados até o fim: não há nada entre eles

    def guardar(self, classe, vaga):
        """Devolve False se a peça caiu no caminho."""
        x, y = BANDEJA[classe] + [0.075 * (vaga % 3 - 1), 0.0]
        z = 0.022 if classe == 0 else 0.010
        giro = np.arctan2(y, x)
        self.ir(juntas(x, y, 0.12, giro), 1.2)
        if not self.segurando():
            return False
        self.reta((x, y, 0.12), (x, y, z + 0.008), giro, 0.6)
        self.esperar(0.3, dedos=0.04)
        self.reta((x, y, z + 0.008), (x, y, 0.12), giro, 0.6)
        return True

def arrumar(rede, ver, robo, rodadas=8, plano=None, desvio=(0, 0)):
    """Repete até a foto mostrar a mesa vazia. `ver()` devolve a foto da câmera."""
    guardadas, diario = [0, 0], []
    for _ in range(rodadas):
        robo.ir(REPOUSO, 1.0, dedos=0.04)                   # sai da frente da câmera
        pecas = procurar(rede, ver(), plano)
        if not pecas:
            diario.append("mesa vazia")
            break
        classe, x, y, giro, nota = max(pecas, key=lambda p: p[-1])
        if not robo.pegar(classe, x - desvio[0], y - desvio[1], giro):
            diario.append("não veio")
        elif not robo.guardar(classe, guardadas[classe]):
            diario.append("caiu no caminho")
        else:
            guardadas[classe] += 1
            diario.append("guardou " + ("copo", "caixa")[classe])
    return diario

def no_lugar(d, classes):
    """Quantas peças terminaram na bandeja certa."""
    certas = 0
    for k, classe in enumerate(classes):
        x, y, z = d.qpos[7 + 7 * k:10 + 7 * k]
        certas += abs(x - BANDEJA[classe][0]) < 0.13 and abs(y - BANDEJA[classe][1]) < 0.10 and z < 0.05
    return certas

def carregar(arquivo="olhos.pt"):
    rede = nova_rede()
    rede.load_state_dict(torch.load(arquivo))
    return rede

if __name__ == "__main__":
    rng = np.random.default_rng(7)
    classes = [0, 1, 1]
    m = montar(classes)
    d = mj.MjData(m)
    espalhar(m, d, rng)
    with mj.Renderer(m, GRANDE, GRANDE) as desenhista:
        for linha in arrumar(carregar(), lambda: fotografar(desenhista, d), Robo(m, d)):
            print(linha)
    print(f"{no_lugar(d, classes)} de 3 no lugar em {d.time:.0f} s")
```

```text
guardou copo
guardou caixa
guardou caixa
mesa vazia
3 de 3 no lugar em 21 s
```

A segunda conferência, em cima da bandeja, não estava na primeira versão. Eu conferia só ao levantar. Aí apareceu um diário que dizia "guardou copo" com o copo caído no meio do caminho. Peça mal pega sai da mão devagar.

<cena-3d nome="braco-arruma-a-mesa"></cena-3d>

Os três dias da cena foram gravados do MuJoCo, com as fotos que a rede recebeu.

## Etapa 4 · Estrague de propósito

Funcionou uma vez. E daí? Faça 40 mesas sorteadas e depois quebre uma coisa por vez:

```python
from concurrent.futures import ProcessPoolExecutor
import mujoco as mj
import numpy as np
from celula import MEIO, espalhar, montar
from olhos import GRANDE, fotografar, procurar, sortear_visual
from rotina import Robo, arrumar, carregar, no_lugar

PROVAS = {
    "tudo certo": {},
    "sem descontar a altura da peça": dict(plano=0.0),
    "câmera esbarrada, 1 cm": dict(esbarrao=0.01),
    "câmera esbarrada, 3 cm": dict(esbarrao=0.03),
    "dedo liso, atrito 0,1": dict(atrito=0.1),
    "luz do abajur": dict(luz=0.12),
    "esbarrada 3 cm, com aferição": dict(esbarrao=0.03, aferir=True),
    "abajur, com brilho acertado": dict(luz=0.12, brilho=True),
}

CLARO = 0.47                                                # brilho típico da mesa nas fotos do treino

def acertar_brilho(foto):
    return np.clip(foto * CLARO / np.median(foto), 0, 1)

def aferir(rede, m, d, ver):
    """Copo posto à mão no centro marcado da mesa: a diferença entre o que se vê e o que se sabe é o desvio."""
    antes = d.qpos.copy()
    d.qpos[7:28] = 0
    for k in range(3):
        d.qpos[7 + 7 * k:11 + 7 * k] = [*(MEIO if k == 0 else (-0.5, 0.2 * k)), 0.031, 1]
    mj.mj_forward(m, d)
    achado = max(procurar(rede, ver()), key=lambda p: p[-1])
    d.qpos[:] = antes
    mj.mj_forward(m, d)
    return np.array(achado[1:3]) - MEIO

def uma(tarefa):
    nome, semente = tarefa
    prova = PROVAS[nome]
    rng = np.random.default_rng(semente)
    classes = rng.integers(0, 2, 3)
    m = montar(classes)
    d = mj.MjData(m)
    espalhar(m, d, rng)
    sortear_visual(m, rng)
    if "luz" in prova:
        m.light("luz").diffuse[:] = prova["luz"]
        m.vis.headlight.ambient[:] = m.vis.headlight.diffuse[:] = prova["luz"]
    m.camera("alto").pos[1] += prova.get("esbarrao", 0)
    if "atrito" in prova:
        for g in range(m.ngeom):
            if m.geom_condim[g] == 4:
                m.geom_friction[g, 0] = prova["atrito"]
    with mj.Renderer(m, GRANDE, GRANDE) as desenhista:
        def ver():
            foto = fotografar(desenhista, d)
            return acertar_brilho(foto) if "brilho" in prova else foto

        rede = carregar()
        desvio = aferir(rede, m, d, ver) if "aferir" in prova else (0, 0)
        diario = arrumar(rede, ver, Robo(m, d), plano=prova.get("plano"), desvio=desvio)
    engano = diario[-1] == "mesa vazia" and no_lugar(d, classes) < 3
    return no_lugar(d, classes), sum(linha in ("não veio", "caiu no caminho") for linha in diario), engano

if __name__ == "__main__":
    mesas = 40
    with ProcessPoolExecutor(6) as turma:
        for nome in PROVAS:
            r = np.array(list(turma.map(uma, [(nome, 100 + k) for k in range(mesas)])))
            print(f"{nome:30} no lugar {r[:, 0].sum():3} de {3 * mesas}   pegas que falharam {r[:, 1].sum():3}   "
                  f"mesas completas {np.sum(r[:, 0] == 3):2} de {mesas}   disse 'mesa vazia' sem estar {r[:, 2].sum():2}")
```

```text
tudo certo                     no lugar 119 de 120   pegas que falharam   0   mesas completas 39 de 40   disse 'mesa vazia' sem estar  1
sem descontar a altura da peça no lugar 119 de 120   pegas que falharam  10   mesas completas 39 de 40   disse 'mesa vazia' sem estar  1
câmera esbarrada, 1 cm         no lugar  84 de 120   pegas que falharam 112   mesas completas 12 de 40   disse 'mesa vazia' sem estar 21
câmera esbarrada, 3 cm         no lugar  11 de 120   pegas que falharam 298   mesas completas  1 de 40   disse 'mesa vazia' sem estar  1
dedo liso, atrito 0,1          no lugar  61 de 120   pegas que falharam 198   mesas completas  4 de 40   disse 'mesa vazia' sem estar 13
luz do abajur                  no lugar  13 de 120   pegas que falharam   0   mesas completas  0 de 40   disse 'mesa vazia' sem estar 40
esbarrada 3 cm, com aferição   no lugar 107 de 120   pegas que falharam   0   mesas completas 27 de 40   disse 'mesa vazia' sem estar 13
abajur, com brilho acertado    no lugar  98 de 120   pegas que falharam   0   mesas completas 25 de 40   disse 'mesa vazia' sem estar 15
```

Leia linha por linha, porque cada uma é um capítulo desta parte cobrando a conta.

**Tudo certo: 119 de 120.** A peça que faltou estava na beirada da foto, a rede não viu, e o robô disse "mesa vazia". Lição barata: a câmera tem que ver **mais** que a área de trabalho.

**Sem descontar a altura da peça.** O raio da câmera fura a mesa em outro lugar, até uns 13 mm longe na beirada. O braço erra algumas, tenta de novo e se salva. Repetir conserta erro pequeno, e também **esconde**: a nota ficou igual, e só a coluna das falhas mostra que algo está errado.

**Câmera esbarrada 1 cm.** Separei por peça: chegaram 64 das 66 caixas e só 20 dos 54 copos. Por quê? A caixa tem face reta, e um dedo que chega 1 cm ao lado ainda encosta de frente. No copo de 18 mm de raio, 1 cm ao lado faz a normal girar $\arcsin(10/18)=34°$. O cone de atrito vai até $\arctan0{,}8=39°$. Está no limite, e o copo espirra.

**Dedo liso.** Com atrito 0,1, os dois dedos seguram até $2\times0{,}1\times8=1{,}6$ N, e a peça pesa 0,8 N. Pela conta do peso, dava. Ficaram 61 das 66 caixas e **nenhum** copo. O cone agora tem 6° para cada lado: na face reta cabe, no copo redondo qualquer errinho espirra. Força sobrando não compra cone.

**Luz do abajur.** Olhe as duas últimas colunas: quase nada no lugar, **nenhuma** pega falhou, e o robô disse "mesa vazia" nas 40 mesas. É a pior linha da tabela. Nas outras, a coluna das falhas avisa que há um problema. Nesta, ele está cego e satisfeito.

## Etapa 5 · Conserte

**Aferição.** Todo dia, antes de começar, alguém põe um copo em um ponto marcado da mesa. O robô olha, compara com a posição que ele conhece e desconta a diferença de todas as pegas. Uma dúzia de linhas, e a câmera esbarrada 3 cm foi de 11 para 107 peças. As 13 que faltam saíram do quadro: aferir não traz de volta o que a câmera não vê.

**Brilho.** Multiplicar a foto para a mesa ficar com o brilho do treino levou de 13 para 98. Melhor, e longe de bom. O resto se resolve treinando com luz fraca, ou com uma lâmpada, que é mais barata.

E o "mesa vazia" mentiroso? Desconfie do silêncio. Se o brilho da foto saiu da faixa do treino, o robô deve dizer "não estou enxergando", e não "acabou".

## Antes de ir para a bancada

- **O simulador é gentil.** Peça sempre em pé, mesmo peso, sem reflexo, sem peça encostada na outra. O sorteio garante 10 cm entre elas.
- **O braço de verdade tem folga e atraso.** Aqui a ponta chega aonde você mandou. No seu, meça.
- **Treinou em foto do MuJoCo?** Refaça o dataset com a sua câmera. Comece dos pesos daqui, se quiser, e confira em fotos de outro dia.
- **Gente por perto.** Limite de força e velocidade, botão de emergência na mão, e o primeiro teste sem peça e bem devagar.

## Treino rápido

1. Por que toda etapa termina em outra foto?
2. A rede acha a peça. Quem mede o centro e o giro?
3. Como a garra sabe que não pegou nada?
4. Câmera 1 cm fora do lugar: quem sofre mais, a caixa ou o copo?
5. Por que a luz do abajur é o pior defeito da tabela?

<details>

<summary>Respostas do treino</summary>

1. Porque o robô não confia no que acha que fez.
2. O recorte na foto grande, com a covariância dos pixels.
3. Os dedos fecharam até o fim.
4. O copo. A face é redonda, e a normal gira 34°.
5. Porque nada avisa. Ele está cego e diz que terminou.

</details>

## Agora é com você

1. **Feche a malha.** Ponha uma câmera no punho e corrija durante a descida, como em [Guiar o braço pela imagem](/visao/controle-visual/). A câmera esbarrada ainda atrapalha?
2. **Peças juntas.** Baixe a distância mínima para 5 cm. O que quebra primeiro, a rede ou os dedos?
3. **Peça deitada.** Sorteie copos tombados. Vai precisar de um tipo novo no dataset e de outra pega.
4. **Diga que não vê.** Escreva o teste do brilho e a parada segura. Quantos "mesa vazia" falsos sobram na linha do abajur?

<details>
<summary>Pistas</summary>

1. A correção usa a diferença entre onde a peça aparece e onde deveria aparecer. Um erro fixo da câmera do alto deixa de importar nos últimos centímetros.
2. Os dedos abertos ocupam uns 10 cm. Eles batem na vizinha bem antes de a rede confundir as duas. Escolha entre os dois sentidos da pega o que tem espaço.
3. Deitado, o copo visto de cima é um retângulo, e rola. Pegue pelo meio, com os dedos na direção mais curta.
4. A mediana da foto basta. Decida a faixa com as fotos do treino, por exemplo do percentil 1 ao 99, e não olhando o resultado da prova.

</details>

## Entregue

- O programa que termina com a mesa vazia **de verdade**.
- A tabela das provas, com o número de mesas e as sementes que você usou.
- Um defeito que você só descobriu porque quebrou de propósito.

O robô olha, entende, vai até lá, segura, confere e, se errou, tenta de novo. É quase tudo que um braço de fábrica faz o dia inteiro.

E se, em vez de escrever cada etapa, você só mostrasse como se faz? É o próximo capítulo.

**Próximo:** [11.9 · Aprender vendo](/visao/imitacao/)
