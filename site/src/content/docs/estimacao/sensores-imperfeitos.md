---
title: "6.12 · Sensores imperfeitos e perda de posição"
description: "O drone fica três segundos sem receptor de posição. O sinal volta e a primeira leitura diz: \"você está 3 metros à frente\". Se o filtro acreditar, o controlador vai…"
---

O drone fica três segundos sem receptor de posição. O sinal volta e a primeira leitura diz: "você está 3 metros à frente". Se o filtro acreditar, o controlador vai dar ré para corrigir um movimento que **nunca aconteceu**.

Mas e se for verdade? Depois de três segundos às cegas, um pouco de erro é esperado. Como separar uma surpresa razoável de um absurdo? E o que acontece quando o filtro fica tão convencido que chama a verdade de absurdo?

**Antes de começar:** [Filtro de Kalman](/estimacao/kalman/), [Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/) e [Estimação de atitude](/estimacao/atitude/).

## Quanto se erra no escuro?

Sem posição, sobra somar acelerações. Um **viés** constante, por menor que seja, é integrado duas vezes:

$$
e_p(t)=e_p(0)+e_v(0)\,t+\tfrac12\,b_a\,t^2
$$

**Na mão.** Viés de 0,02 m/s² por 3 s: $0{,}5\times0{,}02\times9=0{,}09$ m. Em 30 s, seriam 9 m. Dez vezes o tempo, cem vezes o erro.

O filtro sabe disso? Só se você contou para ele. A covariância $P$ precisa crescer no escuro pelo menos tanto quanto o erro de verdade.

## Medir a surpresa

A inovação e a NIS são as do [Filtro de Kalman](/estimacao/kalman/). O que falta é decidir **onde cortar**.

A **inovação** é a diferença entre o que o sensor disse e o que o filtro esperava: $\nu=z-h(\hat x)$. Três metros é muito? Depende da dúvida. Por isso dividimos pela incerteza da própria inovação, que soma a da previsão e a do sensor:

$$
S=HP^-H^\top+V,\qquad\text{NIS}=\nu^\top S^{-1}\nu
$$

$V$ é a covariância do ruído do sensor, o $R$ do Kalman. Usamos outra letra porque, no fim do capítulo, $R$ será a rotação. NIS é *normalized innovation squared*. Com uma medida só, é $(\nu/\sigma)^2$: quantos desvios-padrão, ao quadrado.

**Na mão.** Uma inovação de 0,5 m:

- com desvio total de 0,1 m: NIS $=25$. Cinco desvios. Suspeito.
- com desvio total de 0,2 m: NIS $=6{,}25$. Aceitável.

O mesmo meio metro, dois veredictos.

Se o modelo estiver certo e os erros forem gaussianos, a NIS segue uma distribuição conhecida, a **qui-quadrado**. Ela dá o limite para barrar só 1 leitura boa a cada 1000:

| Números medidos de uma vez | Limite de 99,9% |
|---:|---:|
| 1 | 10,83 |
| 3 | 16,27 |

Comparar com esse limite é o **portão**: passou, usa; não passou, ignora aquela medida e segue com as outras.

## Um voo em uma dimensão

O programa integra a aceleração e corrige com posição. O receptor some de 4 a 7 s, e a primeira leitura da volta vem 3 m errada. O sensor de aceleração tem um viés de 0,02 m/s², que o filtro **não** conhece; ele só recebeu uma folga no ruído do modelo.

```python
import numpy as np

H = 0.05                                   # s entre leituras de posição
SIGMA_POS = 0.025                          # m, ruído do receptor
LIMITE = 10.83                             # 99,9% para uma medida só

def voar(portao, ruido_modelo=0.15, fim_apagao=7.0, vies=0.02, pulo=3.0, tempo=12.0):
    rng = np.random.default_rng(74)
    F = np.array([[1, H], [0, 1]])
    G = np.array([H * H / 2, H])
    Q = np.outer(G, G) * ruido_modelo ** 2
    real = np.zeros(2)                     # posição e velocidade
    x = np.zeros(2)                        # estimativa
    P = np.diag([0.01, 0.01]) ** 2
    historia = []
    for k in range(round(tempo / H)):
        t = k * H
        nis, usou = np.nan, False
        if not 4.0 <= t < fim_apagao:
            z = real[0] + rng.normal(0, SIGMA_POS)
            if abs(t - fim_apagao) < H / 2:
                z += pulo                  # primeira leitura vem errada
            inovacao = z - x[0]
            S = P[0, 0] + SIGMA_POS ** 2
            nis = inovacao ** 2 / S
            if nis < LIMITE or not portao:
                usou = True
                K = P[:, 0] / S
                x = x + K * inovacao
                P = P - np.outer(K, P[0])
        historia.append([t, x[0] - real[0], np.sqrt(P[0, 0]), nis, usou])
        aceleracao = np.sin(t)
        real = F @ real + G * aceleracao
        medida = aceleracao + vies + rng.normal(0, 0.02)
        x = F @ x + G * medida
        P = F @ P @ F.T + Q
    return np.array(historia)

for nome, portao in [("com portão", True), ("sem portão", False)]:
    h = voar(portao)
    volta = np.argmin(np.abs(h[:, 0] - 7.0))
    print(f"{nome}   NIS na volta {h[volta, 3]:8.1f}   maior erro {np.abs(h[:, 1]).max():.3f} m   "
          f"erro final {abs(h[-1, 1]):.3f} m")
```

```text
com portão   NIS na volta    450.4   maior erro 0.131 m   erro final 0.001 m
sem portão   NIS na volta    450.4   maior erro 2.896 m   erro final 0.001 m
```

NIS de 450 contra um limite de 10,83: barrada. Sem o portão, o filtro engoliu quase os 3 metros. Repare que o erro **final** é igual nos dois: quem olhar só o fim do voo não verá o susto do meio.

Enquanto a posição não vem, não repetimos a última leitura. Repeti-la seria contar ao filtro, 20 vezes por segundo, que o drone está parado. Falta de dado é falta de dado.

E a incerteza acompanhou o erro?

```python
h = voar(True)
for t in (3.9, 5.0, 6.0, 6.95, 7.5):
    linha = h[np.argmin(np.abs(h[:, 0] - t))]
    print(f"t = {linha[0]:4.2f} s   erro {100 * linha[1]:5.1f} cm   incerteza {100 * linha[2]:4.1f} cm")
```

```text
t = 3.90 s   erro   0.6 cm   incerteza  1.0 cm
t = 5.00 s   erro   2.8 cm   incerteza  4.0 cm
t = 6.00 s   erro   6.8 cm   incerteza  8.2 cm
t = 6.95 s   erro  12.8 cm   incerteza 13.0 cm
t = 7.50 s   erro   0.5 cm   incerteza  1.1 cm
```

Cresceram juntos. É o que faz o portão funcionar.

## O filtro que não aceita a verdade

Agora o lado sombrio. Nenhuma leitura errada, apagão de 5 s e um viés maior. Só muda a folga que demos ao modelo:

```python
for nome, ruido in [("incerteza folgada", 0.30), ("filtro convencido", 0.05)]:
    h = voar(True, ruido_modelo=ruido, fim_apagao=9.0, vies=0.06, pulo=0.0, tempo=20.0)
    depois = h[h[:, 0] >= 9.0]
    print(f"{nome}   leituras boas aceitas: {depois[:, 4].mean():4.0%}   erro final {abs(h[-1, 1]):.2f} m")
```

```text
incerteza folgada   leituras boas aceitas: 100%   erro final 0.01 m
filtro convencido   leituras boas aceitas:   0%   erro final 8.67 m
```

![À esquerda, a leitura errada engana o filtro sem portão; à direita, o filtro convencido se afasta para sempre](/midia/portao-nis.png)

*Gráficos gerados com o código deste capítulo. A faixa cinza é o tempo sem posição.*

O filtro convencido voltou do apagão errado, mas com pouca dúvida. A primeira leitura boa pareceu absurda e foi barrada. A segunda também. Ele rejeitou a verdade **todas** as vezes e foi embora, cheio de confiança.

Por isso, um portão nunca vai sozinho:

1. Conte rejeições seguidas. Muitas em sequência dizem "quem está errado sou eu".
2. Registre a duração da perda e acompanhe $P$.
3. Defina um modo degradado e um reinício apoiado por **outra** fonte.
4. Estime o viés, em vez de só dar folga ao ruído.

Provoque os dois desastres, o de aceitar tudo e o de não aceitar nada:

<cena-3d nome="portao-do-filtro"></cena-3d>

## A versão do drone completo

Em três dimensões, a orientação é uma rotação, e não dá para somar rotações como se somam metros. A saída é o **filtro de estado de erro** de [Estimação de atitude](/estimacao/atitude/), agora com 15 pequenos erros em vez de seis: entram também posição, velocidade e o viés do acelerômetro.

$$
R=\hat R\,\exp([\delta\theta]_\times),\qquad\delta x=(\delta p,\ \delta v,\ \delta\theta,\ \delta b_g,\ \delta b_a)
$$

Os símbolos são os mesmos de lá. A IMU mede a taxa de giro $\omega$ e a força específica $f$, e a velocidade segue $\dot v=Rf-g\,e_3$, com z para cima. Trocando $\exp$ por $I+[\delta\theta]_\times$ e usando $\delta\theta\times f=-f\times\delta\theta$:

$$
\delta\dot p=\delta v,\qquad\delta\dot v=-\hat R[f]_\times\delta\theta-\hat R\,\delta b_a,\qquad\delta\dot\theta=-[\omega]_\times\delta\theta-\delta b_g
$$

A equação do meio conta uma história: errar a **inclinação** faz a gravidade vazar para o lado e virar aceleração fantasma. Um grau de erro vale $9{,}81\sin1°=0{,}17$ m/s², oito vezes o viés do nosso exemplo.

No ensaio, a IMU roda a 200 Hz. A cada 50 ms chegam posição, barômetro e atitude, sete números. No apagão, o programa **remove** as três linhas de posição de $H$, $V$ e da inovação e corrige com as quatro restantes. O portão testa só o bloco de posição, com limite 16,27. Se ele barrar, altitude e atitude continuam corrigindo.

Após a correção, a covariância usa a forma de Joseph, que resiste melhor a arredondamentos, mais um pequeno ajuste $G$, porque o ângulo de referência mudou:

$$
A=I-KH,\qquad P^+=G\,(AP^-A^\top+KVK^\top)\,G^\top
$$

O bloco angular de $G$ é $I-\tfrac12[\delta\theta]_\times$; o resto é identidade.

Rodando o mesmo voo, com a mesma semente e o mesmo pulso de vento:

| | NIS da leitura errada | Maior erro de posição |
|---|---:|---:|
| Com portão | 296 | 3,5 cm |
| Sem portão | 296 | 2,98 m |

![Erro de posição no tempo: pico de 3 m sem rejeição e linha quase reta com rejeição](/midia/p74.png)

*Verde: com rejeição. Dourado: sem. As linhas tracejadas marcam o apagão, de 4 a 7 s. O "74" gravado é a numeração de uma edição anterior.* [Animação 2D](/midia/p74.mp4)

![Trajetória do drone em 3D, com posição verdadeira e estimada](/midia/t74.png)

*Verde: posição verdadeira. Dourado: estimativa.* [Animação 3D](/midia/t74.mp4)

O programa é o `p74.py`, em [Projetos-71-76.zip](/midia/projetos-71-76.zip). Ele traz tudo que o controlador precisa sem espiar a posição verdadeira.

Um detalhe para não se enganar: o gráfico mostra erro de **estimativa**. O drone pode saber muito bem onde está e, mesmo assim, estar longe de onde deveria. Meça os dois.

## Onde isso falha

- **Erro que cresce devagar.** Um receptor que deriva 1 cm por leitura passa pelo portão todas as vezes e arrasta o filtro junto.
- **Perda total.** Aqui a atitude continuou chegando. Sem ela, o rumo e os vieses do giroscópio também derivam.
- **Limite copiado.** O 16,27 vale para três números. Para outro sensor, use a dimensão dele.
- **Rejeitar não conserta.** O portão evita o susto; não diz o que quebrou. Para decidir isso, veja [Falhas de sensores e atuadores](/robo-real/falhas/).

## Experimento

Chame `voar(True, pulo=0.3)`. A leitura 30 cm errada passa pelo portão? Preveja usando a incerteza de 13 cm no fim do apagão. Depois tente `pulo=0.6`.

<details>

<summary>O que acontece</summary>

A de 60 cm é barrada (NIS de 11,8) e o voo segue como se nada fosse. A de 30 cm **passa** (NIS de 1,5), e é ela que faz o estrago. O filtro acredita, anda 30 cm e fica com pouca dúvida. A leitura seguinte, que é boa, agora parece absurda: NIS de 75. Barrada. A próxima também. No fim do voo, só 1% das leituras foi aceito e o erro passou de 1 m, ainda crescendo.

O erro pequeno derrubou o filtro e o grande não. É mais um motivo para contar rejeições seguidas.

</details>

## Treino rápido

1. Viés de 0,1 m/s² por 2 s. Qual o erro de posição?
2. Dobrou o tempo no escuro. E o erro do viés?
3. Inovação de 0,3 m com desvio total de 0,1 m. Passa no portão de 10,83?
4. O sensor sumiu. Repito a última leitura?
5. Vinte rejeições seguidas. De quem desconfiar primeiro?

<details>

<summary>Respostas do treino</summary>

1. 0,2 m.
2. Quatro vezes maior.
3. Passa: NIS de 9.
4. Não. Falta de dado não é dado.
5. Do filtro.

</details>

## Exercícios

**1.** Viés de 0,05 m/s² e 4 s sem posição. Qual o erro, partindo de zero?

<details>

<summary>Resposta 1</summary>

$0{,}5\times0{,}05\times16=0{,}4$ m. E a velocidade fica errada em $0{,}05\times4=0{,}2$ m/s.

</details>

**2.** A inovação foi (0,3; 0; 0,4) m, com desvio total de 0,1 m em cada eixo, independentes. Passa?

<details>

<summary>Resposta 2</summary>

NIS $=3^2+0+4^2=25$. São três números, limite 16,27: barrada.

</details>

**3.** Por que não usar 16,27 para testar só o barômetro?

<details>

<summary>Resposta 3</summary>

Ele mede um número só. O limite de mesma taxa de alarme falso é 10,83. Com 16,27, o portão ficaria frouxo e deixaria passar erros de até 4 desvios.

</details>

**4.** Seu portão rejeitou 40 leituras seguidas. Quais as duas explicações, e como decidir?

<details>

<summary>Resposta 4</summary>

Ou o sensor quebrou, ou o filtro divergiu. Compare com uma terceira fonte, como odometria visual ou das rodas. Veja se as leituras rejeitadas concordam **entre si**: um sensor sadio conta uma história coerente. Enquanto não decidir, reduza a velocidade.

</details>

**Próximo:** [7.1 · MuJoCo: construir e testar um robô](/robo-real/mujoco/)
