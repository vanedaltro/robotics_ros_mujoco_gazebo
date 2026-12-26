---
title: "6.1 · Ruído e calibração"
description: "Você encosta uma trena na parede: 1,00 m. Aponta o sensor de distância para a mesma parede e ele responde 1,18. Depois 1,12. Depois 1,22. Nada se mexeu. Em qual…"
---

Você encosta uma trena na parede: 1,00 m. Aponta o sensor de distância para a mesma parede e ele responde 1,18. Depois 1,12. Depois 1,22. Nada se mexeu. Em qual desses números a gente acredita?

Em nenhum, por enquanto. Primeiro vamos descobrir **como** o sensor erra. Um erro que se repete dá para descontar. Um erro que muda a cada leitura, não.

**Antes de começar:** média, variância e desvio padrão estão em [Probabilidade e estatística para robôs](/matematica/probabilidade/).

## Cinco leituras na mão

A distância verdadeira é 1,00 m e o sensor devolveu 1,18; 1,12; 1,22; 1,08 e 1,15 m.

1. A média das leituras é 5,75 / 5 = 1,15 m.
2. O erro médio é 1,15 − 1,00 = **0,15 m**. Esse é o **viés**: o tanto que o sensor erra sempre para o mesmo lado.
3. Tire a média de cada leitura. Sobram 0,03; −0,03; 0,07; −0,07 e 0 m. Isso é o **ruído**: a parte que muda a cada vez.
4. Os quadrados somam 0,0116 m². Dividindo por 5 − 1 = 4, a variância estimada é 0,0029 m² e o desvio padrão é √0,0029 ≈ **0,054 m**.

Escrevendo o que acabamos de fazer:

$$
z=x+b+\varepsilon
$$

$z$ é a leitura, $x$ é o valor verdadeiro, $b$ é o viés e $\varepsilon$ é o ruído, todos em metros. Costuma-se escrever $\varepsilon\sim\mathcal N(0,\sigma^2)$, que se lê: o ruído segue uma distribuição normal, a curva em forma de sino, com média zero e variância $\sigma^2$.

![Ruído e calibração: o viés desloca o centro das leituras e a dispersão espalha em volta dele](/midia/d00.png)

*Compare os centros antes de comparar as larguras. O viés está no centro, o ruído está na largura. A numeração na imagem é de uma edição anterior.*

▶ [Vídeo · Sensores, trecho de 00:00 a 00:30](/midia/hd-01-sensores.mp4)

## Fazer mil leituras resolve?

Resolve metade. Some $n$ ruídos independentes, cada um com variância $\sigma^2$. Variâncias de erros independentes se somam, então a soma tem variância $n\sigma^2$. Para tirar a média, divida por $n$. A variância é medida ao quadrado, então ela se divide por $n^2$:

$$
\mathrm{var}(\bar\varepsilon)=\frac{n\sigma^2}{n^2}=\frac{\sigma^2}{n}
\qquad\Rightarrow\qquad
\sigma_{\text{média}}=\frac{\sigma}{\sqrt n}
$$

Com 100 leituras, o ruído de 0,054 m cai para 0,0054 m. E o viés? Continua em 0,15 m. A média de mil leituras tortas é um número muito estável e muito torto.

Para tirar o viés, meça algo conhecido, calcule o erro médio e desconte:

$$
\hat b=\frac1n\sum_{i=1}^n(z_i-x_i),\qquad z_{\text{corrigido}}=z-\hat b
$$

O chapéu em $\hat b$ quer dizer "estimado". Isso é **calibrar**.

Junte leituras até a nuvem de baixo ficar fininha. Repare que ela continua longe da parede. Só o botão de calibrar resolve isso.

<cena-3d nome="vies-e-ruido"></cena-3d>

Para dar nota ao resultado, usamos o **RMSE**, a raiz do erro quadrático médio: eleve cada erro ao quadrado, tire a média e depois a raiz. Ele junta as duas partes do problema, porque $\text{RMSE}^2=b^2+\text{(variância do ruído)}$. Nas nossas cinco leituras, √(0,15² + 0,0116/5) ≈ 0,158 m.

## Bora rodar: calibrar com uma parte, testar com a outra

Se você calcula o viés e testa nos mesmos dados, a média do erro dá zero por construção. É dar a prova com o gabarito na mão. Por isso separamos 300 leituras para calibrar e outras 300 para validar.

```python
import numpy as np

rng = np.random.default_rng(65)
erro = 0.15 + rng.normal(0, 0.08, 600)   # metros: viés + ruído

calibracao = erro[:300]
validacao = erro[300:]
vies = calibracao.mean()
corrigido = validacao - vies

def rmse(e):
    return np.sqrt(np.mean(e**2))

print("viés estimado:", round(vies, 5))
print("RMSE antes e depois:", round(rmse(validacao), 5), round(rmse(corrigido), 5))
print("desvio antes e depois:", round(validacao.std(ddof=1), 5), round(corrigido.std(ddof=1), 5))
```

```text
viés estimado: 0.15629
RMSE antes e depois: 0.17732 0.08406
desvio antes e depois: 0.0842 0.0842
```

O RMSE caiu pela metade e o desvio não se mexeu. Subtrair uma constante arrasta a nuvem de pontos, não encolhe a nuvem.

![Leituras de validação antes e depois da correção](/midia/d01.png)

*Os dois sinais sobem e descem juntos. Só o nível mudou. A numeração na imagem é de uma edição anterior.*

**Experimente:** dobre o ruído para 0,16. Antes de rodar, preveja: o viés estimado muda muito? E o RMSE depois da correção?

<details>

<summary>O que aconteceu aqui</summary>

O viés quase não se mexe: 0,163 contra 0,156, com 300 leituras para tirar a média. O RMSE corrigido dobra, de 0,084 para 0,168.

Calibrar tira o erro que se repete. O ruído fica.

</details>

## Quando o erro também está na escala

Até aqui o sensor errava uma quantidade fixa. Outro defeito comum é errar uma porcentagem: ele multiplica o valor por uma **escala** $s$ que deveria ser 1.

$$
z=s\,x+b+\varepsilon
$$

Duas incógnitas pedem duas medidas. O acelerômetro tem um truque ótimo: a gravidade é uma referência grátis. Só que antes precisamos saber o que ele mede.

### Parado na mesa, o acelerômetro marca 9,81. Ué, mas ele está parado

O acelerômetro não mede a aceleração do movimento. Ele mede a **força específica**: a força do apoio dividida pela massa. Imagine uma bolinha presa por molas dentro de uma caixa. Na mesa, as molas precisam segurar a bolinha, e o sensor acusa 9,81 m/s² **para cima**. Em queda livre, caixa e bolinha caem juntas, a mola não puxa nada e o sensor marca zero.

$$
f=a-g_{\text{vetor}}
$$

Aqui $a$ é a aceleração do sensor e $g_{\text{vetor}}$ é a gravidade, que aponta para baixo com 9,81 m/s². Em repouso, $a=0$ e sobra 9,81 para cima. Em queda livre, $a=g_{\text{vetor}}$ e sobra zero.

### Vire o sensor de cabeça para baixo

Alinhe um eixo com a vertical e anote $z_+$. Vire 180° e anote $z_-$. Desprezando o ruído:

$$
z_+=s\,g+b,\qquad z_-=-s\,g+b
$$

Some as duas: a escala desaparece e fica $2b$. Subtraia: o viés desaparece e fica $2sg$.

$$
b=\frac{z_++z_-}{2},\qquad s=\frac{z_+-z_-}{2g}
$$

Com leituras de 10,12 e −9,50 m/s², o viés é 0,62/2 = 0,31 m/s² e a escala é 19,62/19,62 = 1. Repita nos três eixos.

O modelo completo de uma IMU junta tudo em forma de vetor, com $R$ levando do corpo ao mundo (veja [Rotações em 3D](/bracos/rotacoes-3d/)):

$$
z_a=M_aR^T(a-g_{\text{vetor}})+b_a+n_a,\qquad z_g=M_g\,\omega+b_g+n_g
$$

$z_a$ é a leitura do acelerômetro, $z_g$ é a do giroscópio, $\omega$ é a velocidade angular e $n_a$ e $n_g$ são os ruídos. A diagonal de $M$ guarda as escalas. Os outros elementos guardam o desalinhamento entre os eixos. Se os eixos não forem perpendiculares, meça várias orientações conhecidas e ajuste $M$ e $b$ por mínimos quadrados, como em [Mínimos quadrados e SVD](/matematica/minimos-quadrados/). Guarde algumas orientações para validar.

### 0,31 m/s² é pouco?

Integre um viés de aceleração constante uma vez e o erro de velocidade é $bt$. Integre de novo e o erro de posição é $bt^2/2$.

```python
g = 9.81
leitura_mais = 10.12
leitura_menos = -9.50
vies = (leitura_mais + leitura_menos) / 2
escala = (leitura_mais - leitura_menos) / (2 * g)
print("viés:", round(vies, 3), "escala:", round(escala, 3))
print("erro de posição em 10 s:", round(vies * 10**2 / 2, 2), "m")
```

```text
viés: 0.31 escala: 1.0
erro de posição em 10 s: 15.5 m
```

Quinze metros em dez segundos, com o robô parado na bancada. É por isso que quase ninguém localiza robô só integrando acelerômetro barato. Inclinação errada faz estrago parecido: 1° de erro projeta 9,81·sen 1° ≈ 0,17 m/s² de gravidade no eixo horizontal.

### O que a ficha técnica já conta

Dá para saber quem vai incomodar mais, o ruído ou o desvio fixo, antes de ligar o sensor. Está na ficha, só que em unidades esquisitas.

Um acelerômetro barato e muito usado, o MPU6050, entrega cada eixo em dois bytes: um inteiro de −32768 a 32767. Na escala de ±2 g, 16384 contagens valem 1 g. Passou de 2 g, ele **satura**: trava no valor máximo, com cara de leitura boa.

O ruído vem em µg/√Hz, uma **densidade**. Para virar desvio padrão, multiplique pela raiz da banda, a faixa de frequências que o filtro do chip deixa passar. São 400 µg/√Hz e, com o filtro de 44 Hz, 400 × √44 ≈ 2650 µg, ou 0,0027 g. É uma aproximação, mas já serve para começar. O desvio fixo típico, nos eixos X e Y, é de ±50 mg.

```python
import numpy as np

g = 9.81
def com_sinal(alto, baixo):                     # dois bytes viram um inteiro
    n = alto * 256 + baixo
    return n - 65536 if n >= 32768 else n

for alto, baixo in [(0x3F, 0x5C), (0xFD, 0x71)]:
    n = com_sinal(alto, baixo)
    print(f"{alto:02X} {baixo:02X} = {n:6} contagens = {n / 16384 * g:6.2f} m/s²")

ruido = 400e-6 * np.sqrt(44)                    # em g
fixo = 50e-3                                    # em g
for nome, valor in [("ruído", ruido), ("desvio fixo", fixo)]:
    print(f"{nome:12} {valor * g:.3f} m/s²  parece {np.degrees(np.arcsin(valor)):.2f}° de inclinação")
print(f"o fixo é {fixo / ruido:.0f} vezes o ruído")
```

```text
3F 5C =  16220 contagens =   9.71 m/s²
FD 71 =   -655 contagens =  -0.39 m/s²
ruído        0.026 m/s²  parece 0.15° de inclinação
desvio fixo  0.491 m/s²  parece 2.87° de inclinação
o fixo é 19 vezes o ruído
```

O ruído, que treme no gráfico e chama a atenção, é o menor dos problemas. O desvio fixo é 19 vezes maior, não treme e não reclama. Por isso a ordem é calibrar primeiro e filtrar depois.

Falta um erro que não está em ficha nenhuma: o chip pode estar soldado torto, ou a placa parafusada torta. Num robô que se equilibra há um atalho. Segure o robô no ponto em que ele quase para em pé sozinho, leia a inclinação e guarde esse número como o seu zero. Uma medida cobre a montagem e o que sobrou da calibração. Os números são da [ficha do MPU6050](https://cdn.sparkfun.com/datasheets/Components/General%20IC/PS-MPU-6000A.pdf).

## Cada sensor erra do seu jeito

Um **encoder** com $N$ contagens por volta só enxerga passos de $2\pi/N$ rad. Ao calcular velocidade, esse degrau é dividido pelo intervalo entre leituras: janela curta dá degrau grande, janela longa dá atraso. Um **barômetro** deriva devagar com o tempo e o clima. Um **GNSS**, o nome geral do GPS, responde em outro sistema de coordenadas e com atraso.

Anote sempre a hora da aquisição, o valor e a unidade. Alinhe a origem e os sinais antes de calcular qualquer desvio. Muito "ruído de sensor" é só um eixo invertido ou um relógio atrasado.

## Por quanto tempo vale a pena tirar média?

Se o viés fosse mesmo constante, quanto mais tempo, melhor. Só que ele passeia, com a temperatura por exemplo. Existe um ponto em que esperar mais piora. A **variância de Allan** acha esse ponto.

A receita: corte um registro longo em blocos de $m$ leituras. Tire a média $\bar z_j$ de cada bloco. Compare cada bloco com o **vizinho**.

$$
\sigma_A^2(\tau)=\frac{1}{2(K-1)}\sum_{j=1}^{K-1}(\bar z_{j+1}-\bar z_j)^2,\qquad \tau=m\,h
$$

$K$ é o número de blocos, $h$ é o intervalo entre leituras e $\tau$ é a duração de cada bloco, em segundos. Comparar vizinhos cancela o viés fixo. O 2 no denominador aparece porque a diferença entre duas médias independentes tem o dobro da variância de uma.

Para ruído puro, já sabemos a resposta: $\sigma_A=\sigma/\sqrt m$. Vamos conferir.

```python
import numpy as np

rng = np.random.default_rng(13)
sigma = 0.01
for m in [1, 4, 16, 64]:
    leituras = 0.03 + rng.normal(0, sigma, 2**16)
    medias = leituras.reshape(-1, m).mean(axis=1)
    diferencas = np.diff(medias)
    allan = np.sqrt(np.mean(diferencas**2) / 2)
    print(m, round(allan, 5), round(sigma / np.sqrt(m), 5))
```

```text
1 0.01002 0.01
4 0.00501 0.005
16 0.00247 0.0025
64 0.00128 0.00125
```

A segunda coluna é a medida, a terceira é a previsão. O viés de 0,03 não aparece em lugar nenhum.

![Verde mostra a estimativa. Laranja é a previsão para médias de m amostras](/midia/p47.png)

*O eixo horizontal usa o expoente j, com m = 2ʲ.*

▶ [Animação 2D · desvio de Allan, 8 s](/midia/p47.mp4)

Em um sensor real, desenhe a curva com os dois eixos em potências de 10 (escala log-log). Enquanto o ruído manda, ela desce com inclinação −1/2: 100 vezes mais tempo dá 10 vezes menos desvio. Depois chega a um fundo e volta a subir, perto de +1/2, quando o passeio do viés toma conta. O fundo é a melhor janela. Aqui sorteamos dados novos para cada $m$. Com o seu sensor, use o **mesmo** registro longo em todas as janelas. Para ir além, veja a [análise de ruído inercial da MathWorks](https://www.mathworks.com/help/nav/ug/inertial-sensor-noise-analysis-using-allan-variance.html).

## Onde isso falha

A calibração vale para as condições em que foi feita. Você calibra a IMU fria, liga os motores, a placa esquenta e o viés já é outro. Recalibre parado antes de cada uso ou estime o viés em tempo real, que é o que faremos em [Filtro de Kalman](/estimacao/kalman/).

## Treino rápido

1. Leituras de 1,1; 1,2 e 1,0 m para um alvo a 1 m. Qual o viés?
2. Desvio de 6 cm em uma leitura. E na média de 9?
3. Mil leituras tiram o viés?
4. Acelerômetro em queda livre. Quanto ele marca?
5. Viés de 3 cm e desvio de 4 cm. Qual o RMSE?

<details>

<summary>Respostas do treino</summary>

1. 0,1 m.
2. 6/3 = 2 cm.
3. Não. Só o ruído.
4. Zero.
5. √(9 + 16) = 5 cm.

</details>

## Exercícios

**1.** Um sensor lê 2,06; 2,02 e 2,04 m para um alvo a 2,00 m. Qual é o viés? Corrigido, quanto ele diria para uma leitura de 3,10 m?

**2.** O desvio de uma leitura é 0,08 m. Quantas leituras independentes são necessárias para a média ter desvio de 0,01 m?

**3.** Dobre o ruído do primeiro código para 0,16 m e compare viés e RMSE.

**4.** Um eixo do acelerômetro lê 9,90 e −9,52 m/s² nas duas posições. Ache viés e escala.

**5.** Um giroscópio parado marca em média 0,02°/s. Se ninguém corrigir, quanto o ângulo integrado erra depois de 10 minutos?

<details>
<summary>Resposta 1</summary>

Os erros são 0,06; 0,02 e 0,04 m. A média é 0,04 m. A leitura de 3,10 m vira 3,06 m.

</details>

<details>
<summary>Resposta 2</summary>

Queremos 0,08/√n = 0,01, então √n = 8 e n = 64. Diminuir o ruído 8 vezes custa 64 vezes mais leituras.

</details>

<details>
<summary>Resposta 3</summary>

O viés estimado passa a 0,16257 m, quase igual. O RMSE cai de 0,23364 para 0,16812 m. A correção tira o viés e deixa todo o ruído, que agora é o dobro.

</details>

<details>
<summary>Resposta 4</summary>

b = (9,90 − 9,52)/2 = 0,19 m/s². s = 19,42/19,62 ≈ 0,990. O eixo lê cerca de 1% a menos e tem um deslocamento de 0,19 m/s².

</details>

<details>
<summary>Resposta 5</summary>

Dez minutos são 600 s. O erro é 0,02 × 600 = 12°. Um robô parado vira 12° sem sair do lugar, pelo menos na cabeça dele.

</details>

**Material para baixar:** [Controle-46-60.zip](/midia/controle-46-60.zip) traz o laboratório da variância de Allan (siga o LEIA-ME.md) e [Derivacoes.ipynb](/midia/derivacoes.ipynb) reúne verificações das contas desta parte.

**Próximo:** [6.2 · Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/)
