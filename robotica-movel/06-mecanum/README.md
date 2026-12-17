# Laboratório 06: quatro rodas Mecanum em X

**Referencial:** +x para a frente, +y para a esquerda; yaw positivo no sentido anti-horário visto de cima. Todas as velocidades de roda são positivas quando tenderiam a empurrar o carro para a frente. A ordem é sempre **DE, DD, TE, TD** (dianteiras e traseiras, esquerda e direita). Roletes a 45° e no arranjo X da série; inverter as diagonais dos roletes muda o modelo físico.

O raio nominal r é 0,05 m. O centro do robô está entre as rodas; a meia-distância longitudinal a = 0,16 m e a meia-bitola b = 0,15 m. Logo k = a + b = 0,31 m. Com roletes ideais, o twist corporal u = [vₓ, vᵧ, ω] vira uma velocidade por roda. Leia cada linha da matriz da esquerda para a direita, multiplique as três colunas pelos elementos de u, some e divida por r:

| Roda | Coeficiente de vₓ | Coeficiente de vᵧ | Coeficiente de ω |
|---|---:|---:|---:|
| DE | 1 | −1 | −k |
| DD | 1 | +1 | +k |
| TE | 1 | +1 | −k |
| TD | 1 | −1 | +k |

Com frente pura de 0,20 m/s, as quatro rodas têm +4 rad/s. Com lateral esquerda pura de 0,20 m/s, as diagonais têm sinais opostos: [−4, +4, +4, −4]. Com giro puro de +0,30 rad/s, saem [−1,86, +1,86, −1,86, +1,86] rad/s. Em dois segundos, as poses ideais são, respectivamente: 0,40 m à frente, 0,40 m à esquerda, ou yaw de 0,60 rad (~34,38°). Se combinar movimento e giro, vₓ e vᵧ continuam no **frame do corpo**, não no mundo: para integrar a pose, rotacione ambos pelo yaw a cada instante.

## Recuperar o movimento das rodas

Temos quatro medidas e três componentes de movimento. Nesta geometria, as colunas da matriz acima são ortogonais, então o ajuste linear de mínimos quadrados é simples:

- vₓ = r·(DE + DD + TE + TD)/4
- vᵧ = r·(−DE + DD + TE − TD)/4
- ω = r·(−DE + DD − TE + TD)/(4k)
- c = (DE + DD − TE − TD)/4

A última linha é um **resíduo de compatibilidade** em rad/s. O vetor roda medida menos roda prevista pelo melhor ajuste é c·[1, 1, −1, −1]. Se c não for zero, nenhum twist reproduz simultaneamente as quatro velocidades sob essas hipóteses. A causa não é identificada pela fórmula: ruído, calibração, limitadores, falta de aderência ou um modelo de rolete incompatível podem contribuir. Se c for zero, ainda pode haver deslizamento ou erro na pose mundial. Para comparar com o simulador, use também a pose mundial, obtida separadamente dos encoders.

## Saturação: reduzir tudo junto preserva a proporção

Pedir (0,20 m/s; 0,10 m/s; 0,30 rad/s) resulta em [0,14; 7,86; 4,14; 3,86] rad/s. Com limite de 4 rad/s:

| Política | Rodas [DE; DD; TE; TD], rad/s | Twist ajustado (m/s; m/s; rad/s) | Resíduo c |
|---|---|---|---:|
| Escala comum 4/7,86 ≈ 0,50891 | [0,0712; 4; 2,1069; 1,9644] | (0,10178; 0,05089; 0,15267) | 0 |
| Corte independente | [0,14; 4; 4; 3,86] | (0,15; 0,05; 0,15) | −0,93 |

O resultado do segundo caso é uma estimativa cinemática por mínimos quadrados, não garantia do movimento real sob saturação. A escala comum funciona para um limite **simétrico e igual nas quatro rodas**. Para preservar combinações e respeitar limites diferentes sem desperdiçar margem, pode-se escolher o menor quociente entre cada limite e o módulo do comando não nulo daquela roda.

## Executar

```sh
python3 mecanum.py inverse 0.05 0.31 0.20 0 0
python3 mecanum.py forward 0.05 0.31 -4 4 4 -4
python3 mecanum.py limit 0.05 0.31 4 0.20 0.10 0.30
python3 verificar.py
```

As cinco CLIs recebem `inverse r k vx vy yaw`, `forward r k de dd te td`, ou `limit r k max_rad_s vx vy yaw`. Use comprimentos positivos e números finitos. Todas imprimem CSV. `inverse` imprime quatro rodas; `forward` imprime três componentes de twist e o resíduo c; `limit` imprime 17 campos: fator de escala, quatro rodas escaladas, quatro rodas cortadas, twist estimado e resíduo das escaladas, twist estimado e resíduo das cortadas.

O verificador compila C17, C++20, Go e Rust (edição 2021) e executa os cinco programas com 21 cenários e oito entradas inválidas em cada linguagem. A fixture é recriável com `python3 gerar_fixture.py`. A referência projeta velocidades nos pontos de contato e resolve as equações normais com frações exatas; não chama nenhuma das cinco CLIs para gerar os resultados esperados. O laboratório testa fórmulas, não física de contato nem hardware.

## Ilustrações e simuladores

- [Artigo com derivação e animação](../artigos/06-omnidirecional-mecanum.md).
- [Ensaio físico no MuJoCo, vídeo animado e CSV](MUJOCO.md).
- [Ensaio de contato no Gazebo Harmonic](../06-mecanum-gazebo/): reto, lateral e giro passaram no CI; compare os deslocamentos com a matriz ideal. [Ver GIF dos três movimentos](../06-mecanum-gazebo/ep06-gazebo-replay.gif).
