---
title: "V18 · Projeto · VTOL em seis graus de liberdade"
description: "A 13 m/s, a hélice empurra para a frente e os rotores puxam para cima. Agora vire à direita. Com que força? Não existe nenhum motor apontado para o lado."
---

A 13 m/s, a hélice empurra para a frente e os rotores puxam para cima. Agora vire à direita. Com que força? Não existe nenhum motor apontado para o lado.

A saída é inclinar o avião inteiro e usar um pedaço da sustentação como força lateral. Só que esse pedaço fazia falta para segurar o peso, e a altura cai. Em três dimensões, tudo mexe em tudo. Neste projeto o VTOL sai da vista de lado e ganha curva, rajada e quatro rotores independentes, em dois simuladores que precisam concordar.

**Antes de começar:** [VTOL: transição e voo longitudinal](/voo/vtol/), [rotações em 3D](/bracos/rotacoes-3d/), [corpo rígido](/bracos/corpo-rigido/) e [controle geométrico](/voo/atitude-geometrica/).

![Trajetória no JSBSim com o nariz em dourado e desvio vertical ampliado.](/midia/rota.png)

[Vídeo 3D · Trajetória no JSBSim](/midia/rota.mp4)

## Troca de eixos (e um sinal que derruba aviões)

A partir daqui usamos **NED**: norte, leste, **baixo**. No corpo, x vai para o nariz, y para a asa direita e z para baixo. Subir 2 m é $D=-2$ m. O capítulo anterior usava altura para cima; para comparar, $h=h_0-D$.

A matriz $R=R_z(\psi)R_y(\theta)R_x(\phi)$ leva do corpo para o mundo: guinada, arfagem, rolagem. Os rotores empurram para cima, então no corpo a força deles é $-Te_3$. A gravidade, em NED, é positiva.

### Dezessete números

Posição (3), velocidade (3), atitude (3), taxas de giro $\omega=(p,q,r)$ (3), forças dos quatro rotores (4) e da hélice (1). Total: 17. As forças entram no estado porque os motores demoram a obedecer.

O programa guarda a orientação como rotação completa. Os ângulos servem para criar referências, ler resultados e linearizar perto do pairado.

## As equações do voo

**Translação.** Some tudo que age no corpo e gire para o mundo. A gravidade entra uma vez só:

$$
F_b=F_a+\begin{bmatrix}P\\0\\-T\end{bmatrix},\qquad m\,\dot{\mathbf v}_N=mg\,e_3+R\,F_b
$$

Se você preferir guardar a velocidade nos eixos do corpo, aparece um termo a mais. Os eixos giram, e um vetor parado no mundo parece girar ao contrário para quem está no avião. De $\mathbf v_N=R\mathbf v_b$ e $\dot R=R[\omega]_\times$ sai $\dot{\mathbf v}_N=R(\dot{\mathbf v}_b+\omega\times\mathbf v_b)$, e portanto

$$
\dot{\mathbf v}_b=\frac{F_b}{m}+g\,R^{\mathsf T}e_3-\omega\times\mathbf v_b
$$

Escolha uma das duas. Usar o termo $\omega\times\mathbf v_b$ na primeira contaria o giro duas vezes.

**Rotação.** O momento angular no mundo é $RJ\omega$. Derive com a mesma regra e multiplique por $R^{\mathsf T}$:

$$
J\dot\omega+\omega\times J\omega=M_b
$$

Para $J$ diagonal, abra componente por componente. Assim você confere os sinais sem confiar em biblioteca nenhuma:

$$
\dot p=\frac{M_x+(J_y-J_z)qr}{J_x},\quad
\dot q=\frac{M_y+(J_z-J_x)rp}{J_y},\quad
\dot r=\frac{M_z+(J_x-J_y)pq}{J_z}
$$

A massa é 2 kg e as inércias são 0,18, 0,32 e 0,43 kg·m².

**Conta de teste.** Aplique 0,01 N·m de rolagem por 0,25 s, partindo do repouso: $p=0{,}01\cdot0{,}25/0{,}18=0{,}0139$ rad/s. O arquivo `testes.py` faz isso nos três eixos do JSBSim **antes** de ligar qualquer controlador. É o equivalente a conferir a direção do volante com o carro parado.

**Um passo no tempo.** A orientação avança por composição, usando a taxa no meio do intervalo, e continua sendo rotação:

$$
R_{k+1}=R_k\exp\big([\omega_{k+1/2}]_\times\Delta t\big)
$$

O controlador roda a cada 5 ms.

## O que o ar faz

A asa não sabe onde está o chão. Ela responde ao ar. Então subtraia o vento **no mundo** e só depois gire para o corpo:

$$
(u_a,v_a,w_a)^{\mathsf T}=R^{\mathsf T}(\mathbf v_N-W_N)
$$

$$
\alpha=\text{atan2}(w_a,\,\max(0{,}5,u_a)),\qquad
\beta=\text{atan2}\big(v_a,\,\max(0{,}5,\sqrt{u_a^2+w_a^2})\big)
$$

$\alpha$ é o ataque e $\beta$ a **derrapagem**, o quanto o ar chega de lado. O piso de 0,5 m/s evita ângulos malucos no pairado, mas a pressão usa a velocidade verdadeira, de modo que a força da asa some quando o avião para.

Com $Q=\tfrac12\rho SV^2$ (em newtons, com $\rho=1{,}225$ e $S=0{,}55$) e os mesmos $C_L$ e arrasto do capítulo anterior (o arrasto aqui se chama $D_a$, porque $D$ já é a coordenada para baixo):

$$
F_a=\begin{bmatrix}L\,\text{sen}\,\alpha-D_a\cos\alpha\\-0{,}55\,Q\beta\\-L\cos\alpha-D_a\,\text{sen}\,\alpha\end{bmatrix}
$$

![Sustentação da asa e tração dos rotores durante a transição.](/midia/carga.png)

[Vídeo 2D · Sustentação da asa e tração dos rotores](/midia/carga.mp4)

Desta vez a asa carrega só 80% do peso em cruzeiro. De propósito: os 20% restantes mantêm os rotores girando, com força para corrigir nos dois sentidos. Lembra do avião que subia e não tinha quem o empurrasse para baixo? A 13 m/s, $Q\approx56{,}9$ N, e isso pede um ataque de apenas 0,0054 rad:

$$
\theta_d=\text{limita}\Big(\frac{u_a}{8},0,1\Big)\cdot
\text{limita}\left(\frac{0{,}8\,mg/\max(Q,1)-0{,}25}{4{,}8},\,-0{,}04,\,0{,}085\right)
$$

## A missão, em 46 segundos

| Tempo | O que acontece |
|---|---|
| 3 a 15 s | acelera de 0 a 13 m/s |
| 16 a 26 s | curva de 0,65 rad (37°) à direita |
| 18 a 24 s | rajada para leste, no meio da curva |
| 27 a 41 s | freia |
| 41 a 46 s | paira e se recompõe |

Cada mudança usa uma rampa cúbica $3s^2-2s^3$, com $s$ a fração do tempo do trecho. Ela começa e termina sem solavanco.

### Quanto inclinar?

Com a direção $\mathbf h=(\cos\psi_d,\,\text{sen}\,\psi_d,\,0)$ e a lateral $\boldsymbol\ell=(-\text{sen}\,\psi_d,\,\cos\psi_d,\,0)$, derive a velocidade desejada $V_d\mathbf h$:

$$
a_d=\dot V_d\,\mathbf h+V_d\,\dot\psi_d\,\boldsymbol\ell
$$

A segunda parcela é a curva. No meio da manobra, $13\cdot0{,}0975=1{,}27$ m/s², e a inclinação é $\arctan(1{,}27/9{,}81)\approx7{,}4^\circ$.

### Da posição ao torque, em três andares

**1. Posição pede aceleração:**

$$
a_c=a_d+K_p(\mathbf p_d-\mathbf p)+K_v(\mathbf v_d-\mathbf v)
$$

Com $K_p=(0{,}55;\,0{,}55;\,4)$ e $K_v=(1{,}4;\,1{,}4;\,3)$. Na horizontal isso dá 0,74 rad/s com amortecimento de 0,94; na vertical, 2 rad/s com 0,75. A vertical é mais rápida porque os rotores atuam direto nela. A horizontal precisa esperar o avião inclinar.

**2. Aceleração pede atitude:**

$$
\phi_d=\text{limita}\big(\text{atan2}(\boldsymbol\ell\cdot a_c,\;g-a_{c,D}),\,\pm0{,}42\big)
$$

Olhe o denominador. Subir é $a_{c,D}<0$, o que o aumenta: se a sustentação já está maior, inclinar menos basta.

**3. Atitude pede momento.** O erro é o vetor da rotação que falta, $e_R=\log(R^{\mathsf T}R_d)^\vee$ (em Python, `as_rotvec()`). Cuidado: este $e_R$ aponta do atual para o desejado, o contrário do capítulo [V4](/voo/atitude-geometrica/), e mede o ângulo inteiro, não o seno. Por isso o ganho aqui entra com sinal mais:

$$
M_d=J\,[64\,e_R-15(\omega-\omega_{ref})]+\omega\times J\omega
$$

O par 64 e 15 dá 8 rad/s com amortecimento de 0,94, quatro vezes mais rápido que a malha vertical e dez vezes mais que a horizontal. A taxa de referência inclui só a guinada da curva, $R^{\mathsf T}e_3\dot\psi_d$.

## Repartir entre os motores

A força que falta, já descontada a asa, vai para o corpo: $b=R^{\mathsf T}m(a_c-g\,e_3)-F_a$. A hélice pega o x, com limite de −6 a 12 N. Os rotores pegam o z, com $T_d=-b_z$. O y fica sem dono, porque não há motor lateral.

![Atitude do veículo e forças individuais dos quatro rotores.](/midia/atitude.png)

[Vídeo 3D · Forças dos quatro rotores](/midia/atitude.mp4)

A matriz de mistura sai do produto vetorial, não da memória. Um rotor em $(x_i,y_i)$ que empurra para cima com $f_i$ gera

$$
(x_i,y_i,0)\times(0,0,-f_i)=(-y_if_i,\;x_if_i,\;0)
$$

Então os rotores da direita rolam o avião para a esquerda. A guinada vem da reação das hélices, com um braço equivalente de só 3,5 cm.

```python
import numpy as np

# Rotores: dianteiro direito, traseiro direito, traseiro esquerdo, dianteiro esquerdo
x = np.array([0.36, -0.36, -0.36, 0.36])        # m, para a frente
y = np.array([0.32, 0.32, -0.32, -0.32])        # m, para a direita
giro = np.array([1, -1, 1, -1])                 # sentido da reação
BRACO_GUINADA = 0.035                           # m

mistura = np.array([np.ones(4), -y, x, BRACO_GUINADA * giro])

def repartir(tracao, momentos):
    ideal = np.linalg.solve(mistura, np.r_[tracao, momentos])
    possivel = np.clip(ideal, 0, 8)             # N, limite de cada rotor
    return ideal, possivel, mistura @ possivel

for nome, momentos in (("pairado", [0, 0, 0]), ("rolar 0,32", [0.32, 0, 0]), ("guinar 0,80", [0, 0, 0.8])):
    ideal, possivel, obtido = repartir(19.62, momentos)
    print(f"{nome:12s} ideal {ideal.round(3)}  possível {possivel.round(3)}  obtido {obtido.round(3)}")
```

```
pairado      ideal [4.905 4.905 4.905 4.905]  possível [4.905 4.905 4.905 4.905]  obtido [19.62  0.    0.    0.  ]
rolar 0,32   ideal [4.655 4.655 5.155 5.155]  possível [4.655 4.655 5.155 5.155]  obtido [19.62  0.32  0.    0.  ]
guinar 0,80  ideal [10.619 -0.809 10.619 -0.809]  possível [8. 0. 8. 0.]  obtido [16.    0.    0.    0.56]
```

A última linha é um acidente em câmera lenta. Pedimos guinada demais, os limites cortaram, e o avião recebeu menos guinada **e** 3,6 N a menos de sustentação. Ele cai porque você pediu para virar. Repartir com prioridades é um [QP](/controle/programacao-quadratica/): primeiro a altura, depois a rolagem e a arfagem, e a guinada com o que sobrar.

Em velocidade, as superfícies da asa ajudam. Elas atendem o que couber em $\pm Q\,(0{,}025;\,0{,}025;\,0{,}012)$ N·m, e os rotores ficam com o resto. Rotores têm atraso de 0,12 s e a hélice, de 0,20 s. Com comando constante durante o passo, a conta exata é

$$
f_i\leftarrow f_i+(1-e^{-\Delta t/\tau})(f_{c,i}-f_i)
$$

Nos CSV do pacote, `residuo_M` guarda o momento que faltou e `saturacao` marca quando houve corte.

## Perto do pairado, tudo vira matriz

Com velocidade zero, cada rotor faz 4,905 N e o ar não atua, porque a força dele depende de $V^2$. Linearizando:

$$
\delta\dot v_N=-g\,\delta\theta+\frac{\delta P}{m},\qquad
\delta\dot v_E=g\,\delta\phi,\qquad
\delta\dot v_D=-\frac1m\sum_i\delta f_i
$$

$$
\delta\dot{\mathbf p}=\delta\mathbf v,\quad \delta\dot\eta=\delta\omega,\quad \delta\dot\omega=J^{-1}B_m\,\delta f
$$

$$
\delta\dot f=\frac{\delta f_c-\delta f}{0{,}12},\qquad \delta\dot P=\frac{\delta P_d-\delta P}{0{,}20}
$$

Aqui $\eta$ são os três ângulos e $B_m$ as três últimas linhas da mistura. Teste de sanidade: nariz para cima ($\delta\theta>0$) freia o avanço. Confere com o sinal de menos.

O arquivo `linear.py` monta $\delta\dot x=A\,\delta x+G\,\delta u$, com $A$ de 17 × 17 e $G$ de 17 × 5, usando álgebra simbólica:

```python
from linear import A, G, C
print(A.shape, G.shape, C.rank())
print(A[3:6, 6:9])
```

```
Posto 17
(17, 17) (17, 5) 17
Matrix([[0, -981/100, 0], [981/100, 0, 0], [0, 0, 0]])
```

Neste arquivo, `C` é a matriz de **controlabilidade** $[G,\,AG,\,\dots,\,A^{16}G]$. Posto 17 quer dizer que, perto do pairado, os cinco comandos alcançam qualquer pequena mudança de estado. Em cruzeiro o ar entra em jogo, e a conta tem de ser refeita.

Se a saída medida for posição e atitude, a matriz de saída tem 6 linhas e apenas seleciona esses estados, e a matriz que levaria o comando direto à saída, também chamada $D$, é zero, porque o comando só chega à saída passando pelos motores.

## Dois simuladores, um piloto

Baixe [VTOL-6DOF.zip](/midia/vtol-6dof.zip), extraia e rode na pasta, com Python 3.12:

```bash
python -m pip install -r requirements.txt
python voo.py
python linear.py
python testes.py
```

O pacote traz modelos, `VTOL.ipynb`, Jacobianos, oito ensaios com registro em `testes.log`, os dados em CSV e as cenas (`python -m manim -ql cenas.py Rota`; as outras são `Atitude`, `Carga` e `Erro`). Os textos internos usam a numeração de uma edição anterior do livro.

A ideia central é trocar só o motor de física. `MotorPy` é o integrador feito em casa; `MotorJS` entrega as mesmas forças ao JSBSim. Piloto, motores e aerodinâmica não mudam.

```python
from voo import MotorPy, MotorJS, executar, medir

py = executar(MotorPy)
js = executar(MotorJS)
for voo in (py, js):
    print(medir(voo))
    assert medir(voo)[0] < 1
    assert medir(voo)[1] < 0.15
```

| Medida, com rajada de 1 m/s | Python | JSBSim |
|---|---|---|
| Erro de posição máximo | 0,848 m | 0,858 m |
| Desvio vertical máximo | 0,100 m | 0,108 m |
| Erro de posição final | 0,80 cm | 1,12 cm |
| Velocidade final | 0,0054 m/s | 0,0055 m/s |
| Rolagem máxima | 5,95° | 5,96° |
| Tração vertical mínima | 1,07 N | 1,01 N |

Os dois voos ficam a no máximo 1,24 cm um do outro. Isso aprova referenciais, unidades e integração. **Não aprova a asa.** Os dois usam a mesma curva de sustentação; se ela estiver errada, eles vão errar juntos, em perfeita harmonia.

![Erros de posição dos dois integradores durante a rajada.](/midia/erro.png)

[Vídeo 2D · Erros de posição dos dois integradores](/midia/erro.mp4)

### A tomada entre os dois mundos

O JSBSim recebe três forças e três momentos externos, declarados em `lc/lc.xml`, em libras. O adaptador divide newtons por 4,448221615 e N·m por 1,355817948. E a gravidade é por conta do JSBSim. Mandar o peso também pelo adaptador faria o avião cair com os rotores em perfeito equilíbrio.

```python
from js import MotorJS

motor = MotorJS(0.005)
for _ in range(50):
    motor.passo([0, 0, -19.62], [0, 0, 0], 0.005)
pos, vel, R, omega = motor.ler()
print(pos, vel, omega)
```

Em 0,25 s de pairado ele desce uns 5 mm, por causa da partida e de uma pequena diferença na gravidade do simulador. Para saber mais sobre o simulador, há o [manual de referência do JSBSim](https://jsbsim-team.github.io/jsbsim-reference-manual/).

### Sopre mais forte

```python
from voo import MotorJS, executar, medir

for vento in (0.0, 1.0, 2.0):
    voo = executar(MotorJS, vento=vento, dt=0.005)
    print(vento, medir(voo)[[0, 2]].round(4))
```

```
0.0 [0.1613 0.0112]
1.0 [0.8578 0.0112]
2.0 [1.7436 0.0112]
```

Primeira coluna, pior erro no caminho; segunda, erro no fim. O vento dobra e o pior erro dobra; o final nem muda, porque a rajada já passou. Com passo de 2,5 ms no lugar de 5, o pico com 1 m/s vai de 0,858 para 0,853 m. O vento importa muito mais que o passo.

**Experimento.** Dobre o ganho de posição horizontal em `voo.py`. Preveja: o erro na rajada cai pela metade? E a rolagem?

## Onde isso falha

O piloto lê o estado perfeito. As superfícies são momentos ideais, sem dizer que aileron os produz. Não há estol, ar dos rotores na asa, falha de motor, decolagem nem pouso, e nenhum avião real foi medido. Para um veículo de verdade faltariam dados de túnel de vento.

## Exercícios

**1.** Com guinada de 90° e asas niveladas, para onde acelera uma força de 4 N no eixo x do corpo?

<details>

<summary>Resposta 1</summary>

O nariz aponta para o leste, então (0, 4, 0) N em NED. Dividindo por 2 kg: 2 m/s² para leste.

</details>

**2.** Com p = 0, q = 0,5 e r = 0,4 rad/s, sem momento de rolagem, qual a aceleração de rolagem?

<details>

<summary>Resposta 2</summary>

(0,32 − 0,43) × 0,5 × 0,4/0,18 = −0,122 rad/s². Ele começa a rolar sem ninguém pedir.

</details>

**3.** Deduza à mão as quatro forças do caso "rolar 0,32".

<details>

<summary>Resposta 3</summary>

Tire δ dos dois da direita e some aos dois da esquerda. O momento é 4 × 0,32δ = 0,32, então δ = 0,25 N: 4,655 à direita e 5,155 à esquerda.

</details>

**4.** Qual o raio da curva a 13 m/s com 0,0975 rad/s? Quanta força a mais para não perder altura?

<details>

<summary>Resposta 4</summary>

13/0,0975 = 133 m. A força cresce por √(1 + (1,2675/9,81)²) = 1,0083, ou 0,83%.

</details>

**5.** Qual a maior guinada possível só com os rotores, mantendo os 19,62 N e os outros momentos nulos?

<details>

<summary>Resposta 5</summary>

O par que cresce para em 8 N cada. O outro tem de completar: (19,62 − 16)/2 = 1,81 N cada. Guinada: 0,035 × (16 − 3,62) = 0,433 N·m. Pedir 0,8 é impossível.

</details>

**6.** Medindo só a posição, quais os tamanhos da matriz de saída e de D? O posto 17 garante que dá para estimar tudo?

<details>

<summary>Resposta 6</summary>

3 × 17 e 3 × 5, com D nula. Não garante: controlabilidade fala de comandar, e observabilidade, de enxergar. No pairado sem vento, a guinada não aparece na posição e fica invisível.

</details>

**7.** Requisito: menos de 1 m no caminho todo e menos de 5 cm no fim. Quais ventos passam?

<details>

<summary>Resposta 7</summary>

0 e 1 m/s passam. Com 2 m/s o fim está ótimo, 1,1 cm, mas o pico de 1,74 m reprova. Vale para as amostras medidas, a cada 0,05 s; entre elas, ninguém olhou.

</details>

**Próximo:** [X1 · Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/)
