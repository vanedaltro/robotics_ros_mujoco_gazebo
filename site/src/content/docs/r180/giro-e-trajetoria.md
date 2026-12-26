---
title: "7.6 · Girar e seguir um caminho"
description: "Em pé, parado no lugar, andando para a frente e para trás. E só. Se aparecer uma cadeira, o R180 bate nela com uma postura excelente. Falta virar, e virar sem…"
---

Em pé, parado no lugar, andando para a frente e para trás. E só. Se aparecer uma cadeira, o R180 bate nela com uma postura excelente. Falta virar, e virar sem esquecer de se equilibrar.

**Antes de começar:** [Parar de derivar: PI de velocidade](/r180/pi-de-velocidade/), [Referenciais no plano](/robos-moveis/referenciais-no-plano/) e [Base diferencial: duas rodas, uma curva](/robos-moveis/base-diferencial/).

## Uma roda empurra mais que a outra

![Reta, curva e giro no lugar, vistos de cima](/midia/r180-rodas-reta-curva-giro.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Com velocidade v no centro, taxa de giro Ω e distância L = 121 mm entre as rodas, a de fora anda mais e a de dentro anda menos:

$$
v_D=v+\frac{L}{2}\Omega,\qquad v_E=v-\frac{L}{2}\Omega .
$$

**À mão:** a 0,10 m/s girando 0,5 rad/s, a diferença para cada lado é 0,0605 × 0,5 = 0,030 m/s. A direita vai a 130 mm/s e a esquerda a 70 mm/s. O robô vira à esquerda, rumo positivo.

## Quem tem prioridade: virar ou não cair?

Não cair, claro. O PD e o PI pedem um torque comum para as duas rodas, que aqui se chama u (no capítulo anterior, u era a inclinação pedida). O giro entra como diferença Δ:

$$
\tau_E=u-\Delta,\qquad \tau_D=u+\Delta .
$$

A soma não muda, então Δ não atrapalha o equilíbrio. Só que cada motor tem 25 mN·m. Se u já usa 22, sobram 3 para virar, mesmo que a curva peça 10. A gente corta o giro, nunca o equilíbrio.

Para escolher Δ, usamos a receita do PD de novo. A taxa de giro acelera com Ω̇ = G Δ, com G = 7004,7 rad/(s²·N·m) neste robô. Com ω = 16 rad/s e ζ = 0,95, o ganho de rumo é 256/7004,7 = 0,0365 N·m/rad e o de taxa é 2 × 0,95 × 16/7004,7 = 0,00434 N·m·s/rad.

![Uma volta completa no lugar](/midia/r180-giro-360.gif)

_Simulação no MuJoCo. Erro máximo de rumo de 1,56° durante a volta; o eixo terminou a 2,15 mm do início. Leonardo Araujo dos Santos, CC BY 4.0._

## O bug que só aparece depois da curva

Este aqui me derrubou o robô. Para tirar a inclinação da matriz de rotação R (as colunas são frente, esquerda e cima do robô, vistas do mundo), parece natural usar `arctan2(R[0,2], R[2,2])`: quanto o "cima" do robô aponta para x. Funciona lindamente enquanto ele olha para x.

Girou 90°? Agora ele tomba na direção de y, a componente x some e a conta jura que ele está reto. No simulador, caiu em 0,21 s.

![A inclinação é a mesma, mas a conta errada muda com o rumo](/midia/r180-pitch-e-yaw.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

O certo é medir quanto a **frente** do robô aponta para baixo, comparada com o tanto que ela tem na horizontal. Isso não depende de para onde ele olha.

```python
import numpy as np

def matriz_do_robo(yaw, pitch):
    """Colunas: frente, esquerda e cima do robô, vistas do mundo."""
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    giro = np.array([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]])
    tomba = np.array([[cp, 0, sp], [0, 1, 0], [-sp, 0, cp]])
    return giro @ tomba

def alocar(comum, diferencial, limite=0.025):
    comum = np.clip(comum, -limite, limite)          # o equilíbrio é atendido primeiro
    sobra = limite - abs(comum)
    diferencial = np.clip(diferencial, -sobra, sobra)
    return comum - diferencial, comum + diferencial  # esquerda, direita

for yaw in (0, 90, 180):
    R = matriz_do_robo(np.radians(yaw), np.radians(5))
    errado = np.degrees(np.arctan2(R[0, 2], R[2, 2]))
    certo = np.degrees(np.arctan2(-R[2, 0], np.hypot(R[0, 0], R[1, 0])))
    print(f"yaw {yaw:3d}°: conta errada {errado:+5.1f}°, conta certa {certo:+5.1f}°")
for comum, dif in ((0.005, 0.004), (0.022, 0.010)):
    esq, dir_ = alocar(comum, dif)
    print(f"comum {1000 * comum:.0f}, giro {1000 * dif:.0f} mN·m -> esquerda {1000 * esq:.0f}, direita {1000 * dir_:.0f}")
```

Saída:

```text
yaw   0°: conta errada  +5.0°, conta certa  +5.0°
yaw  90°: conta errada  +0.0°, conta certa  +5.0°
yaw 180°: conta errada  -5.0°, conta certa  +5.0°
comum 5, giro 4 mN·m -> esquerda 1, direita 9
comum 22, giro 10 mN·m -> esquerda 19, direita 25
```

A 180° a conta errada é pior ainda: troca o sinal, e as rodas fogem do tombo em vez de correr para baixo dele.

Outra pegadinha do rumo: o sensor pula de +180° para −180°. Numa volta inteira, some os pequenos incrementos em vez de usar a leitura direta. Senão 360° vira "nem saí do lugar".

## Rumo certo, lugar errado

No simulador, pedi uma meia-volta de 22 cm de raio. O rumo final foi perfeito: 180°. E o robô terminou a 44 mm do ponto.

![O rumo está certo e o caminho escorrega para fora](/midia/r180-curva-sem-posicao.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Claro: velocidade e rumo certos **quase** o tempo todo não garantem posição. O robô demora a acelerar, e cada pedacinho atrasado vira distância que ninguém cobra. É o mesmo defeito da deriva, agora em duas dimensões.

## Onde está o alvo, visto do robô?

![O erro medido na frente e ao lado do robô](/midia/r180-erro-no-referencial-do-robo.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

"Faltam 3 cm em x" não ajuda um robô que não olha para x. Ele precisa saber quanto falta **para a frente** e quanto falta **para o lado**. Com dx, dy a distância até o alvo no mundo e ψ o rumo:

$$
e_x=\cos\psi\,dx+\operatorname{sen}\psi\,dy,\qquad
e_y=-\operatorname{sen}\psi\,dx+\cos\psi\,dy .
$$

Cada erro tem um remédio. O índice d quer dizer desejado:

- faltou para a frente: ande um pouco mais rápido, $v=v_d\cos(\psi_d-\psi)+k\,e_x$;
- faltou para o lado: ele não anda de lado, então aponte um pouco para lá, $\psi_{ref}=\psi_d+\arctan(e_y/4\ \text{cm})$, com desvio de no máximo 20°.

![A posição corrige os pedidos de velocidade e de rumo](/midia/r180-malhas-da-trajetoria.png)

_As malhas do capítulo anterior continuam lá dentro. Leonardo Araujo dos Santos, CC BY 4.0._

Este teste deixa o equilíbrio de fora e finge que a velocidade demora 0,2 s para obedecer. Esse atraso é inventado, só para mostrar o efeito.

```python
import numpy as np

RAIO, DURACAO = 0.22, 8.0

def alvo(t):
    """Meia-volta à esquerda com arranque e chegada suaves."""
    u = np.clip(t / DURACAO, 0, 1)
    angulo = np.pi * (10 * u**3 - 15 * u**4 + 6 * u**5)
    taxa = np.pi * (30 * u**2 - 60 * u**3 + 30 * u**4) / DURACAO
    return RAIO * np.sin(angulo), RAIO * (1 - np.cos(angulo)), angulo, RAIO * taxa

def percorrer(usa_posicao, atraso=0.2, dt=0.004):
    x = y = rumo = v = 0.0
    for t in np.arange(0, DURACAO + 6, dt):
        xd, yd, rumo_d, vd = alvo(t)
        dx, dy = xd - x, yd - y
        ex = np.cos(rumo) * dx + np.sin(rumo) * dy       # falta para a frente
        ey = -np.sin(rumo) * dx + np.cos(rumo) * dy      # falta para a esquerda
        pedido, rumo_ref = vd, rumo_d
        if usa_posicao:
            pedido = vd * np.cos(rumo_d - rumo) + 1.5 * ex
            peso = min(1.0, abs(vd) / 0.035)
            rumo_ref += peso * np.clip(np.arctan2(ey, 0.04), -0.35, 0.35)
        v += (pedido - v) * dt / atraso                  # a velocidade demora a obedecer
        rumo += 8.0 * (rumo_ref - rumo) * dt
        x += v * np.cos(rumo) * dt
        y += v * np.sin(rumo) * dt
    return 1000 * np.hypot(x - 0.0, y - 2 * RAIO), np.degrees(rumo)

for usa in (False, True):
    erro, rumo = percorrer(usa)
    print(f"{'com' if usa else 'sem'} posição: chega a {erro:5.1f} mm do ponto, rumo {rumo:.1f}°")
```

Saída:

```text
sem posição: chega a  21.1 mm do ponto, rumo 180.0°
com posição: chega a   2.5 mm do ponto, rumo 180.0°
```

**Mude e preveja:** dobre o atraso para 0,4 s. O erro sem posição dobra? E o com posição?

<details>

<summary>O que aconteceu aqui</summary>

Sem posição, mais que triplica: de 21 para 76 mm. Com posição, vai de 2,5 para 3,3 mm. O atraso que estraga a corrida às cegas quase não aparece quando o robô olha onde está.

</details>

Faça a previsão e confira aqui, com os dois robôs correndo juntos.

<cena-3d nome="r180-meia-volta"></cena-3d>

Na simulação completa em MuJoCo, com equilíbrio e contato, o erro final do arco caiu de 44,4 mm para 0,88 mm:

![O arco com correção de posição](/midia/r180-arco-com-posicao.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Largando 3 cm fora do caminho, ele volta e termina a 0,33 mm, contra 28,4 mm sem a correção:

![O robô começa fora do caminho e volta para ele](/midia/r180-desvio-com-posicao.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Para ir a um ponto qualquer com um rumo qualquer, dá para emendar três trechos: virar para o ponto, andar reto, virar para o rumo final. Num ensaio até (0,45 m; 0,30 m; 90°), o erro foi de 0,043 mm.

## Onde isso falha

Erro de 0,043 mm devia acender uma luz amarela. O robô recebeu a posição exata direto do simulador. Nenhum sensor dele entrega isso. No mundo real ele só tem contagens de roda e uma IMU com ruído, e é aí que a coisa fica interessante.

## Treino rápido

1. Direita a 0,13 m/s e esquerda a 0,07. Para que lado vira?
2. Falta torque para virar e equilibrar. Quem perde?
3. O equilíbrio usa 22 mN·m. Quanto sobra para o giro?
4. Rumo certo garante lugar certo?
5. O alvo está à esquerda. O robô anda de lado até ele?

<details>

<summary>Respostas do treino</summary>

1. Para a esquerda.
2. O giro. O equilíbrio vem primeiro.
3. 3 mN·m em cada roda.
4. Não. Os atrasos viram distância que ninguém cobra.
5. Não. Ele aponta um pouco para lá e segue andando.

</details>

## Exercícios

**1.** O robô deve andar a 0,08 m/s girando −1 rad/s. Qual a velocidade de cada roda? Para que lado vira?

<details>
<summary>Resposta 1</summary>

Direita: 0,08 − 0,0605 = 0,0195 m/s. Esquerda: 0,08 + 0,0605 = 0,1405 m/s. Vira à direita.

</details>

**2.** O rumo é 90° e o alvo está 10 cm adiante em x do mundo. Quanto falta para a frente e para o lado? Onde o robô vê o alvo?

<details>
<summary>Resposta 2</summary>

Para a frente: cos 90° × 10 = 0. Para o lado: −sen 90° × 10 = −10 cm. Como esquerda é positivo, o alvo está 10 cm à direita.

</details>

**3.** O PD pede 24 mN·m e a curva pede Δ = −5 mN·m. O que chega aos motores?

<details>
<summary>Resposta 3</summary>

Sobra 1 mN·m, então Δ vira −1. Esquerda 24 + 1 = 25, direita 24 − 1 = 23 mN·m. O equilíbrio foi atendido por inteiro.

</details>

**4.** O rumo medido é +179° e o desejado é −179°. Qual é o erro que o controle deve usar?

<details>
<summary>Resposta 4</summary>

+2°. A subtração crua dá −358° e faria o robô dar quase uma volta inteira. Traga a diferença para o intervalo de −180° a 180°, por exemplo com `(erro + 180) % 360 - 180`.

</details>

**Próximo:** [Sentir: odometria e EKF na malha](/r180/ekf-embarcado/)
