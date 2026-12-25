---
title: "4.14 · Quatérnios"
description: "Com três ângulos, a conta trava quando o nariz do robô aponta para o céu. Com uma matriz, ele carrega nove números e precisa consertá-los de vez em quando. Existe um…"
---

Com três ângulos, a conta trava quando o nariz do robô aponta para o céu. Com uma matriz, ele carrega nove números e precisa consertá-los de vez em quando. Existe um meio-termo? Existe: quatro números, sem trava, e o conserto é uma divisão.

O nome assusta mais do que a conta. Um quatérnio de rotação é só "em torno de qual eixo" e "quanto girou", guardados de um jeito que dá para multiplicar.

**Antes de começar:** [rotações em 3D](/bracos/rotacoes-3d/) e [produto escalar e vetorial](/matematica/vetores/).

## Um eixo, um ângulo, quatro números

Qualquer orientação pode ser alcançada com **um** giro em torno de **um** eixo. Chame o eixo de n, com comprimento 1, e o ângulo de α. O quatérnio guarda os dois assim:

$$
q=\left(n\sin\tfrac{\alpha}{2},\ \cos\tfrac{\alpha}{2}\right)=(x,\,y,\,z,\,w)
$$

Os três primeiros números são a parte vetorial, que aponta na direção do eixo. O último, w, é a parte escalar. Por que metade do ângulo? Calma, já explico: no giro, o quatérnio entra duas vezes, uma de cada lado, e cada uma contribui com metade.

Vamos ao caso de 90° em torno de z, com n = (0, 0, 1):

$$
q=(0,\ 0,\ \sin 45°,\ \cos 45°)=(0,\ 0,\ 0{,}7071,\ 0{,}7071)
$$

Não girar nada é α = 0, ou seja, $(0, 0, 0, 1)$. Essa é a identidade. O comprimento de q é sempre 1, porque $\sin^2+\cos^2=1$.

:::caution

**A pegadinha da ordem.** Este livro e o SciPy guardam (x, y, z, w), com o escalar no fim. MuJoCo e Eigen (no construtor) usam (w, x, y, z), com o escalar na frente. Misturar os dois não dá erro nenhum no programa. A identidade de um vira meia volta no outro, e o robô capota com muita convicção.

:::

## Como multiplicar dois quatérnios

O produto junta duas rotações em uma. Com as partes vetoriais $v_a, v_b$ e as escalares $w_a, w_b$:

$$
q_a\otimes q_b=\left(w_av_b+w_bv_a+v_a\times v_b,\ \ w_aw_b-v_a\cdot v_b\right)
$$

Olhe para o termo $v_a\times v_b$. O produto vetorial troca de sinal quando você troca a ordem, e é ele que faz o quatérnio lembrar que a ordem dos giros importa. Se os dois eixos são paralelos, esse termo é zero e a ordem deixa de importar, como deveria. Igual às matrizes, o da direita age primeiro.

Teste com dois giros em torno de z, de 60° e de 30°. As metades são 30° e 15°, então:

* 60°: z = sen 30° = 0,5 e w = cos 30° = 0,8660;
* 30°: z = sen 15° = 0,2588 e w = cos 15° = 0,9659.

As partes vetoriais são paralelas, o produto vetorial some e sobra:

$$
z=0{,}8660\cdot0{,}2588+0{,}9659\cdot0{,}5=0{,}7071
$$

$$
w=0{,}8660\cdot0{,}9659-0{,}5\cdot0{,}2588=0{,}7071
$$

Deu o quatérnio de 90°. 60 + 30 = 90, ufa.

## Girando um vetor na mão

Para desfazer um giro, inverta o eixo e mantenha o ângulo. É o **conjugado**, $q^*=(-v, w)$. Para girar um vetor p, coloque-o em um quatérnio com escalar zero e envolva com q e q*:

$$
(p',0)=q\otimes(p,0)\otimes q^*
$$

Gire a frente, p = (1, 0, 0), pelos nossos 90° em z. Chame s = 0,7071.

**Primeiro produto**, $q\otimes(p,0)$, com $v_a=(0,0,s)$, $w_a=s$, $v_b=(1,0,0)$ e $w_b=0$. O vetorial $(0,0,s)\times(1,0,0)$ é $(0,s,0)$, então a parte vetorial é $(s,0,0)+(0,s,0)=(s,s,0)$. O escalar é $0-0=0$.

**Segundo produto**, por $q^*=(0,0,-s,s)$. Agora $v_a=(s,s,0)$, $w_a=0$, $v_b=(0,0,-s)$ e $w_b=s$. O termo $w_bv_a$ dá $(s^2,s^2,0)$. O vetorial $(s,s,0)\times(0,0,-s)$ dá $(-s^2,\ s^2,\ 0)$. A soma é $(0,\ 2s^2,\ 0)$, e como $s^2=0{,}5$:

$$
p'=(0,\ 1,\ 0)
$$

A frente virou esquerda. Repare no meio do caminho: depois do primeiro produto o vetor estava em $(s,s,0)$, a 45°. O segundo completou os outros 45°. Está aí a metade do ângulo.

```python
import numpy as np

def produto(a, b):
    va, wa = a[:3], a[3]
    vb, wb = b[:3], b[3]
    vetor = wa * vb + wb * va + np.cross(va, vb)
    escalar = wa * wb - va @ vb
    return np.append(vetor, escalar)

def conjugado(q):
    return np.append(-q[:3], q[3])

def de_eixo_angulo(eixo, graus):
    eixo = np.array(eixo) / np.linalg.norm(eixo)
    meio = np.deg2rad(graus) / 2
    return np.append(np.sin(meio) * eixo, np.cos(meio))

def girar(q, vetor):
    puro = np.append(vetor, 0)
    return produto(produto(q, puro), conjugado(q))[:3]

np.set_printoptions(precision=4, suppress=True)
q = de_eixo_angulo([0, 0, 1], 90)
print("q:", q)
print("frente girada:", girar(q, [1, 0, 0]))
```

```text
q: [0.     0.     0.7071 0.7071]
frente girada: [0. 1. 0.]
```

Os próximos blocos continuam no mesmo arquivo. Vamos repetir a experiência da caneta de [Rotações em 3D](/bracos/rotacoes-3d/), girando em y e depois em x, e comparar com a biblioteca:

```python
from scipy.spatial.transform import Rotation

giro_x = de_eixo_angulo([1, 0, 0], 90)
giro_y = de_eixo_angulo([0, 1, 0], 90)
composto = produto(giro_x, giro_y)
print("Y, depois X:", composto, girar(composto, [0, 0, 1]))
print("igual ao SciPy:", np.allclose(composto, (Rotation.from_quat(giro_x) * Rotation.from_quat(giro_y)).as_quat()))
```

```text
Y, depois X: [0.5 0.5 0.5 0.5] [ 1. -0.  0.]
igual ao SciPy: True
```

## Dois quatérnios, a mesma pose

Troque o sinal dos quatro números. No giro, q aparece duas vezes e os dois sinais se cancelam:

$$
(-q)\otimes(p,0)\otimes(-q)^*=q\otimes(p,0)\otimes q^*
$$

Então q e −q são **a mesma orientação**. Faz sentido: girar 90° para um lado e 270° para o outro termina no mesmo lugar.

![q e −q são pontos opostos no círculo do meio ângulo, mas representam a mesma rotação. A numeração na imagem é de uma edição anterior.](/midia/b39.png)

A animação está em [Robótica em Manim](/midia/robotica-manim.mp4), em 15:12.

Isso morde na prática. Se o seu controlador calcula o erro subtraindo componentes, ele pode ver um erro enorme entre duas poses idênticas e mandar o robô dar a volta mais longa. Compare pelo ângulo, usando o módulo do produto escalar:

$$
\text{ângulo entre }a\text{ e }b=2\arccos|a\cdot b|
$$

```python
print("diferença dos componentes:", np.linalg.norm(q - (-q)))
print("mesma matriz:", np.allclose(Rotation.from_quat(q).as_matrix(), Rotation.from_quat(-q).as_matrix()))

def angulo_entre(a, b):
    return np.rad2deg(2 * np.arccos(min(1, abs(a @ b))))

print("ângulo entre q e -q:", angulo_entre(q, -q))
print("ângulo entre q e a identidade:", angulo_entre(q, np.array([0, 0, 0, 1])).round(4))
```

```text
diferença dos componentes: 2.0
mesma matriz: True
ângulo entre q e -q: 0.0
ângulo entre q e a identidade: 90.0
```

O `min(1, ...)` existe porque o arredondamento pode produzir 1,0000000002, e o arco cosseno disso não existe.

## De uma pose a outra: slerp

O robô está numa pose e precisa chegar em outra. Como preencher o meio do caminho? A ideia óbvia é andar em linha reta nos três ângulos. Funciona mal: as duas poses podem estar perto uma da outra e ter números bem diferentes. Arfagem de 120° costuma ser devolvida como guinada 180°, arfagem 60° e rolagem 180°. É a mesma pose.

O **slerp** (*spherical linear interpolation*) anda pelo arco mais curto, girando em torno de um eixo fixo e com velocidade constante. Se $\Omega$ é o ângulo entre os dois quatérnios, com $\cos\Omega=a\cdot b$:

$$
q(t)=\frac{\operatorname{sen}((1-t)\Omega)\,a+\operatorname{sen}(t\Omega)\,b}{\operatorname{sen}\Omega}
$$

E aqui o sinal cobra a conta. Se $a\cdot b<0$, troque o sinal de um deles, ou o braço vai pelo lado longo.

```python
import numpy as np
from scipy.spatial.transform import Rotation, Slerp

def slerp(a, b, t):
    c = a @ b
    if c < 0:                                    # q e -q são a mesma pose: escolha o lado curto
        b, c = -b, -c
    ang = np.arccos(min(1, c))
    if ang < 1e-6:
        return a
    return (np.sin((1 - t) * ang) * a + np.sin(t * ang) * b) / np.sin(ang)

def graus(a, b):
    return np.degrees(2 * np.arccos(min(1, abs(a @ b))))

saida, chegada = [0, 60, 0], [180, 60, 180]      # guinada, arfagem e rolagem, em graus
a, b = Rotation.from_euler("ZYX", [saida, chegada], degrees=True).as_quat()
ts = np.linspace(0, 1, 101)
pelo_slerp = np.array([slerp(a, b, t) for t in ts])
retas = np.outer(1 - ts, saida) + np.outer(ts, chegada)
pelos_angulos = Rotation.from_euler("ZYX", retas, degrees=True).as_quat()
print("chegada escrita como arfagem de 120°: mesma pose?", np.isclose(graus(b, Rotation.from_euler("ZYX", [0, 120, 0], degrees=True).as_quat()), 0, atol=1e-3))
print("confere com o SciPy:", np.allclose(Rotation.from_quat(pelo_slerp).as_matrix(), Slerp([0, 1], Rotation.from_quat([a, b]))(ts).as_matrix()))
print(f"ângulo entre as poses: {graus(a, b):.1f}°")
for nome, q in (("slerp", pelo_slerp), ("três ângulos", pelos_angulos)):
    print(f"{nome:13} giro total {sum(graus(x, y) for x, y in zip(q, q[1:])):.1f}°")

a, b = Rotation.from_euler("z", [[0], [150]], degrees=True).as_quat()
media = 0.75 * a + 0.25 * b
print(f"em 1/4 de um giro de 150°: slerp {graus(a, slerp(a, b, 0.25)):.1f}°   média normalizada {graus(a, media / np.linalg.norm(media)):.1f}°")
```

```text
chegada escrita como arfagem de 120°: mesma pose? True
confere com o SciPy: True
ângulo entre as poses: 60.0°
slerp         giro total 60.0°
três ângulos  giro total 93.2°
em 1/4 de um giro de 150°: slerp 37.5°   média normalizada 33.0°
```

O giro necessário era de 60°. Pelos três ângulos, a ferramenta passeou 93°. A última linha mostra o atalho comum: tirar a média dos quatérnios e normalizar. O caminho é o mesmo, mas o ritmo não: ela começa devagar e corre no meio. Para poses próximas, a diferença some, e o atalho é ótimo.

<cena-3d nome="arco-do-slerp"></cena-3d>

O slerp para de repente em cada pose. Para sair e chegar suave, use como $t$ um dos perfis de [Trajetórias](/bracos/trajetorias/). E ele só cuida da orientação: não sabe se há uma mesa no meio do caminho.

## Do quatérnio para a matriz

Para girar muitos vetores com a mesma atitude, vale montar a matriz uma vez. Expandindo $q\otimes(p,0)\otimes q^*$ e separando o que multiplica p:

$$
R=(w^2-v^Tv)\,I+2vv^T+2w\,[v]_\times
$$

Aqui $v v^T$ é a matriz 3×3 com os produtos dois a dois, e $[v]_\times$ é a matriz do produto vetorial. Todo termo tem dois componentes de q multiplicados, e aí está outra prova de que −q dá a mesma R.

```python
def para_matriz(q):
    q = q / np.linalg.norm(q)
    v, w = q[:3], q[3]
    cruz = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return (w**2 - v @ v) * np.eye(3) + 2 * np.outer(v, v) + 2 * w * cruz

print(para_matriz(de_eixo_angulo([0, 0, 1], 90)))
```

```text
[[ 0. -1.  0.]
 [ 1.  0.  0.]
 [ 0.  0.  1.]]
```

É a mesma matriz de 90° que montamos com colunas em Rotações em 3D. A função normaliza antes de converter. Se a norma for zero, não há rotação nenhuma ali: recuse o dado.

## Integrando o giroscópio

O giroscópio entrega ω em rad/s, nos eixos do corpo. Em um passo curto h, o corpo gira ‖ω‖h em torno da direção de ω. O quatérnio desse pedacinho é aproximadamente $(\tfrac{h}{2}\omega,\ 1)$, porque o seno de um ângulo pequeno é quase o próprio ângulo. Multiplique à direita, já que o giro foi medido no corpo, subtraia q e divida por h:

$$
\dot q=\tfrac12\,q\otimes(\omega,0)
$$

Nada de dividir por cosseno. Não existe pose em que essa conta exploda.

Vamos girar a 90°/s em torno de y por 40 s, com passo de 0,01 s. São dez voltas completas, passando dez vezes por 90° de arfagem, e o robô deveria terminar onde começou:

```python
omega = np.array([0, np.deg2rad(90), 0])
h = 0.01

def simular(normalizar):
    q = np.array([0, 0, 0, 1.0])
    for _ in range(4000):
        q = q + h * 0.5 * produto(q, np.append(omega, 0))
        if normalizar:
            q = q / np.linalg.norm(q)
    return q

for normalizar in [False, True]:
    q_final = simular(normalizar)
    print(normalizar, "norma:", np.linalg.norm(q_final).round(4), "erro em graus:", angulo_entre(q_final / np.linalg.norm(q_final), np.array([0, 0, 0, 1])).round(3))
```

```text
False norma: 1.1313 erro em graus: 0.074
True norma: 1.0 erro em graus: 0.074
```

Sem normalizar, o quatérnio engordou 13%. A normalização resolve isso, mas olhe a última coluna: os 0,074° de erro de ângulo continuam lá. Normalizar conserta o comprimento, não o ângulo.

Para consertar o ângulo, trate o passo como o que ele é, uma rotação inteira em torno de ω:

```python
def passo_exato(q, omega, h):
    angulo = np.linalg.norm(omega) * h
    if angulo == 0:
        return q
    return produto(q, de_eixo_angulo(omega, np.rad2deg(angulo)))

q_exato = np.array([0, 0, 0, 1.0])
for _ in range(4000):
    q_exato = passo_exato(q_exato, omega, h)
print("norma:", np.linalg.norm(q_exato).round(6), "erro em graus:", angulo_entre(q_exato, np.array([0, 0, 0, 1])).round(3))
```

```text
norma: 1.0 erro em graus: 0.0
```

Essa versão é exata enquanto ω for constante dentro do passo. Em um robô de verdade ele não é, e sobra um erro bem menor.

## Mude e preveja

Troque h por 0,1 na simulação e reduza o laço para 400 passos. Chute antes de rodar: o erro do método simples cresce umas 10 vezes ou umas 100? E o do passo exato, muda?

<details>
<summary>O que aparece</summary>

O método simples vai para 7,4°, cem vezes mais. O erro de cada passo cresce com h³, e são dez vezes menos passos: sobra h². O passo exato continua em zero.

</details>

## Onde isso falha

Quatérnio é ótimo para guardar e integrar, e péssimo para conversar. Ninguém olha para (0,5; 0,5; 0,5; 0,5) e enxerga a pose. Mostre rolagem, arfagem e guinada na tela, guarde quatérnio na memória. E ele não corrige sensor ruim: se o giroscópio tem um desvio constante, a integração acumula esse desvio com toda a elegância. Quem resolve isso é a [estimação de atitude](/estimacao/atitude/).

O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) reúne outras verificações de rotação e velocidade do livro.

## Treino rápido

1. Qual o quatérnio de quem não girou?
2. E o de 180° em torno de x?
3. A parte escalar é 0,866. Qual o ângulo?
4. q e −q são poses diferentes?
5. O produto escalar entre as duas poses do slerp deu −0,9. O que fazer antes?

<details>

<summary>Respostas do treino</summary>

1. (0, 0, 0, 1).
2. (1, 0, 0, 0).
3. 2 × 30° = 60°.
4. Não. São a mesma.
5. Trocar o sinal de uma delas, para ir pelo caminho curto.

</details>

## Exercícios

**1.** Escreva o quatérnio de 180° em torno de z e o de 270° em torno de z.

<details>
<summary>Resposta 1</summary>

180°: $(0,0,\sin 90°,\cos 90°)=(0,0,1,0)$. 270°: $(0,0,\sin 135°,\cos 135°)=(0,0,0{,}7071,-0{,}7071)$. O segundo é o oposto de $(0,0,-0{,}7071,0{,}7071)$, que é o giro de −90°.

</details>

**2.** Uma biblioteca devolveu (0,7071; 0; 0; 0,7071). Que rotação é essa se o escalar vem no fim? E se vem na frente?

<details>
<summary>Resposta 2</summary>

Com o escalar no fim, o eixo é x e o ângulo é 90°. Com o escalar na frente, a parte vetorial é (0, 0, 0,7071): 90° em torno de z. Mesmos números, poses diferentes.

</details>

**3.** Mostre que $q\otimes q^*$ é a identidade quando a norma de q é 1.

<details>
<summary>Resposta 3</summary>

A parte vetorial é $w(-v)+wv+v\times(-v)=0$. A escalar é $w^2-v\cdot(-v)=w^2+v\cdot v=1$. Sobra (0, 0, 0, 1).

</details>

**4.** Um controlador usa $q_{alvo}-q_{medido}$ como erro. Descreva um caso em que ele faz bobagem e proponha um conserto.

<details>
<summary>Resposta 4</summary>

Se o medido for o oposto do alvo, a pose está certa e o erro calculado tem norma 2. Use $q_{erro}=q_{medido}^*\otimes q_{alvo}$ e, se a parte escalar for negativa, troque o sinal dos quatro componentes. Assim o robô escolhe sempre o caminho curto.

</details>

**5.** Prove com a fórmula da matriz que R(q) = R(−q).

<details>
<summary>Resposta 5</summary>

Troque v por −v e w por −w. Os termos $w^2$, $v^Tv$, $vv^T$ e $w[v]_\times$ são produtos de dois componentes, e os dois sinais negativos se cancelam em cada um. Nada muda.

</details>

**Próximo:** [4.15 · Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/)
