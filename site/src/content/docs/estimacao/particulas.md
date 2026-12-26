---
title: "6.9 · Filtro de partículas: o robô que acorda perdido"
description: "Você liga o robô no meio da casa. Ele tem o mapa na memória, mas não faz ideia de qual cômodo é aquele. Como se achar? Chutando três mil vezes e jogando fora os chutes ruins."
---

Você liga o robô no meio da casa. Ele tem o mapa na memória, mas não faz ideia de qual cômodo é aquele. Como se achar?

Chutando. Três mil vezes. E jogando fora os chutes ruins.

Parece piada, e é um dos jeitos mais usados de localizar robô de verdade. Neste capítulo você escreve o seu, larga ele em uma casa de seis cômodos e depois faz uma maldade: pega o robô no colo e troca ele de lugar.

**Antes de começar:** [regra de Bayes](/estimacao/bayes-e-covariancia/), [odometria](/robos-moveis/odometria/) e o [projeto com EKF](/estimacao/ekf/).

## Por que o Kalman não resolve?

O Kalman guarda **um** palpite e uma dúvida em volta dele. Serve muito bem para quem já sabe mais ou menos onde está.

Quem acorda perdido tem outro tipo de dúvida: "estou na sala **ou** no quarto". A média entre a sala e o quarto é a parede. Um palpite só não dá conta. Precisamos guardar vários ao mesmo tempo.

## Dez casas e três portas

Comece pequeno. Um corredor com dez casas, de 0 a 9, e portas nas casas 1, 3 e 7. O sensor diz "porta" ou "parede" e acerta 90% das vezes. No começo, cada casa vale 10%.

**Na mão.** O robô olha e vê uma porta. Multiplique cada casa pela chance de ver aquilo ali: 0,9 onde tem porta, 0,1 onde não tem. Depois divida pela soma, que é a [regra de Bayes](/estimacao/bayes-e-covariancia/):

$$
\frac{0{,}9}{3\times0{,}9+7\times0{,}1}=\frac{0{,}9}{3{,}4}\approx26{,}5\%\ \text{em cada porta}
$$

Três empatadas. Ele não sabe onde está, mas já sabe onde **não** está. Agora anda duas casas para a direita, e as chances andam junto. Olha de novo: outra porta! Só existe um par de portas a duas casas de distância, a 1 e a 3. A casa 3 pula para **72%**.

Repare no que resolveu: foi **andar**. Parado, ele poderia olhar para a porta o dia inteiro, e o empate continuaria.

<cena-3d nome="corredor-de-portas"></cena-3d>

São só dois movimentos, para sempre: **andar espalha a dúvida, olhar junta**.

## Da casinha para a partícula

Faça isso na casa inteira. Quadradinhos de 10 cm em 10 m por 6 m, e o rumo de 5 em 5 graus: $100\times60\times72=432.000$ casas para atualizar a cada passo. E quase todas valendo zero.

Então não guarde a casa toda. Guarde uma multidão de palpites, e deixe a multidão ficar onde vale a pena. Cada palpite é uma **partícula**: um $(x, y, \theta)$ completo, um robô imaginário. Onde tem muita partícula, a chance é alta. É a mesma ideia de contar robôs, lá da regra de Bayes.

Cada passo tem três tempos:

1. **Mexe.** O robô andou 20 cm? Todas andam 20 cm, cada uma com um erro sorteado só dela.
2. **Dá nota.** Para cada partícula, pergunte: se eu estivesse aqui, o que o laser veria? Compare com o que ele viu de verdade. Pareceu? Nota alta.
3. **Sorteia de novo.** As de nota alta ganham cópias. As de nota baixa somem.

![Quatro retratos da nuvem: espalhada pela casa, concentrada nos quartos, em grupinhos e, no fim, uma nuvem em volta do robô e outra menor em um lugar parecido do corredor](/midia/particulas-na-casa.png)

Olhe o último quadro. Sobraram dois grupos: o certo e um impostor, em um pedaço do corredor que visto dali é parecido. O Kalman não consegue desenhar isso. A próxima porta desempata.

## A roleta

O sorteio tem um truque. Ponha os pesos lado a lado em uma faixa e solte $n$ ponteiros **igualmente espaçados**, com um giro só.

**Na mão.** Cinco partículas: A 0,50, B 0,25, C 0,15, D 0,07, E 0,03. Ponteiros em 0,05, 0,25, 0,45, 0,65 e 0,85. Os três primeiros caem em A, o quarto em B, o quinto em C. Ficam A, A, A, B, C.

<cena-3d nome="roleta-das-particulas"></cena-3d>

Por que não sortear cinco vezes separado? Porque aí a sorte manda demais: a A poderia sumir por azar. Com um giro só, quem tem metade do peso leva duas ou três cópias, sempre.

E não sorteie a cada passo. Cada sorteio joga variedade fora. Conte quantas partículas ainda valem alguma coisa:

$$
n_{\text{valem}}=\frac{1}{\sum_i w_i^2}
$$

No exemplo, $1/0{,}341\approx2{,}9$ de 5. Só sorteie quando cair abaixo da metade.

## O código

A casa, com um laser de 16 raios e uma odometria que erra 10%:

```python
"""Uma casa de 10 m x 6 m, um robô com odometria ruim e um laser de 16 raios."""
import numpy as np

PAREDES = np.array([                                        # cada linha é uma parede: x1, y1, x2, y2 (m)
    [0, 0, 10, 0], [10, 0, 10, 6], [10, 6, 0, 6], [0, 6, 0, 0],
    [0, 3.6, 1.2, 3.6], [2.0, 3.6, 4.6, 3.6], [5.4, 3.6, 10, 3.6],                             # corredor, lado de cima
    [0, 2.4, 1.2, 2.4], [2.0, 2.4, 8.0, 2.4], [8.8, 2.4, 10, 2.4],                             # corredor, lado de baixo
    [3.4, 3.6, 3.4, 6], [7.4, 3.6, 7.4, 6], [4.4, 0, 4.4, 2.4], [6.6, 0, 6.6, 2.4],            # divisórias dos quartos
    [0.6, 4.8, 1.2, 4.8], [7.4, 0.8, 8.0, 0.8], [3.0, 0.8, 3.0, 1.6]], float)                  # móveis
RAIOS, ALCANCE = np.linspace(-np.pi, np.pi, 16, endpoint=False), 8.0
RUIDO_ANDAR, RUIDO_GIRAR, RUIDO_LASER = 0.10, 0.10, 0.05    # 10% do que andou, 10% do que girou, 5 cm

def laser(poses):
    """Distância até a primeira parede em cada raio. poses: (n, 3) -> (n, 16)."""
    ang = poses[:, 2:3] + RAIOS
    dx, dy = np.cos(ang)[..., None], np.sin(ang)[..., None]
    x1, y1, x2, y2 = PAREDES.T
    ex, ey = x2 - x1, y2 - y1
    fx, fy = x1 - poses[:, 0, None, None], y1 - poses[:, 1, None, None]
    det = dx * ey - dy * ex
    det = np.where(np.abs(det) < 1e-9, 1e-9, det)
    longe, lugar = (fx * ey - fy * ex) / det, (fx * dy - fy * dx) / det             # ao longo do raio e da parede
    vale = (longe > 0) & (lugar >= 0) & (lugar <= 1)
    return np.where(vale, longe, ALCANCE).min(2).clip(max=ALCANCE)

def andar(poses, passo, giro, sorte=None):
    """Gira e anda. Com `sorte`, cada pose erra do seu jeito."""
    n = len(poses)
    if sorte is not None:
        passo = passo + sorte.normal(0, RUIDO_ANDAR * abs(passo) + 0.005, n)
        giro = giro + sorte.normal(0, RUIDO_GIRAR * abs(giro) + 0.01, n)
    t = poses[:, 2] + giro
    return np.column_stack([poses[:, 0] + passo * np.cos(t), poses[:, 1] + passo * np.sin(t), t])

PONTOS = np.array([[1.6, 5.4], [1.6, 3.0], [5.0, 3.0], [5.0, 4.8], [5.0, 3.0], [8.4, 3.0], [8.4, 1.4], [8.4, 3.0], [1.6, 3.0], [1.6, 1.2]])

def passeio():
    """O que o robô faz de verdade: (passo, giro), com passos de até 20 cm e giros de até 30 graus."""
    rumo, comandos = 0.0, []
    for de, ate in zip(PONTOS[:-1], PONTOS[1:]):
        dx, dy = ate - de
        falta = (np.arctan2(dy, dx) - rumo + np.pi) % (2 * np.pi) - np.pi
        giros, passos = int(np.ceil(abs(falta) / np.radians(30) - 1e-9)), int(np.ceil(np.hypot(dx, dy) / 0.2 - 1e-9))
        comandos += [(0.0, falta / giros)] * giros + [(np.hypot(dx, dy) / passos, 0.0)] * passos
        rumo += falta
    return comandos
```

E o filtro. As contas que importam são as três marcadas com 1, 2 e 3:

```python
"""O filtro: mexe, dá nota, sorteia de novo."""
import numpy as np
from casa import andar, laser

class Filtro:
    def __init__(self, quantas, sorte, desconfianca=0.4, socorro=None):
        self.n, self.sorte, self.desconfianca, self.socorro = quantas, sorte, desconfianca, socorro
        self.p, self.w = self.espalhar(quantas), np.full(quantas, 1 / quantas)      # não sei nada: um em cada canto
        self.lenta = self.rapida = None

    def espalhar(self, n):
        return self.sorte.uniform([0, 0, -np.pi], [10, 6, np.pi], (n, 3))

    def passo(self, passo, giro, medida):
        self.p = andar(self.p, passo, giro, self.sorte)                             # 1. mexe todo mundo
        erro = (laser(self.p) - medida) / self.desconfianca                         # 2. quem veria o que eu vi?
        nota = np.exp(-0.5 * np.minimum(erro ** 2, 9)).mean(1) ** 2
        dentro = (self.p[:, :2] > 0).all(1) & (self.p[:, 0] < 10) & (self.p[:, 1] < 6)
        self.w = self.w * np.where(dentro, nota, 1e-12)
        geral = self.w.sum()
        self.w /= geral
        novas = self.quantas_novas(geral) if self.socorro else 0
        if novas or 1 / np.sum(self.w ** 2) < self.n / 2:                           # 3. poucas mandam em tudo? sorteia
            self.p, self.w = self.p[self.roleta()], np.full(self.n, 1 / self.n)
            self.p[:novas] = self.espalhar(novas)

    def roleta(self):
        """n ponteiros igualmente espaçados e um giro só."""
        ponteiros = (np.arange(self.n) + self.sorte.random()) / self.n
        return np.minimum(np.searchsorted(np.cumsum(self.w), ponteiros), self.n - 1)

    def quantas_novas(self, geral):
        """A nota geral caiu de repente? Então espalhe partículas pela casa de novo."""
        if self.lenta is None:
            self.lenta = self.rapida = geral
        self.lenta += 0.03 * (geral - self.lenta)                                   # a nota de costume
        self.rapida += 0.3 * (geral - self.rapida)                                  # a nota de agora
        queda = max(0, 1 - self.rapida / self.lenta)
        if self.socorro == "pitada":
            return int(self.n * queda)
        if queda < 0.5:
            return 0
        self.lenta = self.rapida = None                                             # "tudo": esquece e recomeça
        return self.n

    def palpite(self):
        """Média só em volta do lugar mais votado. A média de tudo pode cair dentro de uma parede."""
        votos, _, _ = np.histogram2d(self.p[:, 0], self.p[:, 1], bins=(20, 12), range=((0, 10), (0, 6)), weights=self.w)
        i, j = np.unravel_index(votos.argmax(), votos.shape)
        w = self.w * (np.hypot(self.p[:, 0] - (i + 0.5) / 2, self.p[:, 1] - (j + 0.5) / 2) < 0.7)
        return (self.p[:, :2] * w[:, None]).sum(0) / max(w.sum(), 1e-300)
```

**Por que a nota é tão mole?** O laser erra 5 cm, e o filtro aceita 40. Pela teoria, a nota seria o produto de 16 sinos bem estreitos. Só que nenhum dos três mil chutes cai exatamente no lugar certo. Com um sino estreito, o chute a 20 cm da verdade leva zero junto com o chute no quarto errado, e você joga o tesouro fora. A média dos raios, em vez do produto, também perdoa um raio que bateu em uma cadeira fora do mapa. É um ajuste de engenharia, não a fórmula exata.

## Quantas partículas?

```python
"""Uma viagem pela casa. O filtro só recebe a odometria e o laser."""
import numpy as np
from casa import PONTOS, RUIDO_ANDAR, RUIDO_GIRAR, RUIDO_LASER, andar, laser, passeio
from particulas import Filtro

def viagem(quantas, semente, sequestro=None, ver=None, **opcoes):
    """Erro do palpite, em metros, a cada passo. sequestro=(a, b): no passo a, levam o robô para onde ele estaria no b."""
    mundo = np.random.default_rng(semente)
    filtro = Filtro(quantas, np.random.default_rng(1000 + semente), **opcoes)
    verdade, erros = np.array([[*PONTOS[0], 0.0]]), []
    for k, (passo, giro) in enumerate(passeio()):
        verdade = andar(verdade, passo, giro)
        if sequestro and sequestro[0] <= k < sequestro[1]:
            continue                                                                # carregado no colo: nada é medido
        lido = passo + mundo.normal(0, RUIDO_ANDAR * abs(passo) + 0.005), giro + mundo.normal(0, RUIDO_GIRAR * abs(giro) + 0.01)
        filtro.passo(*lido, laser(verdade)[0] + mundo.normal(0, RUIDO_LASER, 16))
        erros.append(np.hypot(*(filtro.palpite() - verdade[0, :2])))
        if ver:
            ver(k, verdade[0], filtro)
    return np.array(erros)

def achou(erros):
    return erros[-10:].max() < 0.3                                                  # menos de 30 cm nos 10 passos finais
```

Quarenta viagens para cada linha, cada uma com o seu azar:

```python
from concurrent.futures import ProcessPoolExecutor
from functools import partial
import numpy as np
from viagem import achou, viagem

if __name__ == "__main__":
    with ProcessPoolExecutor(8) as varios:
        print("partículas  desconfiança  se achou   erro no fim, quando se achou")
        for quantas, desconfianca in [(100, 0.4), (300, 0.4), (1000, 0.4), (3000, 0.4), (3000, 0.05)]:
            r = list(varios.map(partial(viagem, quantas, desconfianca=desconfianca), range(40)))
            bons = [e[-1] for e in r if achou(e)]
            print(f"{quantas:10d}  {desconfianca * 100:9.0f} cm  {len(bons):2d} de 40   {100 * np.median(bons) if bons else np.nan:.0f} cm")
```

```text
partículas  desconfiança  se achou   erro no fim, quando se achou
       100         40 cm   5 de 40   5 cm
       300         40 cm  11 de 40   10 cm
      1000         40 cm  31 de 40   6 cm
      3000         40 cm  36 de 40   6 cm
      3000          5 cm  18 de 40   1 cm
```

Três coisas para tirar daí:

- **Com poucas, é loteria.** Cem partículas em 60 m² dão menos de duas por metro quadrado, e ainda precisam acertar o rumo. Se nenhuma nasce perto da verdade, não há sorteio que invente.
- **Mais ajuda, mas não garante.** Com 3.000, falhou em 4 das 40.
- **Confiar demais no sensor piora.** A última linha usa os 5 cm verdadeiros. Quando se acha, erra só 1 cm. Mas só se acha em 18 de 40. Uma saída é começar mole e apertar depois que a nuvem se juntou.

<cena-3d nome="robo-perdido"></cena-3d>

## O sequestro

O robô já se achou. A nuvem está toda em volta dele. Você pega ele no colo e larga em outro cômodo. O que acontece?

Nada de bom. Não sobrou nenhuma partícula no outro cômodo, e o sorteio só copia o que já existe. Ele fica convencido, e errado.

O que o denuncia é a nota: de repente **ninguém** vê o que o robô está vendo. Então guarde duas médias da nota geral, uma lenta (a de costume) e uma rápida (a de agora). Se a rápida despencar em relação à lenta, algo mudou. Aí dá para espalhar uma pitada de partículas novas, ou esquecer tudo e recomeçar:

```python
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from viagem import achou, viagem

if __name__ == "__main__":
    with ProcessPoolExecutor(8) as varios:
        for socorro in (None, "pitada", "tudo"):
            r = list(varios.map(partial(viagem, 3000, sequestro=(45, 95), socorro=socorro), range(40)))
            sabia = [e for e in r if e[35:45].max() < 0.3]                          # só conta quem já tinha se achado
            print(f"socorro: {socorro or 'nenhum':7s}  sabia onde estava: {len(sabia)}   se achou de novo: {sum(map(achou, sabia))}")
```

```text
socorro: nenhum   sabia onde estava: 36   se achou de novo: 0
socorro: pitada   sabia onde estava: 36   se achou de novo: 11
socorro: tudo     sabia onde estava: 36   se achou de novo: 35
```

Sem socorro, zero. Com a pitada, 11 de 36. Recomeçando do zero, 35 de 36.

Por que a pitada vai tão mal? São poucas partículas novas para a casa inteira, e já vimos que com poucas é loteria. Se uma cai em um lugar só parecido, a nota melhora um pouco, o alarme se cala e ele se convence do lugar errado.

Recomeçar também tem preço: se foi só uma pessoa que passou na frente do laser, você jogou fora uma posição boa. Em um robô de verdade, **pare as rodas** antes de recomeçar.

## No ROS 2

Isso tudo existe pronto no [Nav2](/robo-real/nav2/), com o nome de **AMCL**. O A é de adaptativo: ele usa muitas partículas quando está perdido e poucas depois que se achou. Agora você sabe ler o arquivo de configuração:

| Parâmetro | Valor no exemplo da documentação | O que é aqui |
| --- | --- | --- |
| `min_particles`, `max_particles` | 500 e 2000 | quantas partículas |
| `max_beams` | 60 | quantos raios do laser entram na nota |
| `sigma_hit` | 0,2 | a desconfiança, em metros |
| `alpha1` a `alpha5` | 0,2 | quanto a odometria erra |
| `recovery_alpha_slow`, `recovery_alpha_fast` | 0,0 e 0,0 | as duas médias do socorro |

Olhe a última linha: no exemplo, o socorro vem **desligado**. Se o seu robô for sequestrado e nunca mais se achar, comece por aí.

## Onde isso falha

- **Lugares iguais.** Dois quartos idênticos e simétricos dão empate para sempre. Não é defeito do filtro: a informação não está lá. Ponha um marco.
- **O mapa envelheceu.** Mudou o sofá de lugar, e a nota cai na sala inteira.
- **Muitas dimensões.** Três números já pediram milhares de partículas. Um drone tem seis, só de posição e orientação. Usar partículas para tudo explode a conta, e por isso se misturam com Kalman.
- **Robô parado.** Sorteando sem andar, a variedade morre e a nuvem vira um ponto, às vezes o errado. Não atualize parado.
- **Sem mapa.** Aqui o mapa veio pronto. Descobrir o mapa junto é o próximo capítulo.

## Experimento

Mude uma parede em `casa.py` só para o robô, e deixe o filtro com o mapa antigo: a mudança do sofá. Quantos centímetros dá para mexer antes de ele se perder? Preveja olhando a desconfiança de 40 cm.

<details>

<summary>O que aconteceu aqui</summary>

Mais do que eu esperava. Empurrei a divisória do primeiro quarto para o lado, com 1.000 partículas e 16 viagens de cada:

| Parede mudou | Se achou |
|---|---|
| 0 | 13 de 16 |
| 40 cm | 13 de 16 |
| 80 cm | 11 de 16 |
| 1,5 m | 11 de 16 |

A desconfiança de 40 cm absorve a mudança pequena. Na grande, só alguns raios batem na parede errada, e os outros continuam certos. Com 16 viagens, 13 contra 11 pode ser só sorte. O perigo é mudar a sala inteira.

</details>

## Treino rápido

1. Pesos 0,5, 0,5, 0 e 0. Quantas partículas valem?
2. E com 0,25 em cada uma?
3. A partícula tem peso 0,3 em um grupo de 10. Quantas cópias ganha?
4. O robô andou. A dúvida aumentou ou diminuiu?
5. Todas as partículas deram nota ruim ao mesmo tempo. O que você desconfia?

<details>
<summary>Respostas do treino</summary>

1. $1/(0{,}25+0{,}25)=2$
2. As 4
3. Exatamente 3, com qualquer giro
4. Aumentou. Quem diminui é olhar
5. Sequestro, mapa velho ou alguém na frente do sensor

</details>

## Exercícios

**1.** No corredor, o robô vê uma porta, anda **uma** casa e vê parede. Quanto valem as casas 2, 4 e 8?

<details>
<summary>Resposta 1</summary>

Depois da porta, 26,5% em 1, 3 e 7. Andando, isso vai para 2, 4 e 8, e parede combina com as três. Cada uma fica com $0{,}238/0{,}803\approx30\%$. O empate continua: aquela olhada quase não trouxe informação, porque era o que as três esperavam.

</details>

**2.** Pesos 0,6, 0,3, 0,1 e 0. Os ponteiros caem em 0,125, 0,375, 0,625 e 0,875. Quem sobrevive?

<details>
<summary>Resposta 2</summary>

A faixa da A vai até 0,6, a da B até 0,9. Dois ponteiros em A e dois em B: ficam A, A, B, B. A C sumiu, mesmo com peso.

</details>

**3.** A nota de costume é 0,8 e as duas médias valem isso. Sequestraram o robô, e a nota passa a 0,2. Com os ganhos do código, em quantos passos a queda passa de 0,5?

<details>
<summary>Resposta 3</summary>

A rápida vai a 0,620, 0,494, 0,406, 0,344. A lenta, a 0,782, 0,765, 0,748, 0,731. A queda $1-\text{rápida}/\text{lenta}$ fica 0,21, 0,35, 0,46, 0,53. Quatro passos.

</details>

**4.** Se em vez de partículas você usasse quadradinhos de 5 cm e 2 graus na nossa casa, quantos seriam? Quantas vezes mais que 3.000?

<details>
<summary>Resposta 4</summary>

$200\times120\times180=4.320.000$, ou 1.440 vezes mais.

</details>

**5.** Por que cada partícula sorteia o **próprio** erro de odometria? O que aconteceria se todas andassem igualzinho?

<details>
<summary>Resposta 5</summary>

As cópias ficariam empilhadas para sempre no mesmo ponto. A nuvem nunca exploraria a vizinhança, e o erro da odometria não teria quem o corrigisse. É o sorteio do passo 1 que devolve a variedade que o passo 3 come.

</details>

## Para ir mais fundo

- Fox, Burgard, Dellaert e Thrun, [Monte Carlo Localization: Efficient Position Estimation for Mobile Robots](https://aaai.org/papers/050-aaai99-050-monte-carlo-localization-efficient-position-estimation-for-mobile-robots/), 1999. É este capítulo, na versão original.
- Gordon, Salmond e Smith, *Novel approach to nonlinear/non-Gaussian Bayesian state estimation*, IEE Proceedings-F, 1993. A ideia de sortear de novo.
- [Configuração do AMCL](https://github.com/ros-navigation/docs.nav2.org/blob/rolling/docs/configuration_and_development/configuration_guide/others/configuring_amcl.md), na documentação do Nav2.

**Próximo:** [6.10 · Localização e SLAM](/estimacao/slam/)
