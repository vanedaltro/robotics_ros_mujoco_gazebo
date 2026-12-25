---
title: "X7 · Controle adaptativo"
description: "Você ajustou os ganhos com o carrinho vazio. Ficou lindo. Aí alguém pousou uma caixa em cima dele, e a velocidade nunca mais chegou aonde devia."
---

Você ajustou os ganhos com o carrinho vazio. Ficou lindo. Aí alguém pousou uma caixa em cima dele, e a velocidade nunca mais chegou aonde devia.

Você pode reajustar tudo a cada caixa. Ou pode deixar o controlador fazer isso sozinho, enquanto trabalha. **Dá para o robô mexer nos próprios ganhos sem ficar instável?**

**Antes de começar:** [5.15 · Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/), que explica a função de Lyapunov, e [6.7 · Identificação de parâmetros](/estimacao/identificacao/).

## Dizer qual resposta queremos

A velocidade $y$ de um eixo, com comando $u$, segue aproximadamente

$$
\dot y=-ay+bu
$$

$a$ diz quanto o atrito e a carga freiam, em 1/s, e $b$ diz quanto o motor empurra. A velocidade está normalizada, sem unidade. Nós **não sabemos** $a$ nem $b$; só que $b$ é positivo.

No lugar de pedir "siga a referência", peça "comporte-se como este sistema aqui", o **modelo de referência**:

$$
\dot y_m=-a_my_m+b_mr
$$

$r$ é o pedido. Escolha um controlador com dois ganhos, $u=\theta_1y+\theta_2r$, e substitua na planta: $\dot y=(-a+b\theta_1)y+b\theta_2r$. Fica igual ao modelo quando

$$
\theta_1^\star=\frac{a-a_m}{b},\qquad \theta_2^\star=\frac{b_m}{b}
$$

**Na mão:** $b=2$ e $a_m=b_m=3$. Com $a=1$, os ganhos ideais são $(1-3)/2=-1$ e $3/2=1{,}5$. A carga muda e $a$ vira 2,6: o primeiro passa a $-0{,}2$. O segundo não muda.

Quem conhece $a$ e $b$ calcula. Nós vamos **aprender** os ganhos pelo erro.

## Achar a regra de aprendizagem

Chame de $e=y-y_m$ o erro, de $\tilde\theta$ a diferença entre os ganhos atuais e os ideais, e de $\phi=[y,r]^\top$ os sinais. O erro obedece a

$$
\dot e=-a_me+b\,\tilde\theta^\top\phi
$$

A primeira parcela some sozinha. A segunda é a nossa ignorância. Invente uma "energia" que some as duas coisas que queremos pequenas, com um peso $\gamma>0$:

$$
V=\frac{e^2}{2}+\frac{b}{2\gamma}\tilde\theta^\top\tilde\theta
$$

Enquanto $a$ e $b$ não mudam, os ganhos ideais ficam parados. Derivando:

$$
\dot V=-a_me^2+b\,\tilde\theta^\top\left(e\phi+\frac{\dot\theta}{\gamma}\right)
$$

O termo desconhecido $\tilde\theta$ multiplica um parêntese, e no parêntese está $\dot\theta$, que **nós escolhemos**. Zere-o:

$$
\dot\theta=-\gamma e\phi\quad\Longrightarrow\quad\dot V=-a_me^2\le0
$$

Pronto: a lei usa só o erro, a saída e o pedido. Nada de $a$ nem $b$. Confira com o computador:

```python
import sympy as sp

e, b, gama, am = sp.symbols("e b gama a_m", positive=True)
erro_y, erro_r, y, r = sp.symbols("erro_y erro_r y r")
combinado = erro_y * y + erro_r * r                 # erro dos ganhos vezes os sinais
derivada_e = -am * e + b * combinado
derivada_ganhos = [-gama * e * y, -gama * e * r]    # a lei de adaptação
V_ponto = e * derivada_e + b / gama * (erro_y * derivada_ganhos[0] + erro_r * derivada_ganhos[1])
print("derivada de V:", sp.simplify(V_ponto))
```

```text
derivada de V: -a_m*e**2
```

$V$ nunca sobe, então erro e ganhos ficam limitados. Com o pedido limitado, a área de $e^2$ no tempo é finita e $\dot e$ também é limitada. Isso obriga $e$ a ir a zero (é o lema de Barbalat). Repare no que **não** foi prometido: que os ganhos cheguem aos ideais.

## A carga muda aos 8 segundos

O controlador fixo começa com os ganhos perfeitos da primeira carga. O adaptativo começa com $[0,1]$, sem saber de nada. A vantagem inicial é toda do fixo.

```python
import numpy as np

def ondulada(t):
    return 1 + 0.65 * np.sin(1.7 * t)

def simular(pedido=ondulada, gama=4.0, ruido=0.0, limite=np.inf, zona_morta=0.0, fim=24, h=0.001):
    sorteio = np.random.default_rng(0)
    y = fixo = modelo = 0.0
    ganhos = np.array([0.0, 1.0])
    registro = []
    for k in range(round(fim / h)):
        t = k * h
        r = pedido(t)
        a = 1.0 if t < 8 else 2.6                   # a carga muda aos 8 s
        medida = y + ruido * sorteio.normal()
        sinais = np.array([medida, r])
        erro = medida - modelo
        comando = np.clip(ganhos @ sinais, -limite, limite)
        registro.append([t, y - modelo, fixo - modelo, *ganhos])
        if abs(erro) > zona_morta:
            ganhos = ganhos - h * gama * erro * sinais
        y += h * (-a * y + 2 * comando)
        fixo += h * (-a * fixo + 2 * (-1.0 * fixo + 1.5 * r))
        modelo += h * 3 * (r - modelo)
    return np.array(registro)

def rms(x):
    return np.sqrt(np.mean(x**2))

dados = simular()
for inicio, final in ((0, 8), (8, 10), (16, 24)):
    trecho = dados[(dados[:, 0] >= inicio) & (dados[:, 0] < final)]
    print(f"{inicio:2} a {final:2} s   erro adaptativo {rms(trecho[:, 1]):.4f}   erro fixo {rms(trecho[:, 2]):.4f}")
print("ganhos finais:", dados[-1, 3:].round(3), "  ideais: [-0.2  1.5]")
```

```text
 0 a  8 s   erro adaptativo 0.0841   erro fixo 0.0000
 8 a 10 s   erro adaptativo 0.0851   erro fixo 0.4253
16 a 24 s   erro adaptativo 0.0047   erro fixo 0.3851
ganhos finais: [-0.153  1.446]   ideais: [-0.2  1.5]
```

Antes da troca, o fixo ganha de lavada: conhecer o sistema é melhor que aprender. Depois, o fixo fica com erro para sempre e o adaptativo se recupera.

A caixa cai aos 8 s. Troque a pressa, o pedido e o sensor, e fique de olho nos ganhos.

<cena-3d nome="carga-surpresa"></cena-3d>

![Três carrinhos: referência, adaptativo e fixo](/midia/t78.png)

*Azul é a referência, verde o adaptativo, dourado o fixo. Veja quem fica para trás. A numeração na imagem é de uma edição anterior.*

[Vídeo 3D: as três respostas](/midia/t78-yvuae.mp4)

![Erro de seguimento dos dois controladores ao longo do tempo](/midia/p78.png)

*A carga muda aos 8 s. O erro adaptativo volta para perto de zero; o fixo oscila entre −0,15 e −0,55.*

[Vídeo 2D: o erro antes e depois da mudança](/midia/p78.mp4)

No instante da troca, os ganhos ideais saltam e $V$ pode subir. A prova vale em cada trecho de carga constante, não para uma carga que muda o tempo todo.

## Seguir bem não é conhecer bem

Troque o pedido ondulado por um constante, $r=1$:

```python
constante = simular(pedido=lambda t: 1.0)
print("pedido constante: erro final", f"{abs(constante[-1, 1]):.5f}", "  ganhos", constante[-1, 3:].round(3))
print("soma dos ganhos:", constante[-1, 3:].sum().round(3), "  soma ideal:", 1.3)
```

```text
pedido constante: erro final 0.00000   ganhos [0.032 1.268]
soma dos ganhos: 1.3   soma ideal: 1.3
```

Erro zero, ganhos errados. Com $y=r=1$, só a **soma** dos ganhos importa, e a soma está certa. Para separar os dois, o pedido precisa variar. O nome disso é **excitação persistente**: em toda janela de duração $T$,

$$
\int_t^{t+T}\phi\,\phi^\top d\xi\succeq\alpha I,\qquad\alpha>0
$$

Em palavras: os sinais têm de passear por todas as direções, sempre, e não só no começo.

## Onde isso falha

A prova supôs medida limpa e motor sem limite. Tire as duas coisas e espere 200 s, com pedido constante:

```python
casos = {
    "sem ruído, 200 s": dict(),
    "ruído 0,3, 200 s": dict(ruido=0.3),
    "ruído 0,3 + zona morta": dict(ruido=0.3, zona_morta=0.6),
    "comando limitado a 1,2": dict(limite=1.2),
}
for nome, opcoes in casos.items():
    d = simular(pedido=lambda t: 1.0, fim=200, **opcoes)
    print(f"{nome:24} ganhos {d[-1, 3]:7.3f} {d[-1, 4]:7.3f}   erro no fim {rms(d[-20000:, 1]):.4f}")
```

```text
sem ruído, 200 s         ganhos   0.032   1.268   erro no fim 0.0000
ruído 0,3, 200 s         ganhos -38.460  37.940   erro no fim 0.0732
ruído 0,3 + zona morta   ganhos -10.645  11.303   erro no fim 0.0573
comando limitado a 1,2   ganhos  54.570  60.347   erro no fim 0.0769
```

O erro parece aceitável, mas os ganhos estão indo embora. É a **deriva de parâmetros**. O ruído aparece duas vezes na lei, em $e$ e em $y$. O produto dele com ele mesmo nunca é negativo, então não se cancela na média. Com o motor no limite, o erro nunca zera, e o ganho cresce atrás de um resultado impossível.

Remédios usuais:

- **Zona morta:** não aprenda com erro do tamanho do ruído. Aqui, freou a deriva, mas não acabou com ela.
- **Projeção:** prenda os ganhos numa faixa que você sabe ser razoável.
- **Fuga:** puxe os ganhos de leve para um valor nominal.
- **Saturação:** pare de aprender quando o motor estiver no limite.

Cada um muda a conta de $\dot V$. Refaça-a antes de confiar.

**E quando usar?** Se a carga assume poucos valores conhecidos, uma tabela de ganhos é mais simples e previsível. O adaptativo compensa quando a mudança é grande, lenta e não dá para medir.

**Pacote:** [Projetos-77-82.zip](/midia/projetos-77-82.zip), arquivo `p78.py`. Ele reproduz os erros de 0,0047 e 0,3851 da tabela.

## Experimento

Rode `simular(gama=40)` e `simular(gama=0.4)`. Preveja qual se recupera mais rápido da troca de carga. Depois acrescente `ruido=0.3` aos dois e veja quem paga a conta.

<details>

<summary>O que aconteceu aqui</summary>

Sem ruído, o apressado ganha: entre 8 e 10 s, o erro é 0,038 com `gama=40` e 0,376 com `gama=0.4`.

Com ruído, a pressa cobra. Aos 24 s, os ganhos do apressado estão em −42 e 46, longe dos ideais −0,2 e 1,5. Os do lento, em −0,49 e 1,73. Quem aprende depressa aprende também o ruído.

</details>

## Treino rápido

1. O que o modelo de referência diz ao robô?
2. A lei de adaptação usa $a$ ou $b$?
3. A saída está abaixo da referência, e $y$ e $r$ são positivos. Os ganhos sobem ou descem?
4. O erro foi a zero. Os ganhos são os ideais?
5. O motor está no limite e o erro não zera. O que acontece com os ganhos se ninguém fizer nada?

<details>

<summary>Respostas do treino</summary>

1. Que comportamento ter, e não só aonde chegar.
2. Nenhum dos dois. Só o erro, a saída e o pedido. O sinal de $b$, sim, precisa ser conhecido.
3. Sobem: o erro é negativo e a lei tem um sinal de menos.
4. Não necessariamente. Com pedido constante, só a soma deles precisa estar certa.
5. Crescem sem parar, atrás de um resultado impossível. Pare de aprender enquanto o motor satura.

</details>

## Exercícios

**1.** Com $a=4$, $b=2$ e o mesmo modelo de referência, quais os ganhos ideais? Confira o polo.

<details>

<summary>Resposta 1</summary>

$\theta_1^\star=(4-3)/2=0{,}5$ e $\theta_2^\star=1{,}5$. O polo fica em $-4+2\times0{,}5=-3$, igual ao do modelo.

</details>

**2.** Num passo com $y=0{,}8$, $r=1$, $y_m=0{,}9$, $\gamma=4$ e $h=0{,}001$ s, quanto muda cada ganho?

<details>

<summary>Resposta 2</summary>

O erro é $-0{,}1$. A mudança é $-h\gamma e\phi=0{,}0004\times[0{,}8,\,1]=[0{,}00032,\,0{,}00040]$. A saída está baixa, então os dois sobem.

</details>

**3.** Se $\phi=[1,1]^\top$ o tempo todo, qual o posto da integral de excitação? Que direção não dá para aprender?

<details>

<summary>Resposta 3</summary>

A integral é $T$ vezes uma matriz cheia de uns: posto 1. A direção $[1,-1]$ é invisível. Some um valor ao primeiro ganho, tire do segundo, e a saída não muda.

</details>

**4.** O que acontece com a lei se $b$ for negativo e você não souber?

<details>

<summary>Resposta 4</summary>

$V$ deixa de ser uma energia válida, porque $b/\gamma$ fica negativo. Na prática, a correção empurra para o lado errado e o erro cresce. Por isso o sinal de $b$ precisa ser conhecido: teste o sentido do motor antes de ligar a adaptação.

</details>

**Próximo:** [X8 · Contato, pneus e terramecânica](/aprofundamentos/terramecanica/)
