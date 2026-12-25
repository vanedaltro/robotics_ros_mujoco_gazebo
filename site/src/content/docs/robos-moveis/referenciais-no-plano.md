---
title: "3.1 · Referenciais no plano"
description: "O sensor do robô grita: \"obstáculo a 1 metro, bem na frente!\". Você corre para marcar no mapa e trava: na frente de quem? Se o robô estiver virado para a porta, o…"
---

O sensor do robô grita: "obstáculo a 1 metro, bem na frente!". Você corre para marcar no mapa e trava: na frente de quem? Se o robô estiver virado para a porta, o obstáculo está perto da porta. Se ele girar no lugar, sem sair do ponto, o mesmo "1 metro à frente" passa a ser outro canto da sala.

**Como transformar o que o robô vê em um ponto do mapa, e voltar?** Gire o ponto pelo rumo do robô e depois some a posição do robô. São duas operações, nessa ordem. O resto do capítulo explica de onde elas saem e como não errar a ordem.

**Antes de começar:** [vetores](/matematica/vetores/), [matrizes](/matematica/matrizes/) e [seno e cosseno](/matematica/triangulos-e-angulos/).

## Dois jeitos de medir o mesmo lugar

Um **referencial** é uma origem com eixos desenhados: o lugar de onde se mede e as direções em que se mede. Aqui há dois.

O referencial do **mapa** (M) fica parado na sala. O do **chassi** (B, de *body*) anda grudado no robô: x aponta para a frente, y para a esquerda. O obstáculo é um só, mas tem coordenadas diferentes em cada um.

Para ligar os dois, bastam três números: onde está o robô, $t=(t_x,t_y)$ em metros, e para onde ele aponta, o rumo $\psi$ em radianos. O rumo é zero quando a frente aponta para o x do mapa e cresce no sentido anti-horário. Esses três números juntos se chamam **pose**.

![Os eixos do mapa em preto, os do chassi em azul. A seta tracejada t leva ao robô. A seta laranja leva do robô ao obstáculo. A soma das duas é a posição no mapa.](/midia/referenciais-plano.png)

## Primeiro no lápis

O robô está em (2, 3) m e virado 90° para a esquerda. O obstáculo está 1 m à frente dele: no chassi, (1, 0).

Com o robô virado 90°, "frente" é o y do mapa. Então 1 m à frente vira (0, 1). Some a posição do robô: (0, 1) + (2, 3) = **(2, 4) m**. Você acabou de girar e transladar.

## E quando o ângulo não é de 90°?

Precisamos saber para onde vão os eixos do robô. A frente é um vetor de tamanho 1 no ângulo $\psi$. Pela definição de cosseno e seno, ele vale $(\cos\psi,\operatorname{sen}\psi)$ no mapa. A esquerda é esse vetor girado mais 90°: $(-\operatorname{sen}\psi,\cos\psi)$.

Um ponto com coordenadas $(x_B,y_B)$ no chassi significa "ande $x_B$ para a frente e $y_B$ para a esquerda". Escreva exatamente isso:

$$
x_B\begin{bmatrix}\cos\psi\\\operatorname{sen}\psi\end{bmatrix}+y_B\begin{bmatrix}-\operatorname{sen}\psi\\\cos\psi\end{bmatrix}
=\underbrace{\begin{bmatrix}\cos\psi&-\operatorname{sen}\psi\\\operatorname{sen}\psi&\cos\psi\end{bmatrix}}_{R(\psi)}\begin{bmatrix}x_B\\y_B\end{bmatrix}
$$

Essa é a **matriz de rotação**. Não precisa decorar: a primeira coluna é a frente do robô, a segunda é a esquerda. Falta somar a posição do robô:

$$
p_M=R\,p_B+t
$$

## O caminho de volta

Para voltar, desfaça na ordem inversa, como quem tira primeiro o sapato e depois a meia. Subtraia $t$, depois desfaça o giro.

Desfazer o giro é girar de $-\psi$. O cosseno não muda com o sinal do ângulo e o seno troca de sinal. Logo $R(-\psi)$ é a matriz $R$ com linhas e colunas trocadas: a transposta. Confira fazendo $R^TR$. Na diagonal aparece $\cos^2\psi+\operatorname{sen}^2\psi=1$; fora dela os termos se cancelam. Dá a identidade.

$$
p_B=R^T(p_M-t)
$$

Uma consequência útil: girar não estica nada. O sensor preso a uma distância $r$ do centro continua a essa distância, porque $(r\cos\psi)^2+(r\operatorname{sen}\psi)^2=r^2$.

![Na figura o robô girou e o sensor, em laranja, continua à mesma distância do centro. A numeração na imagem é de uma edição anterior.](/midia/b17.png)

A cena em movimento está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **06:24**. Olhe para a distância entre o centro e o sensor enquanto o chassi gira.

Agora gire você. O obstáculo está preso à frente do robô: no chassi ele não muda de lugar, no mapa ele passeia. O botão mostra o que acontece com quem soma antes de girar.

<cena-3d nome="mesmo-ponto-dois-mapas"></cena-3d>

## Agora o computador confere

```python
import numpy as np

def rotacao(psi):
    c, s = np.cos(psi), np.sin(psi)
    return np.array([[c, -s], [s, c]])

R = rotacao(np.radians(90))
origem = np.array([2.0, 3.0])       # onde está o robô, no mapa (m)
no_chassi = np.array([1.0, 0.0])    # obstáculo 1 m à frente (m)

no_mapa = R @ no_chassi + origem
de_volta = R.T @ (no_mapa - origem)
print("no mapa:  ", no_mapa.round(6))
print("de volta: ", de_volta.round(6))
print("R^T R =\n", (R.T @ R).round(6))
```

Saída:

```
no mapa:   [2. 4.]
de volta:  [1. 0.]
R^T R =
 [[1. 0.]
 [0. 1.]]
```

Bateu com o lápis, na ida e na volta.

## O sensor não fica no centro do robô

Na vida real o sensor está parafusado em algum canto, torto. Aí são duas conversões em fila: do sensor para o chassi e do chassi para o mapa. Fazer "gira, soma, gira, soma" funciona, mas dá para juntar giro e soma em uma única matriz. O truque é acrescentar uma linha:

$$
T=\begin{bmatrix}R&t\\0&1\end{bmatrix},\qquad
\begin{bmatrix}p_M\\1\end{bmatrix}=T\begin{bmatrix}p_B\\1\end{bmatrix}
$$

Multiplique e veja: a parte de cima dá $R\,p_B+1\cdot t$, a conta que já conhecíamos. O nome é **transformação homogênea**. O número extra diz que tipo de coisa você está transformando. Ponto leva 1 e recebe a translação. Direção ("aponta para lá") leva 0 e só gira, porque uma direção não mora em lugar nenhum.

Agora a fila vira produto. Batize cada matriz com "destino\_origem" e os nomes vizinhos têm de casar:

$$
T_{\text{mapa\_sensor}}=T_{\text{mapa\_chassi}}\;T_{\text{chassi\_sensor}}
$$

No exemplo, o sensor fica 20 cm à frente e 10 cm à esquerda do centro, virado 45° para a direita.

```python
def pose(x, y, psi):
    T = np.eye(3)
    T[:2, :2] = rotacao(psi)
    T[:2, 2] = [x, y]
    return T

mapa_chassi = pose(2.0, 3.0, np.radians(90))
chassi_sensor = pose(0.20, 0.10, np.radians(-45))
mapa_sensor = mapa_chassi @ chassi_sensor

ponto = np.array([1.0, 0.0, 1.0])    # 1 m à frente do sensor
direcao = np.array([1.0, 0.0, 0.0])  # só um rumo, sem posição
print("ponto no mapa:  ", (mapa_sensor @ ponto)[:2].round(3))
print("direção no mapa:", (mapa_sensor @ direcao)[:2].round(3))
```

Saída:

```
ponto no mapa:   [2.607 3.907]
direção no mapa: [0.707 0.707]
```

A direção faz sentido: 90° do robô menos 45° do sensor dá 45°.

**Mude e preveja:** troque a ordem para `chassi_sensor @ mapa_chassi`. Antes de rodar, decida se o ponto muda. Muda, e bastante: "ande e depois vire" não leva ao mesmo lugar que "vire e depois ande".

## Onde isso falha

O tropeço clássico é o ângulo que dá a volta. Um robô que passa de 179° para −179° girou 2°, mas a subtração ingênua acha que ele rodopiou.

```python
def enrola(angulo):
    return np.arctan2(np.sin(angulo), np.cos(angulo))

erro = np.radians(-179) - np.radians(179)
print("sem enrolar:", round(np.degrees(erro)), "graus")
print("enrolado:   ", round(np.degrees(enrola(erro))), "graus")
```

Saída:

```
sem enrolar: -358 graus
enrolado:    2 graus
```

Sempre que subtrair rumos, enrole o resultado. A função `arctan2` recebe seno e cosseno e devolve o ângulo entre −180° e 180°, já no quadrante certo.

Outro limite: tudo aqui vale para um piso plano. Quando o robô também inclina, entram três eixos e a história fica mais rica em [Rotações em 3D](/bracos/rotacoes-3d/).

## Treino rápido

1. Robô em (1, 2) m com rumo zero. Um cone está 1 m à esquerda dele. Onde fica no mapa?
2. Robô na origem com rumo de 180°. O ponto 2 m à frente fica onde?
3. O robô gira e o cone fica parado na sala. Quais coordenadas do cone mudam?
4. O rumo foi de 170° para −170°. Quanto o robô girou?
5. Uma direção leva 1 ou 0 no fim do vetor?

<details>

<summary>Respostas do treino</summary>

1. (1, 3) m.
2. Em (−2, 0) m.
3. As do chassi. No mapa ele não saiu do lugar.
4. 20°.
5. 0. Ela gira, mas não se desloca.

</details>

## Exercícios

**1.** O robô está em (1, 1) m com rumo de 30°. Um cone está 2 m à frente. Onde ele fica no mapa?

**2.** Mesmo robô. Um ponto do mapa está em (1, 3) m. Onde o robô o vê? À esquerda ou à direita?

**3.** Sem usar números, mostre que a transposta de $R$ desfaz o giro.

**4.** Compare "andar 1 m e girar 90°" com "girar 90° e andar 1 m". Onde o robô termina em cada caso?

**5.** Onde está o próprio sensor, no mapa, no exemplo do sensor torto?

<details>

<summary>Resposta 1</summary>

Girando (2, 0) de 30°: (2 cos 30°, 2 sen 30°) = (1,732; 1). Somando (1, 1): **(2,732; 2,000) m**.

</details>

<details>

<summary>Resposta 2</summary>

Subtraia primeiro: (0, 2). Depois aplique a transposta: x = 2 sen 30° = 1 e y = 2 cos 30° = 1,732. O robô vê o ponto em **(1; 1,732) m**: à frente e à esquerda, pois y é positivo.

</details>

<details>

<summary>Resposta 3</summary>

No produto, cada elemento da diagonal é cos²ψ + sen²ψ = 1. Fora dela aparece −cos ψ sen ψ + sen ψ cos ψ = 0. O resultado é a identidade, então a transposta é a inversa.

</details>

<details>

<summary>Resposta 4</summary>

Partindo da origem com rumo zero, andar e girar termina em (1, 0). Girar e andar termina em (0, 1). A orientação final é a mesma; a posição, não.

</details>

<details>

<summary>Resposta 5</summary>

O vetor (0,20; 0,10) girado de 90° vira (−0,10; 0,20). Somando (2, 3): **(1,9; 3,2) m**. É a última coluna de `mapa_sensor`.

</details>

**Próximo:** [3.2 · Base diferencial: duas rodas, uma curva](/robos-moveis/base-diferencial/)
