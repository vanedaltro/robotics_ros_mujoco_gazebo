---
title: "4.16 · Trajetórias suaves: Bézier, splines e jerk"
description: "Você manda a ponta do braço ir de um ponto a outro. O caminho está certo, o destino está certo, e mesmo assim a máquina treme inteira na partida. O que faltou dizer a…"
---

Você manda a ponta do braço ir de um ponto a outro. O caminho está certo, o destino está certo, e mesmo assim a máquina treme inteira na partida. O que faltou dizer a ela?

Faltou o **relógio**. Um caminho diz por onde passar. Uma trajetória diz também quando. Neste capítulo a gente desenha o caminho, escolhe o relógio e só então junta os dois.

**Antes de começar:** [Vetores](/matematica/vetores/), [Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/) e [Matrizes e sistemas lineares](/matematica/matrizes/).

## Desenhar uma curva só com médias

Pegue quatro pontos $P_0,P_1,P_2,P_3$. E um número $u$ que vai de 0, no começo, a 1, no fim. A única ferramenta é a mistura de dois pontos: $(1-u)A+uB$. Com $u=0{,}5$, é o ponto médio.

Faça a mistura em cada um dos três segmentos. Sobram três pontos. Misture de novo: sobram dois. De novo: sobra um. Esse ponto está na curva de **Bézier**.

Faça à mão com $u=0{,}5$ e as alturas $z$ dos quatro pontos, 0; 1; 1,5; 0,6 m:

| Rodada | Alturas (m) |
| --- | --- |
| Pontos | 0; 1; 1,5; 0,6 |
| 1ª | 0,5; 1,25; 1,05 |
| 2ª | 0,875; 1,15 |
| 3ª | 1,0125 |

Abrindo todas as misturas, aparecem os pesos de cada ponto:

$$
B(u)=(1-u)^3P_0+3(1-u)^2u\,P_1+3(1-u)u^2P_2+u^3P_3
$$

Em $u=0$ só sobra $P_0$, e em $u=1$, só $P_3$. A curva **toca as pontas**, mas os pontos do meio só a atraem, como ímãs. A derivada no começo é $3(P_1-P_0)$: a curva sai apontando para $P_1$.

![Curva cúbica de Bézier e seus pontos de controle](/midia/d34.png)

*Os pontos do meio puxam a curva sem ser tocados. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Trajetórias, trecho de 01:00 a 01:30](/midia/hd-04-trajetorias.mp4).*

## E se eu precisar passar por todos?

Aí a ferramenta é a **spline**. Entre cada par de pontos usa-se um polinômio de grau 3. Nas emendas, exige-se que os dois pedaços tenham a mesma posição, a mesma velocidade e a mesma aceleração. Nas duas pontas, a spline **natural** pede segunda derivada zero, como uma régua flexível solta.

Três pedaços têm 12 coeficientes. As condições são seis de posição, duas de velocidade, duas de aceleração e duas nas pontas. Doze equações, doze incógnitas: é um sistema linear, e o SciPy resolve.

```python
import numpy as np
from scipy.interpolate import CubicSpline

pontos = np.array([[-2, -1, 0], [-1, 1, 1], [1, -1, 1.5], [2, 1, 0.6]], float)

def mistura(a, b, u):
    return (1 - u) * a + u * b

def bezier(u):
    ab = mistura(pontos[0], pontos[1], u)
    bc = mistura(pontos[1], pontos[2], u)
    cd = mistura(pontos[2], pontos[3], u)
    return mistura(mistura(ab, bc, u), mistura(bc, cd, u), u)

nos = np.linspace(0, 1, 4)
spline = CubicSpline(nos, pontos, bc_type="natural")
u = np.linspace(0, 1, 201)
curva_bezier = np.array([bezier(valor) for valor in u])
curva_spline = spline(u)

def comprimento(curva):
    return np.linalg.norm(np.diff(curva, axis=0), axis=1).sum()

print("Bézier no meio:", bezier(0.5))
print("comprimentos:", round(comprimento(curva_bezier), 3), round(comprimento(curva_spline), 3), "m")
for ponto in pontos[1:3]:
    perto = np.linalg.norm(curva_bezier - ponto, axis=1).min()
    print("a Bézier passa a", round(perto, 2), "m de", ponto)
```

```text
Bézier no meio: [0.     0.     1.0125]
comprimentos: 5.091 8.188 m
a Bézier passa a 1.09 m de [-1.  1.  1.]
a Bézier passa a 1.15 m de [ 1.  -1.   1.5]
```

A altura 1,0125 bateu com a tabela. A spline anda 61% a mais, porque é obrigada a visitar os quatro pontos. Se eles são furos a fazer, use a spline. Se são só um jeito de desviar de algo, a Bézier é mais curta e suave.

![Bézier e spline natural pelos mesmos pontos](/midia/d35.png)

*Procure os quatro pontos e veja qual das curvas passa por eles. A numeração na imagem é de uma edição anterior.*

A Bézier tem mais uma vantagem: fica dentro da figura formada pelos quatro pontos, sem escapar. A spline não promete isso. Entre dois pontos seguros ela pode fazer uma barriga e bater em algo.

## O parâmetro não é o tempo

$u$ é só uma etiqueta de lugar. Se ele crescer por igual, a ponta **não** anda com velocidade constante. Por isso separamos: $p(s)$ é o caminho, com $s$ de 0 a 1, e $s(t)$ é o relógio. Pela regra da cadeia,

$$
\dot p=p'(s)\,\dot s,\qquad \ddot p=p''(s)\,\dot s^2+p'(s)\,\ddot s
$$

Leia a segunda. O termo com $\ddot s$ vem de acelerar o relógio. O termo com $\dot s^2$ vem da curva: mesmo com relógio constante, quem faz curva acelera. É a força que joga você para o lado no carro.

De brinde: se o movimento durar o dobro, a velocidade cai pela metade, a aceleração por 4 e a derivada seguinte por 8. Quando um braço reclama, a primeira tentativa é ir mais devagar.

## O que faz a máquina tremer

A derivada da aceleração se chama **jerk** (solavanco), em m/s³. Como força é proporcional à aceleração, jerk alto é força que muda de repente. É ela que chacoalha a estrutura.

O relógio mais simples que sai e chega parado é $s=3\sigma^2-2\sigma^3$, com $\sigma=t/T$. A velocidade é zero nas pontas, mas a aceleração não: em $t=0$ ela já vale $6/T^2$. O motor sai do nada para a força máxima. Eis o tranco da abertura.

Para tirar o tranco, exija também aceleração zero nas pontas. São seis condições: posição, velocidade e aceleração, no começo e no fim. Um polinômio com seis coeficientes tem grau 5. As três do começo eliminam os termos 1, $\sigma$ e $\sigma^2$. Sobra $a\sigma^3+b\sigma^4+c\sigma^5$, com

$$
a+b+c=1,\qquad 3a+4b+5c=0,\qquad 6a+12b+20c=0
$$

Da segunda e da terceira, $b=-\tfrac32a$ e $c=\tfrac35a$. Na primeira, $a(1-1{,}5+0{,}6)=1$, ou $a=10$:

$$
s=10\sigma^3-15\sigma^4+6\sigma^5
$$

É o **perfil quíntico**. Para uma distância de 1 m, os picos são 1,875/T de velocidade, 5,774/T² de aceleração e 60/T³ de jerk.

![Perfil quíntico com velocidade e aceleração nulas nos extremos](/midia/d36.png)

*A posição sai e chega sem quina. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Trajetórias, trecho de 01:30 a 02:00](/midia/hd-04-trajetorias.mp4).*

Ponha os dois relógios para correr lado a lado:

<cena-3d nome="cubica-ou-quintica"></cena-3d>

## Qual é o menor tempo permitido?

Você precisa andar 1 m em linha reta sem passar de 1 m/s, 2 m/s² e 6 m/s³. Cada limite pede um tempo:

$$
T_v=\frac{1{,}875}{1},\qquad T_a=\sqrt{\frac{5{,}774}{2}},\qquad T_j=\sqrt[3]{\frac{60}{6}}
$$

Vence o maior.

```python
import numpy as np

condicoes = np.array([[1, 1, 1],            # q(1)
                      [3, 4, 5],            # q'(1)
                      [6, 12, 20]], float)  # q''(1)
print("coeficientes de s³, s⁴, s⁵:", np.linalg.solve(condicoes, [1, 0, 0]).round(6))

s = np.linspace(0, 1, 100_001)
velocidade = 30 * s**2 - 60 * s**3 + 30 * s**4
aceleracao = 60 * s - 180 * s**2 + 120 * s**3
jerk = 60 - 360 * s + 360 * s**2
picos = [abs(velocidade).max(), abs(aceleracao).max(), abs(jerk).max()]
print("picos com T = 1:", np.round(picos, 4))

for limites in [(1.0, 2.0, 6.0), (1.0, 2.0, 3.0)]:
    tempos = [(pico / limite)**(1 / ordem)
              for ordem, (pico, limite) in enumerate(zip(picos, limites), start=1)]
    print("limites", limites, "-> tempos", np.round(tempos, 4), " T =", round(max(tempos), 4), "s")
```

```text
coeficientes de s³, s⁴, s⁵: [ 10. -15.   6.]
picos com T = 1: [ 1.875   5.7735 60.    ]
limites (1.0, 2.0, 6.0) -> tempos [1.875  1.699  2.1544]  T = 2.1544 s
limites (1.0, 2.0, 3.0) -> tempos [1.875  1.699  2.7144]  T = 2.7144 s
```

Quem manda é o jerk. Comprar um motor mais rápido não ajudaria em nada: o limite que está segurando você é outro. Cortar o jerk pela metade só aumenta o tempo em 26%, porque ele entra com raiz cúbica.

![O limite de jerk define a duração](/midia/d37.png)

*Uma das três curvas encosta no limite, e é ela que define T. A numeração na imagem é de uma edição anterior.*

**Experimente:** aumente o limite de jerk até outro limite assumir o comando. Quem assume, e a partir de que valor?

<details>

<summary>O que aconteceu aqui</summary>

Quem assume é a velocidade, com $T=1{,}875$ s. O jerk nesse tempo é $60/1{,}875^3=9{,}1$. Com limite 9,0 ele ainda manda, por pouco; com 9,2 já é a velocidade.

Daí em diante, aumentar o jerk não deixa o robô nem um milissegundo mais rápido.

</details>

## Onde isso falha

O tempo calculado é o menor **dentro da família quíntica**. Um perfil que segura a aceleração máxima por mais tempo pode chegar antes. E nada aqui olhou para torque: em um braço, a mesma aceleração custa mais com o braço esticado. Confira com [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/).

E perfil suave não é vacina contra balanço. Numa haste que vibra a 1 Hz, sem amortecimento, um movimento de 1 m em 1 s deixa 46 cm de balanço com o quíntico e 30 cm com o cúbico: como precisa partir e chegar com aceleração zero, o quíntico acelera mais forte no meio. Com 2 s, a ordem se inverte: 3 cm contra 8 cm. Suavidade ajuda quando o movimento dura bem mais que um período da vibração.

Outra armadilha: o quíntico tem jerk finito, mas não zero nas pontas. Drones pedem mais uma derivada, e isso é assunto de [Trajetórias de mínimo snap](/voo/minimo-snap/).

## Treino rápido

1. O movimento passa a durar o dobro. E o jerk?
2. Bézier com alturas 0, 1, 1 e 0. Qual a altura em u = 0,5?
3. A Bézier passa pelos pontos do meio?
4. Relógio cúbico, 1 m em 2 s. Qual a aceleração na partida?
5. Você tem quatro furos a fazer. Bézier ou spline?

<details>

<summary>Respostas do treino</summary>

1. Cai para um oitavo.
2. 3/8 + 3/8 = 0,75.
3. Em geral, não. Eles só atraem a curva.
4. 6/4 = 1,5 m/s².
5. Spline, porque ela passa por todos.

</details>

## Exercícios

**1.** Ache à mão o ponto da Bézier em $u=0{,}5$ na coordenada $y$, com alturas −1, 1, −1 e 1.

**2.** Um movimento quíntico de 1 m dura 2 s. Quais são os três picos? E se durar 4 s?

**3.** Refaça o tempo mínimo para uma distância de 2 m, com os limites 1, 2 e 6. Qual limite manda agora?

**4.** A curva é um círculo de raio 0,5 m e o relógio é constante, com a ponta a 1 m/s. Qual é a aceleração?

**5.** Você emenda dois quínticos, um para cada trecho, com repouso no meio. O que o robô faz no ponto do meio? Como a spline evita isso?

<details>
<summary>Resposta 1</summary>

Primeira rodada: 0, 0, 0. O resultado é 0, como no programa.

</details>

<details>
<summary>Resposta 2</summary>

Com 2 s: 0,9375 m/s, 1,443 m/s² e 7,5 m/s³. Com 4 s: 0,469 m/s, 0,361 m/s² e 0,9375 m/s³. Divididos por 2, 4 e 8.

</details>

<details>
<summary>Resposta 3</summary>

Os picos dobram: tempos de 3,75 s, 2,403 s e 2,714 s. Agora manda a velocidade, com T = 3,75 s. Em distâncias longas, a velocidade costuma ser o gargalo.

</details>

<details>
<summary>Resposta 4</summary>

v²/r = 2 m/s², toda para o centro. O relógio não acelera, mas a curva sim.

</details>

<details>
<summary>Resposta 5</summary>

Ele para no meio e arranca de novo. A spline exige velocidade e aceleração iguais nos dois lados da emenda, sem obrigar que sejam zero.

</details>

**Material para baixar:** [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [4.17 · Resistência dos materiais: a peça aguenta?](/bracos/resistencia-dos-materiais/)
