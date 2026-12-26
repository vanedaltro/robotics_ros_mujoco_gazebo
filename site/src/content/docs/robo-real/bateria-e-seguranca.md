---
title: "9.22 · Bateria, fusível e botão: ligar sem medo"
description: "Uma bateria do tamanho de dois dedos despeja mais de 80 ampères em um curto. Como carregar, onde pôr o fusível e por que o botão de emergência não pode ser um programa."
---

Uma bateria do tamanho de dois dedos despeja mais de 80 ampères em um curto. É corrente para deixar um fio fino em brasa antes de você achar a chave. E o motor, que só obedece ao programa, continua girando se o programa travar.

O resto do livro cuida do robô que cai. Este capítulo cuida de você. São três peças: a bateria certa, um fusível no lugar certo e um botão que não pede licença ao software.

**Antes de começar:** [Motores, transmissões e baterias](/robo-real/motores-e-baterias/) e [Os pinos](/robo-real/pinos-e-barramentos/).

:::danger[Se sair fumaça, largue o robô]
Afaste-se, saia do cômodo, feche a porta e ligue 193, o número dos bombeiros no Brasil. A fumaça é tóxica, e a bateria pode pegar fogo de novo depois de apagada. Nenhum robô vale a sua mão.
:::

## A bateria em quatro números

A célula de íon de lítio mais comum é a 18650, um cilindro de 18 mm por 65 mm. LiPo é a prima achatada dos drones, com as mesmas tensões. Estes números valem para as duas:

| Tensão por célula | O que significa | Duas em série (2S) |
|---|---|---|
| **4,20 V** | cheia. Acima disso, perigo | 8,40 V |
| **3,6 ou 3,7 V** | nominal, a que vem escrita no rótulo | 7,2 ou 7,4 V |
| **3,2 V**, com o robô andando | hora de parar | 6,4 V |
| **2,5 V** | fundo do poço para muitas células | 5,0 V |

Existem outras químicas. A LiFePO₄, por exemplo, fica cheia com uns 3,6 V. **Quem manda é a folha de dados da sua célula.** E um carregador de uma química não serve para outra.

O rótulo ainda traz a **capacidade**: 2.600 mAh entregam 2,6 A por uma hora, ou 0,65 A por quatro. E a corrente máxima, às vezes escrita em **C**: 2C em uma célula de 2,6 Ah são 5,2 A. Células de lanterna baratas costumam prometer 9.900 mAh. Desconfie do rótulo e da célula.

### Por que 8,4 V pode ser mentira

Duas células em série somam as tensões. O multímetro mostra 8,40 V nas pontas. Tudo certo?

- 4,20 + 4,20 = 8,40 V. Certo.
- 4,35 + 4,05 = 8,40 V. Uma delas passou do limite.

De fora, os dois casos são iguais. Por isso o carregador de um pacote em série precisa enxergar **cada célula**, pelo fio de balanceamento ou por uma placa dentro do pacote.

Essa placa é o **BMS**, o vigia da bateria. O básico corta a saída se uma célula sobe demais, desce demais ou se a corrente dispara. Muitos balanceiam, mas não todos. Leia o que o seu faz.

**Para o primeiro robô, compre um pacote pronto**, com BMS, de marca que publica folha de dados, e o carregador indicado para ele. Não solde fio direto em uma célula: o calor a estraga por dentro. Quem monta pacote usa solda a ponto.

## Carregar e guardar

O carregador de lítio trabalha em duas etapas. Primeiro empurra **corrente constante**, até a célula chegar a 4,20 V. Depois segura essa **tensão constante** enquanto a corrente míngua, e então **desliga**. Uma fonte de bancada em 8,4 V não vigia nada disso. Não improvise.

| Faça | Não faça |
|---|---|
| carregue por perto e acordado, sobre uma superfície que não queima | carregar na cama, no sofá ou na saída do cômodo |
| carregue entre 0 °C e 40 °C | carregar logo depois de tirar do frio ou do sol |
| guarde com meia carga, perto de 3,8 V por célula, longe do que queima | guardar cheia por meses, ou no carro ao sol |
| cubra os terminais da bateria solta com fita | levar no bolso com chave e moeda |
| leve a velha a um ponto de coleta de pilhas | jogar no lixo comum |

**Aposente a bateria** que inchou, amassou, vazou, cheira diferente, esquenta parada ou caiu abaixo do mínimo da folha de dados. Não tente reanimar. O dano está por dentro, e aparece na próxima carga.

## Quem derrete primeiro: o fio ou o fusível?

Agora o robô. O pacote 2S tem uns 0,1 Ω de resistência interna. Um parafuso solto encosta nos dois polos:

$$
i=\frac{8{,}4}{0{,}1}=84\ \text{A}
$$

O calor no fio cresce com o **quadrado** da corrente. Andando, o robô puxa 1 A. No curto, o fio esquenta 84² = 7.056 vezes mais depressa.

O **fusível** é um fio que combinou de morrer primeiro. Escolha o problema, o fio e o fusível, e veja quem chega antes:

<cena-3d nome="fio-ou-fusivel"></cena-3d>

A regra tem duas pontas:

$$
\text{corrente máxima do robô}\;<\;\text{fusível}\;<\;\text{corrente que o fio aguenta}
$$

O robô de duas rodas do [último projeto](/projetos/projeto-robo-de-verdade/) serve de exemplo. Cada motor travado puxa 1,5 A, e a placa, uns 0,3 A: são 3,3 A no pior instante. O fusível de 5 A não abre à toa, e o fio de 22 AWG aguenta o que ele deixa passar.

Mas fusível não abre na hora em que a corrente passa do número dele. O tipo lâmina, de carro, tem que aguentar 110% para sempre. Com 135%, pode levar **dez minutos**. Com 200%, até 5 s. Com 350%, meio segundo. Os números são da folha de dados do MINI da Littelfuse. Vamos pôr isso contra dois fios:

```python
import math

COBRE, CALOR = 1.72e-8, 3.45e6              # resistividade (Ω·m) e calor por volume (J/m³·K)
AR = 15                                     # W/m²·K, quanto o ar leva embora
FIOS = {"jumper": (0.081e-6, 0.9e-3), "22 AWG": (0.326e-6, 1.6e-3)}   # cobre (m²), diâmetro com capa (m)

def abre_em(corrente, fusivel=5):
    """Pior caso da folha de dados: 135% em 600 s, 200% em 5 s, 350% em 0,5 s."""
    vezes = corrente / fusivel
    if vezes < 1.35:
        return math.inf
    pontos = [(1.35, 600), (2, 5), (3.5, 0.5)]
    for (a, ta), (b, tb) in zip(pontos, pontos[1:]):
        if vezes <= b:
            return ta * (tb / ta) ** (math.log(vezes / a) / math.log(b / a))
    return 0.5 * (3.5 / vezes) ** 2

def temperatura(corrente, fio, tempo):
    """Temperatura do fio, em °C, depois de `tempo` segundos, em uma sala a 25 °C."""
    area, diametro = FIOS[fio]
    esquenta = corrente**2 * COBRE / area                  # W por metro
    solta = AR * math.pi * diametro                        # W por metro e por grau
    return 25 + esquenta / solta * (1 - math.exp(-solta * tempo / (CALOR * area)))

for caso, corrente in (("andando", 1.0), ("rodas travadas", 3.3), ("ponte em curto", 10), ("curto na bateria", 84)):
    for fio in FIOS:
        abre = abre_em(corrente)
        com, sem = temperatura(corrente, fio, min(abre, 60)), temperatura(corrente, fio, 60)
        quando = "não abre" if abre == math.inf else f"abre em {abre:.2f} s"
        print(f"{caso:16} {corrente:4.1f} A  {fio:6}  com fusível {com:5.0f} °C ({quando})  sem {min(sem, 1085):5.0f} °C")
```

```text
andando           1.0 A  jumper  com fusível    30 °C (não abre)  sem    30 °C
andando           1.0 A  22 AWG  com fusível    26 °C (não abre)  sem    26 °C
rodas travadas    3.3 A  jumper  com fusível    80 °C (não abre)  sem    80 °C
rodas travadas    3.3 A  22 AWG  com fusível    32 °C (não abre)  sem    32 °C
ponte em curto   10.0 A  jumper  com fusível   291 °C (abre em 5.00 s)  sem   526 °C
ponte em curto   10.0 A  22 AWG  com fusível    45 °C (abre em 5.00 s)  sem    94 °C
curto na bateria 84.0 A  jumper  com fusível   141 °C (abre em 0.02 s)  sem  1085 °C
curto na bateria 84.0 A  22 AWG  com fusível    32 °C (abre em 0.02 s)  sem  1085 °C
```

Leia a coluna do *jumper*, aquele fio fininho de protoboard:

- Com as rodas travadas, 3,3 A, ele já chega a **80 °C**, o limite de muita capa de PVC. E nenhum fusível vai abrir, porque nada está errado para ele.
- Com a ponte em curto, 10 A, ele passa de 290 °C **com o fusível certo no lugar**.

O fusível protege o fio **para o qual foi escolhido**. O fio de 22 AWG, no mesmo circuito, mal amorna. Jumper é para sinal. Motor e bateria pedem fio de verdade.

A conta é um modelo simples: só o cobre guarda calor, a resistência não sobe com a temperatura e o ar leva 15 W por m² e por grau. Serve para comparar, não para escolher fio de instalação elétrica. A coluna sem fusível para em 1.085 °C porque ali o cobre derrete.

### Onde ele fica

**Colado no polo positivo da bateria**, antes de qualquer outra coisa. O fusível só protege o que vem depois dele. Dez centímetros de fio entre a bateria e o fusível são dez centímetros sem proteção nenhuma.

"Mas o BMS já corta no curto." Corta, quando funciona. Ele é eletrônico, e um transistor queimado costuma falhar **fechado**, conduzindo. O fusível falha aberto. Use os dois.

## O botão que não pede licença

O robô vai em direção à escada. Você aperta o botão. Quem precisa funcionar para ele parar?

Mude o lugar do botão, trave o programa e tente salvar o robô:

<cena-3d nome="onde-fica-o-botao"></cena-3d>

| Onde está o botão | Quem precisa estar vivo | Programa travado |
|---|---|---|
| na tela do celular | rede, celular, placa e programa | não para |
| em um pino da placa | placa e programa | não para |
| no **fio dos motores** | ninguém | **para** |

O botão de emergência corta a energia **dos motores**, por fio. Três detalhes separam o de verdade do enfeite:

1. **Contato normalmente fechado.** A corrente passa por ele o tempo todo, e apertar abre. Se o fio dele se romper, o robô para. O contrário, um contato que só fecha ao apertar, pode estar quebrado há meses sem ninguém saber.
2. **Ele trava apertado.** Aquele cogumelo vermelho só volta se você girar.
3. **Soltar não religa.** O robô fica parado até alguém pedir de novo, de propósito.

O terceiro é trabalho do programa. O jeito é a placa **medir** a tensão depois do botão, com outro divisor em outro pino do ADC. Sumiu a tensão, o programa vai para `Falha`, zera o PID e fica lá até você rearmar. É a [máquina de estados](/robo-real/cpp-tarefas/) do capítulo de C++.

A primeira versão do código do projeto errou isso. Se alguém pedia uma volta com o botão apertado, o pedido ficava guardado. Soltou o botão, o robô saía andando sozinho. Agora existe um teste só para esse caso.

### O circuito inteiro

```mermaid
flowchart TB
  B["bateria 2S com BMS"] --> F["fusível de 5 A"] --> C["chave geral"]
  C --> R["regulador de 5 V"] --> E["ESP32"]
  C --> S["botão de emergência"] --> P["ponte H"] --> M["motores"]
  S -.->|"tem tensão?"| E
  E -.->|"PWM e habilitação"| P
```

A placa continua ligada com o botão apertado. É de propósito: ela conta o que aconteceu, e o encoder não perde a posição. O terra é um só, comum a todos.

O contato precisa aguentar a corrente dos motores em **corrente contínua**. O valor em contínua costuma ser bem menor que o impresso para corrente alternada. Se não aguentar, o botão aciona um relé ou contator próprio para a carga, e o relé corta os motores.

**Cortar a força é sempre seguro?** No carrinho, sim. O R180 cai, e um braço sem freio despenca. Nesses casos, o plano inclui uma corda, um suporte ou um freio que fecha sem energia. E lembre: sem força, o carrinho não freia. Ele rola até o atrito vencer.

:::caution[Isto é para robô pequeno, na sua bancada]
Um robô que divide espaço com outras pessoas, ou que pode machucar, precisa de análise de risco e de componentes de segurança certificados. A norma do botão de emergência é a ISO 13850, e aqui você viu só a ideia dela.
:::

## A primeira vez que você liga

Nunca ligue tudo de uma vez. Cada passo só acontece se o anterior deu certo:

1. **Sem bateria, multímetro em continuidade.** Entre o positivo e o negativo do circuito não pode apitar.
2. **Confira a polaridade duas vezes.** Vermelho com vermelho, no fio e no conector. Invertido, queima a placa em um instante.
3. **Fonte de bancada no lugar da bateria**, com limite de 0,3 A e os motores soltos. Se a corrente bate no limite, desligue e procure o curto.
4. **Meça os 5 V** do regulador **antes** de ligar a placa nele. Muitos vêm ajustados de fábrica para outra tensão.
5. **Agora a placa.** Depois a ponte, ainda sem motor.
6. **Motores, com as rodas no ar.** Teste o botão de emergência antes de qualquer outra coisa.
7. **Bateria e chão**, com velocidade baixa e a mão perto do botão.

Não tem fonte de bancada? Faça o passo 3 com um fusível de 1 A no lugar do de 5. Troque depois.

## Onde isso falha

- **Fusível "um pouco maior" porque o outro queimou.** Ele queimou por um motivo. Ache o motivo.
- **Medir bateria só parada.** Fraca, ela descansa em 3,6 V e cai para 3,0 quando o motor puxa. O corte de 3,2 V vale **andando**, e por um segundo, para não parar em cada arrancada.
- **Achar que o BMS é o medidor de combustível.** Ele corta no último instante, perto de 2,5 V, e o robô morre onde estiver. Quem para antes, com calma, é o seu programa.
- **Botão de emergência como liga e desliga.** Para o dia a dia, use a chave e o programa. O botão é para o susto.
- **USB e bateria ao mesmo tempo.** Na DevKit da Espressif, a [orientação do fabricante](https://documentation.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) é usar **uma** fonte por vez. Solte o fio de 5 V do regulador antes de pôr o cabo.

## Experimento

No programa, troque o fusível de 5 A por um de 15 A: `abre_em(corrente, 15)`. O que muda com a ponte em curto? E no curto da bateria? Tente responder antes de rodar.

<details>

<summary>O que aconteceu aqui</summary>

Com a ponte em curto, 10 A são menos que o fusível de 15: ele **não abre nunca**. O fio de 22 AWG vai a 94 °C e fica lá, com a ponte queimando. O jumper vai a 526 °C.

No curto da bateria ele abre em 0,20 s, dez vezes mais tarde. O fio grosso ainda escapa, com 89 °C. O jumper chega a 1.057 °C.

Trocar o fusível por um maior não conserta nada. Só escolhe outra peça para queimar no lugar dele.

</details>

## Treino rápido

1. Um pacote 3S está cheio. Quantos volts?
2. O fio aguenta 8 A e o robô puxa até 4 A. Que fusível entre 3, 5 e 15 A?
3. O botão de emergência é normalmente aberto ou normalmente fechado?
4. O robô parou porque você apertou o botão. Você solta. O que deve acontecer?
5. A bateria inchou um pouco, mas ainda funciona. E agora?

<details>

<summary>Respostas do treino</summary>

1. 3 × 4,20 = 12,6 V.
2. O de 5 A: acima dos 4, abaixo dos 8.
3. Normalmente fechado. Fio rompido também para o robô.
4. Nada. Ele espera alguém rearmar e pedir de novo.
5. Pare de usar, não carregue e leve a um ponto de coleta.

</details>

## Exercícios

**1.** O pacote 2S tem 2.600 mAh. O robô puxa 0,6 A em média, e você só quer usar 80% da carga. Quanto tempo ele anda?

<details>

<summary>Resposta 1</summary>

0,8 × 2,6 / 0,6 ≈ 3,5 horas. As duas células estão em série, então a capacidade em Ah é a de uma só. O que dobra é a tensão.

</details>

**2.** A resistência interna é de 0,1 Ω, e o pacote descansa em 7,0 V. Os motores travam e puxam 3,3 A. Que tensão a placa mede? O programa corta em 6,4 V?

<details>

<summary>Resposta 2</summary>

7,0 − 0,1 × 3,3 = 6,67 V. Não corta. Uma bateria velha, com 0,3 Ω, cairia para 6,01 V e cortaria, se durasse mais de um segundo. A mesma carga, outra idade, outro fim.

</details>

**3.** O fusível MINI de 5 A precisa de uns 37 A²s para fundir em um curto. Quanto tempo ele leva com 84 A? Compare com o pior caso do programa.

<details>

<summary>Resposta 3</summary>

37/84² = 0,0052 s, uns 5 ms. O programa usa 22 ms, porque estica o pior caso da tabela, e não o valor típico. Em segurança, a conta é feita com o fusível preguiçoso.

</details>

**4.** Um amigo liga o botão de emergência no pino de habilitação da ponte H, direto, sem passar pelo programa: apertou, o pino vai para o terra. É melhor que ligar em um pino da placa? É igual a cortar o fio dos motores?

<details>

<summary>Resposta 4</summary>

É melhor: funciona com o programa travado. Mas ainda depende do chip da ponte. Se um transistor dela queimar em curto, o motor continua ligado à bateria, e o pino não manda em mais nada. Cortar o fio dos motores vale até com a ponte queimada.

</details>

**5.** Por que medir a tensão **depois** do botão, em vez de pôr um segundo contato dele em um pino?

<details>

<summary>Resposta 5</summary>

Porque a medida vê o que interessa: se os motores têm energia. Ela percebe o botão, o fio solto e o fusível aberto no ramo dos motores, tudo com um divisor só. O segundo contato só sabe do botão.

</details>

**Fontes:** [segurança de baterias, U.S. Fire Administration](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/batteries/) · [carga de íon de lítio, Battery University](https://www.batteryuniversity.com/article/bu-409-charging-lithium-ion/) · [fusível MINI, Littelfuse](https://www.littelfuse.com/assetdocs/littelfuse-datasheet-297-mini32v?assetguid=42c9dd21-a88e-4328-8e67-2f832444faf1) · [ISO 13850](https://www.iso.org/standard/59970.html).

**Próximo:** [9.23 · Da simulação à bancada](/robo-real/identificar-e-validar/)
