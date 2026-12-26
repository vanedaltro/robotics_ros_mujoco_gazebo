---
title: "11.6 · Guiar o braço pela imagem"
description: "A câmera achou o copo, a conta deu 30 cm, o braço andou 30 cm e a garra fechou no ar, do lado do copo. Quem errou?"
---

A câmera achou o copo, a conta deu 30 cm, o braço andou 30 cm e a garra fechou no ar, do lado do copo. Quem errou?

Todo mundo, um pouquinho. A câmera estava 5° torta no suporte, a altura da mesa estava errada em alguns centímetros, e ninguém olhou de novo. É **malha aberta**: mandar e torcer, só que com um detector caro na frente.

Você não pega um copo assim. Você olha **enquanto** a mão vai. Neste capítulo o robô aprende a fazer o mesmo, o que se chama **controle visual**, ou *visual servoing*. E descobre um jeito elegante de sair voando para longe do copo.

**Antes de começar:** [Câmera](/visao/camera/), [Jacobiano e singularidades](/bracos/jacobiano/), [O que é uma malha de controle](/controle/malha-de-controle/) e [Rotações em 3D](/bracos/rotacoes-3d/).

## Olhar uma vez ou olhar sempre?

Ponha a câmera no punho do braço, olhando para a mesa. O detector diz onde o copo está na imagem. Queremos o copo no centro.

**Na mão.** Foco de 600 px, mesa a 0,50 m, copo 60 px à direita do centro. Pela conta da câmera, faltam $0{,}50\times60/600=0{,}05$ m. Há dois jeitos de usar esse número:

- **Olhar e ir:** ande 5 cm e feche a garra.
- **Olhar enquanto vai:** ande na direção certa com velocidade proporcional ao que falta. Com ganho de 3 por segundo, $3\times0{,}05=0{,}15$ m/s. Na próxima foto, refaça a conta.

O segundo é um controle proporcional com a câmera no lugar do sensor. Vamos estragar a montagem de propósito, com a câmera 5° torta e a altura errada em 5 cm, e ver quem chega. No meio do caminho, alguém ainda empurra o copo:

```python
import numpy as np

F, ALTURA = 600.0, 0.50                      # foco em pixels; câmera no punho, 50 cm acima da mesa
TORTO, ALTURA_CHUTADA = np.radians(5), 0.55  # montada 5° torta, e o programa acha que são 55 cm

def ver(alvo, mao):
    """Desvio do alvo até o centro da imagem, em pixels, visto pela câmera torta."""
    c, s = np.cos(TORTO), np.sin(TORTO)
    return F / ALTURA * np.array([[c, s], [-s, c]]) @ (alvo - mao)

def calcular(pixels):
    """O que o programa pensa que falta andar, em metros."""
    return ALTURA_CHUTADA / F * pixels

alvo = np.array([0.30, 0.10])
mao = calcular(ver(alvo, np.zeros(2)))       # uma foto, uma conta, um movimento
print(f"olhar e ir: errou {1000 * np.linalg.norm(alvo - mao):.0f} mm")

mao, h, ganho = np.zeros(2), 1 / 30, 3.0     # 30 fotos por segundo
for k in range(1, 121):
    if k == 60:
        alvo = alvo + [0.0, 0.04]            # alguém empurra o copo 4 cm
    mao = mao + h * ganho * calcular(ver(alvo, mao))
    if k in (15, 30, 59, 60, 90, 120):
        print(f"olhar enquanto vai, {k * h:.2f} s: faltam {1000 * np.linalg.norm(alvo - mao):5.1f} mm")
```

```text
olhar e ir: errou 43 mm
olhar enquanto vai, 0.50 s: faltam  55.5 mm
olhar enquanto vai, 1.00 s: faltam   9.7 mm
olhar enquanto vai, 1.97 s: faltam   0.3 mm
olhar enquanto vai, 2.00 s: faltam  35.9 mm
olhar enquanto vai, 3.00 s: faltam   1.1 mm
olhar enquanto vai, 4.00 s: faltam   0.0 mm
```

Olhando uma vez, 43 mm de erro. Olhando sempre, com a **mesma** câmera torta e a **mesma** altura errada, menos de 1 mm. E o empurrão virou só um susto.

Por que o erro de calibração some? Porque ele muda o caminho, não a chegada. Enquanto o copo não estiver no centro, a conta manda andar. Quando estiver, manda parar, torta ou não.

<cena-3d nome="olhar-enquanto-vai"></cena-3d>

Cuidado com o que "chegar" significa: o copo foi para o **centro da imagem**. Se a garra não está bem embaixo do centro da câmera, falta esse deslocamento fixo. Um jeito prático é pôr a garra no lugar certo com a mão, tirar uma foto e usar **aquela** posição na imagem como alvo.

## Quanto a imagem anda quando a câmera anda?

Para a frente e para os lados foi fácil. E se a câmera também precisar girar e se inclinar? O braço tem seis velocidades para escolher: três de andar, $v_x,v_y,v_z$, e três de girar, $\omega_x,\omega_y,\omega_z$. Queremos a tabela que diz quanto cada uma mexe em cada ponto da imagem. Uma tabela de "quanto isto mexe naquilo" você já conhece: é um **Jacobiano**.

Use $x=X/Z$ e $y=Y/Z$, a imagem sem a escala do foco. Um ponto parado, visto por uma câmera que se mexe, parece andar ao contrário:

$$
\dot{\mathbf P}=-\mathbf v-\boldsymbol\omega\times\mathbf P
$$

A primeira linha disso é $\dot X=-v_x-\omega_yZ+\omega_zY$, e a terceira é $\dot Z=-v_z-\omega_xY+\omega_yX$. Agora derive $x=X/Z$ com a regra do quociente, $\dot x=(\dot X-x\dot Z)/Z$, e junte:

$$
\dot x=-\frac{v_x}{Z}+\frac{x\,v_z}{Z}+xy\,\omega_x-(1+x^2)\,\omega_y+y\,\omega_z
$$

Leia em português. Câmera para a direita, ponto para a esquerda. Câmera para a frente, o ponto foge do centro. E a parte de andar é dividida por $Z$: **coisa longe quase não se mexe**. A parte de girar não tem $Z$: girar a câmera mexe com a casa e com a maquete do mesmo jeito.

Com $\dot y$ sai igual, e cada ponto dá duas linhas:

$$
L=\begin{bmatrix}
-\frac1Z&0&\frac xZ&xy&-(1+x^2)&y\\[4pt]
0&-\frac1Z&\frac yZ&1+y^2&-xy&-x
\end{bmatrix},\qquad \dot{\mathbf s}=L\begin{bmatrix}\mathbf v\\\boldsymbol\omega\end{bmatrix}
$$

$L$ é a **matriz de interação**, o Jacobiano da imagem.

## Quatro cantos e uma lei de controle

São seis velocidades, e cada ponto dá duas equações. Três pontos empatariam a conta, mas podem deixar mais de uma pose possível. Use os quatro cantos de uma etiqueta: oito equações para seis incógnitas.

Chame de $\mathbf e$ a diferença entre os cantos vistos e os desejados. Queremos que o erro encolha sozinho, $\dot{\mathbf e}=-\lambda\,\mathbf e$. Como $\dot{\mathbf e}=L\,\mathbf v_c$, por mínimos quadrados:

$$
\mathbf v_c=-\lambda\,L^+\,\mathbf e
$$

$L^+$ é a **pseudoinversa**, a mesma do [mecanum](/robos-moveis/mecanum/), que também tinha mais equações que incógnitas. Salve como `servo.py`:

```python
import numpy as np

QUADRADO = np.array([[-0.05, -0.05, 0], [0.05, -0.05, 0], [0.05, 0.05, 0], [-0.05, 0.05, 0]])   # etiqueta de 10 cm

def girar(w):
    """Matriz da rotação de |w| radianos em torno de w (fórmula de Rodrigues)."""
    angulo = np.linalg.norm(w)
    if angulo < 1e-12:
        return np.eye(3)
    x, y, z = w / angulo
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(angulo) * k + (1 - np.cos(angulo)) * k @ k

def ver(R, C):
    """Coordenadas x = X/Z e y = Y/Z dos quatro cantos, e a profundidade de cada um."""
    P = (QUADRADO - C) @ R
    return P[:, :2] / P[:, 2:], P[:, 2]

def jacobiano_da_imagem(xy, Z):
    """Quanto cada ponto anda na imagem para cada velocidade da câmera (vx, vy, vz, wx, wy, wz)."""
    linhas = []
    for (x, y), z in zip(xy, Z):
        linhas.append([-1 / z, 0, x / z, x * y, -(1 + x * x), y])
        linhas.append([0, -1 / z, y / z, 1 + y * y, -x * y, -x])
    return np.array(linhas)

desejado, _ = ver(np.eye(3), np.array([0, 0, -0.40]))       # como a etiqueta deve aparecer: de frente, a 40 cm

def servo(R, C, ganho=2.0, h=1 / 30, tempo=4.0, erro_z=1.0):
    historia = []
    for _ in range(round(tempo / h) + 1):
        xy, Z = ver(R, C)
        e = (xy - desejado).ravel()
        historia.append((600 * np.sqrt(np.mean(e ** 2)), -C[2]))
        v = -ganho * np.linalg.pinv(jacobiano_da_imagem(xy, erro_z * Z)) @ e
        C = C + h * R @ v[:3]
        R = R @ girar(h * v[3:])
    return R, C, np.array(historia)

def servo_pose(R, C, ganho=2.0, h=1 / 30, tempo=4.0):
    """A mesma tarefa, corrigindo a pose (de um solvePnP, por exemplo) em vez dos pixels."""
    historia = []
    for _ in range(round(tempo / h) + 1):
        historia.append((600 * np.sqrt(np.mean((ver(R, C)[0] - desejado) ** 2)), -C[2]))
        angulo = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
        w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])      # eixo da rotação que falta
        if angulo > 1e-9:
            R = R @ girar(-h * ganho * angulo * w / np.linalg.norm(w))
        C = C - h * ganho * (C - np.array([0, 0, -0.40]))
    return R, C, np.array(historia)
```

Primeiro, o hábito de sempre: cutucar e comparar com o Jacobiano. Depois, partir com a câmera torta em três eixos e deslocada:

```python
import numpy as np
from servo import QUADRADO, girar, jacobiano_da_imagem, servo, ver

R, C = girar(np.array([0.2, -0.3, 0.4])), np.array([0.10, -0.08, -0.60])

xy, Z = ver(R, C)                                            # o jacobiano está certo? cutuque e compare
J = jacobiano_da_imagem(xy, Z)
v, h = np.array([0.1, -0.2, 0.3, 0.2, 0.1, -0.3]), 1e-6
depois, _ = ver(R @ girar(h * v[3:]), C + h * R @ v[:3])
print("maior diferença do jacobiano:", f"{abs((depois - xy).ravel() / h - J @ v).max():.0e}")

for nome, erro_z in (("profundidade certa", 1.0), ("chutada pela metade", 0.5), ("chutada no dobro", 2.0)):
    Rf, Cf, historia = servo(R, C, erro_z=erro_z)
    angulo = np.degrees(np.arccos(np.clip((np.trace(Rf) - 1) / 2, -1, 1)))
    print(f"{nome:20} erro em 0, 1, 2 e 4 s: " + "  ".join(f"{e:6.2f}" for e in historia[[0, 30, 60, 120], 0]) + " px   "
          f"no fim, {1000 * np.linalg.norm(Cf - [0, 0, -0.4]):.1f} mm e {angulo:.1f}°")
```

```text
maior diferença do jacobiano: 4e-07
profundidade certa   erro em 0, 1, 2 e 4 s: 179.82   22.86    2.89    0.05 px   no fim, 0.0 mm e 0.0°
chutada pela metade  erro em 0, 1, 2 e 4 s: 179.82   33.11   11.56    1.60 px   no fim, 2.6 mm e 0.0°
chutada no dobro     erro em 0, 1, 2 e 4 s: 179.82   22.32    2.82    0.05 px   no fim, 0.0 mm e 0.0°
```

A câmera chegou no lugar certo e na inclinação certa olhando só para quatro pontos. Ninguém calculou "onde a etiqueta está".

Falta explicar uma trapaça: a conta usa $Z$, e uma câmera só não mede distância. Na prática você **chuta** o $Z$, em geral o da posição final. Com o dobro ou a metade do valor, ela chegou do mesmo jeito. Com a metade foi mais devagar: achando que está perto, ela anda pouco.

Isso não é licença para chutar qualquer coisa. Erros grandes, somados, podem derrubar a estabilidade.

## O jeito elegante de sair voando

Agora a etiqueta está no lugar perfeito, a 40 cm, só que **girada**. Bastaria a câmera girar em torno do próprio eixo, sem sair do lugar. Veja o que ela faz. Salve como `recuo.py`:

```python
import numpy as np
from servo import girar, servo, servo_pose

for graus in (30, 90, 120, 150, 170):
    R, C = girar(np.array([0, 0, np.radians(graus)])), np.array([0, 0, -0.40])
    imagem, pose = (f(R, C, tempo=6.0)[2] for f in (servo, servo_pose))
    print(f"etiqueta girada {graus:3}°: pela imagem recua de 40 até {100 * imagem[:, 1].max():3.0f} cm   "
          f"pela pose fica em {100 * pose[:, 1].max():.0f} cm")
```

```text
etiqueta girada  30°: pela imagem recua de 40 até  42 cm   pela pose fica em 40 cm
etiqueta girada  90°: pela imagem recua de 40 até  58 cm   pela pose fica em 40 cm
etiqueta girada 120°: pela imagem recua de 40 até  84 cm   pela pose fica em 40 cm
etiqueta girada 150°: pela imagem recua de 40 até 170 cm   pela pose fica em 40 cm
etiqueta girada 170°: pela imagem recua de 40 até 610 cm   pela pose fica em 40 cm
```

Com 170°, ela sobe mais de seis metros para fazer um giro que não pedia nenhum centímetro.

O controle fez o combinado: levou cada canto até o destino **em linha reta na imagem**. Só que, girando de verdade, os cantos andam em arco. Para andarem em linha reta, passando perto do centro, a etiqueta tem que encolher no caminho. E o jeito de encolher é se afastar.

<cena-3d nome="quatro-cantos"></cena-3d>

A alternativa é corrigir a **pose**. Um `solvePnP` com os quatro cantos diz onde a etiqueta está em relação à câmera, e aí andar e girar viram duas correções separadas. É a função `servo_pose` do programa. Cada método cobra de um jeito:

| | Pela imagem | Pela pose |
| --- | --- | --- |
| O que corrige | pixels | metros e graus |
| Caminho na imagem | reto; o alvo tende a ficar visível | pode sair do quadro |
| Caminho no espaço | pode dar volta enorme | reto |
| Calibração errada | quase não muda a chegada, se o alvo foi gravado como imagem | vira erro na pose calculada |

Muita gente mistura os dois: gira pela pose e anda pela imagem. Ou faz o mais simples: usa a pose para chegar perto, já alinhado, e a imagem nos últimos centímetros.

## A foto sempre chega atrasada

A câmera expõe, transmite, a rede pensa, e o comando sai. Quando o braço reage, a foto já é velha. Você viu em [Amostragem e atraso](/controle/amostragem-e-atraso/) o que isso faz com um ganho alto. Aqui, com 30 fotos por segundo:

```python
import numpy as np

H = 1 / 30                                                   # uma foto a cada 33 ms

def simular(ganho, atraso, passos=90):
    """O erro encolhe conforme a foto de `atraso` quadros atrás."""
    e = [1.0] * (atraso + 1)
    for _ in range(passos):
        e.append(e[-1] - ganho * H * e[-1 - atraso])
    return np.array(e[atraso:])

print("atraso   limite da conta   ganho 3   ganho 8   ganho 15")
for atraso in (0, 1, 3, 6):
    limite = 2 / H * np.sin(np.pi / (2 * (2 * atraso + 1)))
    finais = [abs(simular(g, atraso)[-15:]).max() for g in (3, 8, 15)]
    print(f"{1000 * atraso * H:3.0f} ms   {limite:12.1f}   " + "   ".join(f"{f:7.3f}" if f < 100 else "explode" for f in finais))
```

```text
atraso   limite da conta   ganho 3   ganho 8   ganho 15
  0 ms           60.0     0.000     0.000     0.000
 33 ms           30.0     0.000     0.000     0.000
100 ms           13.4     0.000     0.000     9.040
200 ms            7.2     0.001     2.891   explode
```

Os números são o tamanho do erro no fim de 3 s, partindo de 1. Com 100 ms de atraso, comuns quando há uma rede no meio, o ganho de 15 que era ótimo faz o braço oscilar cada vez mais. Com 200 ms, até o 8 explode.

Uma regra para começar: ganho vezes atraso abaixo de 0,37 (que é $1/e$) chega sem balançar. Com 100 ms, isso dá uns 3,7 por segundo. Quer mais rapidez? Diminua o atraso antes de aumentar o ganho.

## Da câmera para as juntas

O controle pediu uma velocidade para a **câmera**. O motor entende velocidade de **junta**. Falta a ponte que você já construiu:

1. Passe a velocidade da câmera para a base do robô, com a rotação do punho e a da calibração mão-olho.
2. Resolva $J(\mathbf q)\,\dot{\mathbf q}=\mathbf v$, com o Jacobiano do braço. Perto de singularidade, use a versão amortecida.
3. Limite a velocidade de cada junta. Se uma passar, reduza **todas** na mesma proporção, para não mudar a direção.
4. Perdeu a etiqueta de vista? **Pare.** Não continue com a última velocidade.

O passo 4 parece óbvio até o dia em que a própria garra tapa a câmera, no último centímetro. Por isso o final costuma ser às cegas, curto e devagar, com um sensor de força para sentir o toque.

## Onde isso falha

- **Alvo que sai da imagem.** Sem alvo, sem controle. Comece com ele perto do centro e limite a velocidade de giro.
- **Cantos trocados.** Se o programa confundir o canto 1 com o 3, vai buscar uma pose errada com toda a dedicação. Etiquetas como as ArUco dizem qual canto é qual.
- **Copo liso e redondo.** Não tem quatro cantos. Aí se usa o centro e o tamanho na imagem, e se controla menos coisas: anda, mas não gira.
- **Mínimos locais.** Com oito equações e seis velocidades, há poses em que os erros se cancelam e o comando dá zero sem ter chegado. Confira o erro no fim, não só se o braço parou.
- **Câmera perfeita demais.** Aqui não teve ruído nos pixels nem motor com inércia. No robô real, os dois aparecem.

## Experimento

Em `recuo.py`, comece com a etiqueta girada 180° exatos. Preveja: por onde os cantos vão passar? O que acontece com a altura? Depois tente resolver sem trocar de método, girando em duas etapas, com um alvo intermediário de 90°.

<details>

<summary>O que aconteceu aqui</summary>

Pela imagem, os cantos tentam ir em linha reta, e a linha reta passa pelo centro. Para juntar os quatro no centro, a câmera recua sem parar. Na conta, foi até números absurdos.

Em duas etapas de 90° funciona: ela recua até 58 cm em cada uma e termina com erro de 0,03 px. O caminho pela pose nem recua, fica nos 40 cm.

</details>

## Treino rápido

1. Foco de 600 px, mesa a 0,4 m, erro de 30 px. Quantos centímetros faltam?
2. Com ganho de 2 por segundo, qual a velocidade no item 1?
3. A câmera anda para a direita. Para que lado o copo anda na imagem?
4. A câmera só gira. O $Z$ importa?
5. Quantas linhas tem $L$ com quatro pontos? E quantas colunas?
6. Atraso de 50 ms. Que ganho chega sem balançar, pela regra?

<details>
<summary>Respostas do treino</summary>

1. $0{,}4\times30/600=0{,}02$ m: 2 cm
2. 4 cm/s
3. Para a esquerda
4. Não. Só a parte de andar é dividida por $Z$
5. 8 linhas e 6 colunas
6. $0{,}37/0{,}05\approx7{,}4$ por segundo

</details>

## Exercícios

**1.** Deduza a linha de $\dot y$ da matriz de interação.

<details>
<summary>Resposta 1</summary>

$\dot Y=-v_y-\omega_zX+\omega_xZ$ e $\dot Z=-v_z-\omega_xY+\omega_yX$. Então $\dot y=(\dot Y-y\dot Z)/Z=-v_y/Z+y\,v_z/Z+(1+y^2)\,\omega_x-xy\,\omega_y-x\,\omega_z$. É a segunda linha de $L$.

</details>

**2.** No exemplo da mesa, a câmera está torta de um ângulo $\alpha$. Mostre que "olhar enquanto vai" chega se $|\alpha|<90°$, com ganho pequeno.

<details>
<summary>Resposta 2</summary>

O erro obedece a $\dot{\mathbf e}=-g\,R(\alpha)\,\mathbf e$. A derivada de $|\mathbf e|^2$ é $2\,\mathbf e\cdot\dot{\mathbf e}=-2g\cos\alpha\,|\mathbf e|^2$. É negativa enquanto o cosseno for positivo. A rotação só entorta o caminho em espiral. Com fotos a cada 33 ms, o limite fica um pouco abaixo de 90°, e quanto maior o ganho, menor ele é.

</details>

**3.** Por que "olhar e ir" errou 43 mm? Calcule pela geometria.

<details>
<summary>Resposta 3</summary>

O programa andou $1{,}1\,R\,\mathbf d$ em vez de $\mathbf d$, com $|\mathbf d|=0{,}316$ m. O erro é $|\mathbf d|\sqrt{1+1{,}1^2-2\times1{,}1\cos5°}=0{,}316\times0{,}136\approx0{,}043$ m. Sozinha, a altura errada daria 32 mm; o ângulo, 28 mm.

</details>

**4.** Uma etiqueta está de frente e centrada. A câmera anda só para a frente. O que acontece com os quatro cantos? E com o centro?

<details>
<summary>Resposta 4</summary>

Só sobram os termos $\dot x=x\,v_z/Z$ e $\dot y=y\,v_z/Z$: cada canto foge do centro, em linha reta. No centro, $x=y=0$, e nada se mexe. Por isso o tamanho da etiqueta, e não a posição, é que informa a distância.

</details>

**5.** O detector de [redes convolucionais](/visao/redes-convolucionais/) erra 0,2 px, e a mesa está a 0,5 m com foco de 600 px. A garra precisa de 2 mm. A imagem é o gargalo?

<details>
<summary>Resposta 5</summary>

$0{,}5\times0{,}2/600\approx0{,}17$ mm. Não é. O que sobra é folga do braço, atraso, a posição da garra em relação à câmera e o último trecho às cegas. Antes de comprar uma câmera melhor, meça esses quatro.

</details>

**Próximo:** [11.7 · A garra: segurar sem derrubar](/visao/garra/)
