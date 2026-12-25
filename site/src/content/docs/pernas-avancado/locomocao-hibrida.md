---
title: "P4 · Troca de apoio, salto e degraus"
description: "Fique em pé e levante o pé esquerdo. Antes de ele sair do chão, seu corpo inteiro foi para a direita. Você nem reparou. Agora tente levantar o pé sem se inclinar: o…"
---

No capítulo anterior você levantou um pé e viu o corpo escorregar para o outro lado. Agora tente levantar o pé **sem** se inclinar: o tombo começa na hora.

Um robô de duas pernas com rodas tem o mesmo problema. **O que ele ainda pode pedir ao chão quando uma das rodas sobe?** E quanto tempo tem antes de cair?

**Antes de começar:** [10.3 · Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/), que constrói o robô e o LQR usados aqui; [P3 · Corpo inteiro e troca de apoio](/pernas-avancado/troca-de-apoio/); e [4.12 · Vínculos, reações e forças de contato](/bracos/vinculos/).

## O chão empurra, mas não puxa

O robô tem 10 kg e as rodas ficam a $b=0{,}25$ m do centro, uma de cada lado. Chame de $N_E$ e $N_D$ as forças do chão na esquerda e na direita, em newtons. Juntas, elas dão a força total $F$ e o momento de rolagem $M_x$, em N·m:

$$
F=N_E+N_D,\qquad M_x=b(N_E-N_D)
$$

Some e subtraia as duas equações:

$$
N_E=\frac{F+M_x/b}{2},\qquad N_D=\frac{F-M_x/b}{2}
$$

**Na mão:** parado, $F=98{,}1$ N. Se o controle pedir 30 N·m, a diferença entre os lados é $30/0{,}25=120$ N. Dá 109,05 N na esquerda e −10,95 N na direita. O sinal negativo quer dizer "chão, me segure". E o chão não segura ninguém.

```python
import numpy as np

G = 9.81
MEIA_BITOLA = 0.25  # m

def reacoes(forca_total, momento):
    esquerda = (forca_total + momento / MEIA_BITOLA) / 2
    direita = (forca_total - momento / MEIA_BITOLA) / 2
    return esquerda, direita

peso = 10 * G
for momento in (0, 15, 24.525, 30):
    esquerda, direita = reacoes(peso, momento)
    veredito = "ok" if min(esquerda, direita) >= 0 else "impossível: o chão teria de puxar"
    print(f"{momento:6.1f} N m   esquerda {esquerda:7.2f} N   direita {direita:7.2f} N   {veredito}")
```

```text
   0.0 N m   esquerda   49.05 N   direita   49.05 N   ok
  15.0 N m   esquerda   79.05 N   direita   19.05 N   ok
  24.5 N m   esquerda   98.10 N   direita    0.00 N   ok
  30.0 N m   esquerda  109.05 N   direita  -10.95 N   impossível: o chão teria de puxar
```

O limite é $|M_x|\le bF$. No limite exato, uma roda já não carrega nada. Com ela no ar, $M_x$ e $F$ ficam amarrados: você perdeu uma escolha.

## Quanto tempo dá para ficar numa roda só?

Com o centro de massa no meio, o peso tem um braço de 0,25 m em relação à roda que ficou. O robô começa a tombar para o lado da perna levantada. Trate-o como um bloco rígido girando em torno do contato:

```python
MASSA, ALTURA, INERCIA = 10, 0.5, 0.3     # kg, m, kg m² (valores ilustrativos)
inercia_no_apoio = INERCIA + MASSA * (MEIA_BITOLA**2 + ALTURA**2)

angulo, taxa, t, h = 0.0, 0.0, 0.0, 0.001
proximo = 0.025
while angulo < 0.4:
    braco = MEIA_BITOLA * np.cos(angulo) + ALTURA * np.sin(angulo)
    taxa += h * MASSA * G * braco / inercia_no_apoio
    angulo += h * taxa
    t += h
    if angulo >= proximo:
        print(f"{1000 * t:4.0f} ms   inclinou {np.degrees(angulo):5.1f} graus")
        proximo *= 4
```

```text
  83 ms   inclinou   1.4 graus
 164 ms   inclinou   5.7 graus
 316 ms   inclinou  23.0 graus
```

Em um décimo de segundo, quase nada. Em um terço, desastre. (A conta finge que a perna erguida encolhe o quanto for preciso. Com 7,5 cm de folga e 0,5 m entre as rodas, a roda erguida bate no chão com uns 8,6°, pouco depois de 200 ms.) Por isso o ensaio a seguir levanta cada roda por dezenas de milissegundos e volta. Para **morar** em uma roda, seria preciso levar o centro de massa para cima dela, como você fez com o pé.

## Um robô, várias equações

No chão com duas rodas, com uma, ou no ar, a física é a mesma, mas a lista de contatos muda. Junte todas as velocidades num vetor $v$. Cada contato que não escorrega acrescenta uma linha $Jv=0$ e uma força desconhecida $\lambda$:

$$
\begin{bmatrix}M&-J^\top\\J&0\end{bmatrix}\begin{bmatrix}\dot v\\\lambda\end{bmatrix}=\begin{bmatrix}Bu-h\\-\dot Jv\end{bmatrix}
$$

$M$ é a matriz de massa, $h$ reúne peso e termos de velocidade, e $Bu$ são os motores. Levantou uma roda? Tire as linhas dela de $J$. Está no ar? Não sobra nenhuma. Cuidado com um detalhe: quem fica parado é o **ponto de contato**, e não o centro da roda. Fixar o centro impediria o robô de andar.

Sistema contínuo com trocas de equação tem nome: **sistema híbrido**. As trocas ficam por conta de uma máquina de estados.

```mermaid
stateDiagram-v2
    [*] --> Duas
    Duas --> Aliviar: chegou a hora
    Aliviar --> Suspensa: roda abaixo de 1 N ou 60 ms
    Suspensa --> Retorno: 45 ms ou rolagem acima de 0,025 rad
    Retorno --> Duas: as duas acima de 5 N
```

| Fase | Perna que sobe | Perna de apoio | Sai quando |
|---|---:|---:|---|
| Duas rodas | controle normal | controle normal | 1 s (esquerda) e 2 s (direita) |
| Aliviar | −85 N | +55 N | normal abaixo de 1 N, ou 60 ms |
| Suspensa | −85 N | +55 N | 45 ms, ou rolagem acima de 0,025 rad |
| Retorno | 0 N | 25 N | as duas normais acima de 5 N |

Os limites de contato são diferentes na saída (1 N) e na volta (5 N). Essa folga se chama **histerese** e evita que o supervisor pisque entre fases por causa de ruído.

Fora da troca, as duas pernas cuidam da altura $z$ e da rolagem $\varphi$:

$$
u_c=39{,}24+500(z_d-z)-60\dot z,\qquad u_\Delta=-180\varphi-16p,\qquad u_{E,D}=u_c\pm u_\Delta
$$

39,24 N é metade do peso do tronco de 8 kg, e $p$ é a taxa de rolagem. As rodas seguem com o LQR do avanço, limitado a ±3 N·m. E vale uma regra de segurança: **roda com menos de 1 N recebe torque zero**. Roda no ar não tem chão para segurá-la, e qualquer torque só a acelera. Nestes ensaios a regra quase não trabalha: o torque nunca passou de 0,2 N·m, e sem ela a troca sai igual. Com o robô acelerando forte, a roda dispararia e pousaria patinando.

![Robô de pernas telescópicas com uma roda levantada e barras de reação do piso](/midia/t71.png)

*Olhe as barras: a carga de uma roda some e a outra assume. O tempo está desacelerado. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: a troca de apoio](/midia/t71.mp4)

![Reações do piso nas duas rodas durante as trocas de apoio](/midia/p71.png)

*Esquerda em verde, direita em dourado. As linhas tracejadas marcam os dois pedidos de retirada, em 1 s e 2 s. Repare nos picos perto de 230 N na volta: o chão cobra o pouso.*

[Vídeo 2D: as reações do piso](/midia/p71.mp4)

No MuJoCo, o tempo somado com uma roda descarregada foi de 161 ms, e a rolagem máxima, 1,92°. A conta do bloco rígido já avisava que caberia.

:::note

**Um erro de verdade.** Na primeira versão, a troca de lado usada para levantar a roda direita continuava valendo depois do pouso. A correção de rolagem passou a empurrar para o lado errado e reforçava o tombo. Ao sair de uma fase, desfaça o que só valia nela. Refiz o erro para medir: a rolagem, que ficava em 1,92°, passa de 20°, com o robô pulando de uma roda para a outra.

:::

## Saltar

Para pular, estique as pernas depressa. A elevação do centro de massa é definida **antes** de sair do chão. No ar, mexer as pernas muda a pose, mas não a trajetória do centro de massa.

$$
m(v_z^+-v_z^-)=\int_{t_0}^{t_1}(N_E+N_D-mg)\,dt
$$

No ensaio, cada perna empurra com 165 N, 330 N no total, por 4 cm de curso ou 90 ms. O tronco tem 8 kg; pernas e rodas, 2 kg. Primeiro a conta ideal:

```python
TRONCO, RODAS = 8.0, 2.0        # kg
CURSO = 0.04                    # m de extensão das pernas

for empurrao in (150, 330):
    aceleracao = empurrao / TRONCO - G
    v_tronco = np.sqrt(2 * aceleracao * CURSO)
    v_centro = TRONCO * v_tronco / (TRONCO + RODAS)      # as rodas ainda estavam paradas
    print(f"{empurrao} N   tronco sai a {v_tronco:.2f} m/s   centro de massa a {v_centro:.2f} m/s   "
          f"voo de {2000 * v_centro / G:.0f} ms")
```

```text
150 N   tronco sai a 0.85 m/s   centro de massa a 0.68 m/s   voo de 138 ms
330 N   tronco sai a 1.59 m/s   centro de massa a 1.27 m/s   voo de 259 ms
```

O MuJoCo mediu 209 ms, menos que os 259 da conta. O modelo de papel não tem contato elástico nem perdas nas juntas, e supõe que as rodas só começam a subir no fim do curso. Use-o para saber a ordem de grandeza.

![Robô com as duas rodas fora do piso durante o salto](/midia/t77-p3xiq.png)

*Procure a folga entre as duas rodas e o piso. Ela chegou a cerca de 7,5 cm. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: impulsão e retorno](/midia/t77.mp4)

Na volta, a velocidade para baixo tem de sumir. Se o contato fosse rígido e sem quique, o impulso $\Lambda$, em N·s, sairia de:

$$
M(v^+-v^-)=J_n^\top\Lambda,\qquad \Lambda=-(J_nM^{-1}J_n^\top)^{-1}J_nv^-
$$

$J_n$ guarda só as linhas verticais dos contatos, que precisam ser independentes. O simulador espalha esse impulso no tempo: o pico foi de 238 N por roda, quase cinco vezes a carga parada. Um salto que quebra o robô na volta não deu certo.

## Dois degraus e um empurrão

Agora dois ressaltos de 15 mm. A roda, de raio $R=0{,}10$ m, toca a quina **antes** de o eixo chegar nela. Do triângulo retângulo entre eixo, quina e chão, com $h_d$ a altura do ressalto:

$$
d=\sqrt{R^2-(R-h_d)^2}=\sqrt{2Rh_d-h_d^2}
$$

**Na mão:** $\sqrt{0{,}003-0{,}000225}=0{,}0527$ m. O controle deste ensaio só sobe a referência de altura quando o centro cruza a borda, 5 cm atrasado. Daí parte do solavanco.

![Robô passando por dois degraus baixos](/midia/t78-rugxp.png)

*O robô avança 1,25 m por cima de dois degraus de 15 mm. Veja a inclinação do tronco em cada quina.*

[Vídeo 3D: a travessia](/midia/t78.mp4)

O tronco inclinou até 4,53° e o robô parou a 3,4 mm do alvo. Aos 3 s, cada ensaio leva ainda um empurrão de 8 N por 0,1 s. Repetindo troca, salto e degraus com 0, 8 e 12 N, os nove casos terminaram de pé, com as duas rodas carregadas e erro menor que 1 cm.

**Rode você:** [Projetos-71-76.zip](/midia/projetos-71-76.zip). `p71.py` faz os três ensaios e `varrer.py`, os nove casos. Os dois foram reexecutados, e os números acima são dessa rodada.

Veja os três ensaios em câmera lenta, e também a troca com o erro contado lá em cima. As setas são as forças do chão.

<cena-3d nome="chao-cobra-o-pouso"></cena-3d>

## Onde isso falha

Os três ensaios são separados, cada um partindo do repouso. Os degraus são baixos e **conhecidos**. Nada aqui sobe uma escada de verdade, fica numa roda só ou lida com piso escorregadio. E o limite de 60 ms da fase "Aliviar" não prova que a roda saiu do chão; confira a reação medida.

## Experimento

No tombo sobre uma roda, dobre `ALTURA` para 1,0 m. O robô mais alto cai mais rápido ou mais devagar? Preveja, rode e compare com o truque de equilibrar um cabo de vassoura em vez de um lápis.

<details>
<summary>O que aconteceu aqui</summary>

Mais devagar: 148, 289 e 538 ms, contra 83, 164 e 316. O peso tem o mesmo braço de 0,25 m no começo, mas a inércia em torno da roda triplica. É por isso que o cabo de vassoura é mais fácil que o lápis.

</details>

## Treino rápido

1. A conta deu −10,95 N na roda direita. O que falta ao chão?
2. Levantar uma roda com o corpo no meio: quanto tempo antes de complicar?
3. Por que dois limites de força, 1 N e 5 N?
4. No ar, encolher a perna muda até onde o centro de massa sobe?
5. Quem sofreu mais força: a roda parada ou a roda no pouso?

<details>

<summary>Respostas do treino</summary>

1. Puxar. Ele só empurra.
2. Uns 200 ms. Aí a roda erguida bate no chão.
3. Para o supervisor não piscar entre fases por causa do ruído.
4. Não. Isso foi decidido na saída do chão.
5. A do pouso: 238 N contra 49 N.

</details>

## Exercícios

**1.** Com $F=98{,}1$ N, qual o maior momento possível? E se o robô estiver acelerando para cima com $F=150$ N?

<details>

<summary>Resposta 1</summary>

$0{,}25\times98{,}1=24{,}5$ N·m e $0{,}25\times150=37{,}5$ N·m. Apertar o chão com mais força compra margem, por um instante.

</details>

**2.** O voo durou 209 ms, saindo e voltando com o centro de massa na mesma altura. Qual a velocidade de saída e quanto ele subiu?

<details>

<summary>Resposta 2</summary>

A subida leva metade: 0,1045 s. Então $v=9{,}81\times0{,}1045=1{,}025$ m/s e a altura é $v^2/(2g)=5{,}4$ cm. A roda subiu mais, 7,5 cm, porque a perna também se recolheu.

</details>

**3.** A 0,4 m/s, quanto tempo antes de o eixo chegar à borda a roda toca a quina de 15 mm?

<details>

<summary>Resposta 3</summary>

$0{,}0527/0{,}4=0{,}132$ s. A 1 kHz, são 132 passos de controle para antecipar a subida.

</details>

**4.** Por que a volta ao apoio exige 5 N, se a saída foi declarada com 1 N?

<details>

<summary>Resposta 4</summary>

Com um limite só, um ruído de meio newton em torno dele trocaria de fase a cada milissegundo. Dois limites criam uma faixa em que o supervisor mantém a decisão anterior.

</details>

**Próximo:** [P5 · Terreno desconhecido e escadas](/pernas-avancado/terreno-desconhecido/)
