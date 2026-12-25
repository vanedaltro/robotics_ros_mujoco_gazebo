---
title: "9.4 · Gente andando: desviar do que se mexe"
description: "O robô desvia da caixa parada e bate na pessoa que cruza na frente. Ele viu a pessoa o tempo todo. Só não imaginou onde ela ia estar."
---

O robô do [capítulo anterior](/robo-real/nav2/) desvia de caixa. Agora põe uma pessoa atravessando a sala, olhando para o celular. Ele bate nela.

E o pior: ele **viu** a pessoa o tempo todo. O laser funcionou, o mapa estava certo. Só que ela estava fora do caminho, então estava tudo bem. Até não estar.

Hoje o robô vai parar de olhar uma foto e começar a ver um filme.

**Antes de começar:** [Nav2](/robo-real/nav2/), [filtro de Kalman](/estimacao/kalman/) e [base diferencial](/robos-moveis/base-diferencial/).

:::note[O que foi executado]
Tudo aqui é simulação em Python, com a pessoa como um círculo que não desvia de ninguém. Nada disso foi testado dentro do Nav2, nem com gente de verdade. Os dois programas estão em [gente-andando.zip](/midia/gente-andando.zip).
:::

## A foto e o filme

O robô escolhe a velocidade a cada 0,1 s. Ele testa 105 opções, imagina 3 segundos de cada uma e dá uma nota. A diferença entre bater e não bater está em **uma linha**: onde ele acha que a pessoa vai estar enquanto ele imagina.

- **Foto:** ela fica parada onde está agora.
- **Filme:** ela segue na velocidade em que vem vindo.

<cena-3d nome="foto-ou-filme"></cena-3d>

A cena repete a mesma travessia, gravada do programa, com três robôs diferentes. O terceiro é assunto para daqui a pouco.

## Quanto tempo falta para bater?

Pense só na diferença entre os dois. Se $\mathbf p$ vai do robô até a pessoa e $\mathbf u=\mathbf v_{\text{robô}}-\mathbf v_{\text{pessoa}}$ é a velocidade de um em relação ao outro, a distância daqui a $t$ segundos é

$$
\lVert\mathbf p-\mathbf u\,t\rVert .
$$

Eles encostam quando ela vale $R$, a soma dos dois raios.

**Na mão.** O robô está em $(0,0)$, a 1 m/s para a direita. A pessoa está em $(4,4)$, descendo a 1 m/s. Os raios somam 0,54 m. Então $\mathbf u=(1,0)-(0,-1)=(1,1)$ e

$$
\lVert(4-t,\ 4-t)\rVert=\sqrt2\,(4-t)=0{,}54\ \Rightarrow\ t=4-0{,}38=3{,}62\ \text{s}.
$$

E se o robô só tirar um pouco o pé, para 0,8 m/s? Agora $\mathbf u=(0{,}8;\ 1)$. A menor distância entre os centros é o produto vetorial dividido pelo tamanho de $\mathbf u$:

$$
\frac{|4\cdot1-4\cdot0{,}8|}{\sqrt{0{,}8^2+1^2}}=\frac{0{,}8}{1{,}28}=0{,}62\ \text{m}.
$$

É mais que 0,54. Passa, com 8 cm de sobra. Vinte por cento mais devagar e não teve batida, nem curva, nem susto.

## O cone das velocidades ruins

Faça essa conta para todas as velocidades que o robô pode ter e pinte as que batem. Sai um **cone**, o obstáculo de velocidade. É o mesmo truque que o [MoveIt](/visao/moveit/) vai usar na Parte 11, pintando posturas. Aqui a gente pinta velocidades.

<cena-3d nome="cone-da-velocidade"></cena-3d>

Mude a pressa da pessoa: o cone anda junto. Com ela parada, ele aponta direto para ela. Aí a foto e o filme dão a mesma resposta, e é por isso que ninguém percebe o defeito testando com caixa.

## De onde vem a velocidade dela?

O laser só dá posição, e com ruído. Subtrair duas leituras e dividir por 0,1 s é pedir encrenca: com 4 cm de erro em cada uma, o erro da velocidade passa de meio metro por segundo.

Quem resolve é o [Kalman](/estimacao/kalman/), com quatro números: posição e velocidade em $x$ e em $y$. O modelo é o mais preguiçoso possível, "ela segue como está", e a desconfiança dele diz que ela pode mudar um pouco.

```python
class Rastreador:
    """Kalman de velocidade constante: entra posição com ruído, sai posição e velocidade."""
    def __init__(self, z):
        self.x, self.P = np.array([*z, 0.0, 0.0]), np.diag([0.05, 0.05, 1.5, 1.5]) ** 2
        self.F = np.eye(4) + DT * np.eye(4, k=2)
        G = np.vstack([np.eye(2) * DT ** 2 / 2, np.eye(2) * DT])
        self.Q, self.R = G @ G.T * 0.8 ** 2, np.eye(2) * 0.04 ** 2      # a pessoa acelera até uns 0,8 m/s²; o laser erra 4 cm

    def ver(self, z):
        x, P = self.F @ self.x, self.F @ self.P @ self.F.T + self.Q
        K = P[:, :2] @ np.linalg.inv(P[:2, :2] + self.R)
        self.x, self.P = x + K @ (z - x[:2]), P - K @ P[:2]
        return self.x[:2], self.x[2:]
```

No começo ele chuta mal, porque uma posição só não diz para onde ela vai. Em mais ou menos meio segundo, assenta. Descontando isso, seus 3 segundos de visão são 2 e meio.

## A escolha

```python
def escolher(robo, v, w, pessoa, vel, teto=V_MAX):
    """Testa várias velocidades, imagina 3 s de cada uma e fica com a melhor."""
    devagar = max(0, v - ACEL * DT)
    vs = np.linspace(devagar, max(devagar, min(V_MAX, teto, v + ACEL * DT)), 7)
    ws = np.linspace(max(-W_MAX, w - ACEL_W * DT), min(W_MAX, w + ACEL_W * DT), 15)
    V, W = (a.ravel() for a in np.meshgrid(vs, ws))
    t = np.arange(1, round(FRENTE / 0.2) + 1) * 0.2
    rumo = robo[2] + np.outer(W, t - 0.1)
    x = robo[0] + np.cumsum(V[:, None] * np.cos(rumo) * 0.2, axis=1)
    y = robo[1] + np.cumsum(V[:, None] * np.sin(rumo) * 0.2, axis=1)
    folga = np.hypot(x - pessoa[0] - vel[0] * t, y - pessoa[1] - vel[1] * t) - R_ROBO - R_PESSOA
    custo = -x[:, -1] + 0.5 * np.abs(y[:, -1]) + 0.5 * (1 - np.cos(rumo[:, -1])) + 0.05 * np.abs(W)
    custo += PESO * np.maximum(0, CONFORTO - folga).max(axis=1)                   # perto demais incomoda
    bate = folga < 0.05
    custo += np.where(bate.any(axis=1), 100 - 10 * t[bate.argmax(axis=1)], 0)  # bater é péssimo, e bater logo é pior
    k = int(np.argmin(custo))
    return V[k], W[k]
```

Esse jeito de escolher chama **janela dinâmica**: só entram as velocidades que o motor alcança em 0,1 s. O MPPI do Nav2 é um parente mais caprichado dele.

<details>
<summary>gente.py, completo</summary>

```python
"""Um robô atravessa uma sala enquanto uma pessoa cruza na frente, olhando para o celular."""
import numpy as np

DT, FRENTE = 0.1, 3.0                             # uma decisão a cada 0,1 s, olhando 3 s à frente
V_MAX, W_MAX, ACEL, ACEL_W = 1.0, 1.5, 1.0, 4.0   # limites da base (m/s, rad/s, m/s², rad/s²)
R_ROBO, R_PESSOA, CONFORTO = 0.24, 0.30, 0.50     # raios e o espaço que é educado deixar (m)
CHEGADA = 8.0                                     # a linha de chegada, em x (m)

class Rastreador:
    """Kalman de velocidade constante: entra posição com ruído, sai posição e velocidade."""
    def __init__(self, z):
        self.x, self.P = np.array([*z, 0.0, 0.0]), np.diag([0.05, 0.05, 1.5, 1.5]) ** 2
        self.F = np.eye(4) + DT * np.eye(4, k=2)
        G = np.vstack([np.eye(2) * DT ** 2 / 2, np.eye(2) * DT])
        self.Q, self.R = G @ G.T * 0.8 ** 2, np.eye(2) * 0.04 ** 2      # a pessoa acelera até uns 0,8 m/s²; o laser erra 4 cm

    def ver(self, z):
        x, P = self.F @ self.x, self.F @ self.P @ self.F.T + self.Q
        K = P[:, :2] @ np.linalg.inv(P[:2, :2] + self.R)
        self.x, self.P = x + K @ (z - x[:2]), P - K @ P[:2]
        return self.x[:2], self.x[2:]

PESO = 20
def escolher(robo, v, w, pessoa, vel, teto=V_MAX):
    """Testa várias velocidades, imagina 3 s de cada uma e fica com a melhor."""
    devagar = max(0, v - ACEL * DT)
    vs = np.linspace(devagar, max(devagar, min(V_MAX, teto, v + ACEL * DT)), 7)
    ws = np.linspace(max(-W_MAX, w - ACEL_W * DT), min(W_MAX, w + ACEL_W * DT), 15)
    V, W = (a.ravel() for a in np.meshgrid(vs, ws))
    t = np.arange(1, round(FRENTE / 0.2) + 1) * 0.2
    rumo = robo[2] + np.outer(W, t - 0.1)
    x = robo[0] + np.cumsum(V[:, None] * np.cos(rumo) * 0.2, axis=1)
    y = robo[1] + np.cumsum(V[:, None] * np.sin(rumo) * 0.2, axis=1)
    folga = np.hypot(x - pessoa[0] - vel[0] * t, y - pessoa[1] - vel[1] * t) - R_ROBO - R_PESSOA
    custo = -x[:, -1] + 0.5 * np.abs(y[:, -1]) + 0.5 * (1 - np.cos(rumo[:, -1])) + 0.05 * np.abs(W)
    custo += PESO * np.maximum(0, CONFORTO - folga).max(axis=1)                   # perto demais incomoda
    bate = folga < 0.05
    custo += np.where(bate.any(axis=1), 100 - 10 * t[bate.argmax(axis=1)], 0)  # bater é péssimo, e bater logo é pior
    k = int(np.argmin(custo))
    return V[k], W[k]

def velocidade_segura(distancia, rapidez=1.4):
    """A maior velocidade em que dá para parar antes de a pessoa chegar, mesmo que ela vire para cá agora."""
    b = ACEL * DT + rapidez                                        # v²/2a + v·DT + rapidez·(DT + v/a) = distância
    return max(0.0, -b + np.sqrt(max(0, b * b + 2 * ACEL * (distancia - rapidez * DT))))

def cruzar(sorte, modo, vira=False, gravar=False):
    """Uma travessia. Devolve (bateu, menor folga, tempo, velocidade do robô no fim)."""
    lado, rapidez = sorte.choice([-1, 1]), sorte.uniform(0.6, 1.4)
    encontro, quando, inclina = sorte.uniform(3, 5), sorte.uniform(-0.6, 0.6), sorte.uniform(-0.5, 0.5)
    vel = rapidez * np.array([np.sin(inclina), -lado * np.cos(inclina)])
    pessoa = np.array([encontro, 0.0]) - vel * (encontro / V_MAX + 0.5 + quando)   # sem desvio, os dois se encontram
    instante, giro = sorte.uniform(1.5, 3.5), sorte.choice([-1, 1]) * np.radians(60)
    robo, v, w, menor, filme = np.zeros(3), 0.0, 0.0, 9.0, []
    filtro = Rastreador(pessoa + sorte.normal(0, 0.04, 2))
    for k in range(300):
        if vira and k == round(instante / DT):
            vel = np.array([[np.cos(giro), -np.sin(giro)], [np.sin(giro), np.cos(giro)]]) @ vel
        onde, para_onde = filtro.ver(pessoa + sorte.normal(0, 0.04, 2))
        if modo == "cego":
            v, w = min(V_MAX, v + ACEL * DT), 0.0
        else:
            teto = velocidade_segura(np.hypot(*(robo[:2] - onde)) - R_ROBO - R_PESSOA) if modo == "previsão e freio" else V_MAX
            v, w = escolher(robo, v, w, onde, np.zeros(2) if modo == "foto" else para_onde, teto)
        for _ in range(5):
            robo = robo + DT / 5 * np.array([v * np.cos(robo[2]), v * np.sin(robo[2]), w])
            pessoa = pessoa + DT / 5 * vel
            menor = min(menor, np.hypot(*(robo[:2] - pessoa)) - R_ROBO - R_PESSOA)
        if gravar:
            filme.append([*robo, *pessoa, *para_onde])
        if menor < 0 or robo[0] > CHEGADA:
            break
    resposta = (menor < 0, menor, (k + 1) * DT, v)
    return (*resposta, np.array(filme)) if gravar else resposta

if __name__ == "__main__":
    for nome, vira in [("anda reto", False), ("muda de ideia", True)]:
        print(f"a pessoa {nome}")
        for modo in ["cego", "foto", "previsão", "previsão e freio"]:
            r = np.array([cruzar(np.random.default_rng(s), modo, vira) for s in range(300)], float)
            bateu, ok = r[r[:, 0] == 1], r[r[:, 0] == 0]
            andando = (bateu[:, 3] > 0.1).sum()
            tempo = f"{np.median(ok[:, 2]):4.1f} s" if len(ok) else "   -"
            print(f"  {modo:17s} bateu {len(bateu):3d} de 300 ({andando:3d} com o robô andando)   tempo {tempo}   sem chegar: {(ok[:, 2] >= 30).sum()}")
```

</details>

São 300 travessias, montadas para dar errado: com ela andando reto, o robô cego bate em todas.

```text
a pessoa anda reto
  cego              bateu 300 de 300 (300 com o robô andando)   tempo    -   sem chegar: 0
  foto              bateu 240 de 300 (235 com o robô andando)   tempo 13.3 s   sem chegar: 0
  previsão          bateu   0 de 300 (  0 com o robô andando)   tempo  9.3 s   sem chegar: 0
  previsão e freio  bateu  29 de 300 (  0 com o robô andando)   tempo 11.4 s   sem chegar: 0
a pessoa muda de ideia
  cego              bateu  51 de 300 ( 51 com o robô andando)   tempo  8.5 s   sem chegar: 0
  foto              bateu  35 de 300 ( 32 com o robô andando)   tempo  8.5 s   sem chegar: 0
  previsão          bateu  27 de 300 ( 22 com o robô andando)   tempo  8.7 s   sem chegar: 0
  previsão e freio  bateu  40 de 300 (  0 com o robô andando)   tempo  9.6 s   sem chegar: 0
```

Olhe só o primeiro bloco por enquanto. A foto bateu em 240 de 300. O filme, em **nenhuma**.

Será que a foto só precisava de mais folga? Testei outras 100 travessias, dando a ela até 1,2 m de distância da pessoa. Ainda bateu em 40, e demorou mais. Com 50 cm, o filme não bateu em nenhuma. Folga não compra futuro.

## E se ela mudar de ideia?

Lembrou do forno e virou 60°. O segundo bloco conta essa história, e o filme perde quase toda a graça: 27 batidas, contra 35 da foto. A previsão era ótima. Para uma pessoa que não existe mais.

Prever melhor ajuda, mas não acaba com o problema, porque ninguém sabe o que ela vai fazer. Então mude a pergunta: **se ela virar para cá agora, dá tempo de eu parar?**

Freando com $a$, a uma velocidade $v$, o robô anda $v^2/2a$. Some a distância do tempo de decisão $T$, e o que a pessoa anda na sua direção enquanto isso, a $v_p$:

$$
\underbrace{\frac{v^2}{2a}+vT}_{\text{o robô}}+\underbrace{v_p\left(T+\frac va\right)}_{\text{a pessoa}}\ \le\ d
$$

**Na mão.** Com $a=1$, $T=0{,}1$ e $v_p=1{,}4$, andar a 1 m/s pede $0{,}5+0{,}1+1{,}54=2{,}14$ m livres. A pessoa gasta mais da metade disso. Invertendo a conta:

| Distância até a pessoa | Velocidade permitida |
| --- | --- |
| 2,1 m | 0,98 m/s |
| 1 m | 0,49 m/s |
| 0,5 m | 0,22 m/s |
| 0,14 m | parado |

```python
def velocidade_segura(distancia, rapidez=1.4):
    """A maior velocidade em que dá para parar antes de a pessoa chegar, mesmo que ela vire para cá agora."""
    b = ACEL * DT + rapidez                                        # v²/2a + v·DT + rapidez·(DT + v/a) = distância
    return max(0.0, -b + np.sqrt(max(0, b * b + 2 * ACEL * (distancia - rapidez * DT))))
```

É um teto em cima da escolha: o planejador pode querer o que quiser, dali não passa. É prima da [barreira](/controle/barreiras/), que faz o mesmo com qualquer controlador.

## Parado não é fora do caminho

Agora leia a última linha de cada bloco. Com o freio, em 600 travessias, **nenhuma** batida com o robô andando. Era o que a conta prometia, por um ou dois segundos a mais de viagem.

Só que encostou 69 vezes. O robô parou, direitinho, bem no meio do caminho, e a pessoa do celular entrou nele. No primeiro bloco, o filme sem freio não encostava em ninguém: ele acelerava e saía da frente. O freio proíbe justamente isso.

Qual é melhor? Um robô parado de 15 kg é um esbarrão. O mesmo robô a 1 m/s é uma canelada. Por isso o freio fica. E por isso existem a luz, o bipe e o jeito de chegar: freio cuida de quanto dói, previsão cuida de não acontecer.

:::caution[A promessa tem letra miúda]
A conta vale se a pessoa anda a no máximo 1,4 m/s, se o laser a vê e se o freio entrega o que promete. Uma criança correndo passa disso. Em robô de verdade, essa função fica em um sensor de segurança certificado, com botão de emergência, e não em um programa em Python.
:::

## A dança do corredor

Você vai para a direita, a outra pessoa também. Você vai para a esquerda, ela também. Dois robôs iguais fazem o mesmo, com mais dedicação.

Cada um pensa: "ele segue reto, então o desvio é comigo". Os dois desviam inteiro, e aí os dois acham que sobrou espaço e voltam. No passo seguinte, começa de novo.

A saída é bonita de tão pequena: **faça só a metade do desvio** e confie que o outro faz a dele. Na conta, a velocidade testada vira $2\mathbf v-\mathbf v_{\text{eu}}$: se mudar pela metade já resolve, serve.

<cena-3d nome="quem-desvia"></cena-3d>

```text
2 robôs, tudo é comigo     : encostou em  1 de 20   menor folga  -4.5 cm   tempo  6.2 s   mudou de lado 29.0 vezes
2 robôs, cada um faz metade: encostou em  0 de 20   menor folga   3.4 cm   tempo  6.2 s   mudou de lado  5.5 vezes
8 robôs, tudo é comigo     : encostou em  2 de 20   menor folga  -0.7 cm   tempo 10.1 s   mudou de lado 43.8 vezes
8 robôs, cada um faz metade: encostou em  0 de 20   menor folga   5.1 cm   tempo 11.9 s   mudou de lado 32.9 vezes
```

Com dois robôs, as trocas de lado caem de 29 para 5,5. Com oito, a folga melhora e ninguém encosta, mas ainda há muita hesitação, e eles demoram um pouco mais.

E repare no que essa regra exige: que o outro também a siga. Dois robôs seus, tudo bem. A pessoa do celular não assinou nada. Com ela, faça o desvio inteiro.

<details>
<summary>danca.py, completo</summary>

```python
"""Robôs que desviam uns dos outros. Cada um só vê posição e velocidade dos vizinhos, e ninguém conversa."""
import numpy as np

DT, RAIO, V_MAX, HORIZONTE = 0.1, 0.25, 1.0, 4.0
ANGULOS, MODULOS = np.linspace(0, 2 * np.pi, 48, endpoint=False), np.linspace(0, V_MAX, 9)[1:]
OPCOES = np.vstack([[0, 0], *[r * np.array([np.cos(a), np.sin(a)]) for r in MODULOS for a in ANGULOS]])

def tempo_ate_bater(p, u, r):
    """Primeiro t em que |p - u t| = r. p: do robô até o outro. u: velocidade de um em relação ao outro."""
    a, b, c = (u * u).sum(-1), u @ p, p @ p - r * r
    if c < 0:
        return np.where(b > 0, 0.0, np.inf)                       # já encostou: só vale se afastar
    d = b * b - a * c
    return np.where((d > 0) & (b > 0), (b - np.sqrt(np.maximum(d, 0))) / np.maximum(a, 1e-9), np.inf)

def escolher(i, P, V, querido, dividir):
    """Entre as opções, a mais parecida com a querida, pagando caro por batida próxima."""
    opcoes = np.vstack([querido, OPCOES])
    t = np.full(len(opcoes), np.inf)
    for j in range(len(P)):
        if j != i:
            u = 2 * opcoes - V[i] - V[j] if dividir else opcoes - V[j]      # metade do desvio é minha, ou é tudo meu?
            t = np.minimum(t, tempo_ate_bater(P[j] - P[i], u, 2 * RAIO + 0.05))
    custo = np.linalg.norm(opcoes - querido, axis=1) + np.where(t < HORIZONTE, 2.0 / np.maximum(t, 0.02), 0)
    return opcoes[np.argmin(custo)]

def rodar(P, metas, dividir, maximo=60):
    P, V, filme, menor = P.copy(), np.zeros_like(P), [P.copy()], 9.0
    for _ in range(int(maximo / DT)):
        falta = metas - P
        d = np.linalg.norm(falta, axis=1, keepdims=True)
        querido = falta / np.maximum(d, 1e-9) * np.minimum(V_MAX, d / DT / 3)
        V = np.array([escolher(i, P, V, querido[i], dividir) for i in range(len(P))])
        P = P + V * DT
        D = np.linalg.norm(P[:, None] - P[None], axis=2) + 9 * np.eye(len(P))
        menor = min(menor, D.min() - 2 * RAIO)
        filme.append(P.copy())
        if (d < 0.1).all():
            break
    return np.array(filme), menor

def viradas(filme):
    """Quantas vezes cada robô trocou de lado: esquerda, direita, esquerda..."""
    v = np.diff(filme, axis=0)
    v = v[: max(3, len(v) - 15)]
    giro = v[:-1, :, 0] * v[1:, :, 1] - v[:-1, :, 1] * v[1:, :, 0]
    s = [np.sign(g[np.abs(g) > 2e-4]) for g in giro.T]
    return np.mean([(np.diff(x) != 0).sum() for x in s])

def roda(n, raio, sorte):
    a = np.arange(n) * 2 * np.pi / n + sorte.normal(0, 0.03, n)
    P = raio * np.column_stack([np.cos(a), np.sin(a)])
    return P, -P

if __name__ == "__main__":
    for n, raio in [(2, 3.0), (8, 4.0)]:
        for nome, dividir in [("tudo é comigo", False), ("cada um faz metade", True)]:
            r = []
            for s in range(20):
                P, M = roda(n, raio, np.random.default_rng(s))
                filme, menor = rodar(P, M, dividir)
                r.append([menor < 0, menor, (len(filme) - 1) * DT, viradas(filme)])
            r = np.array(r, float)
            print(f"{n} robôs, {nome:18s}: encostou em {r[:, 0].sum():2.0f} de 20   menor folga {100 * r[:, 1].min():5.1f} cm   tempo {np.median(r[:, 2]):4.1f} s   mudou de lado {np.median(r[:, 3]):4.1f} vezes")
```

</details>

## Onde isso falha

- **Quem sai de trás da parede.** Ninguém prevê o que não viu. Perto de esquina e de porta, ande como se viesse alguém.
- **O robô que congela.** No meio de muita gente, todo caminho parece ruim e ele para de vez. Encurtar a previsão ajuda, e aceitar passar mais perto, devagar, também.
- **Trocar as pessoas.** Dois pedestres se cruzam e o filtro troca um pelo outro. A velocidade vira do avesso por um instante.
- **Perna não é gente.** Um laser baixo vê duas pernas que andam e param. Junte as duas antes de rastrear.
- **Prever longe demais.** A 3 segundos, "segue reto" já é chute. A 10, é ficção.

## Experimento

No `gente.py`, troque `FRENTE = 3.0` por `1.0` e depois por `6.0`. Onde você acha que ele bate mais: olhando pouco ou olhando muito? E quando a pessoa muda de ideia?

<details>
<summary>O que deu aqui</summary>

Trezentas travessias de cada, com o robô que prevê:

| Olhando | Batidas, ela anda reto | Batidas, ela muda de ideia | Tempo, ela anda reto |
| --- | --- | --- | --- |
| 1 s | 0 | 9 | 10,2 s |
| 3 s | 0 | 27 | 9,3 s |
| 6 s | 0 | 38 | 9,8 s |

Olhar mais longe **piorou**. Quem olha 6 segundos aposta mais fichas em um futuro que não veio. Quem olha 1 segundo desvia tarde e gasta mais tempo, mas quase não aposta.

</details>

## Treino rápido

1. A pessoa está parada. A foto e o filme discordam?
2. Quantos números o Kalman guarda para cada pessoa?
3. O robô e a pessoa têm a mesma velocidade e a mesma direção. Quanto vale $\mathbf u$? Quando batem?
4. O freio de segurança evita que a pessoa esbarre no robô?
5. Dois robôs iguais se encontram. Qual parte do desvio cada um faz?

<details>
<summary>Respostas do treino</summary>

1. Não. Com velocidade zero, são a mesma coisa
2. Quatro: duas posições e duas velocidades
3. Zero. Nunca: a distância não muda
4. Não. Ele faz o robô estar parado quando acontecer
5. Metade

</details>

## Exercícios

**1.** Robô em $(0,0)$ a 1 m/s para a direita. Pessoa em $(5,0)$, vindo de frente a 1 m/s. Raios somam 0,54 m. Em quanto tempo encostam?

<details>
<summary>Resposta 1</summary>

$\mathbf u=(2,0)$. $5-2t=0{,}54$, então $t=2{,}23$ s. De frente, os dois tempos se somam contra você.

</details>

**2.** No exemplo da conta na mão, e se o robô **acelerar** para 1,2 m/s em vez de frear? Passa?

<details>
<summary>Resposta 2</summary>

$\mathbf u=(1{,}2;\ 1)$. $|4-4{,}8|/\sqrt{2{,}44}=0{,}8/1{,}56=0{,}51$ m. É menos que 0,54: raspa. Frear 20% resolve, e acelerar 20% não.

</details>

**3.** Duas leituras de posição, com desvio padrão de 4 cm cada, separadas por 0,1 s. Qual é o desvio da velocidade calculada pela subtração?

<details>
<summary>Resposta 3</summary>

Os erros se somam ao quadrado: $\sqrt2\cdot0{,}04=0{,}057$ m. Dividindo por 0,1 s: 0,57 m/s. Metade da velocidade de quem anda.

</details>

**4.** Seu robô freia a 2 m/s², e não a 1. Quantos metros livres ele precisa para andar a 1 m/s, com $T=0{,}1$ e $v_p=1{,}4$?

<details>
<summary>Resposta 4</summary>

$1/4+0{,}1+1{,}4\,(0{,}1+0{,}5)=0{,}25+0{,}1+0{,}84=1{,}19$ m. Freio melhor quase corta a distância pela metade, porque também dá menos tempo para a pessoa andar.

</details>

**5.** Por que a regra da metade não serve para desviar de uma cadeira de rodinhas que está rolando?

<details>
<summary>Resposta 5</summary>

A cadeira não vai fazer a metade dela. O robô desviaria só o meio e bateria.

</details>

## Para ir mais fundo

- Fiorini e Shiller, [Motion Planning in Dynamic Environments Using Velocity Obstacles](https://scispace.com/papers/motion-planning-in-dynamic-environments-using-velocity-3gr2c4trr5), 1998. É de onde vem o cone.
- Van den Berg, Guy, Lin e Manocha, [Reciprocal n-Body Collision Avoidance](https://scispace.com/papers/reciprocal-n-body-collision-avoidance-3g7xt37qbz), 2011: a regra da metade para muita gente.

**Próximo:** [9.5 · Máquina de estados: o que o robô faz agora](/robo-real/maquina-de-estados/)
