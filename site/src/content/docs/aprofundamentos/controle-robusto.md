---
title: "X6 · Incerteza e controle robusto"
description: "Você ajustou o carrinho vazio e ficou uma beleza. O cliente colocou uma bateria extra em cima. Mesma força, menos aceleração, e o ajuste já não é o mesmo. Amanhã ele…"
---

Você ajustou o carrinho vazio e ficou uma beleza. O cliente colocou uma bateria extra em cima. Mesma força, menos aceleração, e o ajuste já não é o mesmo. Amanhã ele tira a bateria. Vai reajustar toda manhã?

Controle robusto é escolher **um** controlador que sirva para uma família inteira de robôs e sair com uma garantia por escrito. A questão é: como garantir algo para infinitas massas testando só duas?

**Antes de começar:** [Lyapunov](/controle/lyapunov/), [margens e sensibilidade](/controle/resposta-em-frequencia/) e [otimização](/controle/otimizacao/).

## Um exemplo que cabe na mão

Sistema $\dot x=ax+u$, com $u=-kx$. Só se sabe que $a$ está entre −1 e 2. A malha é $\dot x=(a-k)x$, e precisamos de $a-k<0$ para **todo** $a$ do intervalo.

Será preciso testar todos? Não. Como $a-k$ varia em linha reta com $a$, basta testar as pontas. A pior é $a=2$, então $k>2$ resolve o intervalo inteiro. Guarde a ideia: **quando a incerteza entra em linha reta, quem manda são os extremos.**

## O carrinho de massa desconhecida

Posição e velocidade, arrasto de 0,3 N·s/m, força de comando $u$ e uma perturbação $d$ em m/s². A massa vai de 1 a 2 kg. Como ela aparece dividindo, use $r=1/m$, que vai de 0,5 a 1:

$$
\dot x=A_rx+B_ru+Ed,\quad
A_r=\begin{bmatrix}0&1\\0&-0{,}3r\end{bmatrix},\quad
B_r=\begin{bmatrix}0\\r\end{bmatrix},\quad
E=\begin{bmatrix}0\\1\end{bmatrix}
$$

A partir daqui o sinal vai dentro do ganho: $u=Kx$, em vez do $u=-Kx$ do LQR. Por isso o $K$ que o programa imprime sai negativo. A malha é $F_r=A_r+B_rK$. Procure uma única energia $V=x^{\mathsf T}Px$ que caia nos dois extremos:

$$
F_r^{\mathsf T}P+PF_r\prec0\quad\text{para }r=0{,}5\text{ e }r=1
$$

O símbolo $\prec0$ significa "negativa definida": $x^{\mathsf T}(\cdot)x<0$ para qualquer $x$ não nulo. Como $F_r$ varia em linha reta com $r$, a matriz do meio é uma mistura das duas pontas, e mistura de negativas é negativa. Provamos para toda massa entre 1 e 2 kg, **e até para massa que muda durante o movimento**, porque a energia é a mesma.

![As duas trajetórias partem do mesmo deslocamento em trilhos paralelos.](/midia/t61.png)

[Vídeo 3D · Uma lei para duas massas](/midia/t61.mp4)

## Não basta parar: tem de ignorar empurrão

Defina o que incomoda: a posição e um quarto do esforço, $z=(\text{posição};\ 0{,}25u)=Cx+Du$. Queremos um número $\gamma$ tal que, partindo do repouso, a energia do incômodo nunca passe de $\gamma^2$ vezes a energia da perturbação:

$$
\int\lVert z\rVert^2dt\le\gamma^2\int\lVert d\rVert^2dt
$$

Se $V$ obedecer a $\dot V+\gamma^{-1}\lVert z\rVert^2-\gamma\lVert d\rVert^2<0$, integre no tempo: $V$ começa em zero e termina não negativa, e a garantia sai.

Falta tornar isso resolvível. Há produtos de incógnitas, $P$ com $K$ e $K$ com $K$. Dois truques:

**Trocar de variáveis.** Use $X=P^{-1}$ e $Y=KX$. O produto $BKX$ vira $BY$, linear.

**Complemento de Schur.** Para números: $a+b^2/c<0$ com $c>0$ é o mesmo que dizer que a matriz

$$
\begin{bmatrix}a&b\\b&-c\end{bmatrix}
$$

é negativa definida. O quadrado de $b$ sumiu, e $b$ aparece sozinho. O mesmo vale para blocos. Com $Z=AX+BY$ e $U=CX+DY$:

$$
\begin{bmatrix}Z+Z^{\mathsf T}&E&U^{\mathsf T}\\E^{\mathsf T}&-\gamma I&0\\U&0&-\gamma I\end{bmatrix}\prec0
$$

As incógnitas $X$, $Y$ e $\gamma$ entram todas de forma linear. Isso se chama **LMI**, desigualdade matricial linear, e o computador resolve como um problema convexo: sem mínimo local, sem palpite inicial. Uma LMI para cada massa extrema, com o mesmo $X$ e o mesmo $Y$.

Precisa de `cvxpy`:

```python
import cvxpy as cp
import numpy as np

ARRASTO = 0.3                                   # N·s/m
E = np.array([[0.0], [1.0]])
C = np.array([[1.0, 0.0], [0.0, 0.0]])          # olha a posição...
D = np.array([[0.0], [0.25]])                   # ...e um quarto do esforço

def carrinho(inverso_da_massa):
    A = np.array([[0, 1], [0, -ARRASTO * inverso_da_massa]])
    return A, inverso_da_massa * E

X = cp.Variable((2, 2), symmetric=True)
Y = cp.Variable((1, 2))
gama = cp.Variable(nonneg=True)
regras = [X >> 0.25 * np.eye(2), X << 5 * np.eye(2), cp.norm(Y) <= 6, gama >= 0.01]
for r in (0.5, 1.0):                            # 2 kg e 1 kg: só os extremos
    A, B = carrinho(r)
    Z = A @ X + B @ Y
    U = C @ X + D @ Y
    bloco = cp.bmat([[Z + Z.T, E, U.T],
                     [E.T, -gama * np.eye(1), np.zeros((1, 2))],
                     [U, np.zeros((2, 1)), -gama * np.eye(2)]])
    regras.append(bloco << -1e-5 * np.eye(5))
problema = cp.Problem(cp.Minimize(gama + 0.01 * cp.norm(Y)), regras)
problema.solve(solver="CLARABEL")
P = np.linalg.inv(X.value)
K = Y.value @ P
print("K =", K.round(3), " gama =", round(float(gama.value), 3))

for massa in (2.0, 1.43, 1.0, 0.5, 4.0):
    A, B = carrinho(1 / massa)
    F = A + B @ K
    certificado = np.linalg.eigvalsh(F.T @ P + P @ F).max() < 0
    pior = max(np.linalg.norm((C + D @ K) @ np.linalg.solve(1j * w * np.eye(2) - F, E), 2)
               for w in np.linspace(0, 20, 4001))
    print(f"{massa:4.2f} kg: polos {np.linalg.eigvals(F).round(2)}, V cai? {certificado}, pior ganho {pior:.3f}")
```

```
K = [[-7.506 -8.57 ]]  gama = 0.584
2.00 kg: polos [-1.14 -3.3 ], V cai? True, pior ganho 0.579
1.43 kg: polos [-1.01 -5.19], V cai? True, pior ganho 0.405
1.00 kg: polos [-0.95 -7.92], V cai? True, pior ganho 0.283
0.50 kg: polos [ -0.89 -16.85], V cai? True, pior ganho 0.142
4.00 kg: polos [-1.11+0.8j -1.11-0.8j], V cai? True, pior ganho 1.269
```

O pior ganho medido, 0,579, ficou logo abaixo do garantido, 0,584. A garantia é apertada, não um chute generoso.

As duas últimas linhas estão fora da faixa contratada. Com 4 kg o carrinho ainda é estável, mas o ganho de 1,269 estoura a promessa. **Fora da faixa pode até funcionar. Só não está prometido.**

Escolha a massa do terceiro carrinho. Depois empurre os três no ritmo que mais incomoda o terceiro.

<cena-3d nome="uma-lei-duas-massas"></cena-3d>

![Posição com o mesmo ganho para 2 kg em verde e 1 kg em laranja.](/midia/p61.png)

[Vídeo 2D · Uma lei para duas massas](/midia/p61.mp4) · modelo em `p61.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro.

**Experimento.** Dobre o 0,25 do esforço. Preveja: os ganhos sobem ou descem? E $\gamma$?

<details>

<summary>O que aconteceu aqui</summary>

Os ganhos descem: $K$ vai de $(-7{,}51;\,-8{,}57)$ para $(-3{,}88;\,-6{,}16)$. Esforço ficou caro, e o controlador economiza.

O $\gamma$ dobra, de 0,584 para 1,170. Parte disso é o próprio $z$, que agora conta mais esforço. O resto é real: com ganho menor, o mesmo empurrão desloca mais o carrinho.

</details>

### Quando a prova deixa de valer

Se o motor satura, $u$ não é mais $Kx$. Dá para se proteger ficando numa região em que o comando cabe. Dentro de $V\le\rho$, a desigualdade de Cauchy–Schwarz dá

$$
|Kx|^2\le\rho\,KXK^{\mathsf T}
$$

Escolha $\rho$ para o lado direito não passar do limite ao quadrado. Sem perturbação, $V$ só cai e o estado não sai dali. Com perturbação constante, refaça a conta.

## O mesmo assunto em frequência: H∞

Aquele $\gamma$ tem outro rosto. Para um sistema estável $T(s)$, a **norma H∞** é o maior ganho entre todas as frequências:

$$
\lVert T\rVert_\infty=\sup_\omega\,\sigma_{\max}\big(T(j\omega)\big)
$$

Com uma entrada e uma saída, $\sigma_{\max}$ é só o módulo: o topo do diagrama de Bode. Exemplo: $T=2/(s+4)$ tem módulo $2/\sqrt{16+\omega^2}$, máximo em $\omega=0$, então a norma é 0,5. Com várias entradas, $\sigma_{\max}$ procura também a pior direção.

Uma varredura numérica, como a do código, pode pular um pico estreito entre dois pontos. Ela dá um piso para a norma, não a norma.

### Quanto de erro de modelo dá para engolir?

Suponha que a planta real seja $G(1+W\Delta)$: o modelo, mais um erro relativo de tamanho até $W$. $\Delta$ é desconhecido, estável e tem norma no máximo 1. Com $L=GK$ e $T=L/(1+L)$, fatore o denominador da malha real:

$$
1+L(1+W\Delta)=(1+L)\,(1+TW\Delta)
$$

O primeiro fator é a malha do modelo, que já é estável. O segundo só se anula se $TW\Delta$ chegar a −1. Se o módulo de $TW$ for sempre menor que 1, isso não acontece:

$$
\lVert TW\rVert_\infty<1\quad\Rightarrow\quad\text{estável para qualquer erro dentro de }W
$$

É o **teorema do pequeno ganho**. Numa conversa em que cada volta diminui o volume, a microfonia não cresce.

### Um ganho com duas exigências

$G=1/(s+1)$, controlador $k$. Então $S=(s+1)/(s+1+k)$ e $T=k/(s+1+k)$.

- Erro de no máximo 20% em regime: $S(0)=1/(1+k)\le0{,}2$, logo $k\ge4$.
- Ruído de alta frequência multiplicado por no máximo 5 no comando: $KS\to k$, logo $k\le5$.

Sobra $4\le k\le5$. E o modelo pode errar 30%? Com $W=0{,}3$ e $k=4$, o máximo de $|WT|$ é $0{,}3\cdot4/5=0{,}24$. Passa com folga.

![Verde mostra |S| e laranja mostra |T| para k = 4. A soma complexa é um.](/midia/p19.png)

[Vídeo 2D · Erro e transmissão de ruído](/midia/p19.mp4) · bloco 19 de [Controle-46-60.zip](/midia/controle-46-60.zip), com a numeração de uma edição anterior.

Em problemas maiores, dá-se um peso para cada exigência e pede-se ao computador um controlador que mantenha pequena a norma do conjunto:

$$
\left\lVert\begin{bmatrix}W_SS\\W_UKS\\W_TT\end{bmatrix}\right\rVert_\infty
$$

Isso é **sensibilidade mista**. Os pesos são onde você escreve o que quer, com unidade e faixa de frequência. A MathWorks tem [um exemplo completo](https://www.mathworks.com/help/robust/gs/using-mixsyn-for-h-infinity-loop-shaping.html). Aqui paramos no caso de um ganho só.

## Onde isso falha

A garantia vale para o conjunto de erros que você descreveu. Atraso esquecido, folga na engrenagem e roda sem contato ficam de fora, e a prova não avisa. E robustez custa: quem se prepara para tudo responde pior ao caso comum. Se a massa pode ser medida andando, talvez valha mais [adaptar](/aprofundamentos/controle-adaptativo/).

## Treino rápido

1. A incerteza entra em linha reta. Quantas massas você precisa testar entre 1 e 2 kg?
2. O carrinho de 4 kg continuou estável. A garantia vale para ele?
3. O programa promete $\gamma=0{,}584$ e a medida dá 0,579. É bom ou ruim?
4. O pico do Bode de um sistema é 3. Qual a norma H∞?
5. Você varreu 4 mil frequências e o maior ganho foi 0,57. Pode jurar que a norma é essa?

<details>

<summary>Respostas do treino</summary>

1. Duas: os extremos.
2. Não. Ele está fora da faixa, e o pior ganho dele estoura a promessa.
3. Bom. Ficou abaixo do prometido e bem perto: a garantia não é folgada demais.
4. 3. Com uma entrada e uma saída, a norma é o topo do Bode.
5. Não. Pode haver um pico estreito entre dois pontos. A varredura dá um piso.

</details>

## Exercícios

**1.** Para r = 0,7, quanto pesa cada extremo na mistura?

<details>

<summary>Resposta 1</summary>

0,7 = 0,6 × 0,5 + 0,4 × 1. São 60% do carrinho de 2 kg e 40% do de 1 kg.

</details>

**2.** Partindo de 1 m, parado, um motor de 5 N atende o comando? E se $KXK^{\mathsf T}=50$, que ρ garante que ele não sature?

<details>

<summary>Resposta 2</summary>

O comando inicial é −7,5 N: satura. Com o valor hipotético, 50ρ ≤ 25 dá ρ ≤ 0,5.

</details>

**3.** O modelo agora pode errar 130% (W = 1,3). Ainda existe k que cumpra os 20% de erro com garantia?

<details>

<summary>Resposta 3</summary>

O teste pede 1,3k/(1 + k) < 1, ou k < 3,33. O erro pede k ≥ 4. Não existe. Ou você melhora o modelo, ou aceita mais erro.

</details>

**4.** Qual a norma H∞ de T = 6/(s + 2)? O que ela diz sobre uma perturbação constante de 0,1?

<details>

<summary>Resposta 4</summary>

3, em frequência zero. Uma perturbação constante de 0,1 produz 0,3 na saída, em regime, que é justamente o pior caso.

</details>

**Próximo:** [X7 · Controle adaptativo](/aprofundamentos/controle-adaptativo/)
