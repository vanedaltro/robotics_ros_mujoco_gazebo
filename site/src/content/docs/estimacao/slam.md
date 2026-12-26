---
title: "6.10 · Localização e SLAM"
description: "O robô dá uma volta completa e estaciona no ponto de partida. A odometria discorda: para ela, ele parou a 75 centímetros dali. Você olha para o chão, olha para o…"
---

O robô dá uma volta completa e estaciona no ponto de partida. A odometria discorda: para ela, ele parou a 75 centímetros dali. Você olha para o chão, olha para o gráfico, e um dos dois está errado.

A tentação é arrumar só a última posição. Aí o mapa ganha um rasgo: o robô teria se teletransportado 75 cm no passo final. O erro nasceu aos pouquinhos, ao longo da volta inteira. Como devolver cada pedacinho para o lugar certo?

**Antes de começar:** [odometria](/robos-moveis/odometria/), [mínimos quadrados](/matematica/minimos-quadrados/) e [ruído e desvio padrão](/estimacao/ruido-e-calibracao/).

## Localizar, mapear ou os dois?

Com o mapa pronto, descobrir onde você está é **localização**, o que as [partículas](/estimacao/particulas/) acabaram de fazer. Com a posição conhecida, desenhar o mapa é **mapeamento**. Fazer os dois juntos, sem conhecer nenhum, é **SLAM** (*simultaneous localization and mapping*).

Parece o ovo e a galinha, e é. A saída é tratar tudo como uma única lista de incógnitas e procurar a combinação que melhor explica todas as medidas ao mesmo tempo.

## Molas entre os pontos

Imagine cada medida como uma mola. A odometria diz "entre as posições 7 e 8 há tantos centímetros", e isso é uma mola entre 7 e 8. A distância até um marco é outra mola. E a frase "já estive aqui", quando o robô reconhece o ponto de partida, é uma mola ligando a última posição à primeira. Solte tudo e deixe as molas se acomodarem.

Esse desenho se chama **grafo de fatores**.

Vamos num caso de uma linha só. O robô anda 1 m para a frente e depois volta. A odometria diz +1,00 e −0,90, e ele reconhece o ponto de partida. Falta explicar 0,10 m. Com três medidas igualmente confiáveis, chame as posições de $p_1$ e $p_2$, com $p_0=0$, e minimize

$$
(p_1-1)^2+(p_2-p_1+0{,}9)^2+p_2^2
$$

Derivando e igualando a zero, sai $p_1\approx0{,}967$ e $p_2\approx0{,}033$. Cada mola engoliu um terço do erro. Ninguém levou a culpa sozinho.

## O problema de verdade

São 61 posições numa elipse e três marcos. A primeira posição é conhecida e serve de âncora. Restam 60 × 2 + 3 × 2 = 126 incógnitas.

Cada diferença entre o previsto e o medido, o **resíduo**, é dividida pelo desvio padrão do sensor. Assim 2 cm de erro num sensor bom pesam mais que 2 cm num sensor ruim:

$$
r^{odo}_k=\frac{p_{k+1}-p_k-u_k}{0{,}02},\qquad
r^{dist}_{kj}=\frac{\|p_k-l_j\|-d_{kj}}{0{,}04},\qquad
r^{ciclo}=\frac{p_{60}-p_0}{0{,}03}
$$

Aqui $u_k$ é o deslocamento lido pela odometria, $l_j$ é o marco $j$ e $d_{kj}$ a distância medida até ele, sempre em metros. São 120 equações de odometria, 63 de distância e 2 de ciclo.

Uma simplificação importante: a odometria já vem nos eixos do mundo. Num robô real o rumo também é incógnita, e é ele que mais estraga a odometria.

![Verde mostra a odometria. Dourado mostra a trajetória ajustada.](/midia/t64.png)

[Vídeo 3D · Fechar o ciclo reduz a deriva](/midia/t64.mp4)

### Por que isso é rápido

Para melhorar o palpite, a gente lineariza os resíduos, $r(z+\delta)\approx r(z)+J\delta$, e resolve mínimos quadrados para o passo $\delta$:

$$
J^{\mathsf T}J\,\delta=-J^{\mathsf T}r
$$

É o método de **Gauss–Newton**. Cada mola toca só dois pontos, então $J$ é quase toda feita de zeros. Bibliotecas de SLAM vivem de explorar esses zeros.

A linha de $J$ de uma distância é bonita. Com $\Delta=p-l$, a derivada de $\|\Delta\|$ é $\Delta^{\mathsf T}/\|\Delta\|$: um vetor unitário que aponta do marco para o robô. Andar nessa direção muda a distância. Andar de lado não muda nada, em primeira ordem. Uma distância sozinha não enxerga o movimento lateral, e por isso é bom ter marcos espalhados.

## O código

```python
import numpy as np
from scipy.optimize import least_squares

rng = np.random.default_rng(3)
angulo = np.linspace(0, 2 * np.pi, 61)
verdade = np.c_[3 * np.cos(angulo), 2 * np.sin(angulo)]            # m, volta completa
marcos_reais = np.array([[0, 0], [2, -1], [-2, 1]])                # m

# O que o robô mede
vies = np.array([0.012, -0.006])                                   # m por passo
odometria = np.diff(verdade, axis=0) + vies + rng.normal(0, 0.02, (60, 2))
instantes = np.arange(0, 61, 3)
distancias = np.linalg.norm(verdade[instantes, None] - marcos_reais, axis=2)
distancias = distancias + rng.normal(0, 0.04, distancias.shape)

# Palpite inicial: somar a odometria
so_odometria = np.vstack([verdade[0], verdade[0] + np.cumsum(odometria, axis=0)])
palpite_marcos = np.array([[0.1, 0.2], [2.2, -1.2], [-1.8, 0.8]])

def separar(z):
    posicoes = np.vstack([verdade[0], z[:120].reshape(60, 2)])     # a 1ª é conhecida
    return posicoes, z[120:].reshape(3, 2)

def residuos(z):
    posicoes, marcos = separar(z)
    previstas = np.linalg.norm(posicoes[instantes, None] - marcos, axis=2)
    r_odometria = (np.diff(posicoes, axis=0) - odometria) / 0.02
    r_distancia = (previstas - distancias) / 0.04
    r_ciclo = (posicoes[-1] - posicoes[0]) / 0.03                  # "já estive aqui"
    return np.r_[r_odometria.ravel(), r_distancia.ravel(), r_ciclo]

inicio = np.r_[so_odometria[1:].ravel(), palpite_marcos.ravel()]
ajuste = least_squares(residuos, inicio, loss="soft_l1", max_nfev=50)
posicoes, marcos = separar(ajuste.x)

erro_antes = np.linalg.norm(so_odometria - verdade, axis=1)
erro_depois = np.linalg.norm(posicoes - verdade, axis=1)
print("incógnitas:", ajuste.x.size, " equações:", residuos(inicio).size)
print(f"erro no fim:    {erro_antes[-1]:.3f} m -> {erro_depois[-1]:.3f} m")
print(f"pior da volta:  {erro_antes.max():.3f} m -> {erro_depois.max():.3f} m")
print("marcos estimados:\n", marcos.round(2))
```

```
incógnitas: 126  equações: 185
erro no fim:    0.746 m -> 0.041 m
pior da volta:  0.761 m -> 0.098 m
marcos estimados:
 [[ 0.01 -0.05]
 [ 2.03 -1.05]
 [-1.97  0.98]]
```

Os 75 cm viraram 4. Não comemore só com esse número: a mola do ciclo puxa justamente o último ponto, então ele fica bonito de qualquer jeito. O dado honesto é o pior erro da volta inteira, que caiu de 76 cm para 10 cm. Os marcos saíram com erro de poucos centímetros.

![Erro da odometria em verde e do ajuste conjunto em laranja.](/midia/p64.png)

[Vídeo 2D · Fechar o ciclo reduz a deriva](/midia/p64.mp4) · modelo completo em `p64.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro.

## E se ele reconhecer o lugar errado?

Corredor de hotel: todas as portas iguais. O robô chega à posição 60 e jura que voltou à posição 30, do outro lado da elipse. Trocando `posicoes[0]` por `posicoes[30]` na mola do ciclo, o resultado é:

| Mola do ciclo | Perda | Erro no fim |
|---|---|---|
| certa | `soft_l1` | 0,041 m |
| nenhuma | `soft_l1` | 0,084 m |
| falsa | `soft_l1` | 0,066 m |
| falsa | `linear` (quadrado puro) | 3,490 m |

Com o quadrado puro, uma única mentira arrasta o mapa por três metros e meio, porque erro grande ao quadrado grita mais alto que todo mundo. A perda `soft_l1` cresce em linha reta para resíduos grandes, e a mentira perde a votação. Isso se chama **estimação robusta**. (Não leia 0,066 contra 0,084 como "a mola falsa ajudou": é um sorteio só e um ponto só. O que a tabela mostra é que a mentira não mandou.)

Esta cena resolve o mesmo problema, com as mesmas medidas. As quatro linhas da tabela estão nos dois botões.

<cena-3d nome="slam-fechar-a-volta"></cena-3d>

Repare também na segunda linha: sem fechar o ciclo, só com os marcos, o resultado já é bom. Eles viram o robô a volta inteira.

**Experimento.** Apague a mola do ciclo e deixe só um marco. Preveja o que acontece com a posição lateral e rode.

<details>

<summary>O que aconteceu aqui</summary>

O erro no fim vai de 4 para 16 cm, e o lateral, de quase zero para 12 cm. Um marco só dá uma distância, e distância não diz direção: o desenho inteiro pode girar em volta dele.

Os outros dois marcos vão parar em qualquer lugar, porque ninguém mais os mede.

</details>

## De distâncias para câmeras

Com câmera, a medida deixa de ser metro e vira pixel. Leve o marco para o referencial da câmera, com coordenadas $(X,Y,Z)$ e $Z$ para a frente, e projete:

$$
u=f_x\frac XZ+c_x,\qquad v=f_y\frac YZ+c_y
$$

O resíduo passa a ser a diferença em pixels. O resto da máquina é igual. Surgem dois problemas novos: associar cada ponto da imagem ao marco certo e descobrir a escala, já que uma câmera só não distingue casa de maquete. Isso continua em [SLAM visual-inercial em 3D](/estimacao/slam-3d/).

## Onde isso falha

O método parte de um palpite e desce. Palpite muito ruim cai num vale errado. E a perda robusta segurou **uma** mola falsa aqui; várias mentiras que concordam entre si vencem qualquer votação. Verifique o reconhecimento de lugar antes de criar a mola.

## Treino rápido

1. Três molas iguais e 9 cm de erro para repartir. Quanto fica em cada uma?
2. O mapa está pronto e falta a posição. Que problema é esse?
3. Marco a (0, 2) m do robô. Andar para o lado muda a distância?
4. Uma mola falsa e perda quadrática. O que acontece?
5. Por que prender a primeira posição?

<details>

<summary>Respostas do treino</summary>

1. 3 cm.
2. Localização.
3. Quase nada.
4. Ela arrasta o mapa inteiro.
5. Sem isso, o mapa todo pode escorregar sem nenhuma medida reclamar.

</details>

## Exercícios

**1.** No exemplo de uma linha, o que muda se a mola do ciclo for muito mais rígida que as outras?

<details>

<summary>Resposta 1</summary>

p₂ vai para 0 e as duas molas de odometria dividem os 0,10 m: p₁ ≈ 0,95.

</details>

**2.** Um robô está a Δ = (3, 4) m do marco e o desvio da distância é 0,04 m. Qual a linha do Jacobiano para a posição e para o marco?

<details>

<summary>Resposta 2</summary>

O vetor unitário é (0,6; 0,8). Dividido por 0,04 dá (15, 20) por metro. Para o marco, o oposto: (−15, −20).

</details>

**3.** Por que fixar a primeira posição? O que acontece se ela for liberada?

<details>

<summary>Resposta 3</summary>

Empurrar todos os pontos e marcos pelo mesmo vetor não muda nenhum resíduo. Sobram duas direções livres, e a solução fica boiando no mapa.

</details>

**4.** Quanto erro o viés da odometria acumularia sozinho em 60 passos?

<details>

<summary>Resposta 4</summary>

60 × (0,012; −0,006) = (0,72; −0,36) m, com tamanho de 0,805 m. Nesta realização o ruído compensou um pouco e o erro final foi 0,746 m.

</details>

**Próximo:** [6.11 · SLAM visual-inercial em 3D](/estimacao/slam-3d/)
