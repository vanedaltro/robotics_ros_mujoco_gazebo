---
title: "10.3 · Projeto · Equilíbrio sobre duas pernas telescópicas"
description: "Peça a um robô de duas rodas para andar 36 centímetros. Ele vai a 44, pensa melhor e volta. Dê um empurrãozinho no caminho e ele vai a 46. Não caiu em momento nenhum.…"
---

Peça a um robô de duas rodas para andar 36 centímetros. Ele vai a 44, pensa melhor e volta. Dê um empurrãozinho no caminho e ele vai a 46. Não caiu em momento nenhum. Então o controlador é bom ou ruim?

Depende do que você pediu a ele. Neste projeto a gente monta o robô no MuJoCo, calcula os ganhos com LQR, empurra e lê o resultado sem maquiagem.

Um aviso logo de saída: este é **outro robô**. Ele tem pernas telescópicas com mola, e não as pernas articuladas do R180 da [Parte 7](/r180/modelo/). Os números daqui não valem lá.

**Antes de começar:** [LQR](/controle/lqr/), [MuJoCo](/robo-real/mujoco/) e [linearização](/controle/espaco-de-estados/).

## O robô

Um tronco de 8 kg. De cada lado, uma perna que estica e encolhe (0,5 kg) e uma roda (0,5 kg, raio de 0,10 m). Total de 10 kg, ou 98,1 N. São quatro motores: força em cada perna e torque em cada roda.

Cuidado com duas forças parecidas:

- cada **roda** empurra o chão com metade do robô inteiro: $98{,}1/2=49{,}05$ N;
- cada **perna** sustenta só metade do tronco: $8\cdot9{,}81/2=39{,}24$ N.

Trocar uma pela outra faz o robô dar um pulinho quando a simulação começa.

O tronco está solto no espaço, então o movimento segue a equação geral, com as forças do chão $\lambda$ entrando pelo Jacobiano dos contatos $J_c$:

$$
M(q)\dot v+h(q,v)=Bu+J_c^{\mathsf T}\lambda
$$

São 10 velocidades (6 do tronco e 4 das juntas) e 11 posições, porque a orientação do tronco é guardada num quatérnio de quatro números.

![Deslocamento horizontal ampliado para mostrar a recuperação do equilíbrio.](/midia/t67.png)

[Vídeo 3D · Avanço com equilíbrio ativo](/midia/t67.mp4)

## Ganhos sem derivar nada à mão

Derivar as equações desse robô daria páginas. Em vez disso, cutuque o simulador: mude um estado um tiquinho para cima, depois para baixo, avance um passo e veja a diferença.

$$
A_{\text{coluna }i}\approx\frac{\Phi(x+\epsilon e_i)-\Phi(x-\epsilon e_i)}{2\epsilon}
$$

$\Phi$ é "rode um passo de 1 ms". O MuJoCo já traz isso pronto em `mjd_transitionFD`. Saem matrizes de 20 × 20 e 20 × 4.

Para o equilíbrio, só quatro estados interessam: avanço, pitch, velocidade e taxa de pitch. Na matriz grande são os índices 0, 4, 10 e 14. As duas rodas recebem o mesmo torque, então as colunas delas se somam.

Os pesos do LQR são 80 (avanço), 900 (pitch), 30 (velocidade), 12 (taxa de pitch) e 1 (torque). O 900 diz "não caia"; o 80 diz "e, se der, vá para o lugar certo". Repare nessa hierarquia, porque ela volta daqui a pouco.

Salve como `equilibrio.py`:

```python
import mujoco
import numpy as np
from scipy.linalg import solve_discrete_are

def lado(nome, y):
    return f"""
    <body name="guia_{nome}" pos="0 {y} 0">
      <joint name="L_{nome}" type="slide" axis="0 0 -1" range="-.08 .08" damping="30" stiffness="2000"/>
      <geom type="capsule" fromto="0 0 -.07 0 0 -.36" size=".025" mass=".5"/>
      <body name="roda_{nome}" pos="0 0 -.4">
        <joint name="giro_{nome}" type="hinge" axis="0 1 0" damping=".02"/>
        <geom type="cylinder" euler="90 0 0" size=".1 .035" mass=".5"/>
      </body>
    </body>"""

XML = f"""<mujoco>
  <option timestep=".001" integrator="implicitfast"/>
  <worldbody>
    <geom type="plane" size="5 5 .1"/>
    <body name="tronco" pos="0 0 .5">
      <freejoint/>
      <geom type="box" size=".12 .32 .06" mass="8"/>
      {lado("e", .25)}{lado("d", -.25)}
    </body>
  </worldbody>
  <actuator>
    <motor joint="L_e"/><motor joint="giro_e"/><motor joint="L_d"/><motor joint="giro_d"/>
  </actuator>
</mujoco>"""

PESO_POR_PERNA = 39.24                       # N, metade do tronco
modelo = mujoco.MjModel.from_xml_string(XML)

def em_repouso():
    dados = mujoco.MjData(modelo)
    dados.ctrl[:] = [PESO_POR_PERNA, 0, PESO_POR_PERNA, 0]
    mujoco.mj_step(modelo, dados, nstep=500)
    return dados

def projetar(Q):
    """Mede A e B cutucando o simulador; resolve o LQR do avanço e do pitch."""
    A, B = np.empty((20, 20)), np.empty((20, 4))
    mujoco.mjd_transitionFD(modelo, em_repouso(), 1e-6, True, A, B, None, None)
    escolhidos = [0, 4, 10, 14]              # avanço, pitch, velocidade, taxa de pitch
    F = A[np.ix_(escolhidos, escolhidos)]
    G = B[escolhidos, 1:2] + B[escolhidos, 3:4]     # mesmo torque nas duas rodas
    P = solve_discrete_are(F, G, np.diag(Q), np.eye(1))
    return np.linalg.solve(np.eye(1) + G.T @ P @ G, G.T @ P @ F)

def ensaiar(K, empurrao=8.0, meta=0.36, subida=2.0):
    dados = em_repouso()
    registro = []
    for passo in range(6500):
        t = passo * 0.001
        fase = np.pi * np.clip(t - 1, 0, subida) / subida
        ref = meta / 2 * (1 - np.cos(fase))
        ref_v = meta / 2 * np.pi / subida * np.sin(fase)
        q, v, R = dados.qpos, dados.qvel, dados.xmat[1]
        pitch = np.arcsin(np.clip(-R[6], -1, 1))
        rolagem = np.arctan2(R[7], R[8])
        torque = -(K @ [q[0] - ref, pitch, v[0] - ref_v, v[4]]).item()
        torque = np.clip(torque, -2, 2)
        altura = PESO_POR_PERNA + 500 * (0.5 - q[2]) - 40 * v[2]
        nivel = -100 * rolagem - 8 * v[3]
        dados.ctrl[:] = [altura + nivel, torque, altura - nivel, torque]
        dados.xfrc_applied[1, 0] = empurrao if 3.5 <= t < 3.6 else 0
        registro.append([t, q[0], ref, pitch, torque])
        mujoco.mj_step(modelo, dados)
    return np.array(registro)

if __name__ == "__main__":
    K = projetar([80, 900, 30, 12])
    print("K =", K.round(2))
    for empurrao in (0.0, 8.0):
        r = ensaiar(K, empurrao)
        print(f"empurrão {empurrao:.0f} N: pico {100 * r[:, 1].max():.1f} cm, "
              f"final {100 * r[-1, 1]:.1f} cm, pitch máx. {np.degrees(abs(r[:, 3]).max()):.1f} graus")
```

```
K = [[ -8.55 -35.44  -8.43  -2.69]]
empurrão 0 N: pico 44.0 cm, final 35.6 cm, pitch máx. 3.3 graus
empurrão 8 N: pico 45.9 cm, final 35.5 cm, pitch máx. 3.3 graus
```

Os ganhos são negativos porque a lei aplica $-K$ vezes o erro e, aqui, tanto pitch positivo quanto avanço de sobra pedem torque positivo: a roda corre para debaixo do tronco. Parece errado no avanço, mas é assim que ele inclina para trás e volta.

## Lendo o resultado sem maquiagem

![Verde mostra a posição no MuJoCo e laranja a referência. Há um empurrão em 3,5 s. A posição passa bastante da referência antes de voltar.](/midia/p67.png)

[Vídeo 2D · Avanço com equilíbrio ativo](/midia/p67.mp4)

O equilíbrio foi ótimo: 3,3° de pitch no pior momento. O posicionamento, nem tanto. Pedimos 36 cm e ele passou para 44 cm **sem ninguém encostar nele**, uns 20% a mais. O empurrão acrescentou só 2 cm. No arquivo original deste ensaio, `p67.py`, que inclui também um toque lateral de 0,5 N, a posição chega a 43,7 cm antes do empurrão e a 45,9 cm depois, aos 3,93 s. A menor força registrada entre roda e chão foi 47,9 N: nenhuma roda perdeu contato.

Por que ele passa do ponto? Para frear, um robô desses precisa inclinar para trás, e para inclinar para trás as rodas têm de **correr para a frente** do tronco. Frear começa com andar mais. Some a isso um peso de 80 contra 900, e o controlador prefere passar do ponto a se inclinar.

Dá para pedir outra coisa. Troque os pesos e veja o empurrão zero:

| Pesos (avanço, pitch, veloc., taxa) | Pico | Torque máximo |
|---|---|---|
| 80, 900, 30, 12 | 44,0 cm | 0,23 N·m |
| 80, 900, 300, 12 | 39,6 cm | 0,29 N·m |
| 8000, 900, 30, 12 | 38,4 cm | 0,38 N·m |
| os originais, com subida em 3,9 s | 40,6 cm | 0,08 N·m |

A última linha não mexe no controlador, só pede com mais calma. Muitas vezes é o melhor remédio.

Os quatro pedidos da tabela, gravados do MuJoCo. Fique de olho na roda na hora de frear.

<cena-3d nome="frear-correndo"></cena-3d>

**Experimento.** Suba o empurrão para 20, 40 e 60 N. Preveja se o pitch máximo cresce em proporção. (Aqui deu 4,2°, 7,3° e 10,5°.)

## E para virar?

Na reta, as duas rodas recebem o mesmo torque. Para mudar o rumo, some uma diferença: $\tau_e=\tau_c-\Delta\tau$ e $\tau_d=\tau_c+\Delta\tau$. Cada roda empurra o chão com torque dividido pelo raio $R$. Com meia bitola $b$:

$$
F_x=\frac{2\tau_c}{R},\qquad M_z=\frac{2b\,\Delta\tau}{R}
$$

Com $b=0{,}25$ m, $R=0{,}10$ m e $\Delta\tau=0{,}1$ N·m, o momento de giro é 0,5 N·m, e a média não mudou: o equilíbrio nem percebe. Isso só vale enquanto nenhum motor satura:

$$
|\tau_c|+|\Delta\tau|\le\tau_{\max}
$$

Na briga pelos últimos N·m, quem ganha é o equilíbrio. Calcule $\tau_c$ primeiro e dê ao giro o que sobrar. Robô que cai olhando para o lado certo continua caído.

## Quando uma roda sai do chão

Tudo acima supõe duas rodas apoiadas. Uma roda no ar não empurra nada, e o torque nela só a faz disparar. O controlador precisa olhar a força de contato e cortar aquele motor. O ensaio de troca de apoio, com três tamanhos de empurrão, está em [Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/).

[Vídeo 3D · Troca de apoio no robô de pernas telescópicas](/midia/t71.mp4)

Ao medir uma recuperação, anote quatro coisas: erro de avanço, maior pitch, tempo sem contato e **pico de força no chão**. Um robô que termina no lugar certo depois de uma pancada de 300 N não está bem.

O modelo de origem e as animações estão em [Projetos-61-70.zip](/midia/projetos-61-70.zip), com a numeração de uma edição anterior.

## Onde isso falha

O controlador lê o estado perfeito do simulador, sem ruído nem atraso, a 1.000 Hz. Um robô de verdade não oferece nada disso. O ganho também foi calculado com o robô parado e em pé: longe dali, a linearização envelhece.

## Treino rápido

1. Para frear, a roda corre para onde?
2. Quanto cada roda empurra o chão, e quanto cada perna sustenta?
3. Quem ganha quando o torque não dá para tudo: o giro ou o equilíbrio?
4. Qual foi o jeito mais barato de passar menos do ponto?
5. Por que somar as colunas das duas rodas em B?

<details>

<summary>Respostas do treino</summary>

1. Para a frente do tronco. Assim ele inclina para trás.
2. 49,05 N a roda, 39,24 N a perna. A perna não carrega a si mesma nem a roda.
3. O equilíbrio. O giro fica com o que sobrar.
4. Pedir com mais calma: 40,6 cm com um terço do torque.
5. Porque elas recebem o mesmo torque.

</details>

## Exercícios

**1.** Por que a matriz A tem 20 linhas, se há 11 posições e 10 velocidades?

<details>

<summary>Resposta 1</summary>

O quatérnio usa quatro números para três liberdades. As variações de posição são 10, não 11. Com as 10 velocidades, 20.

</details>

**2.** Que impulso o empurrão de 8 N por 0,1 s aplica? Quanto mudaria a velocidade de um bloco solto de 10 kg?

<details>

<summary>Resposta 2</summary>

0,8 N·s, que dão 0,08 m/s. No robô a conta não é direta, porque o chão e os motores também trocam impulso com ele.

</details>

**3.** Com torque máximo de 2 N·m e τ_c = 1,7 N·m, qual o maior momento de giro disponível?

<details>

<summary>Resposta 3</summary>

Sobra Δτ = 0,3 N·m, então M = 2 × 0,25 × 0,3/0,10 = 1,5 N·m.

</details>

**4.** Ache um conjunto de pesos que passe menos de 3 cm do ponto sem ultrapassar 0,4 N·m.

<details>

<summary>Resposta 4</summary>

A linha 8000, 900, 30, 12 da tabela já serve: passa 2,4 cm com 0,38 N·m. Antes de comemorar, repita com o empurrão: com 8 N o torque já vai a 0,44 N·m e o conjunto é reprovado. Repita também com ruído nas leituras. Ganho alto de posição amplifica o que o sensor erra.

</details>

**Próximo:** [10.4 · Projeto · Duas pernas com rodas](/projetos/projeto-duas-pernas/)
