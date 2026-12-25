---
title: "V11 · Equilíbrio de voo e linearização"
description: "O drone em equilíbrio fica parado. E o avião? Parado no ar ele cai. Para um avião a 14 m/s, equilíbrio é continuar a 14 m/s, em linha reta, sem o piloto encostar em…"
---

O drone em equilíbrio fica parado. E o avião? Parado no ar ele cai. Para um avião a 14 m/s, equilíbrio é continuar a 14 m/s, em linha reta, sem o piloto encostar em nada. Que ângulo, que profundor e quanta tração fazem isso?

A aviação chama esse ponto de *trim*. Achar o trim é resolver três equações, e em volta dele o avião fica quase linear, que é tudo de que um controlador precisa.

**Antes de começar:** [superfícies de controle](/voo/asa-comandos/), com o arquivo `aviao.py` salvo, e [Jacobiano e linearização](/matematica/varias-variaveis/). Eixos da aviação, com z para baixo.

## Três incógnitas, três equações

Voo reto, nivelado, sem vento e sem derrapar. Asas niveladas e nada girando: $\phi=\beta=p=q=r=0$. Como a trajetória é horizontal, o nariz aponta para cima exatamente o ângulo de ataque: $\theta=\alpha$.

Você escolhe V. Faltam α, profundor $\delta_e$ e tração T. As equações são força zero ao longo do avião, força zero perpendicular a ele e momento zero:

$$
0=T-D_a\cos\alpha+L\sin\alpha-mg\sin\theta
$$

$$
0=-D_a\sin\alpha-L\cos\alpha+mg\cos\theta
$$

$$
0=M_y
$$

Para ângulo pequeno, dá para chegar perto à mão. A 14 m/s:

1. Sustentação igual ao peso: $C_L=0{,}297$.
2. Momento zero: $0{,}04-0{,}9\alpha-1{,}1\delta_e=0$, logo $\delta_e=0{,}0364-0{,}818\alpha$.
3. Coloque em $C_L=0{,}25+4{,}8\alpha+0{,}3\delta_e$: $0{,}297=0{,}261+4{,}555\alpha$, então $\alpha\approx0{,}0080$ rad e $\delta_e\approx0{,}030$ rad. (O $0{,}3\delta_e$ é a parte do profundor na sustentação, que já estava no `aviao.py`: ele também é uma asinha.)
4. Tração igual ao arrasto: $T\approx66\,(0{,}035+0{,}055\cdot0{,}297^2)=2{,}63$ N.

O computador faz o mesmo sem aproximar. Salve estas funções, com os imports, em `equilibrio.py`, ao lado de `aviao.py`:

```python
import numpy as np
from scipy.optimize import root
from aviao import derivada

def ponto_de_voo(V, gama, alpha, profundor, tracao):
    x = np.zeros(12)
    x[3:6] = [V * np.cos(alpha), 0, V * np.sin(alpha)]
    x[7] = alpha + gama
    return x, np.array([profundor, 0, 0, tracao])

def equilibrio(V=14.0, gama=0.0):
    def sobra(z):
        x, comando = ponto_de_voo(V, gama, *z)
        return derivada(x, comando)[[3, 5, 10]]

    solucao = root(sobra, [0.01, 0, 2])
    assert solucao.success
    return ponto_de_voo(V, gama, *solucao.x)

def jacobiano(f, z, passo=1e-5):
    colunas = [(f(z + dz) - f(z - dz)) / (2 * passo) for dz in passo * np.eye(len(z))]
    return np.column_stack(colunas)
```

O `root` procura os três números que zeram as acelerações $\dot u,\dot w,\dot q$. Zerar aceleração ou força dá na mesma: só muda uma divisão por massa ou inércia. Agora, em outro arquivo:

```python
import numpy as np
from aviao import derivada
from equilibrio import equilibrio, jacobiano

np.set_printoptions(precision=5, suppress=True)
x0, u0 = equilibrio()
print("alfa:", x0[7].round(5), "rad, profundor:", u0[0].round(5), "rad, tração:", u0[3].round(3), "N")
print("derivada:", np.abs(derivada(x0, u0)).round(6))
for V in [8, 10, 14, 20]:
    x, u = equilibrio(V)
    print(V, "m/s: alfa", np.rad2deg(x[7]).round(2), "graus, profundor", np.rad2deg(u[0]).round(2), "graus, tração", u[3].round(2), "N")
x, u = equilibrio(14, np.deg2rad(5))
print("subindo a 5 graus: tração", u[3].round(2), "N, sobe", -derivada(x, u)[2].round(2), "m/s")
```

```text
alfa: 0.00789 rad, profundor: 0.02991 rad, tração: 2.631 N
derivada: [14.  0.  0.  0.  0.  0.  0.  0.  0.  0.  0.  0.]
8 m/s: alfa 8.02 graus, profundor -4.48 graus, tração 1.73 N
10 m/s: alfa 4.0 graus, profundor -1.19 graus, tração 1.8 N
14 m/s: alfa 0.45 graus, profundor 1.71 graus, tração 2.63 N
20 m/s: alfa -1.44 graus, profundor 3.26 graus, tração 4.88 N
subindo a 5 graus: tração 4.34 N, sobe 1.22 m/s
```

Olhe a segunda linha. O 14 está certo: é a posição avançando para o norte. Exigir as doze derivadas iguais a zero eliminaria justamente a solução que queremos.

Mais devagar, o nariz sobe e o profundor vai para o negativo, que é puxar o manche.

Tente achar o trim na mão, antes de apertar o botão. Depois mude a velocidade.

<cena-3d nome="ache-o-equilibrio"></cena-3d>

![Ângulo de ataque de equilíbrio para cada velocidade, em graus. O rótulo "A4" é de uma edição anterior.](/midia/a4.png)

[Assistir à animação do equilíbrio · 8 s](/midia/a4.mp4)

## Subir e fazer curva

**Subida reta.** Seja γ o ângulo da trajetória acima do horizonte, com $\theta=\alpha+\gamma$. Na direção do voo, o motor vence o arrasto **e** um pedaço do peso:

$$
T\cos\alpha=D_a+mg\sin\gamma,\qquad L+T\sin\alpha=mg\cos\gamma
$$

Para 5°, $mg\sin5°=1{,}71$ N, exatamente o que a tração subiu na saída acima. Repare que a sustentação ficou um tiquinho **menor**. Quem faz o avião subir é o motor, não a asa.

**Curva nivelada.** Incline as asas em φ. A parte vertical da sustentação segura o peso e a horizontal faz a curva. Desprezando o empurrão vertical do motor e a força lateral:

$$
L\cos\phi=mg,\qquad L\sin\phi=\frac{mV^2}{R}\quad\Rightarrow\quad R=\frac{V^2}{g\tan\phi}
$$

Com 30° e 14 m/s, o raio é 34,6 m, e a asa sustenta $1/\cos30°=1{,}155$ pesos. O rumo muda a V/R = 0,405 rad/s. E não caia na armadilha: φ e θ estão constantes, mas p, q e r não são zero, porque o avião inteiro gira em torno da vertical. Para o trim completo da curva, imponha a taxa de rumo e [converta para o corpo](/voo/asa-mecanica/).

## Uma reta em volta do trim

Chame de δx e δu o que se afasta do voo nominal:

$$
\delta\dot x=A\,\delta x+B\,\delta u+\text{(termos quadráticos)}
$$

Por que não sobra uma constante? Porque o voo nominal obedece ao modelo, e as duas constantes se cancelam na subtração. Se você linearizar em um ponto que **não** é trim, sobra um resíduo $f(x_0,u_0)-\dot x_0$ e o modelo linear deriva sozinho.

Cada coluna de A sai de uma [diferença central](/matematica/derivadas/): mexa um pouquinho em um estado, para mais e para menos, e veja quanto a derivada muda:

$$
A_{:i}\approx\frac{f(x_0+he_i,u_0)-f(x_0-he_i,u_0)}{2h}
$$

```python
A = jacobiano(lambda x: derivada(x, u0), x0)
B = jacobiano(lambda u: derivada(x0, u), u0)
A_outro = jacobiano(lambda x: derivada(x, u0), x0, passo=2e-5)
print(A.shape, B.shape, "diferença ao dobrar o passo:", np.abs(A - A_outro).max() < 1e-6)
print("arfagem -> altitude:", -A[2, 7].round(3), "m/s por rad")
print("profundor -> aceleração de arfagem:", B[10, 0].round(2), "rad/s² por rad")
```

```text
(12, 12) (12, 4) diferença ao dobrar o passo: True
arfagem -> altitude: 14.0 m/s por rad
profundor -> aceleração de arfagem: -62.42 rad/s² por rad
```

Dois números para conferir de cabeça. Levantar o nariz θ radianos sem mudar a velocidade no corpo aponta os 14 m/s para cima: 14θ. E o profundor dá $-1{,}1\cdot66\cdot0{,}275/0{,}32=-62{,}4$.

Repetir com outro passo é um hábito barato. Se o resultado mudar, o passo é grande demais (erro da aproximação) ou pequeno demais (arredondamento).

## Mude e preveja

Peça `equilibrio(5)`. O modelo vai achar uma resposta? Ela é possível? Olhe o ângulo de ataque e lembre a [velocidade de estol](/voo/asa-aerodinamica/).

<details>

<summary>O que aparece</summary>

Ele acha, todo contente: 24,3° de ângulo de ataque e profundor em −17,8°. Só que isso pede $C_L=2{,}19$, e a asa para em 1,2. Abaixo de 7 m/s, a resposta é uma solução da equação e não um voo.

</details>

## Onde isso falha

O solucionador não conhece o estol nem os limites do motor. Ele acha o zero da equação, mesmo que o zero peça uma asa que não existe. Sempre confira ângulo, profundor e tração depois. E a reta vale perto do trim: a 14 m/s ela não serve para prever o avião a 9.

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip) traz `trim`, `jac` e `linear` em `voo.py`, com os mesmos resultados.

## Treino rápido

1. Equilíbrio de avião é ficar parado?
2. Você quer voar mais devagar, nivelado. O nariz sobe ou desce?
3. Quem faz o avião subir: a asa ou o motor?
4. Em uma curva de 60°, quantos pesos a asa segura?
5. O computador achou um trim. Pode confiar?

<details>

<summary>Respostas do treino</summary>

1. Não. É continuar igual, em linha reta e com a mesma velocidade.
2. Sobe. Com menos ar, a asa precisa de mais ângulo.
3. O motor. Na subida reta, a sustentação até diminui um pouco.
4. Dois.
5. Só depois de conferir o ângulo contra o estol e a tração contra o motor.

</details>

## Exercícios

**1.** Quantos metros o avião anda em 10 s no trim de 14 m/s?

<details>
<summary>Resposta 1</summary>

140 m, para o norte, com altitude constante.

</details>

**2.** Uma curva de 60° a 14 m/s: raio, fator de carga e velocidade de estol.

<details>
<summary>Resposta 2</summary>

$R=196/(9{,}81\cdot1{,}732)=11{,}5$ m. A asa sustenta 2 pesos. O estol sobe para 6,97 · √2 = 9,86 m/s.

</details>

**3.** O motor entrega no máximo 12 N. Qual o maior ângulo de subida a 14 m/s, aproximando o arrasto por 2,63 N?

<details>
<summary>Resposta 3</summary>

$\sin\gamma=(12-2{,}63)/19{,}62=0{,}478$, cerca de 28,5°.

</details>

**4.** Alguém linearizou o avião com a tração 1 N acima do trim. Que erro aparece no modelo linear?

<details>
<summary>Resposta 4</summary>

Sobra uma aceleração constante de $1/2=0{,}5$ m/s² para a frente. Se ela for jogada fora, o modelo diz "velocidade constante" enquanto o avião acelera.

</details>

**Próximo:** [V12 · Dinâmica longitudinal e lateral](/voo/asa-modos/)
