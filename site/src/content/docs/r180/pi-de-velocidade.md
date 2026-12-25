---
title: "7.5 · Parar de derivar: PI de velocidade"
description: "O R180 ficou em pé e foi embora. Um metro em 30 segundos, com a postura impecável de quem não deve nada a ninguém. O PD cuida do tombo e não sabe que o robô está…"
---

O R180 ficou em pé e foi embora. Um metro em 30 segundos, com a postura impecável de quem não deve nada a ninguém. O PD cuida do tombo e não sabe que o robô está andando. Como a gente pede para ele parar?

**Antes de começar:** [Ficar em pé: PD de pitch](/r180/pd-de-pitch/), [PID passo a passo e anti-windup](/controle/pid/) e [Números complexos, Laplace e função de transferência](/fisica/laplace/).

## Como se freia uma vassoura?

Você está correndo com a vassoura equilibrada e quer parar. Se travar a mão, a vassoura segue em frente e cai. O truque é adiantar a mão um pouquinho, deixar a vassoura tombar **para trás** e só então desacelerar.

![Para frear, o corpo precisa ficar inclinado para trás](/midia/r180-inclinar-para-frear.png)

_Inclinação exagerada no desenho. Leonardo Araujo dos Santos, CC BY 4.0._

Então velocidade se controla com inclinação. E inclinação a gente já sabe controlar! Basta uma malha de fora que diga ao PD qual inclinação buscar:

![Uma malha de velocidade por fora, uma de pitch por dentro](/midia/r180-cascata-pi-pd.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Isso se chama **cascata**. A malha de fora olha a velocidade 50 vezes por segundo e escolhe um desvio u, de no máximo 3°. A de dentro persegue esse desvio 250 vezes por segundo. O PD vira τ = Kp(φ − u) + Kd φ̇.

## Quanto acelera cada grau de inclinação?

Precisamos ligar u à aceleração v̇. O modelo do capítulo anterior, resolvido para as duas acelerações, é

$$
\dot v=p\varphi+q\tau,\qquad \ddot\varphi=c\varphi-d\tau,
$$

com p = −25,58, q = 952,1, c = 349,13 e d = 10216. Suponha que o PD já fez o serviço dele e o corpo está parado numa inclinação. Três passos:

1. Corpo sem girar: 0 = cφ − dτ, logo τ = cφ/d.
2. Pelo PD, τ = Kp(φ − u). Igualando, φ = dKp u/(dKp − c).
3. Coloque τ em v̇: v̇ = (p + qc/d) φ.

Juntando 2 e 3:

$$
\dot v=G_v\,u,\qquad G_v=\frac{(pd+qc)K_p}{dK_p-c}=8{,}835\ \text{m/s}^2\text{ por rad}.
$$

Cada meio grau pedido rende 8,835 × 0,00873 = 0,077 m/s². No simulador 3D mediram-se 0,0777. Bom demais para uma conta de três linhas.

## Por que não basta o P?

Com u = Kv × (velocidade pedida − velocidade medida), o robô freia. Mas ele para **onde estiver**: velocidade zero, erro zero, assunto encerrado. No simulador 3D, solto a −3°, estacionou a 13 mm do início (o modelo plano do código abaixo dá 14 mm).

O I soma o erro de velocidade ao longo do tempo. Só que somar velocidade é o mesmo que medir distância! Com pedido zero, a integral de (0 − v) é justamente quanto o robô se afastou, com sinal trocado. O I lembra que ficou devendo 13 mm e vai buscar.

Para achar os ganhos, chame de e a velocidade pedida menos v e derive duas vezes, com pedido constante. Como ė = −Gv u e u̇ = Kv ė + Ki e:

$$
\ddot e+G_vK_v\,\dot e+G_vK_i\,e=0
\;\Rightarrow\;
K_v=\frac{2\zeta\omega}{G_v},\quad K_i=\frac{\omega^2}{G_v}.
$$

Com ω = 1 rad/s e ζ = 0,9: Kv = 1,8/8,835 = 0,2037 rad·s/m e Ki = 1/8,835 = 0,1132 rad/m. É 36 vezes mais lenta que a malha de dentro. Já explico por que tanto cuidado.

```python
import numpy as np

m, M, r, l, I, b, g = 0.29332, 0.02268, 0.03, 0.081759, 4.70073e-4, 1e-5, 9.81
matriz = np.array([[m + 1.5 * M, m * l], [m * l, I + m * l**2]])
p, c = np.linalg.solve(matriz, [0, m * g * l])
q, menos_d = np.linalg.solve(matriz, [2 / r, -2])
d = -menos_d
Kp, Kd = 0.161032, 0.0059905

Gv = (p * d + q * c) * Kp / (d * Kp - c)
print(f"p = {p:.2f}  q = {q:.1f}  Gv = {Gv:.3f} m/s² por rad")
print(f"zero no lado direito: {np.sqrt(c + p * d / q):.2f} rad/s")

def ganhos_pi(w_malha, zeta=0.9):
    return 2 * zeta * w_malha / Gv, w_malha**2 / Gv

def simular(Kv, Ki, phi_inicial=0.0, alvo=lambda t: 0.0, duracao=30.0):
    x = v = w = soma = referencia = torque = 0.0
    phi = np.radians(phi_inicial)                   # inclinação em relação ao equilíbrio
    trajeto = []
    for k in range(round(duracao * 1000)):
        if k % 20 == 0:                                      # velocidade a 50 Hz
            erro = alvo(k / 1000) - v
            nova_soma = soma + Ki * erro * 0.020
            pedido = Kv * erro + nova_soma
            if abs(pedido) < np.radians(3) or pedido * erro < 0:
                soma = nova_soma                             # anti-windup
            referencia = np.clip(Kv * erro + soma, -np.radians(3), np.radians(3))
        if k % 4 == 0:                                       # pitch a 250 Hz
            torque = np.clip(Kp * (phi - referencia) + Kd * w, -0.025, 0.025)
        T = 2 * (torque - b * (v / r - w))
        acopla = m * l * np.cos(phi)
        A = np.array([[m + 1.5 * M, acopla], [acopla, I + m * l**2]])
        a, alfa = np.linalg.solve(A, [T / r + m * l * np.sin(phi) * w**2, m * g * l * np.sin(phi) - T])
        v, w = v + a * 0.001, w + alfa * 0.001
        x, phi = x + v * 0.001, phi + w * 0.001
        trajeto.append(x)
        if abs(phi) > np.radians(35):
            break
    return 1000 * np.array(trajeto)

Kv, Ki = ganhos_pi(1.0)
print(f"Kv = {Kv:.4f} rad·s/m   Ki = {Ki:.4f} rad/m")
print(f"só o PD:      eixo em {simular(0, 0, -4.376)[-1]:8.1f} mm")
print(f"P + PD:       eixo em {simular(Kv, 0, -4.376)[-1]:8.1f} mm")
print(f"PI + PD:      eixo em {simular(Kv, Ki, -4.376)[-1]:8.1f} mm")
ida = simular(Kv, Ki, alvo=lambda t: 0.15, duracao=5)
print(f"pedi 0,15 m/s para a frente: o eixo recua {-ida.min():.1f} mm aos {ida.argmin() + 1} ms")
for w_malha in (0.6, 1.0, 2.0):
    fim = simular(*ganhos_pi(w_malha), -4.376, duracao=10)[-2000:]
    print(f"malha de {w_malha} rad/s: balanço de {fim.max() - fim.min():6.2f} mm nos 2 s finais")
```

Saída:

```text
p = -25.58  q = 952.1  Gv = 8.835 m/s² por rad
zero no lado direito: 8.64 rad/s
Kv = 0.2037 rad·s/m   Ki = 0.1132 rad/m
só o PD:      eixo em   -984.9 mm
P + PD:       eixo em    -14.1 mm
PI + PD:      eixo em     -0.3 mm
pedi 0,15 m/s para a frente: o eixo recua 4.1 mm aos 90 ms
malha de 0.6 rad/s: balanço de   0.65 mm nos 2 s finais
malha de 1.0 rad/s: balanço de   0.01 mm nos 2 s finais
malha de 2.0 rad/s: balanço de  10.97 mm nos 2 s finais
```

De um metro para menos de um milímetro. No simulador 3D, o deslocamento máximo entre 2 s e 32 s caiu de 1014 mm para 5,7 mm.

![Os dois partem de −3°; só o da direita sabe que está andando](/midia/r180-pd-contra-pi.gif)

_À esquerda, só o PD. À direita, PI e PD. Leonardo Araujo dos Santos, CC BY 4.0._

Empurre o robô com as duas malhas ligadas. Ele foge, freia e volta para o lugar.

<cena-3d nome="r180-equilibrio"></cena-3d>

Repare no `if` do anti-windup. Quando o pedido já bateu nos 3°, ele para de somar erro. Sem isso, uma saturação longa acumula uma dívida enorme, que o robô paga depois passando do ponto. Mas esse esquecimento tem preço, e o exercício 4 mostra qual é.

## E agora ele anda

Com a malha de velocidade, andar é pedir um número diferente de zero.

![O robô avança, para, volta e para](/midia/r180-manobra-ida-e-re.gif)

_Simulação 3D. Pedidos de +0,15 m/s, zero, −0,15 m/s e zero. Leonardo Araujo dos Santos, CC BY 4.0._

Não foi perfeito, e vale dizer: a velocidade passou do pedido, com pico de 0,233 m/s, e depois da ré ele levou 6 s para ficar abaixo de 1 mm/s. Pedir a velocidade em rampa, em vez de degrau, ajuda.

## Por que ele dá ré antes de avançar?

Pedi para ir para a frente e ele recuou 4 mm. Não é defeito do código. Para acelerar, o corpo precisa inclinar para a frente, e o único jeito de inclinar é puxar as rodas para trás.

<cena-3d nome="r180-recua-e-avanca"></cena-3d>

![Pedido para a frente, primeiro movimento para trás](/midia/r180-recua-primeiro.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Na linguagem de Laplace isso aparece como um **zero do lado direito**. De φ̈ = cφ − dτ vem φ = −dτ/(s² − c). Colocando em sV = pφ + qτ:

$$
sV=\frac{q s^2-(qc+pd)}{s^2-c}\,\tau .
$$

O numerador zera em s² = c + pd/q = 74,7, ou seja, s = +8,64 rad/s. Um polo do lado direito a gente move com realimentação. Um zero, não. Ele fica lá e limita a pressa da malha: quanto mais rápido você cobra, mais ele responde para o lado errado, e o controle se assusta com a própria reação.

![Três rapidezes para a malha de velocidade](/midia/r180-malha-rapida-demais.png)

_Malhas de 0,6, 1 e 2 rad/s no simulador 3D. A mais rápida não assenta. Leonardo Araujo dos Santos, CC BY 4.0._

Com o zero no caminho, o limite calculado para a malha externa ficou perto de 1,85 rad/s, e a de 2 rad/s balança mesmo. Guarde isso: no capítulo de comparação, um PID apressado vai cair em lombada, e essa é a principal suspeita.

## E se o motor não obedecer em torque?

Até aqui mandamos torque. O motor de verdade recebe **tensão**, e quanto mais rápido gira, menos torque sobra. Com as estimativas do R180, em cada roda, com Ω o giro da roda em rad/s:

$$
\tau = 0{,}01406\,V-0{,}00137\,\Omega .
$$

Invertendo, para 25 mN·m a 0,2 m/s (6,67 rad/s): V = (0,025 + 0,00914)/0,01406 = 2,43 V.

![Sem compensar o freio do motor, o robô acaba caindo](/midia/r180-motor-em-tensao.gif)

_À esquerda, 0% de compensação. À direita, 100%. Leonardo Araujo dos Santos, CC BY 4.0._

Esquecendo o segundo termo, o robô simulado cai em cerca de 7 s. Compensando metade, já fica em pé. A história completa está em [Eletricidade e motor de corrente contínua](/fisica/eletricidade-e-motor/).

## Onde isso falha

A integral mede distância só enquanto a velocidade está certa e o robô anda em linha reta. Roda patinando, partida em outro ponto ou uma curva, e "voltar ao começo" perde o sentido. E falta um detalhe: as duas rodas recebem o mesmo torque. Este robô não sabe virar.

## Treino rápido

1. Qual malha é a mais rápida, a do pitch ou a da velocidade?
2. O que a malha de fora entrega para a de dentro?
3. Somar o erro de velocidade ao longo do tempo é medir o quê?
4. Você pede para avançar e ele recua. É defeito?
5. Um zero do lado direito some com mais ganho?

<details>

<summary>Respostas do treino</summary>

1. A do pitch, que fica dentro.
2. A inclinação desejada, de no máximo 3°.
3. A distância que ficou faltando.
4. Não. Ele precisa inclinar para a frente antes.
5. Não. Ele limita a pressa da malha.

</details>

## Exercícios

**1.** Quanto o robô acelera se a malha externa pedir 2° sustentados?

<details>
<summary>Resposta 1</summary>

2° = 0,0349 rad. 8,835 × 0,0349 = 0,308 m/s².

</details>

**2.** Calcule Kv e Ki para ω = 2 rad/s e ζ = 0,9. Por que não usar?

<details>
<summary>Resposta 2</summary>

Kv = 3,6/8,835 = 0,407 e Ki = 4/8,835 = 0,453. O modelo que gerou a fórmula ignora o zero em 8,64 rad/s. A 2 rad/s a malha passa do limite de cerca de 1,85 e fica balançando.

</details>

**3.** Que tensão dá 10 mN·m com o robô a 0,30 m/s?

<details>
<summary>Resposta 3</summary>

A roda gira a 0,30/0,030 = 10 rad/s. V = (0,010 + 0,0137)/0,01406 = 1,69 V. Mais da metade só para vencer o freio do próprio motor.

</details>

**4.** Tire o anti-windup (sempre faça `soma = nova_soma`) e solte com −12° em `phi_inicial`. Onde o robô estaciona com e sem ele?

<details>
<summary>Resposta 4</summary>

Surpresa: aqui **sem** o anti-windup fica melhor. Ele termina a 0,5 mm do início, e com o anti-windup termina a 22 mm. Enquanto o pedido estava preso em 3°, o robô continuou andando e a soma congelada não contou esse trecho. Como a soma é a memória de quanto ele se afastou, congelar é esquecer parte do caminho. O anti-windup protege de saturações longas; não é de graça.

</details>

**Próximo:** [Girar e seguir um caminho](/r180/giro-e-trajetoria/)
