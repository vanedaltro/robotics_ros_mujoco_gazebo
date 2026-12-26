---
title: "5.14 · Controle ótimo e MPC não linear"
description: "O motor do pêndulo só entrega comandos entre −2 e 2. O regulador calcula, todo confiante, que precisa de 5. O que chega ao eixo é 2, e o plano inteiro que ele fez…"
---

O motor do pêndulo só entrega comandos entre −2 e 2. O regulador calcula, todo confiante, que precisa de 5. O que chega ao eixo é 2, e o plano inteiro que ele fez para os próximos segundos virou ficção.

Cortar o comando no fim é fácil. Difícil é planejar já sabendo do corte. E se, além disso, a física tiver um seno no meio, dá para planejar assim mesmo? Dá: a gente simula o futuro dentro do próprio controlador e melhora o plano até ele prestar.

**Antes de começar:** [MPC](/controle/mpc/), [otimização](/controle/otimizacao/) e [várias variáveis](/matematica/varias-variaveis/).

## O que muda quando o modelo tem um seno

O sistema do capítulo é um pêndulo normalizado, sem unidades de massa para atrapalhar:

$$
\ddot q=u-\sin q
$$

Aqui $q$ é o ângulo (rad) e $u$ o comando. O MPC linear trocaria $\sin q$ por $q$. Com $q=0{,}1$ o erro é invisível: 0,0998 contra 0,1. Com $q=1$, ele planeja com 1,00 onde a gravidade faz 0,84. Quanto mais longe do equilíbrio, mais errado o futuro imaginado.

O **MPC não linear** (NMPC) mantém a equação verdadeira. O roteiro é o mesmo de sempre:

```mermaid
flowchart LR
    A[Mede o estado] --> B[Simula o futuro com um plano]
    B --> C[Melhora o plano dentro dos limites]
    C --> B
    C --> D[Aplica só o primeiro comando]
    D --> A
```

## A conta por trás: do fim para o começo

Chame de $x_k$ o estado no passo $k$, de $\ell(x,u)$ o custo de cada passo e de $\Phi(x)$ a multa por terminar longe do alvo. O menor custo possível daqui até o fim, $V_k(x)$, obedece a uma regra de trás para a frente:

$$
V_N(x)=\Phi(x),\qquad V_k(x)=\min_{u}\left\{\ell(x,u)+V_{k+1}\big(f(x,u)\big)\right\}
$$

Em português: o melhor de agora é o custo de um passo mais o melhor do que vem depois. É a **recorrência de Bellman**, a mesma que sustenta a [aprendizagem por reforço](/rl/bellman/). Com modelo linear e custo quadrático, $V$ é sempre uma parábola e a conta fecha: sai o [LQR](/controle/lqr/). Com seno e limite de comando, $V$ vira uma superfície sem fórmula. Então a gente desiste de saber $V$ em todo lugar e otimiza só a partir do estado medido.

### Como melhorar 16 comandos de uma vez

Mexer no primeiro comando muda todos os estados seguintes. Testar cada comando por tentativa custaria duas simulações por comando. Existe um jeito que custa uma ida e uma volta.

Vamos no dedo. Sistema $x_{k+1}=x_k+u_k$, começando em $x_0=1$, com $u_0=u_1=-0{,}25$ e custo $J=x_1^2+x_2^2$.

**Ida:** $x_1=0{,}75$ e $x_2=0{,}5$.

**Volta:** chame de $\lambda_k$ quanto o custo restante muda se $x_k$ mudar um pouquinho. No fim, $\lambda_2=2x_2=1$. Um passo antes, $x_1$ pesa no próprio custo e em tudo que vem depois: $\lambda_1=2x_1+\lambda_2=2{,}5$.

O comando $u_0$ empurra $x_1$, então a derivada em relação a ele é $\lambda_1=2{,}5$. O $u_1$ empurra $x_2$, então é $\lambda_2=1$. Confira abrindo a conta: $J=(1+u_0)^2+(1+u_0+u_1)^2$, e $\partial J/\partial u_0=2(0{,}75)+2(0{,}5)=2{,}5$. Bateu.

No caso geral, o índice diz em relação a quem se deriva: $f_x$ e $f_u$ são as matrizes de derivadas do modelo, e $\ell_x$ e $\ell_u$ são os gradientes do custo de um passo:

$$
\lambda_N=\nabla\Phi(x_N),\qquad \lambda_k=\ell_x+f_x^{\mathsf T}\lambda_{k+1},\qquad \frac{\partial J}{\partial u_k}=\ell_u+f_u^{\mathsf T}\lambda_{k+1}
$$

Isso se chama **método adjunto**. Se você já treinou uma rede neural, reconheceu: é retropropagação, só que através do tempo e da física.

## Bora programar

O horizonte tem 16 comandos de 0,1 s, ou seja, 1,6 s de futuro. O código primeiro confere o gradiente contra uma diferença numérica. Não pule essa parte: gradiente errado não dá erro de execução, dá um robô esquisito.

```python
import numpy as np
from scipy.optimize import minimize

h = 0.1                     # s
N = 16                      # comandos no horizonte (1,6 s)
LIMITE = 2.0                # comando máximo

def passo(x, u):
    angulo, taxa = x
    return np.array([angulo + h * taxa, taxa + h * (u - np.sin(angulo))])

def custo_e_gradiente(comandos, x0):
    # Ida: simula o futuro e soma o custo
    xs = [x0]
    custo = 0.0
    for u in comandos:
        angulo, taxa = xs[-1]
        custo += angulo**2 + 0.12 * taxa**2 + 0.025 * u**2
        xs.append(passo(xs[-1], u))
    angulo, taxa = xs[-1]
    custo += 12 * angulo**2 + 2 * taxa**2

    # Volta: quanto o custo futuro muda se o estado mudar um pouco
    sensib = np.array([24 * angulo, 4 * taxa])
    gradiente = np.zeros(N)
    for k in reversed(range(N)):
        angulo, taxa = xs[k]
        gradiente[k] = 0.05 * comandos[k] + h * sensib[1]
        A = np.array([[1, h], [-h * np.cos(angulo), 1]])
        sensib = np.array([2 * angulo, 0.24 * taxa]) + A.T @ sensib
    return custo, gradiente

# 1. O gradiente está certo? Compara com diferença central.
rng = np.random.default_rng(0)
teste = rng.uniform(-1, 1, N)
x0 = np.array([1.0, 0.0])
_, grad = custo_e_gradiente(teste, x0)
eps = 1e-6
numerico = []
for e in np.eye(N):
    acima = custo_e_gradiente(teste + eps * e, x0)[0]
    abaixo = custo_e_gradiente(teste - eps * e, x0)[0]
    numerico.append((acima - abaixo) / (2 * eps))
print("maior diferença no gradiente:", f"{abs(grad - numerico).max():.1e}")

# 2. MPC: planeja 16, usa 1, mede, repete.
x = x0.copy()
plano = np.zeros(N)
historico = []
for _ in range(45):
    solucao = minimize(custo_e_gradiente, plano, args=(x,), jac=True,
                       bounds=[(-LIMITE, LIMITE)] * N, method="L-BFGS-B")
    comando = solucao.x[0]
    historico.append([x[0], comando])
    x = passo(x, comando)
    plano = np.r_[solucao.x[1:], solucao.x[-1]]    # começa do plano antigo

historico = np.array(historico)
print("ângulo a cada 0,5 s:", historico[::5, 0].round(3))
print("comandos iniciais:", historico[:6, 1].round(2))
```

```
maior diferença no gradiente: 2.7e-09
ângulo a cada 0,5 s: [ 1.     0.729  0.261  0.038 -0.016 -0.014 -0.005 -0.001  0.   ]
comandos iniciais: [-2.   -2.   -2.   -0.72  0.24  0.87]
```

Leia os comandos. Três passos no limite, depois alivia e já vira positivo: ele começa a **frear antes de chegar**, porque enxergou a chegada no plano. Um PD também freia, mas não sabe quanto motor vai ter para isso. Com limite 2, essa diferença nem aparece: planejar sem o limite e cortar no fim dá o mesmo movimento. Com limite 0,8, quem corta no fim passa 0,25 rad do alvo; quem planeja com o limite passa 0,05.

![Só o primeiro comando é aplicado antes de resolver o próximo horizonte.](/midia/p54.png)

[Vídeo 2D · Planejar de novo a cada amostra](/midia/p54.mp4)

O programa roda ao vivo aqui. A curva laranja é o plano da vez, refeito a cada 0,1 s:

<cena-3d nome="plano-que-freia"></cena-3d>

A última linha do laço reaproveita o plano anterior, andando uma casa. Chama-se **partida quente**, e costuma poupar muitas iterações: o futuro de agora é quase o futuro de 0,1 s atrás.

A versão de [Controle-46-60.zip](/midia/controle-46-60.zip), no bloco 54 (numeração de uma edição anterior), calcula o mesmo gradiente com o CasADi, uma biblioteca que deriva o código por você. Com modelos maiores que este, use uma dessas.

**Experimento.** Troque `LIMITE` por 0,8. Antes de rodar: por que segurar o pêndulo parado em 1 rad exigiria 0,84, e por que voltar ao zero não exige?

<details>

<summary>O que aconteceu aqui</summary>

Para segurar em 1 rad, o motor precisa empatar com a gravidade: $\operatorname{sen}1=0{,}84$. Isso passa de 0,8.

Para voltar, a gravidade ajuda, porque puxa para o zero. O motor só acrescenta. Na simulação ele fica no limite por quatro comandos, e em 0,5 s o ângulo está em 0,84 em vez de 0,73. Demora mais, mas chega.

</details>

### Um truque para conferir melhor

A conferência acima parou em 10⁻⁹, e diminuir o passo não ajuda. A diferença central subtrai dois números quase iguais, e os últimos algarismos, que são justamente a resposta, se perdem no arredondamento.

O truque é dar o passo numa direção que não se mistura com o resto: a dos [números imaginários](/fisica/laplace/). Abra a função perto de $u$, com $j^2=-1$:

$$
J(u+j\epsilon)=J(u)+j\,\epsilon\,J'(u)-\frac{\epsilon^2}{2}J''(u)-\dots
$$

A derivada fica sozinha na parte imaginária. Basta dividir por $\epsilon$, sem subtrair nada. Cole no fim do programa:

```python
def so_custo(comandos, x0):
    x, custo = x0, 0.0
    for u in comandos:
        custo += x[0]**2 + 0.12 * x[1]**2 + 0.025 * u**2
        x = passo(x, u)
    return custo + 12 * x[0]**2 + 2 * x[1]**2

x0 = np.array([1.0, 0.0])
for eps in (1e-3, 1e-6, 1e-12, 1e-20):
    central = [(so_custo(teste + eps * e, x0) - so_custo(teste - eps * e, x0)) / (2 * eps)
               for e in np.eye(N)]
    imaginario = [so_custo(teste + 1j * eps * e, x0).imag / eps for e in np.eye(N)]
    print(f"passo {eps:.0e}:  central erra {abs(grad - central).max():.0e}"
          f"   imaginário erra {abs(grad - imaginario).max():.0e}")
```

```text
passo 1e-03:  central erra 3e-09   imaginário erra 3e-09
passo 1e-06:  central erra 3e-09   imaginário erra 3e-15
passo 1e-12:  central erra 3e-03   imaginário erra 1e-16
passo 1e-20:  central erra 1e+00   imaginário erra 2e-16
```

Com passo de 10⁻²⁰, a diferença central vira lixo: somar isso a um número comum não muda nem o último algarismo. O passo imaginário acerta quase até o limite do computador. É assim que o MPC não linear do R180 tira as derivadas do modelo.

Há uma condição: a conta inteira precisa aceitar números complexos. `np.sin` aceita. Já `abs`, `max` e comparações podem jogar fora a parte imaginária ou dar erro.

## iLQR e DDP: quando o plano vem com ganho junto

Esta parte é aperitivo: pode pular sem perder o próximo capítulo. (O $Q$ aqui é a parábola do custo futuro, não o peso do LQR.)

O otimizador acima devolve uma lista de comandos. Se o robô desviar do plano, a lista não sabe reagir. O **iLQR** devolve a lista e também um ganho para cada passo.

A ideia: em volta do plano atual, aproxime o custo futuro por uma parábola $Q$ nos desvios $\delta x$ e $\delta u$. O mínimo de uma parábola se acha derivando e igualando a zero:

$$
Q_u+Q_{uu}\,\delta u+Q_{ux}\,\delta x=0
\quad\Rightarrow\quad
\delta u=-Q_{uu}^{-1}Q_u-Q_{uu}^{-1}Q_{ux}\,\delta x
$$

O primeiro pedaço corrige o plano. O segundo é realimentação: "se desviou tanto, corrija tanto". Os índices indicam derivadas; $Q_{uu}$ é a curvatura em relação ao comando, e precisa ser positiva para o ponto achado ser mesmo um mínimo. Quando não é, soma-se uma constante à diagonal até ficar.

O iLQR lineariza o modelo. O **DDP** guarda também a segunda derivada do modelo: mais fiel, mais caro.

## Vale a pena? O R180 respondeu que nem sempre

No caderno de MPC do meu robô, testei os dois soltando o R180 a 18° de inclinação, em simulação, com ciclo de 10 ms:

| Controlador | Maior deslocamento | Tempo de cálculo (mediana) |
|---|---|---|
| MPC linear | 61,93 mm | 0,051 ms |
| MPC não linear | 62,49 mm | 2,037 ms |

Quarenta vezes mais conta para um resultado um pouquinho pior. Doeu, mas faz sentido. A 18° a previsão linear já erra feio lá na frente, só que apenas o primeiro comando é usado, e 10 ms depois o robô mede tudo de novo. Replanejar cem vezes por segundo conserta o erro do modelo. Os detalhes estão em [MPC linear e não linear no R180](/r180/mpc-no-r180/). O não linear se paga quando o movimento vai longe do equilíbrio e a manobra precisa ser planejada, não só corrigida.

## Onde isso falha

O otimizador acha um mínimo **local**: o melhor plano perto do palpite, não o melhor do mundo. E ele pode não terminar a tempo. Antes de ligar num robô, defina o prazo do cálculo e o que fazer quando ele estourar, por exemplo, seguir o plano anterior por mais um passo. A multa terminal, escolhida no olho, também não prova estabilidade. Provar é o assunto do próximo capítulo.

## Treino rápido

1. Horizonte de 20 comandos de 0,05 s. Quanto futuro?
2. Segurar o pêndulo parado em 0,5 rad pede quanto comando?
3. São 100 comandos. Quantas simulações pede o método adjunto?
4. O que é partida quente?
5. O otimizador garante o melhor plano do mundo?

<details>

<summary>Respostas do treino</summary>

1. 1 s.
2. sen 0,5 = 0,48.
3. Uma ida e uma volta, como sempre.
4. Começar do plano anterior, andado uma casa.
5. Não. Só o melhor perto do palpite.

</details>

## Exercícios

**1.** Sem o método adjunto, quantas simulações custa um gradiente de 16 comandos por diferença central?

<details>

<summary>Resposta 1</summary>

Duas por comando: 32. Com o adjunto, uma ida e uma volta, seja qual for o número de comandos.

</details>

**2.** Você reduziu o passo para 0,05 s. O que fazer para continuar enxergando 1,6 s?

<details>

<summary>Resposta 2</summary>

Usar 32 comandos. O problema dobrou de tamanho e o prazo caiu pela metade.

</details>

**3.** No exemplo no dedo, some $0{,}1u_0^2+0{,}1u_1^2$ ao custo. Quais são as novas derivadas?

<details>

<summary>Resposta 3</summary>

Cada comando ganha a própria parcela 0,2u = −0,05. Ficam 2,45 e 0,95. Os λ não mudam, porque o custo novo não depende do estado.

</details>

**4.** Reduza `N` para 4 e rode. Preveja antes: a freada antecipada continua?

<details>

<summary>Resposta 4</summary>

Com 0,4 s de visão, o controlador enxerga pouco da chegada. Quem segura o comportamento é a multa terminal, que faz o papel do futuro não visto. Compare os comandos iniciais e o quanto o ângulo passa do zero nos dois casos.

</details>

**Próximo:** [5.15 · Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/)
