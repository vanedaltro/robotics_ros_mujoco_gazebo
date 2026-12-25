---
title: "V8 · Aerodinâmica da asa fixa"
description: "O GPS diz que o avião está a 14 m/s. Há um vento de cauda de 4 m/s. Que velocidade a asa sente?"
---

O GPS diz que o avião está a 14 m/s. Há um vento de cauda de 4 m/s. Que velocidade a asa sente?

Dez. O ar já ia na mesma direção, e a asa só conhece o ar. Se você calcular a força com 14 no lugar de 10, erra quase o dobro. Este capítulo mostra de onde vêm sustentação e arrasto, como colocá-los em duas fórmulas curtas e em que velocidade o avião para de voar.

**Antes de começar:** [força e leis de Newton](/fisica/leis-de-newton/), [energia](/fisica/energia-e-impulso/) e [máximos e mínimos](/matematica/regras-de-derivacao/).

## Quanto o ar empurra

Ponha a mão para fora da janela do carro. A 80 km/h a força é bem mais que o dobro da de 40, porque o ar chega mais rápido **e** chega mais ar por segundo. A medida disso é a **pressão dinâmica**, a energia de movimento de cada metro cúbico de ar:

$$
\bar q=\tfrac12\rho V^2
$$

ρ é a densidade do ar, 1,225 kg/m³ ao nível do mar, e V é a velocidade **em relação ao ar**. A unidade é o pascal, ou N/m². Com 14 m/s dá 120 Pa; com 10 m/s, 61 Pa. A razão é $14^2/10^2=1{,}96$, os quase 2 da abertura.

Ao longo de uma linha de corrente, sem perdas e em regime constante, a energia se conserva. É a equação de Bernoulli, com p a pressão e z a altura:

$$
p+\tfrac12\rho V^2+\rho gz=\text{constante}
$$

Onde o ar corre mais, a pressão cai. Em cima da asa ele corre mais, embaixo menos, e a diferença de pressão segura o avião.

:::caution

Talvez você tenha ouvido que o ar de cima corre mais porque "precisa chegar junto" com o de baixo. Não precisa e não chega: os dois se encontram em instantes diferentes. Bernoulli liga pressão e velocidade, mas não explica sozinho por que a velocidade é maior em cima.

:::

Quem descreve essa diferença de velocidades é a **circulação** Γ: some a velocidade do ar ao longo de uma volta em torno do perfil, como nas integrais de [campos vetoriais](/aprofundamentos/campos-vetoriais/). No modelo ideal, cada metro de asa sustenta $\rho V|\Gamma|$. Asas de verdade têm ponta, e ali o ar de baixo escapa para cima e forma um redemoinho. Esse redemoinho sopra a asa para baixo e cobra um arrasto extra, o **induzido**. É o preço de sustentar.

## Dois coeficientes no lugar de um túnel de vento

Medir pressão em cada ponto da asa dá trabalho. A saída é juntar toda a complicação da forma em um número sem unidade, e deixar tamanho e velocidade à vista:

$$
L=\bar q\,S\,C_L,\qquad D=\bar q\,S\,C_D
$$

L é a sustentação, perpendicular ao vento que chega. D é o arrasto, na direção dele. S é a área da asa. $C_L$ depende sobretudo do **ângulo de ataque** α, entre o avião e o ar que chega. Se a asa é montada um pouco inclinada na fuselagem, some esse ângulo.

Para ângulos pequenos, a sustentação é quase uma reta e o arrasto, uma parábola em $C_L$. O avião didático desta trilha usa:

$$
C_L=0{,}25+4{,}8\,\alpha,\qquad C_D=0{,}035+0{,}055\,C_L^2
$$

com α em radianos. O 0,035 é o arrasto parasita, de atrito e forma. O termo com $C_L^2$ é o induzido. Os outros dados são massa de 2 kg, área de 0,55 m² e $C_{L,max}=1{,}2$. São valores ilustrativos, não medidos em um avião real.

![A polar do avião didático: arrasto no eixo vertical, sustentação no horizontal. O rótulo "A1" é de uma edição anterior.](/midia/a1.png)

[Assistir à animação da polar · 8 s](/midia/a1.mp4)

Duas outras medidas aparecem o tempo todo. A **derrapagem** β é quanto o ar chega de lado. E o **número de Reynolds**, $Re=\rho Vc/\mu$, compara a inércia do ar com a viscosidade μ, usando a largura c da asa (a corda). Com 14 m/s, c = 0,275 m e μ = 1,8 × 10⁻⁵ Pa·s, dá umas 260 mil. Um avião comercial passa de dezenas de milhões. É por isso que não dá para copiar os coeficientes de um Boeing para o seu aeromodelo.

## Voar devagar também cansa

Em voo nivelado, a sustentação iguala o peso. Isso amarra o coeficiente à velocidade:

$$
C_L=\frac{mg}{\bar qS}
$$

A 14 m/s: $C_L=19{,}62/(120\cdot0{,}55)=0{,}297$. Mais devagar, o ar empurra menos e a asa precisa de um coeficiente maior. O arrasto então tem duas metades que brigam:

* o parasita, $0{,}035\,\bar qS$, cresce com V²;
* o induzido, $0{,}055\,\bar qS\,C_L^2=0{,}055\,(mg)^2/(\bar qS)$, **cai** com V².

Uma soma do tipo $a\,\bar q+b/\bar q$ tem derivada $a-b/\bar q^2$. Ela é zero quando as duas parcelas são iguais. Bora ver onde:

```python
import numpy as np

massa, g, densidade, area = 2.0, 9.81, 1.225, 0.55
C_D0, k, C_Lmax = 0.035, 0.055, 1.2

def voo_nivelado(V):
    qS = 0.5 * densidade * V**2 * area
    C_L = massa * g / qS
    parasita = qS * C_D0
    induzido = qS * k * C_L**2
    return C_L, parasita, induzido

estol = np.sqrt(2 * massa * g / (densidade * area * C_Lmax))
print("estol:", estol.round(2), "m/s")
for V in [7, 8.54, 10, 14, 20]:
    C_L, parasita, induzido = voo_nivelado(V)
    arrasto = parasita + induzido
    print(V, "m/s  C_L", round(C_L, 3), " parasita", round(parasita, 2), " induzido", round(induzido, 2), " total", round(arrasto, 2), "N  potência", round(arrasto * V, 1), "W")
```

```text
estol: 6.97 m/s
7 m/s  C_L 1.189  parasita 0.58  induzido 1.28  total 1.86 N  potência 13.0 W
8.54 m/s  C_L 0.799  parasita 0.86  induzido 0.86  total 1.72 N  potência 14.7 W
10 m/s  C_L 0.582  parasita 1.18  induzido 0.63  total 1.81 N  potência 18.1 W
14 m/s  C_L 0.297  parasita 2.31  induzido 0.32  total 2.63 N  potência 36.8 W
20 m/s  C_L 0.146  parasita 4.72  induzido 0.16  total 4.87 N  potência 97.5 W
```

![À esquerda do mínimo, voar mais devagar exige mais força do motor. A linha tracejada é o limite em que a asa ainda sustenta o peso.](/midia/arrasto.png)

O menor arrasto fica em 8,54 m/s, e é ali que o avião plana mais longe sem motor. A potência é outra conta, força vezes velocidade, e continua caindo abaixo disso:

```python
velocidades = np.linspace(estol, 20, 2000)
C_L, parasita, induzido = voo_nivelado(velocidades)
arrasto = parasita + induzido
print("menor arrasto em", velocidades[arrasto.argmin()].round(2), "m/s, planeio", (massa * g / arrasto.min()).round(1), "para 1")
print("menor potência em", velocidades[(arrasto * velocidades).argmin()].round(2), "m/s")
```

```text
menor arrasto em 8.54 m/s, planeio 11.4 para 1
menor potência em 6.97 m/s
```

Planeio de 11,4 para 1 quer dizer: 100 m de altura viram 1.140 m de distância, sem vento. Já a menor potência caiu bem em cima do limite de estol, que é um péssimo lugar para passear.

## Quando a asa desiste

Aumentar α aumenta $C_L$ até o ar não conseguir mais acompanhar a curva de cima da asa. Ele descola, vira turbulência, e a sustentação despenca. É o **estol**. O motor pode estar ótimo; quem parou foi a asa.

Se o maior coeficiente possível é $C_{L,max}$, a menor velocidade nivelada sai de L = mg:

$$
V_s=\sqrt{\frac{2mg}{\rho S\,C_{L,max}}}=\sqrt{\frac{2\cdot19{,}62}{1{,}225\cdot0{,}55\cdot1{,}2}}=6{,}97\ \text{m/s}
$$

Estol acontece por ângulo, não por velocidade. Em uma curva fechada a asa precisa sustentar mais que o peso, o ângulo sobe e o avião estola bem acima de 7 m/s.

Mexa no ângulo e na velocidade até a sustentação empatar com o peso. Depois exagere.

<cena-3d nome="asa-e-estol"></cena-3d>

## Mude e preveja

Suba a massa para 3 kg. Antes de rodar: a velocidade de menor arrasto muda? E o melhor planeio, 11,4 para 1?

<details>
<summary>O que aparece</summary>

A velocidade sobe com a raiz da massa, para 10,46 m/s. O planeio não muda: ele depende só de $C_{D0}$ e k. Avião mais pesado plana tão longe quanto o leve, só que mais rápido.

</details>

## Onde isso falha

Depois do estol, a reta $0{,}25+4{,}8\alpha$ continua subindo no papel e o avião está caindo. Este modelo não serve para prever nem para recuperar estol. Antes dele, cuidado com asas curtas, hélice soprando na asa e rajadas, assuntos de [fluidos e rajadas](/aprofundamentos/fluidos/).

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip) reúne o avião completo desta trilha em `voo.py`, os laboratórios e um caderno. Siga o LEIA-ME.md.

## Treino rápido

1. O GPS marca 14 m/s com 4 m/s de vento de cauda. Que velocidade a asa sente?
2. A velocidade no ar dobrou. Quanto cresce a força, com o mesmo ângulo?
3. Por que voar devagar demais também gasta?
4. O avião estola por falta de velocidade?
5. Um avião mais pesado plana menos longe?

<details>

<summary>Respostas do treino</summary>

1. 10 m/s.
2. Quatro vezes.
3. Porque a asa precisa de um coeficiente maior, e o arrasto induzido cresce.
4. Por excesso de ângulo. Devagar, o ângulo necessário para sustentar é que fica grande.
5. Não, sem vento. Plana igual, só que mais rápido.

</details>

## Exercícios

**1.** A massa sobe 21% e a asa continua a mesma. Como muda a velocidade de estol?

<details>
<summary>Resposta 1</summary>

Multiplica por $\sqrt{1{,}21}=1{,}1$. Fica 10% maior, 7,67 m/s.

</details>

**2.** Com 14 m/s no solo e 4 m/s de vento de cauda, qual o erro na pressão dinâmica de quem ignora o vento? E com vento de proa?

<details>
<summary>Resposta 2</summary>

De cauda: $14^2/10^2=1{,}96$, ou 96% a mais. De proa, o ar passa a 18 m/s, e $14^2/18^2=0{,}60$: quem ignora calcula 40% a menos.

</details>

**3.** Que ângulo de ataque sustenta o avião a 10 m/s, usando só a reta de $C_L$?

<details>
<summary>Resposta 3</summary>

$\alpha=(0{,}582-0{,}25)/4{,}8=0{,}069$ rad, cerca de 4°.

</details>

**4.** Em uma curva inclinada 60°, a sustentação precisa ser o dobro do peso. Qual a velocidade de estol nessa curva?

<details>
<summary>Resposta 4</summary>

Multiplica por √2: 9,86 m/s. Quem voava tranquilo a 9 m/s estola ao entrar na curva.

</details>

**Próximo:** [V9 · Mecânica de voo em seis graus de liberdade](/voo/asa-mecanica/)
