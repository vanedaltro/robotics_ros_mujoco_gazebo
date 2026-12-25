---
title: "4.7 · Braço 3R e Denavit–Hartenberg"
description: "O braço de dois elos vive numa folha de papel. Ponha a base dele em cima de um prato giratório e pronto: ele alcança o espaço inteiro à volta. Uma junta a mais, e o…"
---

O braço de dois elos vive numa folha de papel. Ponha a base dele em cima de um prato giratório e pronto: ele alcança o espaço inteiro à volta. Uma junta a mais, e o desenho no caderno já não ajuda tanto.

Dá para resolver no olho? Este dá. O de seis juntas, não. Por isso a gente aprende agora uma receita que funciona para qualquer braço e confere com a geometria enquanto ainda cabe na cabeça.

**Antes de começar:** [Dois elos, uma ponta](/bracos/braco-de-dois-elos/), [Cinemática inversa: dois cotovelos](/bracos/cinematica-inversa/) e [Rotações em 3D](/bracos/rotacoes-3d/). Se multiplicar matrizes ainda dá calafrio, passe em [Matrizes e sistemas lineares](/matematica/matrizes/).

## O braço

"3R" quer dizer três juntas de rotação:

- $q_1$ gira a base em torno do eixo vertical;
- $q_2$ levanta o braço, medido a partir da horizontal;
- $q_3$ dobra o cotovelo, medido a partir do prolongamento do primeiro elo.

O ombro fica a $H = 0{,}10$ m do chão. Os elos têm $L_1 = 0{,}30$ m e $L_2 = 0{,}20$ m.

## Primeiro, no olho

Olhe o braço de lado, no plano vertical que contém os elos. Ali ele é o velho braço de dois elos. A distância horizontal da ponta ao eixo da base e a altura são

$$
r = L_1\cos q_2 + L_2\cos(q_2+q_3), \qquad z = H + L_1\operatorname{sen} q_2 + L_2\operatorname{sen}(q_2+q_3)
$$

A base só escolhe para que lado esse plano aponta:

$$
x = r\cos q_1, \qquad y = r\operatorname{sen} q_1
$$

Teste: $q = (90°, 0, 90°)$. O primeiro elo está deitado, o segundo em pé. $r = 0{,}30$ m e $z = 0{,}10 + 0{,}20 = 0{,}30$ m. A base aponta para +y, então a ponta está em (0; 0,30; 0,30) m. Guarde esse ponto, ele volta já.

## Uma caixa que gira e desloca

Para juntas em sequência, o que a gente quer é empilhar movimentos: gire, ande, gire, ande. A ferramenta é a matriz 4 × 4 de [Rotações em 3D](/bracos/rotacoes-3d/), que gira e desloca num produto só:

$$
T = \begin{bmatrix} R & p \\ 0\;0\;0 & 1 \end{bmatrix}
$$

$R$ diz para onde os eixos do novo referencial apontam; $p$ diz onde está a origem dele, em metros. O vetor ganha um 1 no fim, só para o deslocamento entrar na conta. Encadear é multiplicar: $T_{0\to 3} = T_1 T_2 T_3$, da base para a ponta.

## A receita de Denavit–Hartenberg

Entre duas juntas vizinhas, a posição relativa mais geral pediria seis números. Em 1955, Denavit e Hartenberg notaram que, se você escolher bem os referenciais, **quatro bastam**. As regras de escolha são duas:

1. O eixo $z$ de cada referencial fica em cima do eixo de uma junta.
2. O eixo $x$ do próximo referencial fica na perpendicular comum entre os dois eixos $z$.

Com isso, para ir de um referencial ao seguinte, faça quatro movimentos, nesta ordem:

| Ordem | Número | Movimento | Pergunta que ele responde |
| --- | --- | --- | --- |
| 1 | $\theta$ | gire em torno de $z$ | quanto a junta virou? |
| 2 | $d$ | ande ao longo de $z$ | quanto subiu pelo eixo da junta? |
| 3 | $a$ | ande ao longo do novo $x$ | qual o comprimento do elo? |
| 4 | $\alpha$ | gire em torno do novo $x$ | quanto o próximo eixo está torcido? |

Atenção: aqui $a$ é um **comprimento**, letra tradicional desta receita. O ângulo do ombro, que nos outros capítulos se chama $a$, aqui é $q_2$.

Multiplique as quatro matrizes, com $c = \cos$ e $s = \operatorname{sen}$:

$$
T = \begin{bmatrix}
c_\theta & -s_\theta c_\alpha & s_\theta s_\alpha & a\,c_\theta \\
s_\theta & c_\theta c_\alpha & -c_\theta s_\alpha & a\,s_\theta \\
0 & s_\alpha & c_\alpha & d \\
0 & 0 & 0 & 1
\end{bmatrix}
$$

Não decore. Leia a última coluna: a origem nova está a uma distância $a$, na direção $\theta$, e subiu $d$. O ângulo $\alpha$ não move a origem, só torce os eixos.

![Dois referenciais ligados por uma linha da tabela: gira 35 graus, sobe 0,10 m, anda 0,30 m e torce 55 graus](/midia/passo-dh.png)

**À mão**, com $\theta = 35°$, $d = 0{,}10$ m, $a = 0{,}30$ m, $\alpha = 55°$: a origem vai para $(0{,}30\cos 35°;\ 0{,}30\operatorname{sen}35°;\ 0{,}10) = (0{,}246;\ 0{,}172;\ 0{,}100)$ m.

## A tabela do nosso braço

| Junta | $\theta$ | $d$ (m) | $a$ (m) | $\alpha$ |
| --- | --- | --- | --- | --- |
| 1 | $q_1$ | 0,10 | 0 | +90° |
| 2 | $q_2$ | 0 | 0,30 | 0 |
| 3 | $q_3$ | 0 | 0,20 | 0 |

A linha 1 sobe até o ombro e torce 90°, porque o eixo da base é vertical e o do ombro é horizontal. As linhas 2 e 3 são dois elos com eixos paralelos: nada de torcer, só comprimento.

Percorra a tabela, um movimento por vez, e veja o quadro laranja andar da base até a ponta:

<cena-3d nome="quadros-dh"></cena-3d>

Uma tabela de três linhas descreve a geometria toda. Para outro braço, troque a tabela e o programa continua igual.

:::caution

Existem duas convenções com o mesmo nome. A deste capítulo é a clássica. A "modificada" (de Craig) põe $a$ e $\alpha$ antes de $\theta$ e $d$, e a tabela muda. Antes de copiar os números de um manual, confira qual delas ele usa.

:::

## O caminho de volta

Dada a ponta $(x, y, z)$, quais são os ângulos? A geometria separa o problema em dois.

**Base.** Ela aponta para o alvo, $q_1 = \operatorname{atan2}(y, x)$. Ou fica de costas para ele, e o braço se debruça para trás. Para tratar os dois casos, use $s = +1$ ou $s = -1$:

$$
q_1 = \operatorname{atan2}(s\,y,\ s\,x), \qquad r = s\,\sqrt{x^2 + y^2}
$$

**Braço.** No plano vertical, sobra o de dois elos, com alvo em $(r,\ z - H)$. A lei dos cossenos dá o cotovelo:

$$
\cos q_3 = \frac{r^2 + (z-H)^2 - L_1^2 - L_2^2}{2 L_1 L_2}, \qquad q_3 = \operatorname{atan2}\!\left(\pm\sqrt{1 - \cos^2 q_3},\ \cos q_3\right)
$$

Se o cosseno sair de \[−1, 1], o alvo está fora do alcance. O ombro é a direção do alvo menos o desvio que o cotovelo causa:

$$
q_2 = \operatorname{atan2}(z - H,\ r) - \operatorname{atan2}(L_2\operatorname{sen}q_3,\ L_1 + L_2\cos q_3)
$$

Duas escolhas de base vezes duas de cotovelo: até **quatro** soluções.

## Bora rodar

O programa faz a ida pela tabela e a volta pela geometria. Se as duas contas concordam, é difícil as duas estarem erradas do mesmo jeito.

```python
import numpy as np
H, L1, L2 = 0.10, 0.30, 0.20                      # m

def dh(theta, d, a, alfa):
    c, s, ca, sa = np.cos(theta), np.sin(theta), np.cos(alfa), np.sin(alfa)
    return np.array([[c, -s*ca,  s*sa, a*c],
                     [s,  c*ca, -c*sa, a*s],
                     [0,    sa,    ca,   d],
                     [0,     0,     0,   1]])

def direta(q):
    tabela = [(q[0], H, 0, np.pi/2), (q[1], 0, L1, 0), (q[2], 0, L2, 0)]
    T = np.eye(4)
    pontos = [T[:3, 3]]
    for linha in tabela:
        T = T @ dh(*linha)
        pontos.append(T[:3, 3])
    return np.array(pontos)                       # base, ombro, cotovelo, ponta

def inversa(x, y, z):
    solucoes = []
    for lado in (1, -1):                          # base de frente ou de costas
        r = lado*np.hypot(x, y)
        c3 = (r*r + (z-H)**2 - L1**2 - L2**2) / (2*L1*L2)
        if abs(c3) > 1:
            continue                              # fora do alcance
        for cot in (1, -1):                       # os dois cotovelos
            q3 = np.arctan2(cot*np.sqrt(1 - c3*c3), c3)
            q2 = np.arctan2(z-H, r) - np.arctan2(L2*np.sin(q3), L1 + L2*np.cos(q3))
            solucoes.append((np.arctan2(lado*y, lado*x), q2, q3))
    return solucoes

if __name__ == "__main__":
    print(dh(np.radians(35), .10, .30, np.radians(55)).round(3))
    print(direta(np.radians([0, 0, 0]))[-1], direta(np.radians([90, 0, 90]))[-1].round(3))
    for q in inversa(0, 0.30, 0.30):
        print(np.degrees(q).round(2), "->", direta(q)[-1].round(6) + 0.0)
```

```text
[[ 0.819 -0.329  0.47   0.246]
 [ 0.574  0.47  -0.671  0.172]
 [ 0.     0.819  0.574  0.1  ]
 [ 0.     0.     0.     1.   ]]
[0.5 0.  0.1] [0.  0.3 0.3]
[90. -0. 90.] -> [0.  0.3 0.3]
[ 90.    67.38 -90.  ] -> [0.  0.3 0.3]
[-90.   112.62  90.  ] -> [0.  0.3 0.3]
[-90. 180. -90.] -> [0.  0.3 0.3]
```

Quatro listas de ângulos, a mesma ponta. Mas desenhe os elos e repare no que acontece:

![À esquerda, as quatro soluções de um ponto desenhadas em 3D, que se sobrepõem duas a duas. À direita, mapa do determinante do Jacobiano em função de q2 e q3.](/midia/braco-3r-solucoes.png)

São quatro soluções e **dois** desenhos. Girar a base 180° e passar o braço por cima da cabeça põe os elos no mesmo lugar. Para o programa são respostas diferentes, e a escolha importa: ir de uma para a outra dá meia volta na base, e o ombro real quase nunca chega a 180°. Descarte as que violam os limites das juntas e, das que sobrarem, fique com a mais próxima da posição atual.

## Onde o braço trava

O Jacobiano liga velocidade das juntas a velocidade da ponta, $\dot p = J(q)\,\dot q$. Derivando $x$, $y$ e $z$, com $Z = L_1\operatorname{sen}q_2 + L_2\operatorname{sen}(q_2+q_3)$, $c_{23} = \cos(q_2+q_3)$ e $s_{23} = \operatorname{sen}(q_2+q_3)$:

$$
J = \begin{bmatrix}
-r\,s_1 & -Z\,c_1 & -L_2 s_{23}\,c_1 \\
\;\;r\,c_1 & -Z\,s_1 & -L_2 s_{23}\,s_1 \\
0 & r & L_2 c_{23}
\end{bmatrix},
\qquad \det J = -\,r\,L_1 L_2 \operatorname{sen} q_3
$$

Quando o determinante é zero, a ponta perde uma direção de movimento. O produto mostra as duas maneiras de isso acontecer:

- $\operatorname{sen}q_3 = 0$: braço esticado ou totalmente dobrado. É a singularidade que o braço plano já tinha.
- $r = 0$: a ponta está em cima do eixo da base. Girar a base não a move. Essa é nova.

**Preveja antes de rodar:** a ponta anda de lado a 0,10 m/s, passando a 1 cm do eixo da base. Quantas voltas por segundo a base precisa dar?

```python
import numpy as np
from c44a import direta, inversa, L1, L2          # o programa anterior, salvo como c44a.py

def jacobiano(q):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    r = L1*np.cos(q[1]) + L2*np.cos(q[1]+q[2])
    Z = L1*np.sin(q[1]) + L2*np.sin(q[1]+q[2])
    s23, c23 = np.sin(q[1]+q[2]), np.cos(q[1]+q[2])
    return np.array([[-r*s1, -Z*c1, -L2*s23*c1],
                     [ r*c1, -Z*s1, -L2*s23*s1],
                     [    0,     r,     L2*c23]])

print("ponta passando perto do eixo da base, a 0,10 m/s para o lado:")
for dist in (0.30, 0.10, 0.03, 0.01):
    q = inversa(dist, 0, 0.45)[0]
    dq = np.linalg.solve(jacobiano(q), [0, 0.10, 0])
    print(f"r={dist:.2f} m  dq={dq.round(2) + 0.0} rad/s")
print("ponta indo para fora, a 0,10 m/s, com o braço quase esticado:")
for dist in (0.30, 0.45, 0.49, 0.4999):
    q = inversa(dist, 0, 0.10)[1]
    dq = np.linalg.solve(jacobiano(q), [0.10, 0, 0])
    print(f"x={dist:.4f} m  q3={np.degrees(q[2]):7.2f}°  dq={dq.round(2) + 0.0} rad/s")
```

```text
ponta passando perto do eixo da base, a 0,10 m/s para o lado:
r=0.30 m  dq=[0.33 0.   0.  ] rad/s
r=0.10 m  dq=[1. 0. 0.] rad/s
r=0.03 m  dq=[3.33 0.   0.  ] rad/s
r=0.01 m  dq=[10.  0.  0.] rad/s
ponta indo para fora, a 0,10 m/s, com o braço quase esticado:
x=0.3000 m  q3=-109.47°  dq=[ 0.   -0.12  0.53] rad/s
x=0.4500 m  q3= -52.83°  dq=[ 0.   -0.35  0.94] rad/s
x=0.4900 m  q3= -23.44°  dq=[ 0.   -0.81  2.05] rad/s
x=0.4999 m  q3=  -2.34°  dq=[ 0.   -8.16 20.41] rad/s
```

A 1 cm do eixo, a base precisa de 10 rad/s, mais de uma volta e meia por segundo, para a ponta andar a passo de tartaruga. A matriz também foi conferida contra diferenças finitas em 200 posturas sorteadas: a maior diferença foi 10⁻¹⁰.

## Onde isso falha

Três juntas escolhem três coisas, e a gente gastou todas na posição. A ponta chega ao parafuso, mas o ângulo da chave é o que sair. Para escolher também a orientação são precisas seis juntas, com a mesma tabela e mais três linhas: [Projeto · Manipulador de seis juntas](/bracos/projeto-manipulador/).

O DH também fica sensível quando dois eixos vizinhos são quase paralelos: a perpendicular comum muda de lugar com um erro mínimo de montagem. E aqui não há massa nem força; saber onde a ponta está não diz quanto torque segura o braço.

## Treino rápido

1. Com q = (0, 0, 0), onde está a ponta?
2. E com q = (90°, 0, 0)?
3. Com q = (0, 90°, 0), a que altura fica a ponta?
4. A ponta está a 0,20 m do eixo e anda de lado a 0,10 m/s. Quanto gira a base?
5. Quantas juntas para escolher posição e orientação?

<details>

<summary>Respostas do treino</summary>

1. Em (0,50; 0; 0,10) m.
2. Em (0; 0,50; 0,10) m.
3. 0,10 + 0,50 = 0,60 m.
4. 0,1/0,2 = 0,5 rad/s.
5. Seis.

</details>

## Exercícios

**1.** Calcule à mão a ponta para $q = (0, 90°, -90°)$ e confira com `direta`.

<details>

<summary>Resposta 1</summary>

O primeiro elo está em pé e o segundo deitado para a frente. $r = 0 + 0{,}20 = 0{,}20$ m e $z = 0{,}10 + 0{,}30 + 0 = 0{,}40$ m. A ponta está em (0,20; 0; 0,40) m.

</details>

**2.** Quais distâncias ao **ombro** a ponta alcança? O alvo (0,6; 0; 0,1) m é possível?

<details>

<summary>Resposta 2</summary>

De $|L_1 - L_2| = 0{,}10$ m a $L_1 + L_2 = 0{,}50$ m, sem contar limites de junta. O alvo está a 0,60 m do ombro, fora do alcance. `inversa(.6, 0, .1)` devolve uma lista vazia. Trate esse caso no seu programa: lista vazia não é comando.

</details>

**3.** A base gira a no máximo 2 rad/s e você quer mover a ponta de lado a 0,10 m/s. Qual é a menor distância segura do eixo?

<details>

<summary>Resposta 3</summary>

$\dot q_1 = v/r \le 2$, então $r \ge 0{,}10/2 = 0{,}05$ m. Desvie do cilindro de 5 cm em torno do eixo ou reduza a velocidade lá dentro.

</details>

**4.** Uma ferramenta reta de 5 cm entra na ponta, alinhada com o segundo elo. O que muda na tabela? E se ela estivesse inclinada?

<details>

<summary>Resposta 4</summary>

Alinhada: $a_3$ passa de 0,20 para 0,25 m, e nada mais. Inclinada: multiplique no fim por uma matriz fixa, a transformação da ferramenta, com a rotação e o deslocamento dela. A inversa passa a ter de descontar essa matriz antes de começar.

</details>

**5.** Para o alvo (0; 0,30; 0,30), o braço está em $q = (80°, 50°, -70°)$. Qual das quatro soluções você escolheria?

<details>

<summary>Resposta 5</summary>

(90°; 67,38°; −90°). As mudanças são de 10°, 17,4° e 20°. As outras pedem cruzar o cotovelo ou dar meia volta na base.

</details>

**Próximo:** [4.8 · Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/)
