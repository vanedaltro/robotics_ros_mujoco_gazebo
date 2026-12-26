---
title: "6.3 · IMU e filtro complementar"
description: "O robô está parado, em pé, e jura que está caindo devagar para a frente. Desliga e liga: volta ao normal. Dois minutos depois, está caindo de novo. Ninguém encostou…"
---

O robô está parado, em pé, e jura que está caindo devagar para a frente. Desliga e liga: volta ao normal. Dois minutos depois, está caindo de novo. Ninguém encostou nele. O que está acontecendo dentro dessa cabeça?

É o giroscópio sendo integrado. Neste capítulo a gente junta dois sensores que erram de jeitos opostos e faz um cuidar do defeito do outro, com uma linha de código.

**Antes de começar:** [Ruído e calibração](/estimacao/ruido-e-calibracao/), [Integrais](/matematica/integrais/) e a constante de tempo de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Dois sensores, dois defeitos

Uma **IMU** (unidade de medida inercial) é um chip com um giroscópio e um acelerômetro.

O **giroscópio** mede velocidade angular $\omega$, em rad/s. Para obter o ângulo, some os pedacinhos:

$$
\theta_k=\theta_{k-1}+h\,\omega_k
$$

$\theta$ é o ângulo em rad, $h$ é o intervalo entre leituras em s e $k$ conta as leituras. O problema é o viés $b_g$, uma velocidade falsa que o sensor soma sempre. Depois de um tempo $t$, o ângulo errou $b_g\,t$. Com 0,5°/s, são 30° em um minuto.

O **acelerômetro** sente a direção da gravidade e, com isso, sabe para onde é "para baixo". Parado e inclinado de $\theta$ para a frente, o peso se divide entre os eixos: $f_x=-g\sin\theta$ e $f_z=g\cos\theta$. Dividindo um pelo outro, $g$ desaparece:

$$
\theta_{acel}=\operatorname{atan2}(-f_x,\ f_z)
$$

Exemplo: $f_x=-0{,}51$ e $f_z=9{,}80$ m/s² dão atan2(0,51; 9,80) = 0,052 rad ≈ 3°. Não acumula erro nenhum. Em compensação, treme com qualquer vibração e se confunde quando o robô acelera: a 1 m/s², ele acha que inclinou atan(1/9,81) ≈ 5,8°.

|                   | Giroscópio  | Acelerômetro |
| ----------------- | ----------- | ------------ |
| Movimento rápido  | bom         | ruidoso      |
| Depois de minutos | deriva      | bom          |
| Robô acelerando   | nem percebe | se confunde  |

![O ângulo integrado se afasta do ângulo real](/midia/d04.png)

*As duas hastes usam o mesmo pivô. Compare a direção real com a integrada: a diferença só cresce. A numeração na imagem é de uma edição anterior.*

## Uma média com memória

A ideia: ande com o giroscópio e, a cada passo, dê um empurrãozinho na direção do acelerômetro.

$$
\hat\theta_k=\alpha\,(\hat\theta_{k-1}+h\,\omega_k)+(1-\alpha)\,\theta_{acel,k}
$$

Neste capítulo, $\alpha$ é um peso entre 0 e 1, sem unidade. Vamos fazer um passo na mão, com $\alpha=0{,}98$, $h=0{,}01$ s, estimativa anterior 0,100 rad, giroscópio marcando 0,50 rad/s e acelerômetro dizendo 0,130 rad:

1. Previsão pelo giroscópio: 0,100 + 0,01 × 0,50 = 0,105 rad.
2. Mistura: 0,98 × 0,105 + 0,02 × 0,130 = 0,1029 + 0,0026 = **0,1055 rad**.

O acelerômetro reclamou de 0,025 rad e só levou 0,0005. Parece pouco, mas são 100 empurrões por segundo.

![O filtro complementar segue a verdade sem derivar](/midia/d05.png)

*O giroscópio cuida do rápido, o acelerômetro segura a deriva. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Sensores, trecho de 01:00 a 01:30](/midia/hd-01-sensores.mp4)

## De onde sai o 0,98?

Não é número mágico. Ele esconde um tempo, a **constante de tempo** $\tau$: por quantos segundos, mais ou menos, o filtro confia no giroscópio antes de ouvir o acelerômetro.

Suponha que o giroscópio acerte e que a estimativa comece com um erro $e_0$. A cada passo, o erro é multiplicado por $\alpha$. Depois de $n$ passos, é $\alpha^n e_0$. Isso é uma exponencial que encolhe. A correspondência usual é

$$
\alpha=\frac{\tau}{\tau+h}\qquad\Longleftrightarrow\qquad\tau=\frac{\alpha\,h}{1-\alpha}
$$

Com $\alpha=0{,}98$ e $h=0{,}01$ s, $\tau=0{,}0098/0{,}02=0{,}49$ s. Escolha $\tau$ primeiro e calcule $\alpha$ depois. Se copiar o 0,98 de um projeto a 100 Hz para um a 1000 Hz, o mesmo número vira 0,049 s e o filtro muda de personalidade.

### E o viés, sumiu?

Não. Vamos ver quanto sobra. Suponha o robô parado em $\theta=0$ e o giroscópio com viés $b_g$. Em regime, o erro $e$ se repete de um passo para o outro:

$$
e=\alpha\,(e+h\,b_g)\quad\Rightarrow\quad e=\frac{\alpha h}{1-\alpha}\,b_g=\tau\,b_g
$$

O erro parou de crescer e ficou em $\tau\,b_g$. Com 0,5°/s e $\tau=1$ s, sobra 0,5°. Quem quer viés pequeno pede $\tau$ curto. Quem quer ignorar acelerações pede $\tau$ longo. É um cabo de guerra.

## Bora rodar

A inclinação verdadeira é uma senoide. O giroscópio ganha viés de 0,025 rad/s. O sinal `acel` já é o ângulo calculado com o atan2.

```python
import numpy as np

rng = np.random.default_rng(67)
h = 0.01                                              # s
t = np.arange(0, 12, h)
real = 0.34 * np.sin(1.1 * t)                         # rad
giro = np.gradient(real, h) + 0.025 + rng.normal(0, 0.04, len(t))
acel = real + rng.normal(0, 0.055, len(t))            # ângulo do acelerômetro

def complementar(alfa):
    angulo = np.zeros(len(t))
    for k in range(1, len(t)):
        previsto = angulo[k - 1] + h * giro[k]
        angulo[k] = alfa * previsto + (1 - alfa) * acel[k]
    return angulo

def rmse(estimativa):
    return round(np.sqrt(np.mean((estimativa - real)**2)), 5)

print("só acelerômetro:", rmse(acel))
print("só giroscópio:  ", rmse(np.cumsum(giro) * h))
for alfa in [0.90, 0.98, 0.998]:
    tau = alfa * h / (1 - alfa)
    print("alfa", alfa, " tau", round(tau, 2), "s  RMSE", rmse(complementar(alfa)))
```

```text
só acelerômetro: 0.05529
só giroscópio:   0.17519
alfa 0.9  tau 0.09 s  RMSE 0.01196
alfa 0.98  tau 0.49 s  RMSE 0.01189
alfa 0.998  tau 4.99 s  RMSE 0.08316
```

O filtro erra 15 vezes menos que o giroscópio sozinho. Trocar 0,98 por 0,90 quase não muda o RMSE, mas muda o tipo de erro: o peso do acelerômetro fica cinco vezes maior, o ruído dele na saída cresce umas 2,3 vezes, e sobra menos viés. Com $\tau$ de 5 s, o viés vence: a previsão $\tau b_g$ dá 0,125 rad em regime, e o ensaio de 12 s ainda está subindo até lá.

**Experimente:** mude o viés de 0,025 para 0. Qual $\alpha$ passa a ser o melhor dos três? Preveja antes.

<details>

<summary>O que aconteceu aqui</summary>

O 0,998, com 0,0049 rad. O 0,98 fica em 0,0053, e o 0,90 em 0,012. Sem viés, o giroscópio sozinho já erra só 0,0051.

Quanto melhor o giroscópio, mais vale confiar nele. O difícil é achar um sem viés.

</details>

## Agora o robô acelera

Este teste usa os números do caderno de sensores do [R180](/r180/conheca-o-r180/), que é uma simulação com ruído ilustrativo. A plataforma balança ±3° e, entre 8 e 10 s, acelera a 1 m/s². O acelerômetro agora é simulado de verdade, com as duas componentes de força.

```python
import numpy as np

rng = np.random.default_rng(0)
h = 0.004
t = np.arange(0, 20, h)
theta = np.radians(3) * np.sin(2 * np.pi * 0.5 * t)
a = np.where((t > 8) & (t < 10), 1.0, 0.0)            # m/s²
giro = np.gradient(theta, h) + np.radians(0.5) + rng.normal(0, 0.01, t.size)
fx = a * np.cos(theta) - 9.81 * np.sin(theta) + rng.normal(0, 0.15, t.size)
fz = a * np.sin(theta) + 9.81 * np.cos(theta) + rng.normal(0, 0.15, t.size)
acel = np.arctan2(-fx, fz)

def complementar(tau):
    alfa = tau / (tau + h)
    angulo = np.zeros(t.size)
    for k in range(1, t.size):
        angulo[k] = alfa * (angulo[k - 1] + h * giro[k]) + (1 - alfa) * acel[k]
    return angulo

def rms_graus(estimativa):
    return round(np.degrees(np.sqrt(np.mean((estimativa - theta)**2))), 2)

print("acelerômetro:", rms_graus(acel))
print("giroscópio:  ", rms_graus(np.cumsum(giro) * h))
for tau in [0.1, 1.0, 10.0]:
    print("tau", tau, "s:", rms_graus(complementar(tau)))
```

```text
acelerômetro: 2.03
giroscópio:   5.68
tau 0.1 s: 1.77
tau 1.0 s: 1.25
tau 10.0 s: 2.58
```

Está em graus. O melhor dos três é o do meio, e mesmo ele erra 1,25°. Curto demais acredita na aceleração, longo demais acredita no viés.

É o mesmo ensaio, agora com você no comando do τ. O sorteio do ruído é outro, então a segunda casa decimal pode mudar.

<cena-3d nome="imu-filtro-complementar"></cena-3d>

## As rodas sabem que você acelerou

O acelerômetro mistura duas coisas, gravidade e aceleração, e sozinho não separa. Mas o robô tem outra testemunha: o encoder. Se as rodas dizem que ele acelerou a 1 m/s², desconte 1 m/s² de $f_x$ e o que sobra é inclinação.

Cole isto no fim do programa anterior. O encoder tem 617 contagens por volta, numa roda de 3 cm de raio. A aceleração sai de três leituras de posição, separadas por 0,1 s:

```python
passo_encoder = 2 * np.pi * 0.03 / 617.35             # m por contagem
posicao = np.cumsum(np.cumsum(a) * h) * h
lida = np.round(posicao / passo_encoder) * passo_encoder
n = 25                                                # janela de 25 leituras, 0,1 s
a_rodas = np.zeros(t.size)
a_rodas[2*n:] = (lida[2*n:] - 2 * lida[n:-n] + lida[:-2*n]) / (n * h)**2
acel = np.arctan2(-(fx - a_rodas), fz)                # tira o que as rodas explicam

print("acelerômetro com desconto:", rms_graus(acel))
for tau in [0.1, 1.0, 10.0]:
    print("tau", tau, "s:", rms_graus(complementar(tau)))
```

```text
acelerômetro com desconto: 1.03
tau 0.1 s: 0.37
tau 1.0 s: 0.48
tau 10.0 s: 3.02
```

O melhor caso caiu de 1,25° para 0,37°, e agora é o $\tau$ **curto** que ganha: sem a mentira da aceleração, dá para ouvir mais o acelerômetro e segurar o viés. Com 10 s até piora um pouco, porque ali quem manda é o viés do giroscópio. O erro que ficou no começo e no fim do empurrão é o preço da janela, que percebe a aceleração com 0,1 s de atraso.

Isso confia nas rodas. Se uma patinar, o filtro desconta uma aceleração que não existiu. É a história de [O acelerômetro e o professor](/rl/acelerometro-e-professor/).

### O sensor também é arremessado

Outra aceleração escondida aparece com o robô parado no lugar. Se a IMU não está no eixo da roda, ela vai e volta quando o corpo balança. Com o sensor a $p_x$ metros à frente e $p_z$ metros acima do eixo:

$$
f_x=a\cos\theta-g\operatorname{sen}\theta+p_z\,\alpha_\theta-p_x\,\omega^2
$$

$\alpha_\theta$ é a aceleração angular, em rad/s², e não o peso do filtro. No R180 simulado, a IMU fica 19 mm à frente e 64 mm acima. Parece pouco:

```python
import numpy as np

px, pz = 0.019, 0.0643                          # m, da roda até a IMU
t = np.arange(0, 4, 0.001)
for freq in [0.5, 1, 2, 4]:
    w0 = 2 * np.pi * freq
    theta = np.radians(3) * np.sin(w0 * t)
    omega = np.radians(3) * w0 * np.cos(w0 * t)
    alfa = -w0**2 * theta
    fx = -9.81 * np.sin(theta) + pz * alfa - px * omega**2
    fz = 9.81 * np.cos(theta) - px * alfa - pz * omega**2
    lido = np.degrees(np.arctan2(-fx, fz))
    print(f"{freq:3} Hz: balança 3.0°, o acelerômetro diz {abs(lido).max():.1f}°")
```

```text
0.5 Hz: balança 3.0°, o acelerômetro diz 3.2°
  1 Hz: balança 3.0°, o acelerômetro diz 3.8°
  2 Hz: balança 3.0°, o acelerômetro diz 6.2°
  4 Hz: balança 3.0°, o acelerômetro diz 16.1°
```

A 2 Hz o acelerômetro **dobra** o balanço. Dobre a frequência e o erro fica umas quatro vezes maior, porque a aceleração angular cresce com o quadrado dela.

![À esquerda, o corpo balança e uma seta mostra a aceleração da IMU. À direita, a IMU no eixo acompanha a verdade e a IMU no lugar do projeto indica o dobro](/midia/r180-imu-fora-do-eixo.gif)

*Quatro vezes mais lento. A curva vermelha é o que o acelerômetro sugere quando está longe do eixo. Leonardo Araujo dos Santos, CC BY 4.0.*

Monte a IMU perto do eixo. Se não couber, use a fórmula: o giroscópio dá $\omega$ e, por diferença, $\alpha_\theta$.

E por que não simplesmente recusar toda leitura estranha? Testei no caderno de sensores do R180. No balanço de 0,5 Hz, o filtro desconfiado foi ótimo, com 0,04° de erro. A 2 Hz, o arremesso fazia quase toda leitura parecer suspeita. Ele recusou todas, ficou só com o giroscópio e errou **25,6°**. O filtro que descontava rodas e arremesso errou 0,05° no mesmo ensaio. Primeiro explique o que você sabe explicar. Só depois desconfie do que sobrar.

### A curva engana o giroscópio

Até aqui, o giroscópio do eixo Y media a arfagem e pronto. Isso só vale com o robô sem **rolagem**, sem estar tombado para o lado. O sensor mede nos eixos do corpo. Tombe o corpo de $\phi$ e faça uma curva: um pedaço do giro da curva entra no eixo Y.

$$
\dot\theta=\omega_y\cos\phi-\omega_z\operatorname{sen}\phi
$$

O robô abaixo dá meia volta em 2 s, tombado só 5°. A arfagem dele é zero o tempo todo:

```python
import numpy as np
from scipy.spatial.transform import Rotation

h, rolagem, curva = 0.001, 5.0, 90.0             # s, graus, graus/s
t = np.arange(0, 2, h)
# O corpo dá meia volta em 2 s, com 5° de rolagem e arfagem zero o tempo todo.
pose = Rotation.from_euler("ZYX", np.c_[curva * t, 0 * t, 0 * t + rolagem], degrees=True)
giroscopio = (pose[:-1].inv() * pose[1:]).as_rotvec(degrees=True) / h    # o que o chip lê, no corpo
wx, wy, wz = giroscopio.T
print(f"giroscópio Y: {wy.mean():.2f}°/s   giroscópio Z: {wz.mean():.2f}°/s")

phi = np.radians(rolagem)
print(f"arfagem somando só o Y:      {np.sum(wy) * h:6.2f}°")
print(f"arfagem descontando a curva: {np.sum(wy * np.cos(phi) - wz * np.sin(phi)) * h:6.2f}°")
```

```text
giroscópio Y: 7.84°/s   giroscópio Z: 89.66°/s
arfagem somando só o Y:       15.68°
arfagem descontando a curva:  -0.00°
```

Cinco graus de rolagem viraram quase 16° de uma arfagem que não existe. O filtro complementar segura parte disso, porque o acelerômetro puxa de volta, mas durante a curva o erro aparece. O conserto usa o giroscópio Z e a rolagem, que sai do acelerômetro: $\phi=\operatorname{atan2}(f_y, f_z)$.

No piso plano a rolagem é quase zero, e dá para ignorar. Em rampa de lado, com curva, não dá. O filtro que cuida dos três eixos juntos está em [Estimação de atitude](/estimacao/atitude/).

## Onde isso falha

O filtro não tem como saber que o acelerômetro está mentindo. Dois segundos de aceleração são mais que a constante de tempo de 1 s, então ele acaba convencido. Outro limite: a gravidade não informa o rumo. Gire um copo sobre a mesa e "para baixo" continua igual. Para o rumo, sobra só o giroscópio, com deriva, ou um sensor extra.

## Treino rápido

1. Giroscópio com viés de 0,2°/s. Quanto erra em 1 minuto?
2. Qual dos dois sensores se confunde quando o robô acelera?
3. τ = 1 s e viés de 0,3°/s. Quanto sobra de erro parado?
4. h = 0,01 s e τ = 0,99 s. Quanto vale α?
5. A gravidade informa o rumo?

<details>

<summary>Respostas do treino</summary>

1. 12°.
2. O acelerômetro.
3. 0,3°.
4. 0,99.
5. Não. Só a inclinação.

</details>

## Exercícios

**1.** Um giroscópio tem viés de 0,1°/s. Quanto o ângulo integrado erra em 5 minutos?

**2.** Faça um passo com $\alpha=0{,}95$, $h=0{,}02$ s, estimativa 0,20 rad, giroscópio −0,5 rad/s e acelerômetro 0,17 rad.

**3.** Você quer $\tau=0{,}5$ s a 200 Hz. Qual é $\alpha$?

**4.** Com $\tau=2$ s, o ângulo em repouso fica 0,6° fora do lugar. Qual é o viés provável do giroscópio?

**5.** O robô freia a 2 m/s². Que ângulo falso o acelerômetro enxerga? Por que isso preocupa em um robô que se equilibra?

<details>
<summary>Resposta 1</summary>

0,1 × 300 s = 30°.

</details>

<details>
<summary>Resposta 2</summary>

Previsão: 0,20 − 0,01 = 0,19 rad. Mistura: 0,95 × 0,19 + 0,05 × 0,17 = 0,1805 + 0,0085 = 0,189 rad.

</details>

<details>
<summary>Resposta 3</summary>

h = 0,005 s. α = 0,5/0,505 ≈ 0,990.

</details>

<details>
<summary>Resposta 4</summary>

b = e/τ = 0,6/2 = 0,3°/s. É um jeito prático de desconfiar do giroscópio sem desmontar nada.

</details>

<details>
<summary>Resposta 5</summary>

atan(2/9,81) ≈ 11,5°. O controlador reage a uma queda que não existe, acelera de novo e o acelerômetro inventa outra inclinação. A estimativa e o controle passam a alimentar o erro um do outro.

</details>

**Próximo:** [6.4 · Filtro de Kalman](/estimacao/kalman/)
