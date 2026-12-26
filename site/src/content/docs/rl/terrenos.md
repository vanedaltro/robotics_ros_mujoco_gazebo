---
title: "8.13 · R180 · Rampas, lombadas e empurrões"
description: "O LQR com correção aprendida foi treinado num chão de salão de baile. Casa de verdade tem tapete, soleira de porta e, com sorte, um cachorro. Levei o R180 para um…"
---

O LQR com correção aprendida foi treinado num chão de salão de baile. Casa de verdade tem tapete, soleira de porta e, com sorte, um cachorro. Levei o R180 para um chão mais honesto, dentro do simulador, e um empurrão de lado de 2 N o derrubou com menos de 1° de inclinação lateral. Um grau! Ninguém tomba com um grau. O que o derrubou?

**Antes de começar:** [R180 · LQR com PPO residual](/rl/ppo-residual/), [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/), [Forças na base e limite de aderência](/robos-moveis/forcas-na-base/) e [Sentir: odometria e EKF na malha](/r180/ekf-embarcado/).

## O circuito

![Rampa, duas lombadas e piso desigual, vistos de cima](/midia/r180-mapas-de-altura.png)

_A segunda lombada pega uma roda só. As cores têm escalas diferentes. Leonardo Araujo dos Santos, CC BY 4.0._

O robô anda 1,2 m por cinco pisos: plano, rampa de até 15°, lombada de até 12 mm (quase metade do raio da roda), piso desigual de até 20 mm e plano com um empurrão lateral de até 2,5 N por 0,1 s. As pernas ficam travadas nesta etapa.

Primeiro, só o LQR, com um PD segurando o rumo:

![O LQR vence os quatro desafios com o robô do projeto](/midia/r180-lqr-nos-terrenos.gif)

_Mas olhe quanto ele se afasta do alvo na rampa. Leonardo Araujo dos Santos, CC BY 4.0._

## Por que a rampa empurra o robô para longe do ponto?

Parado numa ladeira, você se inclina morro acima. O robô também precisa. Vamos por partes, com α o ângulo da rampa.

1. O peso total puxa para baixo ao longo do piso com Mg sen α. As duas rodas, de raio r, precisam segurar: 2τ = Mgr sen α.
2. Esse torque também empurra o corpo para trás. O corpo se inclina até o próprio peso compensar: mgℓ sen φ = 2τ.
3. O LQR calcula $\tau=K_1e+K_3\varphi$. Os ganhos estão em módulo, e $e$ é o erro de posição. Ele não sabe o que é rampa. Torque e inclinação já estão decididos pela física, então só o erro $e$ pode ceder:

$$
e=\frac{\tau-K_3\varphi}{K_1}.
$$

**À mão, a 10°:**

- 2τ = 0,316 × 9,81 × 0,03 × 0,1736 = 0,01615, e τ = 8,1 mN·m por roda;
- sen φ = 0,01615 / (0,29332 × 9,81 × 0,08176) = 0,0686, e φ = 3,9°;
- e = (0,0081 − 0,262 × 0,0687) / 0,0906 = −0,110 m.

```python
import numpy as np

massa_total, m, l, r, g = 0.316, 0.29332, 0.081759, 0.03, 9.81
K1, K3 = 0.09056, 0.26209                         # ganhos de posição e inclinação, em módulo

for graus in (5, 10, 15):
    alfa = np.radians(graus)
    torque = massa_total * g * r * np.sin(alfa) / 2          # por roda, para não descer
    phi = np.arcsin(2 * torque / (m * g * l))                # inclinação que cancela esse torque
    erro = (torque - K3 * phi) / K1
    print(f"rampa {graus:2d}°: {1000 * torque:4.1f} mN·m por roda, corpo a {np.degrees(phi):.1f}°, para {1000 * erro:+.0f} mm fora")
```

Saída:

```text
rampa  5°:  4.1 mN·m por roda, corpo a 2.0°, para -55 mm fora
rampa 10°:  8.1 mN·m por roda, corpo a 3.9°, para -110 mm fora
rampa 15°: 12.0 mN·m por roda, corpo a 5.9°, para -164 mm fora
```

No MuJoCo deu −110 mm a 10° e −170 a 15°. São uns 11 mm por grau de rampa. Não é desajuste: é o preço de não ter memória. Uma integral, ou uma rede que perceba o empurra-empurra constante, consegue pagar esse torque sem se afastar.

Mexa na rampa e meça. O botão liga a tal integral.

<cena-3d nome="rampa-sem-memoria"></cena-3d>

**Mude e preveja:** dobre `K1`. O erro cai pela metade? E o que você acha que acontece com a folga do equilíbrio?

<details>

<summary>O que aconteceu aqui</summary>

Cai pela metade: na rampa de 10°, de 110 para 55 mm. O corpo continua inclinado os mesmos 3,9°, porque isso quem decide é a rampa.

A folga diminui. O mesmo desvio de posição agora pede o dobro de torque, e esse torque sai do mesmo motor que segura o robô em pé.

</details>

## O caso da roda mentirosa

Voltemos ao empurrão de lado. O roteiro do crime:

1. o empurrão tira o peso de uma das rodas;
2. sem carga, ela dispara, girando no ar;
3. a média dos dois encoders conclui que **o robô** disparou;
4. o LQR reage com força total a um movimento que não existe, e derruba o robô sozinho.

Não faltou força nem inteligência. Faltou desconfiança! E temos uma testemunha: o giroscópio. Se o corpo gira a ψ̇ e a distância entre as rodas é L, as duas só podem diferir por Lψ̇. Quando a diferença passa disso em mais de 10 cm/s, alguém está mentindo, e ficamos com a roda que combina com a velocidade anterior.

```python
BITOLA = 0.121                                    # m entre as rodas

def velocidade_do_eixo(esquerda, direita, taxa_giro, anterior, tolerancia=0.10):
    """Velocidades em m/s, giro em rad/s. Desconfia da roda que não combina com o giroscópio."""
    pela_esquerda = esquerda + taxa_giro * BITOLA / 2
    pela_direita = direita - taxa_giro * BITOLA / 2
    if abs(pela_esquerda - pela_direita) < tolerancia:
        return (pela_esquerda + pela_direita) / 2
    return min(pela_esquerda, pela_direita, key=lambda v: abs(v - anterior))

casos = {"reta normal": (0.25, 0.25, 0.0), "curva de verdade": (0.19, 0.31, 1.0), "roda esquerda no ar": (1.60, 0.24, 0.0)}
for nome, (esq, dir_, giro) in casos.items():
    media = (esq + dir_) / 2
    print(f"{nome:20} média {media:.2f} m/s   com verificação {velocidade_do_eixo(esq, dir_, giro, 0.25):.2f} m/s")
```

Saída:

```text
reta normal          média 0.25 m/s   com verificação 0.25 m/s
curva de verdade     média 0.25 m/s   com verificação 0.25 m/s
roda esquerda no ar  média 0.92 m/s   com verificação 0.24 m/s
```

![O mesmo empurrão, com a média das rodas e com a verificação](/midia/r180-roda-no-ar.gif)

_À esquerda cai, à direita fica em pé. Leonardo Araujo dos Santos, CC BY 4.0._

Em 60 robôs sorteados por piso, com o mesmo LQR:

| Quedas | Lombada | Empurrão de lado |
| --- | --- | --- |
| média das rodas | 31,7% | 28,3% |
| com verificação | **6,7%** | **8,3%** |

Meia dúzia de linhas de código. Guarde esse número para comparar com o que vem agora, que levou milhões de decisões de treino.

## Agora, treinar

Testei dois caminhos:

- **do zero:** uma rede com mais entradas (inclinação lateral, rumo e taxas) e duas ações, uma soma ao LQR e outra ao rumo. Um milhão e meio de decisões;
- **continuado:** a rede do capítulo anterior segue estudando, agora nos terrenos, com passos menores. Chamam isso de ajuste fino.

Nenhuma vê o terreno chegando. Elas só sentem o tranco. O ambiente está em `sim/terrain_env.py`, no projeto. Os treinos:

```bash
python -m sim.rl_train terreno 0 1500000
python -m sim.rl_train ajuste 0
```

![A rede do zero em quatro momentos do treino, na rampa de 12°](/midia/r180-treino-na-rampa.gif)

_Não cai nenhuma vez, porque o LQR segura. O erro vai de uns 100 para 70 mm. Leonardo Araujo dos Santos, CC BY 4.0._

E a prova, com 60 robôs novos por piso. Nas redes, uma semente por número:

| Quedas, % | Plano | Rampa | Lombada | Desigual | Lateral |
| --- | --- | --- | --- | --- | --- |
| LQR | 2 | 2 | 7 | 2 | 8 |
| LQR ajustado | 2 | 2 | 15 | 2 | 8 |
| PPO do capítulo anterior | 2 / 2 / 2 | 2 / 0 / 2 | 8 / 8 / 10 | 0 / 2 / 0 | 7 / 8 / 8 |
| PPO do zero | 2 / 0 / 0 | 2 / 0 / 0 | 7 / 17 / 7 | 2 / 0 / 0 | 7 / 8 / 5 |
| PPO continuado | 0 / 2 / 0 | 2 / 2 / 0 | 10 / 12 / 10 | 0 / 2 / 0 | 8 / 8 / 8 |

![Quedas e erro no fim, por terreno](/midia/r180-resultado-terrenos.png)

_"PPO do caderno 15" é a rede do capítulo anterior. Leonardo Araujo dos Santos, CC BY 4.0._

Seria ótimo contar que o treino nos terrenos resolveu tudo. Não resolveu nada que se possa medir:

- a rede que **nunca viu uma rampa** erra de 25 a 42 mm nela. A continuada, de 31 a 46. Para a rede, rampa parece um erro no sensor de inclinação, e isso ela já sabia compensar;
- do zero ficou pior: 60 a 72 mm na rampa, e um desvio de rumo de 2 a 4° no plano, onde o PD quase não erra. Mais liberdade não é mais resultado;
- em quedas, ninguém se destaca. As diferenças são de poucos robôs em 60;
- o que mais evitou quedas foi **consertar o sensor**.

![Descida de 12° com quatro controles](/midia/r180-descida-quatro-controles.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

![A rede continuada em quatro pisos, perto do máximo do treino](/midia/r180-ppo-nos-terrenos.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Aumentei a dificuldade em 60%, com lombadas de até 19 mm e empurrões de até 4 N. Todos os controles caíram em 38 a 52% das lombadas e em 32 a 50% dos empurrões. Quando todo mundo falha junto, desconfie da física, não do treino.

## Quanto empurrão o robô aguenta de lado?

Os motores só empurram para a frente e para trás. De lado, quem segura é a largura. Para levantar uma roda com força **constante**, o momento da força, a 11,2 cm do chão, precisa vencer o do peso, a meia bitola da outra roda:

$$
F\,h=Mg\,\frac{L}{2}\;\Rightarrow\;F=\frac{0{,}316\times9{,}81\times0{,}0605}{0{,}112}=1{,}67\ \text{N}.
$$

Mas no simulador ele aguentava mais que isso. A conta está errada? Não, a pergunta é que era outra. O empurrão dura 0,1 s, e levantar a roda não é tombar. Um bloco rígido girando em torno da roda de apoio mostra a diferença:

```python
import numpy as np

massa, g, meia_bitola = 0.316, 9.81, 0.0605
altura_cm, altura_empurrao = 0.106, 0.112         # m acima do chão
inercia_roll = 6.4e-4 + massa * (altura_cm**2 + meia_bitola**2)   # em torno da roda de apoio

estatico = massa * g * meia_bitola / altura_empurrao
print(f"força constante que começa a levantar a roda: {estatico:.2f} N")

def empurrar(forca, duracao=0.1, dt=1e-4):
    """Bloco rígido que só pode girar em torno da roda de apoio."""
    braco = np.hypot(altura_cm, meia_bitola)
    tombo = np.arctan2(meia_bitola, altura_cm)    # ângulo em que o peso passa da roda
    angulo = taxa = maior = 0.0
    for k in range(20000):
        torque = forca * altura_empurrao * np.cos(angulo) if k * dt < duracao else 0.0
        torque -= massa * g * braco * np.sin(tombo - angulo)
        taxa += torque / inercia_roll * dt
        angulo += taxa * dt
        if angulo <= 0:
            angulo, taxa = 0.0, max(taxa, 0.0)
            if k * dt > duracao:
                break
        maior = max(maior, angulo)
        if angulo > tombo:
            return "tomba"
    return f"levanta até {np.degrees(maior):.1f}° e volta"

for forca in (1.5, 2.0, 2.5, 3.0, 3.5):
    print(f"{forca:.1f} N durante 0,1 s: {empurrar(forca)}")
print(f"2,0 N durante 0,5 s: {empurrar(2.0, 0.5)}")
```

Saída:

```text
força constante que começa a levantar a roda: 1.67 N
1.5 N durante 0,1 s: levanta até 0.0° e volta
2.0 N durante 0,1 s: levanta até 2.6° e volta
2.5 N durante 0,1 s: levanta até 9.1° e volta
3.0 N durante 0,1 s: levanta até 25.8° e volta
3.5 N durante 0,1 s: tomba
2,0 N durante 0,5 s: tomba
```

Com 3 N ele fica por um fio. Com 3,5 N, tchau. O que conta é força **vezes tempo**, o impulso. E tombo lateral se resolve com serrote: rodas mais afastadas ou centro de massa mais baixo.

## Onde isso falha

O pneu simulado é rígido, e borracha de verdade come parte da lombada. O bloco do último código não escorrega nem se equilibra. E as pernas, que poderiam encolher de um lado e esticar do outro, passaram o capítulo inteiro travadas. Que desperdício.

## Treino rápido

1. Numa rampa, o LQR para na marca?
2. O que paga esse torque sem erro de posição?
3. Uma roda dispara no ar. Quem denuncia a mentira?
4. O que mais evitou quedas, treinar ou consertar o sensor?
5. 3 N por 0,1 s ou 2 N por 0,5 s. Qual tomba o bloco do capítulo?

<details>

<summary>Respostas do treino</summary>

1. Não. Desvia uns 11 mm por grau.
2. Uma integral.
3. O giroscópio.
4. Consertar o sensor.
5. O segundo. Conta força vezes tempo.

</details>

## Exercícios

**1.** O robô gira a 1,5 rad/s. A roda direita marca 0,40 m/s e a esquerda 0,22. Alguma está mentindo?

<details>
<summary>Resposta 1</summary>

O giro explica 0,121 × 1,5 = 0,18 m/s de diferença, e a diferença é exatamente 0,18. As duas dizem a verdade. É só uma curva.

</details>

**2.** Com bitola de 160 mm, que força constante começa a levantar a roda?

<details>
<summary>Resposta 2</summary>

0,316 × 9,81 × 0,080 / 0,112 = 2,21 N, contra 1,67. Um terço a mais, sem uma linha de código.

</details>

**3.** Na lombada, o LQR caiu em 4 de 60 e o LQR ajustado em 9 de 60. Dá para afirmar que o ajustado é pior ali? E entre 19 e 4 quedas em 60, o efeito da verificação das rodas?

<details>
<summary>Resposta 3</summary>

No primeiro caso, não: o teste de Fisher dá p perto de 0,24. No segundo, p fica abaixo de 0,001. O conserto do sensor é um efeito de verdade.

</details>

**4.** Por que não deixar a rede aprender a lidar com a roda no ar?

<details>
<summary>Resposta 4</summary>

Talvez ela aprendesse, gastando treino e sem garantia. A medida está errada por um motivo conhecido, e a correção cabe em meia dúzia de linhas que dá para testar. Conserte a informação antes de treinar em cima dela.

</details>

**Próximo:** [R180 · Uma rede para rodas e pernas](/rl/rede-unica/)
