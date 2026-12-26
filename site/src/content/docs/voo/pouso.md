---
title: "V16 · Decolagem, aproximação e pouso"
description: "Parado na cabeceira da pista, o avião tem um profundor que não faz nada: sem ar passando, ele é só uma chapa. Dois minutos depois, o freio é que não faz nada, porque…"
---

Parado na cabeceira da pista, o avião tem um profundor que não faz nada: sem ar passando, ele é só uma chapa. Dois minutos depois, o freio é que não faz nada, porque as rodas estão a cem metros do chão.

Nenhum controlador serve para a missão inteira. A pergunta deste capítulo é: **quando trocar de controlador, e como saber que a hora chegou?**

**Antes de começar:** [V8 · Aerodinâmica da asa fixa](/voo/asa-aerodinamica/), para sustentação e arrasto; [V13 · Piloto automático](/voo/asa-piloto/), para as malhas; e [V15 · Projeto · Piloto automático no JSBSim](/voo/projeto-asa-fixa/), para o simulador.

:::caution

Este é um exercício de simulação. Velocidades, alturas e limiares foram escolhidos para o exemplo. Nada aqui é procedimento para voar um avião de verdade.

:::

## A que velocidade a asa carrega o peso?

A sustentação é $L=\tfrac12\rho V^2SC_L$. Iguale ao peso e isole a velocidade:

$$
V_\star=\sqrt{\frac{2mg}{\rho SC_L}}
$$

$\rho$ é a densidade do ar em kg/m³, $S$ a área da asa em m² e $C_L$ um número sem unidade que cresce com o **ângulo de ataque**, o ângulo entre a asa e o vento que chega.

**Na mão:** 1000 kg, 16,2 m² e $C_L=1{,}17$ dão $\sqrt{19620/23{,}2}=29$ m/s, uns 105 km/h.

```python
import numpy as np

G, RHO = 9.81, 1.225
MASSA, AREA = 1000, 16.2            # kg, m² (ordem de grandeza de um avião leve)

def coeficientes(ataque):
    cl = 0.3 + 5.0 * ataque
    return cl, 0.03 + 0.055 * cl**2

for ataque_graus in (0, 5, 10):
    cl, _ = coeficientes(np.radians(ataque_graus))
    print(f"{ataque_graus:2} graus   CL {cl:.2f}   sustenta o peso a {np.sqrt(2 * MASSA * G / (RHO * AREA * cl)):.1f} m/s")
```

```text
 0 graus   CL 0.30   sustenta o peso a 57.4 m/s
 5 graus   CL 0.74   sustenta o peso a 36.6 m/s
10 graus   CL 1.17   sustenta o peso a 29.0 m/s
```

É por isso que o piloto levanta o nariz na corrida: com o nariz baixo, a pista acabaria antes. Enquanto há contato, o chão segura o que a asa ainda não segura:

$$
m\dot V\simeq T-D-\mu_rN,\qquad N\simeq\max(0,\;mg-L)
$$

$T$ é a tração, $D$ o arrasto e $\mu_r$ o coeficiente de rolamento.

## Subir gasta energia

Lembra do dinheiro dividido entre altura e velocidade, em [Aviões: navegação](/voo/navegacao-de-avioes/)? Aqui ele paga a subida. Apontar o nariz para cima não garante nada. Com $\gamma$ sendo o ângulo da **trajetória**, a segunda lei ao longo do caminho é $m\dot V=T-D-mg\sin\gamma$. Multiplique por $V$ e lembre que $\dot H=V\sin\gamma$:

$$
\frac{d}{dt}\left(gH+\frac{V^2}{2}\right)=\frac{V(T-D)}{m}
$$

Leia assim: a manete enche ou esvazia o tanque de energia. O nariz decide como dividir entre altura e velocidade. Puxe o nariz sem potência e você troca velocidade por altura, até acabar a velocidade.

## Seis fases, seis perguntas

```mermaid
stateDiagram-v2
    [*] --> Corrida
    Corrida --> Rotação: V acima de 29 m/s
    Rotação --> Subida: H acima de 10 m
    Subida --> Aproximação: 45 s
    Aproximação --> Arredondamento: H abaixo de 6 m
    Arredondamento --> Frenagem: rodas no chão
```

| Fase | Nariz | Motor | Freio |
|---|---|---|---|
| Corrida | reto | máximo | não |
| Rotação | 0,135 rad | máximo | não |
| Subida | corrige a razão de subida | máximo | não |
| Aproximação | corrige a razão de descida | segura 34 m/s | não |
| Arredondamento | sobe para amaciar o toque | zero | não |
| Frenagem | reto | zero | sim |

Repare numa armadilha: as rodas estão no chão **também na decolagem**. Se a regra fosse só "rodas no chão, freie", o avião nunca sairia do lugar. O mesmo sensor quer dizer coisas diferentes em fases diferentes. É para isso que existe o estado.

## A missão num modelo pequeno

Antes do simulador completo, um avião-ponto, que só se move na vertical e para a frente. O nariz segue o comando com atraso de 0,6 s.

```python
def trocar(fase, t, V, H, no_chao):
    if fase == "corrida" and V > 29:
        return "rotação"
    if fase == "rotação" and H > 10:
        return "subida"
    if fase == "subida" and t > 45:
        return "aproximação"
    if fase == "aproximação" and H < 6:
        return "arredondamento"
    if fase == "arredondamento" and no_chao:
        return "frenagem"
    return fase

def voar(arredonda=True, h=0.01):
    V, trajetoria, H, x, nariz = 0.1, 0.0, 0.0, 0.0, 0.0
    fase, t, diario, subida = "corrida", 0.0, [], 0.0
    while t < 200 and not (fase == "frenagem" and V < 0.2):
        no_chao = H <= 0
        nova = trocar(fase, t, V, H, no_chao)
        if nova != fase:
            diario.append((nova, t, V, H, subida, x))
            fase = nova
        alvo, motor, freio = 0.0, 1.0, 0.02
        if fase == "rotação":
            alvo = 0.135
        if fase == "subida":
            alvo = np.clip(0.055 + 0.02 * (2 - subida), 0.02, 0.12)
        if fase == "aproximação":
            alvo = np.clip(0.025 + 0.025 * (-1.65 - subida), -0.06, 0.10)
            motor = np.clip(0.28 + 0.09 * (34 - V), 0, 1)
        if fase == "arredondamento":
            alvo = np.clip(0.082 + 0.025 * (-0.45 - subida), 0.02, 0.13) if arredonda else 0.0
            motor = 0.0
        if fase == "frenagem":
            motor, freio = 0.0, 0.25
        nariz += h * (alvo - nariz) / 0.6
        cl, cd = coeficientes(nariz - trajetoria)
        pressao = 0.5 * RHO * V**2 * AREA
        normal = max(0.0, MASSA * G - pressao * cl) if no_chao else 0.0
        V += h * ((2200 * motor - pressao * cd - freio * normal) / MASSA - G * np.sin(trajetoria))
        V = max(V, 0.1)
        trajetoria += h * ((pressao * cl + normal) / MASSA - G * np.cos(trajetoria)) / V
        if no_chao:
            trajetoria = max(trajetoria, 0.0)
        subida = V * np.sin(trajetoria)
        H = max(0.0, H + h * subida)
        x += h * V * np.cos(trajetoria)
        t += h
    diario.append(("parado", t, V, H, subida, x))
    return diario

for nome, t, V, H, subida, x in voar():
    print(f"{t:6.1f} s  {nome:15} {V:5.1f} m/s   altura {H:6.1f} m   vertical {subida:5.2f} m/s   pista {x:5.0f} m")
```

```text
  15.0 s  rotação          29.0 m/s   altura    0.0 m   vertical  0.00 m/s   pista   224 m
  24.4 s  subida           39.4 m/s   altura   10.0 m   vertical  2.58 m/s   pista   549 m
  45.0 s  aproximação      57.6 m/s   altura   48.5 m   vertical  2.56 m/s   pista  1570 m
  80.3 s  arredondamento   36.6 m/s   altura    6.0 m   vertical -1.97 m/s   pista  3145 m
  87.8 s  frenagem         32.3 m/s   altura    0.0 m   vertical -1.04 m/s   pista  3401 m
 102.0 s  parado            0.2 m/s   altura    0.0 m   vertical  0.00 m/s   pista  3643 m
```

Na aproximação, a lei pede descer a 1,65 m/s e o avião chega aos 6 m descendo a 1,97. Falta um integrador: uma malha só proporcional costuma parar antes do alvo, como em [5.2 · PID passo a passo e anti-windup](/controle/pid/).

## O arredondamento vale a pena?

Compare o toque com e sem levantar o nariz nos últimos 6 m:

```python
def ultima_descida(diario):
    for nome, t, V, H, subida, x in diario:
        if nome == "frenagem":
            return subida

com, sem = ultima_descida(voar()), ultima_descida(voar(arredonda=False))
print(f"toque com arredondamento: {com:.2f} m/s")
print(f"toque sem arredondamento: {sem:.2f} m/s")
print(f"energia vertical a absorver: {(sem / com)**2:.1f} vezes maior")
```

```text
toque com arredondamento: -1.04 m/s
toque sem arredondamento: -3.09 m/s
energia vertical a absorver: 8.9 vezes maior
```

A energia cresce com o quadrado da velocidade. Três vezes mais rápido, nove vezes mais trabalho para o trem de pouso.

Pouse dos dois jeitos.

<cena-3d nome="arredondamento-no-pouso"></cena-3d>

## O Cessna no JSBSim

Agora o modelo completo do Cessna 172P, com seis graus de liberdade e trem de pouso com mola. A estrutura é a mesma, e o profundor fecha a malha do nariz com $u_e=2{,}5(\theta-\theta_d)+0{,}65q$, em que $\theta$ é a arfagem, $\theta_d$ o alvo e $q$ a taxa de arfagem. Outra malha segura o rumo e o desvio lateral.

Dois cuidados com o que o simulador chama de altura:

- `h-agl` mede o **centro de massa**. Com o avião parado, dá uns 1,33 m. Esperar zero para detectar o pouso é esperar para sempre. Use `gear/wow`, de *weight on wheels*, peso sobre as rodas.
- O eixo vertical NED aponta para **baixo**: $\dot H=-v_D$. O programa converte pés em metros com 0,3048.

![Cessna sobre a pista, com a trajetória de decolagem e pouso](/midia/t73.png)

*Siga a linha da corrida até a parada. Altura, tamanho do avião e desvio lateral estão ampliados para caber na cena. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: a trajetória no JSBSim](/midia/t73.mp4)

![Altura do Cessna no tempo, com as mudanças de fase marcadas](/midia/p73.png)

*As linhas tracejadas marcam o início da aproximação e o toque. A numeração na imagem é de uma edição anterior.*

[Vídeo 2D: a altura, da partida à parada](/midia/p73.mp4)

Resultado da missão reexecutada:

| Medida | Valor |
|---|---:|
| Altura máxima | 120,15 m |
| Descida mais rápida | 2,82 m/s |
| Velocidade no toque | 32,9 m/s |
| Vertical logo antes do toque | −1,33 m/s |
| Toque até a parada | 391 m |
| Duração | 138 s |

Olhe a amostra **anterior** ao toque. A seguinte já inclui o empurrão do trem e esconde a pancada.

**Rode você:** [Projetos-71-76.zip](/midia/projetos-71-76.zip), arquivo `p73.py`.

## Onde isso falha

A missão é uma linha reta sobre um terreno plano infinito. Não há vento cruzado, obstáculo, falha de motor, comprimento de pista nem **arremetida**, a decisão de desistir do pouso e subir de novo. A troca para a aproximação por relógio, aos 45 s, é frágil: qualquer atraso na subida muda a altura de partida. No modelo pequeno, os coeficientes são ilustrativos, então não compare os números dele com os do Cessna.

## Experimento

Troque a última regra de `trocar` para `if no_chao: return "frenagem"`, sem olhar a fase, e coloque-a em primeiro lugar. O que o avião faz no instante zero? Preveja o diário inteiro antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

O diário tem duas linhas. No instante zero as rodas estão no chão, então ele entra em frenagem: motor zerado, freio puxado. No mesmo instante está parado, com 0 m de pista. O avião cumpriu a regra à risca e nunca saiu do lugar.

</details>

## Treino rápido

1. As rodas estão no chão. O avião deve frear?
2. Por que levantar o nariz na corrida de decolagem?
3. Tocar o chão três vezes mais rápido na vertical dá quanto mais trabalho ao trem de pouso?
4. O simulador diz que a altura é 1,33 m. O avião está voando?
5. Puxou o nariz, sem potência. O que acontece?

<details>

<summary>Respostas do treino</summary>

1. Depende da fase. Na decolagem, não.
2. Com mais ângulo a asa sustenta o peso a uma velocidade menor, e sobra pista.
3. Nove vezes. A energia vai com o quadrado.
4. Talvez não. Essa é a altura do centro de massa com ele parado. Pergunte às rodas.
5. Ele sobe um pouco, pago com velocidade, até a velocidade acabar.

</details>

## Exercícios

**1.** O peso sobe 21%. Quanto sobe $V_\star$?

<details>

<summary>Resposta 1</summary>

A velocidade vai com a raiz do peso: $\sqrt{1{,}21}=1{,}1$, ou 10% a mais.

</details>

**2.** O Cessna toca a 32,91 m/s e para em 391 m. Qual a desaceleração média?

<details>

<summary>Resposta 2</summary>

De $V^2=2ad$: $a=32{,}91^2/(2\times391)=1{,}39$ m/s². É a aceleração constante equivalente, não a força do freio em cada instante.

</details>

**3.** A 2,8 m/s de descida constante, quanto tempo há entre 6 m e o toque, com o centro de massa a 1,33 m?

<details>

<summary>Resposta 3</summary>

$(6-1{,}33)/2{,}8=1{,}67$ s. É todo o tempo que o arredondamento tem para agir. Com o nariz subindo, a descida diminui e o tempo aumenta.

</details>

**4.** Escreva a regra de uma sétima fase, a arremetida. Que condição a dispara e para qual fase ela volta?

<details>

<summary>Resposta 4</summary>

Uma opção: na aproximação ou no arredondamento, ainda sem contato, se o desvio lateral ou a descida passar de um limite, aplique potência máxima e volte para "subida". Defina também um limite de altura e teste a troca em simulação. E a passagem para a aproximação não pode mais depender só do relógio.

</details>

**Próximo:** [V17 · VTOL: transição e voo longitudinal](/voo/vtol/)
