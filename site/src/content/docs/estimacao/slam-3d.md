---
title: "6.11 · SLAM visual-inercial em 3D"
description: "Você dá uma volta no galpão e retorna à mesma porta. O mapa do robô mostra duas portas, a 20 cm uma da outra. Cada trecho foi medido direitinho; os errinhos é que se…"
---

Você dá uma volta no galpão e retorna à mesma porta. O mapa do robô mostra **duas** portas, a 20 cm uma da outra. Cada trecho foi medido direitinho; os errinhos é que se somaram.

Dá para corrigir o passado? Dá. E sem dar um susto no controle, que está usando a posição agora mesmo. Neste capítulo você transforma pixels em metros, casa pontos entre duas imagens, fecha uma volta e descobre o que fazer quando a câmera apaga. As contas da câmera são em 3D. O SLAM completo que a gente roda é no plano, para caber em um capítulo; no fim eu digo o que falta para o 3D inteiro.

**Antes de começar:** [Localização e SLAM](/estimacao/slam/), [IMU e filtro complementar](/estimacao/imu/), [Otimização: gradiente, Newton e Gauss–Newton](/controle/otimizacao/) e [Rotações em 3D](/bracos/rotacoes-3d/).

## Duas câmeras viram uma trena

Feche um olho, depois o outro. O dedo perto do nariz pula muito; a parede ao fundo quase não se mexe. Esse pulo é a **disparidade**.

Duas câmeras lado a lado, separadas pela **base** $B$, em metros, veem o mesmo ponto em colunas diferentes da imagem, $u_L$ e $u_R$. Com a **distância focal** $f$, em pixels, e a disparidade $d=u_L-u_R$, a semelhança de triângulos dá a posição do ponto no referencial da câmera:

$$
Z=\frac{fB}{d},\qquad X=\frac{(u-c_x)Z}{f},\qquad Y=\frac{(v-c_y)Z}{f}
$$

$Z$ é a profundidade, $X$ aponta para a direita e $Y$ para baixo. O ponto $(c_x,c_y)$ é o centro óptico da imagem. Isso vale para imagens **retificadas**: corrigidas pela [calibração](/visao/camera/), de modo que o mesmo ponto caia na mesma linha nas duas.

**Na mão.** $f=400$ px, $B=0{,}10$ m, $d=20$ px: $Z=400\times0{,}10/20=2$ m.

E se a disparidade errar um pouquinho? Derivando: $dZ/dd=-fB/d^2$. O $d^2$ embaixo é a má notícia: longe, onde $d$ é pequeno, meio pixel custa caro.

```python
F, BASE = 400, 0.10          # pixels, metros

def profundidade(d):
    return F * BASE / d

for d in (20, 5):
    z = profundidade(d)
    perto, longe = profundidade(d + 0.5), profundidade(d - 0.5)
    print(f"disparidade {d:2} px   Z = {z:.2f} m   "
          f"com meio pixel de erro: de {perto:.2f} a {longe:.2f} m")
```

```text
disparidade 20 px   Z = 2.00 m   com meio pixel de erro: de 1.95 a 2.05 m
disparidade  5 px   Z = 8.00 m   com meio pixel de erro: de 7.27 a 8.89 m
```

A 2 m, erro de 5 cm. A 8 m, quase um metro, e nem é simétrico. Pontos distantes continuam úteis para saber para onde o robô **girou**; só não confie neles como trena.

Afaste o ponto e compare as duas imagens. A barra laranja é a faixa de distâncias que o erro de pixel deixa em aberto:

<cena-3d nome="duas-cameras-uma-trena"></cena-3d>

## Quem é quem nas duas imagens?

A fórmula supõe que já sabemos qual ponto da esquerda corresponde a qual da direita. Essa **associação** é metade do problema.

Usaremos o ORB, da biblioteca OpenCV. Ele acha cantos na imagem e dá a cada um uma "impressão digital", o **descritor**. Depois casamos as digitais mais parecidas. O programa desenha um muro com bolinhas e desloca tudo 20 pixels, então sabemos a resposta certa.

```python
import cv2 as cv
import numpy as np

# um muro plano com 180 bolinhas, visto por duas câmeras
sorteio = np.random.default_rng(85)
esquerda = np.full((360, 640), 235, np.uint8)
for x, y, raio, cor in sorteio.integers([40, 30, 3, 5], [620, 330, 14, 210], (180, 4)):
    cv.circle(esquerda, (int(x), int(y)), int(raio), int(cor), -1)
direita = np.full_like(esquerda, 235)
direita[:, :-20] = esquerda[:, 20:]          # tudo anda 20 px para a esquerda

orb = cv.ORB_create(nfeatures=1200)
pontos_e, codigos_e = orb.detectAndCompute(esquerda, None)
pontos_d, codigos_d = orb.detectAndCompute(direita, None)
pares = cv.BFMatcher(cv.NORM_HAMMING, crossCheck=True).match(codigos_e, codigos_d)
bons, disparidades = [], []
for par in pares:
    xe, ye = pontos_e[par.queryIdx].pt
    xd, yd = pontos_d[par.trainIdx].pt
    if abs(ye - yd) <= 1 and xe > xd:
        bons.append(par)
        disparidades.append(xe - xd)
d = np.median(disparidades)
print("pares:", len(pares), "  aceitos:", len(bons))
print(f"disparidade mediana: {d:.1f} px   profundidade: {profundidade(d):.2f} m")
print("aceitos com erro maior que 1 px:", sum(abs(x - 20) > 1 for x in disparidades))
cv.imwrite("pares.png", cv.drawMatches(esquerda, pontos_e, direita, pontos_d, bons, None))
```

```text
pares: 839   aceitos: 747
disparidade mediana: 20.0 px   profundidade: 2.00 m
aceitos com erro maior que 1 px: 102
```

![Duas imagens de bolinhas lado a lado, com linhas ligando os pontos casados](/midia/slam-pares.png)

*A imagem que o programa grava: à esquerda uma câmera, à direita a outra. Rodado com OpenCV 5.1; a contagem pode mudar com a versão.*

Usamos a geometria como filtro: par bom fica na mesma linha e tem disparidade positiva. A mediana acertou em cheio. Mas olhe a última linha da saída: 102 dos 747 aceitos erram mais de 1 pixel, mesmo num mundo de desenho. A mediana aguenta; uma média ou um mínimos quadrados ingênuo sofreria. Num prédio com vinte janelas iguais, é pior.

Por isso um sistema real:

1. segue os pontos na imagem seguinte;
2. calcula a pose da câmera a partir deles, o problema **PnP**;
3. repete o cálculo com sorteios de poucos pontos e fica com a pose apoiada pela maioria, o **RANSAC**;
4. se quase ninguém concorda, diz "me perdi". É uma resposta honesta e útil.

Para usar fotos suas, elas precisam ser simultâneas, calibradas e retificadas. Se os centros ópticos das duas forem diferentes, desconte essa diferença da disparidade.

## Quando a câmera apaga

Entre uma imagem e outra, ou num corredor escuro, sobra a IMU. Desconte os vieses, gire a aceleração para o mapa e integre. No plano, com passo $h$:

$$
a_k=R\left(\psi_k+\tfrac{h}{2}\Omega_k\right)(a_k^{med}-b_a),\qquad\Omega_k=\omega_k^{med}-b_g
$$

$$
p_{k+1}=p_k+hv_k+\tfrac12h^2a_k,\qquad v_{k+1}=v_k+ha_k,\qquad\psi_{k+1}=\psi_k+h\Omega_k
$$

O ângulo no **meio** do intervalo é um capricho que reduz o erro quando o robô gira. Os vieses $b_a$ e $b_g$ são incógnitas também.

## Juntar tudo num problema só

O programa `p80.py` faz um SLAM pequeno e completo no plano. O robô dá uma volta de 8 s, com 16 marcos nas paredes, duas câmeras com base de 18 cm e uma IMU. **Entre 3,2 e 4,2 s a câmera fica cega.** O estimador não recebe o mapa.

Ele procura as poses $X$, os marcos $M$ e os vieses $b$ que menos contrariam todo mundo:

$$
\min_{X,M,b}\ \sum_k\left\|\frac{\text{erro da IMU}_k}{\sigma_{imu}}\right\|^2+\sum_{i,j}\left\|\frac{\pi(X_i,m_j)-z_{ij}}{0{,}4\ \text{px}}\right\|^2+\left\|\frac{b}{\sigma_b}\right\|^2
$$

$\pi(X_i,m_j)$ é a **reprojeção**: em que pixel o marco $j$ deveria aparecer, visto da pose $i$. Comparar em pixels é melhor que comparar metros triangulados, porque o ruído da câmera mora nos pixels. Assim os pontos distantes já entram com o peso certo.

E a volta fechando? Ninguém escreveu "a última pose é igual à primeira". Os mesmos marcos vistos no começo e no fim amarram as duas pontas.

| | Só IMU | IMU + câmeras |
|---|---:|---:|
| Erro no fim da volta | 18,0 cm | 0,33 cm |
| Maior erro | — | 2,6 cm |
| Erro típico dos marcos | — | 2,6 cm |

![Percurso circular com marcos ao redor; a trajetória da IMU se afasta da verdadeira](/midia/t80.png)

*Azul: marcos estimados. Dourado: só IMU. Verde: ajuste conjunto. As diferenças estão ampliadas 4 vezes. O "80" gravado é a numeração de uma edição anterior.* [Animação 3D](/midia/t80.mp4)

![Erro de posição no tempo: a IMU sozinha chega a 18 cm, o ajuste fica abaixo de 3](/midia/p80.png)

*As linhas tracejadas marcam o apagão da câmera. O verde passa por ele sem tropeçar, porque os marcos vistos depois corrigem também o passado.* [Animação 2D](/midia/p80.mp4)

O programa e os dados estão em [Projetos-77-82.zip](/midia/projetos-77-82.zip). Ele trapaceia em um ponto importante: recebe a associação correta entre pixel e marco.

Uma observação: a primeira pose fica **presa**. Sem âncora, você poderia transladar e girar o mapa inteiro, com a trajetória junto, e nenhuma medição reclamaria.

## Fechar a volta sem forçar a barra

Lembra do robô na linha, de [Localização e SLAM](/estimacao/slam/)? Vamos usá-lo de novo, para o problema caber na mão, e com uma pergunta nova: e se o reconhecimento não for certeza? Ele vai até 2 m e volta. A odometria diz que ele terminou em 0,20 m, mas a câmera reconheceu o ponto de partida.

São quatro passos igualmente duvidosos. Para tirar 0,20 m mudando cada um o mínimo possível, divida por igual: −0,05 m em cada.

E se o reconhecimento não for certeza? Então ele entra com peso finito:

```python
odometria = [0, 1, 2, 1.1, 0.2]
passos = np.diff(odometria)

def fechar(sigma_passo, sigma_volta):
    # incógnitas: posições 1 a 4; a posição 0 fica presa em zero
    A = np.array([[1, 0, 0, 0], [-1, 1, 0, 0], [0, -1, 1, 0], [0, 0, -1, 1], [0, 0, 0, 1.0]])
    b = np.append(passos, 0.0)               # última linha: "voltei ao zero"
    peso = 1 / np.array([sigma_passo] * 4 + [sigma_volta])
    x, *_ = np.linalg.lstsq(A * peso[:, None], b * peso)
    return np.append(0, x)

print("odometria:         ", np.array(odometria, float))
print("volta quase certa: ", fechar(0.05, 0.001).round(3))
print("volta duvidosa:    ", fechar(0.05, 0.10).round(3))
```

```text
odometria:          [0.  1.  2.  1.1 0.2]
volta quase certa:  [0.   0.95 1.9  0.95 0.  ]
volta duvidosa:     [0.    0.975 1.95  1.025 0.1  ]
```

![Posição por pose, antes e depois do fechamento](/midia/85.gif)

*Azul: odometria. Laranja: com o retorno imposto. A correção cresce ao longo do caminho. O "85" é de uma edição anterior.* [Vídeo · Fechamento de ciclo · 16 s](/midia/cap85.mp4) · [Código em Manim](/midia/fontes-manim-83-88.zip), classe `Cap85`.

Em 3D, os passos viram transformações entre poses, com rotação, e a conta é repetida até convergir. A ideia é esta. O perigo também: fechar com a porta **errada** entorta um mapa que estava certo. Exija que várias imagens seguidas confirmem a geometria.

## O robô não pode esperar

Com câmera a 30 imagens por segundo, há 33,3 ms para cada uma. Um atraso contamina a seguinte:

```python
PRAZO = 1000 / 30            # ms, câmera a 30 imagens por segundo
fila = 0.0
for quadro, tempo in enumerate([19, 24, 28, 51, 20], 1):
    latencia = fila + tempo
    print(f"quadro {quadro}   conta {tempo} ms   latência {latencia:5.2f} ms   "
          f"{'ATRASOU' if latencia > PRAZO else 'no prazo'}")
    fila = max(0, latencia - PRAZO)
```

```text
quadro 1   conta 19 ms   latência 19.00 ms   no prazo
quadro 2   conta 24 ms   latência 24.00 ms   no prazo
quadro 3   conta 28 ms   latência 28.00 ms   no prazo
quadro 4   conta 51 ms   latência 51.00 ms   ATRASOU
quadro 5   conta 20 ms   latência 37.67 ms   ATRASOU
```

O quadro 5 foi rápido e atrasou assim mesmo, por culpa da fila. Daí a divisão em dois ritmos:

```mermaid
flowchart LR
  I["IMU<br/>centenas de Hz"] --> L["janela local<br/>poses, velocidades, vieses"]
  C["câmeras<br/>30 Hz"] --> L
  L -->|"odometria sem saltos"| K["controle"]
  L --> G["grafo global<br/>procura voltas"]
  G -->|"correção mapa → odometria"| N["planejador"]
```

A **janela local** otimiza só os últimos instantes, rápido. O **grafo global** procura voltas com calma. Quando acha uma, a correção entra na transformação entre mapa e odometria, e não na posição que o controle usa. Um salto de 20 cm no mapa não pode virar uma acelerada no motor.

## Onde isso falha

- **Parede branca, escuro, borrão.** Sem cantos, sem associação. Sobra a IMU, por poucos segundos.
- **Relógios desalinhados.** Câmera e IMU precisam da mesma base de tempo e da transformação fixa entre elas, a **calibração extrínseca**.
- **Coisas que andam.** Pessoas e portas quebram a hipótese de mundo parado. Uma perda robusta reduz o estrago.
- **O exemplo integrado é plano**, com associação conhecida. A versão 3D completa estima também a direção da gravidade e as rotações. Para estudar sistemas prontos: [ORB-SLAM3](https://arxiv.org/abs/2007.11898) e [OpenVINS](https://docs.openvins.com/index.html).

Ao avaliar, meça idade da pose, percentis de latência, perdas de rastreio e erro contra uma referência independente.

## Experimento

Em `fechar`, dê ao terceiro passo um $\sigma$ dez vezes maior, como se a roda tivesse patinado ali. Onde a correção vai parar? Preveja antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Quase toda no terceiro passo. Com a volta quase certa, o caminho vai de `0, 0.95, 1.9, 0.95, 0` para `0, 0.998, 1.996, 0.902, 0`.

Antes, os quatro passos dividiam a culpa. Agora quem patinou paga quase sozinho.

</details>

## Treino rápido

1. f = 500 px, base de 0,2 m e disparidade de 50 px. Qual a distância?
2. O ponto foi para o dobro da distância. E o erro?
3. O que melhora a trena: câmeras mais juntas ou mais separadas?
4. A câmera ficou cega por 1 s. Quem segura a posição?
5. O SLAM achou a volta e corrigiu 20 cm. Onde essa correção entra?

<details>

<summary>Respostas do treino</summary>

1. 500 × 0,2/50 = 2 m.
2. Quatro vezes maior.
3. Mais separadas.
4. A IMU.
5. Na transformação entre mapa e odometria, não na posição que o controle usa.

</details>

## Exercícios

**1.** No robô do galpão, $f=240$ px e $B=0{,}18$ m. Qual a profundidade com disparidade 12 px? E com 6? Quanto muda a sensibilidade?

<details>

<summary>Resposta 1</summary>

$fB=43{,}2$. Com 12 px, 3,6 m, e a sensibilidade é $43{,}2/144=0{,}3$ m por pixel. Com 6 px, 7,2 m e 1,2 m por pixel: dobrou a distância, quadruplicou o erro.

</details>

**2.** Cada câmera tem ruído independente de 0,4 px. Qual o desvio da profundidade a 3,6 m?

<details>

<summary>Resposta 2</summary>

A diferença de dois ruídos independentes tem desvio $0{,}4\sqrt2=0{,}566$ px. Vezes 0,3 m por pixel: uns 17 cm.

</details>

**3.** Duas câmeras calibradas medem metros. Por que não sabem onde fica o norte?

<details>

<summary>Resposta 3</summary>

A base conhecida dá a escala. Mas girar o mapa e todas as poses pelo mesmo ângulo não muda nenhum pixel. O norte precisa vir de fora, como bússola ou GPS.

</details>

**4.** Quantas incógnitas tem o ajuste com 41 poses de 5 números, 16 marcos no plano e 3 vieses?

<details>

<summary>Resposta 4</summary>

A primeira pose é a âncora. Sobram $40\times5+16\times2+3=235$. Os 147 pares de pixels dão 294 equações, somadas às da IMU e dos vieses.

</details>

Mais ensaios em [Caderno de verificação](/apendices/verificacao/).

**Próximo:** [6.12 · Sensores imperfeitos e perda de posição](/estimacao/sensores-imperfeitos/)
