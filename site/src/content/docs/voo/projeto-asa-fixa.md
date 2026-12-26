---
title: "V15 · Projeto · Piloto automático no JSBSim"
description: "Pedimos ao Cessna para ir 180 metros a leste. Ele foi a 214, percebeu, e voltou. Nada quebrou, nenhum comando saturou, o vento estava fraco. Então quem errou?"
---

Pedimos ao Cessna para ir 180 metros a leste. Ele foi a 214, percebeu, e voltou. Nada quebrou, nenhum comando saturou, o vento estava fraco. Então quem errou?

Nós, na hora de virar. Neste projeto você pilota um Cessna 172 no JSBSim, um simulador de voo aberto e bem mais detalhado que o nosso avião didático, sobe 8 metros, muda de rota com vento lateral e descobre por que o avião passou do ponto.

**Antes de começar:** [controle lateral e navegação](/voo/navegacao-de-avioes/). Depois, a mesma ferramenta volta no [VTOL que faz curva](/voo/projeto-vtol-piloto/).

## Primeiro, voar reto

Todo piloto automático começa do **trim**: a posição dos comandos em que o avião voa nivelado sem ninguém mexer. Sustentação igual ao peso, empuxo igual ao arrasto, momento zero. O JSBSim procura isso com `do_trim`.

Cuidado com as unidades, que são as da aviação. Partimos a 3.000 pés, que são 914,4 m, e a 95 nós de velocidade **calibrada**, 48,87 m/s. Só que lá em cima o ar é mais fino, e a velocidade **verdadeira** é 51,07 m/s. Se você comparar uma com a outra, o piloto começa o voo corrigindo um erro de 2 m/s que não existe.

## Virar

O curso desejado aponta para o próximo ponto. O curso atual vem da velocidade sobre o chão, e não do nariz:

$$
\chi_d=\text{atan2}(E_d-E,\,N_d-N),\qquad \chi=\text{atan2}(V_E,\,V_N)
$$

Curva se faz inclinando. Do equilíbrio da curva nivelada sai a taxa:

$$
\dot\chi=\frac{g\tan\phi}{V}
$$

O programa pede $\phi=1{,}2(\chi_d-\chi)$, com teto de 0,32 rad (18°). Por que 1,2? Substitua: a correção de curso fica $\dot\chi\approx(9{,}81/51)\cdot1{,}2\,(\chi_d-\chi)$, uma constante de tempo de 4,3 s. Lenta, como convém a um avião de turismo.

![A rota do Cessna usa escalas ampliadas para altitude e deslocamento lateral.](/midia/t69.png)

[Vídeo 3D · Subida durante a mudança de rumo](/midia/t69.mp4)

## Subir sem perder velocidade

Energia por quilo: $gh+V^2/2$. O motor muda o total. O nariz escolhe entre altura e velocidade. O piloto aplica isso com duas malhas que se ajudam: a arfagem pedida soma $0{,}004\,e_h-0{,}009\,e_V$, e a manete soma $0{,}07\,e_V+0{,}01\,e_h$, com os erros medidos como desejado menos atual.

Olhe o sinal do $-0{,}009\,e_V$. Se o avião está lento, o nariz **baixa**. Parece errado quando ele também está baixo demais. Mas sem velocidade não há asa.

Esses ganhos foram ajustados à mão, em simulação, para este avião. Não vieram de um LQR, e os sinais dos comandos seguem o modelo `c172p`.

## O piloto inteiro

Instale com `pip install jsbsim`. O Cessna vem junto. A subida vai de 5 a 17 s, e uma rajada para leste sopra entre 20 e 30 s, com pico de 2 m/s.

```python
import jsbsim
import numpy as np

PE = 0.3048                                  # m
aviao = jsbsim.FGFDMExec(None)
aviao.set_debug_level(0)
aviao.load_model("c172p")
partida = {"h-sl-ft": 3000, "vc-kts": 95, "psi-true-deg": 0, "gamma-deg": 0, "lat-gc-deg": 0}
for nome, valor in partida.items():
    aviao["ic/" + nome] = valor
aviao["propulsion/set-running"] = -1         # motor ligado
aviao.run_ic()
aviao.do_trim(0)                             # acha o voo nivelado

COMANDOS = ["elevator", "aileron", "rudder", "throttle"]
equilibrio = np.array([aviao[f"fcs/{c}-cmd-norm"] for c in COMANDOS])
arfagem_0 = aviao["attitude/theta-rad"]
V_0 = aviao["velocities/vtrue-fps"] * PE
print("equilíbrio:", equilibrio.round(3), f" V = {V_0:.2f} m/s")

PONTOS = [(700, 0), (1600, 180), (2600, 180), (4000, 180)]     # norte, leste (m)
dt = aviao.get_delta_t()
norte = leste = integral = 0.0
alvo = 0
registro = []
for k in range(round(70 / dt)):
    t = k * dt
    altura = aviao["position/h-sl-ft"] * PE - 3000 * PE
    V = aviao["velocities/vtrue-fps"] * PE
    rolagem, arfagem = aviao["attitude/phi-rad"], aviao["attitude/theta-rad"]
    p, q, r = [aviao[f"velocities/{eixo}-rad_sec"] for eixo in "pqr"]
    v_norte, v_leste = [aviao[f"velocities/v-{d}-fps"] * PE for d in ("north", "east")]

    # Navegar: troca de ponto e curso desejado
    if norte > PONTOS[alvo][0] - 50 and alvo < 3:
        alvo += 1
    curso_ref = np.arctan2(PONTOS[alvo][1] - leste, PONTOS[alvo][0] - norte)
    curso = np.arctan2(v_leste, v_norte)
    rolagem_ref = np.clip(1.2 * (curso_ref - curso), -0.32, 0.32)
    integral = np.clip(integral + dt * (rolagem_ref - rolagem), -0.45, 0.45)

    # Altura e velocidade juntas
    falta_altura = 8 * np.clip((t - 5) / 12, 0, 1) - altura
    falta_V = V_0 - V
    arfagem_ref = arfagem_0 + np.clip(0.004 * falta_altura - 0.009 * falta_V, -0.07, 0.07)
    correcao = [1.7 * (arfagem - arfagem_ref) + 0.45 * q,
                1.0 * (rolagem_ref - rolagem) - 0.24 * p + 0.12 * integral,
                0.1 * r,
                0.07 * falta_V + 0.01 * falta_altura]
    for nome, valor in zip(COMANDOS, equilibrio + correcao):
        minimo = 0 if nome == "throttle" else -1
        aviao[f"fcs/{nome}-cmd-norm"] = np.clip(valor, minimo, 1)

    vento = 2.0 * np.sin(np.pi * np.clip((t - 20) / 10, 0, 1)) ** 2
    aviao["atmosphere/wind-east-fps"] = vento / PE
    registro.append([t, altura, norte, leste, V, rolagem])
    norte += v_norte * dt
    leste += v_leste * dt
    aviao.run()

t, altura, norte, leste, V, rolagem = np.array(registro).T
print(f"altura: máx. {altura.max():.2f} m, final {altura[-1]:.2f} m (pedido 8)")
print(f"leste:  máx. {leste.max():.0f} m aos {t[leste.argmax()]:.0f} s, final {leste[-1]:.0f} m (pedido 180)")
print(f"norte final {norte[-1]:.0f} m, rolagem máx. {np.degrees(abs(rolagem).max()):.0f} graus")
```

A saída, sem a mensagem de abertura do JSBSim:

```
equilíbrio: [0.    0.    0.    0.685]  V = 51.07 m/s
altura: máx. 8.31 m, final 7.94 m (pedido 8)
leste:  máx. 214 m aos 38 s, final 175 m (pedido 180)
norte final 3554 m, rolagem máx. 16 graus
```

A altura ficou ótima, com erro final de 6 cm. Já o leste...

![Altura sobre o nível inicial em verde e referência em laranja.](/midia/p69.png)

[Vídeo 2D · Subida durante a mudança de rumo](/midia/p69.mp4) · versão original em `p69.py`, dentro de [Projetos-61-70.zip](/midia/projetos-61-70.zip). Os números dos arquivos seguem uma edição anterior do livro.

## Por que ele passou 34 metros?

O programa troca de ponto 50 m antes de chegar. A 51 m/s, isso dá **um segundo** de aviso. Agora calcule o raio da curva com 16° de inclinação:

$$
R=\frac{V^2}{g\tan\phi}=\frac{51^2}{9{,}81\cdot0{,}287}\approx920\ \text{m}
$$

Quase um quilômetro de raio e um segundo de aviso. O avião começa a virar quando já devia estar no meio da curva.

Para virar um ângulo $\Delta\chi$ tangenciando os dois trechos, comece $R\tan(\Delta\chi/2)$ antes. O trecho diagonal faz $\arctan(180/900)\approx11{,}3^\circ$ com o norte, o que dá $920\cdot0{,}099\approx91$ m. Some o tempo que o avião leva para inclinar, alguns segundos a 51 m/s, e o aviso precisa ser de umas duas centenas de metros.

Troque `- 50` por `- 250` e rode de novo:

```
altura: máx. 7.94 m, final 7.94 m (pedido 8)
leste:  máx. 181 m aos 55 s, final 180 m (pedido 180)
norte final 3563 m, rolagem máx. 10 graus
```

De 34 metros de excesso para 1. Não mexemos em ganho nenhum. O vento, o suspeito mais óbvio, era inocente: com a versão de 50 m, o máximo foi de 214 m sem vento e 215 m com 5 m/s.

Escolha o aviso e veja a curva encaixar. Os voos são do JSBSim.

<cena-3d nome="avise-antes-da-curva"></cena-3d>

**Experimento.** Aumente a velocidade de partida para 110 nós. Quanto cresce o raio? Os 250 m ainda bastam?

<details>

<summary>O que aconteceu aqui</summary>

A velocidade verdadeira vai de 51,1 para 59,1 m/s. O raio cresce com o quadrado: 34% a mais, com a mesma inclinação. Os 250 m já não bastam, e o avião passa 6 m da rota em vez de 1. Com 400 m de aviso, volta a passar só 1. Aviso em metros precisa crescer com a velocidade.

</details>

## Onde isso falha

O piloto lê o estado perfeito do simulador e o voo já começa no ar. Decolagem, pouso e estimação ficam de fora. A subtração de cursos também não trata a passagem por ±180°: esta rota segue sempre para o norte, então não aparece. Numa rota qualquer, envolva o erro com `arctan2`.

## Treino rápido

1. O avião passou da rota, sem vento forte e sem comando no limite. De quem é a culpa?
2. O dobro da velocidade, com a mesma inclinação. Quanto cresce o raio da curva?
3. O avião está lento e baixo. O piloto automático sobe ou abaixa o nariz?
4. Velocidade calibrada e verdadeira são iguais a 900 m de altura?
5. O que o `do_trim` procura?

<details>

<summary>Respostas do treino</summary>

1. De quem avisou tarde. A curva precisa começar antes do ponto.
2. Quatro vezes.
3. As duas correções brigam. A da velocidade abaixa o nariz, porque sem velocidade não há asa.
4. Não. Com o ar mais fino, a verdadeira é maior: 51,07 contra 48,87 m/s.
5. A posição dos comandos em que o avião voa nivelado sem ninguém mexer.

</details>

## Exercícios

**1.** A 51 m/s e 0,25 rad de inclinação, qual o raio da curva sem vento?

<details>

<summary>Resposta 1</summary>

2601/(9,81 × 0,2553) ≈ 1.038 m.

</details>

**2.** Quanta energia por quilo custa subir 8 m sem mudar a velocidade? E que potência por quilo, em 12 s?

<details>

<summary>Resposta 2</summary>

9,81 × 8 = 78,5 J/kg. Em 12 s, 6,54 W/kg além do necessário para vencer o arrasto.

</details>

**3.** No fim, aos 70 s, quanto falta para o último ponto, na versão de 50 m?

<details>

<summary>Resposta 3</summary>

Cerca de 4.000 − 3.554 = 446 m ao norte e 5 m a leste. O ensaio termina no meio do trecho; ele não testa a chegada.

</details>

**4.** Escreva a condição de troca de ponto para uma rota em qualquer direção.

<details>

<summary>Resposta 4</summary>

Com d o vetor unitário do trecho atual, a e b os extremos e x a posição: troque quando (b − x)·d < antecipação. A projeção mede quanto falta ao longo do trecho, mesmo que o avião passe ao lado do ponto.

</details>

**Próximo:** [V16 · Decolagem, aproximação e pouso](/voo/pouso/)
