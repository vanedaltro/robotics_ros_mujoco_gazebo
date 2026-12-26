---
title: "X11 · CFD: do balanço de fluxo à turbulência"
description: "A haste de um drone fica bem no caminho do ar que chega à asa. Que velocidade você usa na conta da sustentação: a que mediu longe do drone ou a que sobra atrás da haste?"
---

A haste de um drone fica bem no caminho do ar que chega à asa. Que velocidade você usa na conta da sustentação: a que mediu longe do drone ou a que sobra **atrás da haste**?

Para responder, é preciso calcular o ar ponto a ponto. Isso se chama CFD, dinâmica dos fluidos computacional. O computador sempre devolve um desenho colorido e bonito. **Como saber se ele é verdade?**

**Antes de começar:** [X10 · Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/), [X1 · Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/), para fluxo e divergência, e [2.8 · Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/).

## Uma caixinha no ar

Um resumo do [capítulo anterior](/aprofundamentos/fluidos/), porque são estas as contas que o computador vai fazer. Imagine uma caixa fixa no espaço. O ar entra por uma face e sai por outra. Se a densidade não muda, tudo o que entra sai:

$$
\oint_{\partial V}\mathbf u\cdot\mathbf n\,dA=0\quad\Longrightarrow\quad\nabla\cdot\mathbf u=0
$$

Agora aplique a segunda lei ao ar da caixa. A força vem da pressão $p$, do atrito interno, medido pela viscosidade $\mu$, e do peso:

$$
\rho\left(\partial_t\mathbf u+(\mathbf u\cdot\nabla)\mathbf u\right)=-\nabla p+\mu\nabla^2\mathbf u+\rho\mathbf g
$$

Essas são as equações de Navier–Stokes. O termo $(\mathbf u\cdot\nabla)\mathbf u$ diz que o ar carrega a própria velocidade. É ele que complica tudo.

Compare o tamanho desse termo com o do atrito e aparece o **número de Reynolds**:

$$
Re=\frac{UD}{\nu},\qquad\nu=\frac{\mu}{\rho}
$$

**Na mão:** asa de 0,2 m a 15 m/s no ar, com $\nu=0{,}000015$ m²/s: $Re=200\,000$. A inércia manda. Mel escorrendo numa colher tem Reynolds bem menor que 1, e quem manda é a viscosidade.

## Comece por um caso com resposta conhecida

Fluido entre duas placas paradas, a uma unidade de distância. Longe da entrada, a equação vira $-u''=8$, com $u=0$ nas paredes. Integrando duas vezes, $u=4y(1-y)$: uma parábola com máximo 1.

No computador, corte o espaço em $n$ fatias de largura $h$ e faça o balanço em cada uma. O que sai de uma entra na vizinha:

$$
2u_i-u_{i-1}-u_{i+1}=8h^2
$$

Na primeira fatia, a parede está a meia largura do centro, e a linha vira $3u_0-u_1=8h^2$.

```python
import numpy as np

def canal(n):
    h = 1 / n
    y = (np.arange(n) + 0.5) * h                     # centros dos volumes
    A = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)
    A[0, 0] = A[-1, -1] = 3                          # a parede está a meia célula
    u = np.linalg.solve(A, np.full(n, 8 * h**2))
    return np.abs(u - 4 * y * (1 - y)).max()

erros = [canal(n) for n in (8, 16, 32, 64)]
for n, erro in zip((8, 16, 32, 64), erros):
    print(f"{n:2} volumes   maior erro {erro:.6f}")
print("ordem observada:", np.log2(np.array(erros[:-1]) / erros[1:]).round(3))
```

```text
 8 volumes   maior erro 0.015625
16 volumes   maior erro 0.003906
32 volumes   maior erro 0.000977
64 volumes   maior erro 0.000244
ordem observada: [2. 2. 2.]
```

Dobrou as fatias, o erro caiu quatro vezes. Quatro é $2^2$: método de **ordem 2**. Se a ordem medida não bate com a prometida, procure um erro no código antes de olhar qualquer figura.

## A esteira atrás da haste

Para o ar em volta de um cilindro, use outro método, o **Boltzmann em rede**. Em cada casa de um tabuleiro moram nove grupos de partículas: um parado, quatro andando reto e quatro na diagonal. Somando os grupos $f_i$, com direções $\mathbf c_i$, saem densidade e velocidade:

$$
\rho=\sum_if_i,\qquad\rho\mathbf u=\sum_if_i\mathbf c_i
$$

A cada passo, os grupos se misturam um pouco rumo ao equilíbrio e andam uma casa. Quem bate num sólido volta. Com $a_i=\mathbf c_i\cdot\mathbf u$ e pesos $w_i$ de 4/9, 1/9 e 1/36:

$$
f_i^{eq}=w_i\rho\left[1+3a_i+4{,}5a_i^2-1{,}5|\mathbf u|^2\right],\qquad\nu=\frac{\tau-1/2}{3}
$$

$\tau$ diz quantos passos a mistura demora. As unidades são da rede: casas e passos.

```python
NY, NX = 56, 144
DIRECOES = np.array([[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]])
OPOSTA = [0, 3, 4, 1, 2, 7, 8, 5, 6]
PESOS = np.array([4 / 9] + [1 / 9] * 4 + [1 / 36] * 4)[:, None, None]
TAU = 0.62

y, x = np.indices((NY, NX))
cilindro = (x - 38)**2 + (y - 27)**2 <= 7**2
solido = cilindro | (y == 0) | (y == NY - 1)

def equilibrio(rho, u, v):
    a = DIRECOES[:, 0, None, None] * u + DIRECOES[:, 1, None, None] * v
    return PESOS * rho * (1 + 3 * a + 4.5 * a**2 - 1.5 * (u**2 + v**2))

f = equilibrio(1.0, 0.045 * ~solido, 0.0)
f[:, solido] = 0
massa_inicial = f.sum()
for passo in range(1600):
    rho = f.sum(axis=0)
    rho[solido] = 1
    u = np.tensordot(DIRECOES[:, 0], f, 1) / rho
    v = np.tensordot(DIRECOES[:, 1], f, 1) / rho
    eq = equilibrio(rho, u, v)
    depois = f + (eq - f) / TAU + equilibrio(rho, u + 1.4e-5, v) - eq
    depois[:, solido] = 0
    for i, (cx, cy) in enumerate(DIRECOES):
        f[i] = np.roll(depois[i], (cy, cx), (0, 1))          # anda uma casa
    f[:, solido] = 0
    for i, (cx, cy) in enumerate(DIRECOES):
        bate = np.roll(solido, (-cy, -cx), (0, 1)) & ~solido
        f[OPOSTA[i], bate] = depois[i, bate]                 # bateu na parede: volta

rapidez = np.hypot(u, v)
print("viscosidade:", round((TAU - 0.5) / 3, 3), "  Reynolds inicial:", round(0.045 * 14 / 0.04, 2))
print("massa perdida:", f"{abs(f.sum() / massa_inicial - 1):.0e}")
for distancia in (-20, 10, 25, 50, 80):
    print(f"{distancia:4} casas do centro do cilindro: rapidez {rapidez[27, 38 + distancia]:.4f}")
```

```text
viscosidade: 0.04   Reynolds inicial: 15.75
massa perdida: 1e-13
 -20 casas do centro do cilindro: rapidez 0.0395
  10 casas do centro do cilindro: rapidez 0.0006
  25 casas do centro do cilindro: rapidez 0.0148
  50 casas do centro do cilindro: rapidez 0.0385
  80 casas do centro do cilindro: rapidez 0.0455
```

Aí está a resposta da abertura. Logo atrás da haste, o ar quase parou. A 25 casas do centro, menos de dois diâmetros, a rapidez é 0,0148 contra 0,0395 na frente. Como a sustentação vai com o **quadrado** da velocidade, uma asa ali teria uns 14% da força esperada.

A mesma conta, rodando agora no seu navegador. Ela chega aos 1600 passos do programa em uns 10 segundos e continua. Mexa na sonda.

<cena-3d nome="esteira-da-haste"></cena-3d>

![Linhas de rapidez do ar em volta de um cilindro](/midia/t77.png)

*A altura das linhas é a rapidez local, e não uma terceira dimensão do escoamento: o cálculo é plano. Procure o vale atrás do cilindro. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: a rapidez no canal](/midia/t77-pvg1x.mp4)

![Velocidade média e máxima ao longo de 1590 passos](/midia/p77.png)

*A média, em verde, ainda está caindo no fim: o escoamento não chegou ao regime. O dourado é a rapidez máxima.*

[Vídeo 2D: média e máxima na rede](/midia/p77.mp4)

Massa conservada até a décima terceira casa. Ótimo, e **insuficiente**: um código pode conservar massa e errar o arrasto.

## Turbulência: a média que não some

Com Reynolds alto, o ar treme em todas as escalas. Calcular cada redemoinho sai caro demais, então separe a velocidade em média mais flutuação, $u=U+u'$. A média de $u'$ é zero. E a média do **produto** de duas flutuações?

```python
sorteio = np.random.default_rng(1)
sobe = sorteio.normal(0, 1, 200_000)                 # flutuação vertical
avanca = -0.4 * sobe + sorteio.normal(0, 1, 200_000)  # ar que sobe vem mais lento
print("médias das flutuações:", abs(sobe.mean()).round(2), abs(avanca.mean()).round(2))
print("média do produto:     ", (sobe * avanca).mean().round(2))
```

```text
médias das flutuações: 0.0 0.0
média do produto:      -0.4
```

Não some. Perto de uma parede, o ar que sobe vem de uma região lenta, e as duas flutuações estão ligadas: quando uma é positiva, a outra tende a ser negativa. O resultado é uma força extra nas equações da média:

$$
\rho(\partial_tU_i+U_j\partial_jU_i)=-\partial_iP+\mu\nabla^2U_i-\rho\,\partial_j\overline{u'_iu'_j}
$$

Aqui $i$ é a direção da conta (x, y ou z). O $j$ aparece repetido, e isso quer dizer: some as três direções. A barra é a média no tempo.

Esse último termo é desconhecido. Existem dois caminhos:

| Método | O que faz | Use para |
|---|---|---|
| **RANS**, equações médias (ex.: modelo SST k–ω) | aproxima o termo por um modelo | carga média |
| **LES**, simulação de grandes escalas | calcula os redemoinhos grandes e modela os pequenos | flutuações, ruído, pulsos |

## Uma hélice sopra na asa

A hélice acelera o ar de 10 para 15 m/s sobre **metade** da asa. Quanto aumenta a sustentação?

**Na mão:** na metade soprada, a força cresce $1{,}5^2=2{,}25$ vezes. No total, $(1+2{,}25)/2=1{,}625$. Guarde esse número: a CFD precisa explicar a diferença em relação a ele. O jato também **gira**: sobe de um lado e desce do outro, muda o ângulo de ataque e cria um momento de rolagem que a conta de duas metades nem enxerga.

Para a carga média, troque a hélice por um disco que empurra o ar, o disco atuador. Para o pulso de cada pá, represente as pás girando e resolva o tempo.

**Onde gastar as células?** Junto à parede, onde a velocidade muda depressa. A distância é medida por $y^+=u_\tau y/\nu$, com $u_\tau=\sqrt{|\tau_w|/\rho}$ e $\tau_w$ a tensão de atrito na parede. Com $u_\tau=0{,}6$ m/s e $y^+=1$, o centro da primeira célula fica a $0{,}000015/0{,}6=25$ micrômetros. Menos que um fio de cabelo.

Um roteiro que evita noites perdidas:

1. Resolva a asa sozinha e a hélice sozinha. Só depois junte.
2. Refine ponta da asa, folga, camada junto à parede e esteira. Afaste as bordas do domínio e repita.
3. Some pressão e atrito em cada face, e os momentos em torno do centro de massa.
4. Confira massa que entra e sai, a história das cargas e a repetição a cada volta. Refaça com metade do passo de tempo.

A força e o momento saem da tensão $\sigma$ na superfície:

$$
\sigma=-pI+\mu(\nabla\mathbf u+\nabla\mathbf u^\top),\qquad F=\int_S\sigma\mathbf n\,dS,\qquad M=\int_S(\mathbf r-\mathbf r_G)\times(\sigma\mathbf n)\,dS
$$

## A malha está fina o bastante?

Você não tem a resposta exata, mas tem três malhas. Se o erro cai com $h^p$, a razão entre diferenças sucessivas é $2^p$. Os empuxos abaixo são **sintéticos**, feitos para treinar a conta:

```python
grossa, media, fina = 10.80, 10.20, 10.05            # N, dados sintéticos
ordem = np.log2((grossa - media) / (media - fina))
limite = fina + (fina - media) / (2**ordem - 1)
indice = 1.25 * abs(fina - media) / (fina * (2**ordem - 1))
print(f"ordem {ordem:.2f}   limite {limite:.2f} N   índice da malha fina {100 * indice:.2f}%")
```

```text
ordem 2.00   limite 10.00 N   índice da malha fina 0.62%
```

![Empuxo em três malhas e valor extrapolado](/midia/83.gif)

*Os três empuxos, 10,8, 10,2 e 10,05 N, descem rumo à linha de 10 N, que nenhuma malha calculou. A numeração na imagem é de uma edição anterior.*

[Vídeo: convergência do empuxo, 12 s](/midia/cap83.mp4) · [Código da animação em Manim, classe `Cap83`](/midia/fontes-manim-83-88.zip)

A conta só vale se as diferenças encolhem e têm o mesmo sinal. Se oscilam, investigue antes de extrapolar. E cada refino em 3D multiplica as células por **oito**. A NASA tem um bom [tutorial de convergência espacial](https://www.grc.nasa.gov/www/wind/valid/tutorial/spatconv.html).

## Do CFD ao controlador

O controle não roda CFD em tempo real. Ele consulta uma tabela: força e momento por rotação, velocidade e ângulo de ataque. Separe alguns pontos para testar a tabela, avise quando a consulta sair dela e compare com medições de fora antes de voar.

**Pacote:** [Projetos-77-82.zip](/midia/projetos-77-82.zip), arquivo `p77.py`. Ele também calcula a força no cilindro pela troca de impulso em cada batida.

## Onde isso falha

- O cilindro roda num canal estreito, plano, com Reynolds perto de 16. Uma haste real, no ar livre, tem outro regime e outra esteira. Os 14% são do exemplo, não do seu drone.
- A saída do canal volta para a entrada. A esteira pode acabar chegando de novo ao cilindro.
- Só as placas tiveram a malha verificada. O cilindro, não.
- O índice de malha mede o erro da **malha**. Se o modelo de turbulência estiver errado, você converge, com muita precisão, para o valor errado.
- Nenhum caso 3D de hélice com asa foi rodado. Essa parte é roteiro.

## Experimento

Dobre os passos do cilindro, de 1600 para 3200. A rapidez atrás da haste muda? Se mudar, o que isso diz sobre os números mostrados acima?

<details>

<summary>O que aconteceu aqui</summary>

Muda. A 25 casas, a rapidez vai de 0,0148 para 0,0155, e na frente cai de 0,0395 para 0,0382. A asa ali teria 16% da força, e não 14%. Com 6400 passos, 20%.

Ou seja, os números do texto são a **foto de um instante**, e o escoamento ainda estava mudando. Antes de publicar um resultado, rode até ele parar de mudar. A figura já avisava: a média ainda caía no fim.

</details>

## Treino rápido

1. Você dobra a malha e o erro cai quatro vezes. Qual a ordem do método?
2. A massa se conserva até a décima terceira casa. O arrasto está certo?
3. Mel escorrendo da colher: Reynolds alto ou baixo? Quem manda?
4. O ar atrás da haste tem metade da velocidade. Quanto resta da sustentação de uma asa ali?
5. O índice de malha deu 0,6%. O resultado pode estar 20% errado?

<details>

<summary>Respostas do treino</summary>

1. Ordem 2: $2^2=4$.
2. Não dá para saber. Conservar massa é obrigação, não prova.
3. Baixo. Manda a viscosidade.
4. Um quarto.
5. Pode, se o modelo de turbulência estiver errado. O índice só mede o erro da malha.

</details>

## Exercícios

**1.** O erro cai de 0,008 para 0,002 ao dobrar a resolução. Qual a ordem?

<details>

<summary>Resposta 1</summary>

A razão é 4, e $\log_2 4=2$. Uma terceira malha ajuda a confirmar.

</details>

**2.** Com $D=14$ e $U=0{,}045$ na rede, qual $\tau$ dá Reynolds 30?

<details>

<summary>Resposta 2</summary>

$\nu=0{,}045\times14/30=0{,}021$, então $\tau=0{,}5+3\nu=0{,}563$. Perto de 0,5, o método fica com pouca margem e pode explodir. Verifique a estabilidade.

</details>

**3.** Uma simulação dá 1,47 N de arrasto a 10 m/s, com ar a 1,225 kg/m³ e área de 0,04 m². Qual o $C_D$?

<details>

<summary>Resposta 3</summary>

Pressão dinâmica: $\tfrac12\times1{,}225\times10^2=61{,}25$ Pa. Vezes a área, 2,45 N. $C_D=1{,}47/2{,}45=0{,}60$. Publique sempre a área que usou.

</details>

**4.** Uma hélice de duas pás gira a 3000 rpm. Que passo de tempo dá 40 amostras por passagem de pá?

<details>

<summary>Resposta 4</summary>

São 50 voltas e 100 passagens por segundo. $0{,}01/40=0{,}25$ ms. Repita com 0,125 ms e compare amplitude e fase: uma média estável pode esconder um pico mal calculado.

</details>

**Próximo:** [X12 · Equações diferenciais parciais](/matematica/edp/)
