---
title: "9.14 · Controle em microcontrolador: PWM, prazos e watchdog"
description: "A roda gira a 60 pulsos por ciclo, tudo certo. De repente o sensor diz 121. A roda dobrou de velocidade em 10 ms? Não. Foi o processador que chegou atrasado e contou…"
---

A roda gira a 60 pulsos por ciclo, tudo certo. De repente o sensor diz 121. A roda dobrou de velocidade em 10 ms? Não. Foi o **processador** que chegou atrasado e contou os pulsos de dois ciclos de uma vez.

Se o programa acreditar nesse número, vai frear uma roda que estava boa. Num microcontrolador, a conta certa na hora errada é uma conta errada. Vamos escrever um PI pequeno em C, ensiná-lo a desconfiar do relógio e decidir o que fazer quando o prazo estoura.

**Antes de começar:** [PID passo a passo e anti-windup](/controle/pid/), [Amostragem, filtros e atraso](/controle/amostragem-e-atraso/) e [Tempo real, SIL e HIL](/robo-real/tempo-real/). Os programas em C usam o que está em [C++ do zero](/robo-real/cpp-do-zero/).

## O elenco

- **Microcontrolador:** um computador minúsculo, com processador, memória e pinos no mesmo chip.
- **Periférico:** um circuito do chip que trabalha sozinho, como um contador ou um gerador de sinal.
- **Interrupção:** um "para tudo e atende aqui". O processador larga o que faz, executa uma função curta e volta.
- **PWM:** o pino liga e desliga muito rápido. A fração do tempo ligado, o **ciclo ativo**, faz o papel de uma tensão intermediária.
- **Encoder:** entrega um pulso a cada pedacinho de volta.

O ciclo de controle fica assim, a cada 10 ms:

```mermaid
flowchart LR
  E["encoder"] -->|"interrupção conta pulsos"| C["copiar e<br/>zerar o contador"]
  T["temporizador<br/>10 ms"] --> C
  C --> P["passo():<br/>PI e verificações"]
  P --> W["periférico PWM"] --> M["motor"]
```

A conversa com o computador usa uma **cópia** dos dados, fora desse caminho. Imprimir no meio do controle é um jeito clássico de perder o prazo.

## De pulsos para velocidade

Com $C$ contagens por volta e $\Delta n$ contagens numa janela de $h$ segundos:

$$
\omega=\frac{2\pi\,\Delta n}{C\,h}\ \text{(rad/s)},\qquad n_{rpm}=\frac{60\,\Delta n}{C\,h}
$$

```python
import math

JANELA = 0.010        # s
CONTAGENS = 1024      # por volta
rad_por_pulso = 2 * math.pi / CONTAGENS
print(f"60 pulsos em 10 ms = {60 * rad_por_pulso / JANELA:.2f} rad/s")
print(f"60 pulsos em 10 ms = {60 * 60 / (CONTAGENS * JANELA):.2f} rpm")
print(f"1 pulso a mais     = {rad_por_pulso / JANELA:.3f} rad/s")
```

```text
60 pulsos em 10 ms = 36.82 rad/s
60 pulsos em 10 ms = 351.56 rpm
1 pulso a mais     = 0.614 rad/s
```

A última linha é a resolução: o sensor não enxerga nada entre 36,82 e 37,43 rad/s. Uma janela maior melhora a resolução, mas atrasa a informação. Em velocidade baixa há outra saída: medir o **tempo entre dois pulsos**, em vez de contar pulsos por tempo.

![Disco do encoder e barra do ciclo ativo do PWM](/midia/t81.png)

*O disco mostra o ângulo da roda em câmera lenta; a barra dourada é o ciclo ativo. O "81" gravado é a numeração de uma edição anterior.* [Animação 3D](/midia/t81.mp4)

### E para que lado ela girou?

Um pulso diz que a roda andou um pedacinho. Não diz para onde. Por isso o encoder comum tem **dois** sensores, A e B, separados por um quarto de risco do disco. Para a frente, A muda antes de B; para trás, B muda antes de A. É a **quadratura**.

Os dois fios formam quatro estados, que se repetem nesta ordem para a frente: 00, 10, 11, 01. Cada risco do disco dá quatro mudanças. Um disco de 256 riscos vira as 1024 contagens por volta da nossa conta.

```python
ORDEM = [0b00, 0b10, 0b11, 0b01]                 # andando para a frente: A sobe antes de B

def contar(estados):
    posicao = perdidas = 0
    for antes, agora in zip(estados, estados[1:]):
        salto = (ORDEM.index(agora) - ORDEM.index(antes)) % 4
        if salto == 1: posicao += 1
        elif salto == 3: posicao -= 1
        elif salto == 2: perdidas += 1           # pulou um estado: não dá para saber o lado
    return posicao, perdidas

frente = [ORDEM[k % 4] for k in range(41)]       # 40 bordas, 10 riscos do disco
print("para a frente:   ", contar(frente))
print("para trás:       ", contar(frente[::-1]))
print("parado na borda: ", contar([0b00, 0b10] * 20 + [0b00]))
print("lendo 1 em cada 2:", contar(frente[::2]))
print("lendo 1 em cada 3:", contar(frente[::3]))
```

```text
para a frente:    (40, 0)
para trás:        (-40, 0)
parado na borda:  (0, 0)
lendo 1 em cada 2: (0, 20)
lendo 1 em cada 3: (-13, 0)
```

A terceira linha é um presente da quadratura: a roda parada bem em cima de uma borda treme, o fio A fica indo e voltando, e a conta não sai do lugar. Um contador de um fio só teria somado 20 pulsos de uma roda que não andou.

As duas últimas são o aviso. Lendo devagar demais, primeiro aparecem saltos sem sentido definido. Mais devagar ainda, a roda parece girar **para trás**, e nenhum erro é acusado. É o mesmo truque da [roda que gira ao contrário](/controle/amostragem-e-atraso/). Por isso muitos microcontroladores têm um periférico só para contar quadratura, e vale usá-lo. Se não tiver, conte as transições impossíveis e desligue o motor quando elas aparecerem.

<cena-3d nome="dois-canais-do-encoder"></cena-3d>

### O encoder que sabe onde está

Existe também o encoder **absoluto**. Em vez de contar pulsos, ele diz o ângulo na hora em que liga. Um de 12 bits vai de 0 a 4095 e volta ao 0. E é nessa volta que mora a pegadinha: a roda andou 12 contagens, de 4090 para 6, e a subtração jura que ela deu quase uma volta inteira para trás.

O conserto é escolher sempre o **caminho mais curto** entre as duas leituras. A segunda pegadinha aparece quando uma leitura se perde no fio. A próxima diferença vem dobrada, e quem divide pelo período de sempre vê a roda dobrar de velocidade. Guarde a hora de cada leitura e divida pelo tempo que passou de verdade.

```python
VOLTA = 4096                                     # contagens por volta

def diferenca(antes, agora):
    """Menor caminho entre duas leituras, com sinal: de -2048 a 2047."""
    return (agora - antes + VOLTA // 2) % VOLTA - VOLTA // 2

print("4090 para 6:  subtração", 6 - 4090, "  caminho curto", diferenca(4090, 6))
print("6 para 4090:  subtração", 4090 - 6, "  caminho curto", diferenca(6, 4090))

# Roda a 3 voltas/s, lida a cada 10 ms. A leitura de 40 ms se perdeu no caminho.
leituras = [(t, round(3 * VOLTA * t / 1000) % VOLTA) for t in (0, 10, 20, 30, 50, 60)]
for (t0, c0), (t1, c1) in zip(leituras, leituras[1:]):
    voltas = diferenca(c0, c1) / VOLTA
    print(f"{t0:2} a {t1:2} ms:  supondo 10 ms {voltas / 0.010:4.1f} voltas/s   pelo relógio {voltas / ((t1 - t0) / 1000):4.1f} voltas/s")

print("60% de volta entre leituras:", diferenca(0, round(0.6 * VOLTA)) / VOLTA)
```

```text
4090 para 6:  subtração -4084   caminho curto 12
6 para 4090:  subtração 4084   caminho curto -12
 0 a 10 ms:  supondo 10 ms  3.0 voltas/s   pelo relógio  3.0 voltas/s
10 a 20 ms:  supondo 10 ms  3.0 voltas/s   pelo relógio  3.0 voltas/s
20 a 30 ms:  supondo 10 ms  3.0 voltas/s   pelo relógio  3.0 voltas/s
30 a 50 ms:  supondo 10 ms  6.0 voltas/s   pelo relógio  3.0 voltas/s
50 a 60 ms:  supondo 10 ms  3.0 voltas/s   pelo relógio  3.0 voltas/s
60% de volta entre leituras: -0.39990234375
```

A última linha é o limite do truque. Se a roda anda mais de **meia volta** entre duas leituras, o caminho curto aponta para o lado errado, sem avisar. A 3 voltas/s, meia volta leva 167 ms: esse é o maior buraco que dá para perdoar.

## O PI em números inteiros

Muitos microcontroladores fazem conta com vírgula por software, bem mais devagar. Então escolhemos unidades que cabem em inteiros: velocidade em pulsos por janela, comando em milésimos do ciclo ativo, de 0 a 1000.

$$
e_k=n_{alvo}-n_k,\qquad v_k=12\,e_k+I_k,\qquad u_k=\text{limite}(v_k,\,0,\,1000)
$$

$$
I_{k+1}=I_k+e_k
$$

O 12 é o ganho proporcional. O ganho integral vezes $h$ foi escolhido igual a 1, para sumir da conta.

**Na mão.** Robô parado, alvo 60, integral zero: $v=12\times60+0=720$. Sai 720 milésimos, e a integral passa a 60.

**E se saturar?** Com integral 950 e erro 10: $v=1070$, mas só saem 1000. Somar mais 10 à integral pioraria uma saída que já bateu no teto. Então a regra é: só integre se a saída não saturou, ou se o erro ajuda a sair da saturação.

O programa em C tem dois arquivos. Primeiro o cabeçalho, `controle.h`, com o que o controlador lembra de um ciclo para o outro:

```c
#pragma once
#include <stdint.h>
typedef struct {int32_t integral; int32_t falha;} Estado;
int passo(Estado *s,int alvo,int medido,uint32_t idade_us);
```

E a conta, em `controle.c`:

```c
#include "controle.h"
// Velocidades em contagens por 10 ms. Saída em milésimos do ciclo ativo.
int passo(Estado *s,int alvo,int medido,uint32_t idade_us){
    if (idade_us>15000 || alvo<0 || alvo>100 || medido<0 || medido>180)
        s->falha=1;
    if(s->falha){s->integral=0;return 0;}
    int e=alvo-medido;
    int livre=12*e+s->integral;
    int pwm=livre>1000?1000:(livre<0?0:livre);
    if ((livre<=1000 || e<0) && (livre>=0 || e>0)) s->integral+=e;
    return pwm;
}
```

As duas primeiras linhas da função são o porteiro. `idade_us` é o tempo desde o ciclo anterior, em microssegundos. Passou de 15 ms, ou veio um número absurdo? A falha fica **travada**: comando zero até alguém reiniciar de propósito.

Os limites também protegem a multiplicação: o erro fica entre −180 e 100, então $12e$ cabe com folga. Se mudar os ganhos, refaça essa conta. Um inteiro que estoura não avisa.

Para testar no computador, salve este `teste.c` na mesma pasta. Ele faz a partida da conta acima e depois um ciclo atrasado:

```c
#include <stdio.h>
#include "controle.h"

int main(void) {
    Estado s = {0, 0};
    printf("%d ", passo(&s, 60, 0, 10000));
    printf("integral %d\n", (int)s.integral);
    printf("%d ", passo(&s, 60, 121, 20000));
    printf("falha %d\n", (int)s.falha);
    return 0;
}
```

Compile com `cc -std=c11 -Wall -Wextra controle.c teste.c -o teste` e rode `./teste`:

```text
720 integral 60
0 falha 1
```

## Provocando o atraso

Aqui está a mesma lógica em Python, com uma roda simulada: ela responde com constante de tempo de 120 ms e, em 1,2 s, fica mais pesada. No ciclo 240, o programa acorda atrasado.

```python
import math

def passo(estado, alvo, medido, idade_us):
    if idade_us > 15000 or not 0 <= alvo <= 100 or not 0 <= medido <= 180:
        estado["falha"] = True
    if estado["falha"]:
        estado["integral"] = 0
        return 0
    erro = alvo - medido
    livre = 12 * erro + estado["integral"]
    pwm = max(0, min(1000, livre))
    if (livre <= 1000 or erro < 0) and (livre >= 0 or erro > 0):
        estado["integral"] += erro
    return pwm

estado = {"integral": 0, "falha": False}
velocidade = 0.0      # pulsos por janela
posicao = 0.0         # pulsos acumulados
for ciclo in range(300):
    janelas = 2 if ciclo == 240 else 1          # um ciclo atrasado
    nova_posicao = posicao + velocidade * janelas
    pulsos = round(nova_posicao) - round(posicao)
    posicao = nova_posicao
    pwm = passo(estado, 60, pulsos, 10000 * janelas)
    if ciclo in (0, 119, 239, 240, 299):
        print(f"ciclo {ciclo:3}   pulsos {pulsos:3}   pwm {pwm:3}   "
              f"integral {estado['integral']:3}   falha {estado['falha']}")
    ganho = 0.12 if ciclo < 120 else 0.09       # a carga aumenta em 1,2 s
    velocidade += (1 - math.exp(-0.010 / 0.120)) * (ganho * pwm - velocidade)
```

```text
ciclo   0   pulsos   0   pwm 720   integral  60   falha False
ciclo 119   pulsos  60   pwm 500   integral 500   falha False
ciclo 239   pulsos  60   pwm 667   integral 667   falha False
ciclo 240   pulsos 121   pwm   0   integral   0   falha True
ciclo 299   pulsos   0   pwm   0   integral   0   falha True
```

Confira o equilíbrio na mão: para manter 60 pulsos com ganho 0,12 são precisos $60/0{,}12=500$ milésimos. Com a roda pesada, $60/0{,}09\approx667$. A integral achou os dois valores sozinha.

![Pulsos por ciclo: subida até 60, queda quando a carga muda, pico de 121 e parada](/midia/p81.png)

*Verde: pulsos por janela. Dourado: alvo. A primeira linha tracejada é a troca de carga; a segunda, o ciclo atrasado, com o pico falso de 121. O "81" é de uma edição anterior.* [Animação 2D](/midia/p81.mp4)

E se, em vez de desligar, o programa usasse o tempo que passou de verdade? 121 pulsos em duas janelas dão 60 por janela, e o susto some. É uma boa conta, mas não substitui o porteiro: durante o cochilo ninguém estava olhando a roda. O comum é usar as duas coisas: dividir pelo tempo medido e desligar quando o buraco passa do limite.

<cena-3d nome="ciclo-atrasado"></cena-3d>

## O prazo termina no pino

Agora imagine uma malha mais rápida, com ciclo de 1 ms. O PI leva 100 µs. Sobra tempo? Some o caminho inteiro:

| Etapa | Tempo (µs) |
|---|---:|
| Ler o sensor | 180 |
| Estimar a velocidade | 280 |
| Calcular o controle | 100 |
| Comunicar | 140 |
| Esperar o PWM atualizar | 200 |
| **Total** | **900** |

Sobram 100 µs. Uma interrupção de 140 µs e o prazo já era. Pior: perdida a janela do PWM, a espera pode crescer mais um período inteiro.

Por isso medimos duas coisas diferentes, no mesmo relógio:

- **Duração:** do começo da tarefa até a saída mudar.
- **Idade do dado:** do instante em que o sensor mediu até a saída mudar.

E a média não serve para vigiar nenhuma das duas:

```python
travado = False
for ciclo, duracao in enumerate([620, 680, 1140, 710, 650], 1):
    travado |= duracao > 1000
    print(ciclo, duracao, "BLOQUEADO" if travado else "no prazo")
```

```text
1 620 no prazo
2 680 no prazo
3 1140 BLOQUEADO
4 710 BLOQUEADO
5 650 BLOQUEADO
```

![Duração de cinco ciclos: o terceiro passa do limite de 1 ms](/midia/87.gif)

*A média dos cinco é 0,76 ms, folgada. O terceiro ciclo levou 1,14 ms. O "87" é de uma edição anterior.* [Vídeo · Violação do prazo · 11 s](/midia/cap87.mp4) · [Código em Manim](/midia/fontes-manim-83-88.zip), classe `Cap87`.

## O relógio que volta ao zero

Um contador de 32 bits em microssegundos dá a volta a cada 71 minutos. Com inteiros **sem sinal**, a subtração `agora - inicio` continua certa nessa passagem, desde que o intervalo seja menor que uma volta. O supervisor abaixo usa isso, e o primeiro teste começa exatamente antes do zero: 100 µs até ele, mais 100 µs depois, 200 no total.

```c
#include <stdint.h>
#include <stdbool.h>
#include <assert.h>

typedef struct { bool bloqueado; } Supervisor;

bool avaliar(Supervisor *s, uint32_t agora, uint32_t inicio,
             uint32_t amostra, bool valida) {
    uint32_t duracao = agora - inicio;
    uint32_t idade = agora - amostra;
    s->bloqueado |= !valida || duracao > 1000u || idade > 1500u;
    return !s->bloqueado;
}

int main(void) {
    Supervisor s = {false};
    assert(avaliar(&s, 100u, UINT32_MAX-99u, 0u, true));
    assert(!avaliar(&s, 2140u, 1000u, 1000u, true));
    assert(!avaliar(&s, 2700u, 2200u, 2200u, true));
    Supervisor t = {false};
    assert(!avaliar(&t, 3000u, 2900u, 1000u, true));
    return 0;
}
```

Compile com `cc -std=c11 -Wall -Wextra supervisor.c` e rode: se não imprimir nada, passou. As chamadas dentro de `assert` são só para teste; em firmware, `assert` pode ser desligado, e a verificação sumiria junto.

## Quem vigia o vigia?

O supervisor só funciona se for chamado. Se o programa travar antes, o PWM continua com o último valor, e o motor segue girando feliz.

Para isso existe o **watchdog**: um contador independente que reinicia o chip se ninguém o "alimentar" a tempo. Dois cuidados:

1. **Alimente só depois de um ciclo completo e válido.** Uma interrupção que o alimenta sempre esconde o travamento da malha.
2. **Pense no que acontece ao reiniciar.** Os pinos precisam nascer desligados, e o robô não pode retomar o comando antigo sozinho.

Cortar o torque também não é seguro sempre. Num eixo vertical, a carga cai.

## No chip de verdade

O pacote traz `pico.c`, uma integração para o Raspberry Pi Pico original. **Esse arquivo ainda não foi testado numa placa.** Três detalhes para você reconhecer nele:

- O contador de pulsos é `volatile`: avisa ao compilador que ele muda por fora do programa principal.
- Um pulso pode chegar entre **ler** e **zerar** o contador, e se perder. O código desliga as interrupções nessas duas linhas. Isso não protege contra o segundo núcleo do chip.
- O temporizador recebe −10 000 µs. O sinal negativo pede 10 ms entre **inícios**; positivo seria entre um fim e o próximo início.

O PWM conta de 0 a 999, então cada milésimo é um passo do contador. A frequência do PWM e a do controle são escolhas separadas. Referências: [temporização](https://www.raspberrypi.com/documentation/pico-sdk/high_level.html) e [periféricos](https://www.raspberrypi.com/documentation/pico-sdk/hardware.html) do Pico SDK.

O [Controle-ARM.zip](/midia/controle-arm.zip) dá um passo intermediário. Ele compila `passo` para o processador Cortex-M0+ e executa as instruções num emulador, comparando com a versão do computador. No ensaio registrado no pacote, a função ocupou 88 bytes, e os 300 ciclos deram comando, integral e falha idênticos. Isso confere a **lógica**. Não mede tempo, interrupções nem pinos.

O [Projetos-77-82.zip](/midia/projetos-77-82.zip) tem o C, a planta e os testes; veja o `LEIA-ME.md`.

## Da tela à placa

1. **Reprodução.** Mesma sequência de entradas no Python e no C. Compare saturação, arredondamento e integral.
2. **Placa com saídas soltas.** Marque início e fim num pino e meça com analisador lógico. Guarde os registros na memória, porque imprimir muda o que você quer medir.
3. **Hardware na malha.** Firmware real, robô simulado. Injete pacote atrasado, sensor congelado e reinício.
4. **Bancada física.** Contenção, limite independente e parada testada **antes** de permitir movimento.

| Falha a provocar | Evidência a guardar | Não avance se |
|---|---|---|
| Dado velho com valor plausível | idade e número de sequência | o comando usa o pacote vencido |
| Tarefa travada | último ciclo e causa do reinício | o watchdog continua sendo alimentado |
| Reinício com comando antigo | saída desde o boot | houver movimento sem nova autorização |

## Onde isso falha

- O exemplo só anda para a frente e não percebe um encoder desconectado: zero pulso parece roda parada, e o PI acelera. Um limite para "comando alto sem pulsos" resolveria.
- Os limites de 1000 e 1500 µs servem ao exercício. No seu robô, eles saem da margem de atraso da malha.
- Um exemplo didático não substitui as normas do equipamento. Para robôs industriais, comece pelo [manual da OSHA](https://www.osha.gov/otm/section-4-safety-hazards/chapter-4). Para ver um ensaio de placa na malha, há o [HIL do PX4](https://docs.px4.io/main/en/simulation/hitl).

## Experimento

Na simulação, troque o limite de 15000 por 25000. O pico de 121 passa pelo porteiro. O que o PI faz no ciclo 240 e nos dez seguintes? Preveja antes de imprimir.

<details>

<summary>O que aconteceu aqui</summary>

No ciclo 240, o PI vê 121 pulsos onde esperava 60, acha que a roda disparou e corta o motor: PWM 0. A roda cai para 55 pulsos. No ciclo seguinte ele manda 727 e volta aos 60 em uns dez ciclos.

Um tranco por causa de um relógio atrasado. A leitura estava certa; o tempo é que não era de 10 ms.

</details>

## Treino rápido

1. Com 1024 contagens por volta, chegam 30 pulsos em 10 ms. Qual a velocidade?
2. O encoder absoluto de 12 bits foi de 4090 para 6. Quanto a roda andou?
3. Erro 20 e integral 100. Qual o comando do PI do capítulo?
4. A média dos ciclos é 0,76 ms, o limite é 1 ms e um deles levou 1,14 ms. O supervisor deixa passar?
5. Uma interrupção alimenta o watchdog a cada 1 ms. O que está errado?

<details>

<summary>Respostas do treino</summary>

1. 30 × 0,614 = 18,4 rad/s.
2. 12 contagens para a frente.
3. 12 × 20 + 100 = 340 milésimos.
4. Não. Ele olha cada ciclo, não a média.
5. A malha pode travar, e a interrupção continua alimentando. O travamento fica escondido.

</details>

## Exercícios

**1.** Se a janela cair para 5 ms, com a mesma velocidade física, o que muda?

<details>

<summary>Resposta 1</summary>

O alvo cai de 60 para 30 pulsos. Cada pulso vale o dobro de velocidade, e o ganho integral vezes $h$ muda. É preciso refazer as escalas, os ganhos e o limite de atraso.

</details>

**2.** Integral 950 e erro 10: qual o comando e a próxima integral? E com erro −5, partindo de 950?

<details>

<summary>Resposta 2</summary>

Erro 10: pedido 1070, saída 1000, integral continua em 950. Erro −5: pedido $950-60=890$, cabe na faixa, e a integral vai a 945.

</details>

**3.** A tarefa leva 500 µs e usa uma amostra que já tinha 1200 µs quando ela começou. Passa no supervisor?

<details>

<summary>Resposta 3</summary>

A duração, 500 µs, passa. A idade final é $1200+500=1700$ µs, acima de 1500. Bloqueia. Medir só a duração perderia essa falha.

</details>

**4.** Por que o emulador não garante o prazo de 10 ms?

<details>

<summary>Resposta 4</summary>

Ele compara resultados de contas. O tempo real depende de interrupções, memória, relógio e periféricos. Meça na placa, marcando entrada e saída do ciclo num pino.

</details>

Mais ensaios em [Caderno de verificação](/apendices/verificacao/).

**Próximo:** [9.15 · Quantização: fazer a rede caber no chip](/robo-real/quantizacao/)
