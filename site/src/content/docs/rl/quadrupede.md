---
title: "8.19 · Quatro patas: ensinar um robô a trotar"
description: "Doze motores, mil robôs simulados ao mesmo tempo e uns cinco minutos de computador. O cachorro aprende a trotar, trapaceia na nota e depois encara degraus."
---

Ande de quatro pela sala. Sério, vai lá. Qual mão sai junto com qual joelho?

Você não sabe responder sem fazer, e fez sem pensar. Agora imagine escrever isso em equações, para doze motores, com tapete, chinelo e um degrau no caminho.

Aqui ninguém escreve. A gente solta mil cachorros simulados, dá nota e espera uns cinco minutos. No caminho, eles trapaceiam. E um deles me ensinou uma coisa que eu não esperava.

**Antes de começar:** [PPO](/rl/ppo/), [recompensa e ambiente](/rl/recompensa-e-ambiente/) e [sorteio de domínio](/rl/sim-to-real/).

:::note[O que foi executado]
Tudo no MuJoCo, com um robô inventado por mim para este capítulo. Nenhum quadrúpede de verdade foi testado. Os treinos rodaram no processador de um Mac M2 Max, sem placa de vídeo. Os programas e as redes prontas estão em [quadrupede.zip](/midia/quadrupede.zip).
:::

## O robô

13 kg, 38 cm entre as patas da frente e as de trás, doze motores. Cada perna tem três: o quadril abre para o lado, a coxa vai para a frente e para trás, o joelho dobra.

**Na mão: o motor aguenta?** No trote, só duas patas ficam no chão, e cada uma segura metade do peso:

$$
F=\frac{13{,}1\cdot9{,}8}{2}=64\ \text{N}
$$

Com a perna dobrada, o joelho fica uns 13 cm fora da linha da força. O torque é $64\cdot0{,}13\approx8{,}5$ N·m. O motor dá 24. Tem folga, e ele vai precisar dela quando a pata bater no chão.

## Trote é um relógio

Os bichos não mexem as patas ao acaso. Cada uma tem o seu horário dentro de um ciclo. No **trote**, as diagonais andam juntas: frente esquerda com trás direita, e depois a outra dupla.

<cena-3d nome="relogio-das-patas"></cena-3d>

As faixas atrás do robô são o **diagrama de marcha**: barra cheia é pata no chão. Dois números descrevem quase tudo:

- **a fase**: em que hora do ciclo cada pata pisa;
- **o tempo no chão**: que fração do ciclo ela fica apoiada.

Guarde esse relógio. Ele vai salvar o treino.

## O que a rede vê e o que ela manda

São 47 números entrando, 50 vezes por segundo:

| O quê | Quantos |
| --- | --- |
| Para que lado é "para cima", e o giro do tronco | 6 |
| A ordem: velocidade para a frente, de lado e giro | 3 |
| O relógio, como seno e cosseno | 2 |
| Ângulo e velocidade das 12 juntas | 24 |
| O que ela mandou da última vez | 12 |

Falta uma coisa aí: a **velocidade do robô**. É de propósito. Em um robô de verdade ela é difícil de medir, então a rede tem que se virar. Mas o crítico, que só existe no treino, recebe a velocidade e as patas no chão. Ele não vai para o robô, então pode colar.

Saem 12 números, e eles **não** são torque. São ajustes na posição das juntas, em volta da postura parada:

$$
q_{\text{alvo}}=q_{\text{parado}}+0{,}3\,a,\qquad \tau=60\,(q_{\text{alvo}}-q)-1{,}2\,\dot q
$$

Um [PD](/controle/pid/) por junta faz o resto. Com a rede zerada, o robô já fica em pé. Ela começa o treino sabendo não cair, e isso vale ouro.

## Mil robôs ao mesmo tempo

O PPO é o mesmo do [8.8](/rl/ppo/). Muda a escala: 1024 robôs, 24 decisões de cada um, e a rede estuda as 24 mil juntas. O MuJoCo reparte os robôs entre os núcleos do processador.

**Na mão.** Foram 8 milhões de decisões, de 0,02 s cada:

$$
8\,000\,000\cdot0{,}02=160\,000\ \text{s}\approx44\ \text{horas de caminhada}
$$

Isso em uns cinco minutos de computador.

<details>
<summary>cao.py: o robô e os chãos</summary>

```python
"""Um quadrúpede de 12 motores, do tamanho de um cachorro médio, escrito em MJCF."""
import mujoco as mj
import numpy as np

COXA, CANELA, ALTURA = 0.2, 0.2, 0.30
RIGIDEZ, AMORTECE, FORCA = 60, 1.2, 24                             # N·m/rad, N·m·s/rad e o máximo do motor, N·m
PARADO = np.tile([0.0, 0.72, -1.44], 4)                            # quadril, coxa, joelho (rad), nas quatro pernas
PERNAS = [("FE", 0.19, 0.08), ("FD", 0.19, -0.08), ("TE", -0.19, 0.08), ("TD", -0.19, -0.08)]


def perna(nome, x, y):
    lado = np.sign(y) * 0.06
    return f"""
      <body name="{nome}_quadril" pos="{x} {y} 0">
        <joint name="{nome}_q" axis="1 0 0" range="-0.8 0.8"/>
        <geom type="cylinder" size="0.045 0.03" euler="1.5708 0 0" mass="0.6" rgba=".18 .77 .71 1"/>
        <body pos="0 {lado} 0">
          <joint name="{nome}_c" axis="0 1 0" range="-1.0 2.6"/>
          <geom type="capsule" fromto="0 0 0 0 0 -{COXA}" size="0.022" mass="0.9"/>
          <body pos="0 0 -{COXA}">
            <joint name="{nome}_j" axis="0 1 0" range="-2.6 -0.5"/>
            <geom type="capsule" fromto="0 0 0 0 0 -{CANELA}" size="0.013" mass="0.15"/>
            <geom name="{nome}" type="sphere" pos="0 0 -{CANELA}" size="0.02" mass="0.05" rgba="1 .62 .11 1" class="pe"/>
            <site name="{nome}" pos="0 0 -{CANELA}" size="0.025"/>
          </body>
        </body>
      </body>"""


def xml(atrito=0.8, carga=0.0, forca=1.0, blocos=""):
    juntas = [f"{n}_{j}" for n, _, _ in PERNAS for j in "qcj"]
    return f"""<mujoco>
  <compiler angle="radian"/>
  <option timestep="0.004" iterations="4" ls_iterations="8" integrator="implicitfast"><flag eulerdamp="disable"/></option>
  <default>
    <geom contype="0" conaffinity="0" rgba=".85 .87 .87 1"/>
    <joint damping="0.4" armature="0.01"/>
    <position kp="{RIGIDEZ * forca}" kv="{AMORTECE * forca}" forcerange="-{FORCA * forca} {FORCA * forca}"/>
    <default class="toca"><geom contype="1" conaffinity="1" friction="{atrito}"/></default>
    <default class="pe"><geom contype="1" conaffinity="1" condim="3" friction="{atrito}" solref="0.01 1"/></default>
  </default>
  <asset>
    <texture name="chao" type="2d" builtin="checker" rgb1=".12 .17 .2" rgb2=".15 .21 .25" width="256" height="256"/>
    <material name="chao" texture="chao" texrepeat="40 40"/>
  </asset>
  <worldbody>
    <light pos="0 0 4" dir="0 0 -1" directional="true"/>
    <geom name="chao" type="plane" size="40 40 .1" material="chao" class="toca"/>{blocos}
    <body name="tronco" pos="0 0 {ALTURA}">
      <freejoint/>
      <geom type="box" size="0.19 0.07 0.05" mass="{6 + carga}" rgba=".9 .93 .93 1"/>
      <geom type="box" pos="0.22 0 0.03" size="0.04 0.045 0.035" mass="0.3" rgba="1 .62 .11 1"/>
      <site name="imu"/>{''.join(perna(*p) for p in PERNAS)}
    </body>
  </worldbody>
  <actuator>{''.join(f'<position name="{j}" joint="{j}"/>' for j in juntas)}</actuator>
  <sensor>
    <framezaxis objtype="site" objname="imu"/><velocimeter site="imu"/><gyro site="imu"/>
    {''.join(f'<touch site="{n}"/>' for n, _, _ in PERNAS)}
    {''.join(f'<framepos objtype="site" objname="{n}"/>' for n, _, _ in PERNAS)}
    <actuatorfrc actuator="FE_q"/>
  </sensor>
</mujoco>"""


def modelo(**k):
    return mj.MjModel.from_xml_string(xml(**k))


def modelo_irregular(rng, altura, blocos=240, **k):
    """O mesmo robô em um chão com blocos baixos espalhados, de até `altura` metros. Em volta da saída é liso."""
    caixas = []
    while len(caixas) < blocos:
        x, y, a, b = *rng.uniform(-7, 7, 2), *rng.uniform(0.12, 0.35, 2)
        if abs(x) > a + 0.35 or abs(y) > b + 0.25:
            topo = rng.uniform(0.2, 1) * altura
            caixas.append(f'<geom type="box" pos="{x:.3f} {y:.3f} {topo / 2 - 0.05:.4f}" size="{a:.3f} {b:.3f} {topo / 2 + 0.05:.4f}" '
                          f'euler="0 0 {rng.uniform(0, 3.14):.2f}" rgba=".28 .38 .42 1" class="toca"/>')
    return modelo(blocos="".join(caixas), **k)


def repouso(m):
    d = mj.MjData(m)
    d.qpos[7:] = PARADO
    d.ctrl[:] = PARADO
    for _ in range(300):
        mj.mj_step(m, d)
    return d
```

</details>

<details>
<summary>treino.py: o mundo, a nota e o PPO</summary>

```python
"""Ensina o quadrúpede a andar com PPO, em mil simulações ao mesmo tempo."""
import sys
import time
import mujoco as mj
import numpy as np
import torch
from mujoco import rollout
from torch import nn
from cao import PARADO, modelo, repouso

DECIDE, SUB, ALCANCE = 0.02, 5, 0.3                                # 50 decisões por segundo; a rede mexe até uns 0,3 rad
CICLO, ALTO = 0.5, 0.06                                            # um passo completo dura 0,5 s; o pé sobe 6 cm
FASE = np.array([0.0, 0.5, 0.5, 0.0])                              # FE, FD, TE, TD: trote, em diagonais
FULL = mj.mjtState.mjSTATE_FULLPHYSICS
PESOS = dict(andar=1.0, virar=0.5, vivo=0.2, quicar=1.0, girar=0.05, tombar=2.0, forca=2e-4, tranco=0.02, relogio=0.5, pe=8.0, pose=0.15)


class Mundo:
    """Muitos robôs andando juntos, cada um com o seu modelo."""
    def __init__(self, modelos, robos, semente, fios=6, empurra=0.0, pesos=PESOS, faixa=((-0.5, 1.0), (-0.3, 0.3), (-1.0, 1.0))):
        self.rng, self.n, self.w, self.faixa = np.random.default_rng(semente), robos, pesos, faixa
        self.modelos = [modelos[i % len(modelos)] for i in range(robos)]
        self.dados, self.piscina = [mj.MjData(modelos[0]) for _ in range(fios)], rollout.Rollout(nthread=fios)
        d, self.zero = repouso(modelos[0]), np.zeros(mj.mj_stateSize(modelos[0], FULL))
        mj.mj_getState(modelos[0], d, self.zero, FULL)
        self.empurra = empurra
        self.kp, self.kv, self.teto = (np.array([f(m) for m in self.modelos])[:, None] for f in (
            lambda m: m.actuator_gainprm[0, 0], lambda m: -m.actuator_biasprm[0, 2], lambda m: m.actuator_forcerange[0, 1]))
        self.s = np.tile(self.zero, (robos, 1))
        self.antes, self.ordem = np.zeros((robos, 12)), np.zeros((robos, 3))
        self.fase, self.idade = np.zeros(robos), np.zeros(robos, int)
        self.sens = np.zeros((robos, modelos[0].nsensordata))
        self.recomecar(np.ones(robos, bool))
        self.idade = self.rng.integers(0, 500, robos)

    def recomecar(self, quem):
        k = int(quem.sum())
        if not k:
            return
        s = np.tile(self.zero, (k, 1))
        s[:, 8:20] += self.rng.normal(0, 0.08, (k, 12))
        s[:, 20:23] += self.rng.normal(0, 0.2, (k, 3))
        self.s[quem], self.antes[quem], self.idade[quem], self.sens[quem] = s, 0, 0, 0
        self.fase[quem] = self.rng.uniform(0, 1, k)
        self.mandar(quem)

    def mandar(self, quem):
        k = int(quem.sum())
        baixo, alto = np.array(self.faixa).T
        self.ordem[quem] = self.rng.uniform(baixo, alto, (k, 3)) * (self.rng.random((k, 1)) > 0.1)

    def olhar(self):
        """O que o robô sente (47 números) e o que só o simulador sabe (mais 7, para o crítico)."""
        w, x, y, z = self.s[:, 4:8].T
        pe = np.stack([2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], 1)   # para cima, visto do tronco
        relogio = np.stack([np.sin(2 * np.pi * self.fase), np.cos(2 * np.pi * self.fase)], 1)
        sente = np.concatenate([pe, self.s[:, 23:26] * 0.25, self.ordem, relogio if self.w.get("relogio") else 0 * relogio,
                                self.s[:, 8:20] - PARADO, self.s[:, 26:38] * 0.05, self.antes], 1)
        return sente, np.concatenate([sente, self.sens[:, 3:6], self.sens[:, 9:13] > 1], 1)

    def passo(self, acao):
        acao = np.clip(acao, -4, 4)
        alvo = PARADO + ALCANCE * acao
        st, se = self.piscina.rollout(self.modelos, self.dados, self.s, np.repeat(alvo[:, None], SUB, 1))
        self.s, self.sens = st[:, -1].copy(), se[:, -1]
        self.fase = (self.fase + DECIDE / CICLO) % 1
        self.idade += 1
        v, giro, toca, pes = self.sens[:, 3:6], self.sens[:, 6:9], self.sens[:, 9:13] > 1, self.sens[:, 13:25].reshape(-1, 4, 3)
        self.forca = forca = np.clip(self.kp * (alvo - self.s[:, 8:20]) - self.kv * self.s[:, 26:38], -self.teto, self.teto)
        reto = self.sens[:, 2]
        caiu = (reto < 0.5) | (self.s[:, 3] < 0.14) | ~np.isfinite(self.s).all(1)
        w, anda = self.w, np.linalg.norm(self.ordem, axis=1) > 0.1
        noar = ((self.fase[:, None] + FASE) % 1) > 0.5                 # metade do ciclo no ar, metade no chão
        sobe = np.sin(2 * np.pi * ((self.fase[:, None] + FASE) % 1 - 0.5)) * ALTO * noar
        partes = {
            "andar": np.exp(-((v[:, :2] - self.ordem[:, :2]) ** 2).sum(1) / 0.1),
            "virar": np.exp(-(giro[:, 2] - self.ordem[:, 2]) ** 2 / 0.25),
            "vivo": np.ones(self.n),
            "quicar": -v[:, 2] ** 2,
            "girar": -(giro[:, :2] ** 2).sum(1),
            "tombar": -(1 - reto),
            "forca": -(forca ** 2).sum(1),
            "tranco": -((acao - self.antes) ** 2).sum(1),
            "relogio": np.where(anda, (toca != noar).mean(1), toca.mean(1)),
            "pose": -((self.s[:, 8:20] - PARADO) ** 2).sum(1),
            "pe": np.where(anda, -np.abs(pes[:, :, 2] - 0.02 - sobe).sum(1), 0),
        }
        nota = sum(w.get(k, 0) * x for k, x in partes.items())
        self.antes = acao
        fim = self.idade >= 500
        if self.empurra:
            quem = self.rng.random(self.n) < 1 / 150                   # um tranco a cada 3 s, mais ou menos
            self.s[quem, 20:22] += self.rng.uniform(-self.empurra, self.empurra, (int(quem.sum()), 2))
        ultimo = self.olhar()[1]
        troca = (self.idade % 200 == 0) & ~fim
        self.mandar(troca)
        self.recomecar(caiu | fim)
        return np.nan_to_num(nota), caiu, caiu | fim, np.nan_to_num(ultimo), partes


def rede(entra, sai):
    return nn.Sequential(nn.Linear(entra, 128), nn.ELU(), nn.Linear(128, 128), nn.ELU(), nn.Linear(128, sai))


def treinar(modelos, segundos, semente=0, robos=1024, coleta=24, empurra=0.0, pesos=PESOS, fala=True, decisoes=None, inicio=None, fios=6):
    torch.manual_seed(semente)
    m = Mundo(modelos, robos, semente, fios, empurra, pesos)
    ator, critico, sigma = rede(47, 12), rede(54, 1), nn.Parameter(torch.full((12,), -0.5))
    with torch.no_grad():
        ator[-1].weight *= 0.01
    if inicio:
        ator.load_state_dict(inicio)
    todos = [*ator.parameters(), *critico.parameters(), sigma]
    opt, taxa = torch.optim.Adam(todos, lr=1e-3), 1e-3
    t0, curva, k, T = time.time(), [], 0, lambda x: torch.as_tensor(x, dtype=torch.float32)
    sente, tudo = map(T, m.olhar())
    while time.time() - t0 < segundos and (decisoes is None or k * robos * coleta < decisoes):
        L = {c: [] for c in "s t a l r c f u".split()}
        vel = []
        with torch.no_grad():
            for _ in range(coleta):
                media = ator(sente)
                a = media + sigma.exp() * torch.randn_like(media)
                logp = torch.distributions.Normal(media, sigma.exp()).log_prob(a).sum(1)
                nota, caiu, fim, ultimo, partes = m.passo(a.numpy().astype(float))
                for c, x in zip("s t a l r c f u".split(), (sente, tudo, a, logp, T(nota), T(caiu), T(fim), T(ultimo))):
                    L[c].append(x)
                vel.append((partes["andar"].mean(), caiu.sum()))
                sente, tudo = map(T, m.olhar())
            L = {c: torch.stack(x) for c, x in L.items()}
            V, Vu = critico(L["t"])[..., 0], critico(L["u"])[..., 0]
            delta, A, soma = L["r"] + 0.99 * (1 - L["c"]) * Vu - V, torch.zeros_like(V), 0
            for i in reversed(range(coleta)):
                soma = delta[i] + 0.99 * 0.95 * (1 - L["f"][i]) * soma
                A[i] = soma
            alvo = (A + V).flatten()
            A = ((A - A.mean()) / (A.std() + 1e-6)).flatten()
            s, t, a, l = L["s"].flatten(0, 1), L["t"].flatten(0, 1), L["a"].flatten(0, 1), L["l"].flatten()
            media0, sig0 = ator(s), sigma.exp().clone()
        for _ in range(4):
            for j in torch.randperm(len(s)).split(len(s) // 4):
                media = ator(s[j])
                d = torch.distributions.Normal(media, sigma.exp())
                razao = (d.log_prob(a[j]).sum(1) - l[j]).exp()
                perda = -torch.min(razao * A[j], razao.clamp(0.8, 1.2) * A[j]).mean() + (critico(t[j])[:, 0] - alvo[j]).pow(2).mean() - 0.003 * d.entropy().sum(1).mean()
                with torch.no_grad():
                    kl = (torch.log(sigma.exp() / sig0) + (sig0 ** 2 + (media0[j] - media) ** 2) / (2 * sigma.exp() ** 2) - 0.5).sum(1).mean()
                taxa = max(1e-5, taxa / 1.5) if kl > 0.02 else min(3e-3, taxa * 1.5) if kl < 0.005 else taxa
                opt.param_groups[0]["lr"] = taxa
                opt.zero_grad()
                perda.backward()
                nn.utils.clip_grad_norm_(todos, 1.0)
                opt.step()
        k += 1
        x = np.array(vel)
        curva.append((k * robos * coleta, time.time() - t0, L["r"].mean().item(), x[:, 0].mean(), x[:, 1].sum()))
        if fala and k % 25 == 0:
            print(f"{k * robos * coleta / 1e6:5.1f} M  {time.time() - t0:4.0f} s  nota {curva[-1][2]:6.2f}  velocidade certa {curva[-1][3]:4.0%}  quedas {int(curva[-1][4]):4}  sigma {sigma.exp().mean().item():.2f}", flush=True)
    m.piscina.close()
    return ator, np.array(curva)


if __name__ == "__main__":
    torch.set_num_threads(4)
    ator, curva = treinar([modelo()], float(sys.argv[1]))
    torch.save({"ator": ator.state_dict()}, "meu_completo.pt")
```

</details>

Para treinar o seu por cinco minutos e fazer a prova:

```bash
python treino.py 300
python provas.py meu_completo.pt
```

## A nota, e a trapaça

Primeira tentativa, a mais ingênua: dê nota pela velocidade.

$$
r=e^{-\lVert v-v_{\text{pedido}}\rVert^2/0{,}1}
$$

Acertou, vale 1. Errou por 0,3 m/s, vale 0,41. Ficou parado com 0,6 pedido, vale 0,03. Parece ótimo. No treino, essa rede chegou a 76% da nota de velocidade. Fui ver o robô andar, pedi 0,6 m/s, e ele ficou **parado**.

<cena-3d nome="licoes-da-recompensa"></cena-3d>

Achei que era defeito meu. Não era. No treino, o PPO soma um **tremor** em cada comando, para explorar. Na prova, a gente desliga. Então liguei de novo, aos poucos:

```text
tremor                      0   0.05    0.1    0.2   0.35
so_andar_0     anda a   0.00   0.02   0.15   0.37   0.53  m/s
so_andar_1     anda a   0.46   0.42   0.40   0.44   0.52  m/s
sem_relogio_0  anda a   0.00   0.01   0.22   0.58   0.64  m/s
sem_relogio_1  anda a  -0.00   0.00   0.05   0.35   0.56  m/s
completo_0     anda a   0.67   0.68   0.68   0.68   0.60  m/s
completo_1     anda a   0.69   0.69   0.69   0.68   0.58  m/s
```

Olhe a primeira linha: ela só anda porque treme. A rede aprendeu a pegar carona no tremor: o sorteio desgruda a pata do chão, e ela aproveita. Sem sorteio, parada é um lugar confortável. As juntas não mudam, a entrada não muda, a saída não muda, e ela fica ali para sempre.

Isso não é destino, é risco. Treinei quatro redes sem relógio, contando as da próxima seção. Três congelaram, e uma, a `so_andar_1`, escapou e anda sem tremor nenhum. Se eu tivesse treinado só essa, nunca teria visto o problema.

:::caution[Nota de treino não é prova]
A curva do treino é com tremor. O robô vai rodar sem. Meça sempre do jeito que ele vai rodar.
:::

## O relógio salva

A nota completa tem mais peças. As que ajudam:

| Peça | Para quê |
| --- | --- |
| seguir a velocidade e o giro pedidos | a tarefa |
| pata no chão ou no ar **na hora do relógio** | trotar |
| pata subindo até 6 cm no meio do passo | não arrastar |

E as que cobram: quicar, balançar, inclinar, gastar força, dar trancos no comando, sair da postura.

O relógio resolve o congelamento de dois jeitos. A nota paga por levantar a pata. E, como o relógio **entra na rede**, a entrada muda sempre, mesmo com o robô parado. Não existe mais lugar confortável.

Para saber se era mesmo o relógio, treinei também com todas as cobranças e **sem ele**, a `sem_relogio` da tabela. As duas congelaram. Com ele, as três andaram:

| Versão, na prova sem tremor | Velocidade | Gasta | Mexe o comando, por decisão |
| --- | --- | --- | --- |
| só velocidade, treino 1 | 0,00 m/s | 0 W | 0° |
| só velocidade, treino 2 | 0,46 m/s | 57 W | **6,2°** |
| cobranças, sem relógio (2 treinos) | 0,00 m/s | até 1 W | até 0,1° |
| completa (3 treinos) | 0,66 a 0,69 m/s | 39 a 40 W | 2,0 a 2,1° |

A que escapou anda feio: passinhos de um décimo de segundo, com o comando sacudindo três vezes mais que no trote. E gasta mais para andar menos. Em um robô de verdade, isso é motor quente e engrenagem gasta.

:::tip[Precisa de relógio?]
Não é a única saída. Muita gente paga pelo tempo que a pata passa no ar, ou dá memória para a rede, e o jeito de andar aparece sozinho. O relógio é o caminho mais curto quando você já sabe que quer um trote.
:::

## A prova de verdade

O trote ficou lindo, no chão liso, com o robô de sempre. Agora mude o mundo. Treinei uma segunda versão com [sorteio de domínio](/rl/sim-to-real/): 64 robôs diferentes, com atrito, carga e força de motor sorteados, trancos de surpresa e um chão com blocos de até 6 cm.

Depois, 200 robôs por prova, 10 segundos cada, pedindo 0,6 m/s. Três treinos de cada versão, do pior ao melhor:

| Prova | Sem sorteio: em pé | Com sorteio: em pé | Velocidade, sem e com |
| --- | --- | --- | --- |
| igual ao treino | 100% | 100% | 0,67 e 0,71 m/s |
| piso escorregadio | 98 a 100% | 98 a 100% | 0,69 e 0,78 m/s |
| carga de 5 kg | 100% | 100% | 0,69 e 0,69 m/s |
| motor com 60% | 96 a 99% | 100% | 0,61 e 0,46 m/s |
| trancos de 1 m/s | 84 a 93% | 96 a 100% | 0,66 e 0,69 m/s |
| degraus de 5 cm | 70 a 83% | 100% | 0,47 e 0,42 m/s |
| degraus de 8 cm | 46 a 62% | 99 a 100% | 0,27 e 0,26 m/s |

<cena-3d nome="prova-do-quadrupede"></cena-3d>

A cena usa um chão que escolhi porque nele a versão sem sorteio cai. Em outros ela passa: a tabela diz quantos.

- **No chão liso, empate.** As duas ficam em pé sempre. Se a prova fosse só essa, eu escolheria a sem sorteio, que gasta 39 W contra 50 W.
- **No degrau, acabou o empate.** Com blocos de até 8 cm, mais altos que os do treino, a sorteada quase não cai. A outra cai em metade das vezes.
- **Seguro sai devagar.** Nos degraus de 8 cm as duas andam a menos da metade do que pedi. Ficar em pé não é chegar.
- **Nenhuma obedece direito.** Pedi 0,6 e elas andam perto de 0,7 no chão liso. A rede não sente a própria velocidade, lembra? Um [integrador](/controle/pid/) por fora, com a odometria, corrige isso.

## Onde isso falha

- **Robô inventado.** Meu motor obedece na hora. O de verdade atrasa, esquenta e tem folga. O atraso é o que mais derruba na passagem para o robô, e aqui ele não foi sorteado.
- **Cego.** A rede não vê o degrau, só sente depois que tropeça. Para escada de verdade, ela precisa de um mapa da altura do chão à frente.
- **Um andar só.** O relógio manda trotar até quando seria melhor caminhar devagar.
- **O tronco não bate.** Só as patas colidem no meu simulador. Uma canela raspando na quina do degrau passa despercebida.
- **Se ele cair, acabou.** Levantar é outra tarefa, com outra nota.

Antes de pôr no robô, a lista é a do [8.11](/rl/sim-to-real/): meça o motor, sorteie o atraso, comece pendurado em uma corda e com a [barreira](/controle/barreiras/) ligada.

## Experimento

No `relogio-das-patas` lá em cima, o "pulo de coelho" tem fase `[0, 0, 0.5, 0.5]`. Mude a `FASE` do `treino.py` para isso e treine de novo. Ele aprende? Anda tão rápido? Gasta mais?

<details>
<summary>O que deu aqui</summary>

Aprende, com um treino só: 0,74 m/s, contra 0,66 a 0,69 do trote. Mas gasta 62 W, contra 39 a 40. E é menos firme: com piso escorregadio ficou em pé em 54% das partidas, e com trancos, em 52%. O trote sem sorteio ficou em pelo menos 98% e 84% nas mesmas provas. Faz sentido: com as patas em pares da frente e de trás, o tronco balança para a frente e para trás a cada pulo.

Para repetir: `python experimentos.py coelho 0`.

</details>

## Treino rápido

1. No trote, quais patas pisam juntas?
2. Por que a rede manda posição, e não torque?
3. O crítico recebe a velocidade, e a rede não. Por que pode?
4. A nota do treino é 76%, e o robô está parado. O que conferir primeiro?
5. Por que testar com chão e carga que o treino não viu?

<details>
<summary>Respostas do treino</summary>

1. As diagonais
2. Porque, com a rede zerada, o PD já segura o robô em pé
3. Porque o crítico só existe no treino
4. Se a prova está sem o tremor da exploração
5. Porque no mundo do treino as duas versões parecem iguais

</details>

## Exercícios

**1.** Com ciclo de 0,5 s e metade do tempo no chão, a 0,6 m/s, quanto o tronco anda enquanto uma pata está apoiada?

<details>
<summary>Resposta 1</summary>

$0{,}6\cdot0{,}25=0{,}15$ m. É o tamanho da passada: a pata pisa 7,5 cm à frente do quadril e sai 7,5 cm atrás.

</details>

**2.** Para andar a 1,2 m/s com o mesmo ciclo, que passada seria preciso? A perna alcança?

<details>
<summary>Resposta 2</summary>

30 cm, ou seja, 15 cm para cada lado. Com o quadril a 30 cm do chão, a perna teria $\sqrt{0{,}30^2+0{,}15^2}=0{,}34$ m. Ela tem 40 cm esticada, então alcança. Mais rápido que isso, compensa encurtar o ciclo.

</details>

**3.** A carga de 5 kg leva o robô a 18,1 kg. Qual é o torque no joelho, no trote?

<details>
<summary>Resposta 3</summary>

$18{,}1\cdot9{,}8/2\cdot0{,}13=11{,}5$ N·m. Com o motor a 60%, o máximo é 14,4. Aguenta parado, mas quase não sobra para o impacto.

</details>

**4.** Quantas patas ficam no chão, no mínimo, em uma caminhada com fases 0; 0,25; 0,5; 0,75 e 80% do tempo no chão?

<details>
<summary>Resposta 4</summary>

Cada pata fica no ar 20% do ciclo, e as saídas estão separadas por 25%. Os voos não se sobrepõem, então são sempre pelo menos 3 no chão. Três patas fazem um triângulo de apoio, e o robô pode até parar no meio do passo.

</details>

**5.** Proponha uma peça de nota contra pata que escorrega.

<details>
<summary>Resposta 5</summary>

Cobre a velocidade horizontal da pata quando ela toca o chão: $-c\sum_i\text{toca}_i\,\lVert v_{\text{pata},i}\rVert^2$. Confira depois se ele não aprendeu a fugir da cobrança do jeito mais fácil: nunca pisar.

</details>

## Para ir mais fundo

- Hwangbo e outros, [Learning agile and dynamic motor skills for legged robots](https://arxiv.org/abs/1901.08652), 2019. O ANYmal aprende no simulador e anda de verdade.
- Lee e outros, [Learning Quadrupedal Locomotion over Challenging Terrain](https://arxiv.org/abs/2010.11251), 2020. Lama, neve e pedra, sem enxergar.
- Kumar, Fu, Pathak e Malik, [RMA: Rapid Motor Adaptation for Legged Robots](https://arxiv.org/abs/2107.04034), 2021. O robô adivinha o chão pelo que sente.
- Rudin, Hoeller, Reist e Hutter, [Learning to Walk in Minutes](https://arxiv.org/abs/2109.11978), 2021. Milhares de robôs na placa de vídeo.

**Próximo:** [9.1 · ROS 2 e Gazebo](/robo-real/ros2-e-gazebo/)
