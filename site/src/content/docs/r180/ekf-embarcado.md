---
title: "7.7 · Sentir: odometria e EKF na malha"
description: "No capítulo anterior o R180 estacionou a 0,043 mm do alvo. Impressionante, até você lembrar que ele perguntava a posição ao simulador. É como passar na prova com o…"
---

No capítulo anterior o R180 estacionou a 0,043 mm do alvo. Impressionante, até você lembrar que ele perguntava a posição ao simulador. É como passar na prova com o gabarito na mão. Tire o gabarito: ele fica com dois contadores de roda e uma IMU, todos imperfeitos. Onde ele acha que está?

**Antes de começar:** [Odometria e o erro que se acumula](/robos-moveis/odometria/), [Filtro de Kalman](/estimacao/kalman/) e [Projeto · Robô localizado por EKF](/estimacao/ekf/).

## O que o encoder mede de verdade?

![O encoder fica na junta e a IMU fica no tronco](/midia/r180-encoder-e-imu.png)

_Leonardo Araujo dos Santos, CC BY 4.0._

O encoder mede o giro da roda **em relação ao corpo**. Segure a roda parada no chão e incline o robô: o contador anda, e o robô não saiu do lugar. Num carrinho de quatro rodas isso não importa. Num robô que vive se inclinando, importa muito.

O giro da roda no mundo é o giro contado mais a inclinação do corpo. Então, a cada leitura:

$$
\Delta s=r\,(\Delta q+\Delta\theta),
$$

com Δq a média das duas rodas em radianos e Δθ a mudança de pitch, medida pela IMU.

**À mão:** a roda conta +20 pulsos e o corpo inclina 1° para trás. Vinte pulsos são 20 × 2π/617,35 = 0,2036 rad. Um grau são 0,0175 rad. O avanço é 30 mm × (0,2036 − 0,0175) = 5,58 mm. Sem a correção, você diria 6,11 mm.

O rumo sai da diferença entre as rodas: Δψ = (Δs_D − Δs_E)/L. Nessa conta o pitch se cancela, porque entra igual nas duas.

## E se uma roda parar de contar direito?

Agora a maldade. Durante um segundo, o contador da direita perde 25% dos pulsos. Uma falhinha. O problema é que o rumo é a soma de tudo o que já aconteceu, e um rumo errado estraga todos os metros que vêm depois.

A IMU também mede o giro, com outro defeito: ruído e um **viés**, um valor falso que ela mostra até parada. Duas testemunhas com defeitos diferentes valem mais que uma. A cada 0,1 s a gente compara as duas. Se concordam, faz uma média. Se discordam mais do que os defeitos normais explicam, a roda perde o voto.

```python
import numpy as np

r, bitola, dt = 0.030, 0.121, 0.004
passo = 2 * np.pi / 617.354                       # radianos por contagem
rng = np.random.default_rng(42)
t = np.arange(0, 9, dt)

# Verdade: arco de meia-volta com 22 cm de raio.
u = np.clip((t - 1) / 7, 0, 1)
rumo = np.pi * (10 * u**3 - 15 * u**4 + 6 * u**5)
s = 0.22 * rumo
esquerda = (s - rumo * bitola / 2) / r
direita = (s + rumo * bitola / 2) / r

# Sensores: contagens inteiras, uma falha na roda direita e um giroscópio com viés.
cont_e = np.rint(esquerda / passo)
cont_d = np.rint(direita / passo)
falha = (t >= 4) & (t < 5)
perdidas = np.cumsum(np.diff(cont_d, prepend=0) * falha)
cont_d -= np.rint(0.25 * perdidas)
giro = np.gradient(rumo, dt) + np.radians(0.6) + rng.normal(0, np.radians(0.1), len(t))
giro -= giro[t < 0.8].mean()                      # calibração parado

def integrar(avanco, delta_rumo):
    angulo = np.cumsum(delta_rumo)
    meio = angulo - delta_rumo / 2
    return np.sum(avanco * np.cos(meio)), np.sum(avanco * np.sin(meio)), np.degrees(angulo[-1])

de = r * passo * np.diff(cont_e, prepend=0)
dd = r * passo * np.diff(cont_d, prepend=0)
avanco = (de + dd) / 2
rumo_rodas = (dd - de) / bitola
rumo_giro = giro * dt

# Janelas de 0,1 s: se as rodas discordam do giroscópio, vale o giroscópio.
janela = (np.arange(len(t)) // 25).astype(int)
soma_rodas = np.bincount(janela, rumo_rodas)
soma_giro = np.bincount(janela, rumo_giro)
limite = 3 * r * passo / bitola + np.radians(0.35) * 0.1
suspeita = abs(soma_rodas - soma_giro) > limite
rumo_fusao = np.where(suspeita[janela], rumo_giro, 0.85 * rumo_rodas + 0.15 * rumo_giro)

print(f"janelas rejeitadas: {suspeita.sum()}, a primeira em t = {0.1 * suspeita.argmax():.1f} s")
for nome, delta in (("só rodas", rumo_rodas), ("fusão", rumo_fusao)):
    x, y, angulo = integrar(avanco, delta)
    print(f"{nome:9} erro de posição {1000 * np.hypot(x, y - 0.44):6.1f} mm   erro de rumo {angulo - 180:+6.2f}°")
```

Saída:

```text
janelas rejeitadas: 10, a primeira em t = 4.0 s
só rodas  erro de posição  129.5 mm   erro de rumo -27.47°
fusão     erro de posição   28.6 mm   erro de rumo  +0.12°
```

O rumo foi salvo. A posição, só em parte: os pulsos perdidos também encurtaram o avanço, e nenhum giroscópio devolve isso.

Mude a falha e escolha quem tem voto. O ruído é sorteado de novo aqui, então os milímetros variam um pouco:

<cena-3d nome="duas-testemunhas"></cena-3d>

Na simulação completa em MuJoCo, no mesmo arco, com outro perfil de velocidade e contato simulado, a mesma falha deixou 102 mm de erro usando só as rodas e 22 mm com a fusão:

![Dois rastros a partir das mesmas leituras](/midia/r180-perda-de-contagens.gif)

_Vermelho: só encoders. Verde: fusão. Leonardo Araujo dos Santos, CC BY 4.0._

Agora o resultado que a propaganda não conta: **sem falha, a fusão nem sempre ganha**. No arco ela baixou o erro de 8,1 para 4,1 mm. No desvio, a odometria pura errou 1,0 mm e a fusão, 5,6 mm. Encoder limpo, em simulação com pouco escorregamento, é difícil de bater, e misturar um giroscópio pior pode atrapalhar. Fusão é seguro contra falha, e seguro custa.

## Quem decide o peso de cada um?

Escolhi 85% e 15% no olho. O filtro de Kalman estendido (EKF) faz essa conta sozinho, a cada leitura, a partir de quanto cada sensor erra. No R180 ele acompanha nove números: posição X e Y, rumo, velocidade, pitch, distância percorrida, taxa de giro, ângulo relativo das rodas e o viés do giroscópio vertical.

![O filtro entra entre os sensores e o controle](/midia/r180-ekf-na-malha.png)

_O estado verdadeiro só vai para a avaliação. Leonardo Araujo dos Santos, CC BY 4.0._

Repare na seta vermelha: o simulador sabe a verdade, mas ela só chega à banca que dá a nota. Para ter certeza de que não houve cola, dá para gravar as leituras, desligar o simulador e refazer os torques só com elas. Bateram.

![O robô segue o desvio usando a própria estimativa](/midia/r180-ekf-no-desvio.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Controlando com a estimativa, ele termina a 1,7–2,0 mm no arco e a 3,3–3,9 mm no desvio. Com a pose verdadeira, os mesmos percursos davam 0,88 e 0,33 mm. É pior, e muito mais honesto.

## O filtro sabe o quanto não sabe?

Um filtro não entrega só a posição. Entrega também uma faixa de dúvida. E dúvida pequena demais é um problema sério: o robô fica teimoso.

O teste é contar. Se a faixa promete conter a verdade 95% das vezes, conte quantas vezes ela conteve. Isso se chama **cobertura**.

![A cobertura sobe quando a dúvida cresce com a distância](/midia/r180-cobertura-por-distancia.png)

_A linha pontilhada marca 95%. Leonardo Araujo dos Santos, CC BY 4.0._

Na primeira versão, a cobertura era de 12%: o filtro jurava saber tudo. Fazer a dúvida crescer com a distância andada resolveu no percurso usado para ajustar. Em outro arco deu 85%, ainda abaixo do prometido. Ajustar num caminho e conferir em outro é o único jeito de descobrir isso.

## Um giroscópio que mente

![Um salto falso no giroscópio de pitch](/midia/r180-salto-do-giroscopio.gif)

_+12°/s falsos durante 0,2 s. À direita, com proteção. Leonardo Araujo dos Santos, CC BY 4.0._

O robô "sente" uma queda que não existe e corre para se salvar: 105 mm fora do caminho. A proteção olha o degrau. Um salto de 8°/s em 4 ms, sem um torque forte que o explique, é suspeito, e é descontado. Guarde o "sem um torque que o explique": no próximo capítulo, esquecer isso derruba o robô. O pico cai para 10 mm.

Parecia resolvido. Aí testei uma falha lenta: o viés do giro vertical crescendo 3°/s ao longo de quatro segundos. A proteção **piorou** tudo. Em três ensaios, nenhum dentro da meta, e num deles o erro de rumo foi de 4,27° para 28,57°. O motivo: sem degrau para detectar, o filtro via as rodas discordarem do giroscópio e jogava fora... as rodas, que estavam certas.

## Quando duvidar de si mesmo

Ruído sorteia: ora para cima, ora para baixo. Viés insiste no mesmo lado. Então guarde uma memória do desacordo **com sinal**. Se ela não volta a zero, o viés mudou, e a dúvida sobre ele precisa crescer para o filtro reaprender.

Código com dois estados, rumo e viés:

```python
import numpy as np

dt, ruido_giro, ruido_rodas = 0.02, np.radians(0.1), np.radians(0.5)
F = np.array([[1, -dt], [0, 1]])                 # estado: rumo e viés do giroscópio
H = np.array([[1.0, 0.0]])

def rodar(adapta, semente=0):
    rng = np.random.default_rng(semente)
    x, P = np.zeros(2), np.diag([1e-6, 1e-6])
    rumo, memoria, erros = 0.0, 0.0, []
    for k in range(1000):
        t = k * dt
        vies = np.radians(np.interp(t, [4, 8], [0.0, 3.0]))   # o viés cresce 3°/s em 4 s
        taxa = np.radians(20) * np.sin(0.5 * t)
        rumo += taxa * dt
        leitura_giro = taxa + vies + rng.normal(0, ruido_giro)
        leitura_rodas = rumo + rng.normal(0, ruido_rodas)

        x = F @ x + np.array([leitura_giro * dt, 0])
        extra = 0.04 * np.clip(abs(memoria) - 0.4, 0, 1) if adapta else 0.0
        P = F @ P @ F.T + np.diag([(ruido_giro * dt)**2, (1e-5 + extra * dt)**2])
        surpresa = leitura_rodas - x[0]
        S = P[0, 0] + ruido_rodas**2
        memoria = 0.96 * memoria + 0.04 * np.clip(surpresa / np.sqrt(S), -3, 3)
        K = P @ H.T / S
        x = x + K[:, 0] * surpresa
        P = (np.eye(2) - K @ H) @ P
        erros.append([np.degrees(x[0] - rumo), np.degrees(x[1] - vies)])
    return np.sqrt(np.mean(np.square(erros), axis=0))

for adapta in (False, True):
    rumo, vies = rodar(adapta)
    print(f"{'adaptativo' if adapta else 'fixo':10}  erro RMS do rumo {rumo:.2f}°   do viés {vies:.2f} °/s")
```

Saída:

```text
fixo        erro RMS do rumo 2.46°   do viés 1.22 °/s
adaptativo  erro RMS do rumo 0.24°   do viés 0.32 °/s
```

**Mude e preveja:** troque o limiar 0,4 por 0. O filtro adapta o tempo todo. O erro melhora ou piora quando não há deriva?

<details>

<summary>O que aconteceu aqui</summary>

Sem deriva, piora: o erro do rumo vai de 0,04° para 0,07°, e o do viés triplica, para 0,03 °/s. O filtro corre atrás de ruído.

Com deriva, melhora: de 0,24° para 0,16°. O limiar é uma aposta sobre qual dos dois casos é mais comum.

</details>

No R180 simulado, a versão adaptativa passou nas três repetições em todas as falhas testadas:

![A deriva do giroscópio com o filtro fixo e com o adaptativo](/midia/r180-deriva-do-giro-z.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

![Viés injetado, viés estimado e a memória do desacordo](/midia/r180-vies-adaptativo.png)

_Três filtros: fixo, só aumentando a dúvida nos sensores (R) e adaptativo. Leonardo Araujo dos Santos, CC BY 4.0._

No gráfico, a linha "R" é a tentativa mais intuitiva: desconfiar dos sensores e pronto. Ela derrubou o robô em 11,2 s. Não basta duvidar mais, é preciso duvidar **da coisa certa**.

## Onde isso falha

Sem câmera, laser ou marco no chão, X e Y continuam sendo soma de passos: o erro só cresce. O escorregamento da roda também passa por movimento de verdade. E os limiares foram escolhidos para estes ensaios; um impacto real pode parecer falha de sensor.

## Treino rápido

1. O corpo inclina e a roda não sai do lugar. O encoder conta?
2. Uma roda perde pulsos. O que estraga mais, o rumo ou o avanço?
3. O giroscópio salva o rumo. E a posição?
4. Sem falha nenhuma, a fusão sempre ganha?
5. O filtro promete 95% e cobre 12%. Qual o defeito?

<details>

<summary>Respostas do treino</summary>

1. Conta, porque mede em relação ao corpo.
2. O rumo, que entorta todo o resto do caminho.
3. Só em parte: o avanço perdido não volta.
4. Não. No desvio, as rodas sozinhas erraram menos.
5. Ele confia demais em si mesmo.

</details>

## Exercícios

**1.** O robô está parado no chão e o corpo passa de 0° para +3°. O que o encoder conta? O que a correção faz?

<details>
<summary>Resposta 1</summary>

A roda não girou no mundo, então Δq = −3° = −0,0524 rad, ou −5,1 pulsos. Somando Δθ = +0,0524, o avanço dá zero. Sem a correção, o robô acharia que recuou 1,6 mm.

</details>

**2.** Um giroscópio parado mostra 0,6°/s. Depois de 10 s sem calibrar, qual é o erro de rumo? E a 1 m de distância, quanto isso desvia?

<details>
<summary>Resposta 2</summary>

6°. Andando 1 m com o rumo 6° errado, o desvio lateral é sen 6° = 0,105 m.

</details>

**3.** Por que a memória do desacordo guarda o sinal, e não o tamanho?

<details>
<summary>Resposta 3</summary>

O tamanho nunca é zero, porque sempre há ruído. Com sinal, o ruído se cancela na média e o viés sobra.

</details>

**4.** Um filtro promete 95% e cobre 100% das vezes. É melhor que um que cobre 95%?

<details>
<summary>Resposta 4</summary>

Não necessariamente. Ele provavelmente exagera a dúvida, dá peso demais às leituras ruidosas e entrega uma faixa larga e pouco útil. O bom é prometer 95% e cumprir perto de 95%.

</details>

**Próximo:** [LQR e LQG no R180](/r180/lqr-e-lqg/)
