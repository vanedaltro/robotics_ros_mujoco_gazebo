---
title: "3.3 · Odometria e o erro que se acumula"
description: "Venda os olhos e atravesse a sala contando passos. Nos primeiros metros você sabe onde está. Lá pelo décimo, a sua canela descobre a mesinha de centro. O robô que se…"
---

Venda os olhos e atravesse a sala contando passos. Nos primeiros metros você sabe onde está. Lá pelo décimo, a sua canela descobre a mesinha de centro. O robô que se localiza só pelas rodas vive assim o tempo todo.

**Dá para saber onde o robô está só contando giros de roda?** Dá, por um tempo. Cada passo soma um deslocamento pequeno à pose anterior, e isso se chama **odometria**. O problema é que os erros também são somados, e um erro de rumo estraga todos os passos seguintes.

**Antes de começar:** [duas rodas, uma curva](/robos-moveis/base-diferencial/), a ideia de [integral como soma](/matematica/integrais/) e, na segunda metade, [média e variância](/matematica/probabilidade/).

## O que o encoder conta

O **encoder** é um contador de giro preso ao eixo. Se ele dá 2048 pulsos por volta, cada pulso vale $2\pi/2048$ rad. Em uma roda de 10 cm de raio, são 0,31 mm de chão por pulso. Precisão ótima. Guarde essa informação, porque ela vai decepcionar você daqui a pouco.

Entre duas leituras, a roda direita girou $\Delta_D$ e a esquerda $\Delta_E$, em radianos. As fórmulas da base diferencial valem também para esses pedacinhos:

$$
\Delta s=\frac{r(\Delta_D+\Delta_E)}{2},\qquad \Delta\psi=\frac{r(\Delta_D-\Delta_E)}{d}
$$

$\Delta s$ é o avanço em metros e $\Delta\psi$ é a mudança de rumo em radianos.

## Um arco no lápis

Rodas a 7 e 3 rad/s, $r$ = 0,1 m, $d$ = 0,4 m. Já sabemos: 0,5 m/s de avanço, 1 rad/s de guinada, raio de 0,5 m. Partindo da origem, apontando para x, por $\pi/2$ segundos, o robô gira 90° e percorre um quarto de círculo de raio 0,5 m com centro em (0; 0,5). Termina em **(0,5; 0,5) m**, apontando para y.

Guarde esse gabarito. Agora vamos ver se um programa que anda em passinhos chega ao mesmo lugar.

## Para que lado somar o passo?

Durante o passo, o robô vira. Em que rumo projetar o avanço? Existem três respostas:

1. **No rumo do início.** Fácil, mas atrasado: ignora que o robô virou.
2. **No rumo do meio do passo**, $\psi+\Delta\psi/2$. Muito melhor pelo mesmo preço.
3. **No arco exato.** Se a velocidade é constante no passo, dá para integrar.

Para o arco exato, o rumo é $\psi_i+\omega t$ e a posição é a integral da velocidade:

$$
\Delta x=\int_0^{\Delta t}v\cos(\psi_i+\omega t)\,dt=\frac v\omega\left(\operatorname{sen}\psi_f-\operatorname{sen}\psi_i\right),\qquad
\Delta y=\frac v\omega\left(\cos\psi_i-\cos\psi_f\right)
$$

Os índices $i$ e $f$ são início e fim. Quando $\omega$ vai a zero aparece 0/0, mas o limite é bem-comportado: o avanço reto $v\,\Delta t$. Para não esbarrar nisso no código, use a forma equivalente. A linha reta entre as pontas do arco (a corda) aponta no rumo do meio e mede

$$
\Delta s\;\frac{\operatorname{sen}(\Delta\psi/2)}{\Delta\psi/2}
$$

Para giros pequenos, essa fração vale quase 1. É por isso que o rumo do meio funciona tão bem.

```python
import numpy as np

r, d = 0.10, 0.40    # raio da roda e bitola (m)

def odometria(incrementos, modo):
    """incrementos: linhas (direita, esquerda), em radianos girados no passo."""
    x, y, psi = 0.0, 0.0, 0.0
    for giro_dir, giro_esq in incrementos:
        avanco = r * (giro_dir + giro_esq) / 2
        giro = r * (giro_dir - giro_esq) / d
        rumo = psi if modo == "início" else psi + giro / 2
        if modo == "exato" and abs(giro) > 1e-12:
            avanco *= np.sin(giro / 2) / (giro / 2)
        x += avanco * np.cos(rumo)
        y += avanco * np.sin(rumo)
        psi += giro
    return x, y, psi

duracao = np.pi / 2
for passos in (1, 5, 20, 100):
    incrementos = np.tile(np.array([7, 3]) * duracao / passos, (passos, 1))
    linha = f"{passos:3} passos"
    for modo in ("início", "meio", "exato"):
        x, y, _ = odometria(incrementos, modo)
        linha += f"   {modo}: {1000 * np.hypot(x - 0.5, y - 0.5):7.2f} mm"
    print(linha)
```

Saída, com o erro na chegada:

```
  1 passos   início:  575.72 mm   meio:   78.29 mm   exato:    0.00 mm
  5 passos   início:  111.22 mm   meio:    2.92 mm   exato:    0.00 mm
 20 passos   início:   27.77 mm   meio:    0.18 mm   exato:    0.00 mm
100 passos   início:    5.55 mm   meio:    0.01 mm   exato:    0.00 mm
```

Com 20 passos, trocar o rumo do início pelo do meio cortou o erro de 28 mm para 0,2 mm. Uma soma a mais no código. Está entre as melhores pechinchas da robótica.

## O erro teimoso: uma roda um pouco maior

Beleza, a conta está certa. O robô, não. A roda direita real tem 1% a mais de raio do que você digitou.

O rumo erra a uma taxa pequena e constante, digamos $\epsilon$ rad/s. Andando reto a $v$, o rumo se afasta como $\epsilon t$, uma rampa. O lado se afasta como

$$
y=\frac{v\,(1-\cos\epsilon t)}{\epsilon}\approx\frac{v\,\epsilon\,t^2}{2}
$$

O erro de rumo cresce com $t$ e o lateral com $t^2$. No começo, nada parece errado. Depois, o quadrado cobra a conta.

![Os dois trajetos partem juntos e abrem cada vez mais. A numeração na imagem é de uma edição anterior.](/midia/b20.png)

Veja a separação crescer em [Robotica-Manim.mp4](/midia/robotica-manim.mp4), em **07:36**.

```python
metros = 5.0
for erro_raio in (0.001, 0.01):
    giro_total = metros / r
    passos = 500
    real = np.tile([giro_total * (1 + erro_raio), giro_total], (passos, 1)) / passos
    x, y, psi = odometria(real, "exato")
    print(f"raio direito {100 * erro_raio:.1f}% maior: rumo {np.degrees(psi):5.2f}°   desvio lateral {100 * y:5.1f} cm")
```

Saída, depois de 5 m "em linha reta":

```
raio direito 0.1% maior: rumo  0.72°   desvio lateral   3.1 cm
raio direito 1.0% maior: rumo  7.16°   desvio lateral  31.4 cm
```

Um por cento de raio é 1 mm na roda. Custou 31 cm em 5 m. Encoder de 0,3 mm por pulso não ajuda em nada aqui: ele mede muito bem a coisa errada. Isso é **erro sistemático**, sempre para o mesmo lado. Conserta-se com calibração: mande o robô fazer um quadrado nos dois sentidos, meça onde ele parou de verdade e ajuste raio e bitola.

Mude o erro do raio e veja quanto custam os 5 metros.

<cena-3d nome="deriva-da-odometria"></cena-3d>

## O erro sorteado

Existe também o erro que muda de sinal: um pulso a mais aqui, um a menos ali. Se um encoder erra −1, 0 ou +1 pulso com probabilidades 1/4, 1/2 e 1/4, a média é zero e a variância é $1/4+1/4=1/2$ pulso².

Como isso chega ao rumo? O avanço usa a **soma** das rodas e o rumo usa a **diferença**. Um erro igual nas duas some na diferença e fica na soma. Um erro oposto faz o contrário. Escreva em matriz:

$$
\begin{bmatrix}\Delta s\\\Delta\psi\end{bmatrix}=J\begin{bmatrix}\Delta_D\\\Delta_E\end{bmatrix},\qquad
J=\begin{bmatrix}r/2&r/2\\r/d&-r/d\end{bmatrix}
$$

Se $e$ é o vetor de erros das rodas, o erro da pose é $Je$. A **matriz de covariância** guarda as variâncias na diagonal e, fora dela, a tendência de dois erros andarem juntos. Ela é a média de $ee^T$. A da pose é a média de $(Je)(Je)^T=J\,ee^TJ^T$. A matriz $J$ é fixa e sai da média:

$$
\Sigma_{\text{pose}}=J\,\Sigma_{\text{rodas}}\,J^T
$$

Esse sanduíche volta em [Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/) e no [Filtro de Kalman](/estimacao/kalman/). Vamos abri-lo com variância $\sigma^2$ em cada roda.

```python
import sympy as sp

raio, bitola, variancia = sp.symbols("r d sigma2", positive=True)
direita, esquerda = sp.symbols("direita esquerda")
saida = sp.Matrix([raio * (direita + esquerda) / 2, raio * (direita - esquerda) / bitola])
J = saida.jacobian([direita, esquerda])
print("rodas iguais:   ", sp.simplify(J * sp.diag(variancia, variancia) * J.T).tolist())
print("direita com 4×: ", sp.simplify(J * sp.diag(4 * variancia, variancia) * J.T).tolist())
```

Saída:

```
rodas iguais:    [[r**2*sigma2/2, 0], [0, 2*r**2*sigma2/d**2]]
direita com 4×:  [[5*r**2*sigma2/4, 3*r**2*sigma2/(2*d)], [3*r**2*sigma2/(2*d), 5*r**2*sigma2/d**2]]
```

Duas leituras. A variância do rumo cai com o quadrado da bitola: robô largo erra menos o rumo. E, quando uma roda é mais ruidosa, os erros de avanço e rumo passam a andar juntos: aparece o termo fora da diagonal.

Agora solte mil robôs idênticos por 2 m, cada um com seu azar.

```python
sorteio = np.random.default_rng(1)
passos = 200
metros = 2.0
ideal = np.full((passos, 2), metros / r / passos)
desvio = 0.02                       # rad por roda e por passo
finais = []
for _ in range(1000):
    medidos = ideal + sorteio.normal(0, desvio, ideal.shape)
    finais.append(odometria(medidos, "meio"))
finais = np.array(finais)
print("média:        x %.3f m   y %+.4f m   rumo %+.2f°" % (finais[:, 0].mean(), finais[:, 1].mean(), np.degrees(finais[:, 2].mean())))
print("desvio-padrão: x %.1f mm  y %.1f mm  rumo %.2f°" % (1000 * finais[:, 0].std(), 1000 * finais[:, 1].std(), np.degrees(finais[:, 2].std())))
print("rumo previsto à mão: %.2f°" % np.degrees(r / d * np.sqrt(2 * passos) * desvio))
```

Saída:

```
média:        x 1.994 m   y -0.0005 m   rumo +0.00°
desvio-padrão: x 21.8 mm  y 115.7 mm  rumo 5.78°
rumo previsto à mão: 5.73°
```

![Cada ponto é uma chegada estimada. A nuvem é muito mais larga para os lados do que para a frente. As escalas dos eixos são diferentes.](/midia/nuvem-odometria.png)

Variâncias independentes se somam a cada passo. Por isso o desvio do rumo cresce com a raiz do número de passos, e não com o número. Já o erro sistemático cresce direto. Em trajeto longo, o teimoso ganha do azarado.

**Mude e preveja:** dobre a bitola para 0,80 m. O que acontece com o espalhamento em x e em y? Escreva a previsão antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

O espalhamento em y cai pela metade, de 116 para 58 mm. O do rumo também, de 5,8° para 2,9°. Em x quase nada muda: 22 contra 21 mm.

Com as rodas mais afastadas, o mesmo erro de roda vira um giro menor. E o erro de lado vem do giro.

</details>

## Onde isso falha: a roda que patina

Toda a conta sai do giro da roda. Se ela gira sem empurrar o chão, o robô acha que andou. O ensaio abaixo roda no simulador MuJoCo, com uma base de chassi de 2 kg, rodas de 8 cm de raio e encoders de 2048 pulsos. Os motores recebem no máximo 12 V e os alvos são 5 rad/s na esquerda e 8 na direita. Só o atrito do piso muda.

![O encoder conta giro, não chão: o trajeto estimado (laranja) se separa do verdadeiro (verde). A numeração na imagem é de uma edição anterior.](/midia/experimento-4.png)

A cena está em [Movimento.mp4](/midia/movimento.mp4), em **00:45**. Para repetir, extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e rode isto na pasta de **veiculos.py**. A instalação está em [Preparar o ambiente](/apendices/ambiente/).

```python
from veiculos import diferencial
import numpy as np

for atrito in (0.85, 0.08):
    ensaio = diferencial(atrito)
    distancia = np.linalg.norm(ensaio[:, 1:3] - ensaio[:, 3:5], axis=1)
    print(f"atrito {atrito}: erro final {distancia[-1]:.3f} m, maior erro {distancia.max():.3f} m")
```

Saída no MuJoCo 3.3.7:

```
atrito 0.85: erro final 0.024 m, maior erro 0.024 m
atrito 0.08: erro final 0.317 m, maior erro 0.393 m
```

![À esquerda, os trajetos no piso liso: o verdadeiro (MuJoCo) e o que os encoders contam. À direita, o erro ao longo do tempo nos dois pisos.](/midia/ensaio-1.png)

No piso liso o erro foi de uns 32 cm em 3,5 s. Repare que o maior erro, 39 cm, aconteceu no meio: o final foi menor por sorte da geometria, não por mérito. Encoder com mais pulsos não resolve. Falta informação de fora: uma câmera, um lidar, um giroscópio. Juntar essas fontes é o assunto de [Projeto · Robô localizado por EKF](/estimacao/ekf/).

## Treino rápido

1. Uma roda de 10 cm de raio dá meia volta. Quanto anda?
2. Rumo errado em 2°, andando 3 m. Qual o desvio lateral?
3. O raio está errado em 1%. Um encoder com o dobro de pulsos resolve?
4. Uma roda é um pouco maior. Você dobra a distância. E o desvio lateral?
5. As rodas giraram 1 rad patinando, com o robô parado. O que a odometria diz?

<details>

<summary>Respostas do treino</summary>

1. π × 0,1 = 31 cm.
2. 3 × 0,035 = 10 cm.
3. Não. Ele só mede melhor a coisa errada.
4. Fica umas quatro vezes maior.
5. Que ele andou 10 cm.

</details>

## Exercícios

**1.** Um rumo errado em 1° desde a partida. Qual o desvio lateral depois de 1 m?

**2.** Rodas a 5 e 5 rad/s por $\pi/2$ s, com $r$ = 0,1 m. Onde o robô termina? E com 2 e −2 rad/s, bitola de 0,4 m?

**3.** Os erros das rodas têm variância 4 cada e covariância 3 (o piso empurra as duas juntas), em pulsos². Ache a variância da média e a da diferença. O que daria ignorar a covariância?

**4.** Mostre que o limite do arco exato, quando $\omega\to0$, é a reta.

**5.** Seu robô acerta a reta de 5 m, mas pede 360° e gira 350°. Raio ou bitola errados? Corrija para qual lado?

<details>

<summary>Resposta 1</summary>

sen 1° = 0,01745, então **1,7 cm por metro**. Depois de 10 m, 17 cm.

</details>

<details>

<summary>Resposta 2</summary>

Reta: 0,5 m/s × π/2 s = **0,785 m** à frente. Opostas: avanço zero e guinada 1 rad/s, então ele gira **90°** no lugar.

</details>

<details>

<summary>Resposta 3</summary>

Média: (4 + 4 + 2·3)/4 = **3,5**. Diferença: 4 + 4 − 2·3 = **2**. Ignorando a covariância sairiam 2 e 8. O erro comum às duas rodas atrapalha o avanço e se cancela no rumo.

</details>

<details>

<summary>Resposta 4</summary>

Com ψ inicial zero, Δx = v·sen(ωΔt)/ω. Para ω pequeno, sen(ωΔt) ≈ ωΔt e o ω se cancela: Δx = vΔt. Em y, 1 − cos(ωΔt) ≈ (ωΔt)²/2; dividido por ω, vai a zero.

</details>

<details>

<summary>Resposta 5</summary>

A reta depende só do raio, e ela está certa. O erro é da **bitola**. O robô girou menos do que a conta previu, então a bitola real (efetiva) é maior: multiplique por 360/350, cerca de 1,029.

</details>

Para conferir as contas simbólicas em um caderno pronto, abra [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [3.4 · Forças na base e limite de aderência](/robos-moveis/forcas-na-base/)
