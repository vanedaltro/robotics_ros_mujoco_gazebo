---
title: "4.17 · Resistência dos materiais: a peça aguenta?"
description: "O torque estava certo, a trajetória estava linda, e o braço partiu no furo do parafuso. Tensão, deformação, escoamento, furos, impacto e a margem que salva a peça."
---

O torque estava certo. A trajetória estava linda. O robô deu um tranco e o braço partiu, bem no furo do parafuso. O software não teve culpa: ninguém perguntou para a **peça** se ela aguentava.

Até aqui, todo elo era perfeito: não esticava, não dobrava, não quebrava. Agora ele é de plástico impresso. Neste capítulo você calcula quanto uma peça estica, quando ela não volta mais e por que ela sempre escolhe o furo para quebrar.

**Antes de começar:** [força e leis de Newton](/fisica/leis-de-newton/), [mola](/fisica/rampa-atrito-e-mola/) e [energia](/fisica/energia-e-impulso/).

## Tensão: a força dividida

Uma sacola de 5 kg pendurada em um fio de costura arrebenta o fio. Na alça larga, nem aparece. A força é a mesma. Muda quanta força cabe a cada pedacinho do material:

$$
\sigma=\frac{F}{A}
$$

$\sigma$ é a **tensão**. Com a força em newtons e a área em mm², ela sai em N/mm², que é a mesma coisa que **megapascal** (MPa). Guarde essa dupla, N e mm: ela evita metade dos erros deste capítulo.

**Na mão.** Uma barra de 10 × 10 mm, puxada com 200 N: $200/100=2$ MPa. O plástico PLA aguenta uns 50. Sobra muito.

## Deformação: quanto esticou, em proporção

Um elástico de 10 cm que estica 1 cm sofreu tanto quanto um de 1 m que estica 10 cm. O que conta é a proporção:

$$
\varepsilon=\frac{\Delta L}{L}
$$

$\varepsilon$ é a **deformação**, sem unidade. E, enquanto você não abusa, ela é proporcional à tensão:

$$
\sigma=E\,\varepsilon
$$

É a lei da mola, agora do material em vez da peça. $E$ é o **módulo de Young**: a teimosia do material em não esticar.

**Na mão.** Para o PLA, $E\approx3000$ MPa. Com 2 MPa, $\varepsilon=2/3000=0{,}00067$. Em uma barra de 100 mm, são 0,067 mm: menos que um fio de cabelo.

Junte as três contas e a barra vira uma mola de constante $k=EA/L$. Aqui, $3000\times100/100=3000$ N por mm.

## Rígido não é o mesmo que forte

São duas perguntas diferentes:

- **Rigidez** ($E$): quanto estica?
- **Resistência**: quando estraga?

O vidro é rígido e quebra à toa. O nylon é mole e aguenta desaforo. Puxe três materiais e veja:

<cena-3d nome="puxar-ate-quebrar"></cena-3d>

O caminho tem três trechos:

1. **Elástico.** Soltou, voltou. É a subida quase em pé do começo.
2. **Plástico.** Passou do **limite de escoamento**, e uma parte do esticão fica para sempre. Quem já desentortou um clipe conhece.
3. **Ruptura.** Duas peças.

O aço avisa antes de quebrar: entorta, e muito. O PLA quase não avisa. As curvas da cena são desenhos simplificados com números típicos. Para projetar de verdade, use a ficha do seu material.

| Material | $E$ (MPa) | Limite usado (MPa) | Densidade (g/cm³) |
|---|---|---|---|
| aço comum | 200 000 | 250, escoa | 7,85 |
| alumínio 6061-T6 | 69 000 | 276, escoa | 2,70 |
| PLA impresso, no sentido do fio | 3 000 | 50, quebra | 1,24 |

Robô carrega o próprio peso, então a comparação justa é **por peso**:

```python
materiais = {"aço": (200_000, 250, 7.85), "alumínio": (69_000, 276, 2.70), "PLA": (3_000, 50, 1.24)}

forca, comprimento = 200, 100                       # N, mm
print("barra de 10 x 10 mm    estica       massa    rigidez/peso   resistência/peso")
for nome, (E, limite, densidade) in materiais.items():
    estica = forca * comprimento / (E * 100)
    massa = 100 * comprimento / 1000 * densidade
    print(f"{nome:18} {estica:9.4f} mm {massa:8.1f} g {E / densidade / 1000:12.1f} {limite / densidade:16.0f}")
```

```text
barra de 10 x 10 mm    estica       massa    rigidez/peso   resistência/peso
aço                   0.0010 mm     78.5 g         25.5               32
alumínio              0.0029 mm     27.0 g         25.6              102
PLA                   0.0667 mm     12.4 g          2.4               40
```

Olhe a surpresa: em rigidez por peso, aço e alumínio **empatam**. O alumínio ganha porque, com o mesmo peso, a peça fica mais grossa, e no [próximo capítulo](/bracos/vigas-e-eixos/) você vai ver que grossura vale ouro. O PLA é forte para o peso que tem, e mole. Peça de PLA costuma incomodar por dobrar, antes de quebrar.

## O furo que multiplica

Imagine a força como água que desce um rio. O furo é uma pedra no meio: a água desvia e passa **apertada** nas laterais. Ali a tensão sobe.

Em um furo redondo pequeno, em uma chapa larga, ela sobe **três vezes**. Não importa o tamanho do furo. E se ele for um rasgo atravessado, piora:

$$
\frac{\sigma_{\max}}{\sigma}=1+2\,\frac{b}{a}
$$

$b$ é a metade do furo atravessada à força, e $a$ é a metade na direção dela. Furo redondo: $1+2=3$. Rasgo cinco vezes mais largo que alto: $1+10=11$.

<cena-3d nome="forca-contorna-o-furo"></cena-3d>

A altura do relevo é a soma das tensões nas duas direções da chapa. Na borda do furo sobra só a que corre ao longo dela, e é essa que abre a trinca.

Agora você entende três costumes de quem projeta peça:

- **Canto interno sempre arredondado.** Um canto vivo é um rasgo com ponta.
- **Furo redondo no fim da trinca.** Parece loucura furar uma peça rachada. A ponta da trinca era pior.
- **Material sobrando em volta do parafuso.** É onde vai quebrar.

O aço comum perdoa um pouco: escoa no ponto apertado e divide a carga com os vizinhos. O PLA não perdoa.

## O parafuso ou o plástico?

Um parafuso M3 prende um elo de PLA com 4 mm de espessura. O elo puxa de lado com 500 N. Quem cede?

**O parafuso** sofre **cisalhamento**: as duas peças tentam cortá-lo, como uma tesoura. A área útil de um M3 é perto de 5 mm². Então $500/5=100$ MPa. Um parafuso de aço 8.8 aguenta mais de 300 de lado. Tranquilo.

**O plástico** sofre **esmagamento**: o parafuso empurra a parede do furo. A área que recebe o empurrão é o diâmetro vezes a espessura, $3\times4=12$ mm². São $500/12=42$ MPa, para um material de 50.

Quem está por um fio é o plástico. Trocar por um parafuso mais forte não muda **nada**. O que ajuda é aumentar a área: arruela, bucha de metal, mais parafusos ou uma parede mais grossa.

## Impresso em 3D não é bloco maciço

Uma peça impressa é uma pilha de camadas coladas. Ao longo do fio, ela é boa. Puxando uma camada para longe da outra, é comum aguentar só **metade**, e varia muito com a impressora.

Pense em uma tábua: ninguém racha lenha atravessada. Antes de imprimir, pergunte para onde a peça vai ser puxada e **deite as camadas** nessa direção. É a melhoria mais barata que existe: custa girar a peça na tela.

## Largar é pior que apoiar

Coloque um peso de 1 kg devagar sobre uma mola: ela desce $\delta$. Agora encoste o peso e **solte de uma vez**. Ele ganha velocidade, passa do ponto e desce $2\delta$. A força na mola também dobra. E nem houve queda.

Se houver queda de uma altura $h$, a energia manda. O que a gravidade dá, a mola guarda:

$$
mg\,(h+x)=\tfrac12kx^2\quad\Longrightarrow\quad\frac{x}{\delta}=1+\sqrt{1+\frac{2h}{\delta}}
$$

**Na mão.** Uma perna que cede 1 mm sob o peso do robô, e uma queda de 50 mm: $1+\sqrt{101}\approx11$. Onze vezes o peso. Vamos conferir com uma simulação, sem usar a fórmula:

```python
import numpy as np

def pior_forca(queda, cede, g=9.81, m=1.0, dt=1e-6):
    """Maior força na mola, em pesos do robô. queda e cede em metros."""
    k = m * g / cede
    x, v, pior = 0.0, np.sqrt(2 * g * queda), 0.0     # começa tocando a mola
    while v >= 0:
        v += dt * (g - k * x / m)
        x += dt * v
        pior = max(pior, k * x / (m * g))
    return pior

print("queda   perna cede   simulação   fórmula")
for queda, cede in [(0, .001), (.05, .001), (.05, .005), (.05, .020)]:
    formula = 1 + np.sqrt(1 + 2 * queda / cede)
    print(f"{1000 * queda:3.0f} mm {1000 * cede:9.0f} mm {pior_forca(queda, cede):11.2f} {formula:9.2f}")
```

```text
queda   perna cede   simulação   fórmula
  0 mm         1 mm        2.00      2.00
 50 mm         1 mm       11.05     11.05
 50 mm         5 mm        5.58      5.58
 50 mm        20 mm        3.45      3.45
```

A perna mais **mole** toma a pancada menor. Por isso existe sola de borracha, e por isso perna de robô leva mola. Rigidez é ótima para precisão e péssima para tombo.

## A margem

Você nunca sabe a carga exata, nem a peça exata. Então divide o limite por um **fator de segurança**:

$$
\text{fator}=\frac{\text{tensão que o material aguenta}}{\text{tensão que você calculou}}
$$

Não existe número mágico. Um ponto de partida razoável para um robô de bancada:

| Situação | Fator |
|---|---|
| metal, carga conhecida, sem trancos | 1,5 a 2 |
| metal, com trancos | 3 |
| plástico impresso, carga conhecida | 3 |
| plástico impresso, com trancos ou entre camadas | 5 ou mais |

Se a falha pode **machucar alguém**, esta tabela não serve. Existem normas para isso, e elas pedem ensaio, não palpite.

Vamos juntar tudo em uma peça: chapa de PLA de 20 mm de largura e 4 mm de espessura, com um furo de 5 mm no meio, puxada com 150 N. Em uma chapa estreita, o fator do furo cai um pouco, e uma aproximação boa é $2+(1-d/w)^3$, aplicada na área que sobrou:

```python
def chapa(forca, largura, espessura, furo, aguenta):
    sobra = (largura - furo) * espessura
    k = 2 + (1 - furo / largura) ** 3
    pico = k * forca / sobra
    return pico, aguenta / pico

for descricao, forca, furo, aguenta in [("no papel, sem furo", 150, 0, 50), ("com o furo", 150, 5, 50),
                                        ("e o dobro de carga no tranco", 300, 5, 50),
                                        ("e puxando entre camadas", 300, 5, 25)]:
    if furo:
        pico, fator = chapa(forca, 20, 4, furo, aguenta)
    else:
        pico = forca / 80
        fator = aguenta / pico
    print(f"{descricao:30} pico {pico:5.1f} MPa   fator {fator:5.1f}")
```

```text
no papel, sem furo             pico   1.9 MPa   fator  26.7
com o furo                     pico   6.1 MPa   fator   8.3
e o dobro de carga no tranco   pico  12.1 MPa   fator   4.1
e puxando entre camadas        pico  12.1 MPa   fator   2.1
```

De vinte e tantos para dois. Nenhuma conta estava errada; a primeira só estava **incompleta**. É assim que peça com "folga enorme" quebra.

## Onde isso falha

- **Os números do PLA variam.** Marca, temperatura, umidade e preenchimento mudam tudo. Imprima três tiras, pendure peso e meça as suas.
- **Calor.** O PLA amolece perto de 60 °C. Um motor quente ou um carro no sol bastam.
- **Carga parada por meses.** Plástico escorre devagar, mesmo abaixo do limite. É a **fluência**: a peça apertada hoje fica frouxa no mês que vem.
- **Carga que se repete.** Uma peça aguenta mil vezes e quebra na milhão e uma. É a **fadiga**, do próximo capítulo.
- **Só puxamos a peça.** Quase todo elo de robô é **dobrado**, e aí a conta $F/A$ engana feio.

## Treino rápido

**1.** Uma barra de 5 × 8 mm é puxada com 400 N. Qual é a tensão?

<details>

<summary>Resposta 1</summary>

$400/40=10$ MPa.

</details>

**2.** Se ela for de alumínio e tiver 200 mm, quanto estica?

<details>

<summary>Resposta 2</summary>

$\varepsilon=10/69000=0{,}000145$. Vezes 200 mm: 0,029 mm.

</details>

**3.** Um furo redondo menor diminui a concentração de tensão em uma chapa bem larga?

<details>

<summary>Resposta 3</summary>

Não. Continua três vezes, em uma região menor.

</details>

**4.** Duas barras do mesmo material e do mesmo comprimento. Uma tem o dobro da área. Quanto muda a constante de mola?

<details>

<summary>Resposta 4</summary>

Dobra: $k=EA/L$.

</details>

**5.** Você solta um peso de uma vez sobre uma peça, sem queda. Por quanto multiplica a força?

<details>

<summary>Resposta 5</summary>

Por 2.

</details>

## Exercícios

**1.** Um cabo de aço de 1 mm de diâmetro segura um braço de 3 kg. Qual é o fator de segurança com 250 MPa? E se o braço cair 10 mm até esticar o cabo, de 500 mm?

<details>

<summary>Resposta 1</summary>

Área: 0,785 mm². Força: 29,4 N. Tensão: 37,5 MPa, fator 6,7. O cabo cede $37{,}5\times500/200000=0{,}094$ mm. A queda multiplica por $1+\sqrt{1+20/0{,}094}\approx15{,}6$: 585 MPa. O cabo passa do limite. Dez milímetros.

</details>

**2.** No exemplo do M3, quantos parafusos são precisos para o plástico ter fator 4 no esmagamento?

<details>

<summary>Resposta 2</summary>

A tensão pode ser $50/4=12{,}5$ MPa. A área: $500/12{,}5=40$ mm². Cada um dá 12: são quatro parafusos.

</details>

**3.** Um rasgo tem 2 mm na direção da força e 12 mm atravessados. Qual é a concentração? E se você girar a peça 90°?

<details>

<summary>Resposta 3</summary>

Atravessado: $1+2\times6=13$. Girado: $1+2\times2/12=1{,}33$. O mesmo rasgo, dez vezes menos.

</details>

**4.** Uma peça de aço será refeita em alumínio com a **mesma rigidez** ao puxar. Quanto muda a área e quanto muda o peso?

<details>

<summary>Resposta 4</summary>

A área cresce $200/69=2{,}9$ vezes. O peso: $2{,}9\times2{,}70/7{,}85\approx1$. Dá na mesma, como a tabela avisou.

</details>

**Próximo:** [4.18 · Vigas e eixos: onde a perna quebra](/bracos/vigas-e-eixos/)
