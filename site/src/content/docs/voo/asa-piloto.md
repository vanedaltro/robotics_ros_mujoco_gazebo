---
title: "V13 · Piloto automático"
description: "Uma rajada derrubou o avião um metro. Quem voa por instinto puxa o manche. Só que nariz para cima custa velocidade, e avião sem velocidade não sobe, cai. Como…"
---

Uma rajada derrubou o avião um metro. Quem voa por instinto puxa o manche. Só que nariz para cima custa velocidade, e avião sem velocidade não sobe, cai. Como recuperar altura sem trocar um problema por outro pior?

Mexendo em duas coisas juntas, profundor e motor, na proporção certa. Quem calcula a proporção é o LQR.

**Antes de começar:** [modos do avião](/voo/asa-modos/), com `aviao.py` e `equilibrio.py` salvos, e [LQR](/controle/lqr/). Eixos da aviação: D cresce para **baixo**.

## O que o controlador enxerga

Para segurar altitude basta a metade longitudinal do avião, com um estado a mais: a própria altitude. São cinco desvios em relação ao voo nominal, $z=(u,w,q,\theta,D)$, e dois comandos, profundor e tração.

De onde vem a linha de D? Em voo simétrico, $\dot D=-u\sin\theta+w\cos\theta$. Derive em volta do trim, em que $\theta_0=\alpha_0$:

$$
\delta\dot D=-\sin\theta_0\,\delta u+\cos\theta_0\,\delta w-V_0\,\delta\theta
$$

O último termo é o que manda: 1 rad de nariz para cima são 14 m/s de subida, e D diminui. Agora o sinal que derruba projetos: um avião um metro **abaixo** do alvo tem δD = **+1**. Troque isso e o piloto automático mergulha com muita confiança.

## A tabela de preços

O LQR escolhe o ganho K que minimiza a soma, no tempo, de $z^TQz+\nu^TR\nu$, com ν a correção dos comandos. Usamos:

$$
Q=\operatorname{diag}(1,\ 1,\ 0{,}3,\ 10,\ 0{,}5),\qquad R=\operatorname{diag}(20,\ 1)
$$

Leia como preços. Errar 1 rad de arfagem custa 10; errar 1 m de altitude custa 0,5. Um radiano de profundor custa 20 e um newton de motor custa 1. Parece desigual, mas 1 rad de profundor é um absurdo e 1 N é rotina. Os pesos carregam as unidades nas costas.

```python
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve_continuous_are
from aviao import derivada
from equilibrio import equilibrio, jacobiano

x0, u0 = equilibrio()
A = jacobiano(lambda x: derivada(x, u0), x0)
B = jacobiano(lambda u: derivada(x0, u), u0)
estados = [3, 5, 10, 7, 2]
entradas = [0, 3]
a = A[np.ix_(estados, estados)]
b = B[np.ix_(estados, entradas)]
print("linha da altitude:", a[4].round(4))

Q = np.diag([1, 1, 0.3, 10, 0.5])
R = np.diag([20, 1])
P = solve_continuous_are(a, b, Q, R)
K = np.linalg.solve(R, b.T @ P)
print("K:\n", K.round(3))
print("polos:", np.linalg.eigvals(a - b @ K).round(3))
```

```text
linha da altitude: [-7.9e-03  1.0e+00  0.0e+00 -1.4e+01  0.0e+00]
K:
 [[ 0.082 -0.004 -0.204 -1.788  0.141]
 [ 0.647 -0.002 -0.015 -0.134 -0.321]]
polos: [-12.077+9.404j -12.077-9.404j  -2.292+1.957j  -2.292-1.957j
  -0.369+0.j   ]
```

A linha da altitude bateu com a dedução. Agora leia a última coluna de K. O comando é −Kz, então, um metro abaixo:

* profundor: −0,141 rad, que levanta o nariz;
* motor: +0,321 N, para pagar a subida.

E a primeira coluna: se a velocidade cair, o motor empurra e o nariz abaixa. O LQR descobriu sozinho o que o instrutor de voo repete.

Todos os polos têm parte real negativa. O mais lento, −0,369, diz que a altitude leva uns 3 s para cada redução a 37%.

## Agora no avião completo

O teste usa as 12 equações não lineares, com limites: profundor em ±0,35 rad (20°) e motor de 0 a 12 N. E não vamos ser bonzinhos: além de 1 m, tente 5 e 20.

```python
def comando(x):
    correcao = K @ (x - x0)[estados]
    u = u0.copy()
    u[entradas] = np.clip(u0[entradas] - correcao, [-0.35, 0], [0.35, 12])
    return u

def recuperar(altura_perdida, duracao=12):
    inicio = x0.copy()
    inicio[2] += altura_perdida
    voo = solve_ivp(lambda t, x: derivada(x, comando(x)), [0, duracao], inicio, max_step=0.03, rtol=1e-7, atol=1e-9)
    comandos = np.array([comando(x) for x in voo.y.T])
    return voo, comandos

for altura in [1, 5, 20]:
    voo, comandos = recuperar(altura)
    velocidade = np.linalg.norm(voo.y[3:6], axis=0).min()
    alfa = np.rad2deg(np.arctan2(voo.y[5], voo.y[3])).max()
    arfagem = np.rad2deg(voo.y[7]).max()
    print("abaixo", altura, "m | sobra", voo.y[2, -1].round(4), "m | V mínima", velocidade.round(2), "m/s | alfa máximo", alfa.round(1), "| arfagem máxima", arfagem.round(1), "graus")
```

```text
abaixo 1 m | sobra 0.0057 m | V mínima 13.73 m/s | alfa máximo 1.7 | arfagem máxima 4.2 graus
abaixo 5 m | sobra 0.0327 m | V mínima 12.57 m/s | alfa máximo 6.4 | arfagem máxima 19.1 graus
abaixo 20 m | sobra 0.2359 m | V mínima 8.22 m/s | alfa máximo 13.8 | arfagem máxima 71.9 graus
```

Um metro: em 12 s sobram 6 mm. Perfeito.

Vinte metros: o computador diz que deu certo. **Não acredite.** O avião apontou o nariz a 72° e a asa precisou de $C_L=1{,}42$, quando o máximo dela é 1,2. No céu ele teria estolado no meio do caminho. O nosso modelo não sabe o que é [estol](/voo/asa-aerodinamica/), e por isso achou tudo ótimo.

![As três recuperações. Com 20 m de erro, a velocidade despenca enquanto a altitude sobe bonito.](/midia/altitude.png)

![Recuperação de um metro, partindo de −1 m. A curva é só do avião didático. O rótulo "A6" é de uma edição anterior.](/midia/a6.png)

[Assistir à animação da recuperação · 8 s](/midia/a6.mp4)

O conserto usado na prática é não pedir 20 m de uma vez. Mova o alvo aos poucos, em uma rampa de 1 ou 2 m/s, e limite a arfagem. O controlador só vê erros pequenos e nunca sai da região em que foi projetado. Com os mesmos 20 m em rampa de 1,5 m/s, o nariz não passa de 8°, a velocidade fica acima de 12,4 m/s e a asa pede no máximo $C_L=0{,}37$.

Peça os 20 m dos dois jeitos:

<cena-3d nome="subir-sem-estolar"></cena-3d>

## Sensores de verdade

O controlador acima lê cinco estados perfeitos. O avião mede outras coisas: altitude no barômetro, velocidade no Pitot, ângulos e taxas na IMU. Escreva essa relação como $\delta y=C\,\delta x+D\,\delta u$:

```python
def sensores(x):
    altitude = -x[2]
    velocidade = np.linalg.norm(x[3:6])
    return np.array([altitude, velocidade, x[6], x[7], x[8], x[10]])

C = jacobiano(sensores, x0)
D = np.zeros((6, 4))
print(A.shape, B.shape, C.shape, D.shape)
print("linha da velocidade:", C[1, 3:6].round(5), "=", (x0[3:6] / 14).round(5))
```

```text
(12, 12) (12, 4) (6, 12) (6, 4)
linha da velocidade: [0.99997 0.      0.00789] = [0.99997 0.      0.00789]
```

A derivada da norma é o próprio vetor dividido pela norma, e a segunda linha confirma. D é zero porque nenhuma dessas saídas responde ao comando no mesmo instante. Um acelerômetro responderia: mexeu no motor, mudou a força.

Para reconstruir os cinco estados a partir de seis medidas com ruído, use um [observador](/estimacao/lqg/) ou um [filtro de Kalman](/estimacao/kalman/).

## Qual simulador usar?

O nosso `aviao.py` tem 60 linhas e você entende todas. Chega uma hora em que isso não basta. Escolha pela pergunta:

| Pergunta | Ferramenta |
| --- | --- |
| Como o formato da asa muda as forças? | [AeroSandbox](https://aerosandbox.readthedocs.io/en/master/autoapi/aerosandbox/aerodynamics/aero_3D/aero_buildup/index.html): estima forças e derivadas de estabilidade a partir da geometria |
| Como um avião conhecido responde ao profundor? | [JSBSim](https://jsbsim-team.github.io/jsbsim-reference-manual/): dinâmica de voo com aeronaves prontas |
| Como o piloto automático faz uma missão? | [Gazebo com PX4](https://docs.px4.io/main/en/sim_gazebo_gz/vehicles): o software real do piloto rodando com sensores simulados |
| Como o trem de pouso comprime no chão? | [MuJoCo](https://mujoco.readthedocs.io/en/stable/computation/fluid.html): juntas e contatos; o modelo de ar dele é simples |

Duas regras ao misturar ferramentas. Confira área, corda, eixos e unidades antes de copiar um coeficiente. E deixe **uma só** integrar o movimento, senão o arrasto entra duas vezes.

### Comparar simuladores sem comparar aviões

Com mesma massa, inércia, densidade e velocidade no ar, compare primeiro o trim. Só depois dê o mesmo pulso nos dois. Se já discordam antes do pulso, o erro está nas condições iniciais. Se a resposta sai igual e invertida, é o sinal do profundor. E cuidado com pés, graus e nós: velocidade calibrada em nós não é velocidade verdadeira, porque a densidade do ar entra no meio.

O pacote para baixar traz `jsb.py`, que pede ao JSBSim um Cessna 172P em equilíbrio a 3.000 pés e 95 nós calibrados e o deixa voar 5 s sem ninguém tocar em nada:

```text
variação de altitude em m -0.29224985421001914
```

Vinte e nove centímetros em 5 s: o trim está bom. Isso valida o procedimento em outro avião. Não valida os coeficientes do nosso, e o ganho K daqui não serve no Cessna. Para um piloto automático inteiro no JSBSim, vá ao [projeto V15](/voo/projeto-asa-fixa/).

## Mude e preveja

Troque o preço do motor de 1 para 100. Quem vai fazer o serviço de subir? O que deve acontecer com a velocidade mínima? Rode com 5 m.

<details>

<summary>O que aparece</summary>

Sobra tudo para o nariz. A velocidade mínima cai de 12,57 para 11,52 m/s, e a volta fica preguiçosa: depois de 12 s ainda faltam 60 cm, contra 3 cm antes, e o avião continua lento, a 13 m/s. Puxar o nariz troca velocidade por altura. Quem paga a conta da subida é o motor, e você o proibiu de trabalhar.

</details>

## Onde isso falha

Este piloto segura altitude perto de 14 m/s e só. Não vira, não navega, não protege contra estol, não conhece vento nem ruído. E polos bonitos são uma promessa local: quando o profundor bate no limite, a promessa cai.

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip). `laboratorios.py` gera `matrizes.npz`, com A, B, C, D, K e o ponto de voo.

## Treino rápido

1. O avião está 1 m abaixo do alvo. Qual o sinal de $\delta D$?
2. Só puxar o nariz recupera a altura?
3. O simulador disse que a subida de 20 m deu certo. O que você confere antes de acreditar?
4. Como pedir 20 m sem assustar o piloto?
5. O ganho deste avião serve no Cessna?

<details>

<summary>Respostas do treino</summary>

1. Positivo. D aponta para baixo.
2. Por pouco tempo. Sem motor, a subida é paga com velocidade.
3. O ângulo de ataque e o $C_L$. O modelo não sabe estolar.
4. Em rampa: mova o alvo aos poucos.
5. Não. Outro avião, outro ganho.

</details>

## Exercícios

**1.** O avião tem 12 estados. Por que K é 2 × 5?

<details>
<summary>Resposta 1</summary>

Cada linha calcula um dos dois comandos usados, a partir dos cinco desvios longitudinais. Os outros sete estados não entram nesta malha.

</details>

**2.** Esse ganho mantém o avião no rumo?

<details>
<summary>Resposta 2</summary>

Não. Rumo e trajetória lateral pedem outra malha, com aileron e leme, e depois um teste das duas juntas no modelo completo. É o assunto do próximo capítulo.

</details>

**3.** Use a última coluna de K: a que erro de altitude o profundor bate no limite de −0,35 rad, partindo do trim?

<details>
<summary>Resposta 3</summary>

O trim é +0,030 rad, então há 0,380 rad de folga: $0{,}380/0{,}141=2{,}7$ m. Com 5 m ele já começa saturado.

</details>

**4.** Se o avião estiver 2 m **acima** do alvo, quais são as correções iniciais?

<details>
<summary>Resposta 4</summary>

δD = −2. Profundor: $-0{,}141\cdot(-2)=+0{,}28$ rad, nariz para baixo. Motor: $+0{,}321\cdot(-2)=-0{,}64$ N.

</details>

**Próximo:** [V14 · Aviões: controle lateral e navegação](/voo/navegacao-de-avioes/)
