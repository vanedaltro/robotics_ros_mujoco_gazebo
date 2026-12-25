---
title: "P5 · Terreno desconhecido e escadas"
description: "O robô chega ao pé de uma escada que nunca viu. A câmera enxerga bem a quina da frente do degrau, mas a parte de trás está escondida. Pisar no meio do que dá para ver…"
---

O robô chega ao pé de uma escada que nunca viu. A câmera enxerga bem a quina da frente do degrau, mas a parte de trás está escondida. Pisar no meio do que dá para ver parece razoável.

E se metade do pé ficar no vazio? **Como escolher onde pisar quando você não vê tudo, e quando se recusar a pisar?**

**Antes de começar:** [P4 · Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/), [6.1 · Ruído e calibração](/estimacao/ruido-e-calibracao/), para o desvio-padrão $\sigma$, e [4.16 · Trajetórias suaves: Bézier, splines e jerk](/bracos/trajetorias/).

## Do que a câmera viu ao que dá para pisar

A câmera entrega uma nuvem de pontos. Gire-a para um sistema alinhado com a gravidade e divida o chão em células. Em cada uma, guarde quatro coisas: altura, incerteza, quando foi vista e **se foi vista**. Desconhecido não é plano. Desconhecido é desconhecido.

Separe as superfícies antes de tirar médias. Misturar o chão com o degrau cria uma rampa que não existe, e o robô vai confiar nela.

## Onde cabe o pé inteiro?

Um piso de profundidade $L$, um pé de meio comprimento $a$ e uma quina medida com desvio-padrão $\sigma$. Com o centro do pé em $x$, tudo em centímetros, a folga até a borda mais próxima é:

$$
m(x)=\min(x,\;L-x)-a-k\sigma
$$

$k$ diz quantos desvios-padrão você desconta por segurança. O pé cabe onde $m>0$.

**Na mão:** degrau de 30 cm, pé de 12 cm ($a=6$), $\sigma=1$ cm, $k=2$. No centro, $15-6-2=7$ cm. O centro do pé pode ficar entre 8 e 22 cm.

![Animação da folga útil conforme a posição do pé no degrau](/midia/86.gif)

*A animação começa vazia. O quadro final está logo abaixo:*

![Quadro final: folga máxima de 7 cm no centro, positiva entre 8 e 22 cm](/midia/folga-degrau-final.png)

*Onde a linha azul fica acima da laranja, o pé cabe. A faixa verde vai de 8 a 22 cm. A numeração na imagem é de uma edição anterior.*

[Vídeo: margem de apoio no degrau, 15 s](/midia/cap86.mp4) · [Código da animação em Manim, classe `Cap86`](/midia/fontes-manim-83-88.zip)

Num piso visto de cima, a ideia é a mesma: encolha o polígono do degrau pela forma da sola, já girada, e pela incerteza.

## Escolher, e também recusar

```python
MEIO_PE = 6      # cm

def folga(x, largura=30, sigma=1, k=2):
    return min(x, largura - x) - MEIO_PE - k * sigma

def escolher(candidatos, sigma=1, ocultos=()):
    melhor = None
    for x in candidatos:
        if x in ocultos:
            continue                       # não vi: não piso
        if folga(x, sigma=sigma) <= 0:
            continue                       # não cabe com segurança
        if melhor is None or folga(x, sigma=sigma) > folga(melhor, sigma=sigma):
            melhor = x
    return melhor

print("vejo tudo:            ", escolher([4, 9, 15, 23]))
print("centro escondido:     ", escolher([9, 15], ocultos=[15]))
print("só sobram as pontas:  ", escolher([4, 23]))
print("sensor ruim (5 cm):   ", escolher([9, 15], sigma=5))
print("folga no centro:      ", folga(15), "cm com sigma 1;", folga(15, sigma=5), "cm com sigma 5")
```

```text
vejo tudo:             15
centro escondido:      9
só sobram as pontas:   None
sensor ruim (5 cm):    None
folga no centro:       7 cm com sigma 1; -1 cm com sigma 5
```

O degrau é o mesmo nas cinco linhas. O que mudou foi o quanto o robô **sabe** dele. E `None` é uma resposta útil: fique no apoio atual, mude o ponto de vista e olhe de novo.

## Quanto vale o k?

Ponha o pé no ponto mais perto da quina que a regra ainda aceita e sorteie o erro do sensor cem mil vezes:

```python
import numpy as np

sorteio = np.random.default_rng(3)

def pisar(k, sigma, tentativas=100_000):
    """O pé vai para o ponto mais próximo da quina que a regra ainda aceita."""
    alvo = MEIO_PE + k * sigma
    quina = sorteio.normal(0, sigma, tentativas)
    return np.mean(alvo - MEIO_PE < quina)

for k in (0, 1, 2, 3):
    print(f"k = {k}   pé fora da quina em {100 * pisar(k, 1):6.2f}% das vezes")
```

```text
k = 0   pé fora da quina em  49.99% das vezes
k = 1   pé fora da quina em  15.88% das vezes
k = 2   pé fora da quina em   2.38% das vezes
k = 3   pé fora da quina em   0.14% das vezes
```

Com $k=0$, é cara ou coroa. Com $k=2$, uns 2 em cada 100 passos no limite saem da borda. Numa escada de 15 degraus, pense bem se isso serve. E a tabela só vale se o erro for mesmo gaussiano, sem desvio fixo, com o $\sigma$ certo. Meça o seu sensor antes de confiar.

## Levar o pé até lá sem bater na quina

Uma escada comum tem espelho, a parte vertical, de 17 cm. Se o pé sobe e avança ao mesmo tempo, a ponta chega à quina antes da altura. Use a curva suave $p(u)=10u^3-15u^4+6u^5$, com $u$ de 0 a 1, que começa e termina com velocidade e aceleração nulas. E teste quanto antes a subida precisa acabar:

```python
def passo(u):
    return 10 * u**3 - 15 * u**4 + 6 * u**5

ESPELHO, PISO, SOBRA = 17, 30, 5     # cm
for sobe_ate in (0.25, 0.5, 0.75):
    pior = np.inf
    for u in np.linspace(0, 1, 401):
        x = -15 + PISO * passo(u)                          # centro do pé; a quina fica em 0
        subida = passo(min(1, u / sobe_ate))
        z = (ESPELHO + SOBRA) * subida
        if x + MEIO_PE > 0:                                # a ponta já cruzou a quina
            pior = min(pior, z - ESPELHO)
    print(f"termina de subir em {100 * sobe_ate:.0f}% do passo: folga mínima {pior:5.1f} cm")
```

```text
termina de subir em 25% do passo: folga mínima   5.0 cm
termina de subir em 50% do passo: folga mínima   3.4 cm
termina de subir em 75% do passo: folga mínima  -5.2 cm
```

Na última linha, a ponta do pé entra 5 cm no degrau. Tropeção garantido.

A sequência completa:

1. **Dá para alcançar?** Confira os limites das juntas e se joelho e canela não batem na quina.
2. **Suba antes de avançar.** Verifique a sola inteira ao longo do caminho, não só o centro.
3. **Desça devagar.** Contato cedo demais sugere obstáculo ou altura errada. Contato que não vem manda parar e reavaliar.
4. **Só então passe o peso.** Confirme a carga no pé novo antes de aliviar o antigo.

Ao **descer** a escada, olhe o patamar de baixo antes de se comprometer com o passo.

Agora junte tudo: o robô mede, desconta, pisa ou recusa. A cada passo o erro do sensor é sorteado de novo.

<cena-3d nome="pisar-ou-recusar"></cena-3d>

## O pé coube. O apoio aguenta?

Caber é geometria. Sustentar é força. O atrito limita a parte lateral: $|F_t|\le\mu F_n$.

**Na mão:** 120 N de normal, 42 N laterais e $\mu=0{,}30$. O limite é 36 N. Faltam 6 N, e o pé escorrega mesmo com 7 cm de folga. Reduza o empurrão lateral ou passe mais peso para esse pé, e refaça a conta de **todos** os contatos.

Confira também o centro de pressão, os torques das juntas (via [4.8 · Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/)) e se dá para se recuperar no passo seguinte. Se o pé for uma roda, ela ainda pode rolar no meio da transferência.

Para ir além: [otimização de apoios em terrenos irregulares](https://ieeexplore.ieee.org/document/9134750/).

## Onde isso falha

Tudo aqui é um corte lateral de um degrau, com pé retangular e plano. Nenhum robô foi simulado subindo uma escada. A regra também não sabe se o piso é firme: um tapete solto passa no teste. E um robô que sempre recusa tem zero quedas e zero progresso. Conte também as recusas em degraus que eram bons.

## Experimento

Aumente o pé para `MEIO_PE = 13`. A partir de qual $\sigma$ o degrau de 30 cm passa a ser recusado até no centro? Calcule antes de rodar.

<details>
<summary>O que aconteceu aqui</summary>

No centro, a folga é $15-13-2\sigma$. Ela chega a zero com $\sigma=1$ cm, e a regra só aceita folga maior que zero. Pé grande em degrau pequeno pede sensor melhor.

</details>

## Treino rápido

1. A câmera não viu a parte de trás do degrau. Ela é plana?
2. Pé de 12 cm, erro de 1 cm e k = 2. Quão perto da quina pode ficar o centro do pé?
3. O que o robô faz quando a resposta é `None`?
4. Por que subir antes de avançar?
5. O pé coube no degrau. Já pode passar o peso?

<details>

<summary>Respostas do treino</summary>

1. Não se sabe. Desconhecido é desconhecido.
2. A 8 cm: 6 do pé e 2 de desconto.
3. Fica onde está, muda o ponto de vista e olha de novo.
4. Porque a ponta do pé chega à quina antes do centro.
5. Ainda não. Falta saber se o atrito e os motores aguentam.

</details>

## Exercícios

**1.** Degrau de 25 cm, pé de 14 cm, $\sigma=1{,}5$ cm e $k=2$. Qual a folga no centro e a faixa permitida?

<details>

<summary>Resposta 1</summary>

No centro, $12{,}5-7-3=2{,}5$ cm. O centro do pé pode ficar entre 10 e 15 cm.

</details>

**2.** Com $k=2$, a chance de sair da quina é de 2,4% por passo no limite. Em 15 passos independentes, qual a chance de pelo menos um erro?

<details>

<summary>Resposta 2</summary>

$1-0{,}976^{15}\approx0{,}31$. Quase uma em três. Risco pequeno repetido vira risco grande.

</details>

**3.** Por que o pé não deve pousar na média dos pontos visíveis quando a parte de trás está escondida?

<details>

<summary>Resposta 3</summary>

A média fica puxada para o lado visível, perto da quina da frente. Ela resume onde a câmera enxergou, não onde o degrau tem espaço.

</details>

**4.** Monte um teste que varie altura, atrito e oclusão separadamente. Quais quatro contagens você registraria?

<details>

<summary>Resposta 4</summary>

Escorregões, colisões, recusas justificadas e recusas em superfícies viáveis. As duas primeiras medem imprudência; a última, medo. Compare com a regra ingênua de pisar sempre no centro.

</details>

**Próximo:** [V1 · Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/)
