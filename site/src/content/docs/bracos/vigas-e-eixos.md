---
title: "4.18 · Vigas e eixos: onde a perna quebra"
description: "Dobre uma régua deitada e depois em pé. O mesmo plástico, a mesma força, outra peça. Flexão, torção, flambagem e fadiga, com uma viga de elementos finitos em Python."
---

Pegue uma régua de plástico. Deitada, ela dobra com um dedo. Em pé, de quina, você faz força e nada. O material é o mesmo, a quantidade é a mesma, a sua mão é a mesma. O que mudou foi a **forma**.

Quase tudo em um robô é régua: o elo do braço, a perna, o suporte da câmera. E todo eixo de motor é uma régua torcida. Neste capítulo você descobre onde eles quebram, quanto cedem e como deixar a peça mais rígida **sem** gastar mais plástico.

**Antes de começar:** [tensão e deformação](/bracos/resistencia-dos-materiais/), [torque](/fisica/rotacao-e-torque/) e [integrais](/matematica/integrais/).

## O torque que mora dentro da peça

Um elo de 100 mm, preso no motor, segura 20 N na ponta. Corte o elo, na imaginação, a uma distância $x$ da base. O pedaço de fora só não cai porque o de dentro segura, e segura com um torque:

$$
M(x)=F\,(L-x)
$$

É o **momento fletor**. Na ponta ele é zero. Na base, $20\times100=2000$ N·mm. Por isso o braço quebra **perto do ombro**, e não onde você pendurou o peso.

Uma peça reta gasta plástico à toa na ponta. Mude a carga de lugar e depois afine a peça:

<cena-3d nome="onde-a-viga-quebra"></cena-3d>

Afinada do jeito certo, a peça fica com a mesma tensão em todo lugar. É o motivo de asa, galho e braço de guindaste terminarem fininhos. Com ela, $h(x)$ cai com $\sqrt{1-x/L}$ e a peça usa um terço a menos de material.

## Por que em pé é melhor

Dobre uma borracha. A parte de cima estica, a de baixo encolhe e, no meio, existe uma linha que não faz nada: a **linha neutra**. Quem está longe dela estica mais, então trabalha mais. E trabalha com uma alavanca maior.

Longe duas vezes: uma no esforço, outra na alavanca. Por isso a distância $y$ entra **ao quadrado**:

$$
I=\int y^2\,dA
$$

$I$ é o **momento de inércia de área**. Para um retângulo de largura $b$ e altura $h$:

$$
I=\int_{-h/2}^{h/2}y^2\,b\,dy=\frac{bh^3}{12}
$$

A altura entra **ao cubo**. Com $I$ na mão, saem a tensão na superfície e a descida da ponta, que se chama **flecha**:

$$
\sigma=\frac{M\,(h/2)}{I},\qquad \delta=\frac{FL^3}{3EI}
$$

**Na mão**, com o elo de PLA, 20 N e 100 mm:

| Seção | $I$ (mm⁴) | Tensão na base | Flecha |
|---|---|---|---|
| 10 × 10 | 833 | 12 MPa | 2,7 mm |
| 5 de largura × 20 de altura | 3333 | 6 MPa | 0,67 mm |
| 20 de largura × 5 de altura | 208 | 24 MPa | 10,7 mm |

As três têm 100 mm² e o mesmo peso. Entre a melhor e a pior, a flecha muda **dezesseis vezes**.

<cena-3d nome="regua-deitada-ou-em-pe"></cena-3d>

Compare com o capítulo anterior: puxada com os mesmos 20 N, essa barra esticaria 0,007 mm. Dobrada, desce 2,7. Quatrocentas vezes mais. **Na dúvida, o problema é a flexão.**

### Ponha o material longe do meio

Se quem está no meio não trabalha, tire. Um tubo quadrado de 12 mm por fora e 8 por dentro gasta 80 mm², 20% a menos que a barra de 10 × 10. E o $I$ dele é $(12^4-8^4)/12=1387$, 66% a mais.

É a ideia da viga em I, do quadro da bicicleta e do osso. E vale para a impressora: **mais paredes** ajudam muito mais do que mais preenchimento. O preenchimento mora no meio, onde quase nada acontece.

### O comprimento também é ao cubo

Dobrou o elo, a flecha fica **oito** vezes maior. Antes de engrossar uma peça, veja se dá para encurtar.

## Uma viga de elementos finitos em trinta linhas

As fórmulas servem para peças simples. E quando a peça afina, tem carga no meio, ou carrega um motor na ponta? Os programas de engenharia cortam a peça em pedacinhos e resolvem todos juntos. É o **método dos elementos finitos**, e a versão para vigas cabe aqui.

Cada ponto da viga tem duas incógnitas: quanto desce e quanto inclina. Cada pedaço é uma mola que liga quatro números. Some as molas, prenda a base e resolva $Kx=F$:

```python
import numpy as np
from scipy.linalg import eigh

def viga(L, E, densidade, b, h, n=40, massa_na_ponta=0.0, F=0.0):
    """Viga presa em x = 0. b, h em metros; h pode ser função de x. Devolve flecha (m) e frequência (Hz)."""
    a = L / n                                        # tamanho de cada pedaço
    K, M = np.zeros((2 * n + 2,) * 2), np.zeros((2 * n + 2,) * 2)
    for i in range(n):
        altura = h((i + 0.5) * a) if callable(h) else h
        EI, m = E * b * altura**3 / 12, densidade * b * altura
        s = slice(2 * i, 2 * i + 4)
        K[s, s] += EI / a**3 * np.array([[12, 6*a, -12, 6*a], [6*a, 4*a*a, -6*a, 2*a*a],
                                         [-12, -6*a, 12, -6*a], [6*a, 2*a*a, -6*a, 4*a*a]])
        M[s, s] += m * a / 420 * np.array([[156, 22*a, 54, -13*a], [22*a, 4*a*a, 13*a, -3*a*a],
                                           [54, 13*a, 156, -22*a], [-13*a, -3*a*a, -22*a, 4*a*a]])
    M[-2, -2] += massa_na_ponta
    K, M = K[2:, 2:], M[2:, 2:]                      # a base não desce nem inclina
    forca = np.zeros(2 * n)
    forca[-2] = F
    return np.linalg.solve(K, forca)[-2], np.sqrt(eigh(K, M, eigvals_only=True)[0]) / (2 * np.pi)

PLA = dict(E=3.0e9, densidade=1240)
L, b, h = 0.100, 0.010, 0.010
flecha, livre = viga(L, b=b, h=h, F=20, **PLA)
print(f"flecha: programa {1000 * flecha:.3f} mm, fórmula {1000 * 20 * L**3 / (3 * 3e9 * b * h**3 / 12):.3f} mm")
print(f"frequência da barra sozinha: {livre:.0f} Hz")
print(f"com um motor de 200 g na ponta: {viga(L, b=b, h=h, massa_na_ponta=0.2, **PLA)[1]:.0f} Hz")

afinada = lambda x: h * max(np.sqrt(1 - x / L), 0.2)
flecha, livre = viga(L, b=b, h=afinada, F=20, **PLA)
print(f"afinada na ponta: flecha {1000 * flecha:.2f} mm, frequência {livre:.0f} Hz")
```

```text
flecha: programa 2.667 mm, fórmula 2.667 mm
frequência da barra sozinha: 251 Hz
com um motor de 200 g na ponta: 31 Hz
afinada na ponta: flecha 5.32 mm, frequência 324 Hz
```

O programa bate com a fórmula, e ainda responde o que ela não sabia.

Olhe a terceira linha. Com um motor na ponta, o elo balança a 30 vezes por segundo. É uma mola com uma massa, e o seu motor pode acordar essa mola. Guarde esse número: na Parte 5, o capítulo de [Fourier](/controle/fourier/) mostra como achar essa frequência em um giroscópio, e o de filtros mostra o que fazer com ela.

A afinada desce mais. Ela é igualmente **forte** e menos **rígida**. Forte e rígido, outra vez, são perguntas diferentes.

## Eixo: a peça que torce

Torça um pano molhado. As fibras viram hélices. Em um eixo é igual, só que você não vê:

<cena-3d nome="eixo-que-torce"></cena-3d>

A borda anda mais, o centro não anda. A história se repete: quem está longe do centro trabalha mais e com alavanca maior. Para um eixo redondo de diâmetro $d$:

$$
\tau_{\max}=\frac{16\,T}{\pi d^3},\qquad \theta=\frac{T\,L}{G\,J},\qquad J=\frac{\pi d^4}{32}
$$

$T$ é o torque, $\tau_{\max}$ é a tensão de cisalhamento na superfície, e $G$ é a teimosia do material em não torcer, perto de 79 000 MPa no aço.

**Na mão.** Eixo de aço de 5 mm, 100 mm de comprimento, 2 N·m, que são 2000 N·mm. Tensão: $16\times2000/(\pi\times125)=81$ MPa. Giro: $J=61{,}4$ mm⁴ e $\theta=2000\times100/(79000\times61{,}4)=0{,}041$ rad, ou 2,4°.

Dois graus e meio de erro que o encoder do motor **não vê**. E com 8 mm, em vez de 5? $J$ cresce $(8/5)^4=6{,}6$ vezes, e o giro cai para 0,36°.

## Flambagem: a perna que foge de lado

Aperte a régua de ponta a ponta, entre as mãos. Ela não esmaga. De repente, foge para o lado. É a **flambagem**, e ela tem hora marcada:

$$
P_{\text{crít}}=\frac{\pi^2EI}{(c\,L)^2}
$$

Com as pontas livres para girar, $c=1$. Com as duas pontas presas, $c=0{,}5$, e a carga fica quatro vezes maior.

**Na mão.** Uma haste de PLA de 3 × 15 mm, com 150 mm. Ela foge pelo lado **fino**, então $I=15\times3^3/12=33{,}75$ mm⁴:

$$
P=\frac{\pi^2\times3000\times33{,}75}{150^2}=44\text{ N}
$$

Só pela conta $F/A$, ela aguentaria $50\times45=2250$ N. Erramos por **cinquenta vezes**.

<cena-3d nome="regua-que-flamba"></cena-3d>

Repare que a resistência do material nem aparece na fórmula. Aparece $E$. Um plástico mais "forte" com o mesmo $E$ flamba na mesma hora. Quem resolve é encurtar, engrossar o lado fino ou ligar a haste em outra no meio do caminho.

## Fadiga: mil vezes tudo bem

Entorte um clipe uma vez: nada. Entorte vinte: quebrou. Uma trinca minúscula nasce, em um furo ou em um risco, e cresce um pouquinho por ciclo.

O caso clássico no robô é o **eixo da roda**. O peso empurra sempre para baixo, mas o eixo gira. A fibra que estava em cima, esticada, meia volta depois está embaixo, comprimida. Cada volta é um ciclo inteiro.

Quanto menor a tensão, mais ciclos. Para um aço que rompe a 400 MPa, uma estimativa comum de livro é 360 MPa para mil ciclos e 200 para um milhão, com uma reta entre os dois em escala logarítmica:

```python
import numpy as np

inclinacao = np.log10(360 / 200) / 3                 # queda por década, entre mil e um milhão de ciclos

def ciclos(tensao):
    return np.inf if tensao <= 200 else 1e3 * (360 / tensao) ** (1 / inclinacao)

voltas_por_hora = 300 * 60                           # roda a 300 rpm
for tensao in (350, 300, 250, 210, 190):
    n = ciclos(tensao)
    vida = "não quebra, nesta estimativa" if np.isinf(n) else f"{n:10.0f} voltas   {n / voltas_por_hora:6.1f} h"
    print(f"{tensao} MPa   {vida}")
```

```text
350 MPa         1392 voltas      0.1 h
300 MPa         8522 voltas      0.5 h
250 MPa        72627 voltas      4.0 h
210 MPa       563612 voltas     31.3 h
190 MPa   não quebra, nesta estimativa
```

Com 250 MPa, que o aço "aguenta", o eixo dura **quatro horas**. Baixe para 200, vinte por cento a menos, e a estimativa diz que ele não quebra mais. E isso é para uma amostra polida: um eixo de verdade, com rasgo e ferrugem, aguenta bem menos.

O alumínio não tem esse degrau: com ciclos suficientes, ele acaba quebrando. E o plástico impresso já nasce com milhares de trinquinhas, uma em cada emenda de camada.

## Um roteiro para a sua peça

1. **Desenhe as forças**, com o tranco incluído. O [Jacobiano transposto](/bracos/forca-nas-juntas/) faz o caminho até as juntas.
2. **Ache o pior corte.** Em geral é na base, ou em um furo perto dela.
3. **Calcule a flexão primeiro.** Depois torção, furo e parafusos.
4. **Alguma haste comprida e fina é apertada?** Flambagem.
5. **Confira a flecha, não só a quebra.** Um braço que não quebra e desce 5 mm também não serve.
6. **Repete muito?** Fadiga.
7. **Mude a forma antes do material:** mais curto, mais alto, oco, cantos redondos.
8. **Imprima e pendure peso**, até quebrar uma. É a única conta que inclui a sua impressora.

## Onde isso falha

- **Peça curta e grossa.** As fórmulas de viga pedem um comprimento de umas dez vezes a altura. Abaixo disso, a flecha real é maior.
- **Entortou muito.** Aqui a flecha é pequena. Se a ponta desce um décimo do comprimento, desconfie.
- **A base cede.** Na conta, ela é uma rocha. Na vida, são dois parafusos no plástico, e muitas vezes é ali que mora a folga.
- **Tubo de parede fina** amassa antes de dobrar, como uma latinha.
- **Perfil aberto não gosta de torção.** Um canudo com um corte de ponta a ponta torce com nada. Feche a caixa.

## Treino rápido

**1.** Uma viga presa, de 200 mm, segura 10 N na ponta. Qual é o momento na base? E no meio?

<details>

<summary>Resposta 1</summary>

2000 N·mm na base e 1000 no meio.

</details>

**2.** Você dobra a altura da seção. O que acontece com a flecha e com a tensão?

<details>

<summary>Resposta 2</summary>

A flecha cai 8 vezes. A tensão cai 4: o $I$ cresce 8, e a distância até a borda cresce 2.

</details>

**3.** E se você dobra a largura?

<details>

<summary>Resposta 3</summary>

As duas caem pela metade.

</details>

**4.** Um eixo passa de 4 para 6 mm. Quanto cai a tensão de torção?

<details>

<summary>Resposta 4</summary>

$(6/4)^3=3{,}4$ vezes.

</details>

**5.** Uma haste flamba com 40 N. Com metade do comprimento, com quanto flamba?

<details>

<summary>Resposta 5</summary>

160 N.

</details>

## Exercícios

**1.** Um elo de PLA de 150 mm segura 15 N, com seção de 6 mm de largura. Qual altura dá fator de segurança 4? Quanto desce a ponta?

<details>

<summary>Resposta 1</summary>

Tensão permitida: 12,5 MPa. $M=2250$ N·mm. Como $\sigma=6M/(bh^2)$, $h=\sqrt{6\times2250/(6\times12{,}5)}=13{,}4$ mm. Use 14: $I=1372$ mm⁴ e $\delta=15\times150^3/(3\times3000\times1372)=4{,}1$ mm. Não quebra, mas desce bastante. Provavelmente é a flecha que vai mandar.

</details>

**2.** Com a flecha limitada a 1 mm, qual altura o elo do exercício 1 precisa ter?

<details>

<summary>Resposta 2</summary>

$I=15\times150^3/(3\times3000\times1)=5625$ mm⁴. $h=\sqrt[3]{12\times5625/6}=22{,}4$ mm.

</details>

**3.** No programa da viga, dobre a massa na ponta. A frequência cai pela metade?

<details>

<summary>Resposta 3</summary>

Não. Cai por $\sqrt2$, para perto de 22 Hz. A frequência vai com a raiz de $k/m$.

</details>

**4.** Um tubo de alumínio de 10 mm por fora e 8 por dentro substitui um eixo maciço de 8 mm, do mesmo material. Compare $J$ e o peso.

<details>

<summary>Resposta 4</summary>

$J$ vai com $d^4$: $10^4-8^4=5904$, contra $8^4=4096$. São 44% a mais. O peso vai com $d^2$: $100-64=36$, contra 64. São 44% a menos.

</details>

**Próximo:** [4.19 · Projeto · Manipulador de seis juntas](/bracos/projeto-manipulador/)
