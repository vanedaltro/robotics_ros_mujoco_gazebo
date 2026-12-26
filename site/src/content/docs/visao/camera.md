---
title: "11.1 · Câmera: do mundo ao pixel, e a volta"
description: "O programa achou o copo: está no pixel (412, 305). Ótimo. O braço quer saber em centímetros. E agora?"
---

O programa achou o copo: está no pixel (412, 305). Ótimo. O braço quer saber em centímetros. E agora?

Agora falta traduzir. Um pixel não é um lugar, é uma **direção**: "o copo está em algum ponto desta linha". Para virar centímetro, é preciso saber como a câmera dobra a luz, onde ela está presa e em que superfície o copo está apoiado.

Neste capítulo você faz a conta de ida, do mundo para a imagem, a conta de volta, da imagem para a mesa, e descobre como calibrar a câmera sem cair na pegadinha mais comum.

**Antes de começar:** [Matrizes](/matematica/matrizes/), [Ângulos e triângulos](/matematica/triangulos-e-angulos/), [Rotações em 3D](/bracos/rotacoes-3d/) e a ideia de mínimos quadrados, de [Mínimos quadrados e SVD](/matematica/minimos-quadrados/).

## Como o mundo vira pixel?

Imagine uma caixa escura com um furinho. A luz de cada ponto do mundo passa pelo furo e segue reto. É o modelo **pinhole**, "buraco de alfinete". O furo se chama **centro óptico**.

Prenda três eixos nele, como manda o costume em visão: $X$ para a direita, $Y$ para **baixo** e $Z$ para a frente. O $Y$ aponta para baixo porque as linhas da imagem são contadas de cima para baixo.

Um ponto a $X$ metros para o lado e $Z$ metros à frente forma um triângulo com o centro óptico. O mesmo triângulo, encolhido, aparece dentro da câmera. Triângulos semelhantes têm a mesma proporção, então o desvio na imagem é $f\,X/Z$:

$$
u=f_x\frac XZ+c_x,\qquad v=f_y\frac YZ+c_y
$$

- $u$ é a coluna e $v$ é a linha, em pixels, a partir do canto de cima à esquerda.
- $f$ é a **distância focal**, em pixels. Lente mais "zoom", $f$ maior. Quase sempre $f_x\approx f_y$.
- $(c_x,c_y)$ é o pixel para onde o eixo $Z$ aponta, perto do meio da imagem.

**Na mão.** Imagem de 640 × 480, $f=600$, centro em (320, 240). Um ponto 10 cm à direita, 5 cm abaixo e 1 m à frente:

$$
u=600\cdot\frac{0{,}10}{1}+320=380,\qquad v=600\cdot\frac{0{,}05}{1}+240=270
$$

Leve o ponto para 2 m e o desvio cai pela metade: (350, 255). É por isso que coisa longe parece pequena.

O $f$ também diz quanto a câmera enxerga. Meia imagem são 320 pixels, e o ângulo até a borda tem tangente $320/f$. O **campo de visão** horizontal é $2\arctan(320/600)\approx56°$.

As duas contas cabem em uma matriz, a **matriz da câmera**:

$$
K=\begin{bmatrix}f_x&0&c_x\\0&f_y&c_y\\0&0&1\end{bmatrix},\qquad
\begin{bmatrix}u\,Z\\v\,Z\\Z\end{bmatrix}=K\begin{bmatrix}X\\Y\\Z\end{bmatrix}
$$

Multiplique e depois divida pelo terceiro número. Essa divisão é a perspectiva inteira.

```python
import numpy as np

K = np.array([[600.0, 0, 320],      # f, em pixels, e o centro da imagem de 640 x 480
              [0, 600.0, 240],
              [0, 0, 1]])

def projetar(P):
    """Pontos no referencial da câmera, em metros, um por linha -> pixels."""
    q = np.atleast_2d(P) @ K.T
    return q[:, :2] / q[:, 2:]

print("a 1 m:", projetar([0.10, 0.05, 1.0])[0])
print("a 2 m:", projetar([0.10, 0.05, 2.0])[0])
print("dobro do tamanho, dobro da distância:", projetar([0.20, 0.10, 2.0])[0])
```

```text
a 1 m: [380. 270.]
a 2 m: [350. 255.]
dobro do tamanho, dobro da distância: [380. 270.]
```

Olhe a terceira linha. Um objeto com o dobro do tamanho, ao dobro da distância, cai **no mesmo pixel**. A divisão por $Z$ jogou a distância fora, e nenhuma conta traz de volta só com essa foto:

<cena-3d nome="mundo-vira-pixel"></cena-3d>

Casa ou maquete? A câmera não sabe. Para recuperar a distância, precisa de mais uma informação: uma segunda câmera, um tamanho conhecido ou um plano conhecido.

## Do pixel de volta para a mesa

O robô de bancada costuma ter a informação que falta: o objeto está **em cima da mesa**.

Primeiro, faça a conta ao contrário e transforme o pixel em uma direção. É o **raio**:

$$
\mathbf r=K^{-1}\begin{bmatrix}u\\v\\1\end{bmatrix}=\begin{bmatrix}(u-c_x)/f_x\\(v-c_y)/f_y\\1\end{bmatrix}
$$

Depois, gire esse raio para os eixos da base do robô, com a rotação $R$ da câmera, e saia andando a partir de onde a câmera está, $\mathbf C$:

$$
\mathbf P=\mathbf C+\lambda\,R\,\mathbf r
$$

Falta saber quanto andar, o $\lambda$. A mesa responde: pare quando a altura for zero. Com $C_z$ a altura da câmera, $\lambda=-C_z/(R\,\mathbf r)_z$.

**Na mão.** Câmera 60 cm acima da mesa, inclinada 45° para baixo. O pixel do centro olha direto para a frente da câmera. Com 45°, ele anda na horizontal o mesmo que desce: bate na mesa a 60 cm.

```python
import numpy as np

K = np.array([[600.0, 0, 320], [0, 600.0, 240], [0, 0, 1]])

ALTURA, INCLINACAO = 0.60, np.radians(45)      # câmera 60 cm acima da mesa, olhando 45° para baixo
c, s = np.cos(INCLINACAO), np.sin(INCLINACAO)
# Colunas: para onde apontam a direita, o baixo e a frente da câmera, vistos da base do robô.
R = np.array([[0, -s, c],
              [-1, 0, 0],
              [0, -c, -s]])
C = np.array([0, 0, ALTURA])

def para_pixel(P):
    x, y, z = K @ R.T @ (np.asarray(P, float) - C)
    return np.array([x / z, y / z])

def para_mesa(u, v, altura=0.0):
    """Onde o raio do pixel cruza o plano z = altura."""
    raio = R @ np.linalg.solve(K, [u, v, 1])
    if raio[2] >= 0:
        raise ValueError("esse pixel olha para o horizonte, não para a mesa")
    return C + raio * (altura - C[2]) / raio[2]

print("centro da imagem:", para_mesa(320, 240).round(3))
print("pixel (412, 305):", para_mesa(412, 305).round(3))
print("ida e volta:", para_pixel(para_mesa(412, 305)).round(6))
for v in (440, 240, 40):
    passo = para_mesa(320, v - 1)[0] - para_mesa(320, v)[0]
    print(f"linha {v:3}: x = {para_mesa(320, v)[0]:.2f} m, um pixel vale {1000 * passo:.1f} mm")

topo = para_pixel([0.60, 0, 0.05])             # tampa de um copo de 5 cm, a 60 cm do robô
print("tampa do copo, tratada como mesa:", para_mesa(*topo).round(3))
print("tampa do copo, na altura certa:  ", para_mesa(*topo, altura=0.05).round(3))
```

```text
centro da imagem: [0.6 0.  0. ]
pixel (412, 305): [ 0.483 -0.117  0.   ]
ida e volta: [412. 305.]
linha 440: x = 0.30 m, um pixel vale 1.1 mm
linha 240: x = 0.60 m, um pixel vale 2.0 mm
linha  40: x = 1.20 m, um pixel vale 4.5 mm
tampa do copo, tratada como mesa: [0.655 0.    0.   ]
tampa do copo, na altura certa:   [0.6  0.   0.05]
```

O copo do começo está a 48 cm para a frente e 12 cm para a direita (o $y$ da base aponta para a esquerda). O braço já tem para onde ir.

Repare em duas coisas.

**Um pixel não vale sempre o mesmo.** Perto, 1,1 mm. No fundo da mesa, 4,5 mm. O fundo está mais longe, e o raio chega mais deitado. Se precisar de precisão, traga o objeto para perto ou a câmera para cima dele.

**A altura engana.** A tampa de um copo de 5 cm, tratada como se estivesse na mesa, aparece 5,5 cm mais longe do que está. A garra fecharia no vazio, atrás do copo:

<cena-3d nome="pixel-vira-mesa"></cena-3d>

Dois consertos: use a altura certa no plano, ou mire na base do objeto, onde ele toca a mesa.

## A lente entorta

O furinho é um modelo. Câmera de verdade tem lente, e lente barata curva as linhas retas perto da borda. Chama-se **distorção radial**: cada ponto é puxado para o centro, ou empurrado para fora, conforme a distância $r$ até ele.

Escreva o ponto sem a escala da câmera, $x=X/Z$ e $y=Y/Z$, com $r^2=x^2+y^2$. A lente entrega

$$
x_t=x\,(1+k_1r^2+k_2r^4),\qquad y_t=y\,(1+k_1r^2+k_2r^4)
$$

e só depois entram $f$ e o centro. Com $k_1$ negativo, a imagem estufa como um barril.

E para desfazer? Não há fórmula simples de volta. Então chute que o ponto certo é o próprio ponto torto, calcule o fator, divida, e repita com o resultado:

```python
import numpy as np

F, CX, CY, K1, K2 = 600.0, 320.0, 240.0, -0.25, 0.08

def entortar(x, y):
    r2 = x * x + y * y
    fator = 1 + K1 * r2 + K2 * r2 * r2
    return x * fator, y * fator

def endireitar(xt, yt, voltas=20):
    """A conta de ida não tem volta pronta: chute, confira e corrija."""
    x, y = xt, yt
    for _ in range(voltas):
        r2 = x * x + y * y
        fator = 1 + K1 * r2 + K2 * r2 * r2
        x, y = xt / fator, yt / fator
    return x, y

for u, v in ((320, 240), (420, 240), (620, 240), (640, 480)):
    x, y = (u - CX) / F, (v - CY) / F
    xt, yt = entortar(x, y)
    ut, vt = CX + F * xt, CY + F * yt
    xr, yr = endireitar(xt, yt)
    print(f"({u}, {v}) aparece em ({ut:.1f}, {vt:.1f}): {np.hypot(ut - u, vt - v):4.1f} px de erro"
          f"   endireitado: ({CX + F * xr:.1f}, {CY + F * yr:.1f})")
```

```text
(320, 240) aparece em (320.0, 240.0):  0.0 px de erro   endireitado: (320.0, 240.0)
(420, 240) aparece em (419.3, 240.0):  0.7 px de erro   endireitado: (420.0, 240.0)
(620, 240) aparece em (602.8, 240.0): 17.2 px de erro   endireitado: (620.0, 240.0)
(640, 480) aparece em (609.5, 457.1): 38.1 px de erro   endireitado: (640.0, 480.0)
```

No meio da imagem, menos de um pixel. No canto, 38. Na nossa câmera inclinada, isso são vários centímetros na mesa.

<cena-3d nome="lente-torta"></cena-3d>

Em lente comum, a correção converge em poucas voltas. Em lente olho de peixe, este modelo não serve: a OpenCV tem outro, no módulo `fisheye`.

A regra prática: **primeiro endireite o pixel, depois faça o raio**.

## De onde saem esses números?

De uma **calibração**. Imprima um xadrez com quadrados de tamanho conhecido, cole em algo bem plano e tire umas 15 fotos em posições variadas. O programa conhece os cantos em milímetros e vê os cantos em pixels. Falta achar $f$, o centro, a distorção e a posição do xadrez em cada foto que melhor explicam tudo.

"Melhor" é o de sempre, mínimos quadrados: diminuir a distância entre o canto visto e o canto previsto. Essa distância é o **erro de reprojeção**.

Aqui vamos inventar as fotos, para conhecer a verdade e poder conferir. Instale a biblioteca com `pip install opencv-python`. A saída é da versão 4.11.

```python
import cv2
import numpy as np

K = np.array([[600.0, 0, 322], [0, 600.0, 238], [0, 0, 1]])     # a verdade, que o programa não conhece
LENTE = np.array([-0.25, 0.08, 0, 0, 0])
xadrez = np.array([[25 * i - 100, 25 * j - 62.5, 0] for j in range(6) for i in range(9)], np.float32)   # mm

def fotografar(rng, inclinacao, quantas=15):
    """Cantos do xadrez em cada foto, com 0,2 px de ruído."""
    fotos = []
    while len(fotos) < quantas:
        giro = np.append(rng.uniform(-inclinacao, inclinacao, 2), rng.uniform(-0.3, 0.3))
        lugar = np.array([rng.uniform(-120, 120), rng.uniform(-90, 90), rng.uniform(350, 600)])
        cantos = cv2.projectPoints(xadrez, giro, lugar, K, LENTE)[0]
        if cantos.min() > 0 and cantos[..., 0].max() < 640 and cantos[..., 1].max() < 480:
            fotos.append((cantos + rng.normal(0, 0.2, cantos.shape)).astype(np.float32))
    return fotos

def calibrar(fotos):
    return cv2.calibrateCamera([xadrez] * len(fotos), fotos, (640, 480), None, None, flags=cv2.CALIB_FIX_K3)

for nome, inclinacao in (("inclinado até 35°", 0.6), ("quase de frente, 1°", 0.02)):
    print(nome)
    for semente in range(3):
        erro, k, lente, *_ = calibrar(fotografar(np.random.default_rng(semente), inclinacao))
        print(f"  reprojeção {erro:.2f} px   f = {k[0, 0]:.1f} e {k[1, 1]:.1f}   centro ({k[0, 2]:.1f}, {k[1, 2]:.1f})   k1 = {lente[0, 0]:.3f}")
```

```text
inclinado até 35°
  reprojeção 0.28 px   f = 600.0 e 600.4   centro (323.8, 236.4)   k1 = -0.244
  reprojeção 0.28 px   f = 601.7 e 601.4   centro (318.5, 239.5)   k1 = -0.255
  reprojeção 0.28 px   f = 598.6 e 598.6   centro (322.2, 236.8)   k1 = -0.251
quase de frente, 1°
  reprojeção 0.28 px   f = 561.4 e 561.5   centro (310.5, 230.3)   k1 = -0.212
  reprojeção 0.28 px   f = 814.9 e 814.9   centro (324.8, 239.2)   k1 = -0.472
  reprojeção 0.28 px   f = 396.8 e 396.8   centro (329.5, 230.3)   k1 = -0.110
```

Pare e olhe com calma. O erro de reprojeção é **0,28 px nos seis casos**. Parecem seis calibrações excelentes. Só que nas três de baixo o foco saiu 561, 815 e 397. O certo é 600.

O que houve? Com o xadrez sempre de frente, todos os cantos estão à mesma distância, e a imagem só depende da razão $f/Z$. Foco maior e xadrez mais longe dão a mesma foto. É o gigante da primeira cena, de novo. Quem separa os dois é a inclinação, porque aí um lado do xadrez fica mais perto que o outro:

<cena-3d nome="xadrez-de-frente"></cena-3d>

Moral: erro de reprojeção baixo diz que o modelo explica **as suas fotos**. Não diz que o foco está certo. Para uma boa calibração:

1. Incline o xadrez para todos os lados, uns 20° a 45°.
2. Leve o xadrez até os cantos da imagem. É lá que a distorção aparece.
3. Trave o foco e a resolução. Foco automático muda o $f$ a cada foto.
4. Confira com algo que não entrou na conta: meça um objeto de tamanho conhecido.

## E onde a câmera está?

Falta achar $R$ e $\mathbf C$. Medir com trena e transferidor não basta: 1° de erro no ângulo desloca a imagem uns 10 pixels e, no centro, cada um vale 2 mm. São 2 cm de erro na mesa.

Melhor pedir ajuda ao próprio braço. Faça marcas na mesa, encoste a ponta em cada uma e anote a posição que o robô informa. Depois ache as mesmas marcas na imagem. Com os pares, a função `solvePnP` calcula a pose da câmera **na base do robô**, que é o que a gente queria.

```python
import cv2
import numpy as np

rng = np.random.default_rng(0)
K = np.array([[600.0, 0, 320], [0, 600.0, 240], [0, 0, 1]])
c = s = np.sqrt(0.5)
R = np.array([[0, -s, c], [-1, 0, 0], [0, -c, -s]])             # a verdade, igual à do programa da mesa
C = np.array([0, 0, 0.60])

# Oito marcas na mesa. O robô encosta a ponta em cada uma (erro de 1 mm) e a câmera as vê (0,3 px).
marcas = np.array([[x, y, 0] for x in (0.45, 0.60, 0.75, 0.90) for y in (-0.15, 0.15)])
q = (marcas - C) @ R @ K.T
pixels = q[:, :2] / q[:, 2:] + rng.normal(0, 0.3, (8, 2))
tocadas = marcas + rng.normal(0, 0.001, marcas.shape)

_, giro, t = cv2.solvePnP(tocadas, pixels, K, None)
Rcb = cv2.Rodrigues(giro)[0]                                    # base -> câmera
onde = (-Rcb.T @ t).ravel()
print("câmera em", onde.round(3), "m")
print(f"erro de lugar {1000 * np.linalg.norm(onde - C):.1f} mm, de ângulo {np.degrees(np.linalg.norm(cv2.Rodrigues(Rcb @ R)[0])):.2f}°")

def para_mesa(u, v):
    raio = Rcb.T @ np.linalg.solve(K, [u, v, 1])
    return onde - raio * onde[2] / raio[2]

alvo = np.array([0.70, 0.05, 0])
q = K @ R.T @ (alvo - C)
print("alvo em", alvo, "  calculado em", para_mesa(*(q[:2] / q[2])).round(4))
```

```text
câmera em [ 0.002 -0.003  0.602] m
erro de lugar 4.2 mm, de ângulo 0.34°
alvo em [0.7  0.05 0.  ]   calculado em [0.7004 0.0497 0.    ]
```

A câmera saiu 4 mm fora do lugar, com 0,34° de erro. Mesmo assim, o alvo na mesa errou meio milímetro. Os dois erros se compensam perto das marcas, porque foi ali que o ajuste aconteceu. Longe delas, não conte com isso. Espalhe as marcas por toda a área em que o braço vai trabalhar.

E se a câmera estiver no punho do robô, andando junto? Aí o que fica fixo é a posição dela em relação à garra. Achar essa transformação é a **calibração mão-olho**, e a OpenCV faz com `calibrateHandEye`, a partir de várias poses do braço olhando o mesmo xadrez.

## Onde isso falha

- **Mudou a resolução, mudou o $K$.** Reduzir a imagem pela metade divide $f$, $c_x$ e $c_y$ por dois. Recortar muda só o centro.
- **Pixel atrasado.** A imagem mostra o passado. Com 50 ms de atraso, um objeto numa esteira a 0,2 m/s já andou 1 cm.
- **Borrão e obturador rolante.** Muitas câmeras leem a imagem linha por linha. Se o robô se mexe, o objeto entorta, e nenhum $k_1$ explica isso.
- **Esbarrão.** Alguém encostou no suporte, e a pose da câmera não vale mais. Deixe uma marca fixa na mesa e confira o pixel dela toda manhã.
- **Mesa que não é plana.** O raio para no plano da conta, não na mesa de verdade.

## Experimento

No programa da mesa, incline a câmera para 80°, quase olhando reto para baixo. Preveja antes: quanto vale um pixel no alto e embaixo da imagem? E o erro da tampa do copo, muda? (Pense no raio, não na foto.) Depois traga o copo para 20 cm do robô e compare. Por fim, tente 15° e veja a mensagem de erro aparecer.

<details>

<summary>O que aconteceu aqui</summary>

A 80°, um pixel vale 0,9 mm embaixo e 1,2 mm no alto. Quase igual, contra 1,1 e 4,5 mm com a câmera a 45°.

O erro da tampa não muda: continua em 5,5 cm. O raio sai da mesma câmera e passa pela mesma tampa, não importa para onde ela olha. Com o copo a 20 cm, o erro cai para 1,8 cm, porque o raio desce mais em pé.

A 15°, o alto da foto olha acima do horizonte. O raio nunca encontra a mesa, e o programa avisa.

</details>

## Treino rápido

Use $f=600$ e centro (320, 240).

1. Em que pixel cai o ponto $(0,0,3)$?
2. E o ponto $(-0{,}2,\ 0,\ 1)$?
3. Quantos pixels tem um objeto de 10 cm, de frente, a 2 m?
4. A 1,2 m de distância, quanto vale um pixel, de lado?
5. Que $f$ dá 90° de campo de visão em 640 colunas?
6. O ponto $(0{,}1,\ 0,\ -1)$ está atrás da câmera. O que a fórmula responde?

<details>
<summary>Respostas do treino</summary>

1. (320, 240), o centro
2. $u=320-120=200$, $v=240$
3. $600\times0{,}10/2=30$
4. $Z/f=1{,}2/600=2$ mm
5. $320/\tan45°=320$
6. Responde (260, 240), sem reclamar. Confira $Z>0$ antes de projetar

</details>

## Exercícios

**1.** Um cubo de 8 cm aparece com 60 pixels de largura, de frente. A que distância está? Se a medida em pixels errar por 1, quanto erra a distância?

<details>
<summary>Resposta 1</summary>

$Z=fL/w=600\times0{,}08/60=0{,}80$ m. Com 61 pixels daria 0,787 m: 1,3 cm de erro. Tamanho conhecido também vira trena, só que uma trena sensível.

</details>

**2.** Mostre que o xadrez de frente não separa $f$ de $Z$.

<details>
<summary>Resposta 2</summary>

De frente, todos os cantos têm o mesmo $Z$. Então $u-c_x=(f/Z)\,X$. Troque $f$ por $2f$ e $Z$ por $2Z$: a razão não muda, e nenhum pixel sai do lugar. Os dados só conhecem $f/Z$. Com o xadrez inclinado, cada linha tem um $Z$ diferente, e dobrar todos exigiria um xadrez com o dobro do tamanho.

</details>

**3.** Deduza quanto um copo de altura $h$ aparece deslocado, quando a câmera está a uma altura $H$ e a tampa está a uma distância $x$ na horizontal.

<details>
<summary>Resposta 3</summary>

O raio desce $H-h$ enquanto anda $x$. Até a mesa ele desce $H$ e anda $xH/(H-h)$. O erro é $xH/(H-h)-x=xh/(H-h)$. Com $x=60$, $h=5$ e $H=60$ cm: $300/55\approx5{,}5$ cm, igual ao programa. Com $x=0$, câmera bem em cima do copo, o erro é zero.

</details>

**4.** Uma câmera inclinada de $\theta$ está a uma altura $H$. Mostre que, no centro da imagem, um pixel vale $H/(f\operatorname{sen}^2\theta)$ para a frente.

<details>
<summary>Resposta 4</summary>

O raio com inclinação $\alpha$ toca a mesa em $x=H\cos\alpha/\operatorname{sen}\alpha$. A derivada é $dx/d\alpha=-H/\operatorname{sen}^2\alpha$. No centro, um pixel é um ângulo de $1/f$ radiano. O tamanho é $H/(f\operatorname{sen}^2\theta)$: com 45°, $0{,}6/(600\times0{,}5)=2$ mm. Com 20°, 8,5 mm. Câmera deitada mede mal para a frente.

</details>

**5.** O robô anda de lado a 0,5 m/s, e a câmera deixa a luz entrar por 10 ms. Quantos pixels borra um objeto a 1 m?

<details>
<summary>Resposta 5</summary>

Em 10 ms ele anda 5 mm: $600\times0{,}005/1=3$ pixels. Pare antes de fotografar, acenda mais luz ou diminua a exposição.

</details>

**Próximo:** [11.2 · Achar o objeto: redes convolucionais](/visao/redes-convolucionais/)
