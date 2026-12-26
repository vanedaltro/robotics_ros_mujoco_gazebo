---
title: "10.2 · Projeto · Veículo Ackermann"
description: "Você calcula o ângulo exato do volante para uma curva de 32 metros, trava a direção e acelera. O carro faz outra curva. A geometria estava certa. Quem não leu a…"
---

Você calcula o ângulo exato do volante para uma curva de 32 metros, trava a direção e acelera. O carro faz outra curva. A geometria estava certa. Quem não leu a geometria foi o pneu, que escorrega um pouquinho de lado para conseguir fazer força.

O projeto tem duas etapas. Primeiro, um carro lento que volta para uma reta, com ganho calculado e testado em 60 ensaios. Depois, um carro de 1.200 kg numa curva, com pneus, volante atrasado e um erro teimoso que só some com integral.

**Antes de começar:** [Ackermann](/robos-moveis/ackermann/), [forças nos pneus](/robos-moveis/pneus/) e [LQR](/controle/lqr/).

## Etapa 1 · Voltar para a reta

### O modelo

Chame de $y$ o desvio lateral do eixo traseiro (m), $\psi$ o rumo em relação à reta (rad), $V$ a velocidade (m/s), $L$ a distância entre eixos (m) e $\delta$ o ângulo do volante (rad):

$$
\dot y=V\,\text{sen}\,\psi,\qquad \dot\psi=\frac VL\tan\delta
$$

Perto do zero, seno e tangente viram o próprio ângulo. Com passo $h$:

$$
\begin{bmatrix}y\\\psi\end{bmatrix}_{k+1}=
\begin{bmatrix}1&hV\\0&1\end{bmatrix}\begin{bmatrix}y\\\psi\end{bmatrix}_k+
\begin{bmatrix}0\\hV/L\end{bmatrix}\delta_k
$$

Pergunta rápida: o que acontece com $V=0$? As entradas somem. Carro parado não corrige desvio lateral, por mais que você gire o volante. Em linguagem de controle, ele deixa de ser **controlável**: o determinante de $[B\;AB]$ é $-h^3V^3/L^2$, que zera junto com a velocidade.

### O ganho e o teste

Os pesos do LQR dizem o que incomoda mais: 8 para o desvio, 2 para o rumo e 1 para o volante. O computador devolve o ganho.

Antes de olhar o resultado, a gente escolhe a régua: o desvio médio (RMS) nas últimas 40 amostras tem de ficar abaixo de 4 cm, em todos os casos. São três velocidades, sendo que o ganho só conhece a do meio, e 20 sementes de ruído. O ruído é de 2 cm na posição e 0,004 rad no rumo.

```python
import numpy as np
from scipy.linalg import solve_discrete_are

H, V, L = 0.05, 2.0, 1.2               # s, m/s, m
LIMITE = 0.35                          # rad

A = np.array([[1, H * V], [0, 1]])
B = np.array([[0], [H * V / L]])
Q = np.diag([8.0, 2.0])
R = np.array([[1.0]])
P = solve_discrete_are(A, B, Q, R)
K = np.linalg.solve(R + B.T @ P @ B, B.T @ P @ A)
print("ganhos:", K.round(3), " polos:", np.linalg.eigvals(A - B @ K).round(3))

def ensaio(velocidade, ruido, seed):
    rng = np.random.default_rng(seed)
    desvio, rumo = 0.35, 0.04          # m, rad
    historico = []
    for _ in range(140):
        medida = np.array([desvio, rumo]) + ruido * rng.normal(size=2) * [1.0, 0.2]
        direcao = np.clip(-(K @ medida).item(), -LIMITE, LIMITE)
        historico.append(desvio)
        desvio, rumo = (desvio + H * velocidade * np.sin(rumo),
                        rumo + H * velocidade * np.tan(direcao) / L)
    return np.array(historico)

def rms_final(velocidade, ruido, seed):
    return np.sqrt(np.mean(ensaio(velocidade, ruido, seed)[-40:] ** 2))

for velocidade in (1.6, 2.0, 2.4):
    sem = rms_final(velocidade, 0, 0)
    com = [rms_final(velocidade, 0.02, s) for s in range(20)]
    print(f"{velocidade} m/s  sem ruído {1000*sem:.3f} mm  com ruído: média {1000*np.mean(com):.2f} mm, pior {1000*max(com):.2f} mm")
```

```
ganhos: [[2.5   2.878]]  polos: [0.88+0.08j 0.88-0.08j]
1.6 m/s  sem ruído 0.018 mm  com ruído: média 3.53 mm, pior 6.59 mm
2.0 m/s  sem ruído 0.000 mm  com ruído: média 4.08 mm, pior 7.13 mm
2.4 m/s  sem ruído 0.000 mm  com ruído: média 4.60 mm, pior 7.68 mm
```

Passou com folga: pior caso de 7,68 mm contra uma régua de 40 mm. E o ensaio sem ruído revela quem é o culpado pelos milímetros que sobram: o sensor, não a velocidade errada. Sessenta ensaios descrevem estas condições, não garantem o ensaio 61.

![Verde usa a velocidade nominal. Laranja inclui ruído e velocidade menor.](/midia/p60.png)

[Vídeo 2D · Corrigir o desvio de uma reta](/midia/p60.mp4) · código no bloco 60 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

## Da reta para a curva

Numa curva, meça o desvio $y$ em relação ao ponto mais próximo da pista, e $e_\psi$ em relação à tangente. Com $\kappa$ a curvatura (1/raio) e $s$ a distância percorrida ao longo da pista:

$$
\dot s=\frac{V\cos e_\psi}{1-\kappa y},\qquad \dot y=V\,\text{sen}\,e_\psi,\qquad \dot e_\psi=\frac VL\tan\delta-\kappa\dot s
$$

O denominador diz uma coisa bem concreta: quem anda por dentro da curva faz um arco menor. Se $\kappa y=1$, você está no centro do círculo, e não existe "ponto mais próximo".

Para ficar na pista sem deslizar, o volante precisa de $\delta_0=\arctan(L\kappa)$. Num arco de 6 m com $L=1{,}2$ m, dá 0,197 rad. A função `caminho`, em `extras.py`, segue esse arco com $\delta=\delta_0-0{,}4y-0{,}9e_\psi$ e termina a 0,4 mm da pista. Um aviso para quem for ler o arquivo: lá o volante é limitado em ±0,45 rad, e não nos ±0,35 rad da etapa da reta.

## Etapa 2 · O carro de 1.200 kg

Agora a velocidade para a frente, que nesta etapa se chama $U$, é de 8 m/s, num círculo de 32 m. A aceleração lateral é $64/32=2$ m/s², e os pneus precisam fazer 2.400 N de lado.

Pneu só faz força lateral se apontar um pouco para fora da direção em que anda. Esse ângulo é a **deriva**, $\alpha$. Com $a=1{,}1$ m e $b=1{,}4$ m do centro de massa aos eixos, $v$ a velocidade lateral e $r$ a taxa de giro:

$$
\alpha_f=\delta-\arctan\frac{v+ar}{U},\qquad \alpha_r=-\arctan\frac{v-br}{U}
$$

$$
m(\dot v+Ur)=F_f\cos\delta+F_r,\qquad I_z\dot r=aF_f\cos\delta-bF_r
$$

As forças são 60.000 e 65.000 N por radiano de deriva, limitadas a 5.000 N na frente e 4.000 N atrás. O volante responde com constante de 0,12 s e gira no máximo a 0,8 rad/s.

![O carro percorre a curva com esterçamento limitado.](/midia/t66.png)

[Vídeo 3D · Voltar ao arco com pneus e servo](/midia/t66.mp4)

### Quanto o pneu rouba, à mão

Em regime, os momentos se equilibram: a frente faz $2400\cdot1{,}4/2{,}5=1344$ N e a traseira, 1056 N. As derivas são $1344/60000=0{,}0224$ rad e $1056/65000=0{,}0162$ rad. A frente escorrega mais que a traseira, então o volante precisa compensar a diferença:

$$
\delta=\arctan\frac{2{,}5}{32}+0{,}0224-0{,}0162=0{,}0780+0{,}0062=0{,}0842\ \text{rad}
$$

Esse carro é **subesterçante**: quanto mais rápido, mais volante pede. Guarde o 0,0842.

### A lei de controle

Com $e$ o desvio, positivo para dentro da curva, $i$ a integral dele e $\psi$ o erro de rumo (o $e_\psi$ da etapa 1):

$$
\delta_c=\arctan\frac{a+b}{R}-0{,}18\,e-1{,}25\,\psi-0{,}10\left(r-\frac UR\right)-0{,}055\,i
$$

Esses ganhos foram ajustados à mão, não vieram de um LQR. Para saber se o ajuste presta, o código calcula os polos da malha.

```python
import numpy as np
from scipy.integrate import solve_ivp

M, IZ = 1200.0, 1800.0                 # kg, kg·m²
A_F, B_R = 1.1, 1.4                    # m, do centro de massa a cada eixo
C_F, C_R = 60000.0, 65000.0            # N/rad
RAIO, U = 32.0, 8.0                    # m, m/s

def carro(ganho_integral):
    def derivada(t, x):
        arco, erro, rumo, v_lat, giro, direcao, integral = x
        d_arco = (U * np.cos(rumo) - v_lat * np.sin(rumo)) / (1 - erro / RAIO)
        pedido = (np.arctan((A_F + B_R) / RAIO)              # antecipa a curva
                  - 0.18 * erro - 1.25 * rumo                # volta para a faixa
                  - 0.10 * (giro - U / RAIO)                 # amortece o giro
                  - ganho_integral * integral)               # aprende o que sobrou
        pedido = np.clip(pedido, -0.4, 0.4)
        deriva_f = direcao - np.arctan2(v_lat + A_F * giro, U)
        deriva_r = -np.arctan2(v_lat - B_R * giro, U)
        F_f = np.clip(C_F * deriva_f, -5000, 5000)
        F_r = np.clip(C_R * deriva_r, -4000, 4000)
        return [d_arco,
                U * np.sin(rumo) + v_lat * np.cos(rumo),
                giro - d_arco / RAIO,
                (F_f * np.cos(direcao) + F_r) / M - U * giro,
                (A_F * F_f * np.cos(direcao) - B_R * F_r) / IZ,
                np.clip((pedido - direcao) / 0.12, -0.8, 0.8),
                erro]
    return derivada

partida = [0, 1, 0, 0, 0, 0, 0]        # 1 m para dentro da curva
for ganho in (0.0, 0.055):
    x = solve_ivp(carro(ganho), (0, 10), partida, max_step=0.01).y
    print(f"ganho integral {ganho}: erro final {100 * x[1, -1]:6.2f} cm, passou {100 * max(0, -x[1].min()):.1f} cm para fora")
regime = solve_ivp(carro(0.055), (0, 60), partida, max_step=0.01).y[:, -1]
print(f"em regime: direção {regime[5]:.4f} rad, geometria pura {np.arctan((A_F + B_R) / RAIO):.4f} rad")

# Polos: mexe um pouquinho em cada estado e vê como as derivadas mudam
f = carro(0.055)
J = np.empty((7, 7))
for j in range(7):
    d = np.zeros(7)
    d[j] = 1e-6
    J[:, j] = (np.array(f(0, regime + d)) - np.array(f(0, regime - d))) / 2e-6
print("polos:", np.sort_complex(np.linalg.eigvals(J[1:, 1:])).round(2))
```

```
ganho integral 0.0: erro final  15.37 cm, passou 0.0 cm para fora
ganho integral 0.055: erro final  -0.53 cm, passou 7.4 cm para fora
em regime: direção 0.0843 rad, geometria pura 0.0780 rad
polos: [-13.13-1.66j -13.13+1.66j  -3.65-2.98j  -3.65+2.98j  -1.12+0.j
  -0.47+0.j  ]
```

O volante de regime saiu 0,0843, contra 0,0842 da conta à mão. E todos os polos têm parte real negativa. O mais lento, −0,47, é o da integral: ela leva uns 2 segundos para aprender.

### De onde vêm os 15 centímetros?

Sem integral, o carro para 15 cm para dentro. A culpa principal não é o volante que faltou. Em regime, o carro anda **oblíquo**. O ponto que segue a pista é o centro de massa, 1,4 m à frente do eixo traseiro, e só por essa geometria o nariz apontaria $1{,}4/32=0{,}044$ rad para fora da tangente. A deriva traseira, de 0,016 rad, desconta uma parte, e sobram 0,028. O termo $-1{,}25\,\psi$ vê isso como erro e fica puxando o volante. O desvio de 15 cm é o ponto em que os dois termos empatam.

Quer a prova de que o pneu não é o vilão? Com pneus 20 vezes mais rígidos, a deriva quase some, o nariz vai a 0,043 rad e o erro **aumenta** para 29 cm.

Na cena, a seta mostra para onde o carro anda e o nariz, para onde ele aponta. Desvios e ângulos estão ampliados para dar para ver.

<cena-3d nome="carro-anda-obliquo"></cena-3d>

A integral resolve sem saber de nada disso. Ela só acumula até o erro sumir. O preço aparece na outra coluna: 7,4 cm de passagem para o lado de fora.

![O controle integral corrige o erro persistente que o termo de rumo cria na curva.](/midia/p66.png)

[Vídeo 2D · Voltar ao arco com pneus e servo](/midia/p66.mp4) · modelo em `p66.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip), também com numeração antiga.

**Experimento.** Suba $U$ para 14 m/s. A aceleração lateral vai a 6,1 m/s². Antes de rodar, calcule a força que os pneus precisam fazer e compare com os limites.

<details>

<summary>O que aconteceu aqui</summary>

São $1200\cdot6{,}1=7350$ N. A dianteira faz 4116 N, de 5000 possíveis. A traseira faz 3234 N, de 4000. Cabe, com pouca folga.

Na partida é outra história: para corrigir o metro de erro inicial, o carro passa 1,5 m para fora da curva. A 8 m/s eram 7 cm. Suba para 15,5 m/s e os 9000 N dos dois eixos acabam: o carro vai embora.

</details>

## O que entregar

Um bom relatório deste projeto cabe em uma página e responde:

- quais são os eixos, os sinais e a ordem dos estados;
- que velocidade e que curva foram usadas para calcular os ganhos;
- qual era a régua, escolhida **antes** do teste;
- quais sementes foram usadas e quanto tempo o volante passou no limite;
- em que condição a conclusão deixa de valer.

O último item é o mais importante e o mais esquecido. O mesmo roteiro serve para os outros robôs: na perna com roda, registre o contato; no quadricóptero, a saturação dos motores; no avião, separe a resposta lateral da altitude.

## Onde isso falha

A velocidade longitudinal é imposta, então frear na curva não entra na conta. E a integral continua crescendo se o volante saturar. Para curvas fechadas, use a proteção de [anti-windup](/controle/pid/).

## Treino rápido

1. Carro parado corrige desvio lateral girando o volante?
2. Por que o pneu precisa de deriva?
3. O carro da etapa 2 é subesterçante. O que acontece com o volante se ele anda mais rápido na mesma curva?
4. Pneu mais rígido diminui o erro de 15 cm?
5. O que a integral cobra para zerar o erro?

<details>

<summary>Respostas do treino</summary>

1. Não. Sem velocidade, o volante não move nada.
2. Porque ele só faz força de lado se apontar um pouco para fora de onde anda.
3. Precisa abrir mais.
4. Não. Aumenta para 29 cm. A culpa é do carro oblíquo, não do pneu.
5. Uma passagem de 7,4 cm para o lado de fora.

</details>

## Exercícios

**1.** Qual o volante geométrico para um arco de 6 m com L = 1,2 m, e quanto sobra até 0,35 rad?

<details>

<summary>Resposta 1</summary>

arctan(0,2) ≈ 0,197 rad. Sobram 0,153 rad para corrigir erros naquele sentido.

</details>

**2.** Na etapa 2, qual a taxa de giro e a força lateral total em regime?

<details>

<summary>Resposta 2</summary>

8/32 = 0,25 rad/s. A aceleração é 2 m/s², e a força, 1200 × 2 = 2400 N.

</details>

**3.** A 14 m/s na mesma curva, o carro consegue?

<details>

<summary>Resposta 3</summary>

A força total é 1200 × 196/32 = 7350 N: 4116 na frente e 3234 atrás. Cabe nos limites de 5000 e 4000, mas sobra pouco para corrigir o erro inicial. Na simulação, o carro passa 1,5 m para fora e ainda está a 11 cm da faixa aos 10 s.

</details>

**4.** Como separar o efeito do ruído do efeito da velocidade nos 60 ensaios?

<details>

<summary>Resposta 4</summary>

Use as mesmas sementes nas três velocidades e rode também sem ruído. Assim só uma coisa muda por comparação. Foi o que a tabela da etapa 1 fez.

</details>

**Próximo:** [10.3 · Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/)
