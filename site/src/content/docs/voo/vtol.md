---
title: "V17 · VTOL: transição e voo longitudinal"
description: "O drone com asas está acelerando para virar avião. A asa começa a sustentar, os rotores aliviam e, de repente, ele sobe. Sobe mais. O piloto automático corta os…"
---

O drone com asas está acelerando para virar avião. A asa começa a sustentar, os rotores aliviam e, de repente, ele sobe. Sobe mais. O piloto automático corta os rotores verticais até zero e ele continua subindo, nove metros acima do pedido, porque ninguém sabe desligar uma asa.

Um **VTOL** decola na vertical e cruza como avião. Aqui a arquitetura é a mais simples: rotores fixos para cima e uma hélice separada para a frente. A gente acha a velocidade em que a asa assume, simula a ida e a volta, e conserta essa subida.

**Antes de começar:** [aerodinâmica da asa](/voo/asa-aerodinamica/), [voo pairado](/voo/controle-do-pairado/) e [simulação de EDOs](/fisica/simulacao-numerica/).

## Quem segura o peso?

Sustentação da asa: $L=\tfrac12\rho V^2SC_L$, com densidade do ar $\rho=1{,}225$ kg/m³, área $S=0{,}55$ m² e coeficiente $C_L=0{,}7$. O avião tem 2 kg, ou 19,62 N. Os rotores pagam a diferença.

```python
import numpy as np

PESO = 2.0 * 9.81                      # N
RHO, AREA, CL = 1.225, 0.55, 0.7       # kg/m³, m², sem unidade

def asa(velocidade, cl=CL):
    return min(0.5 * RHO * velocidade**2 * AREA * cl, PESO)

for v in (0, 3, 6, 9, 9.13, 12):
    print(f"{v:5.2f} m/s: asa {asa(v):5.2f} N, rotores {PESO - asa(v):5.2f} N")
print("a asa segura tudo a", np.sqrt(2 * PESO / (RHO * AREA * CL)).round(2), "m/s")
```

```
 0.00 m/s: asa  0.00 N, rotores 19.62 N
 3.00 m/s: asa  2.12 N, rotores 17.50 N
 6.00 m/s: asa  8.49 N, rotores 11.13 N
 9.00 m/s: asa 19.10 N, rotores  0.52 N
 9.13 m/s: asa 19.62 N, rotores  0.00 N
12.00 m/s: asa 19.62 N, rotores  0.00 N
a asa segura tudo a 9.12 m/s
```

Como a sustentação cresce com o quadrado, metade da velocidade dá só um quarto da força. Acima de 9,12 m/s, a conta supõe que alguém reduz o $C_L$ para a asa não passar do peso. Guarde esse "alguém": é ele que vai falhar daqui a pouco.

E 9,12 m/s não é uma velocidade segura de transição. É só onde a conta fecha, sem folga para rajada, estol ou motor cansado.

![Repartição da sustentação entre asa e rotores.](/midia/t58.png)

[Vídeo 3D · Repartição da sustentação](/midia/t58.mp4)

![Verde representa a asa. Laranja representa a parcela vertical dos rotores.](/midia/p58.png)

[Vídeo 2D · A asa assume a sustentação](/midia/p58.mp4) · bloco 58 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

## Um modelo só para o voo inteiro

Nada de trocar de modelo no meio do caminho: o corpo é o mesmo, e o estado não reinicia quando o controlador muda de ideia. Vamos olhar o avião de lado, com $X$ para a frente e $h$ para cima. O estado tem oito números: posições $X,h$, velocidades $v,w$, arfagem $\theta$ (nariz para cima é positivo) e sua taxa $q$, e as forças que os rotores ($T$) e a hélice ($P$) estão produzindo de fato.

Os motores demoram: $\dot T=(T_d-T)/0{,}12$ e $\dot P=(P_d-P)/0{,}20$.

**O que a asa sente.** Só o vento relativo importa. Com vento horizontal $V_w$, a direção do voo no ar é $\gamma$, e o **ângulo de ataque** é quanto o nariz está acima dela:

$$
\gamma=\text{atan2}\big(w,\,v-V_w\big),\qquad \alpha=\theta-\gamma
$$

$$
Q=\tfrac12\rho S\,V_{ar}^2,\quad C_L=\text{limita}(0{,}25+4{,}8\alpha,\,-0{,}8,\,1{,}15),\quad L=QC_L,\quad D=Q(0{,}045+0{,}065C_L^2)
$$

Aqui $Q$ já tem a área dentro, então é uma força. O programa usa um piso de 0,15 m/s no ângulo para não dividir por quase zero na partida.

**As forças.** Sustentação perpendicular ao vento relativo, arrasto contra ele, $T$ e $P$ presos ao corpo:

$$
\begin{aligned}
m\dot v&=P\cos\theta-T\,\text{sen}\,\theta-L\,\text{sen}\,\gamma-D\cos\gamma\\
m\dot w&=P\,\text{sen}\,\theta+T\cos\theta+L\cos\gamma-D\,\text{sen}\,\gamma-mg
\end{aligned}
$$

Repare em $-T\,\text{sen}\,\theta$: nariz para cima faz os rotores frearem o avião.

## O controlador faz as contas de trás para a frente

Escolha as acelerações que você quer: $a_x=\dot v_r+1{,}4(v_r-v)$ para seguir a velocidade e $a_h=4(10-h)-3w$ para ficar a 10 m. O par 4 e 3 dá frequência de 2 rad/s e amortecimento de 0,75.

Multiplique pela massa, some o peso e **desconte o que a asa já está fazendo**. O que falta é com os motores. Como a falta está nos eixos do mundo e os motores no corpo, gire:

$$
\begin{bmatrix}P_d\\T_d\end{bmatrix}=
\begin{bmatrix}\cos\theta&\text{sen}\,\theta\\-\text{sen}\,\theta&\cos\theta\end{bmatrix}
\begin{bmatrix}\text{falta}_x\\\text{falta}_z\end{bmatrix}
$$

Com limites de 0 a 32 N para $T$ e de −6 a 12 N para $P$. Rotor vertical não puxa para baixo, e frear supõe uma hélice reversível.

### O erro dos nove metros

Na primeira versão, o nariz apontava para a direção do voo mais o ângulo de ataque de equilíbrio: $\theta_d=\theta_0+\gamma$. Parece perfeito. Agora siga a história: o avião sobe um pouquinho, $\gamma$ cresce, o nariz acompanha, o ataque não diminui, a asa continua sustentando demais, e ele sobe mais. Os rotores já estão em zero. Não sobrou ninguém para empurrar para baixo.

A correção tem duas partes. O nariz acompanha só 45% da subida, para que o ataque caia sozinho quando o avião sobe. E o erro de altura passa a mexer no nariz, porque em cruzeiro **quem controla a altura é a asa**:

$$
\theta_d=\theta_0+0{,}45\,\sigma_6\,\gamma+\sigma_{10}\left[0{,}025(10-h)-0{,}035w\right]
$$

Os $\sigma_i$ valem velocidade dividida por $i$, entre 0 e 1: ligam cada parcela aos poucos, conforme a asa ganha força.

```python
import numpy as np
from scipy.integrate import solve_ivp

M, G, IY = 2.0, 9.81, 0.32             # kg, m/s², kg·m²

def referencia(t):
    """Velocidade pedida: 0 a 13 m/s entre 3 e 15 s, de volta a 0 entre 23 e 37 s."""
    a = np.clip((t - 3) / 12, 0, 1)
    b = np.clip((t - 23) / 14, 0, 1)
    v = 13 * (a * a * (3 - 2 * a) - b * b * (3 - 2 * b))
    dv = 78 * (a * (1 - a) / 12 - b * (1 - b) / 14)
    return v, dv

def vtol(vento, arfagem_ingenua=False):
    def derivada(t, x):
        X, h, v, w, theta, q, T, P = x
        v_ref, dv_ref = referencia(t)
        # 1. O ar que a asa sente
        va = v - vento * np.sin(np.pi * np.clip((t - 16) / 5, 0, 1)) ** 2
        subida = np.arctan2(w, max(0.15, va))              # ângulo da trajetória
        ataque = theta - subida
        Q = 0.5 * 1.225 * 0.55 * (va**2 + w**2)
        CL = np.clip(0.25 + 4.8 * ataque, -0.8, 1.15)
        L, D = Q * CL, Q * (0.045 + 0.065 * CL**2)
        # 2. Para onde apontar o nariz
        base = np.clip((M * G / max(Q, 1) - 0.25) / 4.8, -0.05, 0.09) * np.clip(va / 8, 0, 1)
        if arfagem_ingenua:
            theta_ref = base + subida * np.clip(va / 6, 0, 1)
        else:
            correcao = 0.025 * (10 - h) - 0.035 * w
            theta_ref = np.clip(base + 0.45 * subida * np.clip(va / 6, 0, 1)
                                + np.clip(va / 10, 0, 1) * correcao, -0.15, 0.17)
        momento = np.clip(10 * (theta_ref - theta) - 3 * q, -1.8, 1.8)
        # 3. Força que falta depois de descontar a asa, girada para o corpo
        fx = -L * np.sin(subida) - D * np.cos(subida)
        fz = L * np.cos(subida) - D * np.sin(subida)
        falta_x = M * (dv_ref + 1.4 * (v_ref - v)) - fx
        falta_z = M * (G + 4 * (10 - h) - 3 * w) - fz
        s, c = np.sin(theta), np.cos(theta)
        T_ref = np.clip(c * falta_z - s * falta_x, 0, 32)
        P_ref = np.clip(c * falta_x + s * falta_z, -6, 12)
        return [v, w, (P * c - T * s + fx) / M, (P * s + T * c + fz) / M - G,
                q, momento / IY, (T_ref - T) / 0.12, (P_ref - P) / 0.20]
    return derivada

inicio = [0, 10, 0, 0, 0, 0, M * G, 0]
for ingenua in (False, True):
    x = solve_ivp(vtol(1.0, ingenua), (0, 42), inicio, max_step=0.025, rtol=1e-6, atol=1e-8).y
    print(f"arfagem ingênua: {ingenua!s:5}  altura {x[1].min():.2f} a {x[1].max():.2f} m, "
          f"avanço {x[0, -1]:.0f} m, rotores no mínimo {x[6].min():.2f} N")
```

```
arfagem ingênua: False  altura 9.91 a 10.23 m, avanço 273 m, rotores no mínimo 0.00 N
arfagem ingênua: True   altura 9.25 a 18.88 m, avanço 257 m, rotores no mínimo 0.00 N
```

Uma linha de diferença: de quase 9 metros de erro para 23 centímetros. Nos dois casos os rotores chegam a zero. Na versão boa isso não importa, porque a asa assumiu também o **controle**, e não só o peso.

Veja quem segura o peso em cada momento, com o nariz corrigido e com o ingênuo.

<cena-3d nome="transicao-do-vtol"></cena-3d>

![Altura ampliada. As barras mostram a sustentação da asa e a força dos rotores.](/midia/t70.png)

[Vídeo 3D · Da sustentação dos rotores à asa e de volta](/midia/t70.mp4)

![Sustentação da asa em verde e tração dos rotores verticais em laranja.](/midia/p70.png)

[Vídeo 2D · Da sustentação dos rotores à asa e de volta](/midia/p70.mp4) · versão original em `p70.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro.

**Experimento.** Suba o vento para 4 m/s. A rajada empurra por trás e a asa perde sustentação. A altura cai ou sobe primeiro?

<details>

<summary>O que aconteceu aqui</summary>

Cai primeiro, mas quase nada: desce a 9,98 m, uns 5 cm abaixo do voo com vento de 1 m/s. Os rotores, que estavam em zero, acordam e ajudam com até 2 N. Quando a rajada passa, a asa recupera o ar de uma vez e o avião sobe a 10,21 m. O susto maior veio na saída da rajada.

</details>

## Os comandos mudam de mão

A baixa velocidade, as superfícies de controle da asa quase não têm ar para trabalhar. Em cruzeiro, elas mandam e os rotores estão parados. No meio, os dois ajudam. Para repartir um pedido de força e momento $\Delta f$ entre atuadores com limites, resolve-se

$$
\min_{\Delta u}\ \lVert W(J_u\Delta u-\Delta f)\rVert^2+\rho_u\lVert\Delta u\rVert^2,\qquad u_{\min}\le u+\Delta u\le u_{\max}
$$

$J_u$ diz quanto cada atuador consegue mudar cada força, e muda com a velocidade. Vale limitar também o quanto cada atuador anda por ciclo.

Dois cuidados. Ganhos bons em 0, 6 e 12 m/s não garantem nada **entre** esses pontos: simule a passagem, nos dois sentidos. E se houver troca de modo, use limiares diferentes para ir e para voltar. Senão o avião fica trocando de ideia bem na fronteira.

## Onde isso falha

O modelo ignora o ar dos rotores batendo na asa e o estol de verdade; a sustentação só para de crescer. O momento de arfagem também vem de graça, sem dizer que atuador o produz. O próximo capítulo cobra essa conta e acrescenta curva, rolagem e motores individuais.

## Treino rápido

1. Na metade da velocidade em que a asa segura tudo, quanto ela segura?
2. Os rotores estão em zero e o avião continua subindo. Quem está empurrando?
3. Em cruzeiro, quem controla a altura?
4. Nariz para cima com os rotores ligados: o avião acelera ou freia?
5. Por que usar limiares diferentes para ir e para voltar entre os modos?

<details>

<summary>Respostas do treino</summary>

1. Um quarto do peso.
2. A asa. Para parar, é preciso abaixar o nariz.
3. A asa, pelo ângulo do nariz.
4. Freia. Parte da força dos rotores aponta para trás.
5. Para o avião não ficar trocando de modo bem na fronteira.

</details>

## Exercícios

**1.** A 6 m/s, quanto os rotores seguram? E se o coeficiente da asa cair pela metade?

<details>

<summary>Resposta 1</summary>

A asa dá 8,49 N e os rotores 11,13 N. Com metade do coeficiente, 4,24 N e 15,38 N.

</details>

**2.** Que ângulo de ataque sustenta os 2 kg a 13 m/s?

<details>

<summary>Resposta 2</summary>

Q = 0,5 × 1,225 × 0,55 × 169 ≈ 56,9 N. C_L = 19,62/56,9 = 0,345. O ataque é (0,345 − 0,25)/4,8 ≈ 0,0197 rad, ou 1,1°.

</details>

**3.** Em voo nivelado a asa faz 22 N e você quer aceleração vertical nula. O que o controlador pede aos rotores, e o que acontece?

<details>

<summary>Resposta 3</summary>

Pede 19,62 − 22 = −2,38 N e recebe zero. O avião acelera para cima a 1,19 m/s² até alguém baixar o nariz.

</details>

**4.** No código, troque 0,45 por 0,8. Preveja se a altura máxima fica mais perto de 10,2 ou de 18,9 m.

<details>

<summary>Resposta 4</summary>

Perto do valor bom: a máxima vai a 10,29 m. A correção por erro de altura continua ativa e puxa o nariz para baixo. Para voltar ao desastre é preciso tirar as duas coisas.

</details>

**Próximo:** [V18 · Projeto · VTOL que faz curva: monte o avião](/voo/projeto-vtol/)
