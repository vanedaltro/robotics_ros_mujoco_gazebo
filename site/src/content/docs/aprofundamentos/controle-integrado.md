---
title: "X9 · Tração, frenagem e direção integradas"
description: "No meio de uma curva molhada, você acelera. O carro responde com menos entusiasmo do que devia, ou pior, a traseira começa a sair. O pneu já estava ocupado fazendo a…"
---

No meio de uma curva molhada, você acelera. O carro responde com menos entusiasmo do que devia, ou pior, a traseira começa a sair. O pneu já estava ocupado fazendo a curva, e você pediu outra coisa a ele.

Volante e pedal gastam o **mesmo** atrito. Este capítulo junta as duas malhas e responde: **quem tem prioridade quando não dá para atender os dois?**

**Antes de começar:** [3.7 · Pneus e dinâmica lateral](/robos-moveis/pneus/), [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/), de onde vem o carro, e [5.2 · PID passo a passo e anti-windup](/controle/pid/).

## O orçamento de atrito

O carro tem 1200 kg, eixo da frente a $a=1{,}1$ m do centro de massa e o de trás a $b=1{,}4$ m. Parado, o equilíbrio de forças e momentos divide o peso assim:

$$
N_f=\frac{b\,mg}{a+b},\qquad N_r=\frac{a\,mg}{a+b}
$$

Cada eixo aguenta, no máximo, $\mu N$ de força **em qualquer direção**. É um círculo: se a curva gasta $F_r$ de lado, sobra para acelerar ou frear

$$
|F_x|\le\sqrt{(\mu N_r)^2-F_r^2}
$$

**Na mão:** $N_r=11772\times1{,}1/2{,}5=5180$ N. Com $\mu=0{,}72$, o orçamento é 3729 N. Gastou 3000 N de lado? Sobram $\sqrt{3729^2-3000^2}=2215$ N. Não 729! A conta é de Pitágoras, não de subtração: é o círculo de atrito de [Pneus](/robos-moveis/pneus/), agora por eixo.

```python
import numpy as np

G = 9.81
MASSA, INERCIA, A, B = 1200.0, 1800.0, 1.1, 1.4      # kg, kg m², m, m
RAIO = 32.0                                          # raio da curva, m
CARGA_FRENTE = MASSA * G * B / (A + B)
CARGA_TRAS = MASSA * G * A / (A + B)

def sobra(atrito, lateral):
    return np.sqrt(max(0.0, (atrito * CARGA_TRAS)**2 - lateral**2))

print(f"carga no eixo de trás: {CARGA_TRAS:.2f} N")
for lateral in (0, 1500, 3000, 3700):
    print(f"lateral {lateral:4} N   sobra para acelerar {sobra(0.72, lateral):6.1f} N")
```

```text
carga no eixo de trás: 5179.68 N
lateral    0 N   sobra para acelerar 3729.4 N
lateral 1500 N   sobra para acelerar 3414.4 N
lateral 3000 N   sobra para acelerar 2215.4 N
lateral 3700 N   sobra para acelerar  467.1 N
```

No começo, a curva sai quase de graça. Perto do limite, cada newton de lado custa caro.

## As equações do carro

$u$ é a velocidade para a frente, $v$ a lateral, $r$ a taxa de guinada e $\delta$ o ângulo do volante na roda. Como os eixos giram junto com o carro, a aceleração ganha dois termos extras:

$$
a_x=\dot u-rv,\qquad a_y=\dot v+ru
$$

A força lateral da frente, $F_f$, é perpendicular à **roda**, que está virada. Um pedaço dela, $F_f\sin\delta$, freia o carro. Com arrasto $0{,}4u^2$:

$$
m\dot u=F_x-F_f\sin\delta-0{,}4u^2+mrv
$$

$$
m\dot v=F_f\cos\delta+F_r-mru,\qquad I_z\dot r=aF_f\cos\delta-bF_r
$$

Para saber onde o carro está na pista de raio $R$, use o arco percorrido $s$, o desvio lateral $e$, positivo para dentro, e o erro de rumo $\psi$:

$$
\dot s=\frac{u\cos\psi-v\sin\psi}{1-e/R},\qquad\dot e=u\sin\psi+v\cos\psi,\qquad\dot\psi=r-\frac{\dot s}{R}
$$

![Carro seguindo uma pista circular](/midia/t72.png)

*A pista tem 32 m de raio. Compare a direção do carro com a tangente da pista. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: o carro no arco](/midia/t72.mp4)

## Três decisões de projeto

**1. A curva vem primeiro.** O pneu de trás usa o que precisa de lado. O motor fica com a sobra. Perder aceleração atrasa; perder a curva tira você da pista.

**2. Peça menos antes de precisar cortar.** Para virar no raio $R$, o carro precisa de $u^2/R$ de aceleração lateral, e o piso dá até $\mu g$. Reserve parte para correções e limite o pedido de velocidade:

$$
u_d=\min\left(8+5\sin^2\frac{\pi t}{16},\;\sqrt{0{,}62\,\mu gR}\right)
$$

Os 0,62 são uma escolha deste ensaio. **Na mão:** $\sqrt{0{,}62\times0{,}72\times9{,}81\times32}=11{,}84$ m/s.

**3. Se cortou, avise o integrador.** O controle de velocidade é um PI, com antecipação do arrasto e da força do volante. Com $\varepsilon=u_d-u$ e integral $j$:

$$
F_c=m(1{,}8\varepsilon+0{,}8j)+F_f\sin\delta+0{,}4u^2,\qquad\dot j=\varepsilon+\frac{F_x-F_c}{0{,}8m}
$$

O último termo só existe quando o pedido $F_c$ não coube. Ele esvazia o integrador, com constante de tempo de 1 s.

## O carro inteiro

```python
def rodar(atrito=0.72, limitar_pedido=True, h=0.002):
    s, erro, rumo, u, v, r, volante, soma_lat, soma_vel = 0, 0.5, 0, 8.0, 0, 0, 0, 0, 0
    registro = []
    for k in range(8000):
        t = k * h
        pedido = 8 + 5 * np.sin(np.pi * t / 16)**2
        if limitar_pedido:
            pedido = min(pedido, np.sqrt(0.62 * atrito * G * RAIO))
        # direção: antecipa a curva e corrige os erros
        alvo = np.arctan((A + B) / RAIO) - 0.055 * soma_lat - 0.18 * erro
        alvo += -1.25 * rumo - 0.10 * (r - u / RAIO)
        alvo = np.clip(alvo, -0.4, 0.4)
        # pneus: a lateral usa o atrito primeiro
        max_f, max_t = atrito * CARGA_FRENTE, atrito * CARGA_TRAS
        frente = np.clip(60000 * (volante - np.arctan2(v + A * r, u)), -max_f, max_f)
        tras = np.clip(-65000 * np.arctan2(v - B * r, u), -max_t, max_t)
        # velocidade: PI, com o que sobrou do atrito
        falta = pedido - u
        quer = MASSA * (1.8 * falta + 0.8 * soma_vel) + frente * np.sin(volante) + 0.4 * u**2
        tracao = np.clip(quer, -sobra(atrito, tras), sobra(atrito, tras))
        registro.append([t, u, pedido, erro, np.hypot(tracao, tras) / max_t, quer - tracao])
        # movimento
        avanco = (u * np.cos(rumo) - v * np.sin(rumo)) / (1 - erro / RAIO)
        d_u = (tracao - frente * np.sin(volante) - 0.4 * u**2) / MASSA + r * v
        d_v = (frente * np.cos(volante) + tras) / MASSA - u * r
        d_r = (A * frente * np.cos(volante) - B * tras) / INERCIA
        d_erro = u * np.sin(rumo) + v * np.cos(rumo)
        soma_lat += h * erro
        soma_vel += h * (falta + (tracao - quer) / (0.8 * MASSA))
        s, erro, rumo = s + h * avanco, erro + h * d_erro, rumo + h * (r - avanco / RAIO)
        volante += h * np.clip((alvo - volante) / 0.12, -0.8, 0.8)
        u, v, r = u + h * d_u, v + h * d_v, r + h * d_r
    return np.array(registro)

d = rodar()
print(f"pedido máximo {d[:, 2].max():.2f} m/s   velocidade máxima {d[:, 1].max():.2f} m/s")
print(f"uso do atrito atrás: até {100 * d[:, 4].max():.1f}%")
print(f"erro lateral: começa em {d[0, 3]:.2f} m, termina em {d[-1, 3]:.3f} m")
```

```text
pedido máximo 11.84 m/s   velocidade máxima 12.16 m/s
uso do atrito atrás: até 71.8%
erro lateral: começa em 0.50 m, termina em 0.095 m
```

O carro parte 0,50 m fora da linha, de propósito, e volta. O volante tem servo com atraso de 0,12 s e no máximo 0,8 rad/s. Note que a velocidade passou um pouco do pedido: limitar o **pedido** não limita o **carro**.

![Velocidade do carro e referência limitada, em 16 segundos](/midia/p72.png)

*Velocidade em verde, pedido em dourado. O topo achatado do dourado é o limite de atrito. A numeração na imagem é de uma edição anterior.*

[Vídeo 2D: velocidade e referência](/midia/p72.mp4)

## E no molhado?

O ensaio acima nunca precisou cortar o motor. Baixe o atrito e compare com um motorista que ignora o limite:

```python
for atrito in (0.72, 0.45, 0.30):
    for limitar in (True, False):
        d = rodar(atrito, limitar)
        nome = "pedido limitado" if limitar else "pedido livre   "
        depois = d[d[:, 0] > 4]
        print(f"atrito {atrito:.2f}  {nome}  pede {d[:, 2].max():5.2f} m/s  chega a {d[:, 1].max():5.2f} m/s   "
              f"desvio após 4 s {abs(depois[:, 3]).max():.2f} m   tração negada {np.abs(d[:, 5]).max():5.0f} N")
```

```text
atrito 0.72  pedido limitado  pede 11.84 m/s  chega a 12.16 m/s   desvio após 4 s 0.12 m   tração negada     0 N
atrito 0.72  pedido livre     pede 13.00 m/s  chega a 13.27 m/s   desvio após 4 s 0.13 m   tração negada     0 N
atrito 0.45  pedido limitado  pede  9.36 m/s  chega a  9.52 m/s   desvio após 4 s 0.04 m   tração negada     0 N
atrito 0.45  pedido livre     pede 13.00 m/s  chega a 11.86 m/s   desvio após 4 s 0.10 m   tração negada  1636 N
atrito 0.30  pedido limitado  pede  7.64 m/s  chega a  8.00 m/s   desvio após 4 s 0.01 m   tração negada     0 N
atrito 0.30  pedido livre     pede 13.00 m/s  chega a  9.69 m/s   desvio após 4 s 0.05 m   tração negada  3756 N
```

Seria de esperar que o carro saísse da pista no último caso. Não saiu. A prioridade da curva se defendeu sozinha: quanto mais o carro acelera, mais a curva gasta, menos sobra para acelerar, e a velocidade empaca em 9,69 m/s. Ainda assim, limitar o pedido é melhor: o carro não trabalha encostado no limite, onde qualquer poça decide por você.

A seta no centro é o pneu de trás gastando o orçamento. Troque quem recebe primeiro e veja o que a prioridade estava segurando.

<cena-3d nome="curva-e-pedal"></cena-3d>

**Pacote:** [Projetos-71-76.zip](/midia/projetos-71-76.zip), arquivo `p72.py`, com o mesmo modelo.

## Onde isso falha

- **O modelo sabe o $\mu$.** O carro real não sabe, e descobre tarde.
- **A carga não se transfere.** Ao frear, o peso vai para a frente e o eixo de trás perde orçamento justamente na hora ruim.
- **O pneu é simples.** Força lateral linear com corte. Um pneu real acopla os dois escorregamentos, e a força pode **cair** depois do pico. O resultado tranquilo da tabela depende disso.
- **Só há tração e freio atrás**, e o código supõe que o carro anda sempre para a frente.

## Experimento

Inverta a prioridade: calcule `tracao` primeiro, limitada por `max_t`, e dê a `tras` só a sobra. Rode com atrito 0,30 e pedido livre. O desvio lateral cresce quanto? Preveja se a frente ou a traseira escapa.

<details>

<summary>O que aconteceu aqui</summary>

A traseira. O motor gasta o atrito do eixo de trás e não sobra para a curva. Aos 5,1 s o carro já está 2 m fora da linha, e daí em diante ele roda. O desvio de 0,05 m vira dezenas de metros.

Com atrito 0,72, ou com o pedido limitado, nada muda: o orçamento dava para os dois. **Prioridade só aparece quando falta.** É por isso que esse erro passa no teste em piso seco.

</details>

## Treino rápido

1. O eixo aguenta 5000 N e a curva usa 3000 N. Quanto sobra para frear?
2. Por que a curva tem prioridade sobre o motor?
3. O piso molhou e o atrito caiu à metade. A velocidade máxima na curva cai à metade?
4. O motor pediu mais do que cabia. Por que avisar o integrador?
5. Você freia forte. O eixo de trás ganha ou perde orçamento?

<details>

<summary>Respostas do treino</summary>

1. 4000 N, por Pitágoras.
2. Acelerar menos atrasa. Perder a curva tira o carro da pista.
3. Não. Ela vai com a raiz: cai para 71%.
4. Para ele não acumular um pedido impossível e estourar depois.
5. Perde: o peso vai para a frente. Este modelo não conta isso.

</details>

## Exercícios

**1.** Com $\mu=0{,}72$ e 2000 N laterais no eixo de trás, quanto sobra para frear?

<details>

<summary>Resposta 1</summary>

$\sqrt{3729^2-2000^2}\approx3148$ N. Mais da metade do orçamento foi para a curva, e a frenagem perdeu só 16%.

</details>

**2.** O controle pede 4000 N, mas só 2500 N cabem. Quanto isso acrescenta a $\dot j$?

<details>

<summary>Resposta 2</summary>

$(2500-4000)/(0{,}8\times1200)=-1{,}56$. Mesmo faltando 1 m/s de velocidade, o integrador **esvazia**: $1-1{,}56=-0{,}56$.

</details>

**3.** Por que a velocidade passou de 11,84 para 12,16 m/s, se o pedido parou em 11,84?

<details>

<summary>Resposta 3</summary>

O pedido parou de crescer de repente, mas o integrador ainda guardava aceleração. A velocidade leva um tempo para responder. Para um limite de verdade, use uma restrição que olhe para a frente, como em [5.13 · MPC: planejar, agir, replanejar](/controle/mpc/).

</details>

**4.** Qual a maior velocidade teórica na curva de 32 m com $\mu=0{,}30$? Compare com os 9,69 m/s da tabela.

<details>

<summary>Resposta 4</summary>

$\sqrt{0{,}30\times9{,}81\times32}=9{,}70$ m/s. O carro parou de acelerar praticamente no limite físico da curva.

</details>

**Próximo:** [X10 · Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/)
