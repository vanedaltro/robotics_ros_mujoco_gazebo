---
title: "4.2 · Monte um robô: graus de liberdade e a matriz"
description: "Um laboratório em 3D para montar um robô com elos e juntas. Ele mostra os graus de liberdade, a matriz de cada peça, a posição da ponta e o Jacobiano ao vivo."
---

Chega de olhar robô dos outros. Aqui você monta o seu: põe uma junta, escolhe o tipo, estica o elo, põe outra. O laboratório faz as contas enquanto você mexe.

E as contas são o assunto. **Cada junta com o seu elo é uma matriz. O robô inteiro é a multiplicação delas.** Só isso. Se você entender essa frase, entendeu a base de todo programa de robótica que existe.

**Antes de começar:** [elos e juntas](/bracos/elos-e-juntas/), [multiplicação de matrizes](/matematica/matrizes/) e [poses no plano](/robos-moveis/referenciais-no-plano/).

## Onde estou e para onde aponto

Para dizer tudo sobre uma peça no espaço, são precisas duas respostas: **onde** ela está e **para onde** ela aponta. As duas cabem em uma matriz 4×4:

$$
T=\begin{bmatrix}
\color{#ef5b5b}{x_x} & \color{#2ec4b6}{y_x} & \color{#5aa9e6}{z_x} & p_x\\
\color{#ef5b5b}{x_y} & \color{#2ec4b6}{y_y} & \color{#5aa9e6}{z_y} & p_y\\
\color{#ef5b5b}{x_z} & \color{#2ec4b6}{y_z} & \color{#5aa9e6}{z_z} & p_z\\
0 & 0 & 0 & 1
\end{bmatrix}
$$

Leia por **coluna**, sem medo:

- A 1ª coluna é para onde aponta a seta **x** da peça. A 2ª, a seta **y**. A 3ª, a seta **z**.
- A 4ª coluna é **onde** a peça está.
- A última linha é sempre 0, 0, 0, 1. Ela só existe para que girar e andar virem uma multiplicação só.

É a pose no plano, do capítulo dos referenciais, com uma dimensão a mais.

## Dois tijolos

O capítulo anterior terminou com dois ingredientes, girar e deslizar. Cada um tem a sua matriz. Girar $\theta$ em torno de z e andar $d$ em x:

$$
R_z(\theta)=\begin{bmatrix}\cos\theta&-\operatorname{sen}\theta&0&0\\\operatorname{sen}\theta&\cos\theta&0&0\\0&0&1&0\\0&0&0&1\end{bmatrix},\qquad
D_x(d)=\begin{bmatrix}1&0&0&d\\0&1&0&0\\0&0&1&0\\0&0&0&1\end{bmatrix}
$$

Uma **peça** do nosso robô é uma junta e o elo que vem depois dela. Primeiro a junta mexe, depois o elo leva até a próxima junta. Para uma rotativa em z com um elo ao longo de x: $R_z(\theta)\,D_x(L)$.

**Na mão.** Rotativa a 90° e elo de 0,30 m:

$$
R_z(90°)\,D_x(0{,}3)=\begin{bmatrix}0&-1&0&0\\1&0&0&0{,}3\\0&0&1&0\\0&0&0&1\end{bmatrix}
$$

A ponta foi parar em (0; 0,3; 0). E a seta x dela, primeira coluna, aponta para y. Faz sentido: o braço virou para o lado.

Agora **duas** peças: a primeira a 0° e a segunda a 90°, elos de 0,30. Multiplique:

$$
T=\underbrace{R_z(0)D_x(0{,}3)}_{\text{peça 1}}\;\underbrace{R_z(90°)D_x(0{,}3)}_{\text{peça 2}}\quad\Rightarrow\quad p=(0{,}3;\;0{,}3;\;0)
$$

Andou 0,3 para a frente, virou, andou 0,3 para o lado. A ordem é a da fila, da base para a ponta. Trocar a ordem dá outro robô.

## O laboratório

Ele abre com um braço de fábrica, de seis juntas. Troque o robô, toque em uma junta para editar ou monte o seu do zero:

<cena-3d nome="monte-um-robo"></cena-3d>

O que cada parte faz:

- **Montar.** Tipo e eixo da junta, direção e comprimento do elo. A junta que você está editando fica laranja.
- **Mexer.** Um controle para cada grau de liberdade. "Mostrar o alcance" sorteia 5000 posturas e marca onde a ponta caiu.
- **Medir.** Graus de liberdade, posição da ponta e a matriz que você escolher: a do robô inteiro, a de uma peça ou o Jacobiano.

### Sete experiências

1. **Confira a conta feita à mão.** Escolha o braço de 2 elos. Ele abre em 0° e 90°. A última coluna diz 0,30 e 0,30?
2. **Só deslizar.** Escolha o cartesiano e mexa em tudo. As três primeiras colunas mudam? Por quê?
3. **O alcance tem forma.** Mostre o alcance do cartesiano, uma caixa, e o do cilíndrico, um anel. É assim que se escolhe robô para uma mesa.
4. **Perca um grau sem perder uma junta.** No braço de 2 elos, estique: segundo ângulo em 0°. Os graus de liberdade continuam 2, mas a ponta passa de andar em 2 direções para andar em 1.
5. **Junta que não serve para nada.** Comece com uma rotativa em z, com o elo em z, e ponha outra igual. Dois graus de liberdade, e a ponta não sai do lugar.
6. **O braço de seis em uma postura ruim.** Escolha-o e leve a junta 5 para 0°. Os eixos das juntas 4 e 6 ficam alinhados, e uma repete a outra: de 6, sobram 5.
7. **Monte o seu próprio braço,** com o braço humano, e depois tente fazer o mesmo só com rotativas.

## O Jacobiano, sem susto

Mude a matriz para **Jacobiano**. Cada **coluna** responde a uma pergunta simples: *se só esta junta se mexer, bem devagar, para onde vai a ponta?*

- As três linhas de cima são a velocidade da ponta: x, y, z.
- As três de baixo são o giro.

Para uma prismática, a resposta é o próprio eixo: ela empurra a ponta naquela direção e não gira nada. Para uma rotativa, a ponta faz um círculo em volta do eixo, e quanto mais longe, mais rápida.

**Na mão,** no braço de 2 elos a 0° e 90°. A ponta está em (0,3; 0,3). Girando só a primeira junta, que está na origem, a ponta anda perpendicular ao raio: $(-0{,}3;\;0{,}3)$. Girando só a segunda, que está em (0,3; 0), o raio é $(0;\;0{,}3)$ e a ponta anda $(-0{,}3;\;0)$. Confira na tela.

O número "de 6" conta quantas dessas colunas são de fato diferentes. É o **posto** da matriz. Com o braço esticado, as duas colunas apontam para o mesmo lado, e uma vira cópia da outra. Essa postura se chama **singularidade**, e ganha um [capítulo só dela](/bracos/jacobiano/).

## Robôs clássicos em uma linha

Todo robô de fila cabe em uma linha de texto. O laboratório mostra a sua em "Receita". `Rz:x0.30` quer dizer: **R**otativa em **z**, com o elo seguindo em **x** por 0,30 m.

| Robô | Juntas | Bom para |
|---|---|---|
| cartesiano | P P P | impressora 3D, corte, carga pesada |
| cilíndrico | C P | tirar peça de máquina |
| SCARA | R R P R | pegar e pôr, rápido, sempre na vertical |
| braço de seis | R R R R R R | soldar, pintar, quase tudo |
| braço humano | S R R U | desviar do obstáculo sem largar a peça |

As letras: `F` fixa, `R` rotativa, `P` prismática, `H` parafuso, `C` cilíndrica, `U` universal, `E` plana e `S` esférica. Na universal e na plana, o eixo é o da haste e o da normal da mesa.

## O mesmo laboratório em Python

Copie a receita da tela e cole aqui. São os mesmos dois tijolos:

```python
import numpy as np

PASSO = 0.1                                          # m por volta do parafuso
EIXOS = "xyz"

def simples(tipo, e):
    """Desmonta a junta em movimentos: R gira, P anda, H gira e anda junto."""
    b, c = EIXOS[(EIXOS.index(e) + 1) % 3], EIXOS[(EIXOS.index(e) + 2) % 3]
    return {"F": [], "R": ["R" + e], "P": ["P" + e], "H": ["H" + e], "C": ["R" + e, "P" + e],
            "U": ["R" + b, "R" + c], "E": ["P" + b, "P" + c, "R" + e], "S": ["Rz", "Ry", "Rx"]}[tipo]

def ler(receita):
    pecas = []
    for item in receita.split():
        junta, elo = item.split(":")
        pecas.append((simples(junta[0], junta[1:] or "z"), elo[0], float(elo[1:])))
    return pecas

def anda(e, d):
    T = np.eye(4)
    T[EIXOS.index(e), 3] = d
    return T

def gira(e, a):
    T, i = np.eye(4), (EIXOS.index(e) + 1) % 3
    j = (i + 1) % 3
    T[i, i] = T[j, j] = np.cos(a)
    T[i, j], T[j, i] = -np.sin(a), np.sin(a)
    return T

def resolver(receita, q):
    """Matriz da ponta e Jacobiano. q em radianos e metros."""
    T, eixos, q = np.eye(4), [], iter(q)
    for movimentos, para, elo in ler(receita):
        for tipo, e in movimentos:
            eixos.append((tipo, T[:3, EIXOS.index(e)].copy(), T[:3, 3].copy()))
            v = next(q)
            if tipo in "RH":
                T = T @ gira(e, v)
            if tipo in "PH":
                T = T @ anda(e, v if tipo == "P" else PASSO * v / (2 * np.pi))
        T = T @ anda(para, elo)
    J = np.zeros((6, len(eixos)))
    for k, (tipo, z, o) in enumerate(eixos):
        if tipo == "P":
            J[:3, k] = z
        else:
            J[:3, k] = np.cross(z, T[:3, 3] - o) + (PASSO / (2 * np.pi) * z if tipo == "H" else 0)
            J[3:, k] = z
    return T, J

np.set_printoptions(precision=2, suppress=True)
dois = "Rz:x0.30 Rz:x0.30"
T, J = resolver(dois, np.radians([0, 90]))
print(T + 0.0)
print("ponta anda com cada junta:", (J[:2] + 0.0).T.tolist())
for graus in (90, 0):
    J = resolver(dois, np.radians([0, graus]))[1]
    print(f"cotovelo a {graus:2}°: {J.shape[1]} juntas, direções da ponta: {np.linalg.matrix_rank(J[:3], 1e-3)}")
```

```text
[[ 0.  -1.   0.   0.3]
 [ 1.   0.   0.   0.3]
 [ 0.   0.   1.   0. ]
 [ 0.   0.   0.   1. ]]
ponta anda com cada junta: [[-0.3, 0.3], [-0.3, 0.0]]
cotovelo a 90°: 2 juntas, direções da ponta: 2
cotovelo a  0°: 2 juntas, direções da ponta: 1
```

Bateu com a conta feita à mão. E com um robô complicado? Aí a mão não serve de juiz. Vamos pedir uma segunda opinião ao [MuJoCo](/robo-real/mujoco/): montar o **mesmo** robô lá, na mesma postura, e comparar a ponta e o Jacobiano.

```python
import mujoco

def para_mujoco(receita):
    """Uma peça vira um <body>. O elo desloca o corpo seguinte."""
    abre, fecha, onde = "", "", "0 0 0"
    for movimentos, para, elo in ler(receita):
        abre += f'<body pos="{onde}"><inertial pos="0 0 0" mass="1" diaginertia="1 1 1"/>'
        for tipo, e in movimentos:
            eixo = " ".join("1" if e == x else "0" for x in EIXOS)
            for junta in {"R": ["hinge"], "P": ["slide"], "H": ["slide", "hinge"]}[tipo]:
                abre += f'<joint type="{junta}" axis="{eixo}"/>'
        onde = " ".join(str(elo) if para == x else "0" for x in EIXOS)
        fecha += "</body>"
    return f'<mujoco><worldbody>{abre}<site name="ponta" pos="{onde}"/>{fecha}</worldbody></mujoco>'

def conferir(receita, q):
    modelo = mujoco.MjModel.from_xml_string(para_mujoco(receita))
    dados, tipos = mujoco.MjData(modelo), [m[0] for peca in ler(receita) for m in peca[0]]
    dados.qpos[:] = [v for t, a in zip(tipos, q) for v in ([PASSO * a / (2 * np.pi), a] if t == "H" else [a])]
    mujoco.mj_forward(modelo, dados)
    T, J = resolver(receita, q)
    jp, jr = np.zeros((3, modelo.nv)), np.zeros((3, modelo.nv))
    mujoco.mj_jacSite(modelo, dados, jp, jr, 0)
    Jm, k, colunas = np.vstack([jp, jr]), 0, []
    for t in tipos:                                  # o parafuso são duas juntas amarradas
        if t == "H":
            colunas.append(PASSO / (2 * np.pi) * Jm[:, k] + Jm[:, k + 1])
            k += 2
        else:
            colunas.append(Jm[:, k])
            k += 1
    erro_T = max(abs(T[:3, 3] - dados.site_xpos[0]).max(), abs(T[:3, :3].ravel() - dados.site_xmat[0]).max())
    return len(tipos), np.linalg.matrix_rank(J, 1e-3), erro_T, abs(J - np.array(colunas).T).max()

robos = {
    "braço de seis": "Rz:z0.35 Ry:z0.30 Ry:x0.25 Rx:x0.10 Ry:x0.08 Rx:x0.05",
    "SCARA": "F:z0.40 Rz:x0.30 Rz:x0.25 Pz:z-0.15 Rz:z-0.05",
    "braço humano": "F:z0.75 S:z-0.30 Ry:z-0.26 Rz:z-0.02 Uz:z-0.10",
    "uma de cada": "Hz:z0.20 Cx:x0.20 Uz:z0.10 Ez:y0.10",
}
sorte = np.random.default_rng(0)
print("robô            livres   posto   erro da matriz   erro do Jacobiano")
for nome, receita in robos.items():
    n = sum(len(m) for m, _, _ in ler(receita))
    livres, posto, erro_T, erro_J = conferir(receita, sorte.uniform(-1, 1, n))
    print(f"{nome:15} {livres:6} {posto:7} {erro_T:16.0e} {erro_J:19.0e}")
```

```text
robô            livres   posto   erro da matriz   erro do Jacobiano
braço de seis        6       6            4e-16               2e-16
SCARA                4       4            4e-16               6e-17
braço humano         7       6            5e-16               4e-16
uma de cada          8       6            2e-16               2e-16
```

Diferenças de arredondamento. Dois programas escritos de jeitos diferentes, o mesmo robô.

Olhe a coluna do posto. O braço humano tem 7 livres e posto 6: um sobra, como você sentiu com a palma na mesa. O SCARA tem 4 e 4: ele nunca inclina a ferramenta, e por isso é tão bom em pôr peça na mesa e inútil para pintar um carro.

## Da receita para o robô de verdade

A receita guarda **forma**, e só. Para simular ou ligar, falta:

- **massa e inércia** de cada elo;
- **limites** de curso, velocidade e torque de cada junta;
- **desenho** e **colisão**.

É o que um arquivo [URDF](/robo-real/urdf/) guarda. A estrutura é a mesma que você montou: uma lista de elos, uma lista de juntas, cada junta com um pai, um filho e um eixo.

Você também vai encontrar a convenção de [Denavit–Hartenberg](/bracos/denavit-hartenberg/), que descreve cada peça com quatro números, sempre girando em z. É a mesma multiplicação, com regras mais rígidas para escolher os eixos.

## Onde isso falha

- **O laboratório só faz fila.** Laços fechados, como o de quatro barras, pedem uma equação a mais.
- **Os elos se atravessam.** Ninguém confere colisão aqui.
- **O alcance sorteado engana um pouco.** Ele acumula pontos em alguns lugares por causa do sorteio, e não porque o robô prefira aquele canto. E usa ±180° em toda junta, que um robô de verdade não tem.
- **A orientação tem armadilhas.** A esférica, feita de três giros em fila, também tem uma postura ruim, com o giro do meio em 90°. É a trava de cardã, explicada em [rotações em 3D](/bracos/rotacoes-3d/).
- **Saber onde a ponta está não diz como chegar lá.** O caminho de volta, da ponta para os ângulos, é a [cinemática inversa](/bracos/cinematica-inversa/).

## Treino rápido

**1.** Em $T$, onde está escrita a posição da ponta?

<details>

<summary>Resposta 1</summary>

Nos três primeiros números da última coluna.

</details>

**2.** A terceira coluna de $T$ é (1, 0, 0, 0). O que isso diz?

<details>

<summary>Resposta 2</summary>

A seta z da ponta aponta para o x da base.

</details>

**3.** Escreva a receita de uma gaveta em y, com um elo de 0,20 m em x.

<details>

<summary>Resposta 3</summary>

`Py:x0.20`

</details>

**4.** Qual é a coluna do Jacobiano de uma prismática que aponta para o z da base?

<details>

<summary>Resposta 4</summary>

(0, 0, 1, 0, 0, 0): empurra para cima e não gira.

</details>

**5.** Um robô tem 8 graus de liberdade. Qual é o maior posto possível?

<details>

<summary>Resposta 5</summary>

6. A ponta só tem seis jeitos de se mexer. Sobram pelo menos dois.

</details>

## Exercícios

**1.** Multiplique à mão, na outra ordem: $D_x(0{,}3)\,R_z(90°)$. Onde fica a ponta? Que robô é esse?

<details>

<summary>Resposta 1</summary>

A ponta fica em (0,3; 0; 0), virada para y. É um elo fixo com uma junta na ponta: ela gira a ferramenta e não tira a ponta do lugar.

</details>

**2.** Monte no laboratório `Rz:z0.30 Ry:x0.30 Ry:x0.30`. Com todos os ângulos em 0°, em quantas direções a ponta anda? Mude um ângulo só para chegar a três.

<details>

<summary>Resposta 2</summary>

Em duas: y, pela base, e z, pelas outras duas, que se repetem. Está esticado. Dobre o cotovelo, a junta 3, e ela passa a andar em três.

</details>

**3.** Um SCARA precisa também inclinar a ferramenta. Qual junta você acrescenta? Confira o posto.

<details>

<summary>Resposta 3</summary>

Uma rotativa em x ou y na ponta. O posto sobe para 5.

</details>

**4.** Troque a receita do programa pela do robô que você montou. A matriz do Python é igual à da tela, na mesma postura?

<details>

<summary>Resposta 4</summary>

Tem de ser, com duas casas. Se não for, confira se os giros foram em radianos e os deslizes em metros.

</details>

**Próximo:** [4.3 · Dois elos, uma ponta: cinemática direta](/bracos/braco-de-dois-elos/)
