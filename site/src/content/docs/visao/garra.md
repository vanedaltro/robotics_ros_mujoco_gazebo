---
title: "11.7 · A garra: segurar sem derrubar"
description: "O braço chegou no copo, a garra fechou e o copo subiu. Aí alguém começou a encher de água, e ele foi parar no chão. Era só apertar mais?"
---

O braço chegou no copo, a garra fechou e o copo subiu. Aí alguém começou a encher de água, e ele foi parar no chão. Era só apertar mais?

Aperte mais e o copo de plástico amassa. Segurar é achar um lugar entre "cai" e "esmaga", e esse lugar muda enquanto você segura. Neste capítulo você calcula o aperto certo, escolhe **onde** pegar uma peça torta, descobre que a melhor pega do papel não é a melhor da bancada e dá à garra um reflexo parecido com o seu.

**Antes de começar:** [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/), torque, de [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/), [Estatística](/matematica/estatistica/) e o [controle visual](/visao/controle-visual/), que leva a garra até a peça.

## Quanto apertar?

Dois dedos apertam o copo pelos lados, cada um com uma força $N$. Quem segura o peso não é o aperto. É o **atrito**, que aponta para cima e tem limite: cada dedo dá no máximo $\mu N$. São dois dedos, então

$$
2\mu N\ge mg\quad\Longrightarrow\quad N\ge\frac{mg}{2\mu}
$$

**Na mão.** Copo de 300 g, atrito 0,5: $N\ge0{,}3\times9{,}81/(2\times0{,}5)=2{,}9$ N por dedo.

E se o braço subir acelerando? O copo "pesa" mais. Troque $g$ por $g+a$:

```python
G = 9.81

def aperto_minimo(massa, atrito, subida=0.0):
    """Força de cada dedo, em newtons, para dois dedos opostos segurarem sem escorregar."""
    return massa * (G + subida) / (2 * atrito)

for nome, atrito in (("borracha em plástico seco", 0.8), ("plástico em plástico", 0.35), ("plástico molhado", 0.15)):
    parado, subindo = aperto_minimo(0.3, atrito), aperto_minimo(0.3, atrito, 5.0)
    print(f"{nome:26} atrito {atrito:.2f}   parado {parado:4.1f} N   subindo a 5 m/s² {subindo:4.1f} N")
```

```text
borracha em plástico seco  atrito 0.80   parado  1.8 N   subindo a 5 m/s²  2.8 N
plástico em plástico       atrito 0.35   parado  4.2 N   subindo a 5 m/s²  6.3 N
plástico molhado           atrito 0.15   parado  9.8 N   subindo a 5 m/s² 14.8 N
```

O atrito manda na conta. Do seco ao molhado, o aperto necessário cresce mais de cinco vezes, e a sua câmera dificilmente vai saber qual dos dois é. Borracha na ponta do dedo costuma valer mais que motor mais forte.

(Os valores de atrito são só exemplos. Meça os seus: incline a superfície até a peça escorregar. A tangente do ângulo é o $\mu$.)

## O cone que decide

No copo, os dedos empurram de frente. E se a face da peça estiver inclinada?

A força do dedo tem uma parte que aperta, na direção da normal, e outra que arrasta, ao longo da face. O dedo só não escorrega se a parte que arrasta for menor que $\mu$ vezes a que aperta. Em ângulo: a força precisa ficar a menos de $\arctan\mu$ da normal. Desenhe todas as direções permitidas e você tem o **cone de atrito**. Com $\mu=0{,}5$, ele abre 27° para cada lado.

Com dois dedos fechando um contra o outro, a força anda pela linha que liga os dois contatos. Daí sai uma regra curta:

> A pega aguenta se a **linha entre os dois dedos** couber dentro dos dois cones.

Isso se chama pega **antipodal**. Duas faces paralelas, perfeito. Uma quina ou uma cunha, a peça espirra para fora como sabonete.

## Pegar longe do centro faz a peça girar

Pegue um martelo pela ponta do cabo com dois dedos. Ele não cai: ele **gira**. O peso age no centro de massa, a uma distância $d$ da linha dos dedos, e faz um torque $mg\,d$.

Um dedo pontudo não segura torque nenhum em torno dessa linha. Um dedo de borracha, que encosta em uma área, segura um pouco. Para um contato redondo de raio $r$ com pressão uniforme, cada dedo segura até $\tfrac23\mu Nr$.

**Na mão.** $\mu=0{,}5$, $N=10$ N, $r=8$ mm: cada dedo dá $26{,}7$ N·mm, e os dois, 53. Uma peça de 300 g pesa 2,94 N. Então a linha dos dedos pode passar a no máximo $53/2{,}94\approx18$ mm do centro de massa.

## Onde pegar esta peça?

Junte tudo em um programa. A peça é um L de 300 g deitado na mesa, e a garra desce por cima. Cada pega tem dois números: a direção em que os dedos fecham e a distância até o centro de massa. Ela vale se

1. os dedos encontram a peça, e ela cabe na abertura;
2. a linha está dentro dos dois cones;
3. o peso não vence a borracha e gira a peça.

Salve como `pega.py`:

```python
import numpy as np

PECA = np.array([[0, 0], [80, 0], [80, 25], [25, 25], [25, 70], [0, 70]], float)     # um L, em mm
ABERTURA = 60                                # a garra abre 60 mm
ATRITO, FORCA, RAIO, PESO = 0.5, 10.0, 8.0, 0.3 * 9.81   # força por dedo em N; raio da borracha em mm

def centro_de_massa(p):
    x, y = p.T
    x2, y2 = np.roll(p, -1, axis=0).T
    cruz = x * y2 - x2 * y
    return np.array([np.sum((x + x2) * cruz), np.sum((y + y2) * cruz)]) / (3 * np.sum(cruz))

CENTRO = centro_de_massa(PECA)

def contatos(angulo, desvio):
    """Onde os dois dedos tocam: a linha da garra passa a `desvio` mm do centro de massa."""
    d = np.array([np.cos(angulo), np.sin(angulo)])
    lado = np.array([-d[1], d[0]])
    achados = []
    for a, b in zip(PECA, np.roll(PECA, -1, axis=0)):
        fa, fb = (a - CENTRO) @ lado - desvio, (b - CENTRO) @ lado - desvio
        if fa * fb < 0:                      # a aresta cruza a linha da garra
            ponto = a + (b - a) * fa / (fa - fb)
            aresta = (b - a) / np.linalg.norm(b - a)
            achados.append(((ponto - CENTRO) @ d, np.array([-aresta[1], aresta[0]])))   # posição e normal para dentro
    achados.sort(key=lambda c: c[0])
    return d, achados

def segura(angulo, desvio):
    d, achados = contatos(angulo, desvio)
    if len(achados) < 2:
        return False                         # fechou no ar
    (inicio, n1), (fim, n2) = achados[0], achados[-1]
    cone = np.cos(np.arctan(ATRITO))
    gira = PESO * abs(desvio) > 2 * (2 / 3) * ATRITO * FORCA * RAIO
    return fim - inicio < ABERTURA and d @ n1 > cone and -d @ n2 > cone and not gira

def chance(angulo, desvio, rng, voltas=2000):
    """Fração de sucesso quando a visão erra 3 mm e 3° (desvio-padrão)."""
    return np.mean([segura(angulo + e, desvio + s) for e, s in zip(rng.normal(0, np.radians(3), voltas), rng.normal(0, 3, voltas))])
```

A função `chance` faz a pergunta de quem trabalha com robô de verdade: e se a visão errar um pouco? Ela sorteia erros de 3 mm e 3° e conta quantas vezes a pega ainda funciona.

```python
import numpy as np
from pega import CENTRO, chance, segura

print("centro de massa:", CENTRO.round(1), "mm")
opcoes = [(g, s) for g in range(0, 180, 5) for s in range(-40, 41, 2) if segura(np.radians(g), s)]
print("pegas que funcionam no papel:", len(opcoes), "de", 36 * 41)

rng = np.random.default_rng(0)
notas = {(g, s): chance(np.radians(g), s, rng, 300) for g, s in opcoes}
melhor = max(notas, key=notas.get)
for nome, (g, s) in (("bem no centro de massa", (90, 0)), ("a mais robusta", melhor)):
    print(f"{nome:23} ângulo {g:3}°, a {s:3} mm do centro: sucesso em {chance(np.radians(g), s, rng):.1%}")
```

```text
centro de massa: [30.1 25.1] mm
pegas que funcionam no papel: 172 de 1476
bem no centro de massa  ângulo  90°, a   0 mm do centro: sucesso em 89.6%
a mais robusta          ângulo   5°, a  10 mm do centro: sucesso em 99.4%
```

Olhe só. Passar bem pelo centro de massa parece a escolha óbvia: não há torque nenhum. No papel, é nota dez. Na bancada, falha uma vez em dez.

O motivo está no desenho. O centro de massa do L cai quase em cima do canto de dentro. Um errinho para a esquerda e o dedo encontra a parte alta da peça, larga demais para a garra. A outra pega aceita um pouco de torque em troca de folga para todos os lados.

<cena-3d nome="onde-pegar"></cena-3d>

Repare em um cuidado do programa. A melhor pega foi escolhida com 300 sorteios, e a nota final veio de 2.000 sorteios **novos**. Quem vence um concurso com sorteio teve um pouco de sorte, e a nota do concurso exagera. É a armadilha das vinte ideias, do capítulo de estatística.

## Um reflexo para a garra

Voltando ao copo que enche. Ele começa com 50 g e termina com 350 g. O programa não sabe o atrito nem quanta água vem. O que fazer?

O que você faz: segura leve e, quando sente escorregar, aperta um pouco mais. Muitas garras têm como sentir isso, com um sensor de toque na borracha ou uma câmera olhando para o dedo. A regra cabe em uma linha: **escorregou, soma 0,4 N**.

```python
G, H = 9.81, 0.001                           # simulação a cada 1 ms
AMASSA = 6.0                                 # o copo de plástico amassa com 6 N por dedo

def encher(atrito, forca, reflexo=False):
    """Segura um copo que recebe água por 6 s. Devolve o resultado, a força final e quanto escorregou."""
    v = y = 0.0
    for k in range(8000):
        massa = 0.05 + 0.05 * min(6.0, k * H)                        # 50 g por segundo
        if v == 0 and massa * G <= 2 * atrito * forca:
            continue                         # preso: o atrito segura o peso
        v += H * (G - 2 * 0.8 * atrito * forca / massa)              # deslizando, o atrito cai 20%
        v = max(v, 0.0)
        y += H * v
        if reflexo and k % 10 == 0 and v > 0.002:                    # sensor de escorregamento, a 100 Hz
            forca += 0.4
        if forca > AMASSA:
            return "amassou", forca, 1000 * y
        if y > 0.04:
            return "caiu", forca, 1000 * y
    return "segurou", forca, 1000 * y

for atrito in (0.7, 0.45, 0.32, 0.2):
    print(f"atrito {atrito:.2f}")
    for nome, forca, reflexo in (("3 N fixos", 3.0, False), ("com reflexo, partindo de 1 N", 1.0, True)):
        fim, forca, y = encher(atrito, forca, reflexo)
        print(f"  {nome:29} {fim:8} força {forca:.1f} N   escorregou {y:4.1f} mm")
```

```text
atrito 0.70
  3 N fixos                     segurou  força 3.0 N   escorregou  0.0 mm
  com reflexo, partindo de 1 N  segurou  força 3.4 N   escorregou  0.9 mm
atrito 0.45
  3 N fixos                     caiu     força 3.0 N   escorregou 40.1 mm
  com reflexo, partindo de 1 N  segurou  força 4.6 N   escorregou  1.1 mm
atrito 0.32
  3 N fixos                     caiu     força 3.0 N   escorregou 40.4 mm
  com reflexo, partindo de 1 N  amassou  força 6.2 N   escorregou  1.9 mm
atrito 0.20
  3 N fixos                     caiu     força 3.0 N   escorregou 40.0 mm
  com reflexo, partindo de 1 N  amassou  força 6.2 N   escorregou  1.9 mm
```

Com atrito de 0,45, a força fixa derruba o copo. O reflexo salva, e o preço foi escorregar 1 mm. Com 0,70, ele terminou com 3,4 N, bem longe dos 6 N que amassam.

Agora olhe o caso de 0,32. A conta diz que 5,4 N bastariam para o copo cheio, abaixo do limite. Mesmo assim o reflexo amassou o copo. Por quê? Porque atrito **deslizando** é menor que atrito parado, aqui 20% menor. Depois que começa a escorregar, parar custa mais do que teria custado não deixar começar. Quem sabe que vem água aperta antes. Reflexo não substitui previsão.

E com 0,20 não há saída: seriam precisos 8,6 N, e o copo amassa com 6. Nenhum controle resolve isso. Mude a pega: apoie por baixo, abrace o copo com mais dedos, seque a mão.

<cena-3d nome="segurar-o-copo"></cena-3d>

## Ordem de uma pega que dá certo

1. **Chegue por cima, aberto e devagar**, com a visão corrigindo.
2. **Feche até tocar.** O motor da garra para de andar e a corrente sobe: tocou. Os dois dedos tocaram? Se só um tocou, você está empurrando a peça.
3. **Aperte** com a conta do começo do capítulo e uma folga de 1,5 a 2 vezes.
4. **Suba 1 cm e confira.** A peça veio? Os dedos ainda estão abertos? Se fecharam até o fim, não há nada entre eles.
5. **Só então vá embora**, com aceleração limitada.

O passo 4 custa meio segundo e evita que o robô passe a tarde entregando nada.

Deixe também alguma parte **mole** no caminho: uma mola no punho, borracha no dedo ou um controle que cede quando sente força. Com tudo rígido, 1 mm de erro na altura da mesa vira uma pancada.

## Onde isso falha

- **Peso e atrito desconhecidos.** O robô não sabe quanto a peça pesa até levantar. Meça na subida de 1 cm, pelo torque das juntas, e refaça a conta.
- **Peça mole ou frágil.** Pano, tomate e saco plástico não cabem em "dois contatos em um corpo rígido".
- **Peças amontoadas.** A garra precisa de espaço para os próprios dedos, e o programa não olhou os vizinhos.
- **Erro que não é sorteio.** Simulamos erros que variam em torno de zero. Se a câmera está sempre 5 mm para a direita, a pega robusta também falha. Meça o erro da sua bancada.
- **Força que não é a que você pediu.** Atrito na engrenagem da garra come parte do aperto. Confira com uma balança de cozinha entre os dedos.

E, às vezes, a melhor garra não tem dedos. Uma ventosa pega caixa lisa por cima sem pensar em nada disto.

## Experimento

Em `pega.py`, troque a abertura de 60 para 75 mm. Preveja: a pega que passa no centro de massa melhora? Confira. Depois dobre o erro da visão e veja se a pega vencedora continua sendo a mesma.

<details>

<summary>O que aconteceu aqui</summary>

Melhora muito: de 89,6% para 98,6%. A garra pega a parte fina do L, a 5 mm da parte alta. Se a visão erra para aquele lado, ela encontra 70 mm de peça. Em 60 mm isso não cabe; em 75, cabe.

Com o erro da visão dobrado, e a garra de volta aos 60 mm, a vencedora muda. A antiga, a 5°, cai de 99,4% para 83%. A melhor passa a ser perto de 80°, com 94%. A pega ideal depende de quanto você enxerga.

</details>

## Treino rápido

1. Peça de 500 g, atrito 0,5. Aperto mínimo por dedo?
2. A mesma peça, com o braço subindo a 2 m/s²
3. Atrito 1. Quantos graus o cone abre para cada lado?
4. Uma peça começa a escorregar na rampa com 30°. Qual o atrito?
5. Dobrar o aperto dobra o torque que a borracha segura?
6. A garra fechou até o fim depois de subir. O que aconteceu?

<details>
<summary>Respostas do treino</summary>

1. $0{,}5\times9{,}81/1=4{,}9$ N
2. $0{,}5\times11{,}81/1=5{,}9$ N
3. 45°
4. $\tan30°\approx0{,}58$
5. Sim, nesse modelo: $\tfrac23\mu Nr$ é proporcional a $N$
6. Não há nada entre os dedos: a peça ficou ou caiu

</details>

## Exercícios

**1.** Os dedos fecham na horizontal sobre uma cunha. Cada face dela está inclinada 20° em relação à vertical. Qual o atrito mínimo para ela não espirrar?

<details>
<summary>Resposta 1</summary>

A normal de cada face está a 20° da linha dos dedos. Para caber no cone, $\arctan\mu\ge20°$, ou $\mu\ge\tan20°\approx0{,}36$. Apertar mais não ajuda: a parte que arrasta cresce junto.

</details>

**2.** Deduza o $\tfrac23\mu Nr$ do dedo redondo.

<details>
<summary>Resposta 2</summary>

A pressão é $N/(\pi r^2)$. Um anel de raio $s$ e largura $ds$ tem área $2\pi s\,ds$, dá um atrito $\mu\,\dfrac{N}{\pi r^2}\,2\pi s\,ds$ e um torque $s$ vezes isso. Somando: $\dfrac{2\mu N}{r^2}\displaystyle\int_0^r s^2\,ds=\dfrac{2\mu N}{r^2}\cdot\dfrac{r^3}{3}=\tfrac23\mu Nr$.

</details>

**3.** O copo cheio tem 350 g, o atrito é 0,32, e deslizando ele cai 20%. Quanto aperto evita o escorregamento? E quanto é preciso para frear depois que ele começou?

<details>
<summary>Resposta 3</summary>

Para evitar: $0{,}35\times9{,}81/(2\times0{,}32)=5{,}4$ N. Para frear, a força tem que passar de $5{,}4/0{,}8=6{,}7$ N, acima dos 6 N que amassam. Com menos água, os dois números são menores, mas a razão entre eles é a mesma.

</details>

**4.** Uma pega funcionou em 28 de 30 tentativas, e outra, em 25 de 30. A primeira é melhor?

<details>
<summary>Resposta 4</summary>

Não dá para afirmar. São 2 falhas contra 5. Embaralhando as etiquetas, uma diferença assim aparece por sorte em cerca de 40% das vezes. Faça mais ensaios, com as mesmas posições de peça para as duas pegas.

</details>

**5.** A força da garra é a mesma, e você troca o dedo de borracha de 8 mm de raio por um de 12 mm. O que muda no limite de deslizar e no de girar?

<details>
<summary>Resposta 5</summary>

O de deslizar, $2\mu N$, não muda: a área não entra. O de girar cresce 1,5 vez, e a linha dos dedos pode passar a 27 mm do centro de massa em vez de 18. Em troca, o dedo maior precisa de mais espaço em volta da peça.

</details>

**Próximo:** [11.8 · Projeto: o braço que vê, pega e guarda](/visao/projeto-braco-que-ve/)
