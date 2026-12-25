---
title: "8.16 · R180 · O acelerômetro e o professor"
description: "A rede perdia do MPC na posição e de todo mundo no empurrão de lado. Eu culpava a rede. O culpado era um sensor que mentia, e o conserto já estava soldado na placa…"
---

Duas redes, milhões de decisões de treino, e o R180 continuava caindo quando levava um empurrão de lado. No [capítulo da memória](/rl/memoria-e-curriculo/), o meu palpite era mecânica ou tempo de reação. Eu estava errado. O robô reagia muito bem, só que a uma velocidade que não existia.

Este capítulo conserta o sensor, contrata um professor melhor e refaz a prova. Tudo aqui é simulação: nenhum robô de verdade foi empurrado.

**Antes de começar:** [R180 · Memória, currículo e professor](/rl/memoria-e-curriculo/), [IMU e filtro complementar](/estimacao/imu/) e [Filtro de Kalman](/estimacao/kalman/).

## Quem está mentindo?

Em vez de treinar mais uma rede, fiz um interrogatório. Peguei um LQR que recebia tudo sem erro de sensor e estraguei **uma leitura por vez**, em 80 robôs de validação:

| Leitura estragada | Perdas com sorteio 50% mais largo | Perdas no empurrão de lado |
| --- | --- | --- |
| nenhuma | 14% | 0% |
| inclinação | 14% | 0% |
| giro | 14% | 0% |
| posição | 14% | 0% |
| **velocidade** | **26%** | **8%** |
| todas | 28% | 10% |

Uma leitura sozinha explica quase tudo. O empurrão de lado tira o peso de uma roda, ela patina, e o encoder conta um passeio que não aconteceu. No pior de 20 robôs, a velocidade medida errou 3357 mm/s. O controle acredita, "corrige" e derruba um robô que ainda tinha salvação.

![Velocidade medida e verdadeira: só com rodas e com rodas mais acelerômetro](/midia/r180-imu-velocidade-na-patinada.png)

_Mesmo robô, mesmo empurrão. À direita, o pior erro cai para 76 mm/s. Leonardo Araujo dos Santos, CC BY 4.0._

Uma ressalva: na coluna do meio, a velocidade "perfeita" foi medida no quadril, que se mexe quando o corpo balança. Boa parte da diferença entre 14 e 26% é desse detalhe, não do encoder. Confie mais na coluna do empurrão de lado: ali a culpa é mesmo da roda que patina.

## Por que o giroscópio não resolve?

Porque ele responde a outra pergunta. O giroscópio diz a que velocidade o corpo **gira**. Se o robô inteiro escorrega para a frente sem girar, ele marca zero, com toda a sinceridade. Para saber se o corpo ganhou velocidade, precisamos de alguém que sinta **aceleração**. A IMU do R180 já traz esse sensor. Até aqui o simulador o ignorava.

O acelerômetro não olha para o chão, então roda patinando não o engana. Só que ele também tem defeito: a leitura vem com um desvio fixo, e somar aceleração soma o desvio junto. **À mão:** 0,3 m/s² (uns 30 mg: milésimos da gravidade, não miligramas) durante 2 s viram 0,6 m/s. O robô parado juraria que está correndo.

| Sensor | Bom em | Defeito |
| --- | --- | --- |
| roda | média longa | inventa velocidade quando patina |
| acelerômetro | mudança rápida | o desvio se acumula |

Defeitos opostos. Já vimos esse filme no filtro complementar: um cuida do rápido, o outro segura a deriva.

## Prever com um, corrigir com o outro

Primeiro com números. O filtro acha que o robô está a 0,200 m/s. O acelerômetro lê 0,8 m/s², mas o filtro desconfia que 0,3 disso é desvio.

1. **Prevê:** sobram 0,5 m/s², e em 4 ms a velocidade sobe 0,002. Previsão: 0,202 m/s.
2. **Compara:** a roda diz 0,212. Ela discorda em 0,010.
3. **Corrige um pouco:** anda 5% da diferença, e fica em 0,2025 m/s.
4. **Aprende:** a roda disse que ele anda mais do que o previsto, então o desvio devia ser menor. Baixa de 0,300 para 0,299 m/s².

Repita 250 vezes por segundo, e é isso. Com letras: a cada período $h$, com a aceleração medida $a$, o desvio estimado $\hat b$ e a velocidade das rodas $z$:

$$
\hat v\leftarrow\hat v+(a-\hat b)\,h,\qquad r=z-\hat v,\qquad \hat v\leftarrow\hat v+K\,r,\qquad \hat b\leftarrow\hat b-L\,r .
$$

O $r$ é a **surpresa**: quanto a roda discorda da previsão. $K$ diz quanto ouvir a roda, sem unidade, e $L$ ensina o desvio, em 1/s. É um Kalman com os ganhos congelados.

**E se eu não estimar o desvio?** Com $\hat b=0$, o filtro só para de escorregar quando a correção cancela o desvio de cada passo: $K\,r=-b\,h$. Sobra um erro de tamanho $b\,h/K$. Com $b=0{,}3$ m/s², $h=0{,}004$ s e $K=0{,}05$, são 24 mm/s, para sempre.

Falta a **porta**. Se a roda diz 1 m/s e a previsão diz zero, quem está certo? Um robô não ganha 1 m/s em 4 ms. Surpresa grande demais, o filtro ignora a roda. Se a briga dura mais de 75 leituras (0,3 s), ele volta a ouvi-la, porque aí o errado pode ser o acelerômetro.

Quebre o filtro de propósito, uma peça por vez:

<cena-3d nome="roda-que-mente"></cena-3d>

Suba o $K$ com a porta aberta e fechada. Ouvir mais a roda ajuda enquanto ela fala a verdade, e custa caro quando ela mente. O programa faz a mesma conta, com outro sorteio de ruído:

```python
import numpy as np

h, n = 0.004, 1500                                          # 6 s a 250 Hz
t = np.arange(n) * h
sorte = np.random.default_rng(0)
aceleracao = 0.5 * ((t > 1) & (t < 1.5)) - 0.5 * ((t > 4) & (t < 4.5))
verdade = np.cumsum(aceleracao) * h
patinada = 0.8 * ((t > 2.5) & (t < 2.7))                    # a roda gira em falso por 0,2 s
roda = verdade + sorte.normal(0, 0.01, n) + patinada
acelerometro = aceleracao + 0.3 + sorte.normal(0, 0.1, n)   # desvio fixo de 0,3 m/s², uns 30 mg

def fundir(K=0.05, L=0.1, porta=0.1, espera=75):
    v, desvio, recusas = roda[0], 0.0, 0
    saida = []
    for medida, a in zip(roda, acelerometro):
        v += (a - desvio) * h                               # prevê com o acelerômetro
        surpresa = medida - v
        recusas = recusas + 1 if abs(surpresa) > porta else 0
        if abs(surpresa) <= porta or recusas > espera:      # corrige com as rodas, se der para acreditar
            v += K * surpresa
            desvio -= L * surpresa
        saida.append(v)
    return np.array(saida)

casos = {
    "só rodas": roda,
    "só acelerômetro": roda[0] + np.cumsum(acelerometro) * h,
    "fusão sem estimar desvio": fundir(L=0),
    "fusão sem porta": fundir(porta=9),
    "fusão completa": fundir(),
}
for nome, v in casos.items():
    erro = 1000 * (v - verdade)[t > 0.5]
    print(f"{nome:25} típico {np.sqrt(np.mean(erro**2)):5.0f} mm/s   pior {abs(erro).max():5.0f} mm/s")
```

Saída:

```text
só rodas                  típico   151 mm/s   pior   824 mm/s
só acelerômetro           típico  1069 mm/s   pior  1770 mm/s
fusão sem estimar desvio  típico    25 mm/s   pior    80 mm/s
fusão sem porta           típico   133 mm/s   pior   815 mm/s
fusão completa            típico     3 mm/s   pior    11 mm/s
```

![À esquerda, a roda patina em 2,5 s; à direita, o filtro descobre o desvio](/midia/r180-imu-fusao.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

Os 25 mm/s da terceira linha são os 24 da nossa conta, mais o ruído. E a porta vale tanto quanto o filtro: sem ela, a mentira da roda entra quase inteira.

No robô há um detalhe a mais. A placa fica acima do eixo e anda quando o corpo balança, mesmo com a roda parada. O filtro estima a velocidade **da placa** e desconta altura × giro no fim.

**Um erro que cometi:** usei a velocidade nova também para calcular a posição. O resto do desvio foi se somando, e o erro de posição passou de 3 para 30 mm. Devolvi a posição às rodas. A roda que patina costuma voltar; o desvio, não.

**Mude e preveja:** troque `espera=75` por `espera=20`. A patinada dura 50 leituras. O que acontece antes de ela acabar? (O filtro perde a paciência cedo demais e acredita na roda: o pior erro sobe de 11 para 670 mm/s.)

## Um professor que trapaceia

Sensor consertado, hora da aula. No capítulo 8.15, o professor de equilíbrio era o LQR com soma, que sabia tão pouco sobre o robô quanto o aluno. Agora é um [MPC](/controle/mpc/) com privilégios que só existem no simulador:

- conhece a massa, o centro de massa, a força do motor e o atraso **daquele** robô sorteado;
- vê o estado sem ruído;
- sabe onde o centro de massa está agora, com a perna cedendo sob o peso;
- enxerga no máximo 5 cm de erro de posição: perto do ponto é firme, longe não se inclina demais.

O nome é **professor privilegiado**. Ele não pode ir para o robô real, onde ninguém entrega a massa num bilhete. Serve para dar as respostas do treino. Mas aí vem a dúvida: como o aluno imita quem sabe o que ele não vê?

Pense num carrinho com $\dot v=k\,u$, em que cada carrinho tem um $k$ entre 0,5 e 2 e ninguém conta qual. O professor vê $k$ e pede $u=(v^*-v)/(k\,\tau)$, onde $v^*$ é a velocidade desejada e $\tau$ é a constante de tempo da resposta. O aluno que só vê o erro aprende a resposta **média**: fica lerdo num carrinho e afobado no outro. O defeito não é do treino, é da informação.

A pista está no passado. **À mão:** ele pediu $u=2$ e a velocidade subiu 0,06 m/s em 0,02 s. Logo $k=0{,}06/(2\times0{,}02)=1{,}5$. O segundo programa da página cronometra os três.

![O professor, o aluno sem passado e o aluno com passado, em três carrinhos](/midia/r180-imu-aluno-com-passado.png)

_Aqui os alunos são redes pequenas, treinadas por imitação. Leonardo Araujo dos Santos, CC BY 4.0._

```python
import numpy as np

H, TAU = 0.02, 0.15                                   # s

def tempo_ate_90(k, quem):
    """Carrinho v' = k·u, parado, com pedido de 1 m/s. Devolve o tempo até 0,9 m/s."""
    v, k_visto = 0.0, 1.0
    ganho_medio = np.log(4) / 1.5                     # média de 1/k, com k sorteado entre 0,5 e 2
    for passo in range(1, 500):
        if quem == "professor":
            u = (1 - v) / (k * TAU)
        elif quem == "sem passado":
            u = ganho_medio * (1 - v) / TAU
        else:
            u = (1 - v) / (k_visto * TAU)
        antes = v
        v += k * u * H
        k_visto = (v - antes) / (u * H)               # o passado conta quem é o carrinho
        if v >= 0.9:
            return passo * H

print("k do carrinho          0,5    1,0    2,0")
for quem in ("professor", "sem passado", "com passado"):
    print(f"{quem:20}" + "".join(f"{tempo_ate_90(k, quem):5.2f} s" for k in (0.5, 1.0, 2.0)))
```

Saída:

```text
k do carrinho          0,5    1,0    2,0
professor            0.34 s 0.34 s 0.34 s
sem passado          0.74 s 0.36 s 0.18 s
com passado          0.34 s 0.34 s 0.30 s
```

No carrinho de $k=2$, o aluno com passado foi até mais rápido que o professor. Não é talento: no primeiro passo ele ainda não tinha passado e chutou $k=1$.

Por isso a rede nova recebe 296 números, e a maior parte é memória:

| O que entra | Números |
| --- | --- |
| três últimas leituras | 48 |
| soma do erro e erro ampliado | 8 |
| 256 ms de passado, cinco grandezas em todas as leituras | 160 |
| 0,96 s de passado, três grandezas a cada 40 ms | 72 |
| pedido dos próximos 120 ms | 8 |

O pedido futuro está ali por justiça: o MPC também o recebe. E a ideia tem um limite. Parado no ponto, $u$ e a mudança de velocidade são quase zero, e a conta do $k$ vira ruído dividido por ruído. Quem não se mexe não descobre nada sobre si.

## Por que não basta gravar o professor dirigindo?

Porque professor bom não erra, e o vídeo dele não mostra o que fazer depois do erro. O conserto você já conhece do capítulo 8.15, o **DAgger**: o aluno dirige, o professor anota o que faria em cada situação e o aluno estuda tudo de novo. Aqui dá para ver a diferença. O robô leva um esbarrão de 8° e só sabe copiar a anotação mais parecida:

<cena-3d nome="dagger-professor"></cena-3d>

Esta é a mesma conta, em Python. O aluno é um caderno de anotações, sem rede nenhuma:

```python
import numpy as np

V, H, VOLTA = 0.30, 0.02, 500                     # m/s, s e passos: 3 m de pista em 10 s
ESCALA = np.array([0.02, 0.10, 1.0])              # o que conta como "diferente": 2 cm, 0,1 rad, 1 1/m

def curva(k):                                     # curvatura da pista, em 1/m
    return 2.0 * np.sin(2 * np.pi * V * H * k / 1.5)

def professor(lado, rumo, curvatura):
    return np.clip(V * curvatura - 12 * lado - 4 * rumo, -2, 2)      # giro pedido, em rad/s

def aluno(caderno, situacao):
    """Procura a anotação mais parecida e copia a resposta dela."""
    distancia = (((caderno[:, :3] - situacao) / ESCALA)**2).sum(1)
    return caderno[distancia.argmin(), 3]

def dirigir(caderno, tranco):
    """Uma volta. Sem caderno, quem dirige é o professor. Devolve as anotações dele em cada situação."""
    lado = rumo = 0.0
    notas = []
    for k in range(VOLTA):
        if k == 50:
            rumo += tranco                        # um esbarrão em 1 s
        situacao = np.array([lado, rumo, curva(k)])
        resposta = professor(*situacao)
        notas.append([*situacao, resposta])
        giro = resposta if caderno is None else aluno(caderno, situacao)
        lado += V * np.sin(rumo) * H
        rumo += (giro - V * curva(k)) * H
        if abs(lado) > 0.10:                      # saiu da pista
            break
    return np.array(notas)

def relatar(nome, caderno):
    prova = dirigir(caderno, np.radians(8))
    fim = "completou" if len(prova) == VOLTA else "saiu da pista"
    print(f"{nome:26} {len(caderno):5} anotações   andou {V * H * len(prova):.2f} m   desvio final {100 * abs(prova[-50:, 0]).mean():4.1f} cm   {fim}")

caderno = dirigir(None, 0.0)                      # o professor dirige sem errar
relatar("só vídeo do professor", caderno)
repetido = np.vstack([dirigir(None, 0.0) for _ in range(5)])
relatar("cinco vídeos iguais", repetido)
for volta, graus in enumerate((-6, 6, -10, 10), 1):    # nenhum esbarrão de aula é o da prova
    caderno = np.vstack([caderno, dirigir(caderno, np.radians(graus))])
    relatar(f"DAgger, volta {volta}", caderno)
```

Saída:

```text
só vídeo do professor        500 anotações   andou 1.02 m   desvio final  7.9 cm   saiu da pista
cinco vídeos iguais         2500 anotações   andou 1.02 m   desvio final  7.9 cm   saiu da pista
DAgger, volta 1              710 anotações   andou 1.02 m   desvio final  7.9 cm   saiu da pista
DAgger, volta 2              920 anotações   andou 3.00 m   desvio final  1.2 cm   completou
DAgger, volta 3             1420 anotações   andou 3.00 m   desvio final  1.0 cm   completou
DAgger, volta 4             1920 anotações   andou 3.00 m   desvio final  0.1 cm   completou
```

Cinco vídeos iguais têm mais que o dobro das anotações de um vídeo e duas aulas, e não servem para nada: todas ficam em cima da linha. A primeira aula também não salvou a prova, porque o esbarrão foi para o outro lado. A segunda acertou o lado, e o robô completou a pista. Não é quantidade de dado. É dado **no lugar em que o aluno erra**.

No R180 foram 10 voltas de 480 ensaios, 60% no plano e 40% nos terrenos. O aluno dirige a maior parte do tempo, e no fim a rede viu cerca de 4,7 milhões de respostas.

## Ensine o destino, não o próximo passinho

A primeira turma saiu precisa e **torta**: a rede que medi andava com o corpo 1,4° para o lado, contra 0,03° do professor. E o erro de imitação era minúsculo. Como?

Para nivelar o corpo, o professor respondia "a ação anterior mais um tiquinho". Quase toda a resposta era a ação anterior, que o aluno já tem na entrada. Copiar rende nota excelente, e o tiquinho, que é a parte que nivela, some no arredondamento.

**Na mão.** O professor corrige 5% da rolagem por vez, e o aluno erra 0,1° sempre para o mesmo lado. Com o corpo 2° torto, o professor manda corrigir $0{,}05\times2=0{,}1$°. O engano come exatamente isso, e o corpo fica torto em 2° para sempre.

Com letras, seja $\alpha$ a fração do erro que o professor corrige por resposta e $\varepsilon$ um engano fixo do aluno, em graus. O corpo para de se mexer quando a correção empata com o engano, $\alpha\times\text{rolagem}=\varepsilon$, logo

$$
\text{rolagem que sobra}=\frac{\varepsilon}{\alpha}.
$$

```python
def corpo_torto(fracao, engano=0.1, passos=2000):
    """O piso inclina o corpo 4°. A cada decisão o aluno copia o professor, com um engano fixo (graus)."""
    pernas = 0.0
    for _ in range(passos):
        rolagem = 4.0 - pernas
        pernas = pernas + fracao * rolagem - engano   # fração 1 = resposta já é o ângulo final
    return 4.0 - pernas

for nome, fracao in (("próximo passinho (5%)", 0.05), ("destino (100%)", 1.0)):
    print(f"{nome:22} engano de 0,1° na resposta, corpo torto {corpo_torto(fracao):.1f}°")
```

Saída:

```text
próximo passinho (5%)  engano de 0,1° na resposta, corpo torto 2.0°
destino (100%)         engano de 0,1° na resposta, corpo torto 0.1°
```

Mesmo aluno, mesmo engano, vinte vezes menos torto. O 5% é um número meu, para a conta ficar redonda.

O professor do R180 passou a responder o ângulo de servo que deixa o corpo reto de uma vez. Na prova, a rolagem da rede nova foi 0,0°.

Teve outro tropeço: na primeira tentativa havia três professores, e o melhor deles respondia por cada robô. Só que, se um desvia da pedra pela esquerda e outro pela direita, os dois acertam, e a média segue em frente e bate. Fiquei com um só. Como mudei outras coisas junto, não sei quanto só isso ajudou.

E o PPO? Ficou de fora desta rodada. A rede aprendeu só por imitação.

## A prova final

Cem robôs inéditos, com as versões escolhidas antes de olhar. O acelerômetro é do robô, não da rede, então PID, LQR e MPC também o ganharam e foram reajustados. ("LQR" continua sendo o clássico ajustado do 8.14.) A rede do capítulo 8.15 roda com o sensor antigo, porque foi treinada assim.

| Controle | Posição | Rumo | Perdas | Perdas com sorteio 50% mais largo |
| --- | --- | --- | --- | --- |
| PID | 26,7 mm | 1,7° | 1% | 36% |
| LQR | 30,5 mm | 2,1° | 0% | 23% |
| LQR com soma e mais peso no giro | 29,2 mm | 2,1° | 0% | 17% |
| MPC + soma | 18,8 mm | 1,5° | 3% | 42% |
| rede do capítulo 8.15 | 32,0 mm | **0,4°** | 0% | 25% |
| rede nova, três sementes | **17,2 / 17,1 / 17,0 mm** | 1,5 / 1,5 / 1,4° | 0% | **13 / 16 / 15%** |
| professor, que sabe tudo | 16,6 mm | 1,4° | 0% | 11% |

![Posição, rumo e perdas de todos os controles](/midia/r180-imu-prova-final.png)

_"Rede do 21" é a do capítulo 8.15. Leonardo Araujo dos Santos, CC BY 4.0._

Entre os clássicos, o mais preciso é o que mais cai. A rede é a única que vai bem nos dois lados. Agora, os descontos:

- **13 a 16% contra 17% do LQR é empate.** Com 100 robôs, uma diferença dessas aparece por sorte (teste de Fisher: p = 0,55 na melhor semente). Contra os 42% do MPC, não: p abaixo de 0,001.
- **O rumo piorou**, de 0,4 para 1,5°. O professor gira mais para corrigir o desvio lateral, e o aluno herdou o hábito. Defeito de professor também passa.
- **A posição só conta quem ficou em pé.** Na faixa larga, o MPC é medido nos 58 robôs que ele segurou.

Um robô mais pesado, torto, fraco e atrasado conta essa história de perto:

![Quanto falta para o ponto, em quatro controles](/midia/r180-imu-robo-torto.png)

_O LQR estaciona a 10,0 mm, o MPC a 1,3, a rede a 1,2 e o professor a 0,0. Leonardo Araujo dos Santos, CC BY 4.0._

![O mesmo robô torto levando um empurrão](/midia/r180-imu-mesmo-empurrao.gif)

_O MPC cai. O LQR termina a 11 mm do ponto, a rede nova a 3 e a do capítulo 8.15 ("rede do 21") a 5. É um caso só, não uma estatística. Leonardo Araujo dos Santos, CC BY 4.0._

## E nos terrenos, ela ganha?

Na posição, sim, nos seis terrenos que testei. Em ficar de pé, **não**. A tabela mostra três deles. São 50 robôs por terreno, então cada um vale 2%:

| Perdas | Rampa | Lombada | Empurrão de lado |
| --- | --- | --- | --- |
| PID | 36% | 56% | 4% |
| LQR com soma e mais peso no giro | **0%** | **6%** | 2% |
| MPC + soma | 4% | 16% | 2% |
| rede do capítulo 8.15 | 2% | 24% | 34% |
| rede nova, três sementes | 4 / 8 / 6% | 8 / 8 / 12% | 2 / 2 / 2% |
| professor | 2% | 4% | 0% |

O empurrão de lado, que parecia sem solução, caiu para 2% até no LQR. Ninguém precisava de uma rede para isso. Precisava de um sensor.

Na rampa e na lombada, a rede **perde do LQR**. Na rampa são 2 a 4 robôs contra nenhum; na lombada, 4 a 6 contra 3. É pouco para dizer de quanto é a derrota, mas as três sementes apontam para o mesmo lado. O LQR com soma e mais peso no giro, que daqui em diante chamo de **LQR suave**, aceita ficar a 28 mm do ponto e se arrisca menos. A rede fica a uns 15 e paga por isso. O professor também perde 2 e 4% ali, e o aluno raramente passa do professor.

O placar honesto: a rede ganha em posição e em corpo reto, empata no empurrão de lado, empata com o LQR nos robôs muito diferentes e, nestes 50 robôs, perde para ele na rampa e na lombada. (A próxima seção repete com 300: a derrota na rampa fica, a da lombada some.) Se o seu robô vai viver em rampa, leve o LQR.

O código está em `sim/imu_env.py`, `sim/imu_teacher.py` e `sim/imu_train.py`, na [pasta do R180](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/robotica-movel/r180).

## Estude pela lista de questões erradas

Dava para melhorar na rampa e na lombada? Primeiro, uma suspeita sobre o professor. Em 100 robôs de validação na rampa, ele perdia 3 e o aluno perdia 8. **Quem falhava era a cópia, e não o original.** E 7 das 8 quedas eram a mesma: subida acima de 10° com um empurrão para trás no meio.

Essa cena era rara no treino, e o erro médio mal mudava quando a rede errava ali. A média esconde o caso raro. O conserto tem nome, **mineração de exemplos difíceis**: a rede treinou por mais 10 voltas, com mais travessias, e cada cena perdida voltava 4 vezes por volta, com outro ruído. É refazer as questões que você errou, em vez de reler o livro inteiro.

A prova usou 300 robôs novos por terreno, porque queda rara pede muita gente:

| Em 300 robôs | Rede de antes | Com reforço | LQR suave |
| --- | --- | --- | --- |
| perdas na rampa | 15, 13, 10 | 9, 9, 5 | **2** |
| perdas na lombada | 19, 20, 20 | 13, 16, 13 | 18 |
| erro de posição | 13 a 15 mm | 13 a 15 mm | 29 mm |

![Rampas com a rede de antes, a rede com reforço e o LQR](/midia/r180-imu-rampa-reforco.gif)

*Em cima, a mesma rampa antes e depois do reforço. Embaixo, uma em que a rede ainda cai e o LQR passa. Cenas escolhidas, não uma estatística. Leonardo Araujo dos Santos, CC BY 4.0.*

As três sementes melhoraram sem perder precisão. Na rampa, o LQR ainda ganha. E a lombada me deu um puxão de orelha: com 300 robôs, até a rede de antes empata com ele. A derrota que eu contei na seção anterior era pouca amostra.

Também tentei o PPO partindo dessas redes. Uma das três sementes perdeu só 4 na rampa e 7 na lombada, mas ficou a 23 mm do ponto. As outras duas não melhoraram. Resultado que sai em uma de três tentativas ainda não é método.

## E no robô de verdade?

A história continuou nos cadernos 24 a 27 do projeto, com degrau, meia rampa e empurrão mais forte. A melhor rede de lá ganha do LQR na lombada, no degrau e na meia rampa, empata em quedas no resto e perde na posição em rampa por 0,6 mm. Faltou um item de catorze.

Só que 0,6 mm não é o problema. Peguei essa rede e o LQR, sem treinar de novo, e pus **um defeito por vez** no robô simulado. São 100 robôs por casa:

| Quedas em 100 | LQR, plano | Rede, plano | LQR, rampa 15° | Rede, rampa 15° |
| --- | --- | --- | --- | --- |
| como no treino | 0 | 0 | 10 | 10 |
| atraso de 28 ms | 47 | 32 | 74 | 81 |
| atrito seco de 2 mN·m por roda | 0 | 0 | 42 | 19 |
| motor recebe tensão, e ninguém compensa | **100** | **83** | **100** | **98** |

A última linha assusta e tem explicação. O treino supõe que você pede torque e recebe torque. O motor real recebe **tensão**, e perde força quando a roda gira. É a [força contraeletromotriz](/fisica/eletricidade-e-motor/). O remédio é uma conta no firmware, que soma de volta o que o giro tira. Com ela, a rede e o LQR voltam ao nível do treino.

E a linha do atrito está otimista. O simulador, no ajuste padrão, deixava a roda girar devagar mesmo com torque menor que o atrito. Corrigi isso, e o simulador agora sorteia atrito seco, bateria fraca, atraso e rodas desiguais no mesmo robô (`sim/real_env.py`). Os tamanhos ainda são palpites: nada foi medido no R180.

### Quem desliga os motores?

Não a rede. Ela sempre tem uma resposta, até para um sensor quebrado. Por isso o programa do ESP32 confere cada leitura **antes** de mostrá-la ao controle, seja rede, LQR ou PID:

| Motivo do corte | Quando |
| --- | --- |
| tombou | mais de 30° de inclinação ou de rolagem |
| sensor | leitura impossível, roda que salta mais de 2 rad em 4 ms, ou IMU repetindo o mesmo número por 32 ms |
| atraso | meio segundo sem mensagem, ou três decisões seguidas acima de 8 ms |

De onde saiu o 30°? De olhar quem sobrevive. Em 320 travessias difíceis, 260 terminaram em pé, e nenhuma delas passou de 28,4°. Nesses ensaios, quem passou disso caiu.

Com o robô no simulador e o controle na placa de verdade, travei a IMU de propósito: os motores desligaram em 40 ms. Repare no que ele **não** vê: um encoder parado, porque segurar o robô na rampa também é fazer força com a roda parada. E ele ainda não corta fio nenhum: falta ligar o pino da ponte H. O [9.12](/robo-real/microcontrolador/) mostra como se faz.

## Onde isso falha

O ruído (0,10 m/s²) e o desvio (até 0,30 m/s²) do acelerômetro são suposições baseadas na ficha técnica, com folga no ruído. O simulador não faz a vibração das engrenagens nem perde leitura no caminho. E estes 100 robôs já foram vistos: a próxima ideia vai precisar de outros.

## Treino rápido

1. O robô inteiro escorrega para o lado sem girar. Quanto marca o giroscópio?
2. O acelerômetro tem 0,2 m/s² de desvio. Depois de 3 s só somando, qual é o erro de velocidade?
3. A previsão é 0,30 m/s, a roda diz 1,10 e a porta é de 0,10. O que o filtro faz?
4. Por que o professor privilegiado não pode ir para o robô real?
5. A IMU trava e repete o mesmo número. Quem deve perceber, a rede ou o programa em volta dela?

<details>
<summary>Respostas do treino</summary>

1. Zero. Ele só sente giro
2. $0{,}2\times3=0{,}6$ m/s
3. Ignora a roda e fica com a previsão. Se a briga passar de 0,3 s, volta a ouvi-la
4. Porque ele precisa saber a massa, o atraso e a força do motor daquele robô, e ninguém entrega isso
5. O programa em volta. Para a rede, um número parado é só mais uma entrada

</details>

## Exercícios

**1.** O desvio do acelerômetro é 0,1 m/s², sem estimativa, com h = 4 ms e K = 0,02. Que erro de velocidade sobra?

<details>
<summary>Resposta 1</summary>

b h/K = 0,1 × 0,004/0,02 = 0,02 m/s, ou 20 mm/s. Aumentar K diminui o erro, mas também deixa entrar mais ruído da roda.

</details>

**2.** O carrinho recebeu u = −1,5 por 0,02 s e a velocidade caiu de 0,40 para 0,37 m/s. Quanto vale k? E se a diferença medida errar 0,01 m/s?

<details>
<summary>Resposta 2</summary>

k = −0,03/(−1,5 × 0,02) = 1,0. Um erro de 0,01 na diferença muda k em 0,33. Com um passo só, o ruído pesa muito. Por isso a rede recebe 32 passos, e não um.

</details>

**3.** O professor corrige 10% da rolagem por resposta e o aluno erra 0,05° sempre para o mesmo lado. Quanto o corpo fica torto?

<details>
<summary>Resposta 3</summary>

ε/α = 0,05/0,10 = 0,5°. Respondendo o ângulo final, seriam 0,05°.

</details>

**4.** Um colega propõe gravar 100 voltas do professor em vez de fazer DAgger. No programa da pista, o que muda?

<details>
<summary>Resposta 4</summary>

Nada. As 100 voltas são iguais e todas ficam na linha. O robô sai da pista a 1,02 m do mesmo jeito. Sacudir o professor durante a gravação ajudaria, porque aí ele mostraria como voltar.

</details>

**5.** Só a rede ganha o acelerômetro, e o LQR fica com o sensor antigo. O que há de errado nessa comparação?

<details>
<summary>Resposta 5</summary>

Ela mede o sensor e dá o crédito à rede. Com a mesma placa, o empurrão de lado derruba 2% dos robôs nos dois.

</details>

**Próximo:** [8.17 · RL offline: aprender com o que já está gravado](/rl/offline/)
