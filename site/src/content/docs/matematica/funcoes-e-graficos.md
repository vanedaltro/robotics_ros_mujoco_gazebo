---
title: "1.2 · Funções e gráficos"
description: "Dois robôs entram no mesmo corredor, um de cada ponta. Eles vão se encontrar? Quando? E onde, para a gente já deixar o pano de chão no lugar certo?"
---

Dois robôs entram no mesmo corredor, um de cada ponta. Eles vão se encontrar? Quando? E onde, para a gente já deixar o pano de chão no lugar certo?

A resposta sai de um desenho com duas linhas. O ponto em que elas se cruzam é o encontro. Neste capítulo você aprende a ir da frase para a fórmula, da fórmula para o gráfico e do gráfico de volta para a frase. Quase tudo que um robô mede vira gráfico, então ler essas curvas é meio caminho para descobrir o que deu errado.

**Antes de começar:** isolar uma variável e a equação do segundo grau, de [Números, unidades e álgebra](/matematica/numeros-e-algebra/).

## Função é uma função mesmo

Você já escreveu centenas delas. Entra um valor, sai um valor. A mesma entrada dá sempre a mesma saída, sem estado escondido e sem número aleatório.

O primeiro robô sai da marca de 1 m e anda a 2 m/s. Em cada segundo ele soma 2 m:

| Tempo $t$ (s) | 0 | 1 | 2 | 3 |
|---|---:|---:|---:|---:|
| Posição $x_A$ (m) | 1 | 3 | 5 | 7 |

A regra é "comece em 1 e some 2 por segundo":

$$
x_A(t)=1+2t.
$$

Lê-se "xis A de tê". Aqui mora uma ambiguidade antiga: $x(t)$ é a função $x$ aplicada a $t$, e não $x$ vezes $t$. O contexto resolve. Se a letra é o nome de algo que varia com outra coisa, os parênteses são de chamada, como em `x(t)`.

O conjunto de entradas aceitas é o **domínio**. Para $\sqrt x$ com números reais, a entrada não pode ser negativa. Para $1/x$, não pode ser zero. Ignorar o domínio é o equivalente matemático de não tratar exceção.

## Da tabela ao gráfico

Cada coluna da tabela vira um ponto: ande $t$ para a direita e $x$ para cima. Os pontos de $x_A$ ficam alinhados porque o acréscimo é sempre o mesmo.

![Três funções que aparecem em robótica: duas retas que se cruzam, uma parábola com seu ponto mais alto e um comando que satura.](/midia/mat-funcoes.png)

Cuidado com a leitura mais comum e mais errada: num gráfico de posição por tempo, a linha **não** é o caminho do robô. Ele anda em linha reta pelo corredor o tempo todo. O que sobe no papel é a posição.

### A inclinação da reta

Olhe o robô A entre 1 s e 3 s. Ele foi de 3 m para 7 m: andou 4 m em 2 s, ou seja, 2 metros a cada segundo. Escolha outros dois instantes e dá 2 de novo. Esse número que não muda é a inclinação da reta.

Uma reta tem a forma

$$
y=mx+n.
$$

$n$ é o valor quando $x=0$: onde a reta corta o eixo vertical. $m$ é a **inclinação**: quanto $y$ muda quando $x$ aumenta 1. Com dois pontos quaisquer da reta,

$$
m=\frac{\Delta y}{\Delta x}=\frac{y_2-y_1}{x_2-x_1}.
$$

O triângulo $\Delta$ (delta) significa "variação de": valor final menos valor inicial. Para o robô A, entre 1 s e 3 s, $m=(7-3)/(3-1)=2$ m/s. Olhe a unidade: metros divididos por segundos. No gráfico de posição por tempo, a inclinação **é** a velocidade. Linha horizontal, robô parado. Linha descendo, robô voltando.

## O encontro no corredor

O segundo robô sai da marca de 9 m e vem a 1 m/s no sentido contrário:

$$
x_B(t)=9-t.
$$

Eles se encontram quando as posições são iguais. É só escrever isso:

$$
1+2t=9-t\quad\Longrightarrow\quad 3t=8\quad\Longrightarrow\quad t=\frac83\approx2{,}67\ \text{s}.
$$

Coloque em qualquer uma das duas: $x=1+2\times\tfrac83=\tfrac{19}{3}\approx6{,}33$ m. O pano vai na marca de 6,33 m.

```python
def posicao_a(t):
    return 1 + 2 * t

def posicao_b(t):
    return 9 - t

for t in [0, 1, 2, 3]:
    print(t, posicao_a(t), posicao_b(t))

t_encontro = (9 - 1) / (2 + 1)
print("encontro:", round(t_encontro, 3), "s em", round(posicao_a(t_encontro), 3), "m")
```

```text
0 1 9
1 3 8
2 5 7
3 7 6
encontro: 2.667 s em 6.333 m
```

Na tabela, A está atrás de B em 2 s e à frente em 3 s. A troca de ordem já denuncia que houve um encontro no meio. Esse truque, procurar onde o sinal da diferença muda, é um jeito de resolver equações no computador quando a álgebra não ajuda.

Aqui os dois robôs riscam o próprio gráfico enquanto andam. Mude as velocidades e veja o cruzamento mudar de lugar.

<cena-3d nome="encontro-no-corredor"></cena-3d>

**Mude e preveja.** Faça o robô A andar a 7 m/s. O encontro fica mais perto de qual ponta? Escreva o palpite antes de rodar. A conta dá $t=8/8=1$ s, na marca de 8 m.

## O zoológico das funções úteis

### Proporcional e inversa

Se $y=kx$, dobrar $x$ dobra $y$. É o caso da mola e do torque ideal do motor. Se $y=k/x$, dobrar $x$ corta $y$ pela metade. Para percorrer 6 m, o tempo é $t=6/v$: a 2 m/s são 3 s, a 4 m/s são 1,5 s. Com $v$ chegando perto de zero o tempo cresce sem limite, o que faz sentido para quem não sai do lugar.

### Quadrática

A bola lançada para cima tem altura $h(t)=8t-5t^2$. O gráfico é uma parábola. Para achar onde ela corta o zero, coloque $t$ em evidência: $t(8-5t)=0$. Uma multiplicação só dá zero se um dos fatores for zero. Ou $t=0$, ou $8-5t=0$, que dá $t=1{,}6$ s. Pela simetria, o ponto mais alto fica no meio, em 0,8 s:

$$
h(0{,}8)=8\times0{,}8-5\times0{,}64=6{,}4-3{,}2=3{,}2\ \text{m}.
$$

Esse ponto se chama **vértice**. Para $ax^2+bx+c$ ele está em $x=-b/(2a)$, bem no meio das duas raízes da fórmula do segundo grau. Se $a$ é positivo a parábola abre para cima e o vértice é o ponto mais baixo. Guarde essa imagem: "tigela com fundo" é como a gente vai enxergar os problemas de otimização.

### Módulo

$|x|$ tem forma de V. Ele serve para dizer "o erro é pequeno" sem escolher um lado. A desigualdade $|x-2|<0{,}1$ significa que $x$ está entre 1,9 e 2,1: a distância até 2 é menor que 0,1.

Desigualdades se resolvem como equações, com uma pegadinha: multiplicar ou dividir por número negativo **vira** o sinal. De $-2x<6$ sai $x>-3$. Teste com $x=0$: $0<6$ vale, e 0 é de fato maior que $-3$.

### Saturação

O controlador pede 12 V. A bateria entrega 6 V. O motor não está impressionado com o pedido. Essa função "corta" o que passa do limite:

$$
\operatorname{sat}(u)=\begin{cases}-6,&u<-6\\u,&-6\le u\le6\\6,&u>6.\end{cases}
$$

A chave com casos é o `if/elif/else` da matemática.

## Uma função dentro da outra

Compor é passar a saída de uma função para a entrada de outra, como em `saturar(controlador(erro))`. A ordem importa: a função de dentro roda primeiro.

```python
def saturar(valor, limite):
    return max(-limite, min(limite, valor))

def controlador(erro, ganho=4):
    return ganho * erro

for erro in [0.5, 1.5, 3.0, -3.0]:
    pedido = controlador(erro)
    print(erro, pedido, saturar(pedido, 6))
```

```text
0.5 2.0 2.0
1.5 6.0 6
3.0 12.0 6
-3.0 -12.0 -6
```

Escreve-se $g(f(x))$, e lê-se de dentro para fora. Pegue $f(x)=4x$ e $g(x)=x+1$, com entrada 2. Em $g(f(2))$, primeiro $f(2)=8$, depois $g(8)=9$. Em $f(g(2))$, primeiro $g(2)=3$, depois $f(3)=12$. Trocar a ordem troca o resultado.

A **função inversa** desfaz a primeira. O robô A responde "onde estou no instante $t$?" com $x=1+2t$. A pergunta ao contrário, "em que instante passo por $x$?", pede a volta: isole $t$ e sai $t=(x-1)/2$. Em 7 m, $t=3$ s, igual à tabela.

Outro exemplo. Se $F=(9/5)C+32$ converte Celsius em Fahrenheit, isole $C$ e você tem a volta: $C=(5/9)(F-32)$. Nem toda função tem volta. A saturação não tem: se saíram 6 V, o pedido pode ter sido 6, 12 ou 500. A informação se perdeu. O quadrado também não, porque 3 e $-3$ dão 9. Na notação, $f^{-1}$ é a inversa, e não $1/f$.

## Mover e esticar um gráfico

Quatro ajustes resolvem quase tudo o que você precisa para encaixar uma curva em dados:

| Fórmula | O que faz com o gráfico de $f(t)$ |
|---|---|
| $f(t)+c$ | sobe $c$ |
| $f(t-c)$ | atrasa $c$, ou seja, anda para a direita |
| $Af(t)$ | estica na vertical |
| $f(kt)$ | com $k>1$, acelera: comprime na horizontal |

O segundo sempre estranha, porque há um menos e o gráfico vai para a direita. Pense no tempo: se um robô repete o movimento do outro com 3 s de atraso, no instante 5 s ele faz o que o primeiro fez em 2 s. Então a posição dele é $f(t-3)$.

<cena-3d nome="copia-atrasada"></cena-3d>

## Onde isso falha

Nosso modelo diz que o robô B está em $9-t$ para sempre. Em 100 s ele estaria a 91 m atrás da parede. A fórmula não sabe que existe parede, nem que os robôs bateram um no outro aos 2,67 s. Todo gráfico vem com uma faixa em que ele vale. Fora dela, a reta continua muito confiante e completamente errada.

## Treino rápido

1. Se $f(x)=3x-2$, quanto vale $f(4)$? E $f(-1)$?
2. Qual a inclinação da reta que passa por $(1,\,5)$ e $(3,\,1)$?
3. Escreva a reta com inclinação 2 que passa por $(1,\,5)$.
4. Para que $x$ temos $3x-2=0$?
5. Onde fica o vértice de $x^2-6x+5$, e quanto vale ali?
6. Quais $x$ satisfazem $|x-1|\le3$?
7. Resolva $4-2x>10$.
8. Com $f(x)=x^2$ e $g(x)=x+3$, calcule $f(g(1))$ e $g(f(1))$.
9. Encontre a inversa de $y=2x+6$.
10. Uma viagem leva 40 s a 0,5 m/s. Quanto leva a 2 m/s?

<details>
<summary>Respostas do treino</summary>

1. 10 e $-5$
2. $(1-5)/(3-1)=-2$
3. $5=2\times1+n$ dá $n=3$, então $y=2x+3$
4. $x=2/3$
5. $x=3$, e o valor é $9-18+5=-4$
6. De $-2$ a 4, incluindo as pontas
7. $-2x>6$, logo $x<-3$ (o sinal virou)
8. $f(4)=16$ e $g(1)=4$
9. $x=(y-6)/2$
10. São 20 m; a 2 m/s, 10 s. Velocidade quatro vezes maior, tempo quatro vezes menor

</details>

## Exercícios

**1.** O gráfico de posição de um robô sobe de 0 a 4 m entre 0 e 2 s, fica horizontal até 5 s e desce até 1 m em 8 s. Conte a história, com velocidades.

<details>
<summary>Resposta 1</summary>

Avança a 2 m/s por 2 s, para por 3 s e volta por 3 s com velocidade $(1-4)/(8-5)=-1$ m/s. Termina a 1 m da origem. O sinal negativo é o sentido, e a rapidez da volta é 1 m/s.

</details>

**2.** Um robô sai de 0 m a 0,5 m/s. Outro sai do mesmo lugar 4 s depois, a 1,5 m/s. Quando e onde o segundo alcança o primeiro?

<details>
<summary>Resposta 2</summary>

$0{,}5t=1{,}5(t-4)$. Abrindo: $0{,}5t=1{,}5t-6$, então $t=6$ s, a 3 m. O atraso aparece como $t-4$, igual à tabela dos gráficos deslocados.

</details>

**3.** A posição de um carrinho é $x(t)=t^2-4t+3$ metros. Quando ele passa pela origem? Qual a menor posição que ele atinge?

<details>
<summary>Resposta 3</summary>

$t^2-4t+3=(t-1)(t-3)$, zero em 1 s e 3 s. O vértice está no meio, em 2 s, com $x=4-8+3=-1$ m. Ele passa da origem, chega a 1 m do outro lado e volta.

</details>

**4.** Um sensor devolve 0,5 V a 0 cm e 4,5 V a 80 cm, e a relação é uma reta. Escreva uma função que transforme tensão em distância. Que distância corresponde a 2 V?

<details>
<summary>Resposta 4</summary>

A inclinação é $4/80=0{,}05$ V/cm, então $V=0{,}5+0{,}05d$. A inversa é $d=(V-0{,}5)/0{,}05$. Com 2 V, $d=30$ cm. Calibrar um sensor linear é isto: achar a reta e usar a volta.

</details>

**5.** O controlador usa ganho 4 e saturação de 6 V. A partir de que erro ele deixa de responder a um erro maior? O que acontece com esse valor se o ganho dobrar?

<details>
<summary>Resposta 5</summary>

Satura quando $|4e|=6$, isto é, $|e|=1{,}5$. Com ganho 8 satura em 0,75. Ganho maior responde mais forte perto do alvo e bate no teto mais cedo. Longe do alvo, os dois controladores fazem exatamente a mesma coisa.

</details>

**Próximo:** [1.3 · Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/)
