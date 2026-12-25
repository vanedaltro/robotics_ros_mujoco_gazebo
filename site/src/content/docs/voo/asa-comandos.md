---
title: "V10 · Superfícies de controle e propulsão"
description: "Você puxa o manche e uma plaquinha na cauda mexe poucos graus. O avião inteiro levanta o nariz. Como um pedaço tão pequeno manda em dois quilos de avião?"
---

Você puxa o manche e uma plaquinha na cauda mexe poucos graus. O avião inteiro levanta o nariz. Como um pedaço tão pequeno manda em dois quilos de avião?

Alavanca. A força na cauda é modesta, mas está longe do centro de massa. Neste capítulo a gente transforma deflexões em forças e momentos, e termina com um arquivo `aviao.py` que voa.

**Antes de começar:** [aerodinâmica da asa](/voo/asa-aerodinamica/), [seis graus de liberdade](/voo/asa-mecanica/) e [aproximação de Taylor](/matematica/exponencial-e-taylor/). Eixos da aviação: x no nariz, y na asa direita, z para baixo.

## Quatro comandos

| Comando | Onde fica | Positivo faz | Unidade |
| --- | --- | --- | --- |
| profundor $\delta_e$ | cauda horizontal | nariz **para baixo** | rad |
| aileron $\delta_a$ | pontas das asas | rolar para a direita | rad |
| leme $\delta_r$ | cauda vertical | nariz **para a esquerda** | rad |
| tração T | motor | acelerar | N |

Dois deles vão ao contrário do que você chutaria. Não é defeito: profundor positivo é a borda de trás para baixo, que levanta a cauda e abaixa o nariz. Todo projeto escolhe sinais, e nem todos escolhem iguais. Antes do primeiro voo, mexa em um comando por vez e veja para onde vai o momento.

Os **flaps** são outra história: mudam a curvatura da asa, e com ela sustentação, arrasto e momento ao mesmo tempo. Trate cada posição de flap como outro avião, com tabela e equilíbrio próprios.

## Do comando ao momento

Como na asa, juntamos a complicação da forma em coeficientes sem unidade. Os momentos ganham uma dimensão a mais, porque momento é força vezes distância:

$$
M_b=\bar qS\begin{bmatrix}b\,C_l\\c\,C_m\\b\,C_n\end{bmatrix}
$$

b = 2 m é a envergadura, de ponta a ponta, e c = 0,275 m é a corda, a largura da asa. $C_l$ é rolagem, $C_m$ arfagem e $C_n$ guinada. Cuidado: $C_l$ minúsculo é rolagem, $C_L$ maiúsculo é sustentação. Quem inventou isso não tinha que programar.

E quanto vale $C_m$? Depende do ângulo de ataque, do profundor e da velocidade de giro. Perto de um ponto de voo, qualquer função suave é quase uma reta em cada variável, que é a primeira linha da série de Taylor:

$$
C_m\approx C_{m0}+\frac{\partial C_m}{\partial\alpha}\alpha+\frac{\partial C_m}{\partial\hat q}\hat q+\frac{\partial C_m}{\partial\delta_e}\delta_e
$$

Para o nosso avião didático:

$$
C_m=0{,}04-0{,}9\,\alpha-8\,\hat q-1{,}1\,\delta_e
$$

Esses números se chamam **derivadas de estabilidade**, e os sinais contam uma história:

* **−0,9 α:** se uma rajada levanta o nariz, aparece momento para baixá-lo. O avião quer voltar sozinho. Com sinal positivo, ele quer capotar.
* **−8 q̂:** girar gera resistência ao giro. É o amortecedor.
* **−1,1 δₑ:** é o seu comando.

### Taxas sem unidade

Quando o avião rola a p rad/s, a ponta da asa desce com velocidade pb/2. O que importa é essa velocidade comparada à do voo:

$$
\hat p=\frac{pb}{2V},\qquad \hat q=\frac{qc}{2V},\qquad \hat r=\frac{rb}{2V}
$$

Rolar a 1 rad/s voando a 14 m/s dá $\hat p=0{,}071$. A asa que desce vê o ar vindo mais de baixo, sustenta mais e freia a rolagem.

### Uma conta à mão

A 14 m/s, $\bar qS=120\cdot0{,}55=66{,}0$ N. Cinco graus de profundor são 0,0873 rad:

$$
\Delta M_y=-1{,}1\cdot0{,}0873\cdot66{,}0\cdot0{,}275=-1{,}74\ \text{N·m}
$$

Com inércia de 0,32 kg·m², isso dá uma aceleração inicial de 5,4 rad/s². Cinco graus de plaquinha, e o nariz sai a mais de 300 graus por segundo ao quadrado.

![Momento de arfagem contra profundor, com α fixo em 0,05 rad. A reta cruza o zero perto de −0,0045 rad. O rótulo "A3" é de uma edição anterior.](/midia/a3.png)

[Assistir à animação do profundor · 8 s](/midia/a3.mp4)

### O lado de lado

Para força lateral, rolagem e guinada, tudo se mistura:

$$
C_Y=-0{,}65\beta-0{,}08\hat p+0{,}25\hat r+0{,}16\delta_r
$$

$$
C_l=-0{,}12\beta-0{,}55\hat p+0{,}12\hat r+0{,}17\delta_a+0{,}03\delta_r
$$

$$
C_n=0{,}18\beta-0{,}04\hat p-0{,}28\hat r+0{,}02\delta_a-0{,}12\delta_r
$$

Dois termos merecem apresentação. O $0{,}18\,\beta$ é a cauda trabalhando de cata-vento: se o ar chega pela direita, ela vira o nariz para a direita. O $-0{,}12\,\beta$ em $C_l$ vem do formato das asas e levanta a asa que está do lado do vento.

E o $+0{,}02\,\delta_a$: aqui o aileron ajuda o nariz a entrar na curva. Em muitos aviões é o contrário, a asa que sobe tem mais arrasto e puxa o nariz **para fora**. É a guinada adversa, e o piloto a corrige com o leme.

## O avião inteiro em um arquivo

Salve como `aviao.py`. Os próximos capítulos importam dele. É a mesma física de `voo.py`, do pacote para baixar, com nomes mais longos.

```python
import numpy as np

massa, g, densidade = 2.0, 9.81, 1.225
S, b, c = 0.55, 2.0, 0.275
I = np.diag([0.28, 0.32, 0.50])

def corpo_para_ned(phi, theta, psi):
    cx, sx = np.cos(phi), np.sin(phi)
    cy, sy = np.cos(theta), np.sin(theta)
    cz, sz = np.cos(psi), np.sin(psi)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

def cargas(velocidade_do_ar, omega, comando):
    u, v, w = velocidade_do_ar
    V = np.linalg.norm(velocidade_do_ar)
    alpha, beta = np.arctan2(w, u), np.arcsin(v / V)
    p, q, r = omega * np.array([b, c, b]) / (2 * V)
    profundor, aileron, leme, tracao = comando

    C_L = 0.25 + 4.8 * alpha + 3 * q + 0.3 * profundor
    C_D = 0.035 + 0.055 * C_L**2
    C_Y = -0.65 * beta - 0.08 * p + 0.25 * r + 0.16 * leme
    C_l = -0.12 * beta - 0.55 * p + 0.12 * r + 0.17 * aileron + 0.03 * leme
    C_m = 0.04 - 0.9 * alpha - 8 * q - 1.1 * profundor
    C_n = 0.18 * beta - 0.04 * p - 0.28 * r + 0.02 * aileron - 0.12 * leme

    qS = 0.5 * densidade * V**2 * S
    vento_para_corpo = corpo_para_ned(0, -alpha, 0) @ corpo_para_ned(0, 0, beta)
    forca = qS * vento_para_corpo @ np.array([-C_D, C_Y, -C_L]) + np.array([tracao, 0, 0])
    momento = qS * np.array([b * C_l, c * C_m, b * C_n])
    return forca, momento

def derivada(x, comando, vento_ned=np.zeros(3)):
    velocidade, omega = x[3:6], x[9:12]
    phi, theta, psi = x[6:9]
    p, q, r = omega
    R = corpo_para_ned(phi, theta, psi)
    forca, momento = cargas(velocidade - R.T @ vento_ned, omega, comando)
    peso = R.T @ np.array([0, 0, g])
    guinada = (q * np.sin(phi) + r * np.cos(phi)) / np.cos(theta)
    taxas = [p + np.sin(theta) * guinada, q * np.cos(phi) - r * np.sin(phi), guinada]
    return np.concatenate([
        R @ velocidade,
        forca / massa + peso - np.cross(omega, velocidade),
        taxas,
        np.linalg.solve(I, momento - np.cross(omega, I @ omega)),
    ])
```

O motor aqui empurra na linha do centro de massa e responde na hora. Se ele fosse montado acima ou abaixo, faltaria somar o momento $r\times F$. Se demorasse, a tração ganharia um estado: $\tau_m\dot T=T_{comando}-T$, como nos [rotores do drone](/voo/empuxo-e-mistura/).

## Testando um comando por vez

Na mesma pasta:

```python
import numpy as np
from aviao import cargas

np.set_printoptions(precision=3, suppress=True)
ar = np.array([14.0, 0, 0])
parado = np.zeros(3)
base = cargas(ar, parado, np.zeros(4))[1]
for nome, coluna in [("profundor", 0), ("aileron", 1), ("leme", 2)]:
    comando = np.zeros(4)
    comando[coluna] = np.deg2rad(5)
    print(nome, "+5 graus -> momento extra", cargas(ar, parado, comando)[1] - base, "N·m")

rolando = np.array([1.0, 0, 0])
print("rolando a 1 rad/s -> momento extra", cargas(ar, rolando, np.zeros(4))[1] - base, "N·m")
```

```text
profundor +5 graus -> momento extra [ 0.    -1.743  0.   ] N·m
aileron +5 graus -> momento extra [1.959 0.    0.23 ] N·m
leme +5 graus -> momento extra [ 0.346  0.    -1.383] N·m
rolando a 1 rad/s -> momento extra [-5.188  0.    -0.377] N·m
```

O profundor bateu com a conta à mão. Aileron e leme mexem em dois eixos cada um. E a última linha é o amortecimento: rolar a 1 rad/s gera mais que o dobro do momento que 5° de aileron conseguem fazer.

Mexa em um comando por vez e confira para onde o avião vai.

<cena-3d nome="comandos-do-aviao"></cena-3d>

## Mude e preveja

Troque a velocidade de 14 para 7 m/s. Por quanto se divide o momento do profundor? E o de amortecimento da rolagem?

<details>
<summary>O que aparece</summary>

O do profundor cai 4 vezes, com V². O do amortecimento cai só 2: a pressão dinâmica divide por 4, mas a taxa sem unidade dobra. Devagar, os comandos ficam "moles".

</details>

## Onde isso falha

As retas valem para ângulos pequenos. Um profundor a 40° descola o próprio ar e para de obedecer. Há uma armadilha de contagem também: se os coeficientes de momento foram medidos em torno do centro de massa, a força da cauda vezes a distância já está neles. Não some de novo. Se o centro de massa mudou de lugar, os coeficientes mudaram com ele.

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip).

## Treino rápido

1. Por que uma plaquinha na cauda consegue levantar o avião inteiro?
2. Você puxou o manche. O profundor foi para positivo ou negativo?
3. O $-0{,}9\,\alpha$ do momento serve para quê?
4. Aileron fixo em 5°. O avião para em um ângulo ou continua rolando?
5. A velocidade caiu pela metade. Os comandos ficam mais fortes ou mais fracos?

<details>

<summary>Respostas do treino</summary>

1. Porque está longe do centro de massa. É alavanca.
2. Negativo. Aqui, positivo abaixa o nariz.
3. Para o avião voltar sozinho quando uma rajada levanta o nariz.
4. Continua rolando. Aileron comanda velocidade de rolagem.
5. Mais fracos, quatro vezes. A força vai com $V^2$.

</details>

## Exercícios

**1.** Com α = 0,05 rad e sem giro, que profundor zera o momento? Isso equilibra o avião?

<details>
<summary>Resposta 1</summary>

$0{,}04-0{,}045-1{,}1\delta_e=0$ dá −0,004545 rad. Só zera o momento. O avião ainda pode acelerar para cima ou para a frente; falta equilibrar as forças, assunto do próximo capítulo.

</details>

**2.** Mantendo 5° de aileron, a rolagem acelera até o amortecimento empatar. Qual a taxa final a 14 m/s, ignorando o resto?

<details>
<summary>Resposta 2</summary>

$0{,}17\cdot0{,}0873=0{,}55\,\hat p$, logo $\hat p=0{,}027$ e $p=0{,}027\cdot2\cdot14/2=0{,}378$ rad/s, uns 22° por segundo. Aileron comanda **velocidade** de rolagem, não ângulo.

</details>

**3.** Um projeto novo tem $C_{m\alpha}=+0{,}3$. O que acontece quando uma rajada levanta o nariz?

<details>
<summary>Resposta 3</summary>

O momento levanta ainda mais o nariz. Sem um computador corrigindo o tempo todo, o avião diverge. Costuma ser centro de massa muito para trás.

</details>

**4.** Quanto de profundor cancela uma força de motor de 5 N aplicada 2 cm acima do centro de massa, a 14 m/s?

<details>
<summary>Resposta 4</summary>

Motor acima empurra o nariz para baixo com $5\cdot0{,}02=0{,}1$ N·m. O profundor precisa fazer +0,1: $\delta_e=-0{,}1/(1{,}1\cdot66{,}0\cdot0{,}275)=-0{,}0050$ rad, ou −0,29°.

</details>

**Próximo:** [V11 · Equilíbrio de voo e linearização](/voo/asa-equilibrio/)
