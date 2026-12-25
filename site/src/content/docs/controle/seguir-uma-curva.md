---
title: "5.4 · Seguir uma curva"
description: "O robô obedece à velocidade com perfeição: você pede 0,4 m/s e 0,4 rad/s, ele faz 0,4 m/s e 0,4 rad/s. O círculo sai redondinho. Só que sai no lugar errado, 30 cm…"
---

O robô obedece à velocidade com perfeição: você pede 0,4 m/s e 0,4 rad/s, ele faz 0,4 m/s e 0,4 rad/s. O círculo sai redondinho. Só que sai no lugar errado, 30 cm para o lado, e ele nunca volta.

Por quê? Porque velocidade certa não é posição certa. Um taxista a 60 km/h na rua errada continua na rua errada. Neste capítulo a gente faz o robô perceber onde está em relação ao caminho e voltar para ele.

**Antes de começar:** [Base diferencial](/robos-moveis/base-diferencial/), a troca de referencial de [Referenciais no plano](/robos-moveis/referenciais-no-plano/) e o amortecimento $\zeta$ de [PID passo a passo](/controle/pid/).

## O que é "estar fora do caminho"

Uma trajetória de referência diz, a cada instante, onde o alvo está e para onde ele vai: posição $(x_r, y_r)$ em metros, rumo $\psi_r$ em radianos, velocidade $v_r$ em m/s e giro $\omega_r$ em rad/s. A do robô é $(x, y, \psi)$.

A primeira medida de erro é a distância até o alvo **no mesmo instante**. Se faltam 0,3 m em x e 0,4 m em y, Pitágoras dá

$$
D = \sqrt{0{,}3^2 + 0{,}4^2} = 0{,}5 \text{ m}
$$

Para julgar uma volta inteira, guarde o **maior** valor, não só o último. O robô pode ter passeado pela sala e voltado a tempo da foto.

![Referência em verde e trajetória corrigida em laranja, que começa abaixo e se aproxima](/midia/b24.png)

*O que queremos ver: a trajetória começa deslocada e se junta à referência. A numeração na imagem é de uma edição anterior. A cena animada está em [Robotica Manim](/midia/robotica-manim.mp4), aos 09:12.*

A distância diz quanto está ruim, mas não diz o que fazer. Para isso, a gente olha o erro **do ponto de vista do robô**:

![Robô, caminho e alvo, com o erro à frente e_x, o erro lateral e_y e o erro de rumo e_psi](/midia/erros-de-pose.png)

- $e_x$: quanto falta para a **frente**, em m. Resolve com o acelerador.
- $e_y$: quanto falta para a **esquerda**, em m. É o chato: o robô não anda de lado.
- $e_\psi$: quanto falta **girar**, em rad. Resolve com a direção.

As duas primeiras saem de girar a diferença do mundo para o corpo do robô:

$$
\begin{aligned}
e_x &= \;\;\cos\psi\,(x_r - x) + \operatorname{sen}\psi\,(y_r - y) \\
e_y &= -\operatorname{sen}\psi\,(x_r - x) + \cos\psi\,(y_r - y) \\
e_\psi &= \psi_r - \psi
\end{aligned}
$$

**À mão.** Robô em (1; 1) m, olhando para +y ($\psi = 90°$). Alvo em (0,8; 1,5) m, com rumo de 100°. A diferença no mundo é (−0,2; 0,5). Com seno 1 e cosseno 0: $e_x = 0{,}5$ m e $e_y = 0{,}2$ m. Faz sentido? O robô olha para cima, o alvo está acima e um pouco à esquerda. Faz. O erro de rumo é 10°, ou 0,175 rad.

## A lei que corrige

Comece pelo que você já sabe: mande as velocidades da referência. Isso é o feedforward do [capítulo anterior](/controle/feedforward/). Depois some uma correção para cada erro:

$$
\begin{aligned}
v &= v_r\cos e_\psi + k_x\,e_x \\
\omega &= \omega_r + v_r\,(k_y\,e_y + k_\psi \operatorname{sen} e_\psi)
\end{aligned}
$$

Em palavras: atrasado, acelere. Fora para um lado, vire na direção do caminho. Torto, desvire. O $k_x$ está em 1/s, o $k_y$ em 1/m² e o $k_\psi$ em 1/m.

### Por que o erro lateral morre

Precisamos saber como os erros mudam no tempo. Derivando as três definições, e lembrando que o robô anda com $\dot x = v\cos\psi$ e $\dot y = v\operatorname{sen}\psi$:

$$
\begin{aligned}
\dot e_x &= v_r\cos e_\psi - v + \omega\,e_y \\
\dot e_y &= v_r\operatorname{sen} e_\psi - \omega\,e_x \\
\dot e_\psi &= \omega_r - \omega
\end{aligned}
$$

Os termos com $\omega e_y$ e $\omega e_x$ aparecem porque os eixos giram com o robô: se você vira a cabeça, o que estava à frente vai para o lado.

Vamos olhar o caso limpo: uma reta ($\omega_r = 0$), sem atraso ($e_x = 0$) e ângulo pequeno ($\operatorname{sen} e_\psi \approx e_\psi$). Sobra

$$
\dot e_y = v_r\,e_\psi, \qquad \dot e_\psi = -v_r\,(k_y\,e_y + k_\psi\,e_\psi)
$$

Derive a primeira, $\ddot e_y = v_r\dot e_\psi$, e troque $\dot e_\psi$ pela segunda. Como $v_r e_\psi = \dot e_y$:

$$
\ddot e_y + v_r k_\psi\,\dot e_y + v_r^2 k_y\,e_y = 0
$$

Olha quem voltou: a massa com mola e amortecedor. A mola é $k_y$, o amortecedor é $k_\psi$, e

$$
\omega_n = v_r\sqrt{k_y}, \qquad \zeta = \frac{k_\psi}{2\sqrt{k_y}}
$$

A velocidade sumiu do amortecimento. Foi por isso que a lei multiplica a correção por $v_r$: assim o robô volta ao caminho na mesma **distância**, devagar ou depressa. Com $k_y = 4$ e $k_\psi = 4$, temos $\zeta = 1$ e o erro encolhe na escala de $1/\sqrt{k_y} = 0{,}5$ m rodado.

## Bora rodar

O caminho é um círculo de 1 m de raio a 0,4 m/s. O robô começa 30 cm para fora. No segundo par de ensaios, o robô anda 5% menos do que pensa, como se a roda estivesse gasta. (Roda gasta de verdade também tiraria 5% do giro. Aqui a gente estraga só o avanço, para ver um efeito de cada vez.) **Preveja:** a correção de pose zera o erro nos dois casos?

```python
import numpy as np
h = 0.01                                        # s

def referencia(t):                              # círculo de 1 m, a 0,4 m/s
    vr, wr = 0.4, 0.4
    psi = wr*t
    return np.sin(psi), 1 - np.cos(psi), psi, vr, wr

def erros(pose, ref):
    x, y, psi = pose
    dx, dy = ref[0] - x, ref[1] - y
    ex =  np.cos(psi)*dx + np.sin(psi)*dy       # quanto falta para a frente
    ey = -np.sin(psi)*dx + np.cos(psi)*dy       # quanto falta para a esquerda
    epsi = np.arctan2(np.sin(ref[2] - psi), np.cos(ref[2] - psi))
    return ex, ey, epsi

def comando(pose, ref, kx=1.0, ky=4.0, kpsi=4.0):
    ex, ey, epsi = erros(pose, ref)
    vr, wr = ref[3], ref[4]
    return vr*np.cos(epsi) + kx*ex, wr + vr*(ky*ey + kpsi*np.sin(epsi))

def seguir(corrigir, inicio=(0.0, -0.3, 0.0), T=16, perda=0.0, **ganhos):
    pose = np.array(inicio, float)
    dados = []
    for i in range(round(T/h)):
        ref = referencia(i*h)
        v, w = comando(pose, ref, **ganhos) if corrigir else (ref[3], ref[4])
        v, w = np.clip(v, 0, 0.8), np.clip(w, -2, 2)
        v, w = v*(1 - perda), w                 # anda menos que o pedido; o giro fica intacto de propósito
        dados.append((i*h, *pose, *erros(pose, ref), v, w))
        meio = pose[2] + h*w/2
        pose += h*np.array([v*np.cos(meio), v*np.sin(meio), w])
    return np.array(dados).T

if __name__ == "__main__":
    for nome, c, r in [("só velocidade", False, 0), ("com pose", True, 0),
                       ("só velocidade, roda -5%", False, .05), ("com pose, roda -5%", True, .05)]:
        d = seguir(c, perda=r)
        dist = np.hypot(d[4], d[5])
        print(f"{nome:25} pico {dist.max():.3f}  final {dist[-1]:.3f} m  rumo {np.degrees(d[6][-1]):+.2f}°")
```

```text
só velocidade             pico 0.300  final 0.300 m  rumo +0.00°
com pose                  pico 0.300  final 0.000 m  rumo -0.00°
só velocidade, roda -5%   pico 0.400  final 0.300 m  rumo +0.00°
com pose, roda -5%        pico 0.300  final 0.021 m  rumo +0.85°
```

![Animação de dois robôs que partem do mesmo ponto fora do círculo. O que só controla velocidade desenha um círculo deslocado; o que corrige a pose entra no caminho.](/midia/seguir-circulo.gif)

![Trajetórias no plano e distância até o alvo no tempo, com e sem correção de pose](/midia/seguir-circulo.png)

Sem medir a pose, o erro nunca some: fica nos 30 cm com a roda boa e passeia até 40 cm quando o robô anda menos do que pensa. Com a correção, some em uns 6 s. Com a roda gasta sobram 2 cm, e dá para prever: para compensar os 5%, o termo $k_x e_x$ precisa manter um pedido extra de $0{,}4/0{,}95 - 0{,}4 = 0{,}021$ m/s. Com $k_x = 1$, isso exige $e_x = 0{,}021$ m. É o erro de regime do controle proporcional, de roupa nova.

:::note

O `arctan2(sen, cos)` no erro de rumo não é enfeite. Sem ele, de +179° para −179° o programa enxerga 358° de erro e o robô dá uma pirueta. Com ele, são 2°.

:::

## E quando o motor demora a responder?

No programa acima a velocidade pedida acontecia na hora. Num robô com massa, ela demora. O estado passa a ter cinco números: $x$, $y$, $\psi$, $v$ e $\omega$, e quem entra agora são os torques das rodas, como em [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/):

$$
\begin{aligned}
m\,\dot v &= \frac{\tau_D + \tau_E}{r} - b_v\,v \\
I_z\,\dot\omega &= \frac{d\,(\tau_D - \tau_E)}{2r} - b_\omega\,\omega
\end{aligned}
$$

Aqui $\tau_D$ e $\tau_E$ são os torques direito e esquerdo em N·m, $r = 0{,}1$ m é o raio, $d = 0{,}4$ m a distância entre rodas, $m = 8$ kg, $I_z = 0{,}5$ kg·m², $b_v = 2$ N·s/m e $b_\omega = 0{,}3$ N·m·s/rad.

A solução é pôr uma malha dentro da outra, uma **cascata**. A de fora olha a pose e decide que velocidades quer. A de dentro, mais rápida, transforma velocidade em torque.

```mermaid
flowchart LR
  R["caminho"] --> A["malha de pose<br/>erros e_x, e_y, e_ψ"]
  A -->|"v e ω desejados"| B["malha de velocidade<br/>feedforward + P"]
  B -->|"torques"| C["robô"]
  C -->|"v, ω"| B
  C -->|"x, y, ψ"| A
```

O robô parte do repouso e tem que alcançar um alvo que já está andando num círculo de 0,5 m, a 0,5 m/s. O código importa `comando` do programa anterior, salvo como `c54a.py`.

```python
import numpy as np
from c54a import comando, erros

h, m, bv, I, bw, r, d = 0.005, 8.0, 2.0, 0.5, 0.3, 0.1, 0.4

def referencia(t):                              # círculo de 0,5 m, a 0,5 m/s
    return .5*np.sin(t), .5*(1 - np.cos(t)), t, 0.5, 1.0

def ensaio(K, pose_ligada, T, limite=np.inf):
    x = np.zeros(5)                             # X, Y, ψ, v, ω: parte do repouso
    dist = []
    for i in range(round(T/h)):
        ref = referencia(i*h)
        v_cmd, w_cmd = comando(x[:3], ref, kx=1.5, ky=12, kpsi=6) if pose_ligada else ref[3:]
        F = bv*v_cmd + K*(v_cmd - x[3])         # antecipação + proporcional
        M = bw*w_cmd + K*(w_cmd - x[4])
        tD, tE = r*(F/2 + M/d), r*(F/2 - M/d)   # torque em cada roda
        tD, tE = np.clip([tD, tE], -limite, limite)
        dv = ((tD + tE)/r - bv*x[3]) / m
        dw = (d*(tD - tE)/(2*r) - bw*x[4]) / I
        x += h*np.array([x[3]*np.cos(x[2]), x[3]*np.sin(x[2]), x[4], dv, dw])
        rx, ry, *_ = referencia((i+1)*h)
        dist.append(np.hypot(rx - x[0], ry - x[1]))
    return np.array(dist)

for T in (np.pi/2, 4*np.pi):
    print(f"--- {T:.2f} s")
    print(f"torque fixo (K=0)        final {ensaio(0, False, T)[-1]:.3f} m")
    print(f"só velocidade (K=4)      final {ensaio(4, False, T)[-1]:.3f} m")
    print(f"pose + velocidade        final {ensaio(4, True, T)[-1]:.3f} m")
    print(f"idem, 0,6 N·m por roda   final {ensaio(4, True, T, .6)[-1]:.3f} m")
```

```text
--- 1.57 s
torque fixo (K=0)        final 0.593 m
só velocidade (K=4)      final 0.409 m
pose + velocidade        final 0.246 m
idem, 0,6 N·m por roda   final 0.290 m
--- 12.57 s
torque fixo (K=0)        final 0.610 m
só velocidade (K=4)      final 0.400 m
pose + velocidade        final 0.001 m
idem, 0,6 N·m por roda   final 0.001 m
```

A segunda metade conta a história. Controlar bem a velocidade melhora a largada (0,593 para 0,409 m), mas o atraso inicial vira uma dívida que ninguém cobra: depois de duas voltas, ainda são 40 cm. Só a malha de pose paga a dívida, mesmo com o torque limitado.

### Confira o modelo

Em volta da reta a 1 m/s, a linearização desse robô tem estas entradas diferentes de zero: $A_{14} = A_{23} = A_{35} = 1$, $A_{44} = -b_v/m = -0{,}25$ e $A_{55} = -b_\omega/I_z = -0{,}6$. As duas últimas linhas de $B$ são $(1{,}25;\ 1{,}25)$ e $(4;\ -4)$. (A ordem do estado é $x, y, \psi, v, \omega$.) Perturbe cada variável por um valor pequeno ±ε, divida a diferença por 2ε e compare. Se matrizes $A$ e $B$ ainda parecem grego, pule este trecho e volte depois do 5.9. O que essas matrizes significam está em [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/).

## Outro jeito: perseguir um ponto à frente

Quando você dirige, não fica olhando para o para-choque. Olha uns metros adiante. O método **pure pursuit** faz isso: escolhe no caminho um ponto a uma distância $L$ do robô e traça o arco de círculo que chega nele.

De onde sai o arco? O robô está na origem, olhando para x. O centro do círculo está no eixo y, em $(0, R)$. O ponto $(x_L, y_L)$ pertence ao círculo, então $x_L^2 + (y_L - R)^2 = R^2$. Abra o quadrado, use $x_L^2 + y_L^2 = L^2$ e sobra $L^2 = 2 R\,y_L$. A curvatura é o inverso do raio:

$$
\kappa = \frac{1}{R} = \frac{2\,y_L}{L^2}, \qquad \omega = v\,\kappa
$$

Só há um botão, $L$. O programa segue uma senoide a 0,4 m/s. No segundo bloco, o robô leva 0,25 s para obedecer ao giro pedido.

```python
import numpy as np
h, v = 0.01, 0.4                                # s, m/s
s = np.arange(0, 6, 0.005)
caminho = np.c_[s, 0.5*np.sin(1.5*s)]           # uma senoide no chão

def perseguir(L, atraso=0.0, T=14):
    x, y, psi = 0.0, -0.3, 0.0
    giro = perto = 0
    desvios = []
    for _ in range(round(T/h)):
        dist = np.hypot(*(caminho - [x, y]).T)
        perto = perto + np.argmin(dist[perto:perto+200])          # não volta atrás
        frente = perto + np.argmax(dist[perto:] >= L)             # ponto a L metros
        dx, dy = caminho[frente] - [x, y]
        yL = -np.sin(psi)*dx + np.cos(psi)*dy                     # alvo no corpo
        pedido = v * 2*yL / (dx**2 + dy**2)                       # ω = v·κ
        giro += h*(pedido - giro)/atraso if atraso else pedido - giro
        psi += h*giro; x += h*v*np.cos(psi); y += h*v*np.sin(psi)
        desvios.append(dist[perto])
    return np.array(desvios)

for atraso in (0.0, 0.25):
    for L in (0.05, 0.2, 0.4, 0.8):
        d = 1000*perseguir(L, atraso)[400:]              # descarta os 4 s iniciais
        print(f"atraso {atraso:.2f} s  L={L:.2f} m   desvio médio {d.mean():6.1f} mm   pico {d.max():6.1f} mm")
```

```text
atraso 0.00 s  L=0.05 m   desvio médio    1.4 mm   pico    3.1 mm
atraso 0.00 s  L=0.20 m   desvio médio    2.0 mm   pico    3.3 mm
atraso 0.00 s  L=0.40 m   desvio médio    9.6 mm   pico   12.9 mm
atraso 0.00 s  L=0.80 m   desvio médio   65.2 mm   pico  105.8 mm
atraso 0.25 s  L=0.05 m   desvio médio   63.5 mm   pico  138.4 mm
atraso 0.25 s  L=0.20 m   desvio médio    2.2 mm   pico    9.3 mm
atraso 0.25 s  L=0.40 m   desvio médio    3.2 mm   pico    5.5 mm
atraso 0.25 s  L=0.80 m   desvio médio   48.5 mm   pico   70.5 mm
```

Olhar longe demais corta a curva. Olhar perto demais parece ótimo no papel, até aparecer um atraso de verdade: com $L = 5$ cm o robô costura de um lado para o outro. O meio-termo depende do atraso do **seu** robô.

Mexa no $L$ e no atraso:

<cena-3d nome="perseguir-a-curva"></cena-3d>

Qual dos dois usar? Pure pursuit só precisa do desenho do caminho; a lei dos três erros precisa saber onde estar em cada instante, e em troca cumpre horário.

### A lei de Stanley, para quem tem volante

Num carro, quem aponta é a roda da frente. A lei de **Stanley**, do carro de mesmo nome que venceu o DARPA Grand Challenge de 2005, olha para o **eixo da frente** e soma duas correções no ângulo do volante:

$$
\delta=e_\psi+\operatorname{atan}\frac{k\,e}{v}
$$

$e_\psi$ é a diferença entre o rumo do caminho e o do carro. $e$ é a distância lateral do eixo da frente até o caminho, positiva quando o caminho está à esquerda. A primeira parte deixa o carro paralelo; a segunda aponta para o caminho. O $k$ está em 1/s.

**À mão:** carro paralelo ao caminho, 0,2 m à direita dele, a 0,4 m/s, com $k=2$: $\delta=\operatorname{atan}(2\times0{,}2/0{,}4)=45°$. A 4 m/s, o mesmo erro pede só 5,7°. Rápido, o carro vira pouco. Faz sentido.

```python
import numpy as np
h, v, eixos = 0.01, 0.4, 0.2                    # s, m/s, m entre os eixos
s = np.arange(0, 6, 0.005)
caminho = np.c_[s, 0.5*np.sin(1.5*s)]
rumo = np.arctan(0.75*np.cos(1.5*s))            # direção do caminho em cada ponto

def stanley(k, atraso=0.0, T=14):
    x, y, psi, volante = 0.0, -0.3, 0.0, 0.0    # (x, y) é o eixo da FRENTE
    perto, desvios = 0, []
    for _ in range(round(T/h)):
        dist = np.hypot(*(caminho[perto:perto+200] - [x, y]).T)
        perto += np.argmin(dist)
        dx, dy = caminho[perto] - [x, y]
        lado = -np.sin(rumo[perto])*dx + np.cos(rumo[perto])*dy       # caminho à esquerda: positivo
        pedido = np.clip(rumo[perto] - psi + np.arctan2(k*lado, v), -0.6, 0.6)
        volante += h*(pedido - volante)/atraso if atraso else pedido - volante
        x += h*v*np.cos(psi + volante); y += h*v*np.sin(psi + volante)
        psi += h*v/eixos*np.sin(volante)
        desvios.append(dist.min())
    return np.array(desvios)

for atraso in (0.0, 0.25):
    for k in (0.5, 2, 8):
        d = 1000*stanley(k, atraso)[400:]
        print(f"atraso {atraso:.2f} s  k={k:<3} 1/s   desvio médio {d.mean():5.1f} mm   pico {d.max():5.1f} mm")
```

```text
atraso 0.00 s  k=0.5 1/s   desvio médio   7.7 mm   pico  34.9 mm
atraso 0.00 s  k=2   1/s   desvio médio   1.5 mm   pico   3.1 mm
atraso 0.00 s  k=8   1/s   desvio médio   1.4 mm   pico   3.1 mm
atraso 0.25 s  k=0.5 1/s   desvio médio  14.0 mm   pico  25.8 mm
atraso 0.25 s  k=2   1/s   desvio médio   3.6 mm   pico   5.5 mm
atraso 0.25 s  k=8   1/s   desvio médio   1.9 mm   pico   6.0 mm
```

O volante está limitado a ±0,6 rad, uns 34°. O caminho é a mesma senoide de antes, mas não compare milímetro com milímetro: aqui quem segue é o eixo da frente de um carrinho de 20 cm, e lá era o centro de uma base diferencial.

Com $v$ perto de zero, a divisão explode e o volante bate de um lado para o outro por qualquer ruído. O remédio é somar uma constante pequena no denominador.

## Como o R180 faz

O robô R180, que se equilibra em duas rodas, mistura as duas ideias. O avanço usa $v_d\cos e_\psi + k_x e_x$, com $k_x = 4$ s⁻¹. Para o lado, ele inclina o rumo pedido na direção de um ponto a $L = 4$ cm: $\delta = \operatorname{atan2}(e_y, L)$, limitado a 0,35 rad e reduzido quando a velocidade cai abaixo de 0,035 m/s.

Na simulação em MuJoCo, numa semicircunferência de 22 cm de raio, o erro final caiu de 44,4 mm (só velocidade e rumo) para 0,88 mm (com posição), com pico de 7,96 mm. A pose vinha direto do simulador, sem sensor no meio. Os detalhes e os vídeos estão em [Girar e seguir um caminho](/r180/giro-e-trajetoria/).

## Onde isso falha: o piso liso

Tudo aqui supõe que a pose está certa. E se ela vier dos encoders, com as rodas patinando?

Você já viu esse filme em [Odometria e o erro que se acumula](/robos-moveis/odometria/). Vale rever agora, com o seguidor de caminho na cabeça. Cada motor recebe no máximo 12 V e o torque é proporcional à corrente, com 0,12 N·m/A. Os encoders dão 2048 pulsos por volta, lidos a 100 Hz, com física a cada 1 ms. As rodas têm 8 cm de raio e pedem 5 e 8 rad/s, partindo do repouso. A única diferença entre os dois ensaios é o atrito do chão.

**Antes de rodar**, responda: um encoder com mais pulsos resolveria o piso liso?

![Trajetória no MuJoCo e trajetória estimada pelos encoders, que se separam no piso liso](/midia/experimento-4.png)

[Movimento.mp4](/midia/movimento.mp4) · Avance até **00:45** para ver a cena.

Para repetir, extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip), entre na pasta que contém **veiculos.py** e **contatos.py** e use o ambiente de [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

```python
from veiculos import diferencial
import numpy as np
for mu in (.85, .08):
    a = diferencial(mu)
    e = np.linalg.norm(a[:, 1:3] - a[:, 3:5], axis=1)
    print(mu, e[-1], e.max())
```

Com MuJoCo 3.3.7:

```text
0.85 0.023867029321018148 0.023885971138809303
0.08 0.3166086544354876 0.393294669200093
```

![À esquerda, posição real e posição dos encoders no piso liso. À direita, erro no tempo com atrito 0,85 e 0,08.](/midia/ensaio-1.png)

O erro da odometria foi de 2,4 cm no piso bom e 32 cm no piso liso. Mais pulsos não ajudam: o encoder mede a roda com capricho, mas quem patinou foi o contato. Repare também que o pico (39 cm) é maior que o final. O controlador deste capítulo, alimentado por essa pose, seguiria com perfeição o caminho errado. O remédio é juntar outro sensor, como em [Projeto · Robô localizado por EKF](/estimacao/ekf/).

## Treino rápido

1. Erros de 0,6 m em x e 0,8 m em y. Qual a distância até o alvo?
2. O robô olha para +y e o alvo está em +x dele. O alvo está à esquerda ou à direita?
3. ky = 1. Qual kψ dá amortecimento 1?
4. Pure pursuit com ponto a 0,5 m, 0,1 m para o lado. Qual a curvatura?
5. Rumo pedido de −179° e atual de 179°. Quanto falta girar?

<details>

<summary>Respostas do treino</summary>

1. 1 m.
2. À direita: o erro lateral é negativo.
3. 2 m⁻¹.
4. 2 × 0,1/0,25 = 0,8 m⁻¹, ou raio de 1,25 m.
5. 2°.

</details>

## Exercícios

**1.** Na largada do primeiro programa, calcule à mão os três erros e o comando $(v, \omega)$.

<details>

<summary>Resposta 1</summary>

Robô em (0; −0,3), rumo 0; alvo na origem, rumo 0. Então $e_x = 0$, $e_y = 0{,}3$ m, $e_\psi = 0$. O comando é $v = 0{,}4$ m/s e $\omega = 0{,}4 + 0{,}4 \times 4 \times 0{,}3 = 0{,}88$ rad/s. O robô vira mais do que o círculo pede, para entrar nele.

</details>

**2.** Você quer voltar ao caminho em distâncias menores e escolhe $k_y = 9$. Qual $k_\psi$ mantém $\zeta = 1$? Teste no programa.

<details>

<summary>Resposta 2</summary>

$k_\psi = 2\sqrt 9 = 6$ m⁻¹. A escala passa de 0,5 m para 0,33 m. Chame `seguir(True, ky=9, kpsi=6)`. Num robô real, o limite de giro e o atraso dizem quando parar de aumentar.

</details>

**3.** O alvo parou ($v_r = 0$, $\omega_r = 0$) com o robô 10 cm para o lado. O que a lei faz?

<details>

<summary>Resposta 3</summary>

Nada para o lado: a correção de giro está multiplicada por $v_r$, que é zero, e $e_x = 0$. Faz sentido físico, porque uma base diferencial parada não anda de lado. É preciso planejar uma manobra, por exemplo recuar e entrar de novo. Uma base Mecanum resolveria direto; veja [Rodas Mecanum](/robos-moveis/mecanum/).

</details>

**4.** Com a roda 5% gasta, qual $k_x$ deixa o erro final em 7 mm? Que risco vem junto?

<details>

<summary>Resposta 4</summary>

O pedido extra continua 0,021 m/s, então $k_x = 0{,}021/0{,}007 = 3$ s⁻¹. O risco é brigar com a malha de velocidade: se ela demora meio segundo para responder, corrigir na escala de 0,33 s gera vaivém. A malha de fora deve ser mais lenta que a de dentro.

</details>

**5.** (Desafio) Defina $V = \tfrac12(e_x^2 + e_y^2) + (1 - \cos e_\psi)/k_y$. Mostre que, com a lei deste capítulo, $V$ nunca cresce.

<details>

<summary>Resposta 5</summary>

Derivando, $\dot V = e_x\dot e_x + e_y\dot e_y + \operatorname{sen}(e_\psi)\,\dot e_\psi/k_y$. Os termos $\omega e_x e_y$ se cancelam. Com $v_r\cos e_\psi - v = -k_x e_x$ e $\omega_r - \omega = -v_r(k_y e_y + k_\psi\operatorname{sen} e_\psi)$, os termos $v_r e_y\operatorname{sen} e_\psi$ também se cancelam.

Sobra $\dot V = -k_x\,e_x^2 - (v_r k_\psi/k_y)\operatorname{sen}^2 e_\psi$. Com $v_r > 0$, os dois termos são negativos ou zero, então $V$ não sobe.

Uma função assim, que só desce, é uma função de Lyapunov: ver [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/). A conta supõe que o robô obedece na hora e sem limite.

</details>

**Próximo:** [5.5 · Amostragem, filtros e atraso](/controle/amostragem-e-atraso/)
