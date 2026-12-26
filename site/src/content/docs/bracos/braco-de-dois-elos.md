---
title: "4.3 · Dois elos, uma ponta: cinemática direta"
description: "Estique o braço para a frente e feche os olhos. Você sabe onde está a sua mão, sem olhar. O cérebro leu os ângulos do ombro e do cotovelo e fez a conta. Um robô…"
---

Estique o braço para a frente e feche os olhos. Você sabe onde está a sua mão, sem olhar. O cérebro leu os ângulos do ombro e do cotovelo e fez a conta. Um robô precisa da mesma conta, e a dele tem de caber em quatro linhas de código.

**Sabendo os ângulos das juntas, onde está a ponta?** Ande pelo primeiro elo, na direção dele. Depois ande pelo segundo, na direção dele. A ponta é a soma dos dois passos. Isso é a **cinemática direta**: dos ângulos para a posição.

**Antes de começar:** [soma de vetores](/matematica/vetores/), [seno e cosseno](/matematica/triangulos-e-angulos/) e, no fim, as [poses no plano](/robos-moveis/referenciais-no-plano/).

## Onde fica o zero?

Esta é a pergunta que mais economiza tempo de depuração em braços. Neste capítulo e nos próximos, até a força na ponta:

* o ângulo $a$, do ombro, é medido a partir da **horizontal** (eixo x), positivo no sentido anti-horário;
* o ângulo $b$, do cotovelo, é medido a partir do **prolongamento do primeiro elo**. Com $b=0$, o braço está esticado, esteja ele apontado para onde estiver.

![À esquerda, os zeros dos dois ângulos. À direita, tudo o que a ponta alcança com elos de 0,3 e 0,2 m: um disco com um buraco no meio.](/midia/dois-elos-angulos.png)

O segundo ângulo é **relativo** porque é isso que o motor do cotovelo sente: ele vive preso no primeiro elo e só enxerga a dobra. Em relação à sala, o segundo elo aponta para $a+b$.

:::note

Quando chegarmos à gravidade, o zero do primeiro ângulo passará para a vertical de baixo, onde o braço descansa. Cada capítulo avisa qual zero está usando. Ao copiar uma fórmula de braço de qualquer lugar, confira isso antes de tudo.

:::

## A conta com números redondos

Uma perna com coxa e canela de 0,3 m. Ombro (ou quadril, tanto faz) a 0° e cotovelo a 90°.

Primeiro elo: aponta para a direita, termina em (0,3; 0). Segundo elo: aponta para 0° + 90° = 90°, ou seja, para cima. Mais 0,3 m em y. A ponta fica em **(0,3; 0,3) m**.

## Para qualquer ângulo

Um passo de comprimento $l$ na direção $\theta$ vale $(l\cos\theta,\;l\operatorname{sen}\theta)$. São dois passos, um a $a$ e outro a $a+b$:

$$
x=l_1\cos a+l_2\cos(a+b),\qquad y=l_1\operatorname{sen}a+l_2\operatorname{sen}(a+b)
$$

Os comprimentos $l_1$ e $l_2$ estão em metros e os ângulos em radianos.

![O segundo elo parte de onde o primeiro termina. A numeração na imagem é de uma edição anterior.](/midia/b25.png)

A cena está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **09:36**.

```python
import numpy as np

def cotovelo_e_ponta(a, b, elo1=0.3, elo2=0.3):
    cotovelo = elo1 * np.array([np.cos(a), np.sin(a)])
    ponta = cotovelo + elo2 * np.array([np.cos(a + b), np.sin(a + b)])
    return cotovelo, ponta

for graus in [(0, 0), (0, 90), (30, 60), (90, -90), (0, 180)]:
    a, b = np.radians(graus)
    cotovelo, ponta = cotovelo_e_ponta(a, b)
    print(f"a = {graus[0]:3}°  b = {graus[1]:4}°   cotovelo ({cotovelo[0]:.3f}, {cotovelo[1]:.3f})   ponta ({ponta[0]:.3f}, {ponta[1]:.3f}) m")
```

Saída:

```
a =   0°  b =    0°   cotovelo (0.300, 0.000)   ponta (0.600, 0.000) m
a =   0°  b =   90°   cotovelo (0.300, 0.000)   ponta (0.300, 0.300) m
a =  30°  b =   60°   cotovelo (0.260, 0.150)   ponta (0.260, 0.450) m
a =  90°  b =  -90°   cotovelo (0.000, 0.300)   ponta (0.300, 0.300) m
a =   0°  b =  180°   cotovelo (0.300, 0.000)   ponta (0.000, 0.000) m
```

Olhe a segunda e a quarta linhas. Posturas diferentes, mesma ponta. Isso vai virar o assunto do próximo capítulo.

## E se só o cotovelo girar?

Trave o ombro. O cotovelo fica parado e a ponta desenha um arco de raio $l_2$ em volta dele. Trave o cotovelo e gire o ombro: a ponta desenha um arco em volta do ombro, com raio igual à distância entre os dois.

![A curva laranja é o caminho da ponta quando só a segunda junta gira. A numeração na imagem é de uma edição anterior.](/midia/a08.png)

A versão 3D dessa cena abre o vídeo [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4), em **00:00**.

Esses dois arcos são a semente do [Jacobiano](/bracos/jacobiano/).

## Até onde a ponta vai?

Esticado, o braço alcança $l_1+l_2$. Dobrado sobre si, chega a $|l_1-l_2|$ do ombro. Entre uma coisa e outra, dobrar o cotovelo passa por todas as distâncias; girar o ombro leva a qualquer direção. O alcance é um disco furado, uma **coroa**. O furo só some quando os elos são iguais. Vamos conferir na base do sorteio:

```python
sorteio = np.random.default_rng(0)
for elo1, elo2 in [(0.3, 0.3), (0.3, 0.2)]:
    distancias = []
    for a, b in sorteio.uniform(-np.pi, np.pi, (20000, 2)):
        distancias.append(np.linalg.norm(cotovelo_e_ponta(a, b, elo1, elo2)[1]))
    print(f"elos {elo1} e {elo2} m: distância mínima {min(distancias):.3f} m, máxima {max(distancias):.3f} m")
```

Saída:

```
elos 0.3 e 0.3 m: distância mínima 0.000 m, máxima 0.600 m
elos 0.3 e 0.2 m: distância mínima 0.100 m, máxima 0.500 m
```

Mexa em uma junta de cada vez e siga os dois arcos. O claro é o limite do alcance; o tracejado azul gira em volta do ombro, e o laranja, em volta do cotovelo.

<cena-3d nome="um-elo-depois-o-outro"></cena-3d>

**Mude e preveja:** limite o cotovelo entre 0° e 150°, como em um joelho de verdade. O que acontece com o furo e com a borda? Desenhe antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

A borda fica igual: o braço ainda estica até 60 cm. O furo é que aparece. Com os dois elos de 30 cm, a ponta não chega mais perto que 15,5 cm do ombro, porque o cotovelo não fecha até o fim.

</details>

## O mesmo resultado com poses

Seno e cosseno à mão funcionam para dois elos. Para seis, viram sopa de letrinhas. A saída é dar uma pose a cada elo e multiplicar: "gire de $a$, ande $l_1$; gire de $b$, ande $l_2$".

```python
def pose(angulo, x):
    """Gira de 'angulo' e depois anda x ao longo do elo girado."""
    c, s = np.cos(angulo), np.sin(angulo)
    return np.array([[c, -s, x * c], [s, c, x * s], [0, 0, 1]])

a, b = np.radians([30, 60])
T = pose(a, 0.3) @ pose(b, 0.3)
print("ponta:", T[:2, 2].round(3), "  orientação do último elo:", round(np.degrees(np.arctan2(T[1, 0], T[0, 0]))), "graus")
```

Saída:

```
ponta: [0.26 0.45]   orientação do último elo: 90 graus
```

Mesma ponta da terceira linha lá de cima, com um brinde: a orientação do último elo, útil quando há uma garra na mão. É essa ideia que cresce em [Braço 3R e Denavit–Hartenberg](/bracos/denavit-hartenberg/).

## Onde isso falha

A conta acredita nos ângulos e nos comprimentos que você der. Encoder com o zero torto em 1° desloca a ponta em centímetros quando o braço é longo. Além disso, elos reais dobram com carga e engrenagens têm folga. A cinemática direta diz onde a ponta **deveria** estar.

## Treino rápido

1. Elos de 0,3 m, a = 90° e b = 0. Onde está a ponta?
2. E com a = 90° e b = 90°?
3. Com a = 20° e b = 30°, para onde aponta o segundo elo?
4. Elos de 0,5 e 0,2 m. Qual o alcance e qual o furo?
5. Ombro travado e só o cotovelo gira. Qual o raio do arco da ponta?

<details>

<summary>Respostas do treino</summary>

1. Em (0; 0,6) m.
2. Em (−0,3; 0,3) m.
3. Para 50°.
4. Alcance de 0,7 m e furo de 0,3 m.
5. O comprimento do segundo elo.

</details>

## Exercícios

**1.** Elos de 0,3 m, $a$ = 45° e $b$ = −45°. Onde está a ponta?

**2.** Um colega mediu os ângulos dos dois elos em relação à horizontal: 30° e 60°. Quais são $a$ e $b$? O que acontece se ele colocar 30 e 60 direto no código?

**3.** Elos de 0,4 e 0,2 m. Qual o alcance máximo e o tamanho do furo?

**4.** Com o braço esticado (elos de 0,3 m), quanto a ponta se desloca com 1° de erro no ombro? E no cotovelo?

<details>

<summary>Resposta 1</summary>

O segundo elo aponta para 0°. x = 0,3 cos 45° + 0,3 = 0,512 e y = 0,3 sen 45° = 0,212. Ponta em **(0,512; 0,212) m**.

</details>

<details>

<summary>Resposta 2</summary>

a = 30° e b = 60° − 30° = **30°**. A ponta certa é (0,410; 0,410) m. Com 30 e 60 direto, o código responde (0,260; 0,450) m: os 30° do ombro entram duas vezes, e o segundo elo aponta para 90° em vez de 60°.

</details>

<details>

<summary>Resposta 3</summary>

Máximo de 0,6 m. O furo tem raio de |0,4 − 0,2| = 0,2 m.

</details>

<details>

<summary>Resposta 4</summary>

Arco = raio × ângulo. No ombro: 0,6 × 0,01745 = **10,5 mm**. No cotovelo: 0,3 × 0,01745 = **5,2 mm**. A junta mais longe da ponta é a que mais precisa de precisão.

</details>

**Próximo:** [4.4 · Cinemática inversa: dois cotovelos](/bracos/cinematica-inversa/)
