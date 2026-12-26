---
title: "11.10 · Encostar sem quebrar: impedância e força"
description: "O robô acha que a mesa está em um lugar. Ela está meio centímetro acima. Um braço teimoso aperta com 23 N. Um braço esperto nem percebe a diferença. O que muda entre os dois?"
---

O robô acha que a mesa está em um lugar. Ela está meio centímetro acima. Um braço teimoso aperta com 23 N, cinco vezes o que você queria. Um braço esperto nem liga. O que muda entre os dois?

Até aqui, a gente mandou o braço **ir a um lugar**. Funciona no ar. Encostou em alguma coisa, o lugar deixa de ser só escolha sua: a mesa também dá opinião.

Neste capítulo o mesmo braço esfrega uma mesa que está no lugar errado, enfia um pino em um furo que ele não sabe bem onde fica, e quica no aço até você descobrir por quê.

**Antes de começar:** [força nas juntas](/bracos/forca-nas-juntas/), por causa do $J^\top$, [rampa, atrito e mola](/fisica/rampa-atrito-e-mola/) e o [projeto do braço](/visao/projeto-braco-que-ve/). Quem fez a trilha de pernas já viu a [mola virtual](/pernas-avancado/impedancia/). Aqui ela vai trabalhar com ferramenta na mão.

## Por que o teimoso aperta tanto?

Um controle de posição é uma mola. Você já sabe disso: o PID empurra na proporção do erro. Só que é uma mola **muito dura**, porque a gente quer erro pequeno.

O nosso braço segura a ponta com 20.000 N/m. A esponja na ponta tem 5.000 N/m. Uma empurra a outra, como duas molas em fila:

$$
\frac1K=\frac1{K_{\text{robô}}}+\frac1{K_{\text{esponja}}}
$$

**Na mão.** $K=\dfrac{20000\times5000}{25000}=4000$ N/m. O alvo está 1 mm abaixo de onde ele acha que é a mesa. Se ela subiu 5 mm, faltam 6 mm: $4000\times0{,}006=24$ N. Se subiu 10 mm, 44 N. E se desceu 5 mm, ele esfrega o ar com toda a precisão do mundo.

Sem esponja, metal com metal, troque 5.000 por 200.000 e a conta passa de 18.000 N/m. Um milímetro vira 18 N.

## Finja ser uma mola mole

Então escolha a mola. Diga quanto a ponta deve ceder em cada direção, e transforme a força em torque com o [Jacobiano transposto](/bracos/forca-nas-juntas/):

$$
\tau=J^\top\big(K(x_{\text{alvo}}-x)-B\,\dot x\big)+\text{peso e Coriolis}
$$

Isso é **controle de impedância**. Olhe bem: não tem sensor de força em lugar nenhum. A força sai de graça, porque você sabe a dureza da mola e quanto ela esticou.

Quer 5 N na mesa? Use 200 N/m na vertical e ponha o alvo 2,5 cm **dentro** da mesa. O alvo é um lugar aonde a ponta nunca vai chegar. É só o gancho onde a mola está presa.

Agora, se a mesa subir 5 mm, a força muda $200\times0{,}005=1$ N. E só.

O $B$ é o freio, no ponto que não balança: $B=2\sqrt{KM}$. E o $M$ é a massa que a ponta **parece** ter, que muda com a postura. (Este bloco usa o `braco_mole.py`, que está em [Esfregue a mesa](#esfregue-a-mesa). Salve aquele primeiro.)

```python
import numpy as np
from braco_mole import Braco

for x in (0.30, 0.42, 0.55):
    b = Braco("", "", x, 0.10)
    M = np.diag(b.massa(b.onde()[2]))
    print(f"ponta em x = {x:.2f} m: parece ter {M[0]:.2f} kg para os lados e {M[1]:.2f} kg para baixo")
```

```text
ponta em x = 0.30 m: parece ter 1.04 kg para os lados e 1.50 kg para baixo
ponta em x = 0.42 m: parece ter 1.25 kg para os lados e 1.09 kg para baixo
ponta em x = 0.55 m: parece ter 2.62 kg para os lados e 0.92 kg para baixo
```

### Dura de lado, mole para baixo

Esfregar pede duas coisas ao mesmo tempo: seguir o caminho na horizontal e ceder na vertical. Uma mola para cada direção. É por isso que $K$ é uma lista, e não um número.

<cena-3d nome="mola-por-direcao"></cena-3d>

Isso engana muita gente: com durezas diferentes, a ponta **não** cede na direção em que você empurra. Ela escapa para o lado mole.

## Ou peça a força direto

Se você tem um sensor de força no punho, dá para fechar a malha nela. Na horizontal continua a posição. Na vertical, some a mola e entra um integral do erro de força:

$$
F_z=F_{\text{quero}}+k_i\int(F_{\text{quero}}-F_{\text{medida}})\,dt
$$

É o **controle híbrido**: posição em umas direções, força nas outras. A regra para escolher é olhar o que a tarefa já decide. A mesa decide a altura, então a altura não é sua: peça força. A mesa não liga para onde você está na horizontal: peça posição.

## Esfregue a mesa

Primeiro o braço. É o do projeto, visto de lado, com três juntas comandadas por **torque**. Salve como `braco_mole.py`:

```python
"""O braço do projeto visto de lado: três juntas comandadas por TORQUE, uma ponta e algo duro na frente."""
import mujoco as mj
import numpy as np

L1, L2, PULSO, BASE = 0.30, 0.30, 0.14, 0.25                # as medidas do projeto (m)
TETO = 40.0                                                 # torque máximo de cada junta (N·m)

def montar(cena, ponta):
    junta = 'type="hinge" axis="0 1 0" damping=".3" frictionloss=".1" armature=".01"'
    return mj.MjModel.from_xml_string(f"""<mujoco>
    <option timestep=".0005" integrator="implicitfast" cone="elliptic" impratio="10"/>
    <default><geom friction=".3" solref=".004 1"/></default>
    <worldbody>{cena}
      <body pos="0 0 {BASE}"><joint name="ombro" {junta}/>
        <geom type="capsule" fromto="0 0 0 {L1} 0 0" size=".025" mass="1" contype="0" conaffinity="0"/>
        <body pos="{L1} 0 0"><joint name="cotovelo" {junta}/>
          <geom type="capsule" fromto="0 0 0 {L2} 0 0" size=".02" mass=".7" contype="0" conaffinity="0"/>
          <body pos="{L2} 0 0"><joint name="punho" {junta}/>
            <geom type="capsule" fromto="0 0 0 {PULSO - .05} 0 0" size=".015" mass=".3" contype="0" conaffinity="0"/>
            {ponta}<site name="ponta" pos="{PULSO} 0 0"/>
          </body></body></body>
    </worldbody>
    <actuator><motor joint="ombro"/><motor joint="cotovelo"/><motor joint="punho"/></actuator></mujoco>""")

def juntas(x, z):
    """Cinemática inversa com a ponta virada para baixo."""
    h = z + PULSO - BASE
    dobra = np.arccos(np.clip((x * x + h * h - L1 ** 2 - L2 ** 2) / (2 * L1 * L2), -1, 1))
    ombro = -np.arctan2(h, x) - np.arctan2(L2 * np.sin(dobra), L1 + L2 * np.cos(dobra))
    return np.array([ombro, dobra, np.pi / 2 - ombro - dobra])

class Braco:
    def __init__(self, cena, ponta, x, z):
        self.m = montar(cena, ponta)
        self.d = mj.MjData(self.m)
        self.d.qpos[:3] = juntas(x, z)
        mj.mj_forward(self.m, self.d)
        self.jp, self.jr = np.zeros((3, self.m.nv)), np.zeros((3, self.m.nv))

    def onde(self):
        """x, z e inclinação da ponta, a velocidade deles e o Jacobiano 3 x 3."""
        mj.mj_jacSite(self.m, self.d, self.jp, self.jr, 0)
        J = np.vstack([self.jp[0], self.jp[2], self.jr[1]])[:, :3]
        x, _, z = self.d.site_xpos[0]
        return np.array([x, z, self.d.qpos[:3].sum() - np.pi / 2]), J @ self.d.qvel[:3], J

    def massa(self, J):
        """Massa que a ponta aparenta em cada direção."""
        M = np.zeros((self.m.nv, self.m.nv))
        for linha, eixo in zip(M, np.eye(self.m.nv)):       # M é simétrica: linha ou coluna, tanto faz
            mj.mj_mulM(self.m, self.d, linha, eixo)
        return np.linalg.inv(J @ np.linalg.inv(M[:3, :3]) @ J.T)

    def mola(self, alvo, K, extra=(0, 0, 0), freio=None):
        """Torque que faz a ponta parecer presa ao alvo por molas K (N/m, N/m, N·m/rad), sem sensor de força."""
        p, v, J = self.onde()
        K = np.asarray(K, float)
        B = 2 * np.sqrt(np.asarray(freio or K, float) * np.diag(self.massa(J)))   # amortecimento crítico, direção por direção
        forca = K * (np.asarray(alvo) - p) - B * v + extra
        self.d.ctrl[:] = np.clip(J.T @ forca + self.d.qfrc_bias[:3], -TETO, TETO)     # qfrc_bias: peso e Coriolis
        mj.mj_step(self.m, self.d)

    def forca(self):
        """O sensor do punho: força do mundo sobre a ponta, em x e z."""
        total, f = np.zeros(2), np.zeros(6)
        for k in range(self.d.ncon):
            c = self.d.contact[k]
            mj.mj_contactForce(self.m, self.d, k, f)
            no_mundo = c.frame.reshape(3, 3).T @ f[:3]
            total += no_mundo[[0, 2]] * (1 if self.m.geom_bodyid[c.geom2] else -1)
        return total
```

E a mesa no lugar errado, de 1 cm abaixo a 1 cm acima. "Bem limpo" é a parte do caminho com força entre 2 e 10 N. Salve como `esfregar.py`:

```python
"""Esfregar 25 cm de mesa. O robô acha que ela está em z = 0. Ela não está."""
import numpy as np
from braco_mole import Braco

ESPONJA = """<body pos=".12 0 0"><joint type="slide" axis="1 0 0" stiffness="5000" damping="20" armature=".02"/>
             <geom type="sphere" size=".02" mass=".03"/></body>"""                                # 5 N amassam 1 mm
QUERO, TEMPO, H = 5.0, 3.0, 0.0005                          # força desejada (N), duração (s), passo (s)

def esfregar(modo, erro, gravar=None):
    mesa = f'<geom type="box" size=".5 .3 .05" pos=".5 0 {erro - 0.05}"/>'
    b = Braco(mesa, ESPONJA, 0.30, 0.04)
    aperto = lambda: max(0.0, -5000 * b.d.qpos[3])          # o sensor: quanto a mola da esponja encolheu
    forcas, soma = [], 0.0
    for k in range(int((TEMPO + 1) / H)):
        t = k * H
        x = 0.30 + 0.25 * np.clip((t - 1) / TEMPO, 0, 1)    # 1 s para descer, 3 s para esfregar
        desce = 0.04 * max(0, 1 - t / 0.8)
        if modo == "posição":
            b.mola([x, desce - 0.001, 0], [20000, 20000, 200])
        elif modo == "impedância":                          # alvo 2,5 cm abaixo: 200 N/m x 0,025 m = 5 N
            b.mola([x, desce - 0.025, 0], [3000, 200, 50])
        else:                                               # força em z, posição em x
            medida = aperto()
            if t > 0.8:
                soma = np.clip(soma + 20 * (QUERO - medida) * H, -20, 20)
            b.mola([x, desce, 0], [3000, 200 if t < 0.8 else 0, 50], extra=(0, -soma - (QUERO if t >= 0.8 else 0), 0), freio=[3000, 1000, 50])
        forcas.append(aperto())
        if gravar:
            gravar(k, b, forcas[-1])
    f = np.array(forcas)
    f = f[int(1 / H):]
    return f.max(), f.mean(), np.mean((f > 2) & (f < 10)), np.max(forcas)

if __name__ == "__main__":
    print("mesa fora do lugar    " + "".join(f"{e:+7d} mm        " for e in (-10, -5, 0, 5, 10)))
    for modo in ("posição", "impedância", "força"):
        r = [esfregar(modo, e / 1000) for e in (-10, -5, 0, 5, 10)]
        print(f"{modo:11} força média  " + "".join(f"{v[1]:7.1f} N         " for v in r))
        print(f"{'':11} bem limpo    " + "".join(f"{v[2]:7.0%}           " for v in r))
        print(f"{'':11} pico         " + "".join(f"{v[3]:7.1f} N         " for v in r))
```

```text
mesa fora do lugar        -10 mm             -5 mm             +0 mm             +5 mm            +10 mm        
posição     força média      0.0 N             0.0 N             3.8 N            23.4 N            42.6 N         
            bem limpo         0%                0%              100%                0%                0%           
            pico             0.0 N             0.0 N             3.9 N            23.4 N            42.6 N         
impedância  força média      2.1 N             3.1 N             4.1 N             5.1 N             6.0 N         
            bem limpo        80%              100%              100%              100%              100%           
            pico             4.3 N             4.4 N             4.5 N             5.4 N             6.4 N         
força       força média      5.3 N             5.3 N             5.2 N             5.0 N             5.0 N         
            bem limpo        96%               96%               97%               98%              100%           
            pico            26.1 N            25.2 N            23.0 N            20.6 N            17.6 N
```

<cena-3d nome="esfregar-a-mesa"></cena-3d>

**Posição** só limpa quando a mesa está exatamente no lugar. Os 24 e 44 N da conta apareceram: 23,4 e 42,6.

**Impedância** limpou tudo, menos um pedaço com a mesa 1 cm abaixo. Só que a força nunca é a que você pediu: com a mesa no lugar saíram 4,1 N, e não 5. Uns 0,2 N são da esponja, em fila com a mola. O resto é **atrito nas juntas**, que come a força no caminho e ninguém está medindo.

**Força** acertou 5 N em qualquer altura. E olhe a última linha: pico de 17 a 26 N. Antes de encostar não há força nenhuma para medir. O integral vai somando "falta, falta, falta", empurra mais e mais, e chega à mesa com pressa.

A receita que se usa na prática junta as duas: chegue com a mola, devagar, e só ligue a força **depois** de sentir o toque.

## O pino e o furo

Pino de 20 mm. Furo com meio milímetro de folga de cada lado. O robô errou o lugar por alguns milímetros, o que é normal para uma câmera.

```python
"""Um pino de 20 mm, um furo com 0,5 mm de folga de cada lado, e o robô errou o lugar do furo."""
import numpy as np
from braco_mole import Braco

MEIA, FOLGA, FURO, FUNDO, H = 0.010, 0.0005, 0.42, 0.030, 0.0005   # meia largura do pino, folga, x do furo, profundidade, passo

def cena():
    """Duas paredes e, na boca do furo, um chanfro de 3 mm a 45 graus."""
    partes, c = [], 0.003
    for lado in (-1, 1):
        borda = FURO + lado * (MEIA + FOLGA)
        partes.append(f'<geom type="box" size=".05 .05 {(FUNDO - c) / 2}" pos="{borda + lado * 0.05} 0 {-c - (FUNDO - c) / 2}"/>')
        partes.append(f'<geom type="box" size="{0.05 - c / 2} .05 {c / 2}" pos="{borda + lado * (0.05 + c / 2)} 0 {-c / 2}"/>')
        s = c / np.sqrt(2)
        partes.append(f'<geom type="box" size="{s} .05 {s}" pos="{borda + lado * c} 0 {-c}" euler="0 45 0"/>')
    return "".join(partes) + f'<geom type="box" size=".2 .05 .01" pos="{FURO} 0 {-FUNDO - 0.01}"/>'

PINO = f'<geom type="box" size=".025 .02 {MEIA}" pos=".115 0 0" mass=".1"/>'

def encaixar(modo, erro, gravar=None):
    """`erro`: quanto o robô se engana sobre o x do furo. Devolve se entrou e a maior força."""
    b = Braco(cena(), PINO, FURO + erro, 0.02)
    pico = 0.0
    for k in range(int(5 / H)):
        t = k * H
        z = max(0.02 - 0.02 * t, -FUNDO + 0.004)            # desce a 2 cm/s até quase o fundo
        x = FURO + erro
        if modo == "duro":
            K = [20000, 20000, 200]
        else:
            K = [400, 250, 5]                               # mole em tudo: empurra com uns 7 N quando trava
        if modo == "mole, procurando" and t > 1:
            x += 0.016 * min(1, (t - 1) / 2) * np.sin(2 * np.pi * t)
        b.mola([x, z, 0], K)
        f = np.linalg.norm(b.forca())
        pico = max(pico, f)
        if gravar:
            gravar(k, b, f)
    return b.onde()[0][1] < -0.02, pico

if __name__ == "__main__":
    erros = (0, 1, 2, 3, 4, 6, 8)
    print("erro no lugar do furo  " + "".join(f"{e:3d} mm        " for e in erros))
    for modo in ("duro", "mole", "mole, procurando"):
        print(f"{modo:18}" + "".join(f"  {'entrou' if ok else 'não   '}{f:4.0f} N" for ok, f in (encaixar(modo, e / 1000) for e in erros)))
```

```text
erro no lugar do furo    0 mm          1 mm          2 mm          3 mm          4 mm          6 mm          8 mm        
duro                entrou   0 N  entrou  29 N  entrou  72 N  entrou 144 N  entrou 160 N  entrou 221 N  entrou 224 N
mole                entrou   7 N  entrou   1 N  entrou  13 N  entrou  13 N  entrou  13 N  não     15 N  não     15 N
mole, procurando    entrou  14 N  entrou  15 N  entrou  15 N  entrou  15 N  entrou  23 N  entrou  19 N  entrou  40 N
```

<cena-3d nome="pino-no-furo"></cena-3d>

**O duro entra sempre.** Surpresa? Olhe a força. Com 8 mm de erro, 224 N: ele torce, escorrega e entra na marra, até o torque bater no limite de 40 N·m. No simulador, nada quebra. Na sua bancada, quebra o pino, a peça ou o redutor.

**O mole entra com 13 N**, até 4 mm. Quem faz o serviço é o **chanfro**, a boquinha inclinada de 3 mm. A rampa empurra o pino para o lado e o braço deixa. Chanfro com braço duro só faz força. Braço mole sem chanfro fica parado em cima.

**Com 6 mm**, o pino pousa no plano, fora da boca, e fica. Nada puxa ele para o furo: a mola está presa no lugar errado, onde o robô acha que o furo está. Aí entra a ideia mais humana do capítulo: **procurar**. Aperte de leve e vá sacudindo para os lados, cada vez mais, até cair. Você faz isso com a chave no escuro. Entrou em todos.

O preço de ser mole: no ar, a ponta parou uns 1 mm longe do alvo. A mola fraca não vence o atrito das juntas. Mole no contato, duro no caminho.

## Por que ele quica no aço?

Muito robô de fábrica não aceita torque. Só aceita posição. Com um sensor de força no punho, faça o contrário: meça a força e **ande** conforme ela. É a **admitância**:

$$
x_{\text{novo}}=x+g\,(F_{\text{quero}}-F_{\text{medida}})
$$

Encoste em algo de dureza $K_a$: a força é $F=K_a\,x$. Substitua e olhe o erro $e=F_{\text{quero}}-F$:

$$
e_{\text{novo}}=(1-g\,K_a)\,e
$$

O erro é multiplicado pelo mesmo número a cada ciclo. Se $gK_a$ passa de 2, o número fica menor que $-1$: o erro troca de sinal e **cresce**. O robô bate, recua, bate.

**Na mão.** $g=0{,}1$ mm/N. Na esponja, $gK_a=10^{-4}\times5000=0{,}5$: tranquilo. No aço, $10^{-4}\times200000=20$. Mesmo programa, mesmo robô.

O sensor ainda chega atrasado, e cada ciclo de atraso aperta o limite: 2, depois 1, depois 0,62.

```python
"""Robô que só aceita posição, com sensor de força: mede, compara e anda um pouquinho."""

def encostar(ganho, dureza, atraso, quero=5.0, ciclos=300):
    """ganho em m/N, dureza do que ele toca em N/m, atraso do sensor em ciclos. Devolve as forças medidas."""
    x, forcas = 0.0, [0.0] * (atraso + 1)
    for _ in range(ciclos):
        x += ganho * (quero - forcas[-1 - atraso])
        forcas.append(max(0.0, dureza * x))                 # a superfície empurra, mas não puxa
    return forcas[atraso + 1:]

if __name__ == "__main__":
    ganho = 1e-4                                            # 0,1 mm para cada newton que falta
    for nome, dureza in (("esponja", 5e3), ("borracha", 1.5e4), ("aço", 2e5)):
        for atraso in (0, 1, 2):
            f = encostar(ganho, dureza, atraso)
            fim = f[-100:]
            estado = "assentou" if max(fim) - min(fim) < 0.1 else f"quica, de {min(fim):.0f} a {max(fim):.0f} N"
            print(f"{nome:9} ganho x dureza = {ganho * dureza:4.1f}   atraso {atraso}   pico {max(f):6.1f} N   {estado}")
```

```text
esponja   ganho x dureza =  0.5   atraso 0   pico    5.0 N   assentou
esponja   ganho x dureza =  0.5   atraso 1   pico    6.2 N   assentou
esponja   ganho x dureza =  0.5   atraso 2   pico    8.8 N   assentou
borracha  ganho x dureza =  1.5   atraso 0   pico    7.5 N   assentou
borracha  ganho x dureza =  1.5   atraso 1   pico   15.0 N   quica, de 0 a 15 N
borracha  ganho x dureza =  1.5   atraso 2   pico   22.5 N   quica, de 0 a 21 N
aço       ganho x dureza = 20.0   atraso 0   pico  100.0 N   quica, de 0 a 85 N
aço       ganho x dureza = 20.0   atraso 1   pico  200.0 N   quica, de 0 a 200 N
aço       ganho x dureza = 20.0   atraso 2   pico  300.0 N   quica, de 0 a 300 N
```

<cena-3d nome="ganho-e-dureza"></cena-3d>

Três saídas, da mais barata para a mais cara: ponha algo macio na ponta, baixe o ganho, ou mande ler o sensor mais rápido. Uma borracha de dois reais resolve o que muito filtro não resolve.

## Impedância ou admitância?

| | Impedância | Admitância |
| --- | --- | --- |
| Mede | posição | força |
| Manda | torque | posição |
| Precisa de | motor que aceita torque e pouco atrito | sensor de força |
| Vai bem em | coisa dura | coisa mole e no ar |
| Sofre com | atrito nas juntas: erra a força | coisa dura: quica |
| Onde você acha | braços feitos para trabalhar com gente, [pernas](/pernas-avancado/impedancia/) | braço industrial com sensor no punho |

Repare que uma é boa onde a outra é ruim.

## E perto de gente?

Ser mole ajuda, mas menos do que parece. Numa batida, a mola do programa não teve tempo de reagir. Quem bate é a **massa**. Contra algo de dureza $K_a$, toda a energia do movimento vai para a mola:

$$
\tfrac12Mv^2=\tfrac12\frac{F^2}{K_a}\quad\Rightarrow\quad F=v\sqrt{M K_a}
$$

**Na mão.** Ponta que parece ter 1,25 kg, a 0,25 m/s, contra algo de 10.000 N/m: $0{,}25\sqrt{12500}=28$ N. No dobro da velocidade, 56 N. A 1 m/s, 112 N.

Na fórmula não tem $K$ do robô. O que baixa a batida é **ir devagar, ser leve e ter capa macia**. O que a impedância resolve é o depois: não continuar apertando a mão da pessoa contra a mesa.

:::caution[Isto não é um projeto de segurança]
Trabalhar perto de gente tem norma, a ISO 10218, que na edição de 2025 passou a incluir os limites de força por parte do corpo da ISO/TS 15066. É preciso análise de risco e **medir** a força na máquina de verdade. Conta de caderno e simulação não autorizam ninguém a pôr a mão ali.
:::

## Onde isso falha

- **Redutor com muito atrito.** Se você empurra a ponta e o braço não se mexe, a impedância só por torque não funciona. Precisa de sensor.
- **Mola negativa sem querer.** Atraso e filtro demais transformam o freio em empurrão. Suba a dureza aos poucos, com a mão no botão.
- **Peso errado.** O $\tau$ desconta o peso da ferramenta. Trocou a ferramenta e não avisou? 100 g são 1 N: um quinto do que você queria na mesa.
- **Sensor de força mede tudo.** Peso da garra, cabo puxando, temperatura. Zere antes de encostar, na mesma postura.
- **O nosso mundo é plano.** De verdade são seis direções, e o pino também emperra torto.

## Experimento

No `esfregar.py`, dê um calombo à mesa: some uma caixinha de 5 mm de altura no meio do caminho. Qual dos três modos passa por cima com menos pico? Preveja antes, com a conta da mola.

<details>

<summary>O que aconteceu aqui</summary>

A impedância. Pus uma caixinha de 4 cm de comprimento e medi o pico em cima dela:

| Modo | Pico |
|---|---|
| posição | 23,5 N |
| impedância | 7,6 N |
| força | 10,1 N |

Pela conta da mola, 5 mm a 200 N/m dão só 1 N a mais. O resto é a batida na quina. O controle de força também sofre com ela, porque precisa sentir antes de reagir.

</details>

## Treino rápido

1. Molas de 1.000 e 1.000 N/m em fila. Quanto dá?
2. $K=300$ N/m e você quer 6 N. Quanto o alvo entra na mesa?
3. A mesa subiu 1 cm nesse caso. Quanto a força muda?
4. $g=0{,}05$ mm/N e $K_a=20000$ N/m. Quanto vale $gK_a$? Assenta sem atraso?
5. E com um ciclo de atraso?
6. Abrir uma porta: em que direção você pede posição, e em qual pede força?

<details>
<summary>Respostas do treino</summary>

1. 500 N/m
2. $6/300=2$ cm
3. $300\times0{,}01=3$ N
4. $5\times10^{-5}\times20000=1$: assenta, em um ciclo só
5. Está bem no limite de 1: não assenta. Baixe o ganho
6. Posição ao longo do arco da maçaneta; força, perto de zero, na direção da dobradiça

</details>

## Exercícios

**1.** Ache o $K$ do robô para que um erro de 5 mm na mesa mude a força em no máximo 0,5 N. Onde fica o alvo para 5 N?

<details>
<summary>Resposta 1</summary>

$K\le0{,}5/0{,}005=100$ N/m. Alvo a $5/100=5$ cm dentro da mesa. Se a mesa sumir, a ponta desce esses 5 cm: mole demais também é um risco.

</details>

**2.** Com um ciclo de atraso, $x_{k+1}=x_k+g(F_q-K_ax_{k-1})$. Mostre que o limite é $gK_a=1$.

<details>
<summary>Resposta 2</summary>

O erro obedece a $z^2-z+gK_a=0$. O produto das raízes é $gK_a$. Quando elas são um par conjugado, as duas têm tamanho $\sqrt{gK_a}$, que passa de 1 exatamente em $gK_a=1$.

</details>

**3.** Rigidez $K_x=3000$ e $K_z=500$ N/m. Empurre com 5 N a 45°. Para onde a ponta vai?

<details>
<summary>Resposta 3</summary>

$3{,}54/3000=1{,}2$ mm na horizontal e $3{,}54/500=7{,}1$ mm na vertical. Direção: $\arctan(7{,}1/1{,}2)\approx81°$. Você empurrou na diagonal e ela foi quase reto para cima.

</details>

**4.** O pino está em cima do plano, apertado com 7 N, com atrito 0,3. A mola de lado tem 400 N/m. Quanto o alvo precisa se afastar para o pino andar?

<details>
<summary>Resposta 4</summary>

O atrito segura até $0{,}3\times7=2{,}1$ N. $2{,}1/400\approx5$ mm. Por isso a busca precisa sacudir bem mais que 5 mm: a nossa vai até 16.

</details>

**5.** Quanto o robô pode correr para uma batida ficar abaixo de 20 N, com $M=1{,}25$ kg e $K_a=10000$ N/m? E se uma capa baixar $K_a$ para 2.500?

<details>
<summary>Resposta 5</summary>

$v=F/\sqrt{MK_a}=20/111{,}8=0{,}18$ m/s. Com a capa, $20/55{,}9=0{,}36$ m/s: quatro vezes mais macio, o dobro da velocidade.

</details>

## Para ir mais fundo

- Neville Hogan, [Impedance Control: An Approach to Manipulation](https://ui.adsabs.harvard.edu/abs/1985ATJDS.107....1H/abstract), 1985, em três partes. É de onde vem o nome.
- Raibert e Craig, [Hybrid Position/Force Control of Manipulators](https://scispace.com/papers/hybrid-position-force-control-of-manipulators-3sgjq8y4h8), 1981.
- [Impedância e corpo inteiro](/pernas-avancado/impedancia/), a mesma mola com pés no chão e juntas sobrando.

**Próximo:** [11.11 · MoveIt: o braço que não bate na mesa](/visao/moveit/)
