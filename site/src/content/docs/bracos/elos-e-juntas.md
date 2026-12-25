---
title: "4.1 · Elos e juntas: do que todo robô é feito"
description: "Dobradiça, gaveta, tampa de pote e retrovisor: a sua casa já tem quase todas as juntas da robótica. Mexa em cada uma em 3D e conte os graus de liberdade."
---

Abra uma porta. Puxe uma gaveta. Desenrosque um pote. Ajuste o retrovisor. Pronto: você acabou de usar quatro das juntas mais importantes da robótica, e nenhuma delas tinha motor.

Todo robô, do aspirador ao braço da fábrica, é feito de duas coisas:

- **Elo** (*link*): uma peça rígida. O osso.
- **Junta** (*joint*): o que prende um elo no outro e deixa **alguns** movimentos livres. A articulação.

Se você sabe quais são os elos e quais são as juntas, já sabe como o robô se mexe. Neste capítulo você põe a mão em cada tipo de junta. No [próximo](/bracos/monte-um-robo/), monta um robô com elas.

**Antes de começar:** [vetores](/matematica/vetores/) e [matrizes](/matematica/matrizes/). Só isso.

## Seis jeitos de se mexer

Solte uma caixa no espaço. De quantos jeitos ela pode se mexer? Pode **andar** em três direções: x, y e z. E pode **girar** em torno das três. São seis, e não existe um sétimo: qualquer movimento é uma mistura desses.

Cada jeito independente se chama **grau de liberdade**. Um drone tem os seis.

Uma junta é uma ladra de liberdade. A dobradiça da porta rouba cinco e deixa um. É assim que você deve pensar em cada junta: **o que ela deixa livre e o que ela trava?**

## Mexa em todas

A parte cinza fica presa, e a turquesa se mexe. Troque o tipo na lista:

<cena-3d nome="todas-as-juntas"></cena-3d>

Repare nas setas coloridas presas na peça turquesa. Elas são o **referencial** dela: vermelho é x, turquesa é y e azul é z. A matriz do painel diz onde essas setas foram parar. Por enquanto, só veja quais números mudam em cada junta. No próximo capítulo a gente lê a matriz inteira.

| Junta | Livres | O que faz | Onde você já viu | No URDF | No MuJoCo |
|---|---|---|---|---|---|
| **rotativa** | 1 | gira em um eixo | cotovelo, porta, roda | `revolute`, `continuous` | `hinge` |
| **prismática** | 1 | desliza em um eixo | gaveta, elevador | `prismatic` | `slide` |
| **parafuso** | 1 | gira **e** anda, amarrados | tampa de pote, fuso | não tem | `hinge` + `slide` amarradas |
| **cilíndrica** | 2 | gira e anda, soltos | trinco de portão | não tem | `hinge` + `slide` |
| **universal** | 2 | inclina para dois lados | cardã, tornozelo | não tem | duas `hinge` |
| **plana** | 3 | anda em dois eixos e gira | copo na mesa | `planar` | duas `slide` + `hinge` |
| **esférica** | 3 | gira para todo lado | ombro, retrovisor | não tem | `ball` |
| **fixa** | 0 | nada | parafusada | `fixed` | nenhuma junta |
| **livre** | 6 | tudo | drone, cachorro pulando | `floating` | `free` |

No URDF, `revolute` tem limite de curso e `continuous` gira sem parar. É a diferença entre um cotovelo e uma roda. O [capítulo do URDF](/robo-real/urdf/) usa essas etiquetas em um robô inteiro.

## Só existem dois ingredientes

Olhe a tabela de novo. Tudo ali é feito de **girar** e **deslizar**. A cilíndrica é uma rotativa com uma prismática no mesmo eixo. A esférica são três rotativas com os eixos cruzando no mesmo ponto.

Isso não é truque de papel: é como se constrói. Um motor gira **um** eixo. Ninguém vende um motor que gire uma bola para qualquer lado com força e precisão. Então o "ombro" de um braço de fábrica são rotativas separadas, com eixos que se cruzam. Por isso, daqui em diante, quase todo robô do livro é uma fila de rotativas e prismáticas.

### O parafuso engana

Ele gira e anda, mas tem **um** grau de liberdade, porque os dois estão amarrados. O **passo** diz quanto ele anda por volta:

$$
d=\frac{\text{passo}}{360°}\;\theta
$$

**Na mão.** Um fuso de impressora anda 8 mm por volta. O motor gira 90°: a mesa anda $8\times90/360=2$ mm. Conhecer $\theta$ já diz $d$. Um número basta, então é um grau de liberdade.

Guarde o teste: **de quantos números eu preciso para dizer exatamente em que posição a coisa está?** A resposta é o número de graus de liberdade.

## Fila aberta: some

Quando os elos formam uma fila, da base até a ponta, sem fechar laço, é só somar.

**Na mão, com o seu braço.** Ombro: esférica, 3. Cotovelo: 1. Antebraço, que gira a palma para cima e para baixo: 1. Punho, que inclina para dois lados: 2. Total: **7**.

Para pôr a mão em um lugar, com uma orientação, são precisos 6. Você tem um sobrando. Teste: apoie a palma na mesa e mexa o cotovelo **sem tirar a mão do lugar**. Esse é o sétimo. Robô com grau sobrando se chama **redundante**, e é ele que desvia de um obstáculo sem largar a peça.

## Laço fechado: a conta muda

E quando as peças formam um laço, como a perna do [R180](/r180/pernas/), que usa quatro barras? São quatro pinos, cada um com 1. Somar daria 4. Só que cada barra depende das outras.

Troque o mecanismo e procure os motores:

<cena-3d nome="conta-as-barras"></cena-3d>

A conta é a mesma ideia da ladra. No plano, cada peça solta tem **3** liberdades: anda em dois eixos e gira. São $N$ peças, contando o chão, que não se mexe. Cada pino rouba 2 e deixa 1. Com $J$ juntas, e $f_i$ livres em cada uma:

$$
M=3\,(N-1-J)+\sum f_i
$$

É a **fórmula de Grübler**. No espaço, troque o 3 por 6.

**Na mão.**

- Triângulo: $3\,(3-1-3)+3=0$. Não se mexe. Por isso torre, telhado e quadro de bicicleta são feitos de triângulos.
- Quatro barras: $3\,(4-1-4)+4=1$. **Um** motor move tudo.
- Cinco barras: $3\,(5-1-5)+5=2$. Dois motores.

```python
def grubler(pecas, livres, espaco=6):
    """pecas conta o chão. livres é a lista de graus de liberdade de cada junta."""
    return espaco * (pecas - 1 - len(livres)) + sum(livres)

print("no plano")
print("  triângulo              ", grubler(3, [1] * 3, espaco=3))
print("  quatro barras          ", grubler(4, [1] * 4, espaco=3))
print("  quatro barras + escora ", grubler(5, [1] * 6, espaco=3))
print("  cinco barras           ", grubler(5, [1] * 5, espaco=3))
print("no espaço")
print("  braço de seis juntas   ", grubler(7, [1] * 6))
print("  seu braço              ", grubler(5, [3, 1, 1, 2]))
print("  plataforma de Stewart  ", grubler(14, [2] * 6 + [1] * 6 + [3] * 6))
```

```text
no plano
  triângulo               0
  quatro barras           1
  quatro barras + escora  0
  cinco barras            2
no espaço
  braço de seis juntas    6
  seu braço               7
  plataforma de Stewart   6
```

A **plataforma de Stewart** é aquela dos simuladores de voo: seis pernas que esticam, cada uma com uma universal embaixo e uma esférica em cima. São 14 peças e 18 juntas, e sobram exatamente 6. Cada perna tem um motor, e a cabine faz tudo o que uma caixa solta faria.

Na fila aberta, a fórmula vira a soma, porque há sempre uma peça a mais do que juntas. Confira com o braço de seis: $6\,(7-1-6)+6=6$.

## Três contas que todo mundo confunde

"Esse robô tem quantos graus de liberdade?" pode ser uma destas perguntas:

1. **Quantas juntas ele controla?** O braço de dois elos: 2.
2. **De quantos jeitos a ponta se mexe agora?** Com o braço esticado, ela perde um jeito, mesmo com as duas juntas inteiras.
3. **Quantos a tarefa pede?** Pôr um copo na mesa pede menos que apertar um parafuso torto.

Um robô serve quando a segunda conta cobre a terceira. No laboratório do próximo capítulo, as duas primeiras aparecem lado a lado, e você vai ver uma mudar enquanto a outra fica parada.

## Onde isso falha

- **Junta de verdade tem fim de curso.** O cotovelo não dá a volta. A contagem não vê isso.
- **Junta de verdade tem folga.** Uma rotativa com folga anda um pouquinho para os lados. Na conta são cinco movimentos travados; na bancada, são "quase" travados.
- **Grübler erra em mecanismo especial.** Um paralelogramo com uma barra a mais, paralela às outras, dá zero na fórmula e se mexe. As medidas exatas tornaram uma das travas repetida.
- **Elo de verdade dobra.** Aqui ele é osso perfeito. O quanto ele cede está em [vigas e eixos](/bracos/vigas-e-eixos/).
- **Roda no chão não é junta comum.** Ela trava a velocidade de lado, mas o robô chega de lado mesmo assim, manobrando. É o caso da [base diferencial](/robos-moveis/base-diferencial/).

## Treino rápido

**1.** Quantos graus de liberdade tem uma gaveta? E quantos movimentos ela trava?

<details>

<summary>Resposta 1</summary>

Um livre, cinco travados.

</details>

**2.** Um fuso de 5 mm por volta gira 720°. Quanto anda?

<details>

<summary>Resposta 2</summary>

Duas voltas: 10 mm.

</details>

**3.** Uma roda de carrinho e o cotovelo são rotativas. Qual etiqueta do URDF vai em cada uma?

<details>

<summary>Resposta 3</summary>

Roda: `continuous`. Cotovelo: `revolute`, com limites.

</details>

**4.** Um robô tem uma cilíndrica e duas rotativas em fila. Quantos graus?

<details>

<summary>Resposta 4</summary>

$2+1+1=4$.

</details>

**5.** Por que um telhado é feito de triângulos?

<details>

<summary>Resposta 5</summary>

Porque um triângulo de barras tem zero grau de liberdade. Não se mexe, mesmo com pinos soltos nos cantos.

</details>

## Exercícios

**1.** Uma tesoura: duas peças e um pino. Use a fórmula no plano, com uma das peças como chão.

<details>

<summary>Resposta 1</summary>

$3\,(2-1-1)+1=1$. Ela abre e fecha.

</details>

**2.** Um pistão: chão, manivela, biela e êmbolo. Três pinos e uma prismática. Quantos motores?

<details>

<summary>Resposta 2</summary>

$N=4$ e $J=4$, com 1 livre em cada: $3\,(4-1-4)+4=1$. Um motor. É o de quatro barras com um pino trocado por uma gaveta.

</details>

**3.** Um cachorro robô tem o corpo solto e quatro pernas de três rotativas. Quantos números descrevem a postura inteira? Quantos têm motor?

<details>

<summary>Resposta 3</summary>

$6+12=18$ números, e 12 motores. Os 6 do corpo ninguém empurra direto: só o chão, pelos pés. Isso se chama **subatuado**, e volta nos [aprofundamentos](/aprofundamentos/multicorpos/).

</details>

**4.** Na plataforma de Stewart, troque as universais por esféricas. O que a fórmula diz? O que são os graus a mais?

<details>

<summary>Resposta 4</summary>

$6\,(14-1-18)+6\cdot3+6\cdot1+6\cdot3=12$. São seis a mais: cada perna passa a girar em torno dela mesma, sem mexer a cabine. É liberdade que não serve para nada.

</details>

**Próximo:** [4.2 · Monte um robô: graus de liberdade e a matriz](/bracos/monte-um-robo/)
