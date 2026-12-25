---
title: "V2 · Dinâmica do quadricóptero"
description: "Um quadricóptero não tem nenhum motor apontado para a frente. Mesmo assim ele vai para a frente, e rápido. De onde vem a força?"
---

Um quadricóptero não tem nenhum motor apontado para a frente. Mesmo assim ele vai para a frente, e rápido. De onde vem a força?

Ele rouba do que tem: inclina o corpo inteiro e usa um pedaço do empuxo que sustentava o peso. Neste capítulo a gente escreve essa ideia como equações, do comando do motor até a posição no mapa, e monta um simulador em que dá para confiar.

**Antes de começar:** [quadrotor por etapas](/fisica/quadrotor-por-etapas/), que chega a este modelo soltando um movimento de cada vez, [empuxo e mistura](/voo/empuxo-e-mistura/), [rotações em 3D](/bracos/rotacoes-3d/), [rotação de um corpo rígido](/bracos/corpo-rigido/) e [estado](/fisica/estado/). Eixos: x à frente, y à esquerda, z para cima.

## Inclinar para acelerar

O empuxo T está grudado no corpo: aponta sempre para o "teto" do drone. O peso, não: aponta sempre para o chão. Incline o drone 20° para a frente e decomponha T:

* na horizontal, $T\sin20°=0{,}342\,T$;
* na vertical, $T\cos20°=0{,}940\,T$.

Se T continuar igual ao peso, a aceleração para a frente é $g\sin20°=3{,}36$ m/s². Na vertical faltam 6%, e o drone cai a $g(1-\cos20°)=0{,}59$ m/s². Para manter a altitude, aumente o empuxo até $T\cos\theta=mg$:

$$
T=\frac{mg}{\cos\theta}
$$

A 20° são 6% a mais. A 60°, o dobro. A 90° não há empuxo que resolva, porque nada dele aponta para cima.

![Ao inclinar com empuxo fixo, surge força lateral e diminui a parte que segura o peso. A numeração na imagem é de uma edição anterior.](/midia/b43.png)

A cena está em [Robótica em Manim](/midia/robotica-manim.mp4), em 16:48. Em três dimensões, a seta do empuxo gira junto com o corpo:

![O triedro do corpo inclinado e o empuxo sempre ao longo do eixo z dele.](/midia/t44.png)

[Assistir à animação 3D · 8 s](/midia/t44.mp4)

Incline você mesmo. Veja o drone afundar com o empuxo igual ao peso, corrija o empuxo e depois ligue o vento.

<cena-3d nome="inclinar-para-andar"></cena-3d>

## As equações, uma por uma

O que você precisa saber agora para prever o próximo instante? Onde o drone está, a que velocidade vai, para onde aponta e quão rápido gira. São quatro blocos de três números, 12 estados:

| Bloco | Significado | Onde é medido |
| --- | --- | --- |
| p | posição (m) | mundo |
| v | velocidade (m/s) | mundo |
| η = (φ, θ, ψ) | rolagem, arfagem, guinada (rad) | entre corpo e mundo |
| ω | velocidade angular (rad/s) | corpo |

**Posição.** $\dot p=v$. Essa foi de graça.

**Velocidade.** Newton. O empuxo é $(0,0,T)$ no corpo; a [matriz R](/bracos/rotacoes-3d/) leva para o mundo:

$$
\dot v=\frac{T}{m}\,R\,e_3-g\,e_3,\qquad e_3=(0,0,1)
$$

**Ângulos.** O giroscópio mede ω no corpo, e já vimos que isso não é a derivada dos ângulos. Chame de E a matriz que converte:

$$
\dot\eta=E(\eta)\,\omega
$$

**Giro.** A equação de Euler do corpo rígido:

$$
\dot\omega=I^{-1}\left(\tau-\omega\times I\omega\right)
$$

Leia a corrente: torque muda ω, ω muda a inclinação, a inclinação vira aceleração, que vira velocidade, que vira posição. Do torque até a posição são quatro integrações seguidas. É por isso que pilotar drone sem ajuda é tão difícil.

```mermaid
flowchart LR
  A[Comando dos motores] --> B[Rotação]
  B --> C[Empuxo e torques]
  C --> D[Velocidade angular]
  D --> E[Inclinação]
  E --> F[Aceleração]
  C --> F
  F --> G[Velocidade]
  G --> H[Posição]
```

## Colocando os motores na história

Até aqui T e τ apareciam por decreto. Na vida real você manda quatro referências de rotação, e cada motor leva seu tempo. Cada rotor ganha um estado, e os 12 viram **16**:

$$
\tau_m\dot\Omega_i=\operatorname{sat}(u_i)-\Omega_i
$$

"sat" é o corte nos limites do motor, aqui de 0 a 950 rad/s. Como a força é $k_f\Omega^2$, a matriz de mistura agora age sobre as rotações ao quadrado:

$$
\begin{bmatrix}T\\\tau_x\\\tau_y\\\tau_z\end{bmatrix}=\underbrace{\begin{bmatrix}k_f&k_f&k_f&k_f\\0&dk_f&0&-dk_f\\-dk_f&0&dk_f&0\\k_m&-k_m&k_m&-k_m\end{bmatrix}}_{G}\begin{bmatrix}\Omega_1^2\\\Omega_2^2\\\Omega_3^2\\\Omega_4^2\end{bmatrix}
$$

### O vento

O ar freia o corpo conforme a velocidade **em relação ao ar**, medida nos eixos do drone. Com o vento W:

$$
v_a=R^T(v-W),\qquad F_D=-k_D\odot|v_a|\odot v_a
$$

O ⊙ multiplica componente por componente, e $k_D$, em kg/m, vem de ensaio. O módulo está ali para a força ser sempre contra o movimento: com $v_a^2$ puro, voar de ré teria arrasto a favor. Moto-contínuo, aí vamos nós.

### A reação das hélices

Hélices guardam momento angular. Seja $J_r$ a inércia de cada rotor e s = (1, −1, 1, −1) o sinal da guinada que ele provoca; o giro da hélice tem o sinal contrário. O momento angular dos rotores é $H_r=-J_r(s\cdot\Omega)\,e_3$, e a equação do giro fica

$$
I\dot\omega=\tau-\dot H_r-\omega\times(I\omega+H_r)
$$

Acelerar uma hélice para um lado empurra o chassi para o outro ($\dot H_r$), e inclinar o drone com as hélices girando desvia o movimento de lado (o termo giroscópico). No pairado simétrico $H_r$ é zero, porque os sentidos se cancelam. Não some também o torque do motor: ele é interno e já está nessa conta.

## O simulador

O código usa um drone um pouco diferente do capítulo anterior, com inércias desiguais e coeficientes de um exemplo didático. A primeira parte são dados e geometria:

```python
import numpy as np

m, g, d, tau_m = 1.2, 9.81, 0.2, 0.05
k_f, k_m, J_r = 1.2e-5, 2e-7, 1.5e-5
I = np.diag([0.021, 0.024, 0.042])
arrasto = np.array([0.08, 0.10, 0.14])
sentido = np.array([1, -1, 1, -1])
G = np.array([
    [k_f, k_f, k_f, k_f],
    [0, d * k_f, 0, -d * k_f],
    [-d * k_f, 0, d * k_f, 0],
    [k_m, -k_m, k_m, -k_m],
])

def corpo_para_mundo(phi, theta, psi):
    cx, sx = np.cos(phi), np.sin(phi)
    cy, sy = np.cos(theta), np.sin(theta)
    cz, sz = np.cos(psi), np.sin(psi)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

def taxas_de_euler(phi, theta, omega):
    p, q, r = omega
    guinada = (np.sin(phi) * q + np.cos(phi) * r) / np.cos(theta)
    return np.array([p + np.sin(theta) * guinada, np.cos(phi) * q - np.sin(phi) * r, guinada])
```

A segunda é a física, na mesma ordem do texto. Antes de voar, dois testes que qualquer simulador de drone precisa passar: no pairado nada muda, e com rotores parados ele cai a 9,81 m/s², não importa a pose.

```python
def derivada(x, comando, vento=np.zeros(3)):
    v, angulos, omega, rotor = x[3:6], x[6:9], x[9:12], x[12:]
    R = corpo_para_mundo(*angulos)
    rotor_ponto = (np.clip(comando, 0, 950) - rotor) / tau_m

    empuxo, *momento = G @ rotor**2
    v_ar = R.T @ (v - vento)
    forca_do_ar = -arrasto * np.abs(v_ar) * v_ar
    v_ponto = R @ (np.array([0, 0, empuxo]) + forca_do_ar) / m - np.array([0, 0, g])

    H_rotores = np.array([0, 0, -J_r * sentido @ rotor])
    H_rotores_ponto = np.array([0, 0, -J_r * sentido @ rotor_ponto])
    giroscopico = np.cross(omega, I @ omega + H_rotores)
    omega_ponto = np.linalg.solve(I, momento - H_rotores_ponto - giroscopico)
    return np.concatenate([v, v_ponto, taxas_de_euler(*angulos[:2], omega), omega_ponto, rotor_ponto])

rotacao = np.sqrt(m * g / (4 * k_f))
pairado = np.zeros(16)
pairado[12:] = rotacao
u0 = np.full(4, rotacao)
print("rotação de pairado:", rotacao.round(2), "rad/s")
print("maior derivada no pairado:", np.abs(derivada(pairado, u0)).max().round(9))

queda = np.zeros(16)
queda[6:9] = [0.5, -0.8, 1.0]
print("aceleração com rotores parados:", derivada(queda, np.zeros(4))[3:6])
```

```text
rotação de pairado: 495.23 rad/s
maior derivada no pairado: 0.0
aceleração com rotores parados: [ 0.    0.   -9.81]
```

Agora a conta dos 20°:

```python
inclinado = pairado.copy()
inclinado[7] = np.deg2rad(20)
print("20° com empuxo mg:", derivada(inclinado, u0)[3:6].round(3), "m/s²")
inclinado[12:] = rotacao / np.sqrt(np.cos(inclinado[7]))
print("20° com empuxo mg/cos:", derivada(inclinado, inclinado[12:])[3:6].round(3), "m/s²")
```

```text
20° com empuxo mg: [ 3.355  0.    -0.592] m/s²
20° com empuxo mg/cos: [3.571 0.    0.   ] m/s²
```

Bateu com a conta à mão. E repare no bônus: corrigir a altitude também aumentou a aceleração para a frente, de g sen θ para g tan θ.

## Um modelo simples para projetar controle

Controladores lineares querem $\delta\dot x=A\,\delta x+B\,\delta u$, uma versão do modelo válida perto do pairado. As matrizes A e B são os [Jacobianos](/matematica/varias-variaveis/) da função acima, e dá para prever as entradas importantes sem computador.

Para ângulos pequenos, o teto do drone aponta para $Re_3\approx(\theta,\,-\phi,\,1)$. Então:

$$
\delta\ddot x=g\,\delta\theta,\qquad \delta\ddot y=-g\,\delta\phi,\qquad \delta\ddot z=\frac{2k_f\Omega_0}{m}\sum_i\delta\Omega_i
$$

Arfagem positiva leva para a frente. Rolagem positiva leva para a direita, que é −y. Vamos ver se o computador concorda:

```python
def jacobiano(f, ponto, passo=1e-5):
    colunas = [(f(ponto + dx) - f(ponto - dx)) / (2 * passo) for dx in passo * np.eye(len(ponto))]
    return np.column_stack(colunas)

A = jacobiano(lambda x: derivada(x, u0), pairado)
B = jacobiano(lambda u: derivada(pairado, u), u0)
print("A:", A.shape, "B:", B.shape)
print("arfagem -> aceleração em x:", A[3, 7].round(3))
print("rolagem -> aceleração em y:", A[4, 6].round(3))
print("rotor -> aceleração em z:", A[5, 12].round(5), "e 2 k_f rotação/m:", (2 * k_f * rotacao / m).round(5))
print("comando -> aceleração em x, y, z:", np.abs(B[3:6]).max().round(9))
print("comando -> aceleração de guinada:", B[11].round(4))
```

```text
A: (16, 16) B: (16, 4)
arfagem -> aceleração em x: 9.81
rolagem -> aceleração em y: -9.81
rotor -> aceleração em z: 0.0099 e 2 k_f rotação/m: 0.0099
comando -> aceleração em x, y, z: 0.0
comando -> aceleração de guinada: [ 0.0071 -0.0071  0.0071 -0.0071]
```

O comando não acelera o drone na mesma hora: primeiro a rotação precisa mudar. A exceção é a guinada, por causa da reação das hélices ao serem aceleradas. Se as saídas forem posição e ângulos, C escolhe esses seis estados e D é zero.

O arrasto sumiu de A. A derivada de |s|s em zero é zero, e no pairado sem vento a velocidade é zero. Voando a uma velocidade $s_0$ aparece em A um termo $-2k_D|s_0|/m$, e é preciso linearizar de novo naquele ponto.

## Até onde o modelo simples presta?

Dê o mesmo empurrão nos quatro comandos, voe 0,2 s com os dois modelos e compare a altura:

```python
from scipy.integrate import solve_ivp

def altura_final(f, x0, duracao=0.2):
    return solve_ivp(lambda t, x: f(x), [0, duracao], x0, rtol=1e-11, atol=1e-13).y[2, -1]

for variacao in [10, 5, 2.5]:
    du = np.full(4, variacao)
    completo = altura_final(lambda x: derivada(x, u0 + du), pairado)
    linear = altura_final(lambda x: A @ x + B @ du, np.zeros(16))
    print(variacao, "rad/s: subiu", round(1000 * completo, 3), "mm, erro do linear", round(1e6 * abs(completo - linear), 2), "µm")
```

```text
10 rad/s: subiu 4.97 mm, erro do linear 36.21 µm
5 rad/s: subiu 2.476 mm, erro do linear 9.06 µm
2.5 rad/s: subiu 1.236 mm, erro do linear 2.26 µm
```

Metade do empurrão, um quarto do erro. É a assinatura do termo quadrático que o modelo linear jogou fora. Se o seu erro cair só pela metade, há um engano na derivada, não na aproximação.

## Mude e preveja

Coloque um vento de 5 m/s em x, com o drone no pairado: `derivada(pairado, u0, np.array([5, 0, 0]))[3:6]`. Preveja a aceleração antes de rodar. Depois calcule a arfagem que seguraria o drone no lugar.

<details>
<summary>O que aparece</summary>

A força é 0,08 · 25 = 2 N, e a aceleração é 2/1,2 = 1,67 m/s² na direção do vento. Para compensar com arfagem pequena, θ ≈ −1,67/9,81 = −0,17 rad, uns 10° contra o vento.

</details>

## Onde isso falha

Perto do chão o empuxo muda, e o ar de um rotor atrapalha o outro. Este modelo não vê nada disso. Também usa ângulos de Euler, que travam com o nariz a 90°: para acrobacia, troque por [quatérnios](/bracos/quaternios/). Se quiser corrigir o efeito do solo, meça o empuxo em função da altura dividida pelo raio e confira se a correção tende a 1 quando o drone se afasta do piso.

**Para baixar:** [Robotica-38-45.zip](/midia/robotica-38-45.zip) tem outra implementação deste modelo de 16 estados em `quad.py`, com os mesmos números. [Derivacoes.ipynb](/midia/derivacoes.ipynb) traz as contas simbólicas.

## Treino rápido

1. De onde sai a força que leva o drone para a frente?
2. Ele inclinou e o empuxo continuou igual ao peso. O que acontece com a altura?
3. A 60° de inclinação, quanto empuxo segura a altitude?
4. Por que são 16 estados, e não 12?
5. Você cortou o empurrão pela metade e o erro do modelo linear também caiu só pela metade. Isso é bom?

<details>

<summary>Respostas do treino</summary>

1. Do empuxo, inclinado junto com o corpo. Não existe motor apontado para a frente.
2. Cai. Só uma parte do empuxo continua segurando o peso.
3. O dobro do peso: $1/\cos60°=2$.
4. Os quatro a mais são as rotações dos motores, que não mudam na hora.
5. Não. Era para cair a um quarto. Procure um engano na derivada.

</details>

## Exercícios

**1.** Que empuxo mantém a altitude do drone de 1,2 kg inclinado a 45°? E a aceleração horizontal?

<details>
<summary>Resposta 1</summary>

$T=11{,}772/\cos45°=16{,}65$ N. A aceleração é $g\tan45°=9{,}81$ m/s².

</details>

**2.** Os motores morrem com o drone inclinado 40°. Qual a aceleração inicial, partindo do repouso?

<details>
<summary>Resposta 2</summary>

(0, 0, −9,81) m/s². Sem empuxo e sem velocidade, a inclinação não muda nada.

</details>

**3.** No pairado, mude as rotações em (ε, −ε, ε, −ε). O que muda em primeira ordem? E em segunda?

<details>
<summary>Resposta 3</summary>

Em primeira ordem, empuxo, rolagem e arfagem não mudam; a guinada muda $8k_m\Omega_0\varepsilon$. Em segunda ordem, a soma dos quadrados acrescenta $4k_f\varepsilon^2$ de empuxo. Durante a mudança também existe a reação das hélices.

</details>

**4.** Tire o módulo do arrasto e use $-k_D v_a^2$. Que teste simples pega o erro?

<details>
<summary>Resposta 4</summary>

A potência do arrasto, $F_D\cdot v_a$, nunca pode ser positiva em ar parado. Com velocidade negativa, a versão errada dá potência positiva: o ar empurraria o drone.

</details>

**5.** Por que o drone não consegue acelerar para a frente e continuar nivelado?

<details>
<summary>Resposta 5</summary>

Nivelado, o empuxo é vertical e não há outra força horizontal. São quatro atuadores para seis movimentos possíveis. Sistemas assim se chamam subatuados, e o drone paga a diferença inclinando.

</details>

**Próximo:** [V3 · Controle em torno do pairado](/voo/controle-do-pairado/)
