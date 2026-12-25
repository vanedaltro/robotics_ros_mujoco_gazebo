---
title: "3.5 · Direção Ackermann e modelo bicicleta"
description: "Empurre um carrinho de brinquedo com as rodas da frente viradas exatamente iguais. Ele faz a curva reclamando: uma das rodas arrasta de lado, range e gasta. Nenhum…"
---

Empurre um carrinho de brinquedo com as rodas da frente viradas exatamente iguais. Ele faz a curva reclamando: uma das rodas arrasta de lado, range e gasta. Nenhum carro de verdade vira as duas rodas no mesmo ângulo. E não é defeito de alinhamento.

**Por que a roda de dentro vira mais que a de fora?** Porque as duas precisam girar em torno do mesmo centro, e a de dentro está mais perto dele. Resolvida essa geometria, dá para trocar o carro inteiro por uma bicicleta de duas rodas e simular tudo com uma linha de tangente.

**Antes de começar:** [tangente e triângulos](/matematica/triangulos-e-angulos/), o [centro de giro](/robos-moveis/base-diferencial/) e, na última parte, [linearização](/matematica/varias-variaveis/).

## Todo mundo gira em torno do mesmo ponto

Em um carro, só as rodas da frente viram. As de trás apontam sempre para a frente do carro, então o centro de giro tem de estar na linha do eixo traseiro: é o único lugar em que elas não arrastam de lado.

Três medidas bastam. $L$ é a distância entre os eixos, $d$ a distância entre as rodas dianteiras e $R$ a distância do centro de giro ao meio do eixo traseiro, todas em metros. O ângulo que a roda vira é o **esterço**, $\delta$.

![Os três triângulos têm o mesmo cateto L. O outro cateto é menor para a roda interna, por isso ela vira mais.](/midia/ackermann-triangulos.png)

Para a roda rolar sem arrastar, a linha perpendicular a ela tem de passar pelo centro de giro. Isso forma um triângulo retângulo: um cateto é $L$, o outro é a distância lateral até o centro. Na curva à esquerda, a roda interna está a $R-d/2$ e a externa a $R+d/2$:

$$
\tan\delta_{\text{int}}=\frac{L}{R-d/2},\qquad \tan\delta_{\text{ext}}=\frac{L}{R+d/2}
$$

**Na mão:** $L$ = 2,5 m, $d$ = 1,6 m, $R$ = 5 m. Interna: 2,5/4,2 = 0,595, ou 30,8°. Externa: 2,5/5,8 = 0,431, ou 23,3°. Sete graus de diferença.

Na oficina você não vê o $R$. Inverta as duas frações e subtraia, e ele some:

$$
\frac{1}{\tan\delta_{\text{ext}}}-\frac{1}{\tan\delta_{\text{int}}}=\frac dL
$$

Meça os dois ângulos com um transferidor e confira se a conta dá $d/L$. É o teste de uma direção bem montada. Na curva à direita, troque quem é interna.

E se as duas rodas virassem igual, como no carrinho de brinquedo? Aperte o botão e procure o centro.

<cena-3d nome="centro-de-curva"></cena-3d>

![Ângulo de cada roda conforme o raio da curva. Verde é a interna, laranja a externa. Em curvas abertas, as duas quase se igualam.](/midia/v1.png)

[Assista à animação de 8 s](/midia/v1.mp4) e repare em como as curvas se aproximam quando o raio cresce.

```python
import numpy as np

entre_eixos = 2.5   # m
bitola = 1.6        # m, entre as rodas dianteiras
raio = 5.0          # m, do centro de giro ao meio do eixo traseiro
velocidade = 3.0    # m/s

interna = np.arctan(entre_eixos / (raio - bitola / 2))
externa = np.arctan(entre_eixos / (raio + bitola / 2))
virtual = np.arctan(entre_eixos / raio)

print("interna %.2f°   externa %.2f°   virtual %.2f°" % tuple(np.degrees([interna, externa, virtual])))
print("cot(externa) - cot(interna) = %.4f   bitola/entre-eixos = %.4f" % (1 / np.tan(externa) - 1 / np.tan(interna), bitola / entre_eixos))
print("guinada exata %.3f rad/s   com ângulo pequeno %.3f rad/s" % (velocidade * np.tan(virtual) / entre_eixos, velocidade * virtual / entre_eixos))
```

Saída:

```
interna 30.76°   externa 23.32°   virtual 26.57°
cot(externa) - cot(interna) = 0.6400   bitola/entre-eixos = 0.6400
guinada exata 0.600 rad/s   com ângulo pequeno 0.556 rad/s
```

## Do carro à bicicleta

Duas rodas dianteiras com ângulos diferentes dão trabalho. Troque-as por uma só, no meio do eixo, com $\tan\delta=L/R$. Faça o mesmo atrás. Sobrou uma bicicleta que faz a mesma curva: o **modelo bicicleta**. O ângulo "virtual" da saída acima é o dela.

Falta o movimento. O meio do eixo traseiro anda a $v$ em um círculo de raio $R$, então o rumo muda a $v/R$. Como $1/R=\tan\delta/L$:

$$
\dot x=v\cos\psi,\qquad \dot y=v\operatorname{sen}\psi,\qquad \dot\psi=\frac vL\tan\delta,\qquad \dot v=a
$$

A posição $(x,y)$ é a do meio do **eixo traseiro**. Se você usar o centro do carro com essas mesmas equações, a curva sai errada. Os comandos são a aceleração $a$ e o esterço $\delta$.

Olhe a terceira equação: se $v=0$, o rumo não muda, por mais que você vire o volante. Uma base diferencial gira no lugar; um carro, não. Repare também que escrevemos $\tan\delta/L$ em vez de dividir por $R$, que seria infinito na reta.

```python
from scipy.integrate import solve_ivp

def bicicleta(t, estado, aceleracao, esterco):
    x, y, psi, v = estado
    return [v * np.cos(psi), v * np.sin(psi), v * np.tan(esterco) / entre_eixos, aceleracao]

volta = 2 * np.pi / 0.6     # tempo de uma volta completa a 0,6 rad/s
caminho = solve_ivp(bicicleta, (0, volta), [0, 0, 0, 3.0], args=(0, virtual), max_step=0.05, rtol=1e-9).y
print("volta em %.2f s   ponto mais alto y = %.3f m   retorno a (%.4f, %.4f) m" % (volta, caminho[1].max(), abs(caminho[0, -1]), abs(caminho[1, -1])))

parado = solve_ivp(bicicleta, (0, 5), [0, 0, 0, 0.0], args=(0, virtual)).y[:, -1]
print("volante virado e carro parado:", parado)
```

Saída:

```
volta em 10.47 s   ponto mais alto y = 10.000 m   retorno a (0.0000, 0.0000) m
volante virado e carro parado: [0. 0. 0. 0.]
```

O círculo tem 10 m de diâmetro, os 5 m de raio que pedimos.

**Mude e preveja:** dobre a velocidade e mantenha o esterço. O raio muda? E o tempo de volta? Neste modelo, só o tempo. Guarde a desconfiança: um carro real a 100 km/h não é tão obediente.

## Pequenos desvios em torno da reta

Para projetar um controlador que mantenha o carro na faixa, interessa o comportamento perto da reta: velocidade $U$ constante, rumo e esterço quase zero. Para ângulos pequenos, $\operatorname{sen}\psi\approx\psi$ e $\tan\delta\approx\delta$. As equações do lado e do rumo ficam

$$
\dot y\approx U\psi,\qquad \dot\psi\approx\frac UL\,\delta
$$

Leia em voz alta: o esterço muda o rumo, e o rumo muda a posição lateral. Entre girar o volante e andar de lado há duas integrações. É por isso que quem dirige olhando para o capô ziguezagueia.

O SymPy monta as matrizes completas para o estado $(x,y,\psi,v)$ e os comandos $(a,\delta)$:

```python
import sympy as sp

x, y, psi, v, a, delta, L, U = sp.symbols("x y psi v a delta L U")
f = sp.Matrix([v * sp.cos(psi), v * sp.sin(psi), v * sp.tan(delta) / L, a])
reta = {v: U, psi: 0, delta: 0, a: 0}
A = f.jacobian([x, y, psi, v]).subs(reta)
B = f.jacobian([a, delta]).subs(reta)
print("A =", A.tolist())
print("B =", B.tolist())
```

Saída:

```
A = [[0, 0, 0, 1], [0, 0, U, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
B = [[0, 0], [0, 0], [0, U/L], [1, 0]]
```

As matrizes $A$ e $B$ são a entrada dos métodos de [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/). Se os sensores medem só a posição lateral e o rumo, a matriz de saída $C$ pega a segunda e a terceira linhas do estado.

## Onde isso falha

Tudo aqui é geometria: as rodas vão exatamente para onde apontam. Isso serve para robôs lentos e manobras de estacionamento. Em velocidade alta, os pneus se deformam e escorregam um pouco de lado, e a mesma esterçada faz outra curva. É o assunto de [Pneus e dinâmica lateral](/robos-moveis/pneus/). As matrizes acima valem só perto da reta; em uma curva longa, meça os desvios em relação à própria curva.

## Treino rápido

1. Qual roda da frente vira mais, a de dentro ou a de fora da curva?
2. Entre-eixos de 2 m e raio de 2 m. Qual o esterço virtual?
3. Volante todo virado e carro parado. O rumo muda?
4. Entre-eixos de 2,5 m, 5 m/s e tan δ = 0,1. Qual a guinada?
5. As duas rodas da frente no mesmo ângulo. O que acontece na curva?

<details>

<summary>Respostas do treino</summary>

1. A de dentro. Ela está mais perto do centro.
2. atan(1) = 45°.
3. Não. Sem velocidade não há guinada.
4. 5 × 0,1/2,5 = 0,2 rad/s.
5. Não há um centro comum, e alguma roda arrasta de lado.

</details>

## Exercícios

**1.** Uma empilhadeira tem $L$ = 2,5 m e quer uma curva de 12 m de raio. Qual o esterço virtual?

**2.** O batente da roda interna é 35°. Com $L$ = 2,5 m e $d$ = 1,6 m, qual o menor raio do meio do eixo traseiro?

**3.** Você mede 30° na roda interna e 25° na externa, no mesmo carro. A direção segue Ackermann?

**4.** Com $U$ = 3 m/s e $\delta$ = 0,02 rad constantes a partir da reta, estime o rumo e o desvio lateral depois de 2 s.

**5.** Por que trocar $\tan\delta$ por $\delta$ no exemplo de 26,57° merece cuidado?

<details>

<summary>Resposta 1</summary>

atan(2,5/12) = **11,8°**.

</details>

<details>

<summary>Resposta 2</summary>

R − 0,8 = 2,5/tan 35° = 3,57 m, então R = **4,37 m**.

</details>

<details>

<summary>Resposta 3</summary>

1/tan 25° − 1/tan 30° = 2,145 − 1,732 = 0,412. O esperado é 1,6/2,5 = 0,64. **Não segue**: a diferença entre as rodas é pequena demais e alguma delas arrasta.

</details>

<details>

<summary>Resposta 4</summary>

Guinada: 3 × 0,02/2,5 = 0,024 rad/s. Em 2 s, rumo de **0,048 rad**. Desvio: U × 0,024 × t²/2 = **0,144 m**. A simulação completa dá os mesmos 0,144 m.

</details>

<details>

<summary>Resposta 5</summary>

A guinada cai de 0,600 para 0,556 rad/s, um erro de 7%. Em ângulos de até uns 10°, a troca é boa; em manobra, não.

</details>

O pacote [Modelagem.zip](/midia/modelagem.zip) traz o caderno e o programa **pista.py**, que confere no MuJoCo se as duas rodas ficam tangentes à curva em 41 posições. O caminho ali é imposto; não há força de pneu. Para um veículo completo com controle, siga para [Projeto · Veículo Ackermann](/projetos/projeto-ackermann/).

**Próximo:** [3.6 · Rodas Mecanum: andar de lado](/robos-moveis/mecanum/)
