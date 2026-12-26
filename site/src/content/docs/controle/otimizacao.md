---
title: "5.11 · Otimização: gradiente, Newton e Gauss–Newton"
description: "Você está numa montanha, com neblina, e quer chegar ao vale. Não enxerga nada além dos pés. O que dá para fazer? Sentir para que lado o chão desce e dar um passo."
---

Você está numa montanha, com neblina, e quer chegar ao vale. Não enxerga nada além dos pés. O que dá para fazer? Sentir para que lado o chão desce e dar um passo.

Isso é o método do gradiente, e é com ele que se treina uma rede neural. Mas o tamanho do passo faz toda a diferença. Um passo grande demais, e você sai do vale voando pelo outro lado. Vamos ver isso com números, depois conhecer dois métodos mais espertos, e no fim ajustar o modelo de um motor.

**Antes de começar:** [Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/) e [mínimos quadrados](/matematica/minimos-quadrados/).

## Descer sentindo o chão

O nosso vale é $f(x,y)=x^2+4y^2$. O fundo está em (0, 0). Ele é quatro vezes mais íngreme na direção $y$. O gradiente junta as duas inclinações:

$$
\nabla f=\begin{bmatrix}2x\\8y\end{bmatrix}
$$

Ele aponta para onde a função **sobe** mais rápido, então andamos no sentido contrário. Com passo $\eta$ (a letra grega eta, também chamada de taxa de aprendizado):

$$
p^+=p-\eta\,\nabla f
$$

Um passo na mão, a partir de (1,5; 1,2) e com $\eta=0{,}19$. O gradiente é (3; 9,6). O ponto novo é (1,5 − 0,57; 1,2 − 1,824) = (0,93; −0,624).

Repare: em $x$ avançamos com calma, em $y$ passamos do fundo e fomos parar do outro lado. O caminho faz zigue-zague.

![Gradiente em zigue-zague e Newton em linha direta](/midia/d30.png)

*O vale é estreito em y. O gradiente oscila entre as paredes; Newton vai direto. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Trajetórias, trecho de 00:00 a 00:30](/midia/hd-04-trajetorias.mp4)

## Qual é o maior passo que ainda funciona?

Dá para calcular. Em $y$, cada passo faz $y^+=y-8\eta y=(1-8\eta)\,y$. O erro só encolhe se $|1-8\eta|<1$, ou seja, $\eta<0{,}25$. Em $x$, o limite é $\eta<1$. Quem manda é a direção mais íngreme.

```python
import numpy as np

curvatura = np.array([2.0, 8.0])        # f = x² + 4y², gradiente = (2x, 8y)

def descer(passo, n=22):
    p = np.array([1.5, 1.2])
    for _ in range(n):
        gradiente = curvatura * p
        p = p - passo * gradiente
    return p

for passo in [0.05, 0.19, 0.26]:
    print("passo", passo, "->", descer(passo).round(4))

p = np.array([1.5, 1.2])
newton = p - (curvatura * p) / curvatura   # H é diagonal: dividir já resolve
print("Newton, 1 passo ->", newton)
```

```text
passo 0.05 -> [0.1477 0.    ]
passo 0.19 -> [0. 0.]
passo 0.26 -> [0.     6.5238]
Newton, 1 passo -> [0. 0.]
```

Com 0,05 ainda falta chão depois de 22 passos. Com 0,26, um tiquinho acima do limite, $y$ foi de 1,2 para 6,5 e continua crescendo. Quando alguém diz que o treino "explodiu", muitas vezes foi isto.

Mude o passo e procure o ponto em que o zigue-zague deixa de morrer:

<cena-3d nome="descida-do-gradiente"></cena-3d>

O problema tem nome: **condicionamento**. É a razão entre a maior e a menor curvatura, aqui 8/2 = 4. Quanto maior, mais comprido e estreito o vale. Trocar a unidade de uma variável de metro para milímetro já é suficiente para estragar um vale redondo.

## Newton usa a curvatura

O gradiente sabe a inclinação, mas não sabe se o fundo está perto. A **curvatura** sabe. Comece em uma dimensão. Perto de $p$, aproxime $f$ por uma parábola, com a série de Taylor de segunda ordem:

$$
f(p+\Delta)\approx f(p)+f'(p)\,\Delta+\tfrac12f''(p)\,\Delta^2
$$

O mínimo da parábola está onde a derivada em $\Delta$ é zero: $f'+f''\Delta=0$, então $\Delta=-f'/f''$. Com várias variáveis, $f''$ vira a **Hessiana** $H$, a matriz das segundas derivadas:

$$
\Delta=-H^{-1}\nabla f
$$

No nosso vale, $H=\begin{bmatrix}2&0\\0&8\end{bmatrix}$. Dividir (3; 9,6) por (2; 8) dá exatamente (1,5; 1,2): um passo e chegamos. Foi fácil porque a função **é** uma parábola. Em outras funções, repita.

No código de verdade não se inverte $H$. Resolve-se o sistema $H\Delta=-\nabla f$ com `np.linalg.solve`.

| Método | Usa | Bom | Ruim |
|---|---|---|---|
| Gradiente | inclinação | barato, serve para milhões de parâmetros | lento em vales estreitos |
| Newton | inclinação e curvatura | poucos passos | H é cara; longe do mínimo pode ir para o lado errado |
| Gauss–Newton | erros e Jacobiano | quase Newton, sem segundas derivadas | só para soma de quadrados |

## Gauss–Newton: quando o custo é soma de erros ao quadrado

Você ligou um motor e gravou a velocidade. O modelo diz que ela sobe assim:

$$
y(t)=k\left(1-e^{-t/\tau}\right)
$$

$k$ é a velocidade final e $\tau$ é a constante de tempo, em s. Quais valores combinam com os dados? Chame de **resíduo** a diferença em cada instante, $r_i=y(t_i)-\text{medida}_i$, e minimize $\tfrac12\sum r_i^2$.

Em vez de aproximar o custo, aproxime os resíduos por retas: $r(p+\Delta)\approx r+J\Delta$, em que $J$ é o Jacobiano, com uma coluna por parâmetro. Aí o problema vira mínimos quadrados comum, que já sabemos resolver:

$$
J^TJ\,\Delta=-J^Tr
$$

Para o motor, derive a resposta em relação a cada parâmetro. Em $k$, sobra $1-e^{-t/\tau}$. Em $\tau$, a regra da cadeia dá $-k\,t\,e^{-t/\tau}/\tau^2$.

Falta um freio. Se as duas colunas de $J$ forem quase iguais, o sistema fica mal determinado e o passo dispara. Some $\lambda I$, com $\lambda>0$ pequeno. Esse é o **amortecimento** do método de Levenberg–Marquardt:

$$
(J^TJ+\lambda I)\,\Delta=-J^Tr
$$

```python
import numpy as np

rng = np.random.default_rng(80)
t = np.linspace(0, 2, 90)                                  # s
medida = 3 * (1 - np.exp(-t / 0.45)) + rng.normal(0, 0.015, len(t))

k, tau = 2.0, 0.8                                          # chute inicial
for iteracao in range(12):
    e = np.exp(-t / tau)
    residuo = k * (1 - e) - medida
    if iteracao in [0, 1, 2, 3, 11]:
        print(iteracao, round(k, 4), round(tau, 4), " RMSE", round(np.sqrt(np.mean(residuo**2)), 4))
    J = np.column_stack([1 - e, -k * e * t / tau**2])
    ajuste = np.linalg.solve(J.T @ J + 0.1 * np.eye(2), -J.T @ residuo)
    k = max(k + ajuste[0], 0.05)
    tau = max(tau + ajuste[1], 0.05)
print("final", round(k, 5), round(tau, 5))
```

```text
0 2.0 0.8  RMSE 1.101
1 2.6743 0.05  RMSE 0.6725
2 2.5234 0.1493  RMSE 0.4154
3 2.7586 0.3294  RMSE 0.144
11 3.0023 0.4503  RMSE 0.0144
final 3.00232 0.45035
```

Os valores usados para gerar os dados eram 3 e 0,45. Olha a iteração 1: o passo quis jogar $\tau$ abaixo de zero e a proteção `max(..., 0.05)` segurou. Sem ela, a exponencial explodiria. O RMSE final, 0,0144, é do tamanho do ruído que colocamos, 0,015. Não há mais o que espremer desses dados.

![A curva do motor se aproxima dos dados a cada iteração](/midia/d31.png)

*O quadro mostra uma iteração inicial, ainda longe dos dados. A numeração na imagem é de uma edição anterior.*

**Experimente:** troque o amortecimento de 0,1 para 10. Chega ao mesmo lugar em 12 iterações?

<details>

<summary>O que aconteceu aqui</summary>

Chega: 3,002 e 0,450, com o mesmo erro. Na segunda volta quase nada muda, porque aqui há 90 medições e o valor 10 ainda é pequeno perto de $J^TJ$. O freio escolhe o caminho, não o destino.

</details>

:::note

**Onde isso reaparece.** A [cinemática inversa](/bracos/cinematica-inversa/) amortecida é este mesmo sistema, com ângulos no lugar de k e τ. As redes neurais usam o gradiente, porque uma Hessiana de um milhão por um milhão não cabe em lugar nenhum. E o [gradiente de política](/rl/gradiente-de-politica/) sobe a recompensa em vez de descer o custo: só troca o sinal.

:::

## Onde isso falha

Todos esses métodos olham só a vizinhança. Se houver vários vales, você cai no mais perto do ponto de partida, mesmo que exista outro mais fundo. E dado ruim não tem conserto: se você grava o motor só no comecinho, a resposta é quase a reta $kt/\tau$. Dobrar $k$ e $\tau$ juntos dá a mesma reta, e nenhum algoritmo separa os dois.

## Treino rápido

1. f = x². Em x = 3, para que lado o gradiente manda andar?
2. f = 5x². Qual o maior passo estável?
3. Quantos passos de Newton para uma parábola?
4. O treino explodiu. O que tentar primeiro?
5. Por que redes grandes não usam a Hessiana?

<details>

<summary>Respostas do treino</summary>

1. Para a esquerda: o gradiente é 6, e a gente anda contra ele.
2. A curvatura é 10, então η < 2/10 = 0,2.
3. Um.
4. Diminuir o passo.
5. Com um milhão de parâmetros, ela teria um trilhão de números.

</details>

## Exercícios

**1.** Minimize $f(x)=(x-3)^2$ a partir de 0, com passo 0,25. Faça três passos na mão.

**2.** Na mesma função, qual passo chega ao mínimo de uma vez? E a partir de qual passo o método diverge?

**3.** Use Newton para resolver $x^2=2$, minimizando nada: aplique $x^+=x-g/g'$ com $g=x^2-2$, a partir de 2. Quantas iterações para acertar cinco casas?

**4.** Monte as duas colunas de $J$ do motor em $t=0$ e em $t$ muito grande. Que parte dos dados informa $k$? E $\tau$?

**5.** Grave o motor só até 0,1 s, `np.linspace(0, 0.1, 90)`, e rode o ajuste. O que acontece com $k$ e $\tau$?

<details>
<summary>Resposta 1</summary>

O gradiente é 2(x − 3). Passo 1: 0 − 0,25·(−6) = 1,5. Passo 2: 1,5 + 0,75 = 2,25. Passo 3: 2,25 + 0,375 = 2,625. O erro cai pela metade a cada vez.

</details>

<details>
<summary>Resposta 2</summary>

O erro é multiplicado por 1 − 2η. Com η = 0,5 ele zera em um passo, que é o passo de Newton (1/f'' = 1/2). Para η maior que 1, diverge. Em η = 1, fica pulando de um lado para o outro para sempre.

</details>

<details>
<summary>Resposta 3</summary>

2 → 1,5 → 1,41667 → 1,414216 → 1,4142136. Na terceira iteração o erro já está na sexta casa decimal. O número de dígitos certos quase dobra a cada passo.

</details>

<details>
<summary>Resposta 4</summary>

Em t = 0, as duas colunas valem zero: o instante inicial não ensina nada. Em t grande, a coluna de k vale 1 e a de τ volta a zero. O patamar informa k, e a subida, perto de t = τ, informa τ.

</details>

<details>
<summary>Resposta 5</summary>

O erro da curva fica pequeno, mas k e τ podem sair longe de 3 e 0,45: só a razão k/τ está bem determinada. O amortecimento impede o passo de disparar, mas não cria informação. A cura é gravar até perto do patamar.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [5.12 · Restrições e programação quadrática](/controle/programacao-quadratica/)
