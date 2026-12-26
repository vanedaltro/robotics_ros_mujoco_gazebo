---
title: "3.2 · Base diferencial: duas rodas, uma curva"
description: "Você manda o robô seguir reto e ele faz uma curva linda para a esquerda, direto no pé da mesa. Não há volante para culpar. São duas rodas e dois motores, e uma das…"
---

Você manda o robô seguir reto e ele faz uma curva linda para a esquerda, direto no pé da mesa. Não há volante para culpar. São duas rodas e dois motores, e uma das rodas girou mais que a outra.

**Como duas rodas que só rolam para a frente fazem uma curva?** A roda de fora percorre um arco maior. Se a direita anda mais depressa, o robô vira para a **esquerda**. A média das duas velocidades dá o avanço; a diferença, dividida pela distância entre elas, dá o giro.

**Antes de começar:** [a pose do robô](/robos-moveis/referenciais-no-plano/) e [o rolamento sem escorregar](/fisica/rolamento/), aquele $v=r\,\omega$.

## As medidas do robô

Uma **base diferencial** tem duas rodas motrizes no mesmo eixo e um rodízio para não tombar. Precisamos de duas medidas: o raio das rodas $r$ e a distância entre elas $d$, chamada **bitola**, ambas em metros.

Queremos duas velocidades do robô inteiro: o avanço $v$ do ponto médio do eixo, em m/s, e a **guinada** $\omega$, a taxa com que o rumo muda, em rad/s. Guinada positiva é giro anti-horário, visto de cima.

![Curva para a esquerda, com guinada positiva. A roda direita, em verde, fica por fora e percorre o arco maior no mesmo tempo.](/midia/curva-a-esquerda.png)

## Conta à mão

Rodas de 10 cm de raio, separadas por 40 cm. A direita gira a 7 rad/s e a esquerda a 3 rad/s.

Cada roda empurra seu lado do robô a $r$ vezes o seu giro: 0,7 m/s na direita, 0,3 m/s na esquerda. O meio do eixo anda na média: **0,5 m/s**. O lado direito ganha 0,4 m/s do esquerdo, espalhados por 0,4 m de bitola: **1 rad/s**, para a esquerda.

## De onde vêm a média e a diferença

Em uma curva, o robô inteiro gira em torno de um ponto do piso, o **centro instantâneo de giro**. Chame de $R$ a distância desse ponto ao meio do eixo, positiva se ele estiver à esquerda. Todos os pontos do eixo giram com a mesma taxa $\omega$, e quem está mais longe do centro anda mais rápido: velocidade é taxa vezes raio.

Virando à esquerda, a roda direita está a $R+d/2$ do centro e a esquerda a $R-d/2$:

$$
v_D=\omega\left(R+\tfrac d2\right),\qquad v_E=\omega\left(R-\tfrac d2\right)
$$

Some as duas. A bitola se cancela e sobra $2\omega R$, que é $2v$. Subtraia. O raio da curva se cancela e sobra $\omega d$. Pronto:

$$
v=\frac{v_D+v_E}{2}=\frac{r(\omega_D+\omega_E)}{2},\qquad
\omega=\frac{v_D-v_E}{d}=\frac{r(\omega_D-\omega_E)}{d},\qquad R=\frac v\omega
$$

![O centro de giro fica na linha do eixo. A roda de fora tem o raio maior. A numeração na imagem é de uma edição anterior.](/midia/b19.png)

A cena correspondente está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **07:12**.

Três casos resumem tudo. Rodas iguais: diferença zero, linha reta. Rodas opostas: média zero, o robô gira no lugar, com o centro de giro embaixo dele. Uma roda parada: ele gira em torno dela.

Teste os três casos aqui:

<cena-3d nome="duas-rodas"></cena-3d>

## Do desejo aos motores

O controle costuma pensar ao contrário: "quero 0,3 m/s e um pouco de giro; quanto cada motor roda?". Resolva as duas equações para as rodas:

$$
\omega_D=\frac{v+\omega d/2}{r},\qquad \omega_E=\frac{v-\omega d/2}{r}
$$

Ir das rodas para o robô se chama **cinemática direta**. Voltar, **cinemática inversa**. Cinemática quer dizer só isto: movimento, sem perguntar pelas forças.

```python
import numpy as np

r = 0.10    # raio da roda (m)
d = 0.40    # distância entre as rodas, a bitola (m)

def das_rodas_para_a_base(giro_dir, giro_esq):
    v_dir = r * giro_dir
    v_esq = r * giro_esq
    avanco = (v_dir + v_esq) / 2
    guinada = (v_dir - v_esq) / d
    return avanco, guinada

def da_base_para_as_rodas(avanco, guinada):
    giro_dir = (avanco + d * guinada / 2) / r
    giro_esq = (avanco - d * guinada / 2) / r
    return giro_dir, giro_esq

for nome, giros in [("reta", (5, 5)), ("no lugar", (2, -2)), ("curva", (7, 3)), ("trocada", (3, 7))]:
    v, w = das_rodas_para_a_base(*giros)
    raio = f"{v / w:+.2f} m" if abs(w) > 1e-9 else "reta"
    print(f"{nome:9} v = {v:.2f} m/s   ω = {w:+.2f} rad/s   R = {raio}")

print("ida e volta:", da_base_para_as_rodas(*das_rodas_para_a_base(7, 3)))
```

Saída:

```
reta      v = 0.50 m/s   ω = +0.00 rad/s   R = reta
no lugar  v = 0.00 m/s   ω = +1.00 rad/s   R = +0.00 m
curva     v = 0.50 m/s   ω = +1.00 rad/s   R = +0.50 m
trocada   v = 0.50 m/s   ω = -1.00 rad/s   R = -0.50 m
ida e volta: (6.999999999999999, 2.9999999999999996)
```

Repare na linha "trocada": se você trocar o motor direito com o esquerdo na hora de ligar, o avanço sai perfeito e o robô vira para o lado errado. É por isso que o teste em linha reta não pega esse defeito. O código também evita dividir por zero na reta, onde o raio da curva seria infinito.

**Mude e preveja:** deixe a esquerda parada, com (5, 0). Onde fica o centro de giro? Decida antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Bem em cima da roda parada. O programa dá 0,25 m/s, 1,25 rad/s e raio de 0,20 m, que é a distância do centro do robô até a roda esquerda.

</details>

## Uma figura antiga que engana

![Atenção: o desenho mostra uma curva para a direita, com a roda esquerda, em verde, por fora e no arco maior. O texto dentro da imagem fala da roda direita e vale para a curva à esquerda. A numeração na imagem é de uma edição anterior.](/midia/b18.png)

Ela é o espelho do nosso desenho: o robô curva no sentido horário, com guinada negativa. Quem está por fora anda mais, e aqui quem está por fora é a esquerda. A cena está em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **06:48**. Bom treino: assista e diga em voz alta qual roda gira mais, antes de olhar as cores.

## Só para a frente, mas chega ao lado

Com rodas comuns, o robô não anda de lado. A lateral dele é a direção $(-\operatorname{sen}\psi,\cos\psi)$, e a velocidade nessa direção é zero:

$$
-\operatorname{sen}\psi\;\dot x+\cos\psi\;\dot y=0
$$

O ponto em cima da letra quer dizer "taxa de variação no tempo". Isso proíbe uma **velocidade**, não um **lugar**. Para chegar meio metro ao lado, gire, avance e desgire. É a baliza de quem estaciona o carro. Restrições assim, que limitam o movimento de cada instante sem limitar aonde se chega, são chamadas de **não holonômicas**. O nome assusta mais que a ideia.

Quer um robô que ande de lado de verdade? Ele existe, e as rodas são esquisitas: veja [Rodas Mecanum: andar de lado](/robos-moveis/mecanum/).

## Quanto custa um milímetro de erro?

Suponha que a roda direita tenha 1 mm a mais de raio. A guinada depende desse raio por $\omega=(r_D\,\omega_D-r_E\,\omega_E)/d$. A derivada em relação a $r_D$ é $\omega_D/d$. No exemplo, 7/0,4 = 17,5 rad/s por metro, ou **0,0175 rad/s por milímetro**. Parece pouco, mas é 1 grau por segundo, todo segundo. O estrago aparece em [Odometria e o erro que se acumula](/robos-moveis/odometria/).

## Onde isso falha

A conta supõe que as rodas rolam sem patinar e tocam o piso em um ponto. Pneu largo, tapete fofo ou aceleração brusca quebram essa hipótese. A bitola que funciona na prática raramente é a da trena: é a que faz o robô girar 360° quando você pede 360°.

## Treino rápido

1. Rodas de 10 cm de raio, as duas a 5 rad/s. Qual o avanço?
2. A roda direita anda mais depressa. Para que lado o robô vira?
3. Bitola de 0,4 m, rodas a 0,2 e −0,2 m/s. O que o robô faz?
4. Avanço de 0,6 m/s e guinada de 2 rad/s. Qual o raio da curva?
5. Você quer 0,4 m/s em linha reta. Quanto gira cada roda?

<details>

<summary>Respostas do treino</summary>

1. 0,1 × 5 = 0,5 m/s, sem giro.
2. Para a esquerda.
3. Gira no lugar a 0,4/0,4 = 1 rad/s.
4. 0,6/2 = 0,3 m.
5. 0,4/0,1 = 4 rad/s.

</details>

## Exercícios

**1.** As rodas andam a 0,3 m/s (direita) e 0,1 m/s (esquerda), com bitola de 0,4 m. Ache avanço e guinada. O que muda se você trocar as duas?

**2.** Você quer 0,3 m/s em uma curva de raio 0,4 m para a esquerda. Quanto gira cada roda, com $r$ = 0,1 m e $d$ = 0,4 m?

**3.** A roda direita está parada e a esquerda gira a 5 rad/s. Para onde o robô vira e onde está o centro de giro?

**4.** Seus motores chegam a 12 rad/s. O controle pede 1 m/s com 2 rad/s de guinada. Dá? Se não der, como cortar o pedido sem mudar a curva?

<details>

<summary>Resposta 1</summary>

Avanço 0,2 m/s e guinada (0,3 − 0,1)/0,4 = +0,5 rad/s. Trocando, o avanço fica igual e a guinada vira −0,5 rad/s.

</details>

<details>

<summary>Resposta 2</summary>

A guinada é 0,3/0,4 = 0,75 rad/s. As rodas andam a 0,3 + 0,15 = 0,45 e 0,3 − 0,15 = 0,15 m/s. Divida pelo raio: **4,5 rad/s** na direita e **1,5 rad/s** na esquerda.

</details>

<details>

<summary>Resposta 3</summary>

Avanço 0,25 m/s e guinada −1,25 rad/s: vira para a direita. R = −0,2 m, exatamente a posição da roda direita, que serve de pivô.

</details>

<details>

<summary>Resposta 4</summary>

A inversa pede 14 e 6 rad/s. Não dá. Cortar só a direita para 12 mudaria o raio da curva. Multiplique **as duas** por 12/14: 12 e 5,14 rad/s. O robô faz a mesma curva, a 0,857 m/s.

</details>

**Próximo:** [3.3 · Odometria e o erro que se acumula](/robos-moveis/odometria/)
