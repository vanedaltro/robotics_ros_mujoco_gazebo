---
title: "5.7 · Fourier: descobrir quem está tremendo"
description: "O giroscópio treme e você tem três suspeitos: o motor, a engrenagem e a estrutura. A transformada de Fourier faz cada um confessar a própria frequência."
---

O robô está parado e o giroscópio não para quieto. O gráfico é um matagal. Você tem três suspeitos: o motor, a engrenagem e a perna de plástico. Trocar os três para descobrir sai caro.

Dá para perguntar ao próprio sinal. Cada coisa que gira treme no seu ritmo, e o matagal é só a soma desses ritmos. A **transformada de Fourier** desfaz a soma: entra o sinal embolado, sai uma lista de frequências, cada uma com o seu tamanho. Neste capítulo você constrói uma na mão e usa para achar o culpado.

**Antes de começar:** [seno e círculo](/matematica/triangulos-e-angulos/), [números complexos](/fisica/laplace/) e [amostragem](/controle/amostragem-e-atraso/).

## Uma pilha de círculos

Um ponto que gira em círculo, visto de lado, faz um seno. Agora pendure outro círculo na ponta do primeiro, girando três vezes mais rápido, e outro na ponta desse. Dá para desenhar quase qualquer forma assim, até uma onda quadrada, que não tem nada de redonda:

<cena-3d nome="pilha-de-circulos"></cena-3d>

Para a onda quadrada que pula entre −1 e 1, a receita usa só os múltiplos ímpares:

$$
q(t)=\frac4\pi\left(\operatorname{sen}\omega t+\frac{\operatorname{sen}3\omega t}{3}+\frac{\operatorname{sen}5\omega t}{5}+\dots\right)
$$

**Na mão**, no meio do patamar, onde $\omega t=90°$, os senos valem 1, −1, 1, −1... Com três círculos: $1{,}273\,(1-0{,}333+0{,}2)=1{,}10$. Com mais círculos, vai chegando em 1.

Perto do pulo sobra uma orelha de uns 9% do salto, que fica mais fina e **não** fica mais baixa. É o fenômeno de Gibbs. Guarde a moral: **canto vivo é feito de frequência alta**. Um comando em degrau cutuca todas as frequências do robô, inclusive as que você preferia deixar dormindo. É um dos motivos para usar [trajetórias suaves](/bracos/trajetorias/).

## Como perguntar "tem 3 Hz aí dentro?"

Somar círculos é fácil. O difícil é o contrário: receber o sinal pronto e descobrir os círculos.

O truque é **enrolar** o sinal. Pegue o gráfico e enrole em volta de um ponto, a uma certa velocidade, como fita em um carretel. Se a velocidade não combina com nada que há no sinal, os morros caem para todos os lados e se cancelam. Se combina, os morros caem sempre do mesmo lado, e o desenho fica torto. O **centro de massa** do desenho denuncia.

O sinal da cena tem 3 Hz e um pouco de 7 Hz. Mude a velocidade até o centro sair do meio:

<cena-3d nome="enrolar-o-sinal"></cena-3d>

Enrolar é multiplicar pelo número complexo que gira, $e^{-j2\pi ft}$. Achar o centro é tirar a média. Então a transformada de Fourier inteira cabe em uma linha:

$$
X[k]=\sum_{n=0}^{N-1}x[n]\;e^{-j2\pi kn/N}
$$

$x[n]$ são as $N$ leituras, e $k$ é quantas voltas o carretel dá durante a gravação. Essa versão, feita de leituras, é a **transformada discreta de Fourier**, ou DFT.

**Na mão.** Quatro leituras: 1, 0, −1, 0. É um cosseno que dá uma volta em quatro leituras. Para $k=1$, o carretel vale 1, $-j$, −1, $j$:

$$
X[1]=1\cdot1+0\cdot(-j)+(-1)(-1)+0\cdot j=2
$$

Para $k=0$, que é só a soma, $X[0]=1+0-1+0=0$: a média é zero. O sinal está todo em $k=1$, como tinha de ser.

E o tamanho? Um cosseno de amplitude $A$ aparece como $AN/2$. Aqui, $1\cdot4/2=2$. Então a amplitude é $2|X[k]|/N$. A outra metade está em $k=3$, que é o mesmo cosseno girando ao contrário.

```python
import numpy as np

def dft(x):
    N = len(x)
    n = np.arange(N)
    return np.array([sum(x * np.exp(-2j * np.pi * k * n / N)) for k in range(N)])

print("na mão:", dft(np.array([1, 0, -1, 0])).round(3).real)

sinal = np.random.default_rng(0).normal(size=256)
print("maior diferença para o NumPy:", f"{abs(dft(sinal) - np.fft.fft(sinal)).max():.0e}")
```

```text
na mão: [0. 2. 0. 2.]
maior diferença para o NumPy: 4e-12
```

Seis linhas, e bate com a biblioteca.

### E o F de FFT?

A nossa conta faz $N$ somas para cada uma das $N$ frequências: $N^2$. A **FFT** é o mesmo resultado por um atalho: separe as leituras pares das ímpares, resolva duas transformadas com metade do tamanho e junte. Repita até sobrar uma leitura. O trabalho cai para perto de $N\log_2N$. Com 1024 leituras, são 1 048 576 contra 10 240: cem vezes menos. Não é outra transformada, é a mesma, com pressa.

## Ler o gráfico sem se enganar

Uma gravação de $T$ segundos, com $f_s$ leituras por segundo, responde a duas perguntas:

- **Até onde ela enxerga?** Até $f_s/2$, o limite de [Nyquist](/controle/amostragem-e-atraso/). Acima disso, a frequência aparece com identidade falsa.
- **Com que detalhe?** As frequências vêm de $1/T$ em $1/T$. Gravou 1 s? Os pontos ficam a 1 Hz um do outro. Para separar 47 de 47,2 Hz, são pelo menos 5 s.

Repare que ler mais rápido **não** melhora o detalhe. O que melhora é gravar por mais tempo.

Agora o matagal. Este giroscópio é inventado, para a gente saber a resposta: o corpo balança devagar a 1 Hz, algo treme a 47 Hz, algo menor a 141 Hz, e tem ruído por cima.

```python
import numpy as np

fs, T = 1000, 2.0                                   # Hz, s
t = np.arange(int(fs * T)) / fs
sorte = np.random.default_rng(3)
giro = (0.30 * np.sin(2 * np.pi * 1 * t) + 0.20 * np.sin(2 * np.pi * 47 * t + 1)
        + 0.05 * np.sin(2 * np.pi * 141 * t) + sorte.normal(0, 0.15, t.size))   # rad/s

freq = np.fft.rfftfreq(t.size, 1 / fs)              # só a metade que interessa
amplitude = 2 * abs(np.fft.rfft(giro)) / t.size

print(f"de {freq[1]:.1f} em {freq[1]:.1f} Hz, até {freq[-1]:.0f} Hz")
for k in np.argsort(amplitude)[::-1][:4]:
    print(f"{freq[k]:6.1f} Hz   amplitude {amplitude[k]:.3f} rad/s")
```

```text
de 0.5 em 0.5 Hz, até 500 Hz
   1.0 Hz   amplitude 0.307 rad/s
  47.0 Hz   amplitude 0.196 rad/s
 141.0 Hz   amplitude 0.051 rad/s
 258.0 Hz   amplitude 0.017 rad/s
```

Os três primeiros são os que eu plantei. O quarto é ruído, várias vezes menor. No gráfico do tempo, o ruído escondia o de 141 Hz. Aqui ele não esconde, porque o ruído se espalha por mil frequências, e o tremor fica todo em uma.

## Quem é o culpado?

47 Hz é um número. Falta o nome. Quatro pistas:

| O que você vê | Suspeito |
|---|---|
| um pico em rotações por segundo do motor | motor ou roda desbalanceados |
| picos em 2×, 3× essa rotação | eixo torto, folga, algo batendo |
| um pico em rotação × número de dentes | engrenagem |
| um pico que **não muda** quando o motor muda | a estrutura, na frequência natural dela |

A última linha é o melhor teste que existe, e é de graça: **mude a rotação e veja quem anda junto**. Faça:

<cena-3d nome="quem-esta-tremendo"></cena-3d>

O pico laranja segue o motor. O outro fica parado em 60 Hz: é a haste. E quando os dois se encontram, a haste treme muito mais. É a [ressonância](/fisica/equacoes-diferenciais/), o balanço empurrado na hora certa. A solução ali não é filtro, é mecânica: outra rotação, uma haste mais dura ou uma roda balanceada.

Na conta: 47 Hz são $47\times60=2820$ rpm. Se o motor estava a 2820 rpm, achamos. E o de 141 Hz? $141/47=3$. É o mesmo motor, na terceira harmônica.

## O pico que vaza

A FFT supõe que a sua gravação se repete para sempre. Se cabem 94 voltas exatas do tremor, o fim emenda no começo. Se cabem 94 e meia, a emenda tem um pulo. Pulo é canto vivo, e canto vivo você já sabe do que é feito. O pico se espalha por todo o gráfico. É o **vazamento**.

O remédio é a **janela**: multiplicar a gravação por uma lombada que começa e termina em zero, para a emenda não ter pulo. A mais usada é a de Hann.

```python
import numpy as np

fs, N = 1000, 2000
t = np.arange(N) / fs
freq = np.fft.rfftfreq(N, 1 / fs)

def espectro(x, janela):
    return 2 * abs(np.fft.rfft(x * janela)) / janela.sum()

for f in (47.0, 47.25):
    x = np.sin(2 * np.pi * f * t)
    for nome, janela in (("sem janela", np.ones(N)), ("Hann", np.hanning(N))):
        a = espectro(x, janela)
        print(f"{f:5.2f} Hz  {nome:10}  pico {a.max():.2f}  em 55 Hz, onde não há nada, {a[freq == 55][0]:.4f}")
```

```text
47.00 Hz  sem janela  pico 1.00  em 55 Hz, onde não há nada, 0.0000
47.00 Hz  Hann        pico 1.00  em 55 Hz, onde não há nada, 0.0000
47.25 Hz  sem janela  pico 0.64  em 55 Hz, onde não há nada, 0.0190
47.25 Hz  Hann        pico 0.85  em 55 Hz, onde não há nada, 0.0001
```

Sem janela, um tremor de 47,25 Hz perde mais de um terço do pico e aparece até em 55 Hz. Com Hann, esse vazamento cai muito, e o pico fica mais perto do valor certo. O preço é um pico mais gordo: dois tremores vizinhos podem virar um só.

Repare no `janela.sum()`. A lombada diminui o sinal, e dividir por ela conserta o tamanho.

## E quando a rotação muda?

A FFT diz **quais** ritmos existem na gravação, mas não **quando**. Se o motor acelera, o pico vira um borrão. A saída é cortar a gravação em pedaços curtos e fazer uma FFT em cada um. O resultado, tempo de um lado e frequência do outro, é o **espectrograma**.

```python
import numpy as np

fs = 1000
t = np.arange(4000) / fs
rotacao = 20 + 15 * t                               # Hz: o motor acelera de 20 a 80
x = np.sin(2 * np.pi * np.cumsum(rotacao) / fs)

inteiro = 2 * abs(np.fft.rfft(x)) / x.size
print(f"FFT da gravação inteira: maior pico {inteiro.max():.2f}, e a amplitude é 1")

N = 500                                             # pedaços de 0,5 s: detalhe de 2 Hz
for inicio in range(0, 4000, 1000):
    pedaco = x[inicio:inicio + N] * np.hanning(N)
    pico = np.argmax(abs(np.fft.rfft(pedaco))) * fs / N
    print(f"em {(inicio + N / 2) / fs:.2f} s: pico em {pico:.0f} Hz, motor a {rotacao[inicio + N // 2]:.0f} Hz")
```

```text
FFT da gravação inteira: maior pico 0.08, e a amplitude é 1
em 0.25 s: pico em 24 Hz, motor a 24 Hz
em 1.25 s: pico em 38 Hz, motor a 39 Hz
em 2.25 s: pico em 54 Hz, motor a 54 Hz
em 3.25 s: pico em 68 Hz, motor a 69 Hz
```

Os erros de 1 Hz são o detalhe de 2 Hz aparecendo. Não existe almoço grátis: pedaço curto diz bem **quando** e mal **qual**. Pedaço comprido faz o contrário. É a mesma conta do $1/T$, agora doendo dos dois lados.

## Um roteiro para o seu robô

1. **Leia rápido.** Para achar até 200 Hz, leia a IMU a 1000 Hz. O filtro interno do sensor precisa estar aberto, senão ele esconde o que você procura.
2. **Guarde na memória e mande depois.** Imprimir no meio do laço cria atrasos, e atraso irregular aparece como ruído.
3. **Confira a taxa de verdade.** Se você acha que são 1000 Hz e são 950, um tremor de 47 aparece em 49,5.
4. **Grave três vezes:** motor desligado, em uma rotação e em outra.
5. **Compare.** O que estava com tudo desligado é do sensor ou da mesa. O que andou é do motor. O que ficou é da estrutura.

## Onde isso falha

- **O que passou de Nyquist mente.** Um tremor de 953 Hz, lido a 1000, aparece em 47 Hz, com cara de motor. Mude a taxa de leitura: o verdadeiro fica no lugar, e o falso anda.
- **Um tranco não é um ritmo.** Uma batida única se espalha por todas as frequências. Para ela, olhe o gráfico no tempo.
- **Tirar a média antes ajuda.** O viés do sensor aparece em 0 Hz e pode esmagar a escala do resto.
- **Achar não é consertar.** Primeiro aperte o parafuso e balanceie a roda. O filtro vem por último.

## Treino rápido

**1.** Você grava 0,5 s a 1000 Hz. Qual é a distância entre duas frequências vizinhas na FFT?

<details>

<summary>Resposta 1</summary>

$1/0{,}5=2$ Hz.

</details>

**2.** O que você muda para separar 60 Hz de 60,5 Hz: a taxa ou a duração?

<details>

<summary>Resposta 2</summary>

A duração. Precisa de pelo menos $1/0{,}5=2$ s, e um pouco mais se usar janela.

</details>

**3.** Uma roda gira a 900 rpm. Em que frequência aparece o desbalanceamento?

<details>

<summary>Resposta 3</summary>

$900/60=15$ Hz.

</details>

**4.** O motor vai de 30 para 40 Hz, e um pico continua em 85 Hz. Quem é?

<details>

<summary>Resposta 4</summary>

A estrutura, ou algo que não depende do motor, como um ventilador.

</details>

**5.** Em 2000 leituras, $|X[k]|=150$. Qual é a amplitude?

<details>

<summary>Resposta 5</summary>

$2\cdot150/2000=0{,}15$.

</details>

## Exercícios

**1.** Um motor a 3000 rpm move um pinhão de 12 dentes. Quais picos você espera? A 1000 leituras por segundo, algum aparece no lugar errado?

<details>

<summary>Resposta 1</summary>

Rotação: 50 Hz. Dentes: $50\times12=600$ Hz. O limite é 500, então o de 600 aparece em $1000-600=400$ Hz.

</details>

**2.** Calcule na mão $X[2]$ para as leituras 1, −1, 1, −1. O que esse sinal tem de especial?

<details>

<summary>Resposta 2</summary>

Para $k=2$, o carretel vale 1, −1, 1, −1. A soma é $1+1+1+1=4$. É o sinal mais rápido que cabe em quatro leituras: a frequência de Nyquist. Nela, a amplitude é $|X|/N$, sem o 2, porque não existe a outra metade.

</details>

**3.** No programa do matagal, aumente o ruído de 0,15 para 1,0. Quais picos sobrevivem? E se gravar 60 s em vez de 2?

<details>

<summary>Resposta 3</summary>

Em 2 s, o de 141 Hz se perde no meio do ruído. Em 60 s, há trinta vezes mais leituras: a amplitude do ruído em cada frequência cai por $\sqrt{30}\approx5{,}5$, e o tremor fica do mesmo tamanho. Ele volta a aparecer.

</details>

**4.** Na cena da haste, qual rotação, em rpm, você proibiria no seu robô?

<details>

<summary>Resposta 4</summary>

A que cai em cima dos 60 Hz: 3600 rpm, com uma folga para cada lado. Se precisar passar por ela, passe depressa.

</details>

**Próximo:** [5.8 · Filtros digitais: tirar o tremor sem chegar tarde](/controle/filtros-digitais/)
