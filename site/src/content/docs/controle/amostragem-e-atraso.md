---
title: "5.5 · Amostragem, filtros e atraso"
description: "Você grava a vibração de um robô a 100 leituras por segundo e vê no gráfico uma oscilação lenta, preguiçosa, de 6 Hz. Procura o que balança a 6 Hz e não acha. Não…"
---

Você grava a vibração de um robô a 100 leituras por segundo e vê no gráfico uma oscilação lenta, preguiçosa, de 6 Hz. Procura o que balança a 6 Hz e não acha. Não existe. O que existe é um motor vibrando a 94 Hz, e o seu registro contou outra história com toda a convicção.

O computador não enxerga o mundo contínuo. Ele tira fotos, faz contas e segura a resposta até a próxima foto. Neste capítulo a gente descobre o que se perde entre uma foto e outra, e por que um controlador com a conta certa ainda pode derrubar o robô.

**Antes de começar:** [seno e círculo](/matematica/triangulos-e-angulos/), [exponencial](/matematica/exponencial-e-taylor/) e [autovalores](/matematica/autovalores-e-svd/).

## A roda que gira para trás

Chame de $f_s$ a taxa de amostragem, em leituras por segundo (Hz). A leitura número $k$ acontece no instante $t=k/f_s$. Uma senoide de 94 Hz lida a 100 Hz vale

$$
\sin\!\left(2\pi\,94\,\frac{k}{100}\right)
$$

Escreva 94 como 100 − 6. O pedaço $2\pi\cdot100\cdot k/100=2\pi k$ são voltas completas, e volta completa não muda o seno. Sobra

$$
\sin\!\left(2\pi\,94\,\frac{k}{100}\right)=\sin\!\left(-2\pi\,6\,\frac{k}{100}\right)=-\sin\!\left(2\pi\,6\,\frac{k}{100}\right)
$$

Nas fotos, 94 Hz e 6 Hz são a mesma sequência de números, só com o sinal trocado. É o efeito da roda de carroça que gira para trás no cinema. O nome técnico é **aliasing**: uma frequência usando a identidade de outra.

```python
import numpy as np

taxa = 100                      # leituras por segundo
k = np.arange(6)                # número de cada leitura
instantes = k / taxa            # s
rapida = np.sin(2 * np.pi * 94 * instantes)
lenta = -np.sin(2 * np.pi * 6 * instantes)

print(rapida.round(3))
print(lenta.round(3))
```

```
[ 0.    -0.368 -0.685 -0.905 -0.998 -0.951]
[-0.    -0.368 -0.685 -0.905 -0.998 -0.951]
```

Para não cair nessa, amostre a mais que o dobro da maior frequência que importa. Esse limite, $f_s/2$, é a **frequência de Nyquist**. Com 100 Hz, nada acima de 50 Hz sai com a identidade certa.

### Filtrar antes, porque depois já era

Depois que 94 virou 6, nenhum programa desfaz: os números são os mesmos. O filtro tem de agir **antes** de reduzir a taxa. Se o sinal ainda é elétrico, é um filtro analógico antes do conversor. Se você já leu rápido e quer guardar menos amostras, é um filtro digital antes de jogar fora.

Aqui o sinal bom tem 6 Hz com amplitude 1, e a vibração tem 94 Hz com amplitude 0,65. Lemos a 1.000 Hz e guardamos uma de cada dez. O filtro usado é um Butterworth, um passa-baixa conhecido por ser plano na faixa que deixa passar. O corte está em 30 Hz.

```python
import numpy as np
from scipy.signal import butter, sosfilt

taxa_alta = 1000                                  # Hz
t = np.arange(2000) / taxa_alta                   # s
movimento = np.sin(2 * np.pi * 6 * t)
vibracao = 0.65 * np.sin(2 * np.pi * 94 * t)
sinal = movimento + vibracao

passa_baixa = butter(6, 30, fs=taxa_alta, output="sos")
filtrado = sosfilt(passa_baixa, sinal)

# Joga fora 9 de cada 10 amostras; ignora o 1º segundo (partida do filtro)
sem_filtro = sinal[1000:1500:10]
com_filtro = filtrado[1000:1500:10]
print("amplitude sem filtro:", sem_filtro.max().round(3))
print("amplitude com filtro:", com_filtro.max().round(3))
```

```
amplitude sem filtro: 0.349
amplitude com filtro: 1.0
```

Sem filtro, a vibração disfarçada de 6 Hz entrou com sinal contrário e comeu o movimento: 1 − 0,65 = 0,35.

![Verde é a redução direta. Laranja inclui o filtro antes de reduzir a taxa.](/midia/p48.png)

[Vídeo 2D · Duas frequências, as mesmas amostras](/midia/p48.mp4) · código no bloco 48 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

## E a régua do sensor?

Além de fotografar no tempo, o conversor arredonda o valor. Um conversor analógico-digital (ADC) de $n$ bits com faixa de $V$ volts tem degraus de tamanho $\Delta=V/2^n$. Com 12 bits e 3,3 V, $\Delta=3{,}3/4096\approx0{,}81$ mV.

Se o erro de arredondamento se espalha por igual entre $-\Delta/2$ e $+\Delta/2$, a variância dele é a média de $e^2$ nesse intervalo:

$$
\frac1\Delta\int_{-\Delta/2}^{\Delta/2}e^2\,de=\frac{\Delta^2}{12}
$$

Com sinal quase parado isso deixa de valer, porque o erro fica grudado no mesmo degrau. E sensor saturado não é arredondamento: é informação perdida.

## Segurar o comando até a próxima conta

Entre uma conta e outra, o comando fica congelado. Isso se chama **retentor de ordem zero**. O gráfico vira uma escada.

![Verde é o sinal contínuo. Laranja é o valor mantido entre leituras. A numeração na imagem é de uma edição anterior.](/midia/b48.png)

[Vídeo · Controle por amostras, a partir de 18:48](/midia/robotica-manim.mp4)

Se o sinal sobe a uma taxa $v$ e o passo é $h$, no fim de cada degrau o erro chegou a $v\,h$. Metade do período, metade do erro. Um sinal que sobe a 2 rad/s, segurado por 10 ms, atrasa até 0,02 rad.

### A regra da estabilidade muda

Vamos a um sistema que cai sozinho: $\dot x=\lambda x+u$, com $\lambda=18{,}7$ s⁻¹, parecido com a queda do [R180](/r180/modelo/). O comando é $u=-Kx$.

No papel contínuo, $\dot x=(\lambda-K)x$, e qualquer $K$ maior que 18,7 segura o robô. Quanto maior, melhor. Será?

No computador, $u$ fica parado durante $h$ segundos. Resolvendo a equação com $u$ constante, dá

$$
x_{k+1}=e^{\lambda h}x_k+\frac{e^{\lambda h}-1}{\lambda}\,u_k
$$

Troque $u_k$ por $-Kx_k$ e junte:

$$
x_{k+1}=p\,x_k,\qquad p=e^{\lambda h}-\frac{e^{\lambda h}-1}{\lambda}K
$$

Cada ciclo multiplica o erro por $p$, o **polo discreto**. Para o erro sumir, o tamanho de $p$ precisa ser menor que 1. Repare que a regra mudou: em tempo contínuo a gente olha se a parte real é negativa; em tempo discreto, se o módulo é menor que 1.

Com $h=20$ ms, $e^{\lambda h}=e^{0{,}374}\approx1{,}454$. Pedir $p<1$ dá $K>18{,}7$. Pedir $p>-1$ dá $K<18{,}7\cdot2{,}454/0{,}454\approx101$. Apareceu um teto que o papel não mostrava: acima dele, cada correção passa do ponto mais do que a anterior.

### Um operador de atraso com nome de letra

Você vai topar com a **transformada Z** em livros e bibliotecas. A ideia útil é pequena: multiplicar por $z^{-1}$ significa "use o valor da amostra anterior". Um filtro de primeira ordem $y_{k+1}=a\,y_k+(1-a)u_k$ vira

$$
z\,Y=a\,Y+(1-a)U\quad\Rightarrow\quad \frac{Y}{U}=\frac{1-a}{z-a}
$$

O denominador zera em $z=a$, que é o polo discreto. Para um filtro com constante de tempo $\tau$, $a=e^{-h/\tau}$.

## Atraso: a notícia velha

Ler a IMU (o sensor que mede giro e aceleração), calcular e mandar o PWM (o liga-desliga rápido que dosa a tensão do motor) leva tempo. Se o comando chega uma amostra depois, o controlador está corrigindo o robô de ontem. Isso entra no modelo como uma fila: cada amostra de atraso é mais uma memória no estado, e mais uma linha na matriz.

```python
import numpy as np

instabilidade = 18.7            # 1/s
h = 0.020                       # s entre comandos
cresce = np.exp(instabilidade * h)
efeito_do_comando = (cresce - 1) / instabilidade

def maior_modulo(ganho, atraso):
    """Maior |polo| da malha com 'atraso' amostras na fila."""
    if atraso == 0:
        return abs(cresce - efeito_do_comando * ganho)
    n = atraso + 1
    A = np.zeros((n, n))
    A[0, 0] = cresce
    A[0, 1] = efeito_do_comando     # comando mais antigo da fila
    for i in range(1, atraso):
        A[i, i + 1] = 1             # a fila anda
    A[atraso, 0] = -ganho           # comando novo entra no fim
    return max(abs(np.linalg.eigvals(A)))

ganhos = np.arange(10, 120.1, 0.1)
for atraso in range(4):
    bons = [K for K in ganhos if maior_modulo(K, atraso) < 1]
    if bons:
        print(f"{atraso} amostras: K de {min(bons):.1f} a {max(bons):.1f}")
    else:
        print(f"{atraso} amostras: nenhum K segura")
```

```
0 amostras: K de 18.8 a 101.1
1 amostras: K de 18.8 a 41.2
2 amostras: K de 18.8 a 21.0
3 amostras: nenhum K segura
```

A janela de ganhos vai fechando. Com 60 ms de atraso não sobra nenhum ganho, e a culpa não é do controlador.

Ache um ganho que segure. Depois aumente o atraso e procure outro:

<cena-3d nome="atraso-que-derruba"></cena-3d>

No modelo linear do R180, com o PD de pitch amostrado a 4 ms **e um filtro de 10 ms no giroscópio**, a conta é parecida (simulação): 8 ms de atraso ainda ficam estáveis, com maior módulo 0,976, e 12 ms já não, com 1,013. Sem o filtro a folga é maior, como você vai ver no fim do capítulo. No MuJoCo, só com o PD, 8 ms funcionam e 12 ms oscilam sem parar. Por isso o orçamento do projeto é de 8 ms para IMU, filtro extra, cálculo e PWM juntos.

:::note

Filtro também é atraso. Um passa-baixa com constante de 10 ms limpa o ruído do giroscópio e entrega a leitura mais velha. Sinal bonito não é sinal rápido. Os tipos de filtro e o atraso de cada um estão em [Filtros digitais](/controle/filtros-digitais/).

:::

### E com vários estados?

A mesma integração vale para matrizes. O modelo $\dot x=Ax+Bu$ com comando segurado vira

$$
x_{k+1}=A_dx_k+B_du_k,\qquad A_d=e^{Ah},\qquad B_d=\int_0^h e^{As}B\,ds
$$

Para $h$ pequeno, $A_d\approx I+Ah$ e $B_d\approx Bh$. O primeiro termo que a gente jogou fora é $A^2h^2/2$. A função `cont2discrete` faz a conta exata. Teste um carrinho sem atrito com o mesmo ganho contínuo em quatro períodos:

```python
import numpy as np
from scipy.signal import cont2discrete

A = np.array([[0.0, 1.0], [0.0, 0.0]])     # posição, velocidade
B = np.array([[0.0], [1.0]])               # entra aceleração
K = np.array([[2.0, 5**0.5]])

for h in (0.01, 0.05, 0.5, 1.0):
    Ad, Bd, *_ = cont2discrete((A, B, np.eye(2), np.zeros((2, 1))), h)
    raio = max(abs(np.linalg.eigvals(Ad - Bd @ K)))
    print(f"h = {h:4.2f} s   maior módulo = {raio:.4f}   por segundo = {raio**(1/h):.4f}")
```

```
h = 0.01 s   maior módulo = 0.9888   por segundo = 0.3245
h = 0.05 s   maior módulo = 0.9438   por segundo = 0.3143
h = 0.50 s   maior módulo = 0.3633   por segundo = 0.1320
h = 1.00 s   maior módulo = 1.4042   por segundo = 1.4042
```

Cuidado com a pegadinha: 0,9888 parece pior que 0,9438, mas o primeiro acontece cem vezes por segundo e o segundo vinte. Compare o que sobra depois de um segundo, na última coluna. A 1 s de período, o mesmo ganho que funcionava vira instável.

### Sensor inteligente, notícia velha

Alguns chips de IMU já entregam a inclinação pronta, com o filtro lá dentro. É cômodo. O BNO055, por exemplo, publica essa fusão a 100 Hz. Se a sua malha roda a 250 Hz, ela usa a **mesma** leitura duas ou três vezes seguidas, e a leitura já saiu atrasada do chip.

Quanto atraso o R180 aguenta em cada caso? O programa simula só a inclinação, com os números do robô e o PD dele, e aumenta o atraso do sensor até o corpo não parar mais em pé. Também liga e desliga um filtro extra de 10 ms no giroscópio.

```python
import numpy as np

def equilibra(periodo, atraso, filtro_ms, dt=1e-4):
    """Corpo que cai com 18,7 1/s, PD a cada 4 ms. Tempos em ms."""
    alfa = 1 - np.exp(-4 / filtro_ms) if filtro_ms else 1.0
    passado = [(0.01, 0.0)]                      # rad, rad/s, um par por ms
    theta, omega, giro, u = 0.01, 0.0, 0.0, 0.0
    amostra = passado[0]
    for ms in range(3000):
        if ms % periodo == 0:
            amostra = passado[max(ms - atraso, 0)]
        if ms % 4 == 0:
            giro += alfa * (amostra[1] - giro)
            u = 0.161 * amostra[0] + 0.00599 * giro
        for _ in range(10):
            omega += dt * (349.1 * theta - 10216 * u)
            theta += dt * omega
        passado.append((theta, omega))
        if abs(theta) > 1:
            return False
    return abs(theta) < 0.01

for periodo in (4, 10):
    for filtro in (10, 0):
        folga = max(a for a in range(17) if equilibra(periodo, a, filtro))
        print(f"dado novo a cada {periodo:2} ms, filtro extra de {filtro:2} ms: aguenta {folga} ms de atraso")
```

```text
dado novo a cada  4 ms, filtro extra de 10 ms: aguenta 10 ms de atraso
dado novo a cada  4 ms, filtro extra de  0 ms: aguenta 16 ms de atraso
dado novo a cada 10 ms, filtro extra de 10 ms: aguenta 6 ms de atraso
dado novo a cada 10 ms, filtro extra de  0 ms: aguenta 13 ms de atraso
```

O 16 é o fim da faixa que eu testei, não o limite.

Na terceira linha sobram 6 ms para tudo o que acontece dentro do chip e no cabo. A ficha do BNO055 não diz quanto a fusão demora, então meça. A quarta linha mostra a saída: o giroscópio do chip já vem filtrado, e **filtrar de novo é gastar atraso à toa**. O preço de tirar o filtro é mais ruído no motor, que esta conta não avalia.

![Três corpos com o mesmo PD. O de 250 Hz e o de 100 Hz sem filtro extra param em pé; o de 100 Hz com filtro extra balança cada vez mais](/midia/r180-imu-mesmo-pd-tres-sensores.gif)

*Simulação linear, cinco vezes mais lenta. Os 8 ms de atraso interno do BNO055 são um palpite meu. Leonardo Araujo dos Santos, CC BY 4.0.*

## O relógio também pode esconder um estado

Pegue um oscilador de 1 rad/s e meça só a posição, uma vez a cada π segundos. A cada meia-volta a posição é exatamente o contrário da anterior, qualquer que seja a velocidade. Duas leituras, e a segunda não ensina nada novo.

```python
import numpy as np
from scipy.linalg import expm

A = np.array([[0.0, 1.0], [-1.0, 0.0]])    # oscilador de 1 rad/s
C = np.array([[1.0, 0.0]])                 # só vemos a posição

for nome, h in (("pi", np.pi), ("pi/2", np.pi / 2)):
    duas_leituras = np.vstack([C, C @ expm(A * h)])
    posto = np.linalg.matrix_rank(duas_leituras, tol=1e-10)
    print("h =", nome, " posto:", posto)
```

```
h = pi  posto: 1
h = pi/2  posto: 2
```

Posto 1 quer dizer que a velocidade ficou invisível. Com π/2, a segunda leitura *é* a velocidade. A ideia de estado visível ou invisível aparece com calma em [Observadores e LQG](/estimacao/lqg/).

## Onde isso falha

A conta supõe período e atraso constantes. Num computador real o período treme e, de vez em quando, um ciclo atrasa muito. Média boa não salva: basta um ciclo perdido na hora errada. Como medir e tratar isso está em [Tempo real, SIL e HIL](/robo-real/tempo-real/).

## Treino rápido

1. Leituras a 500 Hz. Até que frequência dá para confiar?
2. Vibração de 98 Hz lida a 100 Hz. Como ela aparece?
3. Dá para tirar o disfarce depois, com um filtro digital?
4. O polo discreto é −1,2. A malha é estável?
5. ADC de 12 bits em 4,096 V. Qual o degrau?

<details>

<summary>Respostas do treino</summary>

1. Até 250 Hz.
2. Como 2 Hz.
3. Não. O filtro tem de vir antes de reduzir a taxa.
4. Não. O módulo passou de 1.
5. 1 mV.

</details>

## Exercícios

**1.** Um sensor lê a 200 Hz. Com que frequência aparece uma vibração de 190 Hz?

<details>

<summary>Resposta 1</summary>

190 = 200 − 10, então ela aparece como 10 Hz, com o sinal trocado. O limite de Nyquist é 100 Hz.

</details>

**2.** Um atraso de 20 ms age sobre uma oscilação de 6 Hz. De quantos graus ela se atrasa?

<details>

<summary>Resposta 2</summary>

O período é 1/6 s ≈ 167 ms. O atraso é 20/167 de volta, ou 0,12 × 360° = 43,2°. Em radianos, 2π × 6 × 0,020 ≈ 0,754.

</details>

**3.** No sistema de λ = 18,7 s⁻¹, calcule o teto de K para h = 10 ms.

<details>

<summary>Resposta 3</summary>

e^{0,187} ≈ 1,2056. O teto é 18,7 × 2,2056/0,2056 ≈ 201. Metade do período quase dobrou o teto.

</details>

**4.** Antes de rodar: com uma amostra de atraso e h = 10 ms, a janela fica maior ou menor que a de 20 ms com uma amostra? Mude `h` e confira.

<details>

<summary>Resposta 4</summary>

Maior. Uma amostra agora vale 10 ms de atraso, e não 20. O que machuca é o atraso em segundos comparado com a velocidade da queda, não o número de amostras.

</details>

**5.** Um ADC de 10 bits cobre 5 V. Qual é o degrau e o desvio padrão do arredondamento?

<details>

<summary>Resposta 5</summary>

Δ = 5/1024 ≈ 4,88 mV. O desvio é Δ/√12 ≈ 1,41 mV, se o sinal se mexer o bastante para o erro se espalhar.

</details>

**Próximo:** [5.6 · Resposta em frequência e margens](/controle/resposta-em-frequencia/)
