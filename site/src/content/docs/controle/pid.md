---
title: "5.2 · PID passo a passo e anti-windup"
description: "Agora o carrinho precisa parar numa marca no chão, 1 metro à frente. Você usa a receita que já conhece, força proporcional ao erro, e ele chega na marca... e passa…"
---

Agora o carrinho precisa parar numa marca no chão, 1 metro à frente. Você usa a receita que já conhece, força proporcional ao erro, e ele chega na marca... e passa direto. Volta, passa de novo, e fica nesse vaivém por quase meio minuto.

O que falta para ele chegar e ficar? Faltam duas ideias: frear antes de chegar e lembrar do erro que insiste. Uma se chama D, a outra se chama I. Junto com o P, viram o controlador mais usado do planeta.

**Antes de começar:** [O que é uma malha de controle](/controle/malha-de-controle/), a massa com mola e amortecedor de [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) e a ideia de soma de pedacinhos de [Integrais](/matematica/integrais/).

## O carrinho, agora em posição

É o mesmo carrinho: massa $m = 8$ kg, atrito $b = 2$ N·s/m, força do motor $u$ em N. A posição é $x$, em metros, e o alvo é $x_r = 1$ m. Uma subida pode puxar para trás com uma força $p$, em N.

$$
m\,\ddot x = u - b\,\dot x - p
$$

Dois pontos em cima de $x$ indicam a aceleração; um ponto, a velocidade.

## P: uma mola presa no alvo

Com $u = K_p\,(x_r - x)$, a força cresce com a distância até o alvo. Isso é exatamente o que uma mola faz. Você amarrou o carrinho na marca com um elástico de rigidez $K_p$, em N/m.

E o que faz uma massa presa numa mola com pouco atrito? Oscila. Substituindo:

$$
m\,\ddot x + b\,\dot x + K_p\,x = K_p\,x_r
$$

Essa é a equação da massa com mola e amortecedor. Dois números descrevem o movimento:

$$
\omega_n = \sqrt{\frac{K_p}{m}}, \qquad \zeta = \frac{b}{2\sqrt{K_p\,m}}
$$

$\omega_n$ é a frequência natural, em rad/s: diz se o vaivém é rápido ou lento. $\zeta$ é o amortecimento, sem unidade: com 1 ou mais, não há vaivém; perto de 0, ele quase não acaba.

Com $K_p = 8$ N/m: $\omega_n = 1$ rad/s e $\zeta = 2/(2 \times 8) = 0{,}125$. Amortecimento minúsculo. E aumentar $K_p$ piora, porque ele está no denominador de $\zeta$.

## D: frear enquanto se aproxima

Quem dirige não espera chegar no semáforo para pisar no freio. Pisa porque está **se aproximando depressa**. O termo D faz isso: uma força contra a velocidade.

$$
u = K_p\,(x_r - x) - K_d\,\dot x
$$

O ganho $K_d$ tem unidade de N·s/m, a mesma do atrito. Não é coincidência. Na equação, ele se soma ao $b$:

$$
m\,\ddot x + (b + K_d)\,\dot x + K_p\,x = K_p\,x_r
\quad\Longrightarrow\quad
\zeta = \frac{b + K_d}{2\sqrt{K_p\,m}}
$$

Então dá para **escolher** o amortecimento. Para $\zeta = 1$: $2 + K_d = 2\sqrt{64} = 16$, logo $K_d = 14$. O D é um amortecedor feito de software.

:::note

Muito livro deriva o erro inteiro: $K_d\,\dot e$. Com alvo parado dá no mesmo, porque $\dot e = -\dot x$. Só que, se o alvo pula de 0 para 1 m num instante, a derivada do erro dispara e o motor leva um tranco. Derivar só a medição evita esse susto.

:::

## I: lembrar do erro que não vai embora

Com PD o carrinho chega bonito no plano. Agora ponha uma subida de $p = 2$ N. Parado, o D não faz nada (velocidade zero) e o P tem que segurar os 2 N sozinho. Para fazer força ele precisa de erro: $K_p\,e = 2$, então $e = 2/8 = 0{,}25$ m. O carrinho estaciona a 25 cm da marca e acha que está ótimo.

O termo I acumula o erro ao longo do tempo:

$$
I(t) = \int_0^t e\,\mathrm d\tau, \qquad u = K_p\,e + K_i\,I - K_d\,\dot x
$$

No programa é uma linha: `soma += h * e`. A integral tem unidade de m·s e $K_i$, de N/(m·s). Enquanto sobrar erro, a soma cresce e a força aumenta. Ela só para de mudar quando o erro é zero. Em regime, então, $K_i\,I = p$: a integral aprende sozinha a força que a rampa cobra.

## Os três, lado a lado

```python
import numpy as np
m, b, h = 8.0, 2.0, 0.01          # kg, N·s/m, s

def simular(Kp, Kd=0, Ki=0, rampa=0, limite=np.inf, proteger=False, T=40, alvo=1.0):
    x = v = soma = 0.0
    dados = []
    for i in range(round(T / h)):
        e = alvo - x
        pedido = Kp*e + Ki*soma - Kd*v
        u = np.clip(pedido, -limite, limite)
        piora = (pedido > limite and e > 0) or (pedido < -limite and e < 0)
        if not (proteger and piora):
            soma += h * e
        v += h * (u - b*v - rampa) / m
        x += h * v
        dados.append((i*h, x, pedido, u, soma))
    return np.array(dados).T

def resumo(nome, d):
    t, x = d[0], d[1]
    fora = np.flatnonzero(abs(x - x[-1]) > .02)
    print(f"{nome:14} pico {x.max():.3f}  final {x[-1]:.3f} m  acomoda {t[fora[-1]]:.1f} s")

resumo("P", simular(8, T=80))
resumo("PD", simular(8, Kd=14))
resumo("PD na rampa", simular(8, Kd=14, rampa=2))
resumo("PID na rampa", simular(8, Kd=14, Ki=2, rampa=2))
```

Por enquanto ignore `limite` e `proteger`, que entram daqui a pouco. "Acomoda" é o último instante em que o carrinho esteve a mais de 2 cm do ponto final.

```text
P              pico 1.673  final 1.000 m  acomoda 29.3 s
PD             pico 1.000  final 1.000 m  acomoda 5.8 s
PD na rampa    pico 0.750  final 0.750 m  acomoda 5.5 s
PID na rampa   pico 1.168  final 1.000 m  acomoda 12.5 s
```

![Três gráficos de posição no tempo. Com P a posição oscila em torno do alvo. Com PD chega sem oscilar, mas para em 0,75 m na rampa. Com PID passa do alvo e termina nele nos dois casos.](/midia/p-pd-pid.png)

O I resolveu a rampa e cobrou um preço: agora o carrinho passa do alvo. No plano isso é inevitável com esta receita. Parado no fim, a força tem que ser zero, então a integral tem que terminar em zero. Ela acumulou área positiva no caminho; só devolve com área negativa, ou seja, passando do ponto.

Agora é com você. Pare o carrinho na marca, primeiro no plano e depois na subida:

<cena-3d nome="pid-na-rampa"></cena-3d>

## Quanto I a malha aguenta?

Substitua o PID na equação e derive uma vez, para a integral virar erro. Sobra uma equação de terceira ordem, com polinômio característico

$$
m\,s^3 + (b + K_d)\,s^2 + K_p\,s + K_i
$$

As raízes desse polinômio são os **polos**: se todas têm parte real negativa, o erro morre; se alguma é positiva, ele cresce. (O $s$ vem de [Números complexos, Laplace e função de transferência](/fisica/laplace/).)

Para grau 3, o critério de **Routh** evita calcular raízes. Em $a_3 s^3 + a_2 s^2 + a_1 s + a_0$, com todos os coeficientes positivos, a malha é estável se $a_2\,a_1 > a_3\,a_0$. Aqui:

$$
(b + K_d)\,K_p > m\,K_i \quad\Longrightarrow\quad 16 \times 8 > 8\,K_i \quad\Longrightarrow\quad K_i < 16
$$

Passe disso e o carrinho oscila cada vez mais.

Um segundo exemplo, com números que vale decorar: a malha de ganho $K/[s(s+1)(s+2)]$ tem polinômio $s^3 + 3s^2 + 2s + K$. Routh pede $3 \times 2 > K$, então $0 < K < 6$. Na fronteira $K = 6$, o polinômio fatora em $(s+3)(s^2+2)$ e sobra uma oscilação eterna de $\sqrt 2$ rad/s.

```python
import numpy as np
for K in (3, 6, 7):
    print(K, np.roots([1, 3, 2, K]).round(3))
```

```text
3 [-2.672+0.j    -0.164+1.047j -0.164-1.047j]
6 [-3.+0.j     0.+1.414j  0.-1.414j]
7 [-3.087+0.j     0.043+1.505j  0.043-1.505j]
```

Com 7, dois polos passam para o lado positivo. A dedução dos polos continua em [Linearização, polos e realimentação de estado](/controle/espaco-de-estados/), e a de Routh dá para conferir em [Derivacoes.ipynb](/midia/derivacoes.ipynb), junto com outras contas do livro.

## Sintonia: de onde saem os ganhos

Ganho não precisa cair do céu. Escolha a velocidade da resposta e deixe a álgebra trabalhar.

Peça os três polos no mesmo lugar, $s = -\lambda$. O polinômio desejado é $m(s+\lambda)^3 = m s^3 + 3m\lambda s^2 + 3m\lambda^2 s + m\lambda^3$. Compare termo a termo com o da malha:

$$
K_d = 3m\lambda - b, \qquad K_p = 3m\lambda^2, \qquad K_i = m\lambda^3
$$

Um botão só: $\lambda$, em 1/s. Dobrar $\lambda$ deixa tudo duas vezes mais rápido. **Preveja antes de rodar:** quanto a força pedida aumenta?

```python
# continua o programa do carrinho
for p in (0.5, 1.0, 2.0):
    Kp, Kd, Ki = 3*m*p**2, 3*m*p - b, m*p**3
    d = simular(Kp, Kd=Kd, Ki=Ki, rampa=2)
    resumo(f"p={p} na rampa", d)
    print(f"   Kp={Kp:.0f} Kd={Kd:.0f} Ki={Ki:.0f}  maior pedido {abs(d[2]).max():.0f} N")
```

```text
p=0.5 na rampa pico 1.055  final 1.000 m  acomoda 13.1 s
   Kp=6 Kd=10 Ki=1  maior pedido 6 N
p=1.0 na rampa pico 1.193  final 1.000 m  acomoda 7.7 s
   Kp=24 Kd=22 Ki=8  maior pedido 24 N
p=2.0 na rampa pico 1.232  final 1.000 m  acomoda 3.9 s
   Kp=96 Kd=46 Ki=64  maior pedido 96 N
```

(No código, `p` é o $\lambda$.) Metade do tempo custa o quádruplo da força. Se o seu motor faz 3 N, os três projetos pedem o impossível logo na largada.

Na bancada, sem modelo confiável, a ordem que costuma dar menos dor de cabeça é a mesma deste capítulo:

1. Só P, baixo. Aumente até a resposta ficar rápida e começar a oscilar.
2. Acrescente D até o vaivém sumir. Se o motor chiar ou tremer, o D está amplificando ruído: volte um pouco.
3. Se sobrar erro parado, ponha I, aos poucos, já com a proteção da próxima seção.
4. Teste com carga, com bateria fraca e com o maior degrau que o robô vai receber de verdade.

## Saturação: o motor tem teto

Todo motor tem um máximo. Separe sempre o **pedido** do **aplicado**:

```python
import numpy as np

def motor(referencia, medida, ganho, teto):
    pedido = ganho * (referencia - medida)
    return pedido, np.clip(pedido, -teto, teto)

assert motor(2, .5, 4, 3) == (6, 3)
assert motor(2, .5, 8, 3) == (12, 3)
```

Dobrar o ganho dobrou o pedido, e o motor entregou os mesmos 3 N. Grave os dois números no log do robô. Quando uma manobra sai torta, a diferença entre eles é a primeira pista.

## Windup: a integral que não sabe parar

Imagine o carrinho com teto de 3 N e alvo a 2 m. O motor já está no máximo e o erro continua positivo, porque a viagem é longa. O P e o D não têm memória, mas o I tem: ele segue somando erro, pedindo cada vez mais, sem efeito nenhum. Quando o carrinho chega ao alvo, a integral está enorme e continua empurrando. Isso é **windup**: dar corda numa mola sem perceber.

![Integrador saturado: o comando pedido continua subindo enquanto o aplicado fica no teto](/midia/b23.png)

*O pedido (laranja) sobe sem parar; o aplicado (verde) já bateu no teto. A numeração na imagem é de uma edição anterior. A cena animada está em [Robotica Manim](/midia/robotica-manim.mp4), aos 08:48.*

O conserto é parar de somar quando somar só piora. Se o pedido passou do teto **e** o erro empurra ainda mais para cima, congele. Se o erro já aponta para o outro lado, deixe somar, porque isso ajuda a sair da saturação. É a **integração condicional**, as três linhas com `piora` no programa.

```python
# continua o programa do carrinho
for nome, proteger in (("integral solta", False), ("protegida", True)):
    d = simular(24, Kd=22, Ki=8, limite=3, alvo=2, proteger=proteger)
    resumo(nome, d)
    print(f"   maior integral {d[4].max():.2f} m·s")
```

```text
integral solta pico 3.596  final 2.000 m  acomoda 16.8 s
   maior integral 4.85 m·s
protegida      pico 2.149  final 2.000 m  acomoda 9.7 s
   maior integral 0.50 m·s
```

![Posição, força aplicada e integral no tempo, com e sem proteção. Sem proteção a posição passa 1,6 m do alvo.](/midia/windup.png)

Mesmos ganhos, mesmo motor. Sem proteção, o carrinho passou 1,6 m do alvo; com ela, 15 cm.

## Um PID completo, com o filtro do D

Falta um detalhe de vida real. A velocidade costuma sair da diferença entre duas leituras de posição. Se o encoder enxerga degraus de 1 mm e o passo é 0,01 s, um único degrau vira 0,1 m/s. Com $K_d = 22$, são 2,2 N de tranco vindos do nada. Por isso o D quase sempre passa por um filtro, que suaviza a medida ao custo de um pequeno atraso.

O programa abaixo controla outra planta, com atraso maior, $\ddot y + 2\dot y + y = u$ (a função de transferência $1/(s+1)^2$). O comando é limitado a ±1,5 e o filtro tem constante de tempo de 0,05 s.

```python
import numpy as np
def ensaio(proteger):
    Kp, Ki, Kd, h = 4.0, 3.0, 1.2, 0.001
    y = v = soma = filtrada = 0.0
    pico = 0.0
    for _ in range(12000):
        e = 1 - y
        filtrada += h * (v - filtrada) / 0.05     # derivada da medição, filtrada
        pedido = Kp*e + Ki*soma - Kd*filtrada
        u = np.clip(pedido, -1.5, 1.5)
        piora = abs(pedido) > 1.5 and pedido*e > 0
        if not (proteger and piora):
            soma += h * e
        v += h * (u - 2*v - y)                    # G(s) = 1/(s+1)²
        y += h * v
        pico = max(pico, y)
    return pico, y
print("com proteção  pico %.4f  final %.4f" % ensaio(True))
print("integral solta pico %.4f  final %.4f" % ensaio(False))
```

```text
com proteção  pico 1.0104  final 1.0000
integral solta pico 1.3518  final 1.0000
```

De 35% de ultrapassagem para 1%, com três linhas de código.

▶ [03 Controle · 00:00](/midia/hd-03-controle.mp4)

![PID e saturação: posição no tempo com proteção e com integrador livre](/midia/d20.png)

*O mesmo ensaio, em animação. O laranja é a integral solta. A numeração na imagem é de uma edição anterior.*

## E na velocidade? O PI

Para controlar velocidade, muitas vezes bastam dois termos. O atrito já amortece e o I cuida do erro de regime que o P deixava no capítulo anterior. Chame de $z$ a integral do erro de velocidade:

$$
m\,\dot v = K_p\,(v_r - v) + K_i\,z - b\,v, \qquad \dot z = v_r - v
$$

Derive a primeira, com $v_r$ constante, e troque $\dot z$ por $v_r - v$. O polinômio fica

$$
m\,s^2 + (b + K_p)\,s + K_i
$$

Com $m = 8$, $b = 2$, $K_p = 6$, $K_i = 2$: $8s^2 + 8s + 2 = 2(2s+1)^2$, raiz dupla em −0,5. Resposta sem vaivém, com constante de tempo de 2 s.

Com teto de 3 N e erro inicial de 1 m/s, o P sozinho já pede 6 N. O que fazer? Aplique 3 e congele $z$. Volte a integrar quando o pedido couber na faixa ou quando o erro puxar o pedido para dentro dela.

O robô R180, da [Parte 7](/r180/pi-de-velocidade/), usa as duas receitas ao mesmo tempo: um PD segura a inclinação e um PI, por fora, cuida da velocidade.

## Dá para ter tudo?

Você pode achar que, com paciência, existe um ganho que corrige qualquer erro e ignora qualquer ruído. Não existe, e a conta cabe em uma linha.

Chame de $L$ o que o sinal ganha numa volta completa da malha (controlador vezes planta). A fração do erro que sobra é $S = 1/(1+L)$. A fração do ruído do sensor que vaza para a saída é $T = L/(1+L)$. Some:

$$
S + T = \frac{1}{1+L} + \frac{L}{1+L} = 1
$$

Na mesma frequência, diminuir um empurra o outro para cima. O que dá para fazer é escolher **onde** cada um é pequeno: $S$ pequeno no que muda devagar (alvo, rampa) e $T$ pequeno no que muda depressa (ruído).

```python
import numpy as np
w = np.array([0, 1, 3, 10, 20.])      # rad/s
L = 4 / (1j*w + 1)                    # planta 1/(s+1), ganho 4
S = 1 / (1 + L)
T = L * S
print(abs(S).round(3), abs(T).round(3), abs(S + T))
```

```text
[0.2   0.277 0.542 0.899 0.971] [0.8   0.784 0.686 0.358 0.194] [1. 1. 1. 1. 1.]
```

O que soma 1 são os números complexos. Os módulos não: 0,542 + 0,686 passa de 1.

![Módulo de S em verde e de T em laranja, de 0 a 20 rad/s](/midia/p19.png)

*Verde mostra |S| e laranja mostra |T|. A numeração na imagem é de uma edição anterior. [Assistir à animação 2D em Manim · 8 s](/midia/p19.mp4). O código das figuras está em [Controle-46-60.zip](/midia/controle-46-60.zip).*

Olhar a malha por frequência também diz quanto atraso ela aguenta antes de desandar. Para o PID de cima, a folga é de 64,6 graus de fase, no cruzamento em 1,79 rad/s. O que isso significa está em [Resposta em frequência e margens](/controle/resposta-em-frequencia/); por ora, fique com a figura:

![Traçado de Nyquist do mesmo PID, com o ponto de ganho unitário marcado](/midia/d21.png)

*A mesma malha vista no plano complexo. O ponto branco à esquerda é o −1: quanto mais longe dele a curva passa, mais folga.*

## Onde isso falha

O PID deste capítulo é linear e tem um alvo só. Folga de engrenagem, atrito que gruda na partida e roda patinando não estão na conta. Ele também não prevê nada: reage. Quando você já sabe o que vem pela frente, dá para fazer melhor, e esse é o assunto seguinte.

## Exercícios

**1.** Com $K_p = 32$ N/m no carrinho, qual $K_d$ dá amortecimento $\zeta = 1$? E que erro sobra numa rampa de 2 N, sem I?

<details>

<summary>Resposta 1</summary>

$2\sqrt{32 \times 8} = 2 \times 16 = 32$, então $K_d = 32 - 2 = 30$ N·s/m. O erro é $2/32 = 0{,}0625$ m. Confira com `simular(32, Kd=30, rampa=2)`.

</details>

**2.** Com $K_p = 8$ e $K_d = 14$, rode $K_i = 14$ e $K_i = 18$. O que você espera ver em cada um?

<details>

<summary>Resposta 2</summary>

O limite de Routh é 16. Com 14, a oscilação morre, mas muito devagar. Com 18, ela cresce sem parar. Perto da fronteira, "estável" não é o mesmo que "bom".

</details>

**3.** Durante a saturação positiva, o erro fica negativo. A integral deve ficar congelada?

<details>

<summary>Resposta 3</summary>

Não. Somar um erro negativo reduz o pedido e ajuda o motor a sair do teto. Congelar aí prenderia a malha na saturação. Por isso a condição testa o sinal do erro, e não só o limite.

</details>

**4.** Compare os dois picos do PID completo. Depois troque o limite de 1,5 por 10 nos dois lugares do código. O que acontece com a diferença entre eles, e por quê?

<details>

<summary>Resposta 4</summary>

Os picos são 1,0104 com proteção e 1,3518 sem. Com teto de 10, o maior pedido (4, na largada) cabe na faixa, a condição nunca dispara e os dois ensaios ficam idênticos. A proteção só muda alguma coisa quando há saturação.

</details>

**5.** (Desafio) A planta é $1/(s+1)$ com ganho $k$, então $S = (s+1)/(s+1+k)$ e $T = k/(s+1+k)$. Você quer erro de no máximo 20% com alvo parado. Seu modelo pode estar errado em 30% em qualquer frequência, e a garantia de estabilidade pede $0{,}3\,|T| < 1$ sempre. Serve $k = 4$? E se o modelo puder errar 130%?

<details>

<summary>Resposta 5</summary>

Com alvo parado, $S(0) = 1/(1+k) \le 0{,}2$ pede $k \ge 4$. O maior $|T|$ está em frequência zero e vale $k/(1+k) = 0{,}8$; vezes 0,3 dá 0,24, bem abaixo de 1. Serve.

Com 1,3 no lugar de 0,3, a condição vira $1{,}3k < 1 + k$, ou $k < 10/3$. Isso briga com $k \ge 4$: nenhum ganho satisfaz os dois pedidos com essa garantia. A saída é melhorar o modelo ou aceitar mais erro.

</details>

**Próximo:** [5.3 · Feedforward e torque calculado](/controle/feedforward/)
