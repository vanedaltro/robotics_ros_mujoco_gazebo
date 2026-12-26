---
title: "5.6 · Resposta em frequência e margens"
description: "Empurre um balanço no ritmo certo e ele vai alto. Empurre rápido demais e ele mal treme. O balanço é o mesmo; o que mudou foi a frequência do empurrão."
---

Empurre um balanço no ritmo certo e ele vai alto. Empurre rápido demais e ele mal treme. O balanço é o mesmo; o que mudou foi a frequência do empurrão.

Todo robô é um pouco assim. E a pergunta que interessa para quem fecha uma malha é: existe algum ritmo em que a correção chega tão atrasada que, em vez de frear, empurra a favor? Existe. Neste capítulo a gente mede a que distância você está dele.

**Antes de começar:** [números complexos e função de transferência](/fisica/laplace/), [PID](/controle/pid/) e [atraso](/controle/amostragem-e-atraso/).

## Entra seno, sai seno

Mande uma senoide para um sistema linear estável e espere o começo passar. Sai uma senoide **da mesma frequência**. Só duas coisas mudam: o tamanho (o **ganho**) e o atraso (a **fase**).

Para achar os dois, troque $s$ por $j\omega$ na função de transferência, onde $\omega$ é a frequência em rad/s e $j$ é a unidade imaginária. O módulo do número complexo é o ganho; o ângulo é a fase.

Pegue um motor de primeira ordem, $G(s)=1/(\tau s+1)$, com $\tau=0{,}5$ s. Em $\omega=2$ rad/s:

$$
G(2j)=\frac{1}{1+j},\qquad |G|=\frac{1}{\sqrt{1^2+1^2}}\approx0{,}707,\qquad \text{fase}=-\arctan(1)=-45^\circ
$$

Pediu uma oscilação de 1 rad/s de amplitude, saiu 0,707, atrasada um oitavo de volta.

```python
import numpy as np

tau = 0.5                              # s
for w in (0.2, 2.0, 20.0):             # rad/s
    G = 1 / (1j * w * tau + 1)
    ganho = abs(G)
    fase = np.degrees(np.angle(G))
    print(f"{w:5.1f} rad/s  ganho {ganho:.3f} ({20*np.log10(ganho):6.1f} dB)  fase {fase:6.1f} graus")
```

```
  0.2 rad/s  ganho 0.995 (  -0.0 dB)  fase   -5.7 graus
  2.0 rad/s  ganho 0.707 (  -3.0 dB)  fase  -45.0 graus
 20.0 rad/s  ganho 0.100 ( -20.0 dB)  fase  -84.3 graus
```

Lento, o motor obedece. Rápido, ele mal se mexe e ainda responde quase um quarto de volta depois.

Suba a frequência e veja o motor desistir:

<cena-3d nome="motor-e-senoide"></cena-3d>

O **decibel** é só uma escala logarítmica: $20\log_{10}$ do ganho. Ganho 1 vale 0 dB, ganho 10 vale 20 dB, ganho 0,1 vale −20 dB. A vantagem é que multiplicar ganhos vira somar decibéis. O par de gráficos ganho em dB e fase em graus, contra a frequência em escala logarítmica, é o **diagrama de Bode**.

## Quando a correção vira empurrão

Corte a malha num ponto e olhe a volta completa: controlador vezes planta, $L(s)=C(s)G(s)$. Esse produto é o **ganho de malha**. Com realimentação negativa, a malha fechada é $L/(1+L)$.

O perigo está no denominador. Se em alguma frequência $L(j\omega)=-1$, então $1+L=0$ e a divisão explode. Traduzindo: −1 é ganho 1 com fase de −180°. A correção volta do mesmo tamanho e invertida. Inverter o que já era negativo dá positivo, e a malha passa a se alimentar sozinha, como microfone na frente da caixa de som.

A **margem de fase** mede a folga até lá. Ache a frequência $\omega_c$ em que $|L|=1$ e veja quanto falta para −180°:

$$
\phi_m=180^\circ+\text{fase de }L(j\omega_c)
$$

Existe também a **margem de ganho**: quanto dá para multiplicar o ganho até tocar em −1 na frequência em que a fase já é −180°.

### Atraso come margem

Um atraso de $t_a$ segundos não muda o tamanho do seno, só a fase, em $-\omega t_a$ radianos. Se a margem é $\phi_m$ (em radianos) no cruzamento $\omega_c$, o maior atraso que a malha aguenta é

$$
t_{a,\max}=\frac{\phi_m}{\omega_c}
$$

Essa é a conta mais útil do capítulo. Vamos usá-la num PID de verdade: planta $1/(s+1)^2$, ganhos $K_p=4$, $K_i=3$, $K_d=1{,}2$ e derivada filtrada com 0,05 s.

```python
import numpy as np

def malha_aberta(w):
    s = 1j * w
    controlador = 4 + 3 / s + 1.2 * s / (1 + 0.05 * s)
    planta = 1 / (s + 1) ** 2
    return controlador * planta

w = np.logspace(-2, 2, 200_001)        # rad/s
L = malha_aberta(w)
fase = np.degrees(np.unwrap(np.angle(L)))
i = np.argmin(abs(abs(L) - 1))         # onde o ganho cruza 1
margem = 180 + fase[i]
atraso_maximo = np.radians(margem) / w[i]

print(f"cruzamento: {w[i]:.3f} rad/s")
print(f"margem de fase: {margem:.1f} graus")
print(f"margem de atraso: {atraso_maximo:.3f} s")
```

```
cruzamento: 1.794 rad/s
margem de fase: 64.6 graus
margem de atraso: 0.628 s
```

![Diagrama de Bode da malha. Em cima, o ganho cruza 0 dB em 1,79 rad/s. Embaixo, a curva azul ainda está 64,6° acima de −180°; a laranja, com 0,6 s de atraso, quase encosta.](/midia/margem-de-fase-e-atraso.png)

### Não acredite: simule

A fórmula diz que a malha morre perto de 0,63 s de atraso. Será? Vamos simular o mesmo PID no tempo, com uma fila entre o cálculo e a planta.

```python
import numpy as np

def simular(atraso, h=0.001, duracao=40):
    pos = vel = integral = medida_filtrada_vel = 0.0
    fila = [0.0] * round(atraso / h)
    historico = []
    for _ in range(round(duracao / h)):
        erro = 1 - pos
        integral += erro * h
        medida_filtrada_vel += h / 0.05 * (vel - medida_filtrada_vel)
        fila.append(4 * erro + 3 * integral - 1.2 * medida_filtrada_vel)
        u = fila.pop(0)
        vel += h * (u - 2 * vel - pos)
        pos += h * vel
        historico.append(pos)
    return np.array(historico)

for atraso in (0.0, 0.3, 0.6, 0.7):
    pos = simular(atraso)
    fim = pos[-10000:]
    print(f"atraso {atraso:.1f} s  pico {pos.max():.2f}  erro no fim {abs(fim - 1).max():.2f}")
```

```
atraso 0.0 s  pico 1.21  erro no fim 0.00
atraso 0.3 s  pico 1.49  erro no fim 0.00
atraso 0.6 s  pico 2.18  erro no fim 0.32
atraso 0.7 s  pico 39.07  erro no fim 38.07
```

Com 0,6 s a malha ainda sobrevive, mas passa 30 segundos balançando e o pico é mais que o dobro do pedido. Com 0,7 s, explode. A conta de duas linhas acertou o lugar da explosão. E repare que o desempenho piorou bem antes: **estável não quer dizer bom**.

**Experimento.** Dobre os três ganhos. A frequência de cruzamento sobe. Antes de rodar, preveja o que acontece com a margem de atraso.

<details>

<summary>O que aconteceu aqui</summary>

A margem de atraso encolhe. O sistema aguentava 0,6 s e estourava em 0,7 s. Com os ganhos dobrados, ele aguenta 0,35 s, já balançando, e estoura em 0,4 s.

Controle mais rápido tem menos paciência com atraso.

</details>

### O desenho de Nyquist

Se em vez de dois gráficos você desenhar $L(j\omega)$ no plano complexo, sai uma curva só, o **diagrama de Nyquist**. O vilão fica visível: é o ponto −1. A margem de fase é o ângulo que falta girar para a curva bater nele.

![Trecho do diagrama de Nyquist para frequências positivas. O marcador laranja é o ganho unitário. A numeração na imagem é de uma edição anterior.](/midia/d21.png)

O critério completo conta voltas em torno de −1 e exige cuidado com o integrador, que tem polo em $s=0$. Aqui usamos o desenho só para enxergar a distância.

A margem vale para a malha linear. Quando o motor satura, o integrador guarda rancor e o pico cresce por outro motivo. Nesta mesma planta, com comando limitado a ±1,5, o pico foi de 1,01 com proteção do integrador e de 1,35 sem ela. O assunto está em [PID passo a passo e anti-windup](/controle/pid/).

![Resposta com o integrador protegido, em verde, e livre, em laranja. A numeração na imagem é de uma edição anterior.](/midia/d20.png)

[Vídeo · PID, saturação e frequência, a partir de 00:00](/midia/hd-03-controle.mp4)

## Até onde dá para aumentar o ganho?

Outro jeito de achar o limite é acompanhar os polos da malha fechada enquanto o ganho cresce. Esse caminho no plano complexo se chama **lugar das raízes**.

Tome $L=K/[s(s+1)(s+2)]$. Os polos fechados resolvem $1+L=0$, isto é

$$
s^3+3s^2+2s+K=0
$$

Na fronteira, um par de polos está em cima do eixo imaginário. Substitua $s=j\omega$ e separe:

$$
\text{real: }K-3\omega^2=0,\qquad \text{imaginária: }\omega(2-\omega^2)=0
$$

Daí $\omega=\sqrt2$ e $K=6$. Então a malha é estável para $0<K<6$.

```python
import numpy as np

for K in (1, 6, 7):
    polos = np.roots([1, 3, 2, K])
    print(K, np.round(polos, 3))
```

```
1 [-2.325+0.j    -0.338+0.562j -0.338-0.562j]
6 [-3.+0.j     0.+1.414j  0.-1.414j]
7 [-3.087+0.j     0.043+1.505j  0.043-1.505j]
```

Com $K=6$ a parte real zera e a oscilação de √2 rad/s nunca morre. Com 7 ela cresce.

Existe um atalho sem calcular raízes, o **teste de Routh**. Para $s^3+as^2+bs+c$, a malha é estável quando $a>0$, $c>0$ e $ab>c$. Aqui, $3\cdot2>K$ dá os mesmos 6.

## Você não ganha nos dois lados

Duas funções resumem o que a malha faz:

$$
S=\frac{1}{1+L},\qquad T=\frac{L}{1+L},\qquad S+T=1
$$

$S$, a **sensibilidade**, diz quanto de uma perturbação sobra no erro. $T$ diz quanto da referência, e também do ruído do sensor, chega à saída. A soma é sempre 1. Zerar o erro e ignorar o ruído na mesma frequência é impossível. O que se faz é dividir o trabalho: $S$ pequena em baixa frequência, onde estão as tarefas, e $T$ pequena em alta, onde está o ruído.

```python
import numpy as np

w = np.array([0.0, 2.0, 20.0])         # rad/s
L = 4 / (1j * w + 1)
S = 1 / (1 + L)
T = L / (1 + L)
print("|S|:", abs(S).round(3))
print("|T|:", abs(T).round(3))
print("S+T:", (S + T).round(3))
```

```
|S|: [0.2   0.415 0.971]
|T|: [0.8   0.743 0.194]
S+T: [1.+0.j 1.+0.j 1.-0.j]
```

Olhe a segunda coluna: 0,415 + 0,743 dá mais que 1. Não é erro. A soma vale para os números complexos, com ângulo e tudo, não para os módulos.

![Verde mostra |S| e laranja mostra |T|.](/midia/p19.png)

[Vídeo 2D · Erro e transmissão de ruído](/midia/p19.mp4) · os dados estão no bloco 19 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

Usar essas curvas para garantir estabilidade com modelo errado é o assunto de [Incerteza e controle robusto](/aprofundamentos/controle-robusto/).

## Onde isso falha

Tudo aqui supõe sistema linear. O R180 a 2° de inclinação cabe nessa hipótese. A 40°, com o motor saturado, não cabe. E a margem de fase sozinha pode enganar quando a curva passa perto de −1 longe do cruzamento; olhe o desenho inteiro.

## Treino rápido

1. Ganho 10. Quantos decibéis?
2. Entra uma senoide de 3 Hz em um sistema linear. Que frequência sai?
3. Margem de 1 rad no cruzamento de 10 rad/s. Qual o maior atraso?
4. Fase de −120° no cruzamento. Qual a margem?
5. S vale 0,1 em uma frequência baixa. Quanto da perturbação sobra?

<details>

<summary>Respostas do treino</summary>

1. 20 dB.
2. 3 Hz. Só mudam o tamanho e o atraso.
3. 0,1 s.
4. 60°.
5. 10%.

</details>

## Exercícios

**1.** Converta para ganho: 40 dB, −6 dB e 0 dB.

<details>

<summary>Resposta 1</summary>

40 dB = 10² = 100. −6 dB = 10^(−0,3) ≈ 0,50. 0 dB = 1.

</details>

**2.** Uma malha cruza ganho 1 em 20 rad/s com fase de −130°. Quanto atraso ela aguenta?

<details>

<summary>Resposta 2</summary>

Margem de 50° = 0,873 rad. O atraso é 0,873/20 ≈ 44 ms.

</details>

**3.** Um amigo dobrou a velocidade da malha (cruzamento em 40 rad/s) e manteve os 50° de margem. O atraso tolerado mudou?

<details>

<summary>Resposta 3</summary>

Caiu pela metade, para cerca de 22 ms. Malha rápida cobra sensor e computador rápidos.

</details>

**4.** Para L = K/[s(s+1)(s+2)], os polos 0 e −1 andam um ao encontro do outro quando K cresce. Onde se encontram?

<details>

<summary>Resposta 4</summary>

No trecho real, K = −s(s+1)(s+2). O encontro é o máximo de K: derivando, 3s² + 6s + 2 = 0, e a raiz entre −1 e 0 é s = −1 + 1/√3 ≈ −0,423. Ali K ≈ 0,385. Depois disso os polos saem do eixo real e a resposta passa a oscilar.

</details>

**5.** Com L = k/(s+1), qual k deixa no máximo 20% de erro para uma referência constante?

<details>

<summary>Resposta 5</summary>

Em frequência zero, S = 1/(1+k). Pedir S ≤ 0,2 dá k ≥ 4, o valor usado no exemplo.

</details>

**6.** (Desafio) A planta é $1/(s+1)$ com ganho $k$, então $S = (s+1)/(s+1+k)$ e $T = k/(s+1+k)$. Você quer erro de no máximo 20% com alvo parado. Seu modelo pode estar errado em 30% em qualquer frequência, e a garantia de estabilidade pede $0{,}3\,|T| < 1$ sempre. Serve $k = 4$? E se o modelo puder errar 130%?

<details>

<summary>Resposta 6</summary>

Com alvo parado, $S(0) = 1/(1+k) \le 0{,}2$ pede $k \ge 4$. O maior $|T|$ está em frequência zero e vale $k/(1+k) = 0{,}8$; vezes 0,3 dá 0,24, bem abaixo de 1. Serve.

Com 1,3 no lugar de 0,3, a condição vira $1{,}3k < 1 + k$, ou $k < 10/3$. Isso briga com $k \ge 4$: nenhum ganho satisfaz os dois pedidos com essa garantia. A saída é melhorar o modelo ou aceitar mais erro.

</details>

**Próximo:** [5.7 · Fourier: descobrir quem está tremendo](/controle/fourier/)
