---
title: "4.12 · Vínculos, reações e forças de contato"
description: "A roda do robô passa por uma lombada e, por um instante, sai do chão. Seu simulador, muito aplicado, continua exigindo que ela encoste. Para cumprir a ordem, ele…"
---

A roda do robô passa por uma lombada e, por um instante, sai do chão. Seu simulador, muito aplicado, continua exigindo que ela encoste. Para cumprir a ordem, ele inventa uma força que **puxa** a roda para baixo. O chão não tem cola. Como ensinar isso ao programa?

Neste capítulo a gente calcula a força que um eixo, uma haste ou o chão precisa fazer para o movimento obedecer às regras. E aprende a perceber quando a regra deixou de valer.

**Antes de começar:** [Jacobiano e singularidades](/bracos/jacobiano/), [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) e [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/).

## Quanto a haste puxa?

Uma massa de 1 kg gira presa a uma haste de 1 m. No ponto mais baixo ela passa a 2 m/s. Que força a haste faz?

Ela segura o peso, 9,81 N, e ainda curva a trajetória. A aceleração para o centro é $v^2/L=4/1=4$ m/s², que pede mais 4 N. Total: **13,81 N**.

Nesse caso deu para pensar direto. Em um robô com dez juntas não dá. Vamos refazer a conta de um jeito que o computador consiga repetir.

![Haste de comprimento constante oscilando em um plano](/midia/t40.png)

▶ [Animação 3D da haste, 8 s](/midia/t40.mp4) · ▶ [Animação 2D da tração, 8 s](/midia/p40.mp4)

## A mesma regra, escrita três vezes

Use as coordenadas $q=(x,y)$ da massa, com origem no pivô. A haste impõe um **vínculo**, uma equação que a posição precisa cumprir:

$$
\phi(q)=\tfrac12\left(x^2+y^2-L^2\right)=0
$$

O ½ só está ali para sumir na derivada. Se $\phi$ vale zero o tempo todo, sua derivada também vale:

$$
\dot\phi=x\dot x+y\dot y=J\,v=0,\qquad J=[x\ \ y]
$$

Isso diz que a velocidade é perpendicular à haste. $J$ é o Jacobiano do vínculo. Derive outra vez, com a regra do produto:

$$
J\,a+\dot J\,v=0\quad\Rightarrow\quad J\,a=-(\dot x^2+\dot y^2)
$$

Cuidado com a tentação de escrever $Ja=0$. O termo da direita é a aceleração centrípeta (vezes $L$, que aqui vale 1 m). Sem ele, a massa sairia pela tangente.

![A velocidade é tangente ao círculo](/midia/a25.png)

*O comprimento é fixo, a velocidade só pode ser tangente. ▶ [Vídeo · Contato, a partir de 00:15](/midia/hd-04-contato.mp4).*

## A força que ninguém pediu

A haste só pode empurrar ou puxar ao longo dela mesma, que é a direção de $J^T$. Só falta o tamanho, um número que chamamos de $\lambda$, o **multiplicador de Lagrange**. A reação é $J^T\lambda$. Repare que ela não realiza trabalho: como $Jv=0$, a potência $\lambda Jv$ é zero.

Temos duas incógnitas, a aceleração e $\lambda$, e duas equações, Newton e o vínculo. Junte as duas em um sistema só:

$$
\begin{bmatrix}M&-J^T\\J&0\end{bmatrix}
\begin{bmatrix}a\\\lambda\end{bmatrix}=
\begin{bmatrix}F\\-\dot Jv\end{bmatrix}
$$

$M$ é a matriz de massa e $F$ reúne as forças conhecidas. Guarde esse formato: ele volta na Parte 5, nas condições de ótimo com igualdade, em [Restrições e programação quadrática](/controle/programacao-quadratica/).

No ponto mais baixo, $q=(0,-1)$ e $J=[0\ -1]$. A segunda linha dá $-a_y=-4$, ou $a_y=4$. A primeira dá $a_y+\lambda=-9{,}81$, então $\lambda=-13{,}81$ e a força $J^T\lambda$ é (0; 13,81) N, para cima.

```python
import numpy as np

q = np.array([0.0, -1.0])          # posição da massa (m)
v = np.array([2.0, 0.0])           # velocidade (m/s)
massa = 1.0
M = massa * np.eye(2)
F = np.array([0.0, -9.81 * massa])
J = q.reshape(1, 2)

sistema = np.block([[M, -J.T], [J, np.zeros((1, 1))]])
lado_direito = np.r_[F, -v @ v]
solucao = np.linalg.solve(sistema, lado_direito)
a = solucao[:2]
reacao = J.T[:, 0] * solucao[2]
print("aceleração:", a, "m/s²")
print("força da haste:", reacao, "N")
```

```text
aceleração: [0. 4.] m/s²
força da haste: [-0.   13.81] N
```

O valor de $\lambda$ depende de como você escreveu $\phi$. Multiplique $\phi$ por 2 e $\lambda$ cai pela metade. A força $J^T\lambda$ não muda, e é ela que interessa.

![Tração necessária na passagem pelo ponto inferior](/midia/p40.png)

Se em vez de haste fosse uma corda e a conta desse tração negativa, a corda ficaria frouxa. Haste empurra, corda não.

### Um atalho para achar só a reação

Pense em duas etapas. Primeiro solte o vínculo e calcule a aceleração livre: $Ma_0=F$. Depois veja quanto uma reação unitária acelera o vínculo: $W=JM^{-1}J^T$. A reação é o que falta dividido pelo que cada unidade consegue:

$$
W\lambda=-\dot Jv-Ja_0
$$

$W$ se chama operador de **Delassus**. Com muitos corpos e poucos contatos, o sistema fica pequeno. Se duas linhas de $J$ disserem a mesma coisa, como em uma mesa de quatro pés, $W$ perde posto: o movimento continua bem definido, mas a divisão da carga entre os pés, não.

## O braço que desliza em uma guia

Pendure um braço de dois elos, com 1 m e 1 kg concentrado na ponta de cada elo. A ponta corre em uma guia horizontal. A regra é "altura da ponta constante", e $J$ é a derivada dessa altura em relação aos dois ângulos. O programa usa os dois caminhos:

```python
import numpy as np

a, b = 0.75, -0.90                         # ângulos do ombro e do cotovelo (rad)
g = 9.81
M = np.array([[3 + 2 * np.cos(b), 1 + np.cos(b)],
              [1 + np.cos(b), 1.0]])
G = g * np.array([2 * np.sin(a) + np.sin(a + b), np.sin(a + b)])
J = np.array([[np.sin(a) + np.sin(a + b), np.sin(a + b)]])   # altura da ponta

sistema = np.block([[M, -J.T], [J, np.zeros((1, 1))]])
solucao = np.linalg.solve(sistema, np.r_[-G, 0.0])           # braço em repouso
aceleracao, reacao = solucao[:2], solucao[2]
print("acelerações:", aceleracao.round(3), "rad/s²  reação:", round(reacao, 2), "N")
print("aceleração vertical da ponta:", abs(J @ aceleracao)[0] < 1e-12)
W = (J @ np.linalg.solve(M, J.T))[0, 0]
livre = (J @ np.linalg.solve(M, -G))[0]
print("pelo caminho curto:", round(-livre / W, 2), "N")
```

```text
acelerações: [-0.235 -0.836] rad/s²  reação: 17.95 N
aceleração vertical da ponta: True
pelo caminho curto: 17.95 N
```

O `True` confirma que a ponta não acelera na vertical. A guia segura 17,95 N para cima. Se fosse apenas uma mesa, também serviria, porque a reação é positiva. Se desse negativa, a ponta levantaria e teríamos de recalcular sem a mesa.

## Por que a haste estica na simulação?

A gente impôs a aceleração certa. Mesmo assim, o comprimento cresce. Olhe um passo de Euler: a massa anda $hv$ na tangente, e a tangente sai do círculo. Por Pitágoras, o novo comprimento é $\sqrt{L^2+h^2v^2}$. Com 1 m, 2 m/s e passo de 0,1 s, vira 1,0198 m. Quase 2 cm em um único passo.

Esse tipo de problema, que mistura equações diferenciais com igualdades instantâneas, se chama **equação diferencial algébrica**, ou EDA (DAE em inglês).

![Sem correção, a massa se afasta do círculo](/midia/d16.png)

*Aqui o vínculo aparece com a letra g. Neste capítulo usamos φ, porque g já é a gravidade. A numeração na imagem é de uma edição anterior.*

O remédio mais direto é a **projeção**: depois de cada passo, ponha a massa de volta no círculo e retire a velocidade ao longo da haste.

```python
import numpy as np

def pendulo(projetar, h=0.008, passos=500):
    q = np.array([0.8, -0.6])
    v = np.zeros(2)
    maior_erro = 0.0
    energias = []
    for _ in range(passos):
        J = q.reshape(1, 2)
        sistema = np.block([[np.eye(2), -J.T], [J, np.zeros((1, 1))]])
        ax, ay, _ = np.linalg.solve(sistema, [0, -9.81, -v @ v])
        q = q + h * v
        v = v + h * np.array([ax, ay])
        if projetar:
            q = q / np.linalg.norm(q)
            v = v - q * (q @ v)
        maior_erro = max(maior_erro, abs(np.linalg.norm(q) - 1))
        energias.append(v @ v / 2 + 9.81 * q[1])
    return maior_erro, max(energias) - min(energias)

for projetar in [False, True]:
    erro, variacao = pendulo(projetar)
    print("projeção:", projetar, f" erro do comprimento {erro:.2g} m, variação de energia {variacao:.3f} J")
```

```text
projeção: False  erro do comprimento 0.12 m, variação de energia 0.228 J
projeção: True  erro do comprimento 2.2e-16 m, variação de energia 1.833 J
```

O comprimento ficou perfeito e a energia **piorou oito vezes**. Corrigir a geometria não conserta a física. Confira sempre os dois.

![A projeção devolve a massa ao círculo](/midia/d17.png)

*Normalizar q e retirar a parte radial de v restaura o vínculo. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Multicorpos, trecho de 01:30 a 02:00](/midia/hd-02-multicorpos.mp4).*

Os dois pêndulos rodam o programa acima. Compare o comprimento e depois a energia.

<cena-3d nome="pendulo-fora-do-circulo"></cena-3d>

Para guardar, não para decorar: em um mecanismo geral, a mesma ideia de "pôr de volta no círculo" vira a menor correção de posição, medida pela massa, $\delta q=-M^{-1}J^T(JM^{-1}J^T)^{-1}\phi$.

Outra saída é a **estabilização de Baumgarte**: em vez de exigir $\ddot\phi=0$, peça $\ddot\phi+2\zeta\omega\dot\phi+\omega^2\phi=0$, como se uma mola com amortecedor trouxesse o erro de volta ($\zeta$ é o amortecimento dela e $\omega$, a rapidez). Mola dura demais obriga o simulador a usar passos minúsculos.

Nem todo vínculo vem de uma posição. Uma roda não anda de lado, $-\dot x\sin\theta+\dot y\cos\theta=0$, mas com manobras ela chega a qualquer vaga. Esse tipo é **não holonômico**: limita a velocidade, não o lugar. O da haste é **holonômico**.

![A roda avança na tangente e não desliza de lado](/midia/a24.png)

*▶ [Vídeo · Contato, a partir de 00:00](/midia/hd-04-contato.mp4). A numeração na imagem é de uma edição anterior.*

## O chão empurra, mas não puxa

Voltando à lombada. Chame de $\phi$ a folga entre a roda e o chão, em m, e de $N$ a força normal, em N. As regras são:

$$
\phi\ge0,\qquad N\ge0,\qquad \phi\,N=0
$$

Não atravessa, não puxa, e só há força quando há contato. Isso se chama **complementaridade**.

Com a roda já encostada e sem velocidade vertical, seja $b$ a aceleração que ela teria sem o chão, positiva para cima, e $W$ a aceleração por newton de apoio. Então

$$
N=\max(0,\,-b/W)
$$

```python
import numpy as np

W = 0.2                                    # (m/s²) por newton
for b in [-9.81, 0.0, 2.0]:                # aceleração livre, para cima
    N = max(0.0, -b / W)
    print("b =", b, " N =", round(N, 2), "N  aceleração final =", b + W * N)

forca = np.array([0.8, 0.8])               # fração do limite em cada direção
print("tração combinada:", round(np.linalg.norm(forca), 3), "do limite")
```

```text
b = -9.81  N = 49.05 N  aceleração final = 0.0
b = 0.0  N = 0.0 N  aceleração final = 0.0
b = 2.0  N = 0.0 N  aceleração final = 2.0
tração combinada: 1.131 do limite
```

No terceiro caso a roda decola, e o programa deixa. Para o robô inteiro, $N=m(g+\ddot z_G)$: quando o centro de massa acelera para baixo com $g$, a normal é zero e começa o voo.

![Durante o voo, a normal é zero](/midia/a30.png)

*A trajetória mostra a fase depois da impulsão. ▶ [Vídeo · Contato, a partir de 01:30](/midia/hd-04-contato.mp4).*

A lombada da abertura, com 8 cm de altura e 1 m de comprimento, e uma roda que carrega 5 kg. A 2,5 m/s a conta já pede uma força negativa. É ali que a roda deveria decolar.

<cena-3d nome="roda-na-lombada"></cena-3d>

Se a roda **chega** com velocidade para baixo, antes vem a pancada, assunto do [próximo capítulo](/bracos/impacto/).

### O cone de atrito

A força de lado tem limite: $\sqrt{F_x^2+F_y^2}\le\mu N$. Para cada $N$, as forças permitidas formam um disco. Empilhando os discos, surge um cone. A última linha do programa mostra um erro comum: usar 80% do limite para a frente **e** 80% para o lado dá 113%, e o pneu escorrega. Um teste conservador é $|F_x|+|F_y|\le\mu N$.

![Limite de aderência e força solicitada](/midia/a29.png)

*Com N = 10 N e μ = 0,5, o limite é 5 N. Fora do cone, desliza. ▶ [Vídeo · Contato, a partir de 01:15](/midia/hd-04-contato.mp4).*

## Não tombar e não escorregar são coisas diferentes

Parado em piso plano, o robô não tomba se a projeção do centro de massa cair dentro do **polígono de suporte**, a região cercada pelos pontos de apoio. Com duas rodas no mesmo eixo, o polígono vira um segmento.

![Apoios e projeção do centro de massa](/midia/a26.png)

*Observe quando a projeção cruza a borda. ▶ [Vídeo · Contato, a partir de 00:30](/midia/hd-04-contato.mp4).*

O **centro de pressão** é a média dos apoios, pesada pelas normais: $x_{CoP}=(x_1N_1+x_2N_2)/(N_1+N_2)$.

![Normal esquerda e normal direita](/midia/a27.png)

*O ponto branco é o centro de pressão. Ele anda para o lado mais carregado. ▶ [Vídeo · Contato, a partir de 00:45](/midia/hd-04-contato.mp4).*

Acelerando para a frente, a carga vai para trás. Com altura $z_G$ constante e sem girar o corpo, o ponto se desloca para $x_{ZMP}=x_G-\dfrac{z_G}{g}\ddot x_G$. É o ZMP, deduzido em [Dinâmica centroidal e ZMP](/pernas-avancado/zmp/). Veja 10 kg a 0,8 m de altura, com apoios em ±1 m e μ = 0,5:

```python
massa, altura, meio_apoio, mu, g = 10.0, 0.8, 1.0, 0.5, 9.81
for ax in [0.0, 3.0, 6.0]:
    zmp = -altura * ax / g + 0.0
    N = massa * g
    N_esq = N * (1 - zmp / meio_apoio) / 2
    N_dir = N * (1 + zmp / meio_apoio) / 2
    segura = massa * ax <= mu * N
    print(f"ax={ax}  ZMP={zmp:.3f} m  apoios={N_esq:.1f} e {N_dir:.1f} N  adere: {segura}")
```

```text
ax=0.0  ZMP=0.000 m  apoios=49.1 e 49.1 N  adere: True
ax=3.0  ZMP=-0.245 m  apoios=61.1 e 37.1 N  adere: True
ax=6.0  ZMP=-0.489 m  apoios=73.1 e 25.0 N  adere: False
```

A 6 m/s², o ZMP está folgado dentro do apoio e mesmo assim o robô desliza: precisa de 60 N e o piso só dá 49. Um teste não substitui o outro.

![Projeção do centro e ZMP calculado](/midia/a28.png)

*Para acelerar à direita, o ZMP recua. ▶ [Vídeo · Contato, a partir de 01:00](/midia/hd-04-contato.mp4).*

**Experimente:** que μ deixa o robô acelerar a 6 m/s²? E que altura faria o ZMP sair do apoio?

<details>

<summary>O que aconteceu aqui</summary>

O atrito precisa dar conta de $\mu g\ge6$, então $\mu\ge6/9{,}81=0{,}61$.

O ZMP sai do apoio quando $h\cdot6/9{,}81$ passa de 1 m, ou seja, com o centro de massa acima de 1,64 m. É o dobro da altura atual.

</details>

## Onde isso falha

Corpos perfeitamente rígidos deixam perguntas sem resposta. Uma mesa de quatro pés rígida em um piso rígido não tem uma única divisão de carga. Na vida real quem decide é a deformação. Por isso simuladores como o MuJoCo usam um contato levemente macio.

## Treino rápido

1. Massa de 2 kg, haste de 1 m, 3 m/s no ponto mais baixo. Qual a força da haste?
2. A roda está a 1 cm do chão. Qual a normal?
3. A conta deu tração de −3 N em uma corda. O que fazer?
4. Robô de 10 kg com o centro de massa acelerando a 4 m/s² para baixo. Qual a normal?
5. Você usa 80% do limite para a frente e 60% para o lado. Escorrega?

<details>

<summary>Respostas do treino</summary>

1. 19,62 + 18 = 37,62 N.
2. Zero.
3. Tirar a corda da conta. Ela ficou frouxa.
4. 10 × (9,81 − 4) = 58,1 N.
5. Está exatamente no limite: √(0,64 + 0,36) = 1.

</details>

## Exercícios

**1.** Recalcule a força da haste para 4 m/s no ponto mais baixo. E se $\phi$ for multiplicada por dois?

**2.** Com L = 1 m, v = 2 m/s e passo de 0,05 s, quanto a haste estica em um passo de Euler?

**3.** Uma roda de 1 cm de folga pode ter $N>0$? E uma roda encostada com $N=-1$ N calculado?

**4.** Seja $v=(2,-3)$ e o vínculo $J=[0\ \ 1]$. Retire de $v$ a parte proibida com $v-J^T(JJ^T)^{-1}Jv$. Repita com $J=[1\ \ 0]$.

**5.** Bloqueie a primeira coordenada de um sistema com $M=\begin{bmatrix}3&1\\1&1\end{bmatrix}$ e $F=(0,1)$. Ache a aceleração livre e a reação.

**6.** Um peso de 10 kg em repouso está sobre dois apoios em −1 e +1 m. A normal da direita é 70 N. Onde está o centro de pressão?

<details>
<summary>Resposta 1</summary>

9,81 + 16 = 25,81 N. Dobrar φ dobra J e corta λ pela metade. A força Jᵀλ continua 25,81 N.

</details>

<details>
<summary>Resposta 2</summary>

√(1 + 0,1²) = 1,00499 m, ou 5 mm. Com passo de 0,1 s eram 19,8 mm: metade do passo, um quarto do erro.

</details>

<details>
<summary>Resposta 3</summary>

Não: com folga, a força é zero, mesmo que a roda esteja caindo. No segundo caso, a conta supôs um apoio que não existe. Remova o contato e recalcule em voo.

</details>

<details>
<summary>Resposta 4</summary>

Com J = [0 1] sobra (2, 0). Com J = [1 0] sobra (0, −3). Nos dois casos, Jv = 0. Em um impacto físico, a projeção usa a massa: troque Jᵀ por M⁻¹Jᵀ nos dois lugares.

</details>

<details>
<summary>Resposta 5</summary>

A aceleração livre é (−0,5; 1,5). Uma reação unitária acelera (0,5; −0,5). Para anular a primeira, λ = 1. O resultado é a = (0; 1).

</details>

<details>
<summary>Resposta 6</summary>

O total é 98,1 N, então a esquerda leva 28,1 N. O centro de pressão é (70 − 28,1)/98,1 ≈ 0,427 m, para a direita.

</details>

**Material para baixar:** [Robotica-38-45.zip](/midia/robotica-38-45.zip) traz o laboratório de vínculos, no notebook CursoAvancado.ipynb (siga o LEIA-ME.md). [Derivacoes.ipynb](/midia/derivacoes.ipynb) reúne verificações. Leitura complementar: [dinâmica multicorpos e contato, MIT](https://underactuated.mit.edu/multibody.html).

**Próximo:** [4.13 · Impacto e restituição](/bracos/impacto/)
