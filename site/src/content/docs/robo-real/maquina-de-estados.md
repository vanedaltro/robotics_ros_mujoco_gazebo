---
title: "9.5 · Máquina de estados: o que o robô faz agora"
description: "O garçom entrega um copo que já caiu no caminho. Estados, eventos, guardas, histerese e um programa que acha o buraco na sua máquina antes do robô."
---

O robô garçom pega o copo na cozinha e vai para a sala. No meio do caminho, o copo cai. Ele continua, para na frente da visita, estende a garra vazia e volta feliz da vida: missão cumprida.

Nada quebrou. O controle seguiu o caminho, e o motor obedeceu. Faltou alguém para responder à pergunta que vem antes de todas: **o que eu deveria estar fazendo agora?**

Até aqui, o curso ensinou o robô a fazer. Este capítulo e o [próximo](/robo-real/arvore-de-comportamento/) ensinam a **decidir**.

**Antes de começar:** [ROS 2 e Gazebo](/robo-real/ros2-e-gazebo/) e [Nav2](/robo-real/nav2/).

## O jeito que todo mundo começa

```text
tem_copo = False
indo_para_cozinha = True
carregando = False
esperando_ajuda = False
entregando = False
```

Cinco variáveis de sim ou não. Quantas combinações? $2^5=32$. Quantas fazem sentido? Umas seis. As outras 26 são defeitos esperando a vez: indo para a cozinha **e** carregando, por exemplo. Cada `if` novo tenta tapar uma.

A saída é trocar cinco perguntas por uma: **em qual momento eu estou?** E a resposta é um nome só.

## Estados, eventos e setas

Uma **máquina de estados** tem três peças:

- **Estado:** o que o robô está fazendo. Um de cada vez.
- **Evento:** algo que aconteceu. "Cheguei", "peguei", "a bateria está baixa".
- **Seta:** se estou *neste* estado e acontece *este* evento, vou para *aquele*.

O garçom inteiro cabe em uma tabela:

| Estou | Aconteceu | Vou para |
|---|---|---|
| livre | pedido | buscando |
| buscando | cheguei | pegando |
| pegando | peguei | levando |
| levando | cheguei | entregando |
| entregando | entreguei | livre |

**Na mão.** Comece em *livre* e receba: pedido, cheguei, peguei, cheguei. Você está em *entregando*. Repare que "cheguei" aparece duas vezes e leva a lugares diferentes. O evento é o mesmo; quem dá o sentido é o estado.

Ligue o robô, veja a placa acesa e depois **derrube o copo**:

<cena-3d nome="garcom-com-estados"></cena-3d>

Ele entrega vento, porque "o copo caiu" não tem seta saindo de *levando*. Evento sem seta é **ignorado em silêncio**. Ponha a seta que falta e derrube de novo.

## Guardas: a seta com porteiro

A bateria baixou no meio da entrega. Ele vai carregar, e o copo vai junto. E quando terminar?

Se a seta de *carregando* levar sempre para *livre*, ele vai buscar outro copo com a garra ocupada. A seta precisa de uma pergunta na porta, uma **guarda**:

| Estou | Aconteceu | Se | Vou para |
|---|---|---|---|
| carregando | carreguei | tenho o copo | levando |
| carregando | carreguei | não tenho | livre |

O estado diz o que ele faz. Ele não lembra de tudo o que aconteceu antes. O que importa do passado precisa virar guarda ou virar outro estado.

## O robô indeciso

"Se a bateria estiver abaixo de 11 V, vá carregar." Parece inocente. Só que o motor puxa corrente e a [tensão afunda](/robo-real/motores-e-baterias/). Ele decide carregar, freia, a tensão volta, ele desiste, acelera, a tensão afunda. O robô fica tremendo no lugar.

A cura são **dois** limites em vez de um: vai carregar abaixo de 11,0 V e só volta a trabalhar acima de 11,4 V. No meio, continua o que estava fazendo. O nome disso é **histerese**, e o termostato da geladeira faz igual:

<cena-3d nome="bateria-indecisa"></cena-3d>

Regra de bolso: a folga entre os limites tem de ser maior que o tremor da medida. Serve para bateria, distância, temperatura e qualquer "se passou de X".

## Todo estado que espera precisa de relógio

*Buscando* espera o "cheguei". E se a porta estiver fechada? O "cheguei" nunca vem, e o robô espera até acabar a bateria.

Então a regra é: todo estado que espera algo tem um **prazo**. Passou do prazo, isso também é um evento. Se a viagem dura 20 segundos, um minuto sem chegar já diz que algo deu errado.

E para onde vai essa seta? Para um estado seguro: parado, com luz acesa, pedindo ajuda. Um robô parado que avisa é bem melhor que um teimoso.

## A tabela como código

A tabela pode ser o próprio programa. Sem `if` dentro de `if`:

```python
SETAS = {
    ("livre", "pedido"): "buscando",
    ("buscando", "cheguei"): "pegando",
    ("pegando", "peguei"): "levando",
    ("levando", "cheguei"): "entregando",
    ("entregando", "entreguei"): "livre",
    ("livre", "bateria baixa"): "indo carregar",
    ("buscando", "bateria baixa"): "indo carregar",
    ("levando", "bateria baixa"): "indo carregar",
    ("indo carregar", "cheguei"): "carregando",
    ("carregando", "carreguei"): lambda copo: "levando" if copo else "livre",
    ("buscando", "prazo"): "pedindo ajuda",
    ("levando", "prazo"): "pedindo ajuda",
}

def proximo(estado, evento, copo=False):
    destino = SETAS.get((estado, evento))
    if destino is None:
        return estado, "ignorado"
    return (destino(copo) if callable(destino) else destino), ""

estado, copo = "livre", False
for evento in ["pedido", "cheguei", "peguei", "bateria baixa", "cheguei", "carreguei", "copo caiu", "cheguei"]:
    copo = {"peguei": True, "copo caiu": False}.get(evento, copo)
    antes = estado
    estado, nota = proximo(estado, evento, copo)
    print(f"{antes:14} --{evento:-<14}> {estado:14} {nota}")
```

```text
livre          --pedido--------> buscando       
buscando       --cheguei-------> pegando        
pegando        --peguei--------> levando        
levando        --bateria baixa-> indo carregar  
indo carregar  --cheguei-------> carregando     
carregando     --carreguei-----> levando        
levando        --copo caiu-----> levando        ignorado
levando        --cheguei-------> entregando
```

Olhe a sétima linha: ignorado. É o garçom de garra vazia.

## Deixe o computador procurar o buraco

Tabela tem uma vantagem enorme sobre `if`: dá para **examinar** sem ligar o robô. Três perguntas acham a maioria dos defeitos:

1. Existe estado de onde ninguém sai?
2. Existe estado aonde ninguém chega?
3. Existe um perigo que algum estado ignora?

```python
estados = {e for e, _ in SETAS} | {d for d in SETAS.values() if not callable(d)}

def destinos(estado):
    for (origem, evento), d in SETAS.items():
        if origem == estado:
            yield from ({d(True), d(False)} if callable(d) else {d})

alcanca, fila = {"livre"}, ["livre"]
while fila:
    for d in destinos(fila.pop()):
        if d not in alcanca:
            alcanca.add(d)
            fila.append(d)

print("sem saída:     ", sorted(e for e in estados if not set(destinos(e)) - {e}))
print("inalcançáveis: ", sorted(estados - alcanca))
PERIGOS = {"bateria baixa": {"livre", "buscando", "pegando", "levando", "entregando"},
           "prazo": {"buscando", "levando", "indo carregar"},
           "copo caiu": {"levando", "indo carregar"}}
for perigo, onde in PERIGOS.items():
    print(f"{perigo + ' ignorado em:':28}", sorted(e for e in onde if (e, perigo) not in SETAS))
```

```text
sem saída:      ['pedindo ajuda']
inalcançáveis:  []
bateria baixa ignorado em:   ['entregando', 'pegando']
prazo ignorado em:           ['indo carregar']
copo caiu ignorado em:       ['indo carregar', 'levando']
```

Achou sozinho: quem entra em *pedindo ajuda* não sai nunca, a bateria é ignorada enquanto ele pega e entrega, a ida ao carregador não tem prazo, e ninguém trata o copo que cai.

Nem todo buraco é defeito. Ignorar a bateria durante o segundo em que ele pega o copo pode ser de propósito. O ganho é que agora é uma **decisão sua**, e não um esquecimento. Ponha essas três perguntas em um teste e rode sempre.

## A conta que cresce

O garçom tem 8 estados. Você quer três emergências que valem em qualquer lugar: bateria, botão de parada e pessoa na frente. São $7\times3=21$ setas novas, só para emergência. Cada estado novo pede mais três. Esqueça uma, e o botão vermelho não funciona naquele estado.

O primeiro remédio é **agrupar**. Ponha *buscando*, *pegando*, *levando* e *entregando* dentro de um estado maior, *trabalhando*. A seta da bateria sai do grupo e vale para todos:

```mermaid
stateDiagram-v2
  [*] --> Trabalhando
  state Trabalhando {
    [*] --> Buscando
    Buscando --> Pegando
    Pegando --> Levando
    Levando --> Entregando
  }
  Trabalhando --> Carregando: bateria baixa
  Trabalhando --> Parado: botão vermelho
  Carregando --> Trabalhando: carreguei
```

É a máquina de estados **hierárquica**. Ela aguenta robôs bem grandes. Quando as recuperações se multiplicam, muita gente troca de desenho e usa uma árvore. É o [próximo capítulo](/robo-real/arvore-de-comportamento/).

## Onde isso falha

- **O botão de emergência não mora aqui.** Ele corta a energia por fio. O estado *parado* só fica sabendo depois.
- **Dois eventos ao mesmo tempo.** "Cheguei" e "bateria baixa" no mesmo instante: qual vale? Escolha uma ordem e escreva. Sem isso, quem escolhe é o acaso.
- **O estado mente.** *Levando* quer dizer "eu acho que estou levando". Sem um sensor na garra, ninguém gera o evento "caiu".
- **Ação longa dentro da seta.** Se a troca de estado demora dois segundos, o robô fica dois segundos surdo.
- **Estados demais.** Se você tem *levando com bateria baixa e porta fechada*, voltou aos 32 casos.

## Treino rápido

**1.** Seis variáveis de sim ou não formam quantas combinações?

<details>

<summary>Resposta 1</summary>

$2^6=64$.

</details>

**2.** O que acontece com um evento que não tem seta?

<details>

<summary>Resposta 2</summary>

É ignorado. Por isso vale registrar no log.

</details>

**3.** A tensão treme 0,3 V para cima e para baixo. Uma folga de 0,2 V entre os limites basta?

<details>

<summary>Resposta 3</summary>

Não. O tremor total é 0,6 V. A folga tem de passar disso.

</details>

**4.** O que é uma guarda?

<details>

<summary>Resposta 4</summary>

Uma pergunta na seta. O evento aconteceu, mas a troca só vale se a resposta for sim.

</details>

**5.** Quem gera o evento "prazo"?

<details>

<summary>Resposta 5</summary>

Um relógio que zera na entrada do estado.

</details>

## Exercícios

**1.** Acrescente na tabela as setas para o copo que cai e para sair de *pedindo ajuda*. Rode o verificador de novo.

<details>

<summary>Resposta 1</summary>

`("levando", "copo caiu"): "buscando"` e `("pedindo ajuda", "ajudaram"): lambda copo: "levando" if copo else "livre"`. A lista "sem saída" fica vazia. O copo ainda é ignorado em *indo carregar*, e ali não faz mal: a guarda de *carregando* já olha a garra.

</details>

**2.** Você tem 10 estados e 4 emergências que valem em 9 deles. Quantas setas sem hierarquia? E com um grupo?

<details>

<summary>Resposta 2</summary>

36 e 4.

</details>

**3.** O robô muda de *andando* para *desviando* a menos de 0,5 m de um obstáculo, e volta quando passa de 0,5 m. O sensor erra 3 cm. O que você vê e como conserta?

<details>

<summary>Resposta 3</summary>

Ele treme perto de 0,5 m. Volte só acima de 0,6 m: a folga de 10 cm passa dos 6 cm de tremor.

</details>

**4.** Compare com a máquina de [Várias tarefas](/robo-real/cpp-tarefas/). Por que lá não existe seta de *falha* direto para *ligado*?

<details>

<summary>Resposta 4</summary>

Porque um robô que acabou de falhar só volta quando uma pessoa libera. Aqui, *pedindo ajuda* segue a mesma ideia.

</details>

**Próximo:** [9.6 · Árvore de comportamento: e quando dá errado?](/robo-real/arvore-de-comportamento/)
