---
title: "10.6 · Projeto · Mini motor de física"
description: "Você confiou no MuJoCo o livro inteiro. O que tem lá dentro? Neste projeto a gente escreve um motor de física pequeno, com gravidade, batidas e piso, e coloca ele…"
---

Você confiou no MuJoCo o livro inteiro. O que tem lá dentro? Neste projeto a gente escreve um motor de física pequeno, com gravidade, batidas e piso, e coloca ele para disputar com o MuJoCo. Spoiler: na queda os dois empatam até a décima quinta casa. Na batida, discordam por 30 cm. E nenhum dos dois está com defeito.

**Antes de começar:** [Simulação numérica](/fisica/simulacao-numerica/) e [Impacto e restituição](/bracos/impacto/).

![Dois discos no mini motor de física](/midia/d46.png)

*Gravidade, piso e uma batida entre discos. A numeração na imagem é de uma edição anterior. ▶ [Vídeo · Física, a partir de 01:30](/midia/hd-05-fisica.mp4).*

## Etapa 1 · A ordem de duas linhas

Um motor de física avança em passos de $h$ segundos. Em cada um, atualiza velocidade e posição. Em qual ordem?

Teste em uma massa presa a uma mola, com $m=k=1$. A energia é $E=(q^2+v^2)/2$ e deveria ficar parada. No **Euler explícito**, as duas linhas usam os valores antigos: $q'=q+hv$ e $v'=v-hq$. Eleve ao quadrado e some. Os termos cruzados se cancelam:

$$
E'=(1+h^2)\,E
$$

A energia cresce em todo passo, sem exceção. No **semi-implícito**, a posição usa a velocidade **nova**. É só trocar a ordem.

```python
h = 0.1
q_a, v_a = 1.0, 0.0          # Euler explícito
q_b, v_b = 1.0, 0.0          # Euler semi-implícito
for passo in range(1, 1001):
    q_a, v_a = q_a + h * v_a, v_a - h * q_a
    v_b = v_b - h * q_b
    q_b = q_b + h * v_b
    if passo in (1, 10, 100, 1000):
        print(f"{passo:4d} passos  explícito {(q_a**2 + v_a**2) / 2:.4g} J   semi-implícito {(q_b**2 + v_b**2) / 2:.4f} J")
```

```text
   1 passos  explícito 0.505 J   semi-implícito 0.4950 J
  10 passos  explícito 0.5523 J   semi-implícito 0.4790 J
 100 passos  explícito 1.352 J   semi-implícito 0.4778 J
1000 passos  explícito 1.048e+04 J   semi-implícito 0.5213 J
```

Um inventou 10 mil joules. O outro balança em torno do valor certo, 0,5 J, sem fugir. Mesmo custo, uma linha trocada de lugar.

![Energia numérica conforme o integrador](/midia/d40.png)

*O semi-implícito pertence a uma família chamada simplética, que não deixa a energia escapar em sistemas sem perdas, com passo adequado. A numeração na imagem é de uma edição anterior.*

Se algum componente for muito rápido, como um contato duro, ele obriga o passo inteiro a ser minúsculo. É a rigidez numérica, tratada em [Simulação numérica](/fisica/simulacao-numerica/).

## Etapa 2 · O motor

A receita de cada passo: gravidade, movimento, correções.

```mermaid
flowchart LR
  A["Gravidade muda v"] --> B["v muda a posição"]
  B --> C["Alguém se sobrepôs?"]
  C -->|sim| D["Impulso e separação"]
  C -->|não| A
  D --> A
```

Quando dois discos se sobrepõem, fazemos duas coisas. O impulso corrige as velocidades. Depois separamos as posições, e o mais leve anda mais.

```python
import numpy as np
import mujoco

g = 9.81

def impulso(v1, v2, normal, m1, m2, e):
    aproximacao = (v2 - v1) @ normal
    if aproximacao >= 0:
        return v1, v2
    P = -(1 + e) * aproximacao / (1 / m1 + 1 / m2)
    return v1 - P * normal / m1, v2 + P * normal / m2

class Mundo:
    def __init__(self, posicoes, velocidades, massas, raios, e=0.55):
        self.p = np.array(posicoes, float)
        self.v = np.array(velocidades, float)
        self.m = np.array(massas, float)
        self.r = np.array(raios, float)
        self.e = e

    def passo(self, h):
        self.v[:, 1] -= g * h            # 1. a gravidade muda a velocidade
        self.p += self.v * h             # 2. a velocidade nova muda a posição
        for i in range(len(self.p)):     # 3. as batidas corrigem as duas
            for j in range(i):
                self.disco_com_disco(j, i)
        for i in range(len(self.p)):
            self.disco_com_piso(i)

    def disco_com_disco(self, j, i):
        separacao = self.p[i] - self.p[j]
        distancia = np.linalg.norm(separacao)
        invasao = self.r[i] + self.r[j] - distancia
        if invasao <= 0:
            return
        n = separacao / distancia if distancia > 1e-12 else np.array([1.0, 0.0])
        self.v[j], self.v[i] = impulso(self.v[j], self.v[i], n, self.m[j], self.m[i], self.e)
        total = self.m[i] + self.m[j]
        self.p[i] += n * invasao * self.m[j] / total
        self.p[j] -= n * invasao * self.m[i] / total

    def disco_com_piso(self, i):
        if self.p[i, 1] < self.r[i]:
            self.p[i, 1] = self.r[i]
            if self.v[i, 1] < 0:
                self.v[i, 1] *= -self.e

mundo = Mundo([[-1.4, 1.3], [0.4, 1.35]], [[2, 0.1], [-1, 0]], [1, 1], [0.2, 0.2])
menor_altura = menor_distancia = np.inf
for _ in range(1500):
    mundo.passo(0.001)
    menor_altura = min(menor_altura, mundo.p[:, 1].min())
    menor_distancia = min(menor_distancia, np.linalg.norm(mundo.p[0] - mundo.p[1]))
print("menor altura:", round(menor_altura, 6), " menor distância:", round(menor_distancia, 6))
print("momento horizontal:", (mundo.m @ mundo.v[:, 0]).round(12))
```

```text
menor altura: 0.2  menor distância: 0.4
momento horizontal: 1.0
```

Ninguém afundou no piso (raio 0,2 m) nem no vizinho (soma 0,4 m). O momento horizontal começou em 2 − 1 = 1 e terminou em 1. Sem atrito, tinha de ser assim.

## Etapa 3 · O duelo

Solte a mesma esfera nos dois motores, com a base a 1 m do piso, massa, passo e gravidade iguais. Coloque isto no fim do mesmo arquivo:

```python
def comparar(h):
    modelo = mujoco.MjModel.from_xml_string(f"""
    <mujoco><option timestep="{h}" integrator="Euler" gravity="0 0 -9.81"/>
    <worldbody><geom type="plane" size="3 3 .1"/>
      <body pos="0 0 1.1"><joint type="slide" axis="0 0 1"/>
        <geom type="sphere" size=".1" mass="1"/></body>
    </worldbody></mujoco>""")
    dados = mujoco.MjData(modelo)
    bola = Mundo([[0, 1.1]], [[0, 0]], [1], [0.1])
    registro = []
    for k in range(round(0.95 / h)):
        bola.passo(h)
        mujoco.mj_step(modelo, dados)
        registro.append([(k + 1) * h, bola.p[0, 1], 1.1 + dados.qpos[0], dados.ncon])
    registro = np.array(registro)
    t, nosso, deles, contatos = registro.T
    livre = t <= 0.4
    erro = abs(nosso - (1.1 - g * t**2 / 2))[livre].max()
    print(f"h={h}  erro na queda {1000 * erro:.3f} mm  primeiro contato {t[contatos > 0][0]:.3f} s")
    print(f"   nós x MuJoCo: na queda {abs(nosso - deles)[livre].max():.1e} m, depois {abs(nosso - deles)[~livre].max():.3f} m")

comparar(0.002)
comparar(0.001)
```

```text
h=0.002  erro na queda 3.924 mm  primeiro contato 0.454 s
   nós x MuJoCo: na queda 1.6e-15 m, depois 0.301 m
h=0.001  erro na queda 1.962 mm  primeiro contato 0.453 s
   nós x MuJoCo: na queda 3.7e-15 m, depois 0.302 m
```

Leia com calma, porque há três lições aqui:

1. **Os dois concordam e os dois erram.** Contra a fórmula exata, ambos erram 3,9 mm. Usam o mesmo integrador. Concordar com outro simulador não é o mesmo que estar certo.
2. **Passo pela metade, erro pela metade.** É a assinatura de um método de primeira ordem.
3. **A diferença de 30 cm não diminui com o passo.** Então não é erro numérico. São duas **leis de contato** diferentes: o nosso devolve 55% da velocidade na hora, e o MuJoCo usa um contato macio que, com os parâmetros padrão, quase não quica.

![Altura no mini motor e no MuJoCo](/midia/d47.png)

*As curvas coincidem na queda e se separam no choque. A numeração na imagem é de uma edição anterior.*

Mexa no passo e no quique, e veja qual dos dois erros cada um muda.

<cena-3d nome="duelo-na-batida"></cena-3d>

Qual está certo? Pergunte a uma bola de verdade. Isso é validar. O resto é conferir a aritmética.

## Etapa 4 · Barra, giro e atrito

O segundo motor, no arquivo `contatos.py`, tem três discos que giram. Dois deles são ligados por uma barra de 0,46 m. Agora várias regras valem ao mesmo tempo, e corrigir uma estraga a outra.

A saída é insistir. Passe por cada regra, corrija a velocidade só para ela, vá para a próxima e repita a volta. Cada volta é uma **varredura**. O impulso acumulado respeita os limites: o chão não puxa, e o atrito fica entre $-\mu P_n$ e $+\mu P_n$. Esse método se chama impulsos sequenciais, e muito jogo que você já jogou usa algo parecido.

Erros de posição são devolvidos aos poucos: 18% do desvio da barra e 15% da invasão por passo. São escolhas numéricas, não física.

![Discos com atrito e barra](/midia/experimento-8.png)

*▶ [Vídeo · Movimento, a partir de 01:45](/midia/movimento.mp4).*

Extraia [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e rode na pasta de `contatos.py`. Se precisar instalar algo, veja [MuJoCo: construir e testar um robô](/robo-real/mujoco/).

```python
from contatos import mundo

for atrito, varreduras in [(0.0, 16), (0.55, 1), (0.55, 16)]:
    ensaio = mundo(atrito, varreduras)
    barra = 1000 * abs(ensaio[:, 10]).max()
    invasao = -1000 * ensaio[:, 11].min()
    print(f"atrito {atrito}, {varreduras:2d} varreduras: barra {barra:.4f} mm, invasão {invasao:.2f} mm, x final {ensaio[-1, 1]:.3f} m")
```

```text
atrito 0.0, 16 varreduras: barra 0.0236 mm, invasão 0.98 mm, x final 1.376 m
atrito 0.55,  1 varreduras: barra 0.4996 mm, invasão 0.99 mm, x final 0.461 m
atrito 0.55, 16 varreduras: barra 0.0236 mm, invasão 0.98 mm, x final 0.431 m
```

![Resultados numéricos do ensaio com barra](/midia/ensaio-5.png)

Dezesseis varreduras melhoram a barra em 21 vezes. A invasão não melhora, porque vem de outro lugar: o disco já entrou no piso antes de o programa olhar. Para ela, o remédio é reduzir o passo ou calcular o instante da batida.

**Experimente:** no duelo, use `e=0` no nosso motor. A diferença para o MuJoCo cai de 30 para 3 cm. O que isso diz sobre o contato padrão dele?

<details>

<summary>O que aconteceu aqui</summary>

Que ele quase não quica. O contato padrão do MuJoCo é uma mola com muito amortecimento: absorve a batida em vez de devolver. Se o seu robô precisa quicar, você tem que ajustar o `solref`.

</details>

## Onde isso falha

Pilhas. Dez discos empilhados tremem e afundam no nosso motor, porque ele faz uma única passagem por passo. E um disco muito rápido pode atravessar outro entre dois passos sem nunca se sobrepor. O cálculo do instante exato, em [Impacto e restituição](/bracos/impacto/), resolve o segundo problema.

## A defesa dos projetos

Este é um bom momento para olhar para trás. Para cada projeto feito, entregue um gráfico, uma métrica com unidade, a hipótese mais importante e uma condição em que ele falha.

| Projeto | Compare | Métrica |
| --- | --- | --- |
| [Robô localizado por EKF](/estimacao/ekf/) | Só encoders × encoders com GPS | Erro médio de posição, em m |
| [Duas pernas com rodas](/projetos/projeto-duas-pernas/) | Antes e depois de levantar | Inclinação, altura e margem de atrito |
| [Drone com MPC](/voo/drone-com-mpc/) | Horizonte curto × longo | Erro após 2 s e empuxo máximo |
| [Manipulador de seis juntas](/bracos/projeto-manipulador/) | Alvo perto × fora de alcance | Erros em m e rad, iterações |
| Mini motor de física | Dois passos, dois contatos | Erro de altura e instante do contato |

## Treino rápido

1. Qual a única diferença entre o Euler explícito e o semi-implícito?
2. Os dois motores concordam até a 15ª casa na queda. Estão certos?
3. Cortei o passo pela metade e a diferença não caiu. É erro numérico?
4. Para que servem as varreduras?
5. Como um disco atravessa outro sem bater?

<details>

<summary>Respostas do treino</summary>

1. A posição usa a velocidade nova, e não a antiga.
2. Não. Os dois erram 3,9 mm da mesma maneira.
3. Não. É outra lei física: o contato de cada um.
4. Para insistir até as regras valerem juntas. Corrigir uma estraga a outra.
5. Andando, em um passo, mais que o tamanho dos dois.

</details>

## Entregue

**1.** Um teste do passo: com h = 0,1 s, partindo de 1 m em repouso, quais são a velocidade e a altura depois de um passo semi-implícito? E o erro contra a fórmula exata?

**2.** Refaça o teste 1 com dois passos de 0,05 s. O erro caiu quanto?

**3.** Mostre que o seu motor conserva momento em uma batida entre massas 1 e 3 kg.

**4.** Faça um disco pequeno a 500 m/s atravessar outro. Explique e proponha um conserto.

<details>
<summary>Resposta 1</summary>

v = −0,981 m/s e altura 1 − 0,0981 = 0,9019 m. A exata é 1 − 0,04905 = 0,95095 m. O erro é 0,04905 m.

</details>

<details>
<summary>Resposta 2</summary>

As velocidades são −0,4905 e −0,981 m/s. A queda soma 0,024525 + 0,04905 = 0,073575 m. O erro é 0,024525 m, a metade.

</details>

<details>
<summary>Resposta 3</summary>

Compare a soma m·v antes e depois de `disco_com_disco`, com a gravidade desligada. O impulso entra com sinais opostos, então a soma não muda, qualquer que seja e. A correção de posição também preserva o centro de massa.

</details>

<details>
<summary>Resposta 4</summary>

Com passo de 1 ms, ele anda 0,5 m por passo. Se a soma dos dois diâmetros for menor que isso, o disco pode pular de um lado para o outro sem que nenhum passo veja a sobreposição. Calcule o instante de contato dentro do passo com a equação de segundo grau, avance até ele, aplique o impulso e continue com o tempo que sobrou.

</details>

**Material para baixar:** [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) e [Derivacoes.ipynb](/midia/derivacoes.ipynb).

**Próximo:** [10.7 · Projeto · Monte o seu robô de verdade](/projetos/projeto-robo-de-verdade/)
