---
title: "4.8 · Da força na ponta ao torque nas juntas"
description: "Segure uma sacola de compras com o braço esticado para o lado. O ombro reclama em dez segundos. Agora deixe o braço pendurado, com a mesma sacola: dá para conversar…"
---

Segure uma sacola de compras com o braço esticado para o lado. O ombro reclama em dez segundos. Agora deixe o braço pendurado, com a mesma sacola: dá para conversar meia hora. O peso não mudou. Mudou o quanto ele pesa **para cada junta**.

**Uma força age na ponta do braço. Que torque chega a cada motor?** A resposta cabe em uma linha, $\tau=J^TF$: a transposta da mesma tabela que transformava taxas em velocidade. O difícil não é a conta, é o sinal. Por isso vamos dizer sempre quem empurra quem.

**Antes de começar:** o [Jacobiano](/bracos/jacobiano/), com os mesmos ângulos ($a$ da horizontal, $b$ do prolongamento do primeiro elo), e a ideia de [trabalho e potência](/fisica/energia-e-impulso/).

## Alavanca, para começar

Braço em L: elos de 1 m, ombro a 0°, cotovelo a 90°. A ponta está em (1, 1). Alguém empurra a ponta para cima com 10 N.

O torque de uma força é ela vezes o braço de alavanca. Para uma força vertical, o braço é a distância **horizontal** até a junta. Do ombro à ponta há 1 m na horizontal: **10 N·m**, no sentido anti-horário. Do cotovelo à ponta, zero: a força passa exatamente por cima dele. **0 N·m**.

![O braço de alavanca horizontal cresce quando a ponta se afasta do quadril. A numeração na imagem é de uma edição anterior.](/midia/b27.png)

Veja a alavanca crescer em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **10:24**.

## Quem empurra quem

Pare aqui um segundo, porque é onde quase todo mundo troca o sinal. Existem duas forças de 10 N nessa história e dois torques.

![À esquerda, o mundo empurra a ponta e isso gera +10 N·m no ombro. À direita, para o braço ficar parado, o motor aplica −10 N·m.](/midia/quem-empurra-quem.png)

1. Chame de $F$ a força que **o mundo faz sobre a ponta**. Ela causa nas juntas o torque $J^TF$. Ninguém ligou motor nenhum; é o efeito do empurrão.
2. Para o braço não se mexer, sem gravidade, os **motores** aplicam o oposto: $\tau_{\text{motor}}=-J^TF$.

Pela ação e reação, a força que **a ponta faz sobre o mundo** é $F_{\text{ponta}}=-F$. Então dá para escrever $\tau_{\text{motor}}=J^TF_{\text{ponta}}$, com sinal de mais. É por isso que alguns livros têm menos e outros não: eles chamam de $F$ forças diferentes. Neste livro, $F$ sem outro aviso é a do mundo sobre o robô.

## Por que a transposta?

Porque energia não aparece do nada. A potência que a força entrega na ponta é a mesma que chega às juntas:

$$
F^T\dot p=\tau^T\dot q
$$

À esquerda, força vezes velocidade da ponta. À direita, torque vezes taxa das juntas, somando todas. Mas $\dot p=J\dot q$. Troque:

$$
F^TJ\dot q=\tau^T\dot q\quad\Longrightarrow\quad (J^TF)^T\dot q=\tau^T\dot q
$$

Isso vale para **qualquer** $\dot q$. Escolha só o ombro girando, e o primeiro componente dos dois lados tem de ser igual. Escolha só o cotovelo, e o segundo também. Logo $\tau=J^TF$.

Cada torque é a força projetada na coluna daquela junta: "se eu girasse só esta junta, quanto a ponta andaria a favor da força?".

## E se nada se mexe?

A conta acima usou velocidade, mas a sacola está parada. O truque é um movimento de mentirinha: congele o tempo e imagine um giro minúsculo $\delta q$, compatível com as juntas. A ponta se deslocaria $\delta p=J\,\delta q$. O trabalho desse deslocamento imaginado é o **trabalho virtual**:

$$
\delta W=F^T\delta p=F^TJ\,\delta q=\tau^T\delta q
$$

No braço em L, imagine 0,01 rad no ombro. A ponta subiria 0,01 m, e o trabalho seria 10 × 0,01 = 0,1 J. Dividindo por 0,01 rad: 10 N·m. Imagine o mesmo giro só no cotovelo: a ponta iria para o lado, não para cima. Trabalho zero, torque zero.

![A seta laranja é o deslocamento da ponta para um giro do quadril; a verde é a força. A parte do deslocamento na direção da força é o que conta. A numeração na imagem é de uma edição anterior.](/midia/experimento-3.png)

A cena está em [Movimento.mp4](/midia/movimento.mp4), em **00:30**. Guarde o trabalho virtual: ele volta como peça central em [Lagrange](/bracos/lagrange/).

## Conferindo

```python
import numpy as np

def jacobiano(a, b, elo1, elo2):
    return np.array([[-elo1 * np.sin(a) - elo2 * np.sin(a + b), -elo2 * np.sin(a + b)],
                     [elo1 * np.cos(a) + elo2 * np.cos(a + b), elo2 * np.cos(a + b)]])

J = jacobiano(0.0, np.pi / 2, 1.0, 1.0)
forca_do_mundo = np.array([0.0, 10.0])      # o mundo empurra a ponta para cima (N)
torque_da_forca = J.T @ forca_do_mundo      # o que essa força causa nas juntas
torque_dos_motores = -torque_da_forca       # o que os motores fazem para segurar

taxas = np.array([0.2, -0.1])
print("torque causado pela força:", torque_da_forca.round(6), "N·m")
print("torque dos motores:       ", torque_dos_motores.round(6), "N·m")
print("potência na ponta: %.3f W   nas juntas: %.3f W" % (forca_do_mundo @ (J @ taxas), torque_da_forca @ taxas))
```

Saída (o `-0.` é só um zero que passou por um sinal de menos):

```
torque causado pela força: [10.  0.] N·m
torque dos motores:        [-10.  -0.] N·m
potência na ponta: 2.000 W   nas juntas: 2.000 W
```

Agora uma perna de verdade: elos de 30 cm, quadril a 0,3 rad, joelho a −0,8 rad, e o chão empurrando o pé para cima com 100 N.

```python
J = jacobiano(0.3, -0.8, 0.3, 0.3)          # perna com elos de 30 cm
forca = np.array([0.0, 100.0])
taxas = np.array([0.2, 0.4])
torques = J.T @ forca
print("torques:", torques.round(4), "N·m")
print("velocidade vertical: %.6f m/s" % (J @ taxas)[1])
print("potência: ponta %.4f W, juntas %.4f W" % (forca @ (J @ taxas), torques @ taxas))
```

Saída:

```
torques: [54.9876 26.3275] N·m
velocidade vertical: 0.215285 m/s
potência: ponta 21.5285 W, juntas 21.5285 W
```

Cem newtons são uns 10 kg. Eles viram 55 N·m no quadril, muito para um motorzinho sem redução. O pé está 55 cm à frente do quadril, e é essa distância horizontal que custa caro.

![Força vertical de 10 N e os dois braços horizontais, um até cada junta. A numeração na imagem é de uma edição anterior.](/midia/a14.png)

Essa versão está em [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4), em **01:30**.

Aponte a força para onde quiser. O torque de cada junta é a força vezes a distância da linha tracejada até ela.

<cena-3d nome="braco-de-alavanca"></cena-3d>

## A singularidade tem um lado bom

O braço esticado não consegue se mover ao longo dele mesmo. Em compensação, forças nessa direção não custam torque nenhum:

```python
for b in (np.pi / 2, 0.5, 0.1, 0.0):
    J = jacobiano(0.0, b, 1.0, 1.0)
    ao_longo = J.T @ np.array([10.0, 0.0])
    print(f"cotovelo {np.degrees(b):5.1f}°: 10 N para a direita causam {ao_longo.round(3)} N·m")
```

Saída:

```
cotovelo  90.0°: 10 N para a direita causam [-10. -10.] N·m
cotovelo  28.6°: 10 N para a direita causam [-4.794 -4.794] N·m
cotovelo   5.7°: 10 N para a direita causam [-0.998 -0.998] N·m
cotovelo   0.0°: 10 N para a direita causam [0. 0.] N·m
```

Você faz isso todo dia: fica em pé com os joelhos retos para descansar os músculos. Quem carrega o peso é o osso. Onde o robô é ruim de velocidade, ele é forte.

**Mude e preveja:** na perna de 30 cm, troque a força vertical por uma horizontal de 100 N. O torque do joelho sobe ou desce? Olhe a altura do pé em relação ao joelho antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Desce: de 26,3 para 14,4 N·m. O que conta é a distância entre o joelho e a linha da força. Para uma força horizontal, essa distância é a diferença de altura entre o pé e o joelho, que nesta postura é menor.

</details>

## Onde isso falha

$J^TF$ é só a parte da força na ponta. O motor também sustenta o peso dos elos, vence atrito e acelera massas. Essas parcelas chegam em [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/). Outro tropeço: força e Jacobiano precisam estar nos **mesmos eixos** e no **mesmo ponto**. Um sensor de força na garra mede nos eixos da garra; gire o vetor antes de multiplicar.

## Treino rápido

1. 10 N a 0,5 m de alavanca. Qual o torque?
2. A linha da força passa pelo cotovelo. Qual o torque nele?
3. O mundo causa (4, 2) N·m nas juntas. O que os motores fazem para segurar?
4. Braço esticado e força ao longo dele. Quanto os motores sofrem?
5. Torque de 3 N·m em uma junta a 2 rad/s. Qual a potência?

<details>

<summary>Respostas do treino</summary>

1. 5 N·m.
2. Zero.
3. (−4, −2) N·m.
4. Nada. Quem segura é a estrutura.
5. 6 W.

</details>

## Exercícios

**1.** Braço em L com elos de 1 m. O mundo empurra a ponta com 5 N para a **esquerda**. Que torque isso causa nas juntas? E o que os motores aplicam para segurar?

**2.** Braço horizontal esticado, elos de 0,3 m, com um objeto de 2 kg na garra. Desprezando o peso do braço, que torque cada **motor** faz?

**3.** Quadril a 60°, joelho a −90°, elos de 0,3 m. O chão empurra o pé com 50 N para cima. Qual o torque que isso causa em cada junta?

**4.** No braço em L parado, você mede que uma força externa causa 4 N·m no ombro e 2 N·m no cotovelo. Qual é a força?

**5.** Em que situação a força na ponta não causa torque no ombro, qualquer que seja o tamanho dela?

<details>

<summary>Resposta 1</summary>

F = (−5, 0). As colunas são (−1, 1) e (−1, 0), então JᵀF = **(5, 5) N·m**. Os motores aplicam **(−5, −5) N·m**.

</details>

<details>

<summary>Resposta 2</summary>

O mundo puxa a ponta com 19,62 N para baixo. JᵀF = (−11,77; −5,89) N·m. Os motores fazem o oposto: **+11,77 N·m no ombro e +5,89 N·m no cotovelo**, para cima, como esperado.

</details>

<details>

<summary>Resposta 3</summary>

Basta a distância horizontal do pé a cada junta. Quadril: 0,3 cos 60° + 0,3 cos(−30°) = 0,410 m, e 50 × 0,410 = **20,5 N·m**. Joelho: 0,260 m, **13,0 N·m**.

</details>

<details>

<summary>Resposta 4</summary>

Resolva JᵀF = τ. Segunda linha: −Fₓ = 2, então Fₓ = −2 N. Primeira: −Fₓ + F\_y = 4, então F\_y = 2 N. A força é **(−2, 2) N**. Um robô colaborativo sente um esbarrão assim, lendo os motores.

</details>

<details>

<summary>Resposta 5</summary>

Quando a linha da força passa pelo ombro. O braço de alavanca é zero.

</details>

A dedução simbólica também está em [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [4.9 · Lagrange: a dinâmica pela energia](/bracos/lagrange/)
