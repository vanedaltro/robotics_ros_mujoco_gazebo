---
title: "3.7 · Pneus e dinâmica lateral"
description: "No estacionamento, você vira o volante e o carro faz exatamente aquela curva. A 54 km/h, com o mesmo volante, ele abre a trajetória. Ninguém mexeu na direção. Quem…"
---

No estacionamento, você vira o volante e o carro faz exatamente aquela curva. A 54 km/h, com o mesmo volante, ele abre a trajetória. Ninguém mexeu na direção. Quem mudou de ideia foi o pneu.

**Por que a mesma esterçada faz curvas diferentes conforme a velocidade?** Porque fazer curva exige uma força lateral que cresce com o quadrado da velocidade, e o pneu só produz essa força andando um pouquinho de lado. Neste capítulo a gente mede esse pouquinho e descobre quando o carro fica preguiçoso ou nervoso.

**Antes de começar:** o [modelo bicicleta](/robos-moveis/ackermann/), o [limite de aderência](/robos-moveis/forcas-na-base/) e, para ler o resultado final, [autovalores](/matematica/autovalores-e-svd/).

## O pneu anda para onde não aponta

Borracha é mole. Quando a roda é empurrada de lado, o pedaço de pneu que toca o chão se deforma, e a roda passa a andar em uma direção ligeiramente diferente da que aponta. O ângulo entre as duas é a **deriva**, $\alpha$, em radianos. Aqui $\alpha$ não é rampa: é a letra que todo texto de pneu usa.

![À esquerda, a deriva: a roda aponta para um lado e anda para outro. À direita, quanto o carro gira por esterço conforme a velocidade, para dois acertos de pneu.](/midia/deriva-e-subesterco.png)

Para derivas pequenas, a força lateral é proporcional a elas, como em uma mola:

$$
F=C\,\alpha
$$

$C$ é a **rigidez de deriva**, em N/rad. Usamos a soma das duas rodas de cada eixo.

## Quanto cada eixo deriva

Mude a origem para o **centro de massa**: x para a frente, y para a esquerda. O carro anda a $U$ para a frente, com uma pequena velocidade lateral $v_y$, e gira a $\omega$. O eixo dianteiro fica a $a$ metros à frente do centro de massa e o traseiro a $b$ metros atrás.

O giro soma velocidade lateral a quem está longe do centro. Na dianteira, a velocidade lateral é $v_y+a\omega$. Na traseira, $v_y-b\omega$. Dividindo por $U$, temos o ângulo em que cada eixo anda. A roda dianteira aponta para $\delta$ e a traseira aponta para zero. A deriva é "aponta menos anda":

$$
\alpha_f\approx\delta-\frac{v_y+a\omega}{U},\qquad
\alpha_r\approx-\frac{v_y-b\omega}{U}
$$

Com isso, $F_f=C_f\alpha_f$ e $F_r=C_r\alpha_r$. O $f$ é da frente (*front*) e o $r$ é de trás (*rear*).

## Newton em um carro que gira

Para o lado, a aceleração tem duas partes. Uma é a variação de $v_y$. A outra existe mesmo com $v_y$ constante: como o carro gira, a velocidade $U$ muda de direção, e isso custa $U\omega$. É a mesma aceleração $v^2/R$ da curva, escrita com $\omega=U/R$.

$$
m(\dot v_y+U\omega)=F_f+F_r,\qquad I_z\dot\omega=aF_f-bF_r
$$

A segunda equação é o torque: a força da frente gira para um lado, a de trás para o outro. Troque as forças pelas derivas e junte o que multiplica $v_y$, $\omega$ e $\delta$:

$$
\begin{bmatrix}\dot v_y\\\dot\omega\end{bmatrix}=
\begin{bmatrix}-\dfrac{C_f+C_r}{mU}&\dfrac{bC_r-aC_f}{mU}-U\\[2mm]\dfrac{bC_r-aC_f}{I_zU}&-\dfrac{a^2C_f+b^2C_r}{I_zU}\end{bmatrix}
\begin{bmatrix}v_y\\\omega\end{bmatrix}+
\begin{bmatrix}\dfrac{C_f}{m}\\[2mm]\dfrac{aC_f}{I_z}\end{bmatrix}\delta
$$

Confira um termo com calma. Em $F_f$, o que multiplica $v_y$ é $-C_f/U$; em $F_r$, é $-C_r/U$. Somando e dividindo por $m$, sai o canto superior esquerdo. Os outros três seguem o mesmo caminho.

## Um carro de 1.200 kg a 54 km/h

Vire a roda só um pouquinho: $\delta$ = 0,02 rad, pouco mais de 1°. No regime permanente as derivadas são zero e sobra um sistema de duas equações.

```python
import numpy as np

m, inercia = 1200, 1800      # kg, kg·m²
a, b = 1.1, 1.4              # do centro de massa aos eixos dianteiro e traseiro (m)
Cf, Cr = 60000, 65000        # rigidez lateral por eixo (N/rad)
U = 15                       # velocidade (m/s), 54 km/h
esterco = 0.02               # rad, pouco mais de 1 grau

acopla = b * Cr - a * Cf
A = np.array([[-(Cf + Cr) / (m * U), acopla / (m * U) - U],
              [acopla / (inercia * U), -(a**2 * Cf + b**2 * Cr) / (inercia * U)]])
B = np.array([Cf / m, a * Cf / inercia])

lateral, guinada = np.linalg.solve(A, -B * esterco)
Ff = Cf * (esterco - (lateral + a * guinada) / U)
Fr = -Cr * (lateral - b * guinada) / U

print(f"velocidade lateral {lateral:.4f} m/s   guinada {guinada:.4f} rad/s")
print(f"aceleração lateral {U * guinada:.2f} m/s²   geometria pura {U**2 * np.tan(esterco) / (a + b):.2f} m/s²")
print(f"forças: dianteira {Ff:.0f} N, traseira {Fr:.0f} N, soma {Ff + Fr:.0f} N, m·U·r {m * U * guinada:.0f} N")
print("autovalores:", np.linalg.eigvals(A).round(2))
```

Saída:

```
velocidade lateral -0.0402 m/s   guinada 0.0940 rad/s
aceleração lateral 1.41 m/s²   geometria pura 1.80 m/s²
forças: dianteira 947 N, traseira 744 N, soma 1692 N, m·U·r 1692 N
autovalores: [-7.18+3.54j -7.18-3.54j]
```

O modelo bicicleta prometia 1,80 m/s². Com pneus, saem 1,41: o carro vira 22% menos do que a geometria manda. A soma das forças bate com massa vezes aceleração, sinal de que a conta fecha. (Na saída, "r" é a guinada.) Os autovalores têm parte real negativa: uma perturbação some em cerca de meio segundo, com uma balançadinha.

## Preguiçoso ou nervoso?

Faça as derivadas zero e resolva no papel. As duas equações viram $F_f+F_r=mU\omega$ e $aF_f=bF_r$, ou seja:

$$
F_f=mU\omega\,\frac{b}{a+b},\qquad F_r=mU\omega\,\frac{a}{a+b}
$$

Agora subtraia as duas derivas: o $v_y$ some e fica $\alpha_f-\alpha_r=\delta-(a+b)\,\omega/U$. Troque $\alpha_f$ por $F_f/C_f$ e $\alpha_r$ por $F_r/C_r$ e isole $\omega/\delta$:

$$
\frac{\omega}{\delta}=\frac{U}{(a+b)+KU^2},\qquad K=\frac{m}{a+b}\left(\frac{b}{C_f}-\frac{a}{C_r}\right)
$$

Se $K>0$, a frente deriva mais que a traseira e o carro abre a curva: **subesterço**. É o nosso caso, com $K$ = 0,0031 s²/m, e é como a maioria dos carros de rua é acertada. Se $K<0$, a traseira deriva mais e o carro fecha a curva: **sobre-esterço**. E aí mora um perigo: o denominador pode chegar a zero.

```python
def ganho(U, Cf, Cr):
    """Guinada de regime por radiano de esterço, em 1/s."""
    acopla = b * Cr - a * Cf
    A = np.array([[-(Cf + Cr) / (m * U), acopla / (m * U) - U],
                  [acopla / (inercia * U), -(a**2 * Cf + b**2 * Cr) / (inercia * U)]])
    B = np.array([Cf / m, a * Cf / inercia])
    return np.linalg.solve(A, -B)[1], np.linalg.eigvals(A).real.max()

for nome, cf, cr in [("frente mole", 60000, 65000), ("traseira mole", 65000, 40000)]:
    for U_teste in (5, 15, 25, 30):
        g_r, pior = ganho(U_teste, cf, cr)
        print(f"{nome:14} U = {U_teste:2} m/s   ganho {g_r:6.2f}   geometria {U_teste / (a + b):5.2f}   maior parte real {pior:6.2f}")
```

Saída:

```
frente mole    U =  5 m/s   ganho   1.94   geometria  2.00   maior parte real -21.53
frente mole    U = 15 m/s   ganho   4.70   geometria  6.00   maior parte real  -7.18
frente mole    U = 25 m/s   ganho   5.65   geometria 10.00   maior parte real  -4.31
frente mole    U = 30 m/s   ganho   5.69   geometria 12.00   maior parte real  -3.59
traseira mole  U =  5 m/s   ganho   2.06   geometria  2.00   maior parte real -13.86
traseira mole  U = 15 m/s   ganho   8.08   geometria  6.00   maior parte real  -2.81
traseira mole  U = 25 m/s   ganho  35.14   geometria 10.00   maior parte real  -0.53
traseira mole  U = 30 m/s   ganho -397.96   geometria 12.00   maior parte real   0.04
```

Com a traseira mole, a 30 m/s a parte real ficou positiva: o carro sai rodando sozinho. A última linha do ganho perde o sentido, porque nem existe curva estável ali. A velocidade em que tudo desanda é $\sqrt{-(a+b)/K}$. Com esses pneus, $K$ = −0,00286 s²/m, e ela vale 29,6 m/s, uns 106 km/h.

**Mude e preveja:** passe 200 kg de bagagem para o porta-malas, ou seja, diminua $b$ e aumente $a$ mantendo a soma. O carro fica mais preguiçoso ou mais nervoso?

<details>

<summary>O que aconteceu aqui</summary>

Depende de quanto você muda. Testei $a=1{,}3$, $b=1{,}2$ e 1400 kg.

O carro de frente mole deixou de ser preguiçoso: o ganho a 30 m/s foi de 5,7 para 12, igual ao da geometria pura. O de traseira mole piorou de vez. Antes ele só perdia o controle a 30 m/s; agora já perde a 25.

Peso atrás deixa o carro nervoso. É por isso que porta-malas cheio pede calma na estrada.

</details>

## Frear e virar ao mesmo tempo

O chão tem um orçamento só. A força para a frente e a força para o lado cabem juntas em um círculo:

$$
F_x^2+F_y^2\le(\mu N)^2
$$

![Quanto sobra para o lado conforme a força já usada para a frente, com μN de 4 kN. Quem gasta tudo na freada não faz curva.](/midia/v2.png)

[Veja o ponto percorrer o limite em 8 s](/midia/v2.mp4).

Gaste o orçamento você mesmo:

<cena-3d nome="circulo-de-atrito"></cena-3d>

Para a frente também existe escorregamento. Ele compara a velocidade da borracha, $R_w\omega_w$, com a do carro: $\kappa=(R_w\omega_w-U)/U$ na frenagem. Roda travada dá $\kappa=-1$: borracha parada, carro andando. O freio ABS existe para não deixar isso acontecer.

E o peso passeia. Ao frear, a frente do carro mergulha. Com centro de massa à altura $h_c$ e aceleração $a_x$ (negativa na freada), o equilíbrio de momentos em torno do eixo traseiro dá

$$
N_f=\frac{mgb-m\,a_x\,h_c}{a+b},\qquad N_r=mg-N_f
$$

Na curva, o peso vai para o lado de fora: cerca de $m\,|a_y|\,h_c/d$ passa das rodas internas para as externas, com $d$ a bitola. Quanto disso fica em cada eixo depende da suspensão. São contas de regime; o balanço no caminho envolve [mola e amortecedor](/fisica/rampa-atrito-e-mola/).

## Onde isso falha

A força proporcional à deriva vale até uns poucos graus. Depois a curva achata e cai: é a derrapagem, e o modelo linear continua prometendo força que não existe. Ele também quebra perto de $U=0$, porque divide por $U$. Em baixa velocidade, volte ao modelo bicicleta. Modelos de pneu mais completos estão em [Contato, pneus e terramecânica](/aprofundamentos/terramecanica/), e o controle dos quatro cantos do carro, em [Tração, frenagem e direção integradas](/aprofundamentos/controle-integrado/).

## Treino rápido

1. Rigidez de 60.000 N/rad e deriva de 0,01 rad. Qual a força lateral?
2. Com K positivo, o carro abre ou fecha a curva?
3. O pneu aguenta 5 kN e usa 4 kN na frenagem. Quanto sobra para o lado?
4. Mesma curva, com o dobro da velocidade. E a força lateral?
5. Roda travada com o carro andando. Quanto vale o escorregamento?

<details>

<summary>Respostas do treino</summary>

1. 600 N.
2. Abre: subesterço.
3. √(25 − 16) = 3 kN.
4. Quatro vezes maior.
5. −1.

</details>

## Exercícios

**1.** Um pneu aguenta $\mu N$ = 4 kN e já usa 3 kN na frenagem. Quanto sobra para o lado?

**2.** Com os dados do programa, $h_c$ = 0,5 m e freada de 5 m/s², quanto peso vai para a frente? Qual a carga dianteira antes e depois?

**3.** Use a fórmula com $K$ para refazer a guinada de 0,094 rad/s à mão.

**4.** Na curva de 1,41 m/s², com $h_c$ = 0,5 m e bitola de 1,6 m, quanto peso passa para o lado de fora?

**5.** Uma roda de 0,30 m gira a 40 rad/s com o carro a 15 m/s. Qual o escorregamento? O carro acelera ou freia?

<details>

<summary>Resposta 1</summary>

√(4² − 3²) = **2,65 kN**, e não 1 kN.

</details>

<details>

<summary>Resposta 2</summary>

Transferência: 1200 × 5 × 0,5/2,5 = **1200 N**. A frente vai de 6592 N para 7792 N, e a traseira perde os mesmos 1200 N.

</details>

<details>

<summary>Resposta 3</summary>

K = (1200/2,5)·(1,4/60000 − 1,1/65000) = 0,00308 s²/m. Então ω = 15 × 0,02/(2,5 + 0,00308 × 225) = 0,3/3,19 = **0,094 rad/s**.

</details>

<details>

<summary>Resposta 4</summary>

1200 × 1,41 × 0,5/1,6 ≈ **529 N**, somando os dois eixos.

</details>

<details>

<summary>Resposta 5</summary>

A borracha anda a 12 m/s: κ = (12 − 15)/15 = **−0,2**. A roda está mais lenta que o carro, então ela freia.

</details>

O caderno e os programas estão em [Modelagem.zip](/midia/modelagem.zip).

**Próximo:** [3.8 · Planejamento de caminho e busca em grafos](/robos-moveis/planejamento/)
