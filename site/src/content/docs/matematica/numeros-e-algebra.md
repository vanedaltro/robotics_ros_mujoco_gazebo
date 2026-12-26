---
title: "1.1 · Números, unidades e álgebra"
description: "O sensor da roda informou 600 pulsos em meio segundo. O robô está rápido ou devagar?"
---

O sensor da roda informou 600 pulsos em meio segundo. O robô está rápido ou devagar?

Não dá para saber. Falta quantos pulsos formam uma volta e falta o tamanho da roda. Número sem contexto é só um número com cara de importante. Neste capítulo a gente junta as ferramentas para transformar aqueles 600 pulsos em metros por segundo: contas com frações e potências, unidades e o hábito de isolar o que se quer descobrir.

**Antes de começar:** as quatro operações e saber ler um programa curto em Python. Se ainda não instalou nada, passe por [Preparar o ambiente](/apendices/ambiente/).

## A ordem das contas

Quem programa já conhece a regra, porque o Python usa a mesma. Primeiro os parênteses, depois as potências, depois multiplicação e divisão, por fim soma e subtração.

$$
2+3\times4^2=2+3\times16=2+48=50
$$

Duas pegadinhas aparecem o tempo todo em física. A primeira é o sinal: menos vezes menos dá mais, e $-3^2$ vale $-9$, enquanto $(-3)^2$ vale 9. A segunda é a multiplicação escondida: $2ab$ significa $2\times a\times b$. Em matemática as letras vão coladas; em Python, `2ab` dá erro e você escreve `2*a*b`.

O **módulo** $|x|$ joga o sinal fora: $|-5|=5$. É o `abs(x)`. Ele responde "qual o tamanho?", sem dizer para que lado.

## Frações: uma divisão que ainda não foi feita

$\tfrac{3}{4}$ é 3 dividido por 4, ou seja, 0,75. A vantagem de não dividir logo é que a fração não arredonda.

Para **somar**, as duas precisam falar da mesma fatia. Um décimo mais um quinto: um quinto são dois décimos, então

$$
\frac1{10}+\frac15=\frac1{10}+\frac2{10}=\frac3{10}.
$$

Para **multiplicar**, multiplique em cima e embaixo. Para **dividir**, multiplique pela fração virada:

$$
\frac23\times\frac45=\frac8{15},\qquad \frac{2}{3}\div\frac{4}{5}=\frac23\times\frac54=\frac{10}{12}=\frac56.
$$

Por que virar? Dividir por meio é perguntar quantas metades cabem. Em 3 cabem 6 metades, e $3\div\tfrac12=3\times2=6$.

E quando dá para cortar? Só quando o termo **multiplica** tudo em cima e tudo embaixo. Em $\tfrac{6x}{3}$ sobra $2x$. Em $\tfrac{6+x}{3}$ o 6 não pode ser cortado sozinho: o certo é $2+\tfrac x3$.

**Porcentagem** é fração com denominador 100: 30% de 12 V são $0{,}30\times12=3{,}6$ V. E grandezas proporcionais se resolvem com duas frações iguais, a velha regra de três. Se 40 pulsos valem 3 cm, 100 pulsos valem $x$ com $x/100=3/40$, isto é, 7,5 cm.

Antes de armar as frações, pergunte: se um dobra, o outro dobra ou cai pela metade? Um robô varre o galpão em 6 h; dois robôs iguais varrem em 3 h. Aqui quem fica igual é a **multiplicação**, $1\times6=2\times3$. Com três robôs, $3x=6$ e são 2 h.

## Potências, raízes e dez elevado a alguma coisa

$2^3$ é $2\times2\times2=8$. Conte os fatores e as regras aparecem sozinhas:

| Regra | Por quê | Exemplo |
|---|---|---|
| $a^m a^n=a^{m+n}$ | junta os fatores | $2^3\cdot2^2=2^5=32$ |
| $a^m/a^n=a^{m-n}$ | cancela os fatores | $2^5/2^2=2^3=8$ |
| $(a^m)^n=a^{mn}$ | $n$ grupos de $m$ fatores | $(2^3)^2=2^6=64$ |
| $a^0=1$ | é $a^m/a^m$, com $a\ne0$ | $7^0=1$ |
| $a^{-n}=1/a^n$ | continua a escadinha para baixo | $10^{-3}=0{,}001$ |
| $a^{1/2}=\sqrt a$ | ao quadrado, volta a $a$ | $9^{1/2}=3$ |

Cuidado com uma tentação: $\sqrt{a+b}$ **não** é $\sqrt a+\sqrt b$. Teste com 9 e 16. $\sqrt{25}=5$, mas $3+4=7$.

Números muito grandes ou muito pequenos ficam legíveis em potências de dez. Um capacitor de 0,0000047 F vira $4{,}7\times10^{-6}$ F, que em Python se escreve `4.7e-6`. Os prefixos são apelidos para essas potências:

| Prefixo | Símbolo | Vale | Onde você vai encontrar |
|---|---|---|---|
| giga | G | $10^9$ | GHz do processador, GPa da rigidez dos materiais |
| mega | M | $10^6$ | MHz de um microcontrolador |
| quilo | k | $10^3$ | kg, kHz |
| mili | m | $10^{-3}$ | ms do ciclo de controle, mm |
| micro | µ | $10^{-6}$ | µs de um pulso, µF |

## Unidade também faz conta

Uma grandeza é um valor **com** uma unidade. Este livro usa o Sistema Internacional: metro (m), segundo (s) e quilograma (kg). Se a entrada vier em centímetros, converta antes de usar a equação. Um programa que lê 10 cm como 10 m erra por um fator de cem, e com total convicção.

Para converter, multiplique por uma fração que vale 1 e deixe as unidades se cancelarem como se fossem letras:

$$
36\ \frac{\rm km}{\rm h}\times\frac{1000\ \rm m}{1\ \rm km}\times\frac{1\ \rm h}{3600\ \rm s}=10\ \frac{\rm m}{\rm s}.
$$

Isso rende um teste gratuito para qualquer fórmula. Só dá para somar coisas de mesma natureza: metro com metro, nunca metro com segundo. Suponha que alguém escreveu a posição de um carrinho assim, com $s_0$ em metros, $v_0$ em m/s, $a$ em m/s² e $t$ em segundos:

$$
s=s_0+v_0t+a\,t.
$$

O primeiro termo está em metros. O segundo, em (m/s)·s, que dá metros. O terceiro, em (m/s²)·s, que dá m/s. Pronto, tem um erro ali, e você nem precisou saber física. Falta mais um fator $t$: o termo certo tem $at^2$.

:::note

A análise de unidades pega a potência errada, mas não pega o coeficiente. Ela não distingue $at^2$ de $\tfrac12at^2$. Quem resolve isso é a integral, em [Integrais: somar pequenos pedaços](/matematica/integrais/).

:::

## Letras no lugar de números

Uma variável é o nome de uma quantidade, igual a uma variável no código. A diferença está no sinal de igual. Em Python, `x = 3` é uma ordem: guarde 3 em `x`. Em matemática, $3v=6$ é uma **afirmação**: os dois lados são o mesmo número. Resolver é descobrir que valor de $v$ torna a afirmação verdadeira.

Pense numa balança em equilíbrio. Tudo o que você faz de um lado, faz do outro, e ela continua equilibrada. Um robô anda 6 m em 3 s com velocidade constante $v$:

$$
3v=6\quad\Longrightarrow\quad \frac{3v}{3}=\frac63\quad\Longrightarrow\quad v=2\ \text{m/s}.
$$

Confira colocando de volta: $3\times2=6$. Esse passo final vale ouro, porque transforma "acho que é 2" em "é 2".

Agora uma com mais etapas. O robô saiu da posição 1 m, anda a 2 m/s e quer saber quando chega a 7 m. Desfaça as operações de fora para dentro:

$$
\begin{aligned}
1+2t&=7\\
2t&=7-1=6 &&\text{(tirei 1 dos dois lados)}\\
t&=3\ \text{s} &&\text{(dividi os dois lados por 2)}
\end{aligned}
$$

A mesma conta, agora na balança. Tire peso de um lado só e veja a afirmação deixar de ser verdade.

<cena-3d nome="balanca-de-equacao"></cena-3d>

Funciona igual quando só há letras. Da relação $s=r\theta$, com $r$ diferente de zero, tiramos $\theta=s/r$. (A letra $\theta$ se lê "teta"; o alfabeto grego está em [Símbolos, unidades e convenções](/apendices/simbolos/).) Tratar letra como número que você ainda não conhece é metade da álgebra.

E se a letra aparece dos dois lados? Junte-a em um só. Um robô a 5 m/s persegue outro que está 6 m à frente e anda a 2 m/s. Ele alcança quando as posições são iguais:

$$
5t=6+2t\quad\Longrightarrow\quad 3t=6\quad\Longrightarrow\quad t=2\ \text{s}.
$$

Tirei $2t$ dos dois lados e depois dividi por 3. Confira: $5\times2=10$ e $6+2\times2=10$.

### Abrir e fechar parênteses

Multiplicar uma soma é multiplicar cada parcela. Isso se chama distribuir:

$$
r(a+b)=ra+rb.
$$

Lido da direita para a esquerda, é **fatorar**: achar o que se repete e colocar em evidência. Em $4x^2+6x$, o $2x$ está nas duas parcelas: $4x^2+6x=2x(2x+3)$. Para conferir, abra de volta. O caso que mais aparece é o quadrado da soma:

$$
(a+b)^2=(a+b)(a+b)=a^2+ab+ba+b^2=a^2+2ab+b^2.
$$

Aquele $2ab$ no meio é o termo que todo mundo esquece. Teste com 3 e 4: $7^2=49$ e $9+24+16=49$. Sem o 24, não fecha. Um parente próximo é $(a+b)(a-b)=a^2-b^2$.

### Quando a incógnita aparece ao quadrado

Uma bola lançada para cima tem altura $h=8t-5t^2$, em metros, com $t$ em segundos (a gravidade foi arredondada para 10 m/s²). Quando ela passa por 3 m? Junte tudo de um lado:

$$
5t^2-8t+3=0.
$$

Não dá para isolar $t$ direto, porque ele aparece duas vezes. O truque é juntar as duas aparições em uma. Divida tudo por 5 e passe o número solto para o outro lado:

$$
t^2-1{,}6t=-0{,}6.
$$

Agora lembre do quadrado, desta vez com sinal de menos: $(t-0{,}8)^2=t^2-1{,}6t+0{,}64$. O lado esquerdo já é quase isso, só falta o 0,64. Some 0,64 aos dois lados:

$$
(t-0{,}8)^2=0{,}04\quad\Longrightarrow\quad t-0{,}8=\pm0{,}2\quad\Longrightarrow\quad t=0{,}6\ \text{s}\ \text{ ou }\ t=1\ \text{s}.
$$

O $\pm$ aparece porque $0{,}2$ e $-0{,}2$ têm o mesmo quadrado. E o 0,8 é a metade de 1,6. Isso se chama **completar o quadrado**. Repetindo os mesmos passos com letras, para $at^2+bt+c=0$ com $a\ne0$, sai uma fórmula que serve para todas:

$$
\left(t+\frac{b}{2a}\right)^2=\frac{b^2-4ac}{4a^2}\quad\Longrightarrow\quad t=\frac{-b\pm\sqrt{b^2-4ac}}{2a}.
$$

Confira com a nossa: $a=5$, $b=-8$ e $c=3$. O que está dentro da raiz se chama **discriminante** e vale $64-60=4$. Então $t=(8\pm2)/10$, os mesmos 0,6 s e 1 s. Duas respostas, e as duas fazem sentido: a bola passa por 3 m subindo e de novo descendo.

Se o discriminante for negativo, nenhum número real resolve. Pergunte quando essa bola chega a 10 m. A equação vira $5t^2-8t+10=0$, o discriminante é $64-200=-136$, e a matemática responde, educadamente, "nunca". Isso volta em [Números complexos, Laplace e função de transferência](/fisica/laplace/), onde um discriminante negativo aparece em sistemas que oscilam.

## Os 600 pulsos, enfim

O encoder, ou seja, o sensor que conta pedacinhos de giro, dá 1.200 pulsos por volta. A roda tem raio de 10 cm. Em uma volta sem escorregar, o robô avança o contorno da roda, que mede $2\pi r$. O número $\pi\approx3{,}1416$ é quantas vezes o diâmetro cabe no contorno de qualquer círculo.

![Uma volta da roda: o trecho laranja no chão tem o comprimento do contorno. A numeração na imagem é de uma edição anterior.](/midia/roda.png)

Faça em três passos, olhando as unidades:

$$
\frac{600\ \text{pulsos}}{1200\ \text{pulsos/volta}}=0{,}5\ \text{volta},\qquad 0{,}5\times2\pi\times0{,}10\ \text{m}=0{,}314\ \text{m},\qquad \frac{0{,}314\ \text{m}}{0{,}5\ \text{s}}=0{,}628\ \text{m/s}.
$$

Velocidade de passeio. [O filme mostra a roda andando](/midia/robotica-manim.mp4), logo no começo.

```python
import math

pulsos = 600
pulsos_por_volta = 1200
tempo_s = 0.5
raio_m = 0.10

voltas = pulsos / pulsos_por_volta
avanco_m = voltas * 2 * math.pi * raio_m
velocidade_m_s = avanco_m / tempo_s

print("voltas:", voltas)
print("avanço (m):", round(avanco_m, 4))
print("velocidade (m/s):", round(velocidade_m_s, 4))
```

```text
voltas: 0.5
avanço (m): 0.3142
velocidade (m/s): 0.6283
```

Repare nos nomes: `raio_m`, `tempo_s`. Colocar a unidade no nome da variável custa duas letras e evita uma tarde perdida.

**Mude e preveja.** Troque o raio para `10`, fingindo que esqueceu de converter centímetros. Antes de rodar, diga por quanto a velocidade vai ser multiplicada. Depois imagine um robô de bancada a 63 m/s, que são mais de 200 km/h.

<details>

<summary>O que aconteceu aqui</summary>

Multiplica por 100: a velocidade vai de 0,63 para 63 m/s. O computador não reclama de nada. Quem tem que estranhar é você.

</details>

## O computador também faz álgebra

A biblioteca SymPy trabalha com letras, sem trocar por números. Ela é ótima para **conferir** o que você fez à mão.

```python
import sympy as sp

s, r, theta, a, b = sp.symbols("s r theta a b", positive=True)

print(sp.Rational(1, 10) + sp.Rational(1, 5))
print(sp.solve(sp.Eq(s, r * theta), r))
print(sp.expand(r * (a + b)))
print(sp.factor(r * a + r * b))
```

```text
3/10
[s/theta]
a*r + b*r
r*(a + b)
```

`Rational(1, 10)` guarda a fração exata. O `0.1` comum é um número binário que chega perto, por isso `0.1 + 0.2` em Python não é exatamente `0.3`. E a fórmula da equação do segundo grau cabe em poucas linhas:

```python
import math

def bhaskara(a, b, c):
    delta = b**2 - 4 * a * c
    if delta < 0:
        return []
    raiz = math.sqrt(delta)
    return [(-b - raiz) / (2 * a), (-b + raiz) / (2 * a)]

print(bhaskara(5, -8, 3))
print(bhaskara(1, 2, 5))
```

```text
[0.6, 1.0]
[]
```

O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) reúne contas simbólicas como essas para vários assuntos do livro.

## Onde isso falha

A conta dos pulsos supõe que o pneu não escorrega. Levante o robô da mesa e ligue o motor: o encoder conta voltas, o programa anuncia 0,63 m/s e o robô está parado na sua mão. A álgebra está certa. A hipótese é que não vale mais. Guarde esse incômodo, porque ele volta em [Odometria e o erro que se acumula](/robos-moveis/odometria/).

## Treino rápido

Faça no papel, sem calculadora. Se errar três ou mais, volte na seção correspondente e refaça amanhã. Álgebra é igual a teclado: vem com repetição.

1. $5-2\times(3-7)$
2. $\tfrac34+\tfrac16$
3. $\tfrac{5}{6}\div\tfrac{10}{3}$
4. $2^4\cdot2^{-1}$
5. $3\times10^{-3}\times2\times10^{5}$
6. 72 km/h em m/s
7. 250 ms em segundos
8. Resolva $4x-3=13$
9. Resolva $\tfrac{x}{5}+2=6$
10. Resolva $3(x-2)=x+4$
11. Abra $(x+5)^2$
12. Fatore $6x^2+9x$
13. 15% de 80
14. Três baterias duram 4 h. Com o mesmo consumo, quanto duram cinco?

<details>
<summary>Respostas do treino</summary>

1. $5-2\times(-4)=5+8=13$
2. $\tfrac9{12}+\tfrac2{12}=\tfrac{11}{12}$
3. $\tfrac56\times\tfrac3{10}=\tfrac{15}{60}=\tfrac14$
4. $2^3=8$
5. $6\times10^2=600$
6. $72\times1000/3600=20$ m/s, o mesmo que dividir por 3,6
7. 0,25 s
8. $4x=16$, logo $x=4$
9. $x/5=4$, logo $x=20$
10. $3x-6=x+4$, então $2x=10$ e $x=5$
11. $x^2+10x+25$
12. $3x(2x+3)$
13. 12
14. $4\times5/3\approx6{,}67$ h, ou 6 h 40 min

</details>

## Exercícios

**1.** Um motor gira a 60 rpm (voltas por minuto) e a roda tem 10 cm de raio. Quantas voltas por segundo são? Qual a velocidade do robô, sem escorregar?

<details>
<summary>Resposta 1</summary>

60 voltas em 60 s dão 1 volta por segundo. Cada volta avança $2\pi\times0{,}10=0{,}628$ m. A velocidade é 0,628 m/s.

</details>

**2.** Isole a corrente $i$ em $V=Ri+k_e\omega$. Você ainda não precisa saber o que as letras significam (é a equação de um motor).

<details>
<summary>Resposta 2</summary>

Tire $k_e\omega$ dos dois lados: $V-k_e\omega=Ri$. Divida por $R$, que não é zero: $i=(V-k_e\omega)/R$. O erro comum é dividir só o $V$. A divisão vale para o lado inteiro.

</details>

**3.** Um colega escreveu que a energia do robô é $E=mv+mgh$, com $m$ em kg, $v$ em m/s, $g$ em m/s² e $h$ em m. Encontre o termo suspeito sem saber nada de energia.

<details>
<summary>Resposta 3</summary>

$mgh$ está em kg·m²/s². $mv$ está em kg·m/s. São naturezas diferentes e não podem ser somadas. Falta um fator de velocidade no primeiro termo: ele deve ter $mv^2$. As unidades não contam que o coeficiente é $\tfrac12$.

</details>

**4.** Um robô a 2 m/s freia perdendo 0,5 m/s a cada segundo. A posição durante a frenagem é $s=2t-0{,}25t^2$. Em que instante ele passa por 3 m? Há duas soluções; qual delas serve?

<details>
<summary>Resposta 4</summary>

$0{,}25t^2-2t+3=0$. Multiplique por 4: $t^2-8t+12=0$. O discriminante é $64-48=16$ e $t=(8\pm4)/2$, que dá 2 s e 6 s. O robô para em $2/0{,}5=4$ s. Depois disso a fórmula o faria andar de ré, o que não acontece numa frenagem. Só 2 s serve. A matemática devolve candidatos; a física escolhe.

</details>

**5.** Dois robôs: a soma das massas é 10 kg e a diferença é 4 kg. Qual a massa de cada um? (Duas incógnitas, duas equações.)

<details>
<summary>Resposta 5</summary>

Com $a+b=10$ e $a-b=4$, some as duas equações: $2a=14$ e $a=7$ kg. Então $b=3$ kg. Confira: $7-3=4$. Em [Matrizes e sistemas lineares](/matematica/matrizes/) isso vira um método.

</details>

**6.** Programe `rpm_para_m_s(rpm, raio_m)` e teste com o exercício 1. Que valor deve sair para −30 rpm?

<details>
<summary>Resposta 6</summary>

`return rpm / 60 * 2 * math.pi * raio_m`. Com 60 rpm e 0,10 m sai 0,628. Com −30 rpm sai −0,314 m/s: o sinal indica marcha à ré. Se a sua função perdeu o sinal, procure um `abs` sobrando.

</details>

**Próximo:** [1.2 · Funções e gráficos](/matematica/funcoes-e-graficos/)
