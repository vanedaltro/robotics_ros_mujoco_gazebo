---
title: "2.3 · Trabalho, energia e impulso"
description: "Solte um robô de 1 metro de altura. (Um barato, por favor.) A que velocidade ele chega ao chão?"
---

Solte um robô de 1 metro de altura. (Um barato, por favor.) A que velocidade ele chega ao chão?

Dá para resolver com a segunda lei, passo a passo no tempo. Mas existe um atalho: comparar o começo com o fim, sem olhar o meio. Esse atalho é a **energia**, e ele ainda diz que bateria comprar, que motor escolher e se o seu simulador está mentindo.

**Antes de começar:** [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/) e [Integrais: somar pequenos pedaços](/matematica/integrais/).

## Trabalho: força que anda

Segurar uma mochila cansa você, mas para a física não realiza trabalho nenhum: a mochila não saiu do lugar. **Trabalho** é força vezes a distância percorrida *na direção da força*:

$$
W=F\,d\,\cos\theta.
$$

$F$ é a força em newtons, $d$ a distância em metros e $\theta$ o ângulo entre as duas. A unidade é o newton-metro, que aqui ganha o nome de **joule** (J).

**Na mão.** Puxe um carrinho com 10 N por 3 m. Corda na horizontal: $10\times3=30$ J. Corda inclinada 60°: só metade da força puxa para a frente ($\cos60°=0{,}5$), e o trabalho cai para 15 J.

O cosseno faz três coisas úteis:

* força a favor do movimento ($\theta=0$): trabalho positivo, o corpo recebe energia;
* força contra ($\theta=180°$): trabalho negativo, o corpo perde energia. É o atrito;
* força de lado ($\theta=90°$): zero. A normal em um piso plano não dá nem tira nada.

Quando a força muda pelo caminho, pique o caminho em pedacinhos e some. É uma integral:

$$
W=\int F\,dx.
$$

Ou seja, o trabalho é a **área** embaixo do gráfico de força por posição.

![Trabalho como área: um retângulo de 19,62 J ao levantar 2 kg e um triângulo de 2 J ao esticar uma mola](/midia/trabalho-como-area.png)

## De onde sai o mgh

Levante um robô de massa $m$ até uma altura $h$, bem devagar. Devagar quer dizer sem acelerar, então sua mão faz exatamente a força do peso, $mg$, para cima. A distância é $h$, na mesma direção. O trabalho:

$$
W=mg\times h=mgh.
$$

Pronto, essa é a dedução inteira. É o retângulo da esquerda na figura: 2 kg por 1 m custam $19{,}62\times1=19{,}62$ J.

E para onde foi essa energia? O robô está parado lá em cima. Ela ficou guardada na altura, pronta para ser devolvida se ele cair. A gente chama isso de **energia potencial gravitacional**:

$$
U=mgh.
$$

E se você subir por uma rampa em vez de levantar reto? Sem atrito, a força necessária é $mg\operatorname{sen}\alpha$, menor. Mas o caminho fica mais longo: para subir $h$, a rampa tem comprimento $h/\operatorname{sen}\alpha$. Multiplique e o seno cancela: $mgh$ de novo. A rampa troca força por distância. Desconto em energia, nenhum.

O zero da altura é você quem escolhe: chão, mesa, eixo da roda. Só a *diferença* de altura importa.

### E a mola: por que tem um meio?

Para esticar uma mola de rigidez $k$ até $x$, a força começa em zero e termina em $kx$. A área é um triângulo de base $x$ e altura $kx$. (Na integral, $s$ é o esticamento no meio do caminho, indo de 0 até $x$.)

$$
U=\int_0^x ks\,ds=\tfrac12kx^2.
$$

O meio é o meio da área do triângulo. Uma mola de 100 N/m esticada 20 cm guarda $\tfrac12\times100\times0{,}2^2=2$ J.

Derivando a energia em relação a $x$ volta $kx$, a força que a sua mão faz. A força *da mola* é o oposto, $-kx$. Vale em geral: a força aponta para onde a energia potencial diminui, $F=-dU/dx$. Coisas rolam ladeira abaixo.

Teste com o peso: $U=mgh$, a derivada em $h$ é $mg$, e a força é $-mg$. O menos diz "para baixo". Confere.

## De onde sai o ½mv²

Agora a energia de quem está em movimento. Primeiro com força constante, que só pede as fórmulas da escola. Um carrinho parado acelera com $a=F/m$ durante um tempo $t$. Ele chega a $v=at$ e anda $d=\tfrac12at^2$. O trabalho é força vezes distância:

$$
W=F\,d=(ma)\left(\tfrac12at^2\right)=\tfrac12m(at)^2=\tfrac12mv^2.
$$

**Na mão.** São os 4 N no carrinho de 2 kg de [antes](/fisica/leis-de-newton/): em 2 s ele andou 4 m e chegou a 4 m/s. Trabalho: $4\times4=16$ J. Energia: $\tfrac12\times2\times4^2=16$ J. Bateu.

E se a força mudar no caminho? Comece na segunda lei e pergunte quanto trabalho a força resultante faz:

$$
W=\int F\,dx=\int m\frac{dv}{dt}\,dx.
$$

Troque a ordem: $\dfrac{dv}{dt}\,dx=\dfrac{dx}{dt}\,dv=v\,dv$. Em palavras, o deslocamento dividido pelo tempo é a velocidade. A integral passa a ser em $v$:

$$
W=\int_{v_i}^{v_f}mv\,dv=\tfrac12mv_f^2-\tfrac12mv_i^2.
$$

A quantidade $\tfrac12mv^2$ é a **energia cinética**. E a frase completa, conhecida como teorema do trabalho e energia: *o trabalho da força resultante é o quanto a energia cinética mudou*.

O quadrado tem consequência prática: dobrar a velocidade do robô quadruplica a energia que o freio precisa engolir.

## O robô que caiu, enfim

Na queda só o peso trabalha. O que a altura perde, a velocidade ganha, e a soma não muda:

$$
E=mgh+\tfrac12mv^2=\text{constante}.
$$

No começo, altura $H$ e velocidade zero. No chão, altura zero:

$$
mgH=\tfrac12mv^2\quad\Rightarrow\quad v=\sqrt{2gH}.
$$

Para 1 m: $\sqrt{2\times9{,}81\times1}=4{,}43$ m/s, uns 16 km/h. Sem saber quanto tempo demorou e sem saber a massa.

![Barras de energia potencial e cinética que se compensam durante a descida](/midia/b07.png)

A barra verde (potencial) encolhe enquanto a laranja (cinética) cresce, e a soma fica na linha de cima. A numeração na imagem é de uma edição anterior. [Ver em 02:24 do filme](/midia/robotica-manim.mp4).

Em que altura as duas são iguais? Quando metade da energia já mudou de lado: $mgh=mg(H-h)$, que dá $h=H/2$.

E se o robô descer pendurado em um fio, em vez de cair reto? Solte e compare a rapidez lá embaixo.

<cena-3d nome="pendulo-energia"></cena-3d>

O programa abaixo simula a queda de 2 kg e abre a contabilidade no caminho:

```python
massa = 2.0
g = 9.81
altura_inicial = 1.0
passo = 0.0001

altura = altura_inicial
velocidade = 0.0
proxima = 1.0
print("altura  potencial  cinética  soma")
while altura > 0:
    if altura <= proxima + 1e-9:
        potencial = massa * g * altura
        cinetica = massa * velocidade**2 / 2
        print(f"{altura:5.2f} m {potencial:7.2f} J {cinetica:7.2f} J {potencial + cinetica:7.2f} J")
        proxima -= 0.25
    velocidade += g * passo
    altura -= velocidade * passo
print(f"chegada: {velocidade:.3f} m/s; previsto: {(2 * g * altura_inicial) ** 0.5:.3f} m/s")
```

```
altura  potencial  cinética  soma
 1.00 m   19.62 J    0.00 J   19.62 J
 0.75 m   14.71 J    4.91 J   19.62 J
 0.50 m    9.81 J    9.81 J   19.62 J
 0.25 m    4.90 J   14.71 J   19.62 J
chegada: 4.429 m/s; previsto: 4.429 m/s
```

## Potência: a energia com pressa

Subir uma escada andando ou correndo custa a mesma energia. Quem corre chega bufando porque gastou essa energia em menos tempo. **Potência** é energia por segundo, em **watts** (1 W = 1 J/s):

$$
P=\frac{dW}{dt}=F\,\frac{dx}{dt}=F\,v.
$$

Levantar 1 kg por 1 m pede 9,81 J. Em 2 s, dá 4,905 W em média. Em meio segundo, 19,6 W: a mesma energia, um motor quatro vezes mais potente.

Guarde a divisão de tarefas. A **bateria** precisa ter energia suficiente. O **motor** precisa ter potência suficiente. Uma bateria de 10 Wh guarda $10\times3600=36\,000$ J, já que uma hora tem 3600 s. Em teoria, isso levanta nossos 2 kg até 1 m mais de 1800 vezes. Na prática os motores esquentam, a eletrônica bebe a parte dela, e a conta real vem em [Motores, transmissões e baterias](/robo-real/motores-e-baterias/).

## Para onde foi a energia que sumiu?

Um carrinho é empurrado por 6 N constantes e freado por atrito viscoso, $-bv$. Depois de um tempo, a velocidade para de subir. O motor continua gastando. Onde vai parar essa energia?

Multiplique a segunda lei, $m\dot v=F-bv$, pela velocidade:

$$
mv\dot v=Fv-bv^2.
$$

O lado esquerdo é a derivada da energia cinética. Pela regra da cadeia, $\frac{d}{dt}\left(\tfrac12mv^2\right)=mv\dot v$. Então:

$$
\underbrace{\frac{d}{dt}\left(\tfrac12mv^2\right)}_{\text{cinética mudando}}=\underbrace{Fv}_{\text{motor entrega}}-\underbrace{bv^2}_{\text{atrito vira calor}}.
$$

Quando a velocidade estaciona, o lado esquerdo é zero e tudo que o motor entrega vira calor. A velocidade final sai de $F=bv$: com $b=2$ N·s/m, são 3 m/s e **18 W** esquentando a graxa.

O termo $bv^2$ nunca é negativo. Atrito não devolve. Se um simulador mostrar energia subindo do nada, procure um sinal trocado no atrito antes de culpar o controlador.

O SymPy confirma a igualdade para qualquer instante e acha a velocidade final:

```python
import sympy as sp

t, m, F, b = sp.symbols("t m F b", positive=True)
v = F / b * (1 - sp.exp(-b * t / m))
cinetica = m * v**2 / 2
diferenca = sp.diff(cinetica, t) - (F * v - b * v**2)
print(sp.simplify(diferenca), sp.limit(v, t, sp.oo))
```

```
0 F/b
```

A fórmula de $v(t)$ aparece deduzida em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/). Esta e outras verificações estão no caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb).

## Impulso: força vezes tempo

O trabalho soma a força ao longo do *caminho*. O **impulso** soma a mesma força ao longo do *tempo*. Integre $F=m\dot v$ em $t$:

$$
J=\int_{t_1}^{t_2}F\,dt=mv(t_2)-mv(t_1)=\Delta p.
$$

O impulso, em N·s, é a mudança da quantidade de movimento $p=mv$.

![Força constante de 3 N com a área de impulso sendo preenchida](/midia/b08.png)

Na figura, 3 N durante 2 s dão 6 N·s, a área do retângulo inteiro (o quadro foi capturado antes de ele se completar). Para dar o mesmo impulso em 1 s, são necessários 6 N. A numeração na imagem é de uma edição anterior. [Ver em 02:48 do filme](/midia/robotica-manim.mp4).

É a mesma ideia de área que transforma velocidade em deslocamento:

![Área sob a velocidade, igual ao deslocamento](/midia/b04.png)

Troque o eixo de velocidade por força e o deslocamento vira impulso.

### Por que para-choque é mole

Um robô de 2 kg bate na parede a 1 m/s e para. O impulso é $2\times1=2$ N·s, não tem negociação. O que se negocia é o tempo:

| Batida | Duração | Força média |
| --- | --- | --- |
| Metal na parede | 10 ms | 200 N |
| Com espuma | 100 ms | 20 N |

<cena-3d nome="para-choque-compra-tempo"></cena-3d>

Mesma mudança de velocidade, força dez vezes menor. O para-choque compra tempo. O caso do robô que quica está em [Impacto e restituição](/bracos/impacto/).

### Qual dos dois eu uso?

Pergunta com **distância** ou altura: energia. Pergunta com **tempo** ou batida: impulso. Os dois são a segunda lei integrada, então precisam concordar. Vamos cobrar isso do computador, no carrinho de 6 N:

```python
massa = 2.0     # kg
b = 2.0         # N·s/m
forca = 6.0     # N
passo = 0.0001  # s

velocidade = 0.0
trabalho = 0.0
dissipada = 0.0
impulso = 0.0
for _ in range(80_000):
    aceleracao = (forca - b * velocidade) / massa
    velocidade_nova = velocidade + aceleracao * passo
    velocidade_media = (velocidade + velocidade_nova) / 2
    trabalho += forca * velocidade_media * passo
    dissipada += b * velocidade_media**2 * passo
    impulso += (forca - b * velocidade_media) * passo
    velocidade = velocidade_nova

cinetica = massa * velocidade**2 / 2
print(f"velocidade final     {velocidade:.4f} m/s")
print(f"trabalho do motor    {trabalho:.3f} J")
print(f"cinética + perdas    {cinetica + dissipada:.3f} J")
print(f"impulso resultante   {impulso:.4f} N·s")
print(f"massa × velocidade   {massa * velocidade:.4f} kg·m/s")
print(f"potência dissipada   {b * velocidade**2:.2f} W")
```

```
velocidade final     2.9990 m/s
trabalho do motor    126.007 J
cinética + perdas    126.007 J
impulso resultante   5.9977 N·s
massa × velocidade   5.9980 kg·m/s
potência dissipada   17.99 W
```

Energia fecha. Impulso e quantidade de movimento diferem na quarta casa por causa do passo de tempo. Repare na proporção: dos 126 J gastos, só 9 J estão no movimento. O resto virou calor.

**Experimento.** Troque a massa para 1 kg e preveja: a velocidade final muda? E os 18 W?

<details>

<summary>O que aconteceu aqui</summary>

Muda. Com 1 kg, ele chega a 3 m/s e chega mais cedo. Os 18 W ficam iguais: potência é força vezes velocidade, e a massa não entra.

</details>

## Onde isso falha

"Energia total constante" só vale sem atrito e sem motor. Com eles, você precisa anotar o que entrou e o que saiu. E energia não tem direção: ela diz que o robô chega a 4,43 m/s, mas não diz para que lado, nem quando.

## Treino rápido

Use $g=9{,}81$ m/s².

1. O trabalho de 20 N por 1,5 m, na direção do movimento
2. O trabalho da normal quando o robô anda 5 m em piso plano
3. A energia cinética de 4 kg a 3 m/s
4. A velocidade de chegada de uma queda de 5 m
5. A força média para parar um robô de 3 kg, a 2 m/s, em 0,1 s

<details>
<summary>Respostas do treino</summary>

1. 30 J
2. Zero: ela é perpendicular ao caminho
3. $\tfrac12\times4\times9=18$ J
4. $\sqrt{2\times9{,}81\times5}\approx9{,}90$ m/s
5. $3\times2/0{,}1=60$ N

</details>

## Exercícios

**1.** Um robô de 5 kg sobe 0,4 m em uma rampa em 4 s. Qual é a energia mínima e a potência média?

**2.** Uma mola de 800 N/m comprimida 5 cm lança uma bola de 50 g para cima. Até que altura ela sobe, sem perdas, medindo a partir da posição da mola comprimida?

**3.** Um carrinho de 2 kg a 1,5 m/s desliza até parar com atrito cinético $\mu_k=0{,}3$. Que distância percorre? Resolva por energia.

**4.** No exercício 3, quanto tempo ele leva? Resolva por impulso.

**5.** Com $F=6$ N e $b=2$ N·s/m, compare massas de 1 e 2 kg: velocidade final, energia cinética final e impulso total.

<details>

<summary>Resposta 1</summary>

$W=mgh=5\times9{,}81\times0{,}4=19{,}62$ J. Em 4 s, 4,9 W. A inclinação não importa enquanto não houver atrito.

</details>

<details>

<summary>Resposta 2</summary>

A mola guarda $\tfrac12\times800\times0{,}05^2=1$ J. Tudo vira altura: $h=1/(0{,}05\times9{,}81)=2{,}04$ m, contados a partir da mola comprimida.

</details>

<details>

<summary>Resposta 3</summary>

O atrito $\mu_kmg$ consome a energia cinética: $\mu_kmg\,d=\tfrac12mv^2$. A massa cancela e $d=v^2/(2\mu_kg)=2{,}25/5{,}886=0{,}382$ m.

</details>

<details>

<summary>Resposta 4</summary>

O impulso do atrito zera a quantidade de movimento: $\mu_kmg\,t=mv$, então $t=v/(\mu_kg)=1{,}5/2{,}943=0{,}510$ s. Confira: a velocidade média é 0,75 m/s, e $0{,}75\times0{,}510=0{,}382$ m.

</details>

<details>

<summary>Resposta 5</summary>

A velocidade final é $F/b=3$ m/s nas duas. A cinética é 4,5 J com 1 kg e 9 J com 2 kg. O impulso resultante é $mv$: 3 e 6 N·s. Em 8 s, partindo do repouso, $v=3(1-e^{-2t/m})$ dá 2,9999997 m/s com 1 kg e 2,998994 m/s com 2 kg. A mais pesada chega ao mesmo lugar, só que demora mais.

</details>

**Próximo:** [2.4 · Rotação, torque e centro de massa](/fisica/rotacao-e-torque/)
