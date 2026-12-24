---
title: "V19 · Projeto · VTOL que faz curva: ensine a voar"
description: "Um esbarrão, e o avião que você montou rola, deriva e desce sem parar. Aqui você escreve o piloto dele, em três andares, e pede uma curva no meio de uma rajada."
---

Um esbarrão, e o avião que você montou rola, deriva e desce sem parar. Ele está certo. Só não tem ninguém no comando.

Aqui você escreve o piloto. A prova: acelerar até 13 m/s, fazer uma curva de 37° com uma rajada no meio, frear e parar no lugar pedido. Depois a gente troca o simulador por outro, feito por outras pessoas, e vê se o piloto percebe.

**Antes de começar:** o [avião montado](/voo/projeto-vtol/), com `aviao.py` salvo, o amortecimento de [PID](/controle/pid/) e o [controle geométrico](/voo/atitude-geometrica/).

## Três andares

O piloto não sabe ir direto de "estou meio metro fora" para "rotor 2, faça 4,7 N". Ele desce uma escada, e cada andar responde uma pergunta só:

| Andar | Entra | A pergunta | Sai |
| --- | --- | --- | --- |
| 1 | onde estou e onde devia estar | quanto acelerar? | aceleração |
| 2 | a aceleração | para onde apontar o avião? | atitude |
| 3 | a atitude | quanto girar? | momento |

Embaixo da escada está o `repartir`, do capítulo anterior, que transforma sustentação e momento em quatro forças.

Por que assim? Porque não há motor lateral. Para ir para a direita, o avião **primeiro** precisa inclinar. A posição manda na atitude, e a atitude manda nos motores.

## A missão

| Tempo | O que acontece |
| --- | --- |
| 3 a 15 s | acelera de 0 a 13 m/s |
| 16 a 26 s | curva de 0,65 rad (37°) à direita |
| 18 a 24 s | rajada para leste, no meio da curva |
| 27 a 41 s | freia |
| 41 a 46 s | paira e se recompõe |

Cada mudança usa uma rampa que começa e termina devagar, $3s^2-2s^3$, com $s$ indo de 0 a 1. Pedir uma mudança de repente é pedir o impossível, e o piloto gastaria o voo correndo atrás.

A missão entrega também a **aceleração** que o caminho exige. São duas parcelas: mudar a velocidade e mudar o rumo. A do rumo é velocidade vezes taxa do rumo, e aponta para o lado da curva. No meio da manobra, $13\times0{,}0975=1{,}27$ m/s².

Este é o começo do `piloto.py`:

```python
"""O piloto: da missão até o comando de cada motor."""
import numpy as np
from scipy.spatial.transform import Rotation
from aviao import BAIXO, G, INERCIA, MASSA, MISTURA, Corpo, forca_do_ar, repartir

def rampa(t, inicio, duracao):
    """Sobe de 0 a 1 sem solavanco. Devolve também a derivada."""
    s = np.clip((t - inicio) / duracao, 0, 1)
    return s * s * (3 - 2 * s), 6 * s * (1 - s) / duracao

def missao(t):
    """Velocidade e aceleração pedidas (norte, leste, baixo), rumo, taxa do rumo e a direção da asa direita."""
    acelera, d_acelera = rampa(t, 3, 12)
    freia, d_freia = rampa(t, 27, 14)
    vira, d_vira = rampa(t, 16, 10)
    V, dV = 13 * (acelera - freia), 13 * (d_acelera - d_freia)
    rumo, d_rumo = 0.65 * vira, 0.65 * d_vira
    adiante = np.array([np.cos(rumo), np.sin(rumo), 0])
    para_a_direita = np.array([-np.sin(rumo), np.cos(rumo), 0])
    return V * adiante, dV * adiante + V * d_rumo * para_a_direita, rumo, d_rumo, para_a_direita
```

## Andar 1: quanto acelerar?

É um PD, um em cada direção, somado à aceleração que a missão já pediu:

$$
\mathbf a=\mathbf a_{missão}+K_p\,(\text{erro de posição})+K_v\,(\text{erro de velocidade})
$$

**Na mão.** Você está meio metro para a esquerda do caminho, com a velocidade certa: $0{,}55\times0{,}5=0{,}28$ m/s² para a direita.

```python
def aceleracao_pedida(erro_posicao, erro_velocidade, aceleracao):
    """Andar 1. Quanto acelerar para voltar ao caminho."""
    return aceleracao + np.array([0.55, 0.55, 4]) * erro_posicao + np.array([1.4, 1.4, 3]) * erro_velocidade
```

Os ganhos da vertical, 4 e 3, são maiores que os da horizontal, 0,55 e 1,4. Não é capricho. Para subir, os rotores agem direto. Para ir de lado, o avião precisa inclinar primeiro, e apressar quem depende de outro só dá briga.

## Andar 2: para onde apontar?

Aqui mora a curva. Queremos uma aceleração para o lado, $a_{lado}$, e a força que segura o avião precisa vencer a gravidade. O ângulo que faz as duas coisas é o de um triângulo:

$$
\text{rolagem}=\arctan\frac{a_{lado}}{g-a_{baixo}}
$$

**Na mão.** No meio da curva, $\arctan(1{,}27/9{,}81)=7{,}4^\circ$.

O $a_{baixo}$ no denominador é a parte vertical. Se o avião também precisa subir, $a_{baixo}$ é negativo, o denominador cresce e a inclinação diminui: a sustentação já está maior, e inclinar menos basta.

A arfagem é o ataque que deixa a asa com 80% do peso, ligado aos poucos até 8 m/s. O rumo é o da missão.

```python
def atitude_pedida(acel, rumo, para_a_direita, frente, Q, inclina=True):
    """Andar 2. Para onde apontar o avião para conseguir essa aceleração."""
    rolagem = np.clip(np.arctan2(acel @ para_a_direita, G - acel[2]), -0.42, 0.42) if inclina else 0.0
    ataque = np.clip((0.8 * MASSA * G / max(Q, 1) - 0.25) / 4.8, -0.04, 0.085)
    return Rotation.from_euler("xyz", [rolagem, np.clip(frente / 8, 0, 1) * ataque, rumo])
```

A opção `inclina` está ali para um experimento. Daqui a pouco você desliga.

## Andar 3: quanto girar?

O avião aponta para um lado e devia apontar para outro. A rotação que falta é $R^{\mathsf T}R_{alvo}$, e o SciPy a entrega como um vetor: a direção é o eixo do giro e o tamanho é o ângulo, em radianos. Sobre ela, outro PD:

$$
\mathbf M=J\,\big[64\,\mathbf e-15\,(\omega-\omega_{certo})\big]+\omega\times J\omega
$$

**Na mão.** Faltam 0,1 rad de rolagem, com o avião parado: $0{,}18\times64\times0{,}1=1{,}15$ N·m.

- O $J$ na frente faz os três eixos responderem no mesmo ritmo, mesmo com inércias diferentes.
- O $\omega\times J\omega$ cancela o giro que aparece sozinho, aquele da equação do corpo.
- $\omega_{certo}$ é a guinada da própria curva. Sem ele, o amortecimento lutaria contra virar.

```python
def momento_pedido(atitude, alvo, giro, d_rumo):
    """Andar 3. Que momento gira o avião até lá."""
    falta = (atitude.inv() * alvo).as_rotvec()
    giro_certo = atitude.inv().apply(d_rumo * BAIXO)
    return INERCIA * (64 * falta - 15 * (giro - giro_certo)) + np.cross(giro, INERCIA * giro)
```

:::caution[O sinal mudou]
No [V4](/voo/atitude-geometrica/), o erro ia do desejado para o atual, e o ganho entrava com sinal menos. Aqui ele vai do atual para o desejado, e o ganho entra com sinal mais. Copiar o ganho de um para o outro inverte o controle.
:::

### Cada andar mais rápido que o de cima

Compare a pressa de cada PD, a raiz de $K_p$: 0,74 rad/s na posição horizontal, 2 na vertical e 8 na atitude. A atitude é dez vezes mais rápida que a posição que manda nela. É isso que permite projetar um andar de cada vez: quando a posição pede uma inclinação, do ponto de vista dela o avião já inclinou.

## O laço que junta tudo

A cada 5 ms, o piloto lê o avião, desce a escada e manda nos motores. Há três detalhes novos:

1. **Desconte a asa.** O piloto calcula a força total de que precisa e tira o que o ar já está fazendo. Só o resto vai para os motores.
2. **A asa ajuda a girar.** Com vento na asa, as superfícies de controle dão um pouco de momento. Os rotores ficam com o que faltar.
3. **Motor demora.** Os rotores levam 0,12 s para obedecer e a hélice, 0,20 s. A força anda em direção ao comando, sem saltar.

```python
def voar(corpo, rajada=1.0, dt=0.005, inclina=True, desconta_asa=True):
    """Voa a missão de 46 s. Cada linha: tempo, posição, posição pedida, rolagem, tração e sustentação que segura o peso."""
    pedida, rotores, helice, diario = np.zeros(3), np.full(4, MASSA * G / 4), 0.0, []
    for k in range(round(46 / dt)):
        t = k * dt
        posicao, velocidade, atitude, giro = corpo.ler()
        vel_pedida, acel_missao, rumo, d_rumo, para_a_direita = missao(t)
        vento = np.array([0, rajada * np.sin(np.pi * np.clip((t - 18) / 6, 0, 1)) ** 2, 0])
        no_corpo = atitude.inv().apply(velocidade - vento)
        ar, Q = forca_do_ar(no_corpo)

        acel = aceleracao_pedida(pedida - posicao, vel_pedida - velocidade, acel_missao)
        alvo = atitude_pedida(acel, rumo, para_a_direita, no_corpo[0], Q, inclina)
        momento = momento_pedido(atitude, alvo, giro, d_rumo)

        falta = atitude.inv().apply(MASSA * (acel - G * BAIXO)) - (ar if desconta_asa else 0)
        limite = Q * np.array([0.025, 0.025, 0.012])
        superficies = np.clip(momento, -limite, limite)             # a asa ajuda a girar quando há vento
        _, comando = repartir(-falta[2], momento - superficies)

        tracao, *momento_rotores = MISTURA @ rotores
        diario.append(np.r_[t, posicao, pedida, atitude.as_euler("xyz")[0], tracao, -ar[2]])
        corpo.passo(ar + [helice, 0, -tracao], superficies + momento_rotores, dt)
        rotores = rotores + (comando - rotores) * (1 - np.exp(-dt / 0.12))        # os motores demoram
        helice += (np.clip(falta[0], -6, 12) - helice) * (1 - np.exp(-dt / 0.20))
        pedida = pedida + dt * missao(t + dt / 2)[0]
    return np.array(diario)

def nota(diario):
    erro = np.linalg.norm(diario[:, 1:4] - diario[:, 4:7], axis=1)
    altura, rolagem = abs(diario[:, 3]).max(), np.degrees(abs(diario[:, 7]).max())
    return f"pior {erro.max():.2f} m, altura {altura:.2f} m, fim {100 * erro[-1]:.1f} cm, rolagem {rolagem:.1f}°"

if __name__ == "__main__":
    print("completo         ", nota(voar(Corpo())))
    print("sem inclinar     ", nota(voar(Corpo(), inclina=False)))
    print("sem descontar asa", nota(voar(Corpo(), desconta_asa=False)))
    print("rajada de 2 m/s  ", nota(voar(Corpo(), rajada=2.0)))
```

Rode `python piloto.py`. Leva uns dez segundos. As quatro medidas são o pior erro de posição, o maior desvio de altura, o erro no fim e a maior rolagem:

```text
completo          pior 0.85 m, altura 0.10 m, fim 0.8 cm, rolagem 5.9°
sem inclinar      pior 4.06 m, altura 0.10 m, fim 406.2 cm, rolagem 0.0°
sem descontar asa pior 3.60 m, altura 1.98 m, fim 0.9 cm, rolagem 7.1°
rajada de 2 m/s   pior 1.73 m, altura 0.10 m, fim 0.8 cm, rolagem 5.7°
```

**O completo:** menos de um metro fora do caminho no pior instante, durante a rajada, e 10 cm de desvio de altura. No fim, a 8 milímetros do ponto pedido.

**Sem inclinar:** o nariz vira 37° direitinho, e o avião não vai junto. Ele derrapa, como carro no gelo. Só o ar batendo de lado o empurra para o rumo novo, e ninguém o traz de volta à linha. Termina a **4 metros** do ponto. Apontar não é ir.

**Sem descontar a asa:** o piloto pede aos rotores o peso inteiro enquanto a asa já carrega quase tudo. Quase 2 metros de erro de altura. É o mesmo tombo do capítulo anterior, por outro motivo.

<cena-3d nome="vtol-na-curva"></cena-3d>

![Sustentação da asa e tração dos rotores durante a transição.](/midia/carga.png)

[Vídeo 2D · Sustentação da asa e tração dos rotores](/midia/carga.mp4)

## Troque o simulador e não conte ao piloto

Quem garante que o seu `Corpo` está certo? Você escreveu a física e escreveu o piloto. Se errou a mesma coisa nos dois, eles concordam felizes.

O [JSBSim](https://jsbsim-team.github.io/jsbsim-reference-manual/) é um simulador de voo aberto, usado por muita gente. Baixe o [VTOL-6DOF.zip](/midia/vtol-6dof.zip) e copie o `js.py` e a pasta `lc` para junto dos seus arquivos. O `MotorJS` tem os mesmos `ler` e `passo` do seu `Corpo`, então o piloto não precisa mudar uma linha:

```python
# pip install jsbsim==1.3.3
import numpy as np
from aviao import Corpo
from js import MotorJS
from piloto import nota, voar

meu, outro = voar(Corpo()), voar(MotorJS(0.005))
print("meu corpo", nota(meu))
print("JSBSim   ", nota(outro))
print(f"maior distância entre os dois voos: {100 * np.linalg.norm(meu[:, 1:4] - outro[:, 1:4], axis=1).max():.1f} cm")
```

```text
meu corpo pior 0.85 m, altura 0.10 m, fim 0.8 cm, rolagem 5.9°
JSBSim    pior 0.86 m, altura 0.11 m, fim 1.1 cm, rolagem 6.0°
maior distância entre os dois voos: 1.2 cm
```

Em um voo de mais de 300 metros, os dois ficam a pouco mais de 1 cm um do outro. Isso aprova os eixos, as unidades e a conta do corpo.

**Não aprova a asa.** Os dois usam a mesma `forca_do_ar`. Se ela estiver errada, os dois erram juntos, em perfeita harmonia.

![Trajetória no JSBSim com o nariz em dourado e desvio vertical ampliado.](/midia/rota.png)

[Vídeo 3D · Trajetória no JSBSim](/midia/rota.mp4)

:::note[A gravidade, uma vez só]
O JSBSim já põe a gravidade. O adaptador manda só o ar e os motores, convertidos para libras. Mandar o peso também faria o avião cair com os rotores em perfeito equilíbrio.
:::

![Erros de posição dos dois integradores durante a rajada.](/midia/erro.png)

[Vídeo 2D · Erros de posição dos dois integradores](/midia/erro.mp4)

### Sopre mais forte

A mesma missão no JSBSim, com três rajadas:

| Rajada | Pior erro no caminho | Erro no fim |
| --- | --- | --- |
| nenhuma | 0,16 m | 1,1 cm |
| 1 m/s | 0,86 m | 1,1 cm |
| 2 m/s | 1,74 m | 1,1 cm |

O vento dobra e o pior erro dobra. O do fim nem muda, porque a rajada já passou e deu tempo de se recompor.

**Experimento.** Dobre os ganhos da horizontal no andar 1, para 1,1 e 2,8. Preveja antes: o erro na rajada cai pela metade? E a rolagem?

<details>
<summary>O que deu aqui</summary>

Caiu de 0,85 para 0,50 m, um pouco menos que a metade, e a rolagem máxima quase não mudou: 5,7°. Quem manda na rolagem é a curva, e não a rajada. Com medidas ruidosas, porém, ganho maior também aumenta o tremor.

</details>

## Extra: a matriz do pairado

Pode pular na primeira leitura. Esta parte é para quem quer projetar um [LQR](/controle/lqr/) para o VTOL.

Perto do pairado, tudo vira $\delta\dot{\mathbf x}=A\,\delta\mathbf x+B\,\delta\mathbf u$. O estado tem 17 números: posição (3), velocidade (3), atitude (3), giro (3), forças dos rotores (4) e da hélice (1). As forças entram porque os motores demoram. As linhas que importam são estas, com $\theta$ a arfagem e $\phi$ a rolagem:

$$
\delta\dot v_{norte}=-g\,\delta\theta+\frac{\delta P}{m},\qquad
\delta\dot v_{leste}=g\,\delta\phi,\qquad
\delta\dot v_{baixo}=-\frac1m\sum_i\delta f_i
$$

Leia a do meio: **a única coisa que acelera para o lado é a rolagem**. É a pergunta do começo do projeto, agora escrita em uma matriz.

O `linear.py`, no zip, monta $A$ (17 × 17) e $B$ (17 × 5, lá chamada `G`) com álgebra simbólica e testa se dá para comandar tudo:

```text
Posto 17
```

Posto 17 em 17 estados quer dizer **controlável**: perto do pairado, os cinco comandos alcançam qualquer mudança pequena. Em cruzeiro o ar entra em jogo, e a conta tem de ser refeita.

O zip traz ainda a versão original deste projeto em `voo.py`, os testes, os dados em CSV e as cenas dos vídeos. Os textos internos usam a numeração de uma edição anterior.

## Onde isso falha

- **O piloto enxerga tudo.** Ele lê posição e atitude perfeitas. De verdade, elas vêm de GPS e IMU, com ruído e atraso.
- **O piloto conhece a asa perfeitamente.** O "desconte a asa" usa a mesma função que o simulador. Com 20% de erro ali, sobra trabalho para o andar 1.
- **As superfícies são momentos de graça.** Ninguém disse que aileron os produz.
- **Não há falha de motor, decolagem nem pouso.** Um rotor parado muda tudo: veja [Falhas](/robo-real/falhas/).

## Treino rápido

1. Você está 1 m à direita do caminho, com a velocidade certa. O que o andar 1 pede?
2. Que rolagem dá 2 m/s² para o lado, sem subir nem descer?
3. Por que a atitude precisa ser mais rápida que a posição?
4. O avião vira o nariz e não inclina. Para onde ele vai?
5. Os dois simuladores concordam em 1 cm. A sustentação está certa?

<details>
<summary>Respostas do treino</summary>

1. 0,55 m/s² para a esquerda
2. $\arctan(2/9{,}81)=11{,}5^\circ$
3. Porque a posição conta com a inclinação já pronta. Se ela demora, a correção chega atrasada
4. Quase para onde já ia, derrapando
5. Não dá para saber: os dois usam a mesma

</details>

## Exercícios

**1.** Qual é o raio da curva a 13 m/s com 0,0975 rad/s? Quanta força a mais ela pede para não perder altura?

<details>
<summary>Resposta 1</summary>

$13/0{,}0975=133$ m. A força cresce por $\sqrt{1+(1{,}27/9{,}81)^2}=1{,}0083$, ou 0,83%.

</details>

**2.** Calcule o amortecimento dos três PD: horizontal (0,55 e 1,4), vertical (4 e 3) e atitude (64 e 15).

<details>
<summary>Resposta 2</summary>

Com $\omega_n=\sqrt{K_p}$ e $\zeta=K_v/(2\omega_n)$: horizontal, 0,74 rad/s e 0,94; vertical, 2 rad/s e 0,75; atitude, 8 rad/s e 0,94. Nenhum passa muito do ponto.

</details>

**3.** O cliente exige menos de 1 m de erro no caminho todo e menos de 5 cm no fim. Quais das três rajadas passam?

<details>
<summary>Resposta 3</summary>

Sem vento e com 1 m/s passam. Com 2 m/s o fim está ótimo, 1,1 cm, mas o pico de 1,74 m reprova.

</details>

**4.** Medindo só a posição, dá para descobrir para onde o nariz aponta com o VTOL pairando sem vento? O posto 17 garante isso?

<details>
<summary>Resposta 4</summary>

Não dá. Pairando nivelado, girar o nariz não muda a posição, e a guinada fica invisível. O posto 17 fala de **comandar**; enxergar é outra pergunta, a da observabilidade.

</details>

**5.** Tire o `- 15 * (giro - giro_certo)` do andar 3 e preveja o que acontece. Depois rode.

<details>
<summary>Resposta 5</summary>

Desastre: o pior erro passa de 350 m. Sem o amortecimento sobra uma mola, e o atraso de 0,12 s dos rotores faz cada balanço sair maior que o anterior. Aos 8 s o voo ainda parece bom, com 20 cm de erro. Aos 10 s já são 7,6 m, e depois o avião vira de cabeça para baixo.

</details>

**Próximo:** [X1 · Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/)
