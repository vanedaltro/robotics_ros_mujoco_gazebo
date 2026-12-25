---
title: "9.6 · Árvore de comportamento: e quando dá errado?"
description: "Sequência, alternativa e três respostas: sim, não e fazendo. O mesmo garçom, agora em árvore, com e sem memória, tentativas na garra e a árvore de dentro do Nav2."
---

Peça a um amigo para buscar um copo de água. Você não explica o que fazer se a porta estiver fechada. Ele abre. Se estiver trancada, dá a volta. Se não der, volta e avisa.

Na [máquina de estados](/robo-real/maquina-de-estados/), cada "e se" era uma seta a mais. Na **árvore de comportamento**, o "e se não der" faz parte da estrutura. É ela que manda no [Nav2](/robo-real/nav2/), e nasceu nos videogames, para dar jeito nos inimigos.

**Antes de começar:** [máquina de estados](/robo-real/maquina-de-estados/) e [probabilidade](/matematica/probabilidade/).

## Três respostas e dois conectivos

Várias vezes por segundo, alguém cutuca a árvore pela raiz: "e aí?". Essa cutucada se chama **tick**. Ela desce pelos galhos até as **folhas**, que fazem o trabalho, e cada folha responde uma de três coisas:

- **sim:** consegui, ou é verdade;
- **não:** falhei, ou é mentira;
- **fazendo:** ainda não acabei, me pergunte depois.

As folhas são ligadas por dois tipos de nó:

| Nó | Lê-se | Pergunta aos filhos, em ordem | Responde |
|---|---|---|---|
| **sequência** → | "e depois" | para no primeiro **não** ou **fazendo** | sim, se todos disserem sim |
| **alternativa** ? | "se não der" | para no primeiro **sim** ou **fazendo** | não, se todos disserem não |

São um espelho do outro. A sequência desiste no primeiro fracasso. A alternativa se contenta com o primeiro sucesso.

**Na mão.** Para passar pela porta: *(a porta está aberta?* **ou** *abrir a porta)* **e depois** *passar*. **Se não der**, *pedir ajuda*.

A porta está fechada e a maçaneta funciona. "Aberta?" diz não. A alternativa tenta "abrir", que diz **fazendo**. A alternativa repassa fazendo, a sequência para ali e repassa fazendo. Ninguém chegou a perguntar por "passar", e "pedir ajuda" nem foi acordado.

Escolha a resposta de cada folha e veja quem é consultado:

<cena-3d nome="pergunte-a-arvore"></cena-3d>

O que está cinza não foi perguntado. Metade do poder da árvore é isso: a **ordem** é a prioridade.

## O garçom em árvore

A mesma missão do capítulo anterior, em português corrido:

- **Se a bateria estiver baixa**, vá carregar.
- **Se não**, faça o serviço: tenha o copo (se não tiver, vá à cozinha e pegue), **depois** vá à sala, **depois** entregue.
- **Se não der**, peça ajuda.

Derrube o copo, feche a porta e acabe com a bateria:

<cena-3d nome="garcom-em-arvore"></cena-3d>

Derrubou, ele volta para buscar. Ninguém desenhou a seta "copo caiu". A árvore não lembra que já pegou o copo: ela **pergunta de novo** a cada tick. "Tenho o copo?" virou não, e o galho da cozinha acorda sozinho.

Essa é a diferença de verdade. A máquina de estados lembra **onde estava**. A árvore olha **como o mundo está**.

## Com ou sem memória

Troque o modo para "com memória" e derrube o copo de novo. Voltou a entregar vento.

- **Sequência reativa:** a cada tick, começa do primeiro filho. Percebe o que mudou.
- **Sequência com memória:** continua de onde parou. Não refaz o que já deu certo.

Quando usar cada uma?

- **Condições** que podem deixar de ser verdade: reativa. Bateria, copo na garra, gente na frente.
- **Ações** que não podem ser refeitas: com memória. Ninguém quer servir o açúcar de novo a cada tick.

A biblioteca [BehaviorTree.CPP](https://www.behaviortree.dev/), que o Nav2 usa, tem as duas: `ReactiveSequence` recomeça do início, e `Sequence` lembra. Trocar uma pela outra é o defeito mais comum em árvore, e o robô parece funcionar até o dia em que o copo cai.

## Uma árvore em trinta linhas

```python
SIM, NAO, FAZENDO = "sim", "não", "fazendo"

def sequencia(*filhos, memoria=False):
    parou = 0
    def tick():
        nonlocal parou
        for i in range(parou if memoria else 0, len(filhos)):
            r = filhos[i]()
            if r != SIM:
                parou = i if r == FAZENDO else 0
                return r
        parou = 0
        return SIM
    return tick

def alternativa(*filhos):
    def tick():
        for f in filhos:
            r = f()
            if r != NAO:
                return r
        return NAO
    return tick

def garcom(memoria):
    m = {"copo": False, "lugar": 0, "entregas": 0, "vento": 0}      # cozinha em 0, sala em 4

    def ir(destino):
        def tick():
            if m["lugar"] == destino:
                return SIM
            m["lugar"] += 1 if destino > m["lugar"] else -1
            return FAZENDO
        return tick

    def pegar():
        m["copo"] = True
        return SIM

    def entregar():
        m["entregas" if m["copo"] else "vento"] += 1
        m["copo"] = False
        return SIM

    ter_copo = alternativa(lambda: SIM if m["copo"] else NAO, sequencia(ir(0), pegar))
    return m, sequencia(ter_copo, ir(4), entregar, memoria=memoria)

for memoria in (False, True):
    m, raiz = garcom(memoria)
    onde = []
    for t in range(40):
        if t == 2:
            m["copo"] = False                                       # caiu no caminho
        fim = raiz()
        onde.append(m["lugar"])
        if fim == SIM:
            break
    print(f"{'com memória' if memoria else 'reativa':12} passou por {onde}")
    print(f"{'':12} copos entregues: {m['entregas']}   entregas de vento: {m['vento']}")
```

```text
reativa      passou por [1, 2, 1, 0, 1, 2, 3, 4, 4]
             copos entregues: 1   entregas de vento: 0
com memória  passou por [1, 2, 3, 4, 4]
             copos entregues: 0   entregas de vento: 1
```

Uma árvore é só isso: funções que chamam funções e devolvem uma de três palavras. O programa de verdade ganha nomes, log e um editor gráfico. A lógica é essa.

## Tentar de novo, mas não para sempre

A garra erra 30% das vezes. Um nó pequeno em cima da folha, **tentar até 3 vezes**, muda o robô:

$$
P(\text{falhar as três})=0{,}3^3=0{,}027
$$

De 70% para 97,3%, sem mexer na garra. É a [probabilidade](/matematica/probabilidade/) trabalhando de graça. Ou quase de graça:

```python
import random

random.seed(3)
def servico(tentativas, teimoso=0.0):
    """Um serviço. Em uma fração 'teimoso' dos casos o copo é liso, e a garra erra sempre."""
    liso = random.random() < teimoso
    for n in range(1, tentativas + 1):
        if not liso and random.random() < 0.7:
            return True, n
    return False, tentativas

for teimoso in (0.0, 0.1):
    print(f"copos lisos: {teimoso:.0%}")
    for tentativas in (1, 2, 3, 10):
        r = [servico(tentativas, teimoso) for _ in range(100_000)]
        deu = sum(ok for ok, _ in r) / len(r)
        print(f"  até {tentativas:2} vezes: {100 * deu:5.1f}% dá certo, {sum(n for _, n in r) / len(r):.2f} tentativas em média")
```

```text
copos lisos: 0%
  até  1 vezes:  69.9% dá certo, 1.00 tentativas em média
  até  2 vezes:  90.9% dá certo, 1.30 tentativas em média
  até  3 vezes:  97.2% dá certo, 1.39 tentativas em média
  até 10 vezes: 100.0% dá certo, 1.43 tentativas em média
copos lisos: 10%
  até  1 vezes:  63.1% dá certo, 1.00 tentativas em média
  até  2 vezes:  81.9% dá certo, 1.37 tentativas em média
  até  3 vezes:  87.6% dá certo, 1.55 tentativas em média
  até 10 vezes:  90.0% dá certo, 2.28 tentativas em média
```

A segunda parte é a que interessa. Se um em cada dez copos é liso, **nenhuma** quantidade de tentativas passa de 90%. Repetir só conserta azar. Quando a causa não muda, é preciso fazer **outra coisa**: mudar o ângulo da garra, trocar de copo, pedir ajuda. É para isso que existe a alternativa.

## A árvore que você já usou

Quando você mandou o robô para a cozinha com o [Nav2](/robo-real/nav2/), quem decidia era uma árvore. A que vem de fábrica no Jazzy faz mais ou menos isto:

```mermaid
flowchart TD
  R["Tentar, com até 6 recuperações"] --> N["Navegar"]
  R --> C["Recuperar"]
  N --> P["Calcular o caminho, 1 vez por segundo"]
  N --> S["Seguir o caminho"]
  C --> C1["Limpar os mapas de custo"]
  C --> C2["Girar 90°"]
  C --> C3["Esperar 5 s"]
  C --> C4["Dar ré de 30 cm"]
```

As quatro recuperações fazem **rodízio**: a cada fracasso, é a vez da próxima. Se aparecer um destino novo no meio, ele larga a recuperação. Agora você sabe por que o robô às vezes para, dá uma voltinha e tenta de novo. Não é defeito: é um galho.

A árvore fica em um arquivo XML, fora do programa. Dá para trocar o comportamento sem compilar. O nosso garçom, escrito para a BehaviorTree.CPP, ficaria assim:

```xml
<root BTCPP_format="4">
  <BehaviorTree ID="Garcom">
    <ReactiveFallback>
      <ReactiveSequence>
        <BateriaBaixa/>
        <IrCarregar/>
      </ReactiveSequence>
      <ReactiveSequence>
        <Fallback>
          <TenhoOCopo/>
          <Sequence>
            <IrPara lugar="cozinha"/>
            <RetryUntilSuccessful num_attempts="3">
              <Pegar/>
            </RetryUntilSuccessful>
          </Sequence>
        </Fallback>
        <Sequence>
          <IrPara lugar="sala"/>
          <Entregar/>
        </Sequence>
      </ReactiveSequence>
      <PedirAjuda/>
    </ReactiveFallback>
  </BehaviorTree>
</root>
```

Os nós com nome em português são seus: cada um é uma classe em C++. Este arquivo mostra a forma; eu não o rodei em um robô.

## Qual das duas?

| Situação | Melhor |
|---|---|
| ligado, parado, falha na placa | máquina de estados |
| poucos modos, com regras rígidas de troca | máquina de estados |
| muitos "se não der, tente" | árvore |
| prioridades que interrompem o resto | árvore |
| várias pessoas mexendo e reaproveitando pedaços | árvore |

E elas convivem. É comum a placa ter uma máquina de quatro estados cuidando da segurança, e o computador ter uma árvore cuidando da missão.

## Onde isso falha

- **Folha que não solta.** Se "ir à sala" só responde quando chega, a árvore fica surda no caminho. Ação longa responde **fazendo** na hora.
- **Folha abandonada.** A bateria interrompeu o caminho. Alguém precisa mandar as rodas pararem. Toda ação longa precisa saber ser **interrompida**.
- **Pisca-pisca.** A árvore não cura o robô indeciso. "Bateria baixa?" ainda precisa de [histerese](/robo-real/maquina-de-estados/).
- **Condição cara.** Tudo é perguntado de novo a cada tick. Se "vejo o copo?" roda uma rede neural, guarde a última resposta e a idade dela.
- **Sucesso de mentira.** "Pegar" diz sim porque a garra fechou. Fechou em quê? Confira com um sensor.

## Treino rápido

**1.** Uma sequência tem filhos que respondem sim, não, sim. O que ela responde, e quantos foram consultados?

<details>

<summary>Resposta 1</summary>

Não. Dois foram consultados.

</details>

**2.** E uma alternativa com não, fazendo, sim?

<details>

<summary>Resposta 2</summary>

Fazendo. O terceiro nem é consultado.

</details>

**3.** Uma ação acerta 60% das vezes. Quanto dá com até 3 tentativas?

<details>

<summary>Resposta 3</summary>

$1-0{,}4^3=0{,}936$: 93,6%.

</details>

**4.** "Há gente na frente?" deve ficar em uma sequência reativa ou com memória?

<details>

<summary>Resposta 4</summary>

Reativa. A resposta muda a qualquer momento.

</details>

**5.** Por que "bateria baixa" vem antes do serviço na árvore?

<details>

<summary>Resposta 5</summary>

Porque a ordem é a prioridade. O primeiro galho pode interromper os que vêm depois.

</details>

## Exercícios

**1.** Desenhe a árvore: abrir a gaveta. Se já estiver aberta, ótimo. Se não, puxar até 2 vezes. Se não abrir, avisar.

<details>

<summary>Resposta 1</summary>

? ( *aberta?*, *tentar 2 vezes (puxar)*, *avisar* ). Uma alternativa com três filhos.

</details>

**2.** No programa, troque a queda do copo de `t == 2` para `t == 0`. O que muda?

<details>

<summary>Resposta 2</summary>

Nada cai: no início ele ainda não tem o copo. As duas árvores entregam direito.

</details>

**3.** Cada tentativa da garra leva 4 s, e chamar uma pessoa leva 60 s. A garra acerta 70%, sem copos lisos. Compare o tempo médio com 1 e com 3 tentativas.

<details>

<summary>Resposta 3</summary>

Com 1: $4+0{,}3\times60=22$ s. Com 3: as tentativas médias são $1+0{,}3+0{,}09=1{,}39$, e o tempo é $1{,}39\times4+0{,}027\times60=7{,}2$ s.

</details>

**4.** O robô precisa parar se alguém chegar perto, em qualquer momento da missão. Onde entra esse galho?

<details>

<summary>Resposta 4</summary>

Primeiro filho da raiz, antes da bateria: *gente perto?* → *parar*. Uma folha, um lugar. Na máquina de estados seria uma seta por estado. E a parada de emergência de verdade continua sendo por fio.

</details>

**Próximo:** [9.7 · Motores, transmissões e baterias](/robo-real/motores-e-baterias/)
