---
title: "V1 · Empuxo dos rotores e mistura"
description: "Um drone tem quatro motores e nada mais. Sem leme, sem roda, sem asa que mexe. Com quatro números de rotação ele precisa subir, inclinar, girar e ficar parado contra…"
---

Um drone tem quatro motores e nada mais. Sem leme, sem roda, sem asa que mexe. Com quatro números de rotação ele precisa subir, inclinar, girar e ficar parado contra o vento. Como quatro hélices viram quatro comandos diferentes?

A resposta tem duas partes: quanta força cada hélice faz e como combinar as quatro. E tem uma pegadinha no fim, porque motor não obedece na hora nem vai além do que aguenta.

**Antes de começar:** [quadrotor por etapas](/fisica/quadrotor-por-etapas/), [leis de Newton](/fisica/leis-de-newton/), [rotação e torque](/fisica/rotacao-e-torque/), [matrizes](/matematica/matrizes/) e [motor de corrente contínua](/fisica/eletricidade-e-motor/). Eixos: x à frente, y à esquerda, z para cima.

## Quanta força faz uma hélice?

A hélice empurra ar para baixo e o ar empurra a hélice para cima. Girando mais rápido, ela pega mais ar por segundo **e** joga esse ar com mais velocidade. As duas coisas crescem com a rotação Ω, então a força cresce com o quadrado:

$$
f=k_f\,\Omega^2
$$

O $k_f$ junta o tamanho da hélice, o formato da pá e a densidade do ar. Ele se mede em bancada, com a hélice e o motor que você vai usar.

Nosso drone de exemplo tem 1,2 kg e $k_f=10^{-5}$ N·s²/rad². Para ficar parado no ar, os quatro empuxos somados igualam o peso:

$$
4k_f\Omega^2=mg\quad\Rightarrow\quad\Omega=\sqrt{\frac{1{,}2\cdot9{,}81}{4\cdot10^{-5}}}=542{,}5\ \text{rad/s}
$$

São umas 5.200 rotações por minuto, com 2,943 N em cada rotor. Corte a rotação pela metade e sobra um quarto da força, não metade. O drone não desce devagar, ele despenca.

![A curva do empuxo sobe cada vez mais inclinada: dobrar a rotação quadruplica a força. A numeração na imagem é de uma edição anterior.](/midia/b41.png)

A curva se desenha em [Robótica em Manim](/midia/robotica-manim.mp4), em 16:00.

### E quanta potência isso custa?

O ar também freia a hélice com um torque proporcional a Ω²: $Q=k_m\Omega^2$. Potência é torque vezes rotação, então $P=k_m\Omega^3$. Dobrar a rotação dá 4 vezes mais força e cobra **8 vezes** mais potência.

![Empuxo e potência relativos à medida que a rotação sobe. A potência cresce com o cubo e dispara na frente.](/midia/a39.png)

Veja as duas curvas em [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), a partir de 01:45.

## Hélice grande gasta menos

Dá para saber a potência mínima sem conhecer a pá. Imagine a hélice como um disco de área A que acelera ar de densidade ρ. O ar cruza o disco com velocidade $v_i$ e, bem abaixo, sai com velocidade w. A massa de ar por segundo é $\rho A v_i$.

1. A força é a massa por segundo vezes o ganho de velocidade: $T=\rho A v_i\,w$.
2. A potência entregue é força vezes velocidade no disco: $P=T\,v_i$.
3. Essa potência vira energia cinética do ar: $P=\tfrac12\rho A v_i\,w^2$.

Divida a terceira pela primeira: $P/T=w/2$. Compare com a segunda: $w=2v_i$. Metade da aceleração acontece antes do disco e metade depois. Volte à primeira com isso:

$$
v_i=\sqrt{\frac{T}{2\rho A}},\qquad P=\frac{T^{3/2}}{\sqrt{2\rho A}}
$$

Mais área, menos potência. Acelerar muito ar devagar sai mais barato do que pouco ar depressa.

```python
import numpy as np

massa, g, k_f = 1.2, 9.81, 1e-5
rotacao = np.sqrt(massa * g / (4 * k_f))
print("rotação de pairado:", rotacao.round(2), "rad/s =", round(rotacao * 60 / (2 * np.pi)), "rpm")
print("empuxo por rotor:", (k_f * rotacao**2).round(3), "N")
print("com metade da rotação:", (k_f * (rotacao / 2) ** 2).round(3), "N")

def potencia_ideal(raio, densidade=1.225):
    empuxo = massa * g / 4
    area = np.pi * raio**2
    velocidade_do_ar = np.sqrt(empuxo / (2 * densidade * area))
    return 4 * empuxo * velocidade_do_ar, velocidade_do_ar

for raio in [0.1, 0.2]:
    potencia, velocidade_do_ar = potencia_ideal(raio)
    print("raio", raio, "m:", potencia.round(1), "W, ar a", velocidade_do_ar.round(2), "m/s no disco")
```

```text
rotação de pairado: 542.49 rad/s = 5180 rpm
empuxo por rotor: 2.943 N
com metade da rotação: 0.736 N
raio 0.1 m: 72.8 W, ar a 6.18 m/s no disco
raio 0.2 m: 36.4 W, ar a 3.09 m/s no disco
```

Dobrar o raio cortou a potência ideal pela metade. É por isso que helicóptero tem rotor enorme. A conta é o piso: faltam o arrasto da pá, a interferência entre rotores e as perdas elétricas. As [notas do MIT sobre o disco atuador](https://ocw.mit.edu/courses/2-23-hydrofoils-and-propellers-spring-2007/6f698ed019180565602e04d6a7a71856_kerwin_notes.pdf#page=154) vão mais fundo.

:::note

**Por que $k_f$ não é bem constante.** Um pedaço de pá a uma distância r do eixo vê o ar vindo de lado, a Ωr, e de cima, a $v_i$. O vento chega inclinado de $\operatorname{atan2}(v_i,\Omega r)$, e esse ângulo é descontado do passo da pá. Se o drone sobe, desce ou pega vento, a inclinação muda e a força também:

$$
dT=\tfrac12\rho\left[(\Omega r)^2+v_i^2\right]Bc_p\,(C_L\cos\phi-C_D\sin\phi)\,dr
$$

B é o número de pás, $c_p$ a largura da pá e φ o ângulo do vento. $C_L$ e $C_D$ são os coeficientes de sustentação e arrasto do capítulo de [asa fixa](/voo/asa-aerodinamica/). Descer rápido dentro do próprio ar soprado quebra a hipótese de fluxo uniforme.

:::

## Quatro forças, quatro comandos

Coloque os rotores em cruz, a d = 0,2 m do centro, e numere: 1 na frente (+x), 2 à esquerda (+y), 3 atrás (−x), 4 à direita (−y).

* **Empuxo total:** some tudo. $T=f_1+f_2+f_3+f_4$.
* **Rolagem:** o rotor da esquerda levanta o lado esquerdo, o da direita segura. $\tau_x=d\,(f_2-f_4)$.
* **Arfagem:** o rotor da frente levanta o nariz. Com z para cima, nariz para cima é arfagem negativa. $\tau_y=d\,(f_3-f_1)$.
* **Guinada:** aqui está a esperteza. O ar freia cada hélice, e a reação tenta girar o chassi para o lado oposto. Os rotores 1 e 3 giram em um sentido, 2 e 4 no outro. Em equilíbrio as reações se cancelam; desequilibre e o drone gira. $\tau_z=c\,(f_1-f_2+f_3-f_4)$.

O c = 0,015 m diz quantos N·m de reação vêm com cada newton de empuxo. Junte tudo na **matriz de mistura**:

$$
\begin{bmatrix}T\\\tau_x\\\tau_y\\\tau_z\end{bmatrix}=\begin{bmatrix}1&1&1&1\\0&d&0&-d\\-d&0&d&0\\c&-c&c&-c\end{bmatrix}\begin{bmatrix}f_1\\f_2\\f_3\\f_4\end{bmatrix}
$$

O controlador pensa no lado esquerdo; os motores entendem o lado direito. Para comandar, resolva o sistema ao contrário. Queremos 0,1 N·m de rolagem sem mudar mais nada: some δ no rotor 2 e tire δ do 4. O torque é $2d\delta=0{,}4\,\delta$, logo δ = 0,25 N.

![Vista de cima. O lado que faz mais força tem disco maior, a soma não muda e aparece torque de rolagem. A figura não mostra o sentido de giro das hélices, e a numeração é de uma edição anterior.](/midia/b42.png)

A redistribuição está em [Robótica em Manim](/midia/robotica-manim.mp4), em 16:24. O próximo bloco continua o anterior:

```python
d, c = 0.2, 0.015
mistura = np.array([
    [1, 1, 1, 1],
    [0, d, 0, -d],
    [-d, 0, d, 0],
    [c, -c, c, -c],
])
peso = massa * g
print("rolagem de 0,1 N·m:", np.linalg.solve(mistura, [peso, 0.1, 0, 0]).round(3))
print("determinante:", np.linalg.det(mistura).round(6), "e -8cd²:", -8 * c * d**2)
```

```text
rolagem de 0,1 N·m: [2.943 3.193 2.943 2.693]
determinante: -0.0048 e -8cd²: -0.0048000000000000004
```

O determinante, $-8cd^2$, conta uma história. Se as quatro hélices não gerassem reação (c = 0), ele seria zero e o drone não teria como controlar o rumo.

## O motor não faz mágica

Peça mais: 1,4 N·m de rolagem. A álgebra responde sem reclamar.

```python
pedido = np.array([peso, 1.4, 0, 0])
empuxos = np.linalg.solve(mistura, pedido)
possiveis = np.clip(empuxos, 0, 6)
print("empuxos pedidos: ", empuxos.round(3))
print("empuxos possíveis:", possiveis.round(3))
print("o que o corpo recebe:", (mistura @ possiveis).round(5))
```

```text
empuxos pedidos:  [ 2.943  6.443  2.943 -0.557]
empuxos possíveis: [2.943 6.    2.943 0.   ]
o que o corpo recebe: [ 1.1886e+01  1.2000e+00 -0.0000e+00 -1.7100e-03]
```

O rotor 4 teria de puxar para baixo, e o 2 passaria do teto de 6 N. Cortando cada um no seu limite, a rolagem cai para 1,2 N·m, o empuxo sobe de 11,772 para 11,886 N e aparece uma guinada que ninguém pediu. Um canal saturou e os outros pagaram a conta.

Faça o papel do controlador: peça torque e veja quem bate no limite primeiro.

<cena-3d nome="mistura-do-drone"></cena-3d>

A folga de rolagem sai direto: um rotor sobe no máximo $f_{max}-f_0$, o outro desce no máximo $f_0$.

$$
|\tau_x|\le 2d\,\min(f_0,\ f_{max}-f_0)=0{,}4\cdot2{,}943=1{,}177\ \text{N·m}
$$

Drone carregado paira perto do teto e perde essa folga. Alocadores melhores dão prioridade: primeiro sustentação e inclinação, por último a guinada, que não derruba ninguém. E avise ao controlador o que os motores **realmente** entregaram, senão a [parte integral](/controle/pid/) enche sozinha.

## O motor leva tempo

O comando chega na hora; a hélice, não. O modelo mais usado é o de primeira ordem:

$$
\tau_m\,\dot\Omega=\Omega_{alvo}-\Omega\quad\Rightarrow\quad \Omega(t)=\Omega_{alvo}\left(1-e^{-t/\tau_m}\right)\ \text{partindo do repouso}
$$

$\tau_m$ é a [constante de tempo](/matematica/exponencial-e-taylor/), em segundos. Não confunda com torque: a letra é a mesma, o assunto não. Depois de uma constante, a rotação chega a 63% do alvo. E o empuxo? $0{,}632^2=0{,}40$. Só 40%.

![A rotação real (que sobe devagar) persegue a referência e atinge cerca de 63% após uma constante de tempo. A numeração na imagem é de uma edição anterior.](/midia/b44.png)

![Partida de um motor com constante de 50 ms: a rotação, em verde, sai na frente; o empuxo, em laranja, demora mais.](/midia/p44.png)

Há duas animações: [rotação e empuxo na partida · 8 s](/midia/p44.mp4) e [Robótica em Manim](/midia/robotica-manim.mp4), em 17:12.

Quanto custa esse atraso? Mande o drone acelerar para cima a 1 m/s² e cronometre o primeiro metro. O caso ideal dá para fazer de cabeça: $z=t^2/2=1$, logo t = √2 = 1,414 s.

```python
from scipy.integrate import solve_ivp

constante_de_tempo = 0.08
inicial = np.sqrt(massa * g / (4 * k_f))
final = np.sqrt(massa * (g + 1) / (4 * k_f))

def subida(t, estado, com_atraso):
    altura, velocidade = estado
    atraso = np.exp(-t / constante_de_tempo) if com_atraso else 0
    rotacao = final + (inicial - final) * atraso
    return [velocidade, 4 * k_f * rotacao**2 / massa - g]

def passou_de_um_metro(t, estado, com_atraso):
    return estado[0] - 1

passou_de_um_metro.terminal = True
for com_atraso in [False, True]:
    voo = solve_ivp(subida, [0, 3], [0, 0], args=[com_atraso], events=passou_de_um_metro, rtol=1e-9)
    print("com atraso:", com_atraso, "| 1 m em", voo.t[-1].round(3), "s")

print("rotação após uma constante:", round(1 - np.exp(-1), 3))
print("empuxo após uma constante:", round((1 - np.exp(-1)) ** 2, 3))
print("90% do empuxo com 50 ms:", round(-0.05 * np.log(1 - np.sqrt(0.9)), 4), "s")
```

```text
com atraso: False | 1 m em 1.414 s
com atraso: True | 1 m em 1.493 s
rotação após uma constante: 0.632
empuxo após uma constante: 0.4
90% do empuxo com 50 ms: 0.1485 s
```

Perdeu 79 ms, quase a própria constante de tempo. Para subir, tanto faz. Para uma malha que corrige a inclinação dez vezes por segundo, 80 ms é uma eternidade.

## Por que o drone não usa engrenagem?

Hélice pequena quer rotação alta e torque baixo, que é o que um motor sem escovas (BLDC) entrega sem ajuda. Robôs com rodas e pernas querem o contrário, e aí entra a redução. Uma redução de N para 1 com rendimento η faz

$$
\tau_{saída}=\eta N\tau_{motor},\qquad \omega_{saída}=\omega_{motor}/N
$$

![Redução de 4 para 1 com 90% de rendimento: a saída gira 4 vezes menos e o torque sobe 3,6 vezes.](/midia/a36.png)

O preço, além do peso, é a **folga** entre os dentes. Quando o motor inverte, a saída fica parada até ele encostar do outro lado:

![Ao inverter, a entrada (verde) já voltou e a saída (laranja) ainda está parada. Nesta cena a folga total é de 0,38 rad.](/midia/a37.png)

Na hélice direta não há folga, mas há um limite elétrico. O torque é proporcional à corrente, e girando depressa o motor gera uma tensão contrária que come a tensão da bateria:

$$
\tau\approx k_t\,i,\qquad V\approx R\,i+k_e\,\omega
$$

![Torque disponível (laranja) contra rotação: plano enquanto a corrente é o limite, caindo quando falta tensão. Os rótulos dos eixos não apareceram na imagem: na horizontal está a rotação e na vertical, o torque.](/midia/a38.png)

Bateria no fim significa V menor, a queda começa antes e a folga de manobra encolhe. As três cenas estão em [Corpos rígidos](/midia/hd-05-corpos-rigidos.mp4), de 01:00 a 01:45, e o assunto continua em [Motores, transmissões e baterias](/robo-real/motores-e-baterias/).

## Mude e preveja

Aumente a massa para 2 kg, mantendo o teto de 6 N por rotor. Antes de rodar: a folga de rolagem aumenta ou diminui? Quem passa a limitar, o chão de zero ou o teto?

<details>
<summary>O que aparece</summary>

O pairado pede 4,905 N por rotor. Faltam só 1,095 N até o teto, contra 4,905 N até zero. O teto passa a limitar, e a folga cai para 0,4 · 1,095 = 0,438 N·m.

</details>

## Onde isso falha

$f=k_f\Omega^2$ vale perto da condição em que você calibrou. Perto do chão o ar soprado bate e volta, e o empuxo aumenta. Em descida rápida, o rotor engole o próprio ar e a força cai. Com vento, muda de novo.

O caderno [Derivacoes.ipynb](/midia/derivacoes.ipynb) refaz a conta de saturação deste capítulo.

## Treino rápido

1. A rotação cai pela metade. Quanto sobra de força?
2. E quanta potência ela gasta agora?
3. Hélice grande e lenta ou pequena e rápida: qual gasta menos para o mesmo empuxo?
4. Se as quatro hélices girassem para o mesmo lado, o que daria errado no pairado?
5. O motor passou uma constante de tempo acelerando do zero. Por que a força ainda está em 40%, se a rotação já está em 63%?

<details>

<summary>Respostas do treino</summary>

1. Um quarto. A força vai com o quadrado da rotação.
2. Um oitavo. A potência vai com o cubo.
3. A grande e lenta. Mover muito ar devagar custa menos.
4. As reações somariam em vez de se cancelar, e o drone giraria sem parar.
5. Porque a força é o quadrado: $0{,}632^2=0{,}40$.

</details>

## Exercícios

**1.** O drone passa a carregar 0,3 kg a mais. Qual a nova rotação de pairado?

<details>
<summary>Resposta 1</summary>

A rotação cresce com a raiz da massa: $542{,}5\sqrt{1{,}5/1{,}2}=606{,}5$ rad/s. São 25% mais peso e 12% mais rotação.

</details>

**2.** Desligue um rotor no pairado, sem mexer nos outros. Qual a aceleração vertical naquele instante? Ela continua assim?

<details>
<summary>Resposta 2</summary>

Sobram 3/4 do empuxo: $a=\tfrac34g-g=-g/4=-2{,}45$ m/s². Não continua: o desequilíbrio cria torque, o drone inclina e o empuxo deixa de apontar para cima.

</details>

**3.** Quais empuxos produzem 0,03 N·m de guinada pura no pairado?

<details>
<summary>Resposta 3</summary>

Some δ em 1 e 3, tire δ de 2 e 4: $4c\delta=0{,}03$, δ = 0,5 N. Fica (3,443; 2,443; 3,443; 2,443) N. Compare: 0,25 N já davam 0,1 N·m de rolagem. Guinada é o canal fraco do drone.

</details>

**4.** Quanto o empuxo de um rotor muda por rad/s a mais, no pairado?

<details>
<summary>Resposta 4</summary>

$df/d\Omega=2k_f\Omega=2\cdot10^{-5}\cdot542{,}5=0{,}0108$ N por rad/s.

</details>

**5.** Um motor com constante de 50 ms parte do repouso. Em quanto tempo o empuxo chega a 90% do final?

<details>
<summary>Resposta 5</summary>

Resolva $(1-e^{-t/\tau_m})^2=0{,}9$. Tire a raiz e isole: $t=-0{,}05\,\ln(1-\sqrt{0{,}9})=0{,}1485$ s, quase três constantes de tempo.

</details>

**Próximo:** [V2 · Dinâmica do quadricóptero](/voo/dinamica-do-drone/)
