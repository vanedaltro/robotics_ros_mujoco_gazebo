---
title: "V7 · Projeto · Drone com navegação estimada"
description: "O piloto automático voou perfeito na simulação. Aí alguém pergunta: \"de onde veio a velocidade que ele usou?\". Silêncio. Veio do simulador, que sabe tudo. Um drone de…"
---

O piloto automático voou perfeito na simulação. Aí alguém pergunta: "de onde veio a velocidade que ele usou?". Silêncio. Veio do simulador, que sabe tudo. Um drone de verdade não tem um sensor que diga a velocidade assim, de graça.

Neste projeto a gente põe uma parede no meio: de um lado a física, do outro o controlador, e pela parede só passam leituras de sensores com ruído. A velocidade precisa ser **reconstruída**.

**Antes de começar:** [filtro de Kalman](/estimacao/kalman/), [estimação de atitude](/estimacao/atitude/), [controle geométrico](/voo/atitude-geometrica/) e [corpo rígido](/bracos/corpo-rigido/).

```mermaid
flowchart LR
    P[Física do drone] -->|IMU a 200 Hz| E[Estimador]
    P -->|posição, barômetro e atitude a 20 Hz| E
    E -->|posição, velocidade, atitude, vieses| C[Controlador]
    R[Rota] --> C
    C -->|rotação dos 4 motores| P
```

## O drone, em 16 números

Três de posição, três de velocidade, três ângulos, três taxas de giro e quatro rotações de motor. Com z para cima e $R$ levando do corpo para o mundo:

$$
m\dot v=R(Te_3+F_D)-mge_3,\qquad T=k_f\sum_i\Omega_i^2,\qquad \dot\Omega_i=\frac{u_i-\Omega_i}{0{,}05}
$$

$F_D$ é o arrasto, calculado com a velocidade em relação ao **ar**, não ao chão. O giro inclui a quantidade de movimento angular das hélices, $H$:

$$
I\dot\omega=M-\dot H-\omega\times(I\omega+H)
$$

A simulação anda a 200 passos por segundo.

![O veículo segue três trechos com uma rajada no segundo.](/midia/t68.png)

[Vídeo 3D · Seguir uma trajetória sem ler a velocidade real](/midia/t68.mp4)

## Reconstruir a velocidade

Parado no chão, o acelerômetro não marca zero. Ele marca cerca de +9,81 para cima, porque sente o chão empurrando. O que ele mede é a **força específica**, $f$. Para virar aceleração, tire o viés, gire para o mundo e desconte a gravidade:

$$
a=\hat R(f_m-\hat b_a)-ge_3
$$

Depois some: $\hat v\leftarrow\hat v+a\,h$ e $\hat R\leftarrow\hat R\exp([\omega_m-\hat b_g]_\times h)$.

Isso funciona por pouco tempo. Um viés de 0,02 m/s² no acelerômetro, integrado duas vezes por 5 s, dá $\tfrac12\cdot0{,}02\cdot25=0{,}25$ m de erro. Por isso, a cada dez passos, chegam correções: posição com ruído de 2,5 cm, barômetro com 1,5 cm e uma orientação externa com 0,003 rad.

### Como a posição corrige a velocidade?

Nenhum sensor mede velocidade. Mesmo assim o filtro a corrige. O segredo está em guardar não só a incerteza de cada coisa, mas o quanto elas erram **juntas**. Se a velocidade estimada está alta, a posição prevista vai passando da medida. Vendo a posição errar sempre para a frente, o filtro desconfia da velocidade.

O filtro acompanha 15 erros: posição, velocidade, orientação e os vieses do giroscópio e do acelerômetro. A matriz $F$ diz como cada erro alimenta os outros. Este é o trecho de `p68.py` que a monta, com nomes por extenso (não roda sozinho):

```python
F = np.zeros((15, 15))
F[0:3, 3:6] = np.eye(3)                      # velocidade errada desloca a posição
F[3:6, 6:9] = -R @ chapeu(acel - vies_acel)  # atitude errada aponta a força para o lado errado
F[3:6, 12:15] = -R                           # viés do acelerômetro vira aceleração falsa
F[6:9, 6:9] = -chapeu(giro - vies_giro)      # o corpo gira, e a descrição do erro também
F[6:9, 9:12] = -np.eye(3)                    # viés do giroscópio vira giro falso

Phi = np.eye(15) + h * F
P = Phi @ P @ Phi.T + h * Q
```

Leia a terceira linha com carinho: um erro de 1° na inclinação joga $9{,}81\cdot0{,}0175\approx0{,}17$ m/s² de gravidade para o lado. É por isso que quem quer boa posição precisa, antes, de boa atitude.

## Transformar a rota em quatro motores

Três trechos de 3 s unem quatro pontos, com curvas de quinto grau que param em cada ponto, e sobram 3 s para assentar. O controlador usa só valores estimados:

$$
F_d=m\left(ge_3+a_d+4(p_d-\hat p)+3{,}2(v_d-\hat v)\right)
$$

De onde vêm 4 e 3,2? O erro ideal obedece a $\ddot e+3{,}2\dot e+4e=0$: frequência de 2 rad/s e amortecimento de 0,8. Rápido o bastante para trechos de 3 s e bem mais lento que os motores de 50 ms.

A direção de $F_d$ define a inclinação desejada. A malha interna corrige a atitude com o erro geométrico $e_R=\tfrac12(R_d^{\mathsf T}\hat R-\hat R^{\mathsf T}R_d)^\vee$, e a matriz de mistura converte empuxo e torques em rotações, limitadas a 950 rad/s.

## Voe e sopre

Baixe [Projetos-61-70.zip](/midia/projetos-61-70.zip), extraia e salve este arquivo na mesma pasta. A rajada lateral age entre 4 e 5 s.

```python
import numpy as np
from p68 import executar

for vento in (0.0, 1.0, 3.0, 6.0):
    voo = executar(vento=vento)
    erro = np.linalg.norm(voo[:, 1:4] - voo[:, 4:7], axis=1)
    estimativa = voo[:, 13]
    print(f"rajada {vento:.0f} m/s: RMS {100 * np.sqrt(np.mean(erro**2)):.2f} cm, "
          f"pico {100 * erro.max():.1f} cm, estimativa RMS {100 * np.sqrt(np.mean(estimativa**2)):.2f} cm")
```

```
rajada 0 m/s: RMS 2.63 cm, pico 5.7 cm, estimativa RMS 1.28 cm
rajada 1 m/s: RMS 2.75 cm, pico 5.7 cm, estimativa RMS 1.28 cm
rajada 3 m/s: RMS 4.43 cm, pico 14.2 cm, estimativa RMS 1.28 cm
rajada 6 m/s: RMS 12.61 cm, pico 47.1 cm, estimativa RMS 1.28 cm
```

RMS é a raiz da média dos quadrados, um "erro típico". Olhe as colunas separadas: a rajada de 6 m/s jogou o drone 47 cm para fora, e a estimativa nem piscou. Ele sabia exatamente onde estava. Só não conseguiu evitar.

Essa separação é o que torna o projeto útil para depurar. Se o drone sai da rota, pergunte primeiro: ele **sabe** que saiu? Se sabe, o problema é controle. Se não sabe, é estimação.

Veja os dois casos. O drone é onde ele está; a bola laranja é onde ele pensa que está. Sopre a rajada, depois corte as correções dos sensores aos 3 s.

<cena-3d nome="onde-ele-pensa-que-esta"></cena-3d>

Sem correção, a bola chega ao destino certinha. O drone termina a 90 cm dali, convencido de que acertou.

![Erro de seguimento em verde e erro da posição estimada em laranja.](/midia/p68.png)

[Vídeo 2D · Erro de seguimento e de estimação](/midia/p68.mp4) · Os números dos arquivos do pacote seguem uma edição anterior do livro.

**Experimento.** Em `p68.py`, troque `k%10` por `k%100`: correções a cada meio segundo. Preveja qual das duas colunas piora primeiro.

<details>

<summary>O que aconteceu aqui</summary>

A da estimativa. Sem vento, ela vai de 1,28 para 4,07 cm, mais que o triplo. O erro na rota vai de 2,63 para 6,06 cm, pouco mais que o dobro. A ordem faz sentido: o controlador obedece ao estimador, então o engano aparece primeiro na estimativa e depois no caminho.

</details>

## Onde isso falha

O ensaio recebe uma orientação externa completa, a 20 Hz, algo que um estúdio de captura oferece e um quintal não. A física usa ângulos de Euler, que quebram com o nariz a 90°. E a construção da atitude falha se a força pedida ficar paralela ao eixo x do mundo.

## Treino rápido

1. Parado no chão, quanto marca o acelerômetro?
2. Nenhum sensor mede velocidade. Como o filtro a corrige?
3. O drone saiu 47 cm da rota e a estimativa acompanhou. Controle ou estimação?
4. E se a estimativa diz que está tudo certo e o drone está em outro lugar?
5. Por que errar 1° de inclinação estraga a posição?

<details>

<summary>Respostas do treino</summary>

1. Cerca de 9,81 m/s² para cima: ele sente o chão empurrando.
2. Pela posição. Se ela erra sempre para o mesmo lado, a velocidade está errada.
3. Controle. Ele sabia onde estava e não conseguiu evitar.
4. Estimação. O controlador está obedecendo a uma informação falsa.
5. Porque um pedaço da gravidade, uns 0,17 m/s², vira aceleração falsa para o lado.

</details>

## Exercícios

**1.** Com 1,2 kg e $k_f=1{,}2\cdot10^{-5}$ em SI, qual a rotação de cada motor no pairado?

<details>

<summary>Resposta 1</summary>

√(1,2 × 9,81 / (4 × 1,2·10⁻⁵)) ≈ 495,2 rad/s.

</details>

**2.** A atitude estimada erra 0,5° para a frente, sem correção externa. Que erro de posição isso gera em 4 s?

<details>

<summary>Resposta 2</summary>

Aceleração falsa de 9,81 × 0,00873 ≈ 0,086 m/s². Em 4 s, meio × 0,086 × 16 ≈ 0,69 m.

</details>

**3.** Que termo você acrescentaria ao controlador para vencer um vento constante?

<details>

<summary>Resposta 3</summary>

Uma integral do erro de posição, com limite. Ou estimar a força do vento como mais um estado do filtro e descontá-la de F_d.

</details>

**4.** Como provar, com um teste, que o controlador não espia o estado real?

<details>

<summary>Resposta 4</summary>

Some um deslocamento falso só à posição medida (sensor externo e barômetro). Se o controlador usa apenas a estimativa, o drone real vai parar deslocado no sentido contrário, no mesmo valor. Se ele continuar na rota verdadeira, alguém está espiando.

</details>

**Próximo:** [V8 · Aerodinâmica da asa fixa](/voo/asa-aerodinamica/)
