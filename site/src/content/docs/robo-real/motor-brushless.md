---
title: "9.8 · Motor brushless: três fios e nenhuma escova"
description: "Você liga o motor na bateria e ele não gira: dá um tranco e trava. Campo girante, pares de polos, KV, seis passos e por que quase todo drone e cachorro robô usa isso."
---

Você comprou um motor de drone, encostou dois dos três fios na bateria e ele deu um tranco e travou. Quebrou? Não. Ele fez exatamente o que você mandou.

O motor de escovas gira sozinho porque tem uma peça mecânica trocando a corrente de lugar a cada pedaço de volta. No **brushless**, o motor sem escovas, essa peça não existe. Quem troca a corrente é **você**, com um programa. Dá mais trabalho e compensa: sem escova raspando, não há faísca nem desgaste, e a parte que esquenta fica do lado de fora, encostada na carcaça. Drone, cachorro robô, HD e carro elétrico usam esse motor.

**Antes de começar:** [motor de corrente contínua](/fisica/eletricidade-e-motor/), [motores e baterias](/robo-real/motores-e-baterias/) e [seno e círculo](/matematica/triangulos-e-angulos/).

## Um ímã correndo atrás de um ímã

São só duas partes:

- **Rotor:** a que gira. Tem ímãs e nenhum fio.
- **Estator:** a que fica parada. Tem três grupos de bobinas, as **fases** A, B e C.

Corrente em uma bobina faz um ímã. Com três bobinas espalhadas, cada uma puxando para um lado, a soma aponta para onde você quiser. É soma de [vetores](/matematica/vetores/), e nada mais. O rotor é uma bússola: ele tenta se alinhar com essa soma.

Se a soma ficar parada, ele se alinha e trava. Foi o seu tranco. Se a soma **girar**, ele corre atrás:

<cena-3d nome="campo-que-gira"></cena-3d>

Repare no ângulo entre as duas setas. Sem carga, o ímã anda quase colado no campo. Com carga, ele fica para trás, e é esse atraso que faz força:

$$
\tau=\tau_{\max}\operatorname{sen}(\text{ângulo entre o campo e o ímã})
$$

Alinhado, o torque é zero. A **90°**, é o máximo. Passou de 90°, começa a cair, e o ímã solta do campo. O motor "perde o passo": treme, faz barulho e não sai do lugar.

Guarde esse 90°. O resto deste capítulo e o [próximo](/robo-real/foc/) inteiro são sobre ficar nele.

## Três senos para fazer um giro

Como fazer a soma girar redondinho? Com três correntes em forma de seno, cada uma atrasada um terço de volta:

$$
i_A=I\cos\varphi,\qquad i_B=I\cos(\varphi-120°),\qquad i_C=I\cos(\varphi-240°)
$$

**Na mão,** com $I=10$ A e $\varphi=0$: $i_A=10$, $i_B=-5$ e $i_C=-5$. A soma dá **zero**, e dá zero sempre. Por isso três fios bastam: o que entra por um sai pelos outros dois, e ninguém precisa de um fio de volta.

E o vetor? A fase A aponta para 0° e vale 10. B aponta para 120° com −5, e C para 240° com −5. No eixo de A: $10+(-5)(-0{,}5)+(-5)(-0{,}5)=15$. Uma vez e meia uma bobina sozinha, em qualquer direção. Esse $\tfrac32$ vai aparecer em toda fórmula daqui em diante.

## Pares de polos: a volta que não é volta

O rotor da cena tem um ímã só: um norte e um sul, um **par de polos**. Um motor de drone costuma ter 7 pares. O campo dá uma volta e o rotor só anda até o próximo par:

$$
\theta_{\text{elétrico}}=p\;\theta_{\text{eixo}}
$$

É como uma redução, sem engrenagem: menos rotação e mais torque.

**Na mão.** Com $p=7$, um eixo a 3000 rpm são 50 voltas por segundo. O campo tem de dar $7\times50=350$ voltas por segundo. E um erro de 1° no eixo vira **7°** no ângulo elétrico. Isso vai doer no próximo capítulo.

Para descobrir o $p$ do seu: conte os ímãs e divida por dois.

## KV não é quilovolt

Na etiqueta do motor está escrito "920 KV". São **rpm por volt**, sem carga: 920 KV com 10 V gira perto de 9200 rpm.

E o torque? KV e torque são a mesma informação de cabeça para baixo, pelo mesmo motivo que [$k_t=k_e$](/fisica/eletricidade-e-motor/). Com a corrente medida no pico do seno:

$$
k_t\approx\frac{8{,}27}{KV}\quad\text{N·m/A}
$$

| Motor | KV | $k_t$ (N·m/A) | Torque com 10 A |
|---|---|---|---|
| hélice pequena | 2300 | 0,0036 | 0,036 N·m |
| drone médio | 920 | 0,0090 | 0,090 N·m |
| junta de robô | 157 | 0,053 | 0,53 N·m |

KV alto é motor de correr. KV baixo é motor de empurrar. Para uma perna, procure KV **baixo**. Pôr um motor de hélice em uma junta é o erro clássico: ele aguenta, mas só com uma corrente que derrete o driver.

O da última linha é o motor deste e do próximo capítulo: 7 pares de polos, ímã com fluxo de 0,005 V·s e bateria de 24 V.

## Seis passos: o jeito simples

Gerar três senos exige saber o ângulo do rotor com precisão. O jeito barato usa três sensores **Hall**, que só dizem em qual **sexto** da volta elétrica o ímã está. Para cada sexto, uma linha da tabela:

| Sexto | Entra por | Sai por | Desligada |
|---|---|---|---|
| 1 | B | C | A |
| 2 | B | A | C |
| 3 | C | A | B |
| 4 | C | B | A |
| 5 | A | B | C |
| 6 | A | C | B |

É a **comutação em seis passos**: sempre duas fases ligadas e uma descansando. O campo não gira liso, ele **pula** de 60 em 60 graus. O ímã fica entre 60° e 120° do campo, em vez de cravado nos 90°. O torque ondula:

<cena-3d nome="seis-passos-ou-seno"></cena-3d>

Quanto ondula? Dá para calcular em vez de olhar:

```python
import numpy as np

P, FLUXO = 7, 0.005                                  # pares de polos, V·s
angulo = 2 * np.pi * (np.arange(3600) + 0.5) / 3600   # nunca cai no instante exato da troca
fases = np.radians([0, 120, 240])
empurra = -np.sin(angulo[:, None] - fases)           # quanto cada fase empurra por ampere, de -1 a 1

correntes = {"seno": 10 * empurra,
             "seis passos": 10 * np.sign(empurra) * (abs(empurra) > 0.5)}
for nome, i in correntes.items():
    torque = P * FLUXO * (i * empurra).sum(axis=1)
    calor = (i**2).sum(axis=1).mean()                # proporcional ao aquecimento
    ondula = 100 * (torque.max() - torque.min()) / torque.mean()
    print(f"{nome:12} torque {torque.mean():.3f} N·m   ondula {ondula:4.1f} %   "
          f"soma das correntes {abs(i.sum(axis=1)).max():.0f}   torque²/calor {torque.mean()**2 / calor * 1000:.2f}")
```

```text
seno         torque 0.525 N·m   ondula  0.0 %   soma das correntes 0   torque²/calor 1.84
seis passos  torque 0.579 N·m   ondula 14.0 %   soma das correntes 0   torque²/calor 1.68
```

Com o mesmo pico de corrente, os seis passos até dão um pouco mais de torque na média, porque as fases ligadas ficam no talo. Mas ondulam 14% e esquentam mais para o mesmo torque.

Isso importa? Em uma hélice a 9000 rpm, não: a inércia alisa tudo. Em uma junta que precisa **segurar parada** ou andar devagar, importa muito. Você sente os degraus na mão.

## Quem abre e fecha as torneiras

Entre a bateria e o motor há **seis chaves**, duas por fase: uma liga a fase no positivo, a outra no negativo. É a **ponte trifásica**. Na loja, a ponte com um chip e um programa dentro se chama **ESC**.

- As duas chaves da **mesma** fase nunca podem fechar juntas: seria um curto na bateria. Entre abrir uma e fechar a outra, o circuito espera um instante, o **tempo morto**.
- Ligando e desligando rápido, com [PWM](/robo-real/motores-e-baterias/), cada fase recebe a tensão média que você quiser.
- Quando o motor freia, ele devolve energia. Se a bateria não puder receber, a tensão sobe e queima a ponte.

Um ESC de drone comum obedece a um **acelerador**: mais sinal, mais tensão, mais rotação. Um driver de robô obedece a **torque**. São produtos diferentes, e na foto parecem iguais.

## Como saber onde o ímã está

| Sensor | O que diz | Bom para |
|---|---|---|
| três Hall | em qual sexto está | seis passos, partida com carga |
| encoder magnético | o ângulo, com milhares de divisões | juntas de robô e FOC |
| nenhum | estima pela tensão que o motor gera | hélice |

O último é esperto e tem um furo: parado, o motor não gera nada, e ninguém sabe onde o ímã está. Por isso o drone dá aquela partida meio às cegas, e por isso perna de robô leva encoder.

## Onde isso falha

- **O dente que puxa.** Mesmo desligado, o ímã gosta de parar na frente do ferro do estator. Gire com a mão e sinta os cliques. É o *cogging*, e nenhuma conta daqui o inclui.
- **O calor manda.** Torque alto parado é só calor: a potência útil é zero, porque nada gira. A corrente de pico da etiqueta vale por segundos.
- **KV da etiqueta é aproximado.** Meça: gire o eixo com uma furadeira e olhe a tensão entre dois fios.
- **O ferro satura.** Acima de certa corrente, dobrar a corrente não dobra mais o torque.
- **Ligar direto na bateria não é teste.** Parado, só a resistência segura a corrente: 24 V em 0,4 Ω, entre dois fios, são 60 A.

## Treino rápido

**1.** Com $I=8$ A e $\varphi=0$, quanto passa em cada fase?

<details>

<summary>Resposta 1</summary>

8, −4 e −4 A.

</details>

**2.** Um rotor tem 28 ímãs. Quantos pares de polos?

<details>

<summary>Resposta 2</summary>

14.

</details>

**3.** Esse motor gira a 600 rpm. Qual é a frequência elétrica?

<details>

<summary>Resposta 3</summary>

10 voltas por segundo vezes 14: 140 Hz.

</details>

**4.** Qual é o $k_t$ de um motor de 100 KV?

<details>

<summary>Resposta 4</summary>

$8{,}27/100=0{,}083$ N·m/A.

</details>

**5.** Em que ângulo entre o campo e o ímã o torque é máximo?

<details>

<summary>Resposta 5</summary>

90°.

</details>

## Exercícios

**1.** Uma junta precisa de 4 N·m. Você tem um motor de 157 KV e uma redução de 8, com 90% de rendimento. Que corrente ele puxa?

<details>

<summary>Resposta 1</summary>

No motor: $4/(8\times0{,}9)=0{,}556$ N·m. Com $k_t=0{,}053$, são 10,5 A.

</details>

**2.** Um motor de 14 pares de polos comutado em seis passos gira a 1500 rpm. Quantas trocas por segundo?

<details>

<summary>Resposta 2</summary>

$25\times14\times6=2100$. Uma a cada 0,48 ms. Já não dá para fazer isso com um `delay`.

</details>

**3.** No programa, multiplique as correntes do seno por 1,1. O torque médio chega ao dos seis passos. Quem esquenta mais?

<details>

<summary>Resposta 3</summary>

O calor do seno sobe para $1{,}1^2\times150=182$, e o dos seis passos é 200. Com o mesmo torque, o seno ainda esquenta menos.

</details>

**4.** Você troca dois dos três fios do motor. O que muda?

<details>

<summary>Resposta 4</summary>

O campo gira ao contrário, e o motor também. É o jeito oficial de inverter um motor de drone.

</details>

**Próximo:** [9.9 · FOC: mandar torque em um motor de três fios](/robo-real/foc/)
