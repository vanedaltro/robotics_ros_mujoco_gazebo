---
title: "X8 · Contato, pneus e terramecânica"
description: "O encoder jura que o robô andou 12 metros. A trena diz 8. As rodas giraram, sim, com muito entusiasmo, só que uma parte disso foi patinando no lugar."
---

O encoder jura que o robô andou 12 metros. A trena diz 8. As rodas giraram, sim, com muito entusiasmo, só que uma parte disso foi patinando no lugar.

Entre "a roda girou" e "o robô andou" existe o contato com o chão. Quanto ele aguenta antes de escorregar? E quando o próprio chão afunda?

**Antes de começar:** [forças nos pneus](/robos-moveis/pneus/), [trabalho e energia](/fisica/energia-e-impulso/) e [simulação numérica](/fisica/simulacao-numerica/).

## O chão empurra, mas tem limite

Chame de $g_n$ a folga entre roda e piso (m) e de $N$ a força normal (N). Ou há folga, ou há força, nunca as duas:

$$
g_n\ge0,\qquad N\ge0,\qquad g_n\,N=0
$$

E a força no plano do chão, somando frente e lado, cabe num círculo:

$$
\sqrt{F_x^2+F_y^2}\le\mu N
$$

O círculo é um orçamento. Gastou na curva, falta para acelerar.

## Vai patinar? Dá para saber antes

Um robô de uma roda equivalente: massa $m=20$ kg, raio $R=0{,}18$ m, inércia da roda $I=0{,}32$ kg·m², torque $\tau$. As duas equações:

$$
m\dot v=F_x-bv,\qquad I\dot\omega=\tau-RF_x
$$

Se **não** patinar, $v=R\omega$. Junte as duas, desprezando o arrasto $b$:

$$
a=\frac{\tau/R}{m+I/R^2},\qquad F_x=ma
$$

Com 28 N·m: $a=155{,}6/29{,}9=5{,}2$ m/s², e o chão precisa fornecer $F_x=104$ N. O peso é 196,2 N. Com $\mu=0{,}7$ o teto é 137 N: agarra. Com $\mu=0{,}3$, 59 N: patina. Guarde os dois palpites.

### Para onde vai a energia

Multiplique a primeira equação por $v$, a segunda por $\omega$ e some:

$$
\dot E=\tau\omega-bv^2-F_x(R\omega-v)
$$

O último termo é força vezes velocidade de escorregamento. É o calor na borracha, e a marca preta no asfalto.

![A marca dourada acompanha a rotação. A linha no piso marca o avanço do eixo.](/midia/t62.png)

[Vídeo 3D · O pneu gira mais rápido que o veículo](/midia/t62.mp4)

## Todo pneu escorrega um pouco

Borracha não é engrenagem. Para fazer força, ela precisa se deformar, e a roda gira um tiquinho mais rápido que o avanço. Esse excesso, em proporção, é o **escorregamento**:

$$
\kappa=\frac{R\omega-v}{\max(|v|,\,|R\omega|,\,0{,}25)}
$$

O 0,25 m/s evita dividir por zero na partida. A curva que liga escorregamento a força, no formato mais usado, é a **fórmula mágica de Pacejka**. O nome é esse mesmo: ela não vem de uma teoria, vem de se ajustar muito bem aos dados. Com $s=9\kappa$:

$$
F_x=\mu N\,\text{sen}\Big(1{,}6\arctan\big[s-0{,}3\,(s-\arctan s)\big]\Big)
$$

Ela tem três regiões. No começo é uma reta, com inclinação $9\cdot1{,}6\,\mu N=14{,}4\,\mu N$. Depois chega ao teto, $\mu N$. Passando do pico, a força **cai**. Aí mora o perigo: mais torque só faz a roda girar mais e agarrar menos. É por isso que o controle de tração alivia o motor.

```python
import numpy as np
from scipy.integrate import solve_ivp

M, RAIO, INERCIA = 20.0, 0.18, 0.32            # kg, m, kg·m²
N = M * 9.81                                   # N

def forca_do_pneu(v, rotacao, mu):
    borda = RAIO * rotacao
    escorregamento = (borda - v) / max(abs(v), abs(borda), 0.25)
    a = 9 * escorregamento
    return mu * N * np.sin(1.6 * np.arctan(a - 0.3 * (a - np.arctan(a))))

def arrancada(mu):
    def derivada(t, x):
        v, rotacao = x
        torque = 28 if t < 1.5 else 7          # N·m
        F = forca_do_pneu(v, rotacao, mu)
        return [(F - 0.4 * v) / M, (torque - RAIO * F) / INERCIA]
    t = np.linspace(0, 4, 401)
    return t, solve_ivp(derivada, (0, 4), [0, 0], t_eval=t, max_step=0.002, rtol=1e-7, atol=1e-9).y

for mu in (0.7, 0.3):
    t, (v, rotacao) = arrancada(mu)
    borda = RAIO * rotacao
    print(f"mu = {mu}: aos 1,5 s carro {v[150]:.2f} e borda {borda[150]:.2f} m/s; aos 4 s {v[-1]:.2f} e {borda[-1]:.2f} m/s")
```

```
mu = 0.7: aos 1,5 s carro 7.55 e borda 8.10 m/s; aos 4 s 10.63 e 10.78 m/s
mu = 0.3: aos 1,5 s carro 3.47 e borda 16.49 m/s; aos 4 s 9.46 e 13.56 m/s
```

Os palpites acertaram. No piso bom, a borda da roda anda só 0,55 m/s mais rápido que o carro. No escorregadio, a roda gira a 16,5 m/s com o carro a 3,5. E mesmo depois de aliviar o torque, dois segundos e meio não bastaram para ela voltar a agarrar direito.

A bolinha mostra onde o pneu está na curva. A linha tracejada é a força que a arrancada pede para não patinar.

<cena-3d nome="roda-patina"></cena-3d>

Para a odometria, a lição é dura: até com boa aderência, o encoder superestima a distância sempre que o robô acelera.

![Velocidade do centro em verde e velocidade periférica em laranja.](/midia/p62.png)

[Vídeo 2D · Velocidade do centro e da borda](/midia/p62.mp4) · modelo em `p62.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro. A última coluna daquele arquivo guarda só o excesso positivo da roda; para estudar freada, subtraia as duas velocidades você mesmo.

**Experimento.** Teste `mu = 0.5`. O teto é 98 N, e a conta sem patinar pede 104. Preveja se a roda dispara ou só escorrega um pouco mais. (Pense no que acontece com a força pedida quando a roda começa a girar em falso.)

<details>

<summary>O que aconteceu aqui</summary>

Só escorrega mais. Aos 1,5 s, o robô está a 7,23 e a borda a 8,77 m/s, ou 18% de escorregamento.

Faltam 6 N, e esse pouco que sobra de torque vai para girar a roda. Ela demora a ganhar velocidade em falso, e o torque alivia antes do desastre. Com $\mu=0{,}4$ a falta é maior: a borda chega a 13,7 m/s com o robô a 4,8.

</details>

## Quando o chão cede

Areia e terra fofa mudam o jogo: a roda afunda e passa o tempo todo subindo o próprio buraco. A **terramecânica** usa modelos medidos em campo.

**Afundar.** O modelo de **Bekker** liga a pressão $p$ (Pa) ao afundamento $z$ (m), para uma placa de largura $B$:

$$
p=\left(\frac{k_c}{B}+k_\phi\right)z^n
$$

As constantes $k_c$, $k_\phi$ e $n$ são do solo, medidas empurrando placas nele. O trabalho gasto por área para compactar é a integral:

$$
\frac WA=\int_0^zp\,dz=\left(\frac{k_c}{B}+k_\phi\right)\frac{z^{n+1}}{n+1}
$$

Essa energia não volta. Ela aparece como uma força contra o movimento.

**Agarrar.** O solo só oferece tração depois de ser arrastado um pouco. Na lei de **Janosi–Hanamoto**, a tensão de cisalhamento $\tau_s$ cresce com o deslocamento $j$ e satura:

$$
\tau_s=(c+p\tan\varphi)\left(1-e^{-j/K}\right)
$$

$c$ é a coesão (o quanto o solo gruda), $\varphi$ o ângulo de atrito interno e $K$ um comprimento. O parêntesis final é a mesma exponencial do motor e do capacitor, agora em centímetros.

Para uma sapata plana, ache $z$ impondo pressão vezes área igual ao peso, some $\tau_s$ na área e desconte a resistência de compactação. O ensaio numérico deste capítulo usa piso rígido; para simular solo, você precisa dos dados do **seu** solo.

## Onde isso falha

A normal foi constante. Num carro acelerando, o peso vai para trás e muda o teto de cada roda. O piso de 0,25 m/s no escorregamento também altera o comportamento bem perto de parado. E μ não é uma propriedade do pneu: é do par pneu e piso, naquele dia.

## Treino rápido

1. O pneu aguenta 100 N e já usa 60 N na curva. Quanto sobra para acelerar?
2. A borda da roda anda a 5 m/s e o robô a 4. Qual o escorregamento?
3. O escorregamento passou do pico da curva. Mais torque ajuda?
4. O robô acelera com boa aderência. O encoder erra para mais ou para menos?
5. Por que andar na areia gasta mais bateria que no asfalto?

<details>

<summary>Respostas do treino</summary>

1. 80 N. É Pitágoras: 100² − 60² = 80².
2. (5 − 4)/5 = 0,2, ou 20%.
3. Não. A roda gira mais e agarra menos. Alivie o motor.
4. Para mais: a roda sempre gira um pouco além do que o robô anda.
5. Porque o solo afunda e a energia gasta em compactá-lo não volta.

</details>

## Exercícios

**1.** Com N = 196,2 N, μ = 0,7 e 100 N já gastos de lado, quanto sobra para acelerar?

<details>

<summary>Resposta 1</summary>

O orçamento é 137,3 N. Sobra √(137,3² − 100²) ≈ 94,1 N, e não 37: o orçamento é um círculo, não uma soma.

</details>

**2.** Qual o maior torque que não patina com μ = 0,3?

<details>

<summary>Resposta 2</summary>

a máxima = 58,9/20 = 2,94 m/s². τ = R(m + I/R²)a = 0,18 × 29,88 × 2,94 ≈ 15,8 N·m.

</details>

**3.** Uma placa de 0,02 m² recebe 200 N num solo com p = 500.000 z (SI). Calcule o afundamento e o trabalho. Que fração da tensão máxima existe quando j = K?

<details>

<summary>Resposta 3</summary>

p = 10.000 Pa, então z = 0,02 m. A pressão média na descida é metade: trabalho = 5.000 × 0,02 × 0,02 = 2 J. A fração é 1 − e⁻¹ ≈ 63,2%.

</details>

**4.** No instante em que o carro anda a 7,55 m/s e a borda a 8,10, quanta potência vira calor, com F_x ≈ 104 N?

<details>

<summary>Resposta 4</summary>

104 × 0,55 ≈ 57 W. O motor está entregando 28 × 45 = 1.260 W, então o pneu queima perto de 5%.

</details>

**Próximo:** [X9 · Tração, frenagem e direção integradas](/aprofundamentos/controle-integrado/)
