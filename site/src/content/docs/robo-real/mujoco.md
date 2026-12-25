---
title: "7.1 · MuJoCo: construir e testar um robô"
description: "Até aqui você escreveu a física na mão: massa, mola, uma roda que nunca escorrega. Aí aparece um robô com duas rodas, dois apoios, chão e atrito, tudo encostando em…"
---

Até aqui você escreveu a física na mão: massa, mola, uma roda que nunca escorrega. Aí aparece um robô com duas rodas, dois apoios, chão e atrito, tudo encostando em tudo. Escrever essas equações dá, mas a tarde vai embora.

E se a gente descrevesse só as peças e deixasse o computador montar as equações? É o que o MuJoCo faz. O perigo é acreditar em tudo que ele mostra. Por isso cada modelo deste capítulo vem com uma conta à mão para conferir.

**Antes de começar:** ambiente pronto em [Preparar o ambiente](/apendices/ambiente/), passo de tempo em [Simulação numérica](/fisica/simulacao-numerica/) e, para o terceiro modelo, [LQR: escolher ganhos por custo](/controle/lqr/).

![Quatro cenas do MuJoCo: caixa em trilho, base diferencial, haste sobre base móvel e quadricóptero](/midia/mujoco-quatro-modelos.png)

*Os quatro modelos deste capítulo. As cores, o céu e o piso quadriculado são enfeite desta figura; a física é a dos códigos abaixo.*

## Como o MuJoCo enxerga um robô

O robô é um texto em **MJCF**, um XML próprio. As peças que mais aparecem:

| Elemento | O que é | Exemplo |
| --- | --- | --- |
| `body` | uma peça rígida; pode ter outras dentro | chassi, roda |
| `joint` | como a peça se move em relação à de fora | `hinge` gira, `slide` desliza |
| `freejoint` | solta no espaço, sem trilho nem eixo | o chassi de um robô móvel |
| `geom` | a forma: dá massa e contato | caixa, cilindro, plano |
| `site` | um ponto marcado, sem massa | onde o rotor empurra |
| `actuator` | por onde o seu programa age | motor de torque, servo de velocidade |

Um corpo sem junta fica soldado ao pai. Corpo dentro de corpo é corrente: mova o de fora e os de dentro vão junto.

Depois de ler o texto, a biblioteca entrega dois objetos. O `m` (modelo) guarda o que não muda: massas, tamanhos, passo de tempo. O `d` (dados) guarda o que muda: posições `qpos`, velocidades `qvel`, comandos `ctrl` e o relógio. A função `mj_forward` calcula forças e acelerações do instante; `mj_step` avança um passo.

:::caution

No XML, ângulos são em **graus** por padrão. Dentro de `m` e `d`, tudo está em **radianos**. É a pegadinha mais popular da casa.

:::

## Preparação

Instale com `pip install mujoco numpy scipy matplotlib`. Rode este bloco antes dos outros. Nada aqui abre janela: tudo funciona até num servidor sem tela.

```python
import numpy as np
import mujoco as mj
import matplotlib.pyplot as plt

def modelo(corpos, atuadores):
    xml = f"""<mujoco>
    <option timestep=".001" gravity="0 0 -9.81"/>
    <worldbody>{corpos}</worldbody>
    <actuator>{atuadores}</actuator></mujoco>"""
    m = mj.MjModel.from_xml_string(xml)
    d = mj.MjData(m)
    mj.mj_forward(m,d)
    return m,d

def simular(m,d,segundos):
    dados = []
    for _ in range(round(segundos/m.opt.timestep)):
        mj.mj_step(m,d)
        dados.append(np.r_[d.time,d.qpos,d.qvel])
    return np.array(dados).T

print(mj.__version__)
```

Os resultados desta página são da versão **3.3.7**. Em outra versão, espere diferenças pequenas, principalmente onde há contato.

## 1 · Massa, mola e amortecedor

Comece pelo que você sabe resolver. Uma massa de 2 kg desliza num trilho, com mola $k = 10$ N/m e amortecedor $b = 4$ N·s/m. O motor empurra com 2 N.

**Preveja:** onde ela para? Onde a mola empata com o motor: $x = 2/10 = 0{,}2$ m. A solução completa, partindo do repouso, é

$$
x(t) = 0{,}2\left[1 - e^{-t}\left(\cos 2t + \tfrac12\operatorname{sen}2t\right)\right]
$$

```python
m,d = modelo("""
<body>
  <joint name="x" type="slide" axis="1 0 0" damping="4" stiffness="10"/>
  <geom type="box" size=".1 .1 .1" mass="2"/>
</body>""", '<motor joint="x"/>')
d.ctrl[0] = 2
t,x,v = simular(m,d,6)
exato = .2*(1-np.exp(-t)*(np.cos(2*t)+.5*np.sin(2*t)))
print(x[-1],np.max(abs(x-exato)))
assert max(abs(x-exato)) < .001
plt.plot(t,x,label="MuJoCo")
plt.plot(t,exato,"--",label="Analítico")
plt.xlabel("Tempo (s)")
plt.ylabel("Posição (m)")
plt.legend()
plt.show()
```

```text
0.199714677391289 7.888552954588707e-05
```

O maior erro foi de 0,079 mm. Troque o passo por 0,5 ms na preparação: ele cai para 0,039 mm, a metade. Erro que diminui junto com o passo é bom sinal, porque vem do integrador, e não do modelo.

Tire a mola (`stiffness`) e a massa tende à velocidade em que o amortecedor empata com o motor, $F/b = 2/4 = 0{,}5$ m/s. Na simulação, depois de 6 s, deu 0,499997.

## 2 · Base diferencial, agora com chão

Duas rodas de 10 cm de raio, a 40 cm uma da outra, e duas esferinhas lisas de apoio. O atuador `velocity` aplica torque proporcional ao erro de velocidade: é um P, daqueles do [capítulo sobre malhas](/controle/malha-de-controle/), que vem dentro do simulador.

Pedindo 7 rad/s na direita e 3 na esquerda, a [cinemática da base diferencial](/robos-moveis/base-diferencial/) prevê $v = 0{,}1\,(7+3)/2 = 0{,}5$ m/s e $\omega = 0{,}1\,(7-3)/0{,}4 = 1$ rad/s. Em $\pi/2$ s, um quarto de círculo: (0,5; 0,5) m.

```python
def roda(nome,y):
    return f"""<body pos="0 {y} 0">
    <joint name="{nome}" type="hinge" axis="0 1 0"/>
    <geom type="cylinder" size=".1 .02" euler="90 0 0" mass=".25"/>
    </body>"""

m,d = modelo(f"""
<geom type="plane" size="3 3 .1"/>
<body pos="0 0 .1">
  <freejoint/>
  <geom type="box" size=".17 .15 .035" mass="3"/>
  {roda("direita",-.2)}
  {roda("esquerda",.2)}
  <geom type="sphere" pos="-.14 0 -.08" size=".02" mass=".02" condim="1" priority="1"/>
  <geom type="sphere" pos=".14 0 -.08" size=".02" mass=".02" condim="1" priority="1"/>
</body>""","""
<velocity joint="direita" kv="1"/>
<velocity joint="esquerda" kv="1"/>""")
d.ctrl[:] = [7,3]
t,x,y,*resto = simular(m,d,np.pi/2)
print(x[-1],y[-1],d.ncon)
assert x[-1] > .3 and y[-1] > .3
plt.plot(x,y,label="Com contato")
plt.plot(.5*np.sin(t),.5*(1-np.cos(t)),"--",label="Ideal")
plt.axis("equal")
plt.xlabel("x (m)")
plt.ylabel("y (m)")
plt.legend()
plt.show()
```

```text
0.5367388755622473 0.4447432184202476 6
```

![A base diferencial simulada descreve um arco sobre o piso quadriculado](/midia/mujoco-base-diferencial.gif)

O robô parou em (0,537; 0,445) m, a uns 6,6 cm do ideal. O número 6 é a quantidade de pontos de contato. No XML, `condim="1"` faz a esfera empurrar só na vertical, sem atrito, e `priority="1"` faz valer a regra dela no contato com o chão.

**De quem é a culpa dos 6,6 cm?** Parte é da largada, porque o robô sai do repouso. Parte é do contato. Dá para separar: integre a cinemática com as velocidades **medidas** das rodas, `d.qvel[-2:]`, e compare com a pose real. O ensaio abaixo faz isso e troca também o atrito do chão e das rodas (atributo `friction` nos dois):

```text
atrito 1    robô (0.537, 0.445)  pelas rodas (0.523, 0.479)  diferença 37 mm
atrito 0.3  robô (0.533, 0.399)  pelas rodas (0.504, 0.490)  diferença 96 mm
atrito 0.1  robô (0.536, 0.244)  pelas rodas (0.498, 0.493)  diferença 252 mm
atrito 0.03 robô (0.319, 0.004)  pelas rodas (0.497, 0.496)  diferença 523 mm
```

As rodas contam sempre a mesma história bonita. O robô é que vai deixando de acreditar nela.

Os quatro pisos, gravados do MuJoCo. O robô transparente é a versão das rodas:

<cena-3d nome="roda-nao-ve-o-chao"></cena-3d>

## 3 · Haste telescópica que se equilibra

Uma base de 3 kg desliza num trilho, uma haste leve gira em cima dela e uma ponta de 2 kg sobe e desce pela haste. É o carrinho de [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) com um motor a mais. Aqui a base está presa ao trilho, então perder o chão não é uma possibilidade.

Os estados são $[s,\ \theta,\ \Delta L,\ v,\ \omega,\ \Delta\dot L]$ e o comprimento é $0{,}5 + \Delta L$ m. Para segurar a ponta parada, o motor da haste precisa de $2 \times 9{,}81 = 19{,}62$ N.

A novidade é `mjd_transitionFD`: o MuJoCo cutuca cada estado e cada comando e devolve as matrizes $A$ e $B$ de **um passo** de simulação. Em tempo discreto, a regra da estabilidade muda: o modo cresce se o autovalor tem módulo **maior que 1**.

```python
m,d = modelo("""
<body pos="0 0 .1">
  <joint name="base" type="slide" axis="1 0 0"/>
  <geom type="box" size=".15 .1 .05" mass="3"/>
  <body>
    <joint name="angulo" type="hinge" axis="0 1 0"/>
    <geom type="capsule" fromto="0 0 0 0 0 .4" size=".01" mass=".01"/>
    <body pos="0 0 .5">
      <joint name="extensao" type="slide" axis="0 0 1"/>
      <geom type="sphere" size=".05" mass="2"/>
    </body>
  </body>
</body>""","""
<motor joint="base"/>
<motor joint="extensao"/>""")
d.ctrl[:] = [0,2*9.81]
mj.mj_forward(m,d)
assert np.linalg.norm(d.qacc)<1e-8
A = np.zeros((6,6))
B = np.zeros((6,2))
mj.mjd_transitionFD(m,d,1e-6,True,A,B,None,None)
print(np.linalg.eigvals(A))
from scipy.linalg import solve_discrete_are
Q = np.diag([10,80,120,2,3,5])
R = np.eye(2)
P = solve_discrete_are(A,B,Q,R)
K = np.linalg.solve(R+B.T@P@B,B.T@P@A)
assert max(abs(np.linalg.eigvals(A-B@K)))<1
d.qpos[1] = np.deg2rad(3)
ang = []
for i in range(8000):
    d.ctrl[:] = [0,19.62]-K@np.r_[d.qpos,d.qvel]
    mj.mj_step(m,d)
    ang.append(np.rad2deg(d.qpos[1]))
print(ang[-1])
assert abs(ang[-1])<.1
plt.plot(np.arange(len(ang))*.001,ang)
plt.xlabel("Tempo (s)")
plt.ylabel("Inclinação (graus)")
plt.show()
```

```text
[1.         1.         0.99431247 1.00572006 1.         1.        ]
0.00723817437255559
```

O polo instável é 1,00572 por passo. Dá para conferir com o capítulo dos polos: lá o polo era 5,72 s⁻¹, e $e^{5{,}72 \times 0{,}001} = 1{,}00574$. A pequena diferença vem da massa da haste e da inércia da esfera, que aqui existem. Com o controle ligado, os 3° viram 0,007° em 8 s.

Para equilibrar com a ponta a 52 cm, subtraia 0,02 da terceira coordenada antes de multiplicar por $K$.

## 4 · Quadricóptero

Cada `site` marca onde um rotor empurra. O `gear` tem seis números: três para a direção da força e três para o torque de reação por newton de empuxo. A massa é 1,2 kg, então cada rotor sustenta $1{,}2 \times 9{,}81/4 = 2{,}943$ N.

```python
m,d = modelo("""
<body pos="0 0 1">
  <freejoint/>
  <inertial pos="0 0 0" mass="1.2" diaginertia=".02 .02 .04"/>
  <geom type="box" size=".2 .02 .01"/>
  <geom type="box" size=".02 .2 .01"/>
  <site name="frente" pos=".2 0 0"/>
  <site name="esquerda" pos="0 .2 0"/>
  <site name="tras" pos="-.2 0 0"/>
  <site name="direita" pos="0 -.2 0"/>
</body>""","""
<motor site="frente" gear="0 0 1 0 0 .015"/>
<motor site="esquerda" gear="0 0 1 0 0 -.015"/>
<motor site="tras" gear="0 0 1 0 0 .015"/>
<motor site="direita" gear="0 0 1 0 0 -.015"/>""")
d.ctrl[:] = 1.2*9.81/4
simular(m,d,2)
print(m.nq,m.nv,d.qpos.round(6))
assert np.allclose(d.qpos[:3],[0,0,1])
d.ctrl[:] += np.array([0,.25,0,-.25])
mj.mj_forward(m,d)
print(d.qacc.round(6))
assert np.isclose(d.qacc[3],5.)
A = np.zeros((12,12))
B = np.zeros((12,4))
d.ctrl[:] = 2.943
mj.mj_forward(m,d)
mj.mjd_transitionFD(m,d,1e-6,True,A,B,None,None)
print((B[9:,:]/m.opt.timestep).round(3))
```

Em dois segundos o drone fica cravado em 1 m. Depois, 0,25 N passam da direita para a esquerda. O torque é $2 \times 0{,}25 \times 0{,}2 = 0{,}1$ N·m e, com inércia 0,02 kg·m², a aceleração de rolagem é 5 rad/s², a quarta posição de `qacc`. O último bloco impresso é o efeito de cada rotor nas acelerações de giro:

```text
[[  0.     10.      0.    -10.   ]
 [-10.      0.     10.      0.   ]
 [  0.375  -0.375   0.375  -0.375]]
```

Uma curiosidade que derruba muita gente: `m.nq` é 7 e `m.nv` é 6. Um corpo solto guarda a orientação em quatro números, um [quatérnio](/bracos/quaternios/) na ordem w, x, y, z, mas gira com três velocidades. Por isso a linearização tem 12 estados, e não 13: posição, rotação, velocidade linear e angular, nessa ordem. Se for comparar com as matrizes de [Controle em torno do pairado](/voo/controle-do-pairado/), alinhe a ordem dos estados e a versão (discreta ou contínua) antes de achar um erro.

## Ver em 3D

Número convence, mas ver o robô tombar ensina mais rápido. Ponha este trecho num script seu, logo depois de criar o modelo e definir `d.ctrl`. No macOS, rode o script com `mjpython` em vez de `python`. Este bloco precisa de tela e é o único da página que ainda não foi executado.

```python
import time
import mujoco.viewer
with mujoco.viewer.launch_passive(m,d) as janela:
    while janela.is_running():
        inicio = time.perf_counter()
        for _ in range(10):
            mj.mj_step(m,d)
        janela.sync()
        time.sleep(max(0,10*m.opt.timestep-(time.perf_counter()-inicio)))
```

Ele mantém o comando constante. Para ver a haste se equilibrando, recalcule `d.ctrl` dentro do laço, com a mesma lei do modelo 3.

## Dos modelos pequenos aos robôs completos

Extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip), abra um terminal na pasta **Robotica** e use um ambiente virtual com Python 3.12:

```sh
python -m pip install -r requirements.txt
python ensaios.py
python graficos.py
```

O primeiro programa gera os modelos em XML e o arquivo **series.npz** com os resultados. O segundo gera cinco gráficos. O pacote pede MuJoCo 4.2.0; os dois programas também rodaram sem erro com a 3.3.7.

| Experimento | Fonte | O que verificar |
| --- | --- | --- |
| [Base diferencial](/controle/seguir-uma-curva/) | base.xml | Compare a pose dos encoders com a posição da base em dois pisos. |
| [Pernas e rodas](/projetos/projeto-duas-pernas/) | pernas.xml | Registre a altura, a arfagem e o deslocamento após o empurrão. |
| [Quadricóptero](/voo/drone-com-mpc/) | quad.xml | Compare dois tempos de resposta dos motores sob a mesma rajada. |
| [Manipulador 6R](/bracos/projeto-manipulador/) | braco.xml e braco\_barreira.xml | Localize o contato e compare o torque com o limite de atuação. |
| [Motor 2D em Python](/projetos/projeto-motor-de-fisica/) | contatos.py | Varie o número de iterações e confira o erro da barra. |

O XML descreve a planta. Quem lê sensor e aplica força é o código em Python. Abrir só o XML no visualizador mostra um robô sem cérebro: ele cai, e a culpa não é do controlador.

Para conhecer um modelo que você não escreveu, conte as coordenadas dele:

```python
import mujoco as mj
for nome in ["base","pernas","quad","braco","braco_barreira"]:
    m=mj.MjModel.from_xml_path(nome+".xml")
    print(nome,m.nq,m.nv,m.nu,m.nsensordata)
```

```text
base 9 8 2 2
pernas 13 12 6 3
quad 7 6 0 13
braco 6 6 6 0
braco_barreira 6 6 6 0
```

São posições, velocidades, entradas e leituras de sensor. O quadricóptero tem **zero** entradas. O programa calcula os rotores fora do MJCF e escreve força e momento direto em `xfrc_applied`, nos eixos do mundo. O braço usa `ctrl` e a matriz de massa. Saber por onde o comando entra poupa horas de "por que ele não se mexe?".

Para testar uma hipótese, mude uma coisa por vez. A função **montar** recria os XML a cada execução, então altere o gerador em **veiculos.py** ou salve o seu XML com outro nome.

## Lista de conferência para um modelo novo

1. **Parado, fica parado?** No equilíbrio, a norma de `d.qacc` tem que ser quase zero. Foi o primeiro `assert` da haste.
2. **A massa total está certa?** Some `m.body_mass` e compare com a balança.
3. **O sinal do motor está certo?** Comando positivo, um passo, confira o lado.
4. **Passo pela metade muda o resultado?** Se muda muito, o passo está grande.
5. **Um caso com conta à mão bate?** Sempre existe um, nem que seja a queda livre.

## Onde isso falha

O contato do MuJoCo é levemente macio: as peças afundam um pouquinho uma na outra e a força vem disso. É o que o deixa rápido, e também o que faz um impacto real não sair igual. Atrito, folga e atraso de motor só existem se você os puser no modelo. Passar em todos os testes acima significa que a simulação concorda com a sua conta, e não que o robô vai concordar. Essa ponte está em [Da simulação à bancada](/robo-real/identificar-e-validar/).

**Para consultar:** [Python e visualizador](https://mujoco.readthedocs.io/en/stable/python.html) · [Elementos MJCF](https://mujoco.readthedocs.io/en/stable/XMLreference.html) · [Funções da API](https://mujoco.readthedocs.io/en/stable/APIreference/APIfunctions.html)

## Treino rápido

1. O XML diz `euler="90 0 0"`. São graus ou radianos?
2. Uma mola de 10 N/m é empurrada com 2 N. Onde ela para?
3. As duas rodas de 10 cm giram a 5 rad/s. Qual a velocidade da base?
4. Você reduz o passo à metade e o resultado muda muito. O que isso diz?
5. Um corpo solto tem `nq` = 7 e `nv` = 6. Por quê?

<details>

<summary>Respostas do treino</summary>

1. Graus. Dentro de `m` e `d`, radianos.
2. Em 0,2 m.
3. 0,5 m/s, em linha reta.
4. O passo está grande demais.
5. A orientação usa quatro números, mas só há três velocidades de giro.

</details>

## Exercícios

**1.** No modelo 1, qual força leva a massa a parar em 0,35 m? Confira.

<details>

<summary>Resposta 1</summary>

$F = kx = 10 \times 0{,}35 = 3{,}5$ N. Com `d.ctrl[0] = 3.5`, a posição final fica perto de 0,3495 m em 6 s, com a mesma fração de erro do ensaio original.

</details>

**2.** Na base diferencial, quais comandos fazem o robô girar no lugar a 1 rad/s? O que você espera ver de diferente em relação ao cálculo?

<details>

<summary>Resposta 2</summary>

$\omega = 0{,}1(\omega_D - \omega_E)/0{,}4 = 1$ com $\omega_D = -\omega_E$ dá 2 e −2 rad/s. O giro real fica um pouco menor: há a largada, e a roda tem largura, então parte do contato raspa ao girar.

</details>

**3.** Na haste, comente a linha do `ctrl` dentro do laço. Em quanto tempo os 3° viram 30°, pela conta do polo?

<details>

<summary>Resposta 3</summary>

Solta do repouso, o desvio cresce como $\cosh(5{,}72\,t)$. Para multiplicar por 10, $\cosh(5{,}72\,t) = 10$, ou $5{,}72\,t = 2{,}99$, então $t \approx 0{,}52$ s. A simulação completa dá um valor próximo, com a diferença do ângulo que deixou de ser pequeno.

</details>

**4.** No drone, quanto empuxo a mais em cada rotor faz ele subir a 1 m/s²?

<details>

<summary>Resposta 4</summary>

$1{,}2 \times 1/4 = 0{,}3$ N por rotor, ou seja, 3,243 N em cada um. Confira com `mj_forward`: `d.qacc[2]` deve dar 1.

</details>

**Próximo:** [7.2 · Conheça o R180](/r180/conheca-o-r180/)
