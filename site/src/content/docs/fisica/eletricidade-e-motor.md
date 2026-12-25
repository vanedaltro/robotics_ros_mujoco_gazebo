---
title: "2.6 · Eletricidade e motor de corrente contínua"
description: "Segure o eixo de um motorzinho com os dedos e ligue a bateria. Ele esquenta, reclama e puxa uma corrente enorme. Solte o eixo: ele dispara, e a corrente cai."
---

Segure o eixo de um motorzinho com os dedos e ligue a bateria. Ele esquenta, reclama e puxa uma corrente enorme. Solte o eixo: ele dispara, e a corrente *cai*.

Estranho, né? Trabalhando mais rápido, ele consome menos. A resposta é que todo motor é também um gerador, e os dois moram no mesmo eixo. Para entender a briga entre eles, precisamos de um pouco de eletricidade. Se você não vê isso desde a escola, ótimo: vamos do zero.

**Antes de começar:** [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/) e [Trabalho, energia e impulso](/fisica/energia-e-impulso/).

## Eletricidade em quatro ideias

**Carga** é a coisa que se move dentro do fio, medida em coulombs (C).

**Corrente**, $i$, é quanta carga passa por segundo. Um ampere (A) é um coulomb por segundo. Pense na vazão de água em um cano.

**Tensão**, $V$, é quanta energia cada coulomb ganha ou perde entre dois pontos. Um volt (V) é um joule por coulomb. É o desnível que faz a água correr. Repare: a tensão é sempre *entre* dois pontos. "Tensão neste fio" quer dizer "em relação ao terra", o ponto que a gente combinou chamar de zero.

**Resistência**, $R$, é o quanto um trecho atrapalha a corrente, em ohms (Ω). Para um fio comum, vale a **lei de Ohm**:

$$
V=R\,i.
$$

Com 12 V em 2 Ω, passam 6 A.

### Potência elétrica

Volts são joules por coulomb. Amperes são coulombs por segundo. Multiplique e o coulomb cancela:

$$
P=V\,i\quad\left[\frac{\text J}{\text C}\cdot\frac{\text C}{\text s}=\frac{\text J}{\text s}=\text W\right].
$$

Em um resistor, trocando $V$ por $Ri$, a potência vira calor: $P=Ri^2$. O quadrado é o vilão da história. Dobrar a corrente quadruplica o calor. Na conta acima, $2\times6^2=72$ W, o suficiente para fritar um motor pequeno.

### As duas leis de Kirchhoff

Nome difícil, ideia de encanador.

**Nós:** toda corrente que entra em uma emenda sai dela. Carga não some. Se 3 A chegam e um ramo leva 1 A, o outro leva 2 A.

**Malhas:** dê uma volta completa no circuito e some os ganhos e perdas de tensão. O total é zero, porque você voltou ao ponto de partida. É como caminhar em um morro: subidas e descidas se cancelam quando você volta para casa.

**Na mão.** Bateria de 12 V com dois resistores em fila, 2 Ω e 4 Ω. A mesma corrente passa pelos dois. Pela lei das malhas, $12-2i-4i=0$, então $i=2$ A. O primeiro fica com 4 V e o segundo com 8 V.

### O indutor: a inércia da corrente

Enrole um fio em bobina e ele cria um campo magnético quando passa corrente. Mudar a corrente significa mudar esse campo, e a bobina resiste à mudança criando uma tensão contrária:

$$
V_L=L\,\frac{di}{dt}.
$$

$L$ é a **indutância**, em henrys (H). Compare com $F=m\,\frac{dv}{dt}$. O indutor é a "massa" do circuito: a corrente nele não muda de uma hora para outra. Com corrente constante, $di/dt=0$ e ele vira um fio comum.

:::caution

Se você abrir de repente o circuito de uma bobina, $di/dt$ fica enorme e a tensão também. É a faísca que queima transistores. Por isso drivers de motor têm diodos que dão um caminho para a corrente continuar.

:::

## O motor: duas equações dando as mãos

Dentro do motor há bobinas em um campo magnético. Corrente em um campo magnético sente força, e aqui a força vira torque, proporcional à corrente:

$$
\tau=k_t\,i.
$$

$k_t$ é a **constante de torque**, em N·m/A.

Agora o contrário. Bobina girando em um campo magnético gera tensão, proporcional à rotação. Ela se opõe à bateria e se chama **força contra-eletromotriz**:

$$
e=k_e\,\omega.
$$

É uma tensão, apesar do "força" no nome.

### Por que as duas constantes são iguais

A potência elétrica que o motor converte é $e\,i=k_e\omega i$. A potência mecânica que aparece no eixo é $\tau\omega=k_ti\omega$. O calor do fio já foi contado à parte, em $Ri^2$. Então as duas precisam empatar:

$$
k_e\,\omega i=k_t\,i\omega\quad\Rightarrow\quad k_e=k_t.
$$

Vale quando as duas estão em unidades do SI: N·m/A e V·s/rad são a mesma unidade disfarçada. Catálogos gostam de rpm por volt, e aí o número muda.

### Montando as equações

**Lado elétrico.** Dê a volta na malha: a bateria fornece $V$, e resistência, indutor e contra-eletromotriz gastam.

$$
L\frac{di}{dt}=V-Ri-k_e\omega
$$

**Lado mecânico.** Segunda lei do giro, com inércia $J$ do rotor e da carga (o momento de inércia que antes chamamos de $I$; a letra muda para não confundir com a corrente), atrito viscoso $b\omega$ e torque da carga $\tau_c$.

$$
J\frac{d\omega}{dt}=k_ti-b\omega-\tau_c
$$

A corrente aparece na mecânica, e a rotação aparece na elétrica. É a conversa entre as duas que explica o mistério do começo:

```mermaid
flowchart LR
    V[Tensão da bateria] --> I[Corrente]
    I -->|k_t| T[Torque]
    T --> W[Rotação]
    W -->|k_e, contra| I
```

Com o eixo **preso**, $\omega=0$: não há contra-tensão, e a corrente vai a $V/R$, a **corrente de rotor travado**. Com o eixo **solto**, a rotação sobe, a contra-tensão cresce e sobra pouca tensão para empurrar corrente.

**Na mão.** Motor de 12 V, 2 Ω e $k_e=0{,}1$ V·s/rad. Preso: $12/2=6$ A. Girando a 24 rad/s, a contra-tensão é $0{,}1\times24=2{,}4$ V, sobram 9,6 V para o fio, e a corrente cai para $9{,}6/2=4{,}8$ A. Mais rápido, menos corrente. Mistério resolvido.

Faça o teste do começo do capítulo, sem queimar o dedo:

<cena-3d nome="motor-travado"></cena-3d>

### Onde ele estaciona

Em regime, as derivadas são zero. Sem carga, a mecânica dá $i=b\omega/k_t$. Ponha isso na elétrica:

$$
V=R\,\frac{b\omega}{k_t}+k_e\omega\quad\Rightarrow\quad\omega=\frac{V\,k_t}{Rb+k_ek_t}.
$$

**Na mão.** Com $V=12$ V, $R=2$ Ω, $k_t=k_e=0{,}1$ e $b=0{,}02$ N·m·s/rad: $\omega=1{,}2/(0{,}04+0{,}01)=24$ rad/s. A corrente é $0{,}02\times24/0{,}1=4{,}8$ A.

E antes de estacionar? Bora simular.

```python
tensao = 12.0       # V
R = 2.0             # ohm
L = 0.05            # H
k = 0.1             # N·m/A e V·s/rad
J = 0.01            # kg·m²
b = 0.02            # N·m·s/rad
passo = 0.0001      # s

corrente = 0.0
omega = 0.0
maior_corrente = 0.0
for n in range(30_001):
    if n in (0, 200, 500, 1000, 5000, 30_000):
        print(f"t={n * passo:5.2f} s  i={corrente:5.2f} A  omega={omega:5.2f} rad/s")
    di = (tensao - R * corrente - k * omega) / L
    domega = (k * corrente - b * omega) / J
    corrente += di * passo
    omega += domega * passo
    maior_corrente = max(maior_corrente, corrente)
print(f"pico de corrente: {maior_corrente:.2f} A; limite com rotor travado: {tensao / R:.2f} A")
```

```
t= 0.00 s  i= 0.00 A  omega= 0.00 rad/s
t= 0.02 s  i= 3.30 A  omega= 0.37 rad/s
t= 0.05 s  i= 5.15 A  omega= 1.63 rad/s
t= 0.10 s  i= 5.74 A  omega= 4.13 rad/s
t= 0.50 s  i= 5.19 A  omega=16.78 rad/s
t= 3.00 s  i= 4.80 A  omega=23.99 rad/s
pico de corrente: 5.76 A; limite com rotor travado: 6.00 A
```

A corrente dispara primeiro e depois recua, empurrada pela contra-tensão. A rotação vem atrás, sem pressa.

![Curvas normalizadas de corrente e rotação de um motor na partida](/midia/b12.png)

No quadro, cada curva foi dividida pelo seu próprio valor de referência para caberem juntas, então compare as formas, não as alturas. A numeração na imagem é de uma edição anterior. [Ver em 04:24 do filme](/midia/robotica-manim.mp4).

São dois relógios. O elétrico tem tempo típico $L/R=0{,}025$ s. O mecânico, muito mais lento, é de uns 0,4 s neste motor. (Só com o atrito seria $J/b=0{,}5$ s. A contra-tensão também freia, como um atrito extra de $k^2/R=0{,}005$, e a conta fica $0{,}01/0{,}025=0{,}4$ s.) Com tamanha diferença, muita gente ignora o indutor e usa $i=(V-k_e\omega)/R$ direto. As contas de regime estão conferidas no caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Experimento.** Ponha `b = 0` e, no `for` e na lista de instantes, troque 30 mil por 150 mil passos (`range(150_001)` e `150_000`). Preveja a rotação final e a corrente final antes de rodar. (Sem atrito, a contra-tensão sobe até empatar com os 12 V: 120 rad/s e corrente quase zero. Mas demora: o relógio mecânico passa de 0,4 s para 2 s, e em 3 s o motor ainda está em 93 rad/s.)

## Forte ou rápido: escolha um

Ignorando o indutor, substitua a corrente no torque:

$$
\tau=\frac{k_t}{R}\left(V-k_e\omega\right).
$$

É uma reta que desce. Parado, torque máximo. Em $\omega=V/k_e$, torque zero. A potência $\tau\omega$ é zero nas duas pontas e máxima no meio do caminho.

Na vida real, o driver limita a corrente para não derreter nada, e isso corta o topo da reta:

![Torque e potência em função da rotação para um motor de 24 V com limite de corrente](/midia/torque-rotacao.png)

O trecho plano é o driver segurando a corrente em 11,65 A. Depois dele, a reta da contra-eletromotriz manda. Um simulador que oferece torque máximo em qualquer velocidade está dando ao seu robô um motor que não existe.

## Engrenagens: o câmbio do robô

Motor pequeno gira rápido e faz pouco torque. Roda quer o contrário. Uma **redução** de razão $N$ resolve: o motor dá $N$ voltas para cada volta da roda.

$$
\omega_{\rm roda}=\frac{\omega_{\rm motor}}{N},\qquad \tau_{\rm roda}=\eta\,N\,\tau_{\rm motor}.
$$

$\eta$ (eta) é o **rendimento**, a fração da potência que sobrevive ao atrito dos dentes. Multiplique as duas: a potência na saída é $\eta$ vezes a da entrada. Engrenagem troca velocidade por torque. Não cria energia.

**Na mão.** Motor com 2 N·m a 100 rad/s entrega 200 W. Com $N=20$ e $\eta=0{,}9$, saem $0{,}9\times20\times2=36$ N·m a 5 rad/s, ou 180 W. Com $N=10$, saem 18 N·m a 10 rad/s, e os mesmos 180 W.

![Par de engrenagens com razão de quatro para um](/midia/a36.png)

A pequena dá 2,84 voltas enquanto a grande dá 0,71: razão 4. O torque multiplica por 3,6, e não por 4, porque o rendimento é 0,9. A numeração na imagem é de uma edição anterior. [Ver as engrenagens girando, em 01:00 do filme](/midia/hd-05-corpos-rigidos.mp4).

### A inércia cobra ao quadrado

O rotor do motor também precisa acelerar. Vista da roda, quanto pesa a inércia $J_r$ dele? Compare energias. O rotor gira a $N\omega_{\rm roda}$:

$$
\tfrac12J_r(N\omega_{\rm roda})^2=\tfrac12\left(N^2J_r\right)\omega_{\rm roda}^2.
$$

Para a roda, o rotor parece ter $N^2$ vezes a sua inércia. Com redução de 50, um rotor minúsculo fica 2500 vezes mais teimoso.

Juntando limite de corrente, redução e rendimento:

```python
import numpy as np

tensao, R, k = 24.0, 1.2, 0.2          # V, ohm, N·m/A
corrente_maxima = 11.65                # A, limite do driver
reducao, rendimento = 4, 0.9
inercia_rotor = 0.001                  # kg·m²

omega_rotor = np.array([0, 50, 100, 120.0])
corrente = np.clip((tensao - k * omega_rotor) / R, 0, corrente_maxima)
torque_roda = rendimento * reducao * k * corrente
omega_roda = omega_rotor / reducao

print("rotor (rad/s)  corrente (A)  torque na roda (N·m)  potência útil (W)")
for linha in zip(omega_rotor, corrente, torque_roda, torque_roda * omega_roda):
    print("{:13.0f} {:13.2f} {:21.3f} {:18.1f}".format(*linha))
print("inércia do rotor vista na roda:", inercia_rotor * reducao**2, "kg·m²")
```

```
rotor (rad/s)  corrente (A)  torque na roda (N·m)  potência útil (W)
            0         11.65                 8.388                0.0
           50         11.65                 8.388              104.9
          100          3.33                 2.400               60.0
          120          0.00                 0.000                0.0
inércia do rotor vista na roda: 0.016 kg·m²
```

## Os defeitos de fábrica: folga e atrito seco

*Daqui até o fim é detalhe de robô de verdade. Se quiser chegar logo às equações, pule para "Onde isso falha" e volte quando for ler a Parte 7.*

Entre os dentes sempre sobra um espacinho, a **folga**. Quando o motor inverte o sentido, ele gira um pouco no vazio até encostar do outro lado. Durante esse tempo, a saída não sente nada. Chamando de $\delta$ a metade da folga, medida na saída, a diferença entre os dois lados fica entre $-\delta$ e $+\delta$:

```python
import numpy as np

meia_folga = 0.19                      # rad, no lado da saída
entrada = np.sin(np.linspace(0, 2 * np.pi, 301))
saida = np.zeros_like(entrada)
for n in range(1, len(entrada)):
    saida[n] = np.clip(saida[n - 1], entrada[n] - meia_folga, entrada[n] + meia_folga)

parada = np.isclose(np.diff(saida), 0)
print(f"maior atraso: {np.abs(entrada - saida).max():.3f} rad")
print(f"fração do ciclo com a saída parada: {parada.mean():.2f}")
```

```
maior atraso: 0.190 rad
fração do ciclo com a saída parada: 0.32
```

Em quase um terço do ciclo o motor trabalha e a roda nem fica sabendo. Um robô que se equilibra vive invertendo o sentido, então a folga é justamente onde dói. Dentes de verdade ainda têm elasticidade: depois de encostar, o torque transmitido cresce como o de uma mola, em N·m por radiano além da folga.

O atrito também não é tão comportado quanto $b\omega$. Parado, o redutor segura até um limite, como a caixa na rampa. Ao se soltar, a resistência cai um pouco e só depois cresce com a velocidade. Esse vale no gráfico se chama **efeito Stribeck**, e faz motores andarem aos soluços em velocidade muito baixa.

## O caso R180: volts não são torque

O R180 é um robô de duas rodas que se equilibra, tema da Parte 7. O datasheet do motor traz torque travado e rotação livre. Dá para extrair o que falta:

```python
from math import pi

tensao_nominal = 6.0                   # V
torque_travado = 0.08433719            # N·m na saída do redutor
omega_livre = 590 * 2 * pi / 60        # rad/s
k_v = torque_travado / tensao_nominal
b_e = torque_travado / omega_livre
print(f"torque por volt: {1000 * k_v:.2f} mN·m/V")
print(f"amortecimento elétrico: {b_e:.2e} N·m·s/rad")

torque_pedido = 0.025                  # N·m
omega_roda = 0.2 / 0.03                # rad/s: 0,2 m/s com raio 3 cm
tensao = (torque_pedido + b_e * omega_roda) / k_v
print(f"tensão necessária: {tensao:.2f} V")
```

```
torque por volt: 14.06 mN·m/V
amortecimento elétrico: 1.37e-03 N·m·s/rad
tensão necessária: 2.43 V
```

A contra-eletromotriz age como um freio viscoso, com coeficiente $b_e$: com a mesma tensão, quanto mais rápido, menos torque.

E isso derruba robô. O controlador do R180 foi projetado para receber *torque*. Quando a gente passou a mandar *tensão* proporcional, sem compensar o freio elétrico, o modelo ficou instável, e no MuJoCo ele caiu em cerca de 7 s. A correção é a última linha de conta do código: ler a rotação no encoder e somar os volts que a contra-eletromotriz vai comer. Com ela, o robô simulado voltou a ficar de pé por 20 s.

Tudo isso é simulação. A inércia do rotor não está no datasheet; dentro da faixa que a gente supôs, refletida pela redução ela fica de 5 a 12 vezes maior que a da própria roda. O modelo completo está em [O modelo: por que ele cai](/r180/modelo/).

## Onde isso falha

Motor quente tem mais resistência e menos torque. Bateria cai de tensão quando você puxa corrente. Motores sem escovas (BLDC) têm três bobinas comutadas por eletrônica; este modelo descreve bem o comportamento *médio* deles, não as ondulações a cada comutação. E $k_t$ deixa de ser constante quando o ferro satura. Mais em [Motores, transmissões e baterias](/robo-real/motores-e-baterias/) e em [Motor brushless](/robo-real/motor-brushless/).

## Treino rápido

1. A corrente em um resistor de 3 Ω ligado a 9 V
2. O calor que ele gera
3. O torque de um motor com $k_t=0{,}05$ N·m/A puxando 2 A
4. A contra-tensão desse motor a 100 rad/s
5. Motor de 0,05 N·m a 300 rad/s, redução $N=10$ e rendimento 0,8. Torque e rotação na roda?

<details>
<summary>Respostas do treino</summary>

1. $9/3=3$ A
2. $3\times3^2=27$ W, igual a $9\times3$
3. $0{,}05\times2=0{,}1$ N·m
4. $k_e=k_t$ no SI, então $0{,}05\times100=5$ V
5. $0{,}8\times10\times0{,}05=0{,}4$ N·m a 30 rad/s. Entram 15 W e saem 12 W

</details>

## Exercícios

**1.** Um motor de 6 V tem corrente de rotor travado de 1,5 A. Qual é a resistência? Quanto calor ele gera travado?

**2.** O mesmo motor tem $k_t=k_e=0{,}01$ em unidades do SI. Qual é o torque travado? E a rotação sem carga, ignorando o atrito?

**3.** Em que rotação ele entrega potência máxima e quanto ela vale?

**4.** Você precisa de 0,3 N·m na roda a 10 rad/s, com rendimento de 0,8. O motor trabalha bem em 200 rad/s. Que redução usar e que torque o motor deve fazer?

**5.** Um rotor de $2\times10^{-6}$ kg·m² é ligado por redução de 30 a uma roda de $5\times10^{-4}$ kg·m². Quem domina a inércia?

<details>

<summary>Resposta 1</summary>

$R=6/1{,}5=4$ Ω. O calor é $Ri^2=4\times2{,}25=9$ W. Travado, toda a potência elétrica vira calor, então $Vi$ dá o mesmo.

</details>

<details>

<summary>Resposta 2</summary>

$\tau=0{,}01\times1{,}5=0{,}015$ N·m. Sem carga nem atrito, a corrente é zero e $V=k_e\omega$: $\omega=600$ rad/s, uns 5700 rpm.

</details>

<details>

<summary>Resposta 3</summary>

Na metade da rotação livre, 300 rad/s, com metade do torque travado, 0,0075 N·m: $P=2{,}25$ W. A bateria entrega $6\times0{,}75=4{,}5$ W. No ponto de potência máxima, metade vira calor.

</details>

<details>

<summary>Resposta 4</summary>

$N=200/10=20$. O torque do motor é $0{,}3/(0{,}8\times20)=0{,}01875$ N·m. Confira a potência: 3 W na roda, 3,75 W no motor.

</details>

<details>

<summary>Resposta 5</summary>

Refletida: $30^2\times2\times10^{-6}=1{,}8\times10^{-3}$ kg·m², 3,6 vezes a da roda. O rotor manda, mesmo sendo 250 vezes menor na conta crua.

</details>

**Próximo:** [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/)
