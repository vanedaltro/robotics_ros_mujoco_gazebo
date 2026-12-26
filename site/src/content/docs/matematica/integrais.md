---
title: "1.10 · Integrais: somar pequenos pedaços"
description: "O robô anotou a velocidade durante três segundos e esqueceu de anotar onde estava. Dá para descobrir quanto ele andou?"
---

O robô anotou a velocidade durante três segundos e esqueceu de anotar onde estava. Dá para descobrir quanto ele andou?

Com velocidade constante seria uma multiplicação. Como ela muda, a gente corta o tempo em pedaços tão curtos que, dentro de cada um, ela quase não muda. Multiplica em cada pedaço e soma tudo. Se você já escreveu `total += v * dt`, você já integrou. Só faltou contar para a família.

**Antes de começar:** as derivadas mais comuns, de [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/), e a exponencial, de [Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/).

## Retângulos de tempo

A velocidade é $v(t)=2t$ m/s, de 0 a 3 s. Corte em três fatias de 1 s e use a velocidade do início de cada uma: 0, 2 e 4 m/s. O deslocamento estimado é $0+2+4=6$ m.

Cada parcela $v\,\Delta t$ é a área de um retângulo no gráfico da velocidade. A soma é uma área em forma de escada, abaixo da reta verdadeira. Fatias mais finas, degraus menores:

```python
def velocidade(t):
    return 2 * t

T = 3
for n in [3, 10, 100, 1000]:
    dt = T / n
    soma = 0.0
    for k in range(n):
        soma += velocidade(k * dt) * dt
    print(n, round(soma, 4), "falta", round(9 - soma, 4))
```

```text
3 6.0 falta 3.0
10 8.1 falta 0.9
100 8.91 falta 0.09
1000 8.991 falta 0.009
```

A soma vai para 9 m, que é a área do triângulo de base 3 s e altura 6 m/s: $3\times6/2$. A unidade também fecha, porque m/s vezes s dá m.

<cena-3d nome="area-vira-caminho"></cena-3d>

![A área sob a velocidade é o deslocamento: 9 m neste triângulo.](/midia/calculo.png)

[Veja a área crescer em 8 segundos](/midia/calculo.mp4). A figura abaixo mostra a mesma ideia com outra velocidade.

![A área acumulada até cada instante vira o deslocamento. A numeração na imagem é de uma edição anterior.](/midia/b04.png)

[Trecho aos 01:12 do filme](/midia/robotica-manim.mp4).

Esse valor de chegada, quando as fatias ficam infinitamente finas, é a **integral**. Escreve-se

$$
\int_0^32t\,dt=9.
$$

O $\int$ é um S esticado, de soma. O $dt$ é a largura da fatia. Os números embaixo e em cima são o começo e o fim do `for`. Com um tempo final $T$ qualquer, o triângulo tem base $T$ e altura $2T$, e a área é $T^2$.

<details>
<summary>Quer ver o limite provado, sem usar o triângulo? (Pode pular)</summary>

O símbolo $\sum$ é um `for` que acumula. Com $\Delta t=T/n$, a soma dos retângulos é

$$
S_n=\sum_{k=0}^{n-1}2(k\Delta t)\Delta t=2(\Delta t)^2\,(0+1+\cdots+(n-1)).
$$

Para somar de 0 a $n-1$, escreva a lista na ida e na volta: cada par dá $n-1$, há $n$ pares, e contamos tudo duas vezes. A soma é $n(n-1)/2$. Então

$$
S_n=2\,\frac{T^2}{n^2}\cdot\frac{n(n-1)}{2}=T^2\left(1-\frac1n\right)\ \longrightarrow\ T^2.
$$

</details>

## O atalho: desfazer a derivada

Somar retângulos à mão cansa. Repare numa coincidência: $T^2$ tem derivada $2T$, a velocidade de onde saímos.

Teste com números. Até 3 s a área é 9. Até 3,1 s é $3{,}1^2=9{,}61$. Em 0,1 s ela ganhou 0,61, ou seja, cresceu a 6,1 por segundo. E a velocidade em 3 s é 6. Com um passo menor, até 3,01 s, dá 6,01. A área cresce no ritmo da altura da curva.

Não é coincidência. Agora com letras: chame de $A(T)$ a área acumulada até $T$. Avance um pouquinho $h$. A área ganha uma tira de largura $h$ e altura praticamente $v(T)$. Então $(A(T+h)-A(T))/h\approx v(T)$, e no limite $A'(T)=v(T)$. **Derivar a área acumulada devolve a função.** É o teorema fundamental do cálculo:

$$
\int_a^bf(t)\,dt=F(b)-F(a),\qquad\text{com }F'=f.
$$

$F$ se chama **primitiva** de $f$. Achar primitivas é ler a tabela de derivadas da direita para a esquerda:

| Função | Uma primitiva |
|---|---|
| $t^n$, com $n\ne-1$ | $t^{n+1}/(n+1)$ |
| $1/t$ | $\ln\lvert t\rvert$ |
| $e^{kt}$ | $e^{kt}/k$ |
| $\operatorname{sen}t$ | $-\cos t$ |
| $\cos t$ | $\operatorname{sen}t$ |

Exemplo: $\int_0^2(3t^2+1)\,dt=\big[t^3+t\big]_0^2=10-0=10$. Para conferir uma primitiva, derive. Sempre dá para verificar.

### O que a integral não sabe

Dois robôs em ruas paralelas podem ter a mesma velocidade o tempo todo e nunca estar no mesmo lugar. A derivada apaga constantes, e a volta não as recupera. Por isso a primitiva vem com $+C$, e quem define o $C$ é a **condição inicial**.

Com $v=4t$ e partida em $s_0=3$ m, $s(t)=3+2t^2$. Em 2 s, $3+8=11$ m.

Integre uma aceleração constante duas vezes e você ganha a fórmula mais famosa da escola, com o $\tfrac12$ explicado:

$$
v(t)=v_0+at,\qquad x(t)=x_0+v_0t+\tfrac12at^2.
$$

## Ir e voltar: deslocamento ou distância?

Um robô sai de 1 m com $v(t)=-2+2t$. Ele vai para trás, para em 1 s e volta. Entre 0 e 2 s, a área negativa cancela a positiva: **deslocamento** zero. Mas o pneu gastou. A **distância** é a integral do módulo da velocidade:

```python
import numpy as np

t = np.linspace(0, 2, 2001)
v = -2 + 2 * t
deslocamento = np.trapezoid(v, t)
distancia = np.trapezoid(np.abs(v), t)
print("deslocamento:", round(deslocamento, 6), "distância:", round(distancia, 6))
```

```text
deslocamento: 0.0 distância: 2.0
```

No papel, separe onde a velocidade troca de sinal: 1 m para trás de 0 a 1 s, 1 m para a frente de 1 a 2 s.

Volte à cena lá de cima, troque a velocidade e veja o robô dar ré enquanto a área desce.

## Integrar medições

Com dados, não há fórmula para achar primitiva. Há uma lista. Em vez de retângulos, use **trapézios**: a média das duas pontas vezes a largura. A reta que liga as amostras acompanha melhor a curva.

Uma roda com 10 cm de raio acelera segundo $\omega=4\pi t$ rad/s. A borda anda a $v=r\omega$, raio vezes giro, então a velocidade é $0{,}1\times4\pi t=0{,}4\pi t$ m/s, e em 1 s o avanço exato é $0{,}2\pi=0{,}62832$ m, uma volta:

```python
import numpy as np

raio = 0.10
t = np.linspace(0, 1, 101)
omega = 4 * np.pi * t
v = raio * omega
avanco = np.sum((v[1:] + v[:-1]) / 2 * np.diff(t))
print(round(avanco, 4), round(2 * np.pi * raio, 4))
```

```text
0.6283 0.6283
```

Para uma reta o trapézio é exato. `np.trapezoid` faz essa soma pronta; em NumPy anterior ao 2.0 o nome é `np.trapz`.

**Mude e preveja.** Use só 5 pontos em `linspace`. O resultado muda? Agora troque `omega` por `4 * np.pi * t**2` e compare 5 com 101 pontos.

<details>

<summary>O que aconteceu aqui</summary>

Com a reta, nada muda: 5 pontos dão os mesmos 0,6283. O trapézio é exato em linha reta.

Com a curva, 5 pontos dão 0,432 e 101 dão 0,4189. Os trapézios passam por cima da curva e contam área a mais. Mais pontos, menos sobra.

</details>

## Duas manobras para integrais teimosas

Pode pular na primeira leitura. Você vai precisar delas em [Equações diferenciais ordinárias](/matematica/edo/), e dá para voltar aqui nessa hora.

**Substituição** é a regra da cadeia ao contrário. Procure uma função e, do lado, a derivada dela. Em $\int2t\cos(t^2)\,dt$, chame $u=t^2$; então $du=2t\,dt$ e sobra $\int\cos u\,du=\operatorname{sen}(t^2)+C$.

**Por partes** é a regra do produto ao contrário:

$$
\int u\,dv=uv-\int v\,du.
$$

Serve para trocar uma integral chata por outra melhor. Suponha que a potência de um atuador siga $te^{-t}$. A energia entre 0 e 2 s pede $u=t$ e $dv=e^{-t}dt$, com $v=-e^{-t}$:

$$
\int_0^2te^{-t}dt=\big[-te^{-t}\big]_0^2+\int_0^2e^{-t}dt=-2e^{-2}+1-e^{-2}=1-3e^{-2}\approx0{,}594.
$$

## Somar em duas direções

Uma carga tem base de 1 m por 1 m, e a altura cresce de um canto ao outro: $h(x,y)=1+x+y$ metros. Qual o volume, e onde ela se equilibra?

![A carga de espessura variável: 1 m num canto e 3 m no canto oposto.](/midia/c16.png)

Comece pela borda da frente, $y=0$. A área desse perfil é uma integral comum: $\int_0^1(1+x)\,dx=1{,}5$ m².

![A área do perfil cresce conforme a borda laranja avança.](/midia/c17.png)

Com retângulos pela esquerda, sobra um triângulo de fora em cada faixa.

![Retângulos no perfil: quanto mais faixas, menor a sobra.](/midia/c18.png)

Agora divida a base nos dois sentidos. Cada quadradinho sustenta uma coluna de volume $h\,\Delta x\,\Delta y$.

![Do retângulo ao prisma: a carga vira um conjunto de colunas.](/midia/c19.png)

Com $n$ divisões por lado, a soma dá $2-1/n$, que tende a 2 m³.

![Os degraus das colunas se aproximam da rampa verdadeira.](/midia/c20.png)

Escolha quantas colunas e veja quanto ainda falta.

<cena-3d nome="colunas-e-volume"></cena-3d>

Para a conta exata, integre uma direção por vez, como dois `for` aninhados. Na de dentro, $y$ fica parado:

$$
A(y)=\int_0^1(1+x+y)\,dx=\tfrac32+y,\qquad V=\int_0^1\left(\tfrac32+y\right)dy=2\ \text{m}^3.
$$

![Cada fatia tem uma área, que vai de 1,5 a 2,5 m² ao longo de y.](/midia/c21.png)

Com densidade uniforme de 3 kg/m³, a massa é 6 kg.

![O volume acumulado vira massa quando multiplicado pela densidade.](/midia/c22.png)

### Onde apoiar

O ponto de equilíbrio é a média das posições, com peso maior onde há mais massa.

Comece com dois pesos numa régua sem massa: 1 kg em 0 m e 3 kg em 1 m. A média ponderada é $(1\times0+3\times1)/4=0{,}75$ m, mais perto do pesado. Com a carga é igual, só que há infinitos pesinhos, e a soma vira integral:

$$
\bar x=\frac{\int x\,dm}{\int dm}=\frac{1}{2}\int_0^1\!\!\int_0^1x\,(1+x+y)\,dx\,dy=\frac12\cdot\frac{13}{12}=\frac{13}{24}\ \text{m}.
$$

Aqui $dm$ é a massa de uma coluna fininha: densidade vezes $h\,dx\,dy$. Com densidade igual em todo lugar, ela aparece em cima e embaixo e cancela. Sobra o volume, 2 m³, no denominador.

A conta do 13/12, uma direção por vez: em $x$, $\int_0^1(x+x^2+xy)\,dx=\tfrac12+\tfrac13+\tfrac y2=\tfrac56+\tfrac y2$. Em $y$, $\int_0^1\left(\tfrac56+\tfrac y2\right)dy=\tfrac56+\tfrac14=\tfrac{13}{12}$.

Por simetria, $\bar y$ é igual. O apoio fica 4,17 cm além do meio da base. Se a densidade variasse, ela entraria nas duas integrais.

![A projeção do centro de massa fica um pouco além do centro da base.](/midia/c23.png)

```python
import sympy as sp

t = sp.Symbol("t", real=True)
print(sp.integrate(2 * t * sp.cos(t**2), t))
print(sp.integrate(t * sp.exp(-t), (t, 0, 2)))

x, y = sp.symbols("x y", real=True)
altura = 1 + x + y
volume = sp.integrate(altura, (x, 0, 1), (y, 0, 1))
centro = sp.integrate(x * altura, (x, 0, 1), (y, 0, 1)) / volume
print("volume:", volume, "centro:", centro)

for n in [4, 16, 64]:
    soma = sum(1 + i / n + j / n for i in range(n) for j in range(n)) / n**2
    print(n * n, "prismas:", soma)
```

```text
sin(t**2)
1 - 3*exp(-2)
volume: 2 centro: 13/24
16 prismas: 1.75
256 prismas: 1.9375
4096 prismas: 1.984375
```

O filme [Integrais em 3D](/midia/hd-03-integrais-3d.mp4) percorre essa carga do começo ao fim. O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) traz as mesmas contas em SymPy, e [Fundamentos.zip](/midia/fundamentos.zip), o código da primeira animação. Centro de massa volta com forças em [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/), e regiões redondas em [Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/).

## Onde isso falha

Integrar limpa ruído que sobe e desce, mas acumula **erro constante**. Um sensor de rotação com desvio de 0,5° por segundo, parado na mesa, afirma ter girado 30° em um minuto. E se você integra aceleração duas vezes, um desvio $b$ vira erro de posição $\tfrac12bt^2$. Com 0,05 m/s², são 90 m em um minuto. Por isso ninguém localiza um robô só com acelerômetro barato. O conserto começa em [Ruído e calibração](/estimacao/ruido-e-calibracao/).

## Treino rápido

1. $\int_0^45\,dt$
2. $\int_0^3t^2\,dt$
3. $\int_1^2(6t^2-2)\,dt$
4. $\int_0^\pi\operatorname{sen}t\,dt$
5. $\int_0^{2\pi}\operatorname{sen}t\,dt$
6. $\int_0^\infty e^{-2t}\,dt$ (o limite quando o fim cresce)
7. $\int_1^e\tfrac1t\,dt$
8. Primitiva de $\cos(3t)$
9. $\int_0^12t\,e^{t^2}dt$
10. A unidade da integral de uma força (N) no tempo (s)

<details>
<summary>Respostas do treino</summary>

1. 20
2. 9
3. $[2t^3-2t]_1^2=12-0=12$
4. 2
5. 0: as áreas se cancelam
6. $1/2$
7. 1
8. $\operatorname{sen}(3t)/3+C$
9. $e-1\approx1{,}718$, com $u=t^2$
10. N·s, que é kg·m/s, a unidade de quantidade de movimento

</details>

## Exercícios

**1.** Um robô parte do repouso com aceleração de 0,5 m/s² por 4 s, mantém a velocidade por 6 s e freia até parar em 2 s. Quanto andou?

<details>
<summary>Resposta 1</summary>

A velocidade máxima é 2 m/s. O gráfico é um trapézio: $\tfrac12\cdot4\cdot2+6\cdot2+\tfrac12\cdot2\cdot2=4+12+2=18$ m.

</details>

**2.** Na soma pela esquerda de $2t$ em 3 s, quantas fatias dão erro menor que 1 cm?

<details>
<summary>Resposta 2</summary>

O erro é $9/n$. De $9/n<0{,}01$ sai $n>900$. Dobrar $n$ só divide o erro por dois; o trapézio acertaria com uma fatia.

</details>

**3.** Com $x_0=1$ m, $v_0=-2$ m/s e $a=2$ m/s², calcule posição, deslocamento e distância em 3 s.

<details>
<summary>Resposta 3</summary>

$x(3)=1-6+9=4$ m, deslocamento 3 m. Ele recua 1 m até $t=1$ s e depois avança de 0 a 4 m. Distância 5 m.

</details>

**4.** A velocidade medida a cada 0,5 s foi 0; 0,4; 0,9; 1,1; 1,0 m/s. Estime o deslocamento por trapézios.

<details>
<summary>Resposta 4</summary>

As pontas valem metade: $0{,}5\times(0/2+0{,}4+0{,}9+1{,}1+1{,}0/2)=0{,}5\times2{,}9=1{,}45$ m.

</details>

**5.** Uma placa de 1 m por 1 m tem altura constante e densidade $\rho=1+2x$ kg/m². Encontre a massa e $\bar x$.

<details>
<summary>Resposta 5</summary>

$m=\int_0^1(1+2x)dx=2$ kg. O momento é $\int_0^1x(1+2x)dx=\tfrac12+\tfrac23=\tfrac76$. Logo $\bar x=7/12\approx0{,}583$ m, puxado para o lado mais denso.

</details>

**6.** Um motor recebe degrau e sua velocidade é $2(1-e^{-t})$ m/s. Quanto o robô andou em 5 s, e quanto perdeu em relação a um motor instantâneo?

<details>
<summary>Resposta 6</summary>

$\int_0^52(1-e^{-t})dt=10-2(1-e^{-5})\approx8{,}013$ m. O instantâneo faria 10 m. A perda tende a $2\tau=2$ m: a constante de tempo é, literalmente, o atraso que nunca se recupera.

</details>

**Próximo:** [1.11 · Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/)
