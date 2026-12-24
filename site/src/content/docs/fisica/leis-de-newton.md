---
title: "2.1 · Massa, força e as leis de Newton"
description: "Desligue o motor e o robô para. Então ele precisa de força para continuar andando, certo?"
---

Desligue o motor e o robô para. Então ele precisa de força para continuar andando, certo?

Errado, e esse engano durou uns dois mil anos. O robô para **porque** existe uma força: o atrito, puxando para trás. Tire o atrito e ele segue em frente sozinho, sem motor, sem bateria, sem pressa de voltar. A força não mantém o movimento. Ela *muda* o movimento.

Este capítulo inteiro sai dessa frase. No fim, você vai saber olhar para um robô, desenhar as forças certas e calcular como ele acelera.

**Antes de começar:** [Vetores](/matematica/vetores/), [Derivadas](/matematica/derivadas/) e [Integrais](/matematica/integrais/).

[Assistir às três leis em vídeo · 24 s](/midia/newton.mp4)

## Três palavras que a gente confunde: velocidade, aceleração e força

A **posição** $x$ diz onde o carrinho está, em metros. A **velocidade** $v$ diz quantos metros ele anda por segundo (m/s). A **aceleração** $a$ diz quanto a velocidade muda por segundo. Se ela aumenta 2 m/s a cada segundo, a aceleração é 2 m/s por segundo, que se escreve 2 m/s².

Cada uma é a derivada da anterior:

$$
v=\dot x=\frac{dx}{dt},\qquad a=\dot v=\ddot x=\frac{d^2x}{dt^2}.
$$

Um ponto em cima da letra quer dizer "derivada no tempo"; dois pontos, derivada segunda. É só uma escrita mais curta.

E a **força**? É um empurrão ou um puxão que um corpo aplica em outro. Tem tamanho e direção, então é um vetor, e a gente desenha como seta. A unidade é o **newton** (N).

Quando várias forças agem juntas, o que conta é a soma vetorial delas, chamada de **força resultante**. Dois amigos puxando a mesma corda com 5 N para lados opostos dão resultante zero. Muito esforço, nenhum resultado.

## Massa não é peso

A balança do banheiro mostra "70 kg" e a gente chama aquilo de peso. Na física são duas coisas diferentes.

* **Massa** ($m$, em quilogramas) é quanta matéria o corpo tem. Ela mede a teimosia dele: quanto maior a massa, mais difícil é mudar a velocidade. A massa é a mesma na Terra, na Lua ou flutuando no espaço.
* **Peso** (em newtons) é a *força* com que a gravidade puxa o corpo. Muda de planeta para planeta.

Perto do chão da Terra, tudo que cai livre, sem ar atrapalhando, acelera 9,81 m/s². Esse número se chama $g$. O peso é

$$
P=mg.
$$

Um robô de 2 kg pesa $2\times 9{,}81=19{,}62$ N aqui. Na Lua, onde $g$ vale cerca de 1,62 m/s², ele pesaria 3,24 N. Continuaria com 2 kg, e bater nele de lado doeria o mesmo tanto no motor.

Sempre que uma conta de força der um número estranho, umas dez vezes maior ou menor que o esperado, desconfie: alguém usou quilo no lugar de newton.

## Primeira lei: sem resultante, nada muda

![Carrinho com velocidade constante de 1 m/s sobre uma régua](/midia/newton.png)

Na figura, o carrinho anda a 1 m/s e a soma das forças é zero. A cada segundo ele avança o mesmo metro. É a **primeira lei de Newton**: se a força resultante é zero, a velocidade não muda.

$$
\sum \vec F=0\quad\Longrightarrow\quad \vec v\ \text{constante}.
$$

(A seta em cima da letra avisa que é vetor, igual ao negrito da Parte 1. É como a gente escreve no caderno.)

O símbolo $\sum$ é "some tudo". Ficar parado é só o caso em que a velocidade constante vale zero.

Repare que velocidade é vetor, tem direção. Um robô fazendo uma curva a 1 m/s cravados está mudando de velocidade, porque está mudando de direção. Logo, existe uma força agindo nele. A gente calcula essa força em [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/).

## Segunda lei: quanto muda

Se existe resultante, a velocidade muda. Quanto?

$$
\sum \vec F=m\,\vec a
$$

Força resultante igual a massa vezes aceleração. Virando a fórmula, $a=F/m$: dobrar a força dobra a aceleração, dobrar a massa corta a aceleração pela metade. Daí sai também o que é um newton: a força que faz 1 kg acelerar 1 m/s². Ou seja, 1 N = 1 kg·m/s².

![Força de 4 N acelerando um carrinho de 2 kg](/midia/newton12.png)

### Na mão

Carrinho de 2 kg, parado, sem atrito. Aplicamos 4 N durante 2 s.

$$
a=\frac{4\ \text{N}}{2\ \text{kg}}=2\ \text{m/s}^2
$$

A velocidade cresce 2 m/s a cada segundo:

| Tempo | Velocidade | Posição |
| ----- | ---------- | ------- |
| 0 s   | 0 m/s      | 0 m     |
| 1 s   | 2 m/s      | 1 m     |
| 2 s   | 4 m/s      | 4 m     |

De onde veio a coluna da posição? De integrar. A aceleração é constante, então a velocidade é a área de um retângulo de altura $a$ e largura $t$. A posição é a área embaixo da velocidade, que é um triângulo de base $t$ e altura $at$.

Aos 2 s, o triângulo tem base 2 s e altura 4 m/s: $\tfrac12\times2\times4=4$ m. É o último número da tabela. Com letras no lugar dos números, e contando que ele pode já começar andando:

$$
v(t)=v_0+at,\qquad x(t)=x_0+v_0t+\tfrac12at^2.
$$

$x_0$ e $v_0$ são a posição e a velocidade no início. Com os dois zerados, $x(2)=\tfrac12\cdot2\cdot2^2=4$ m. Bate com a tabela.

:::caution

Essas duas fórmulas só valem com aceleração constante. Se a força muda no caminho, a gente volta para a integral ou para o computador.

:::

Agora ponha 1 N de resistência para trás. A resultante cai para $4-1=3$ N, a aceleração para 1,5 m/s², e em 2 s o carrinho anda 3 m em vez de 4. Na segunda lei entra a **soma** das forças, nunca só a do motor.

Confira os dois casos: deixe a resistência em zero, depois em 1 N.

<cena-3d nome="segunda-lei"></cena-3d>

### A versão original de Newton

*Na primeira leitura, guarde só o nome e a conta $p=mv$: um robô de 2 kg a 3 m/s tem $p=6$ kg·m/s. O resto volta em [Trabalho, energia e impulso](/fisica/energia-e-impulso/).*

O produto $p=mv$ se chama **quantidade de movimento** (ou momento linear), em kg·m/s. A forma mais geral da segunda lei é

$$
\sum\vec F=\frac{d\vec p}{dt}=\frac{d(m\vec v)}{dt}=m\vec a.
$$

O último passo tira $m$ da derivada, e isso só pode quando a massa é constante. Para um robô, quase sempre é. Para um corpo com muitas partes, $\vec v$ e $\vec a$ são as do **centro de massa**, o ponto médio da massa.

## Terceira lei: força sempre vem em par

![Dois carrinhos se empurrando com forças opostas](/midia/newton21.png)

Se o carrinho A empurra o B, o B empurra o A de volta, com a mesma intensidade e no sentido contrário:

$$
\vec F_{A\to B}=-\vec F_{B\to A}.
$$

Aí vem a pergunta clássica: se são iguais e opostas, por que não se cancelam? Porque agem em **corpos diferentes**. Uma vai no desenho do A, a outra no desenho do B.

Na figura, A tem 1 kg, B tem 2 kg e eles se empurram com 2 N. As acelerações são $-2/1=-2$ m/s² para A e $+2/2=+1$ m/s² para B. A força é a mesma; quem é mais leve sai voando.

É assim que roda anda, aliás. A roda motriz empurra o chão para trás; o chão empurra a roda para a frente. Quem acelera o robô é o **atrito do chão**. No gelo, o motor gira feliz da vida e o robô fica onde está.

## Diagrama de corpo livre: o desenho que salva a conta

Quase todo erro de dinâmica nasce de um desenho malfeito. O **diagrama de corpo livre** é um desenho do corpo sozinho, com todas as forças que os *outros* fazem nele.

![Três quadros: a cena, a fronteira em volta do carrinho e o corpo só com as setas](/midia/diagrama-corpo-livre.png)

A receita:

1. **Escolha o corpo** e trace uma fronteira em volta dele.
2. **Escolha os eixos.** Aqui, x para a frente e z para cima.
3. **Percorra a fronteira.** Cada coisa que encosta no corpo faz uma força. A gravidade é a exceção famosa: puxa sem encostar.
4. **Diga quem faz cada força.** "O piso empurra", "a corda puxa", "a Terra puxa". Se você não consegue dizer quem faz, a força não existe.
5. **Some em cada eixo** e iguale a $ma$ daquele eixo.

A quarta regra elimina a assombração mais comum: a "força do movimento", aquela seta para a frente em um carrinho que só está deslizando. Quem estaria fazendo essa força? Ninguém. Apague.

A fronteira também muda o que conta. Com o carrinho inteiro dentro dela, a briga entre motor e chassi é interna e some da soma. Se você isolar só a roda, o eixo vira "os outros" e a força dele entra no desenho.

### A força normal

O carrinho está no chão. A gravidade puxa para baixo e ele não afunda, então o piso empurra para cima. Essa força se chama **normal**, de "perpendicular" ao piso, e é representada por $N$.

(Cuidado com a letra repetida: $N$ inclinado é a força normal; N reto, depois de um número, é newton. Em "$N=20$ N" aparecem os dois.)

[Ver as forças em 3D, com a câmera girando · 8 s](/midia/forcas3d.mp4)

![Carrinho com seta verde da normal, laranja do peso e azul da força aplicada](/midia/forcas3d.png)

Na figura, verde é a normal, laranja é o peso, azul é a força aplicada. Somando por eixo:

$$
\text{em x:}\quad F_{\rm aplicada}-F_{\rm resist\hat encia}=ma_x
$$

$$
\text{em z:}\quad N-mg=ma_z=0\quad\Rightarrow\quad N=mg
$$

$a_z=0$ porque o carrinho não sobe nem desce. **Só por isso** $N=mg$. Não é uma lei, é o resultado desta conta. Num elevador que acelera para cima a 1 m/s², a conta fica $N-mg=m\cdot1$, e o robô de 2 kg aperta o piso com $2\times(9{,}81+1)=21{,}62$ N. O sensor de força do pé vai marcar isso, e não estará com defeito.

<details>

<summary>Pare e pense: o peso e a normal são um par da terceira lei?</summary>

Não. Os dois agem no *mesmo* corpo, e um par da terceira lei age em corpos diferentes. O par do peso é a força com que o carrinho puxa a Terra. O par da normal é a força com que o carrinho aperta o piso. Peso e normal são iguais aqui só porque a aceleração vertical é zero.

</details>

## Bora conferir no computador

Primeiro sem biblioteca nenhuma. A cada milissegundo o programa calcula a aceleração, atualiza a velocidade e depois a posição.

```python
forca = 4.0        # N
massa = 2.0        # kg
passo = 0.001      # s

posicao = 0.0      # m
velocidade = 0.0   # m/s
for _ in range(2000):
    aceleracao = forca / massa
    velocidade = velocidade + aceleracao * passo
    posicao = posicao + velocidade * passo

print(f"velocidade em 2 s: {velocidade:.3f} m/s")
print(f"posição em 2 s:    {posicao:.3f} m")
```

```
velocidade em 2 s: 4.000 m/s
posição em 2 s:    4.002 m
```

Deu 4,002 m e não 4. Os 2 mm são erro do método, que anda em degraus. O capítulo [Simulação numérica](/fisica/simulacao-numerica/) mostra de onde ele vem e como diminuí-lo.

Agora no MuJoCo, um simulador de física de verdade (a instalação está em [Preparar o ambiente](/apendices/ambiente/)). A junta `slide` deixa a caixa andar só em x, como em um trilho sem atrito. Empurramos com 4 N por 2 s e depois soltamos por mais 1 s.

```python
from math import isclose
import mujoco

xml = """
<mujoco>
  <option timestep="0.001" integrator="RK4"/>
  <worldbody>
    <body>
      <joint type="slide" axis="1 0 0"/>
      <geom type="box" size=".15 .08 .05" mass="2"/>
    </body>
  </worldbody>
</mujoco>
"""
modelo = mujoco.MjModel.from_xml_string(xml)
dados = mujoco.MjData(modelo)

dados.qfrc_applied[0] = 4.0
mujoco.mj_step(modelo, dados, nstep=2000)
print(f"com força:  t={dados.time:.1f} s  x={dados.qpos[0]:.3f} m  v={dados.qvel[0]:.3f} m/s")
assert isclose(dados.qpos[0], 4, rel_tol=1e-6)

dados.qfrc_applied[0] = 0.0
mujoco.mj_step(modelo, dados, nstep=1000)
print(f"sem força:  t={dados.time:.1f} s  x={dados.qpos[0]:.3f} m  v={dados.qvel[0]:.3f} m/s")
assert isclose(dados.qvel[0], 4, rel_tol=1e-6)
```

```
com força:  t=2.0 s  x=4.000 m  v=4.000 m/s
sem força:  t=3.0 s  x=8.000 m  v=4.000 m/s
```

`qpos` é a posição da junta, `qvel` a velocidade e `qfrc_applied` a força que a gente aplica nela. Olha a segunda linha: força zero, velocidade intacta. É a primeira lei, ao vivo.

**Experimento.** Deixe os 4 N ligados no terceiro segundo. Antes de rodar, preveja posição e velocidade e diga qual `assert` vai reclamar. (Deve dar 9 m e 6 m/s.)

Os códigos e as cenas em vídeo dos primeiros fundamentos estão em [Fundamentos.zip](/midia/fundamentos.zip).

## Onde isso falha

As três leis valem para quem observa de um lugar que não acelera, o chamado **referencial inercial**. O chão do laboratório serve. Dentro de um caminhão freando, não: a caixa solta "acelera para a frente" sem ninguém empurrar. É por isso que um sensor preso a um robô que acelera mede coisas esquisitas, assunto de [IMU e filtro complementar](/estimacao/imu/).

E atenção: aqui o robô virou um ponto. Para saber se ele tomba, é preciso saber *onde* cada força age, o que vem com o torque.

## Treino rápido

Use $g=9{,}81$ m/s².

1. O peso de um robô de 5 kg
2. A aceleração de um carrinho de 3 kg com 10 N para a frente e 4 N para trás
3. Velocidade e distância depois de 3 s, partindo a 1 m/s com $a=2$ m/s²
4. A normal em um robô de 2 kg dentro de um elevador que acelera 1 m/s² **para baixo**
5. O robô A empurra o B com 5 N. Com quanto B empurra A, e para que lado?

<details>
<summary>Respostas do treino</summary>

1. $5\times9{,}81=49{,}05$ N
2. $(10-4)/3=2$ m/s²
3. $v=1+2\times3=7$ m/s e $x=1\times3+\tfrac12\times2\times3^2=12$ m
4. $2\times(9{,}81-1)=17{,}62$ N, menos que o peso
5. 5 N, no sentido contrário

</details>

## Exercícios

**1.** O modelo do R180 usa massa total estimada de 0,316 kg. Qual é o peso dele em newtons? Parado e dividido por igual nas duas rodas, quanto o chão empurra cada uma?

**2.** Um robô de 5 kg anda em linha reta a 2 m/s constantes. A resistência é de 3 N. Que força a tração faz? E qual é a aceleração logo após desligar o motor?

**3.** Um carrinho de 2 kg está sobre uma balança. Alguém o puxa para cima com 5 N, sem tirá-lo do lugar. Quantos newtons a balança marca?

**4.** Os carrinhos de 1 kg e 2 kg da figura partem do repouso e se empurram com 2 N durante 0,5 s. Ache as velocidades finais e a quantidade de movimento total.

**5.** Um robô de 4 kg vai de 0 a 1,5 m/s em 0,5 s, com aceleração constante e resistência de 2 N. Que força de tração ele precisa e que distância percorre?

<details>

<summary>Resposta 1</summary>

$P=0{,}316\times9{,}81=3{,}10$ N. Parado, a soma vertical é zero, então as duas normais somam 3,10 N: 1,55 N em cada roda. É o peso de umas duas maçãs, mais ou menos, e é tudo que o R180 tem para se agarrar ao chão.

</details>

<details>

<summary>Resposta 2</summary>

Velocidade constante quer dizer resultante zero, logo a tração é 3 N. Sem motor sobra só a resistência: $a=-3/5=-0{,}6$ m/s². O robô não para na hora. Ele começa a perder 0,6 m/s por segundo.

</details>

<details>

<summary>Resposta 3</summary>

Na vertical, $N+5-19{,}62=0$, então $N=14{,}62$ N. O peso não mudou; o que mudou foi o quanto o carrinho aperta a balança.

</details>

<details>

<summary>Resposta 4</summary>

As acelerações são −2 e +1 m/s². Em 0,5 s, as velocidades são −1 e +0,5 m/s. A quantidade de movimento total é $1\times(-1)+2\times0{,}5=0$, igual à inicial. A soma das velocidades não se conserva; a das quantidades de movimento, sim, porque nenhuma força de fora agiu.

</details>

<details>

<summary>Resposta 5</summary>

$a=1{,}5/0{,}5=3$ m/s². A resultante é $4\times3=12$ N. Como há 2 N contra, a tração é 14 N. A distância é $\tfrac12\cdot3\cdot0{,}5^2=0{,}375$ m.

</details>

**Próximo:** [2.2 · Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/)
