---
title: "V9 · Mecânica de voo em seis graus de liberdade"
description: "O GPS fala da Terra. O tubo de Pitot fala do ar. O giroscópio fala do corpo. Os três dizem \"velocidade\", os três estão certos, e somar os três dá uma equação com…"
---

O GPS fala da Terra. O tubo de Pitot fala do ar. O giroscópio fala do corpo. Os três dizem "velocidade", e os três estão certos. Os dois primeiros têm até a mesma unidade, e somá-los sem cuidado dá física errada. O terceiro nem isso: mede rad/s.

Aqui a gente coloca cada um no seu lugar e monta as 12 equações de um avião. Elas servem para qualquer corpo que voa; o que muda são as forças.

**Antes de começar:** [rotações em 3D](/bracos/rotacoes-3d/), [rotação de um corpo rígido](/bracos/corpo-rigido/) e [aerodinâmica da asa](/voo/asa-aerodinamica/).

## Atenção: aqui o z aponta para baixo

A aviação usa outra convenção, e vamos segui-la nos capítulos de avião. Quando a conta usar altura para cima, o texto avisa:

* **mundo NED:** x para o norte, y para o leste, z para baixo (*down*);
* **corpo:** x no nariz, y na asa direita, z para o chão do avião.

A altitude é −D. Subir faz D diminuir. A vantagem é que arfagem positiva levanta o nariz e guinada positiva vira para a direita, como na bússola. O preço é que código do [drone](/voo/dinamica-do-drone/), que usa z para cima, não pode ser colado aqui sem converter.

A matriz que leva do corpo para NED é a mesma de sempre, $R=R_z(\psi)R_y(\theta)R_x(\phi)$, e cada coluna mostra um eixo do avião visto do mundo.

![O avião girando em torno do próprio nariz: em rolagem pura, o eixo laranja não sai do lugar. O rótulo "A2" é de uma edição anterior.](/midia/a2.png)

[Assistir à animação da rolagem · 8 s](/midia/a2.mp4)

## O que a asa sente

O vetor $V_b=(u,v,w)$ é a velocidade em relação ao **solo**, escrita nos eixos do avião. O vento W é dado em NED. Para subtrair, os dois precisam falar a mesma língua. Traga o vento para o corpo com a transposta:

$$
V_a=V_b-R^TW
$$

Com as componentes $(u_a,v_a,w_a)$ dessa diferença saem os três números que a aerodinâmica quer:

$$
V=\|V_a\|,\qquad \alpha=\operatorname{atan2}(w_a,u_a),\qquad \beta=\arcsin(v_a/V)
$$

α é o ângulo de ataque: o ar vindo de baixo. β é a derrapagem: o ar vindo da direita.

**Um caso à mão.** O avião aponta para o leste, nivelado, a 14 m/s. O vento sopra **para** o norte a 3 m/s. O norte está à esquerda do piloto, então no corpo o vento é (0, −3, 0). Subtraia: $V_a=(14,\ 3,\ 0)$. O ar chega pela direita, com $\beta=\arcsin(3/14{,}32)=12{,}1°$.

Gire o vento e veja o que o GPS não conta para a asa.

<cena-3d nome="triangulo-do-vento"></cena-3d>

![Visto de cima: a velocidade no ar mais o vento dá a velocidade no solo.](/midia/vento.png)

```python
import numpy as np

def corpo_para_ned(phi, theta, psi):
    cx, sx = np.cos(phi), np.sin(phi)
    cy, sy = np.cos(theta), np.sin(theta)
    cz, sz = np.cos(psi), np.sin(psi)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

def dados_do_ar(velocidade_no_corpo, angulos, vento_ned):
    R = corpo_para_ned(*angulos)
    u, v, w = velocidade_no_corpo - R.T @ vento_ned
    V = np.sqrt(u**2 + v**2 + w**2)
    return V, np.arctan2(w, u), np.arcsin(v / V)

np.set_printoptions(precision=3, suppress=True)
leste = [0, 0, np.pi / 2]
velocidade = np.array([14, 0, 0])
print("solo, em NED:", corpo_para_ned(*leste) @ velocidade)
V, alpha, beta = dados_do_ar(velocidade, leste, np.array([3, 0, 0]))
print("ar:", V.round(2), "m/s, alfa", np.rad2deg(alpha).round(1), "graus, beta", np.rad2deg(beta).round(1), "graus")
V, alpha, beta = dados_do_ar(velocidade, [0, 0, 0], np.array([4, 0, 0]))
print("vento de cauda de 4 m/s:", V.round(2), "m/s no ar")
```

```text
solo, em NED: [ 0. 14.  0.]
ar: 14.32 m/s, alfa 0.0 graus, beta 12.1 graus
vento de cauda de 4 m/s: 10.0 m/s no ar
```

### Sustentação e arrasto nos eixos do avião

Sustentação e arrasto são definidos pelo ar, não pelo avião. Nos eixos do vento, com x contra o ar que chega, a força é $(-D_a,\ Y,\ -L)$: arrasto para trás, sustentação para cima (z negativo) e Y de lado. Escrevo $D_a$ para o arrasto porque D já é a coordenada para baixo.

Para levar ao corpo, gire por β e depois por −α: $F_b=R_y(-\alpha)R_z(\beta)\,(-D_a,Y,-L)$. Confira pela primeira coluna dessa matriz, $(\cos\alpha\cos\beta,\ \sin\beta,\ \sin\alpha\cos\beta)$. É a direção de $V_a$, como deveria.

## De onde vem o termo estranho

Newton vale no mundo: $\frac{d}{dt}(\text{velocidade em NED})=\text{força}/m$. A velocidade em NED é $RV_b$. Agora derive esse produto:

1. Regra do produto: $\frac{d}{dt}(RV_b)=\dot R\,V_b+R\,\dot V_b$.
2. Com $\dot R=R[\omega]_\times$, de [rotações em 3D](/bracos/rotacoes-3d/), o primeiro termo vira $R(\omega\times V_b)$.
3. Iguale a $R\,F_b/m+(0,0,g)$ e multiplique tudo por $R^T$.

Sobra:

$$
\dot V_b=\frac{F_b}{m}+R^T\begin{bmatrix}0\\0\\g\end{bmatrix}-\omega\times V_b
$$

O $-\omega\times V_b$ não é uma força. É o que acontece quando os eixos giram e a velocidade não. Se o nariz sobe, uma parte do que era "para a frente" passa a ser "para baixo do avião", sem ninguém empurrar.

Faça a mesma conta com o momento angular e chegue à [equação de Euler](/bracos/corpo-rigido/). Junte com a posição e com as taxas dos ângulos, e estão prontas as 12 equações:

$$
\dot P=RV_b,\qquad \dot\omega=I^{-1}(M_b-\omega\times I\omega)
$$

$$
\dot\phi=p+\tan\theta\,(q\sin\phi+r\cos\phi),\quad \dot\theta=q\cos\phi-r\sin\phi,\quad \dot\psi=\frac{q\sin\phi+r\cos\phi}{\cos\theta}
$$

O estado, na ordem do código, é $[N,E,D,\ u,v,w,\ \phi,\theta,\psi,\ p,q,r]$.

:::note

O peso já está na equação. $F_b$ leva só aerodinâmica e motor. Somar o peso ali também deixa o avião com o dobro da gravidade, e o erro parece falta de sustentação.

:::

## Um teste sem aerodinâmica

Como saber se essas equações estão certas antes de ligar a asa? Jogue o corpo girando, sem força nenhuma além do peso. Visto do corpo, vai ser uma bagunça. Visto do mundo, tem de ser a parábola do ensino médio: em 1 s, 14 m para a frente e 4,905 m para baixo.

```python
from scipy.integrate import solve_ivp

massa, g = 2.0, 9.81
I = np.diag([0.28, 0.32, 0.50])

def derivada(x, forca, momento):
    velocidade, angulos, omega = x[3:6], x[6:9], x[9:12]
    phi, theta, psi = angulos
    p, q, r = omega
    R = corpo_para_ned(*angulos)
    peso = R.T @ np.array([0, 0, g])
    guinada = (q * np.sin(phi) + r * np.cos(phi)) / np.cos(theta)
    taxas = [p + np.sin(theta) * guinada, q * np.cos(phi) - r * np.sin(phi), guinada]
    return np.concatenate([
        R @ velocidade,
        forca / massa + peso - np.cross(omega, velocidade),
        taxas,
        np.linalg.solve(I, momento - np.cross(omega, I @ omega)),
    ])

inicio = np.zeros(12)
inicio[3:6] = [14, 0, 0]
inicio[9:12] = [1, 0.5, 0.2]
nada = np.zeros(3)
voo = solve_ivp(lambda t, x: derivada(x, nada, nada), [0, 1], inicio, rtol=1e-9, atol=1e-9)
fim = voo.y[:, -1]
print("posição:", fim[:3])
print("velocidade no corpo:", fim[3:6])
print("velocidade em NED:  ", corpo_para_ned(*fim[6:9]) @ fim[3:6])
```

```text
posição: [14.     0.     4.905]
velocidade no corpo: [ 8.144  9.309 11.801]
velocidade em NED:   [14.    0.    9.81]
```

No corpo, números sem pé nem cabeça. No mundo, a parábola exata. Este teste pega sinal trocado em $\omega\times V_b$, gravidade duplicada e matriz transposta no lugar errado, tudo de uma vez.

## Mude e preveja

Apague o termo `np.cross(omega, velocidade)` e rode de novo. O D final vai continuar em 4,905? E o E, continua zero?

<details>

<summary>O que aparece</summary>

Nenhum dos dois. Sai (14,198; 0,946; 1,415): o corpo caiu só 1,4 m em 1 s e ainda foi quase um metro para o leste, sem ninguém empurrar. Sem o termo, a velocidade fica colada nos eixos do avião e gira junto com ele. É uma força fantasma, e o teste da parábola a encontra na hora.

</details>

## Onde isso falha

Terra plana e parada servem para alguns quilômetros; um voo de Lisboa ao Recife pede uma Terra redonda que gira. A massa e a inércia são constantes, o que ignora combustível. E os ângulos de Euler travam com o nariz a 90°. Para acrobacia, use [quatérnios](/bracos/quaternios/).

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip) tem estas equações em `voo.py`, na função `f`.

## Treino rápido

1. Em NED, o avião subiu 10 m. O que aconteceu com D?
2. Qual velocidade a asa usa: a do solo ou a do ar?
3. O $-\omega\times V_b$ é uma força?
4. Você somou o peso em $F_b$. Que sintoma aparece?
5. Como testar as equações antes de ligar a aerodinâmica?

<details>

<summary>Respostas do treino</summary>

1. Diminuiu 10 m. D aponta para baixo.
2. A do ar: a do solo menos o vento, no mesmo referencial.
3. Não. É o efeito de escrever a velocidade em eixos que giram.
4. O avião cai como se a gravidade fosse o dobro.
5. Jogue o corpo girando sem força. Visto do mundo, tem de sair a parábola.

</details>

## Exercícios

**1.** O avião aponta para o norte, nivelado, a 14 m/s no solo, com vento de 5 m/s soprando para o leste. Qual o sinal de β?

<details>
<summary>Resposta 1</summary>

O leste está à direita, então o vento no corpo é (0, 5, 0) e $V_a=(14,-5,0)$. O β é negativo, −19,7°: o ar chega pela esquerda.

</details>

**2.** A altitude do avião passou de 100 m para 120 m. Quanto mudou D?

<details>
<summary>Resposta 2</summary>

D foi de −100 para −120. Mudou −20 m.

</details>

**3.** Voo reto e nivelado com arfagem de 3°. Escreva o peso, dividido pela massa, nos eixos do corpo.

<details>
<summary>Resposta 3</summary>

$R^T(0,0,g)=(-g\sin3°,\ 0,\ g\cos3°)=(-0{,}513;\ 0;\ 9{,}797)$ m/s². Com o nariz para cima, o peso puxa o avião para trás.

</details>

**4.** Um avião a 14 m/s arfa a q = 0,5 rad/s. Quanto vale $-\omega\times V_b$ para velocidade só em x?

<details>
<summary>Resposta 4</summary>

$\omega\times V_b=(0,0{,}5,0)\times(14,0,0)=(0,0,-7)$, e com o sinal negativo, (0, 0, 7) m/s². O nariz sobe, e a velocidade que não mudou no mundo ganha componente para baixo do avião.

</details>

**Próximo:** [V10 · Superfícies de controle e propulsão](/voo/asa-comandos/)
