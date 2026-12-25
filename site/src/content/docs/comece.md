---
title: "Comece aqui"
description: "Uma roda tem 10 cm de raio. Dê uma volta nela. Quanto o robô andou?"
---

Uma roda tem 10 cm de raio. Dê uma volta nela. Quanto o robô andou?

Se o pneu rolar sem escorregar, cada pedacinho da borda toca o chão uma vez. Então o robô anda o comprimento da borda:

![Raio da roda e avanço sobre o chão](/midia/roda.png)

$$
s=r\theta=0{,}10\cdot 2\pi\approx 0{,}628\ \mathrm{m}
$$

[Assista à primeira experiência · 24 segundos](/midia/volta.mp4)

Agora levante a roda do chão e gire o motor de novo. O sensor da roda jura que andamos mais 63 cm. O robô não saiu do lugar.

Pronto, esse é o livro inteiro em uma experiência: tem uma conta, tem um sensor que mente com convicção e tem a gente tentando descobrir onde o robô está de verdade.

## Aonde a gente vai chegar?

No R180, um robô de duas rodas com pernas que, sem controle, cai em uma fração de segundo. A gente vai entender por que ele cai, segurar o robô em pé com controle clássico, melhorar com LQR e MPC, e depois treinar uma rede neural para o mesmo trabalho. No fim vem a pergunta que interessa: ela ficou melhor que os outros?

O R180 vive no simulador. Nada dele foi testado em hardware, e o livro avisa sempre que isso muda a conclusão.

## Preciso saber matemática?

Não antes de começar. Se você programa um pouco em Python e não vê uma derivada desde a escola, comece na Parte 1. Álgebra, cálculo, física, álgebra linear e probabilidade são ensinados aqui, com conta feita à mão antes do código.

## O mapa

| Parte | A pergunta que ela responde |
| --- | --- |
| [1 · Matemática do zero](/matematica/) | Que contas descrevem um robô se mexendo? |
| [2 · Física do movimento](/fisica/) | Por que ele acelera, escorrega e para? |
| [3 · Robôs móveis](/robos-moveis/) | Girei as rodas. Onde fui parar? |
| [4 · Braços, pernas e dinâmica](/bracos/) | Que torque leva a ponta do braço até ali? |
| [5 · Controle](/controle/) | Como fazer o robô obedecer sem oscilar? |
| [6 · Sensores e estimação](/estimacao/) | Em qual sensor eu acredito, e quanto? |
| [7 · R180](/r180/) | Como juntar tudo em um robô que quer cair? |
| [8 · Aprendizagem por reforço](/rl/) | E se o robô aprender sozinho? |
| [9 · Do modelo ao robô real](/robo-real/) | Funcionou na simulação. E agora? |
| [10 · Projetos](/projetos/) | Consigo montar um do começo ao fim? |
| [11 · Visão e manipulação](/visao/) | Como o robô acha um objeto e pega? |

Depois disso, siga o que der vontade: [pernas e corpo inteiro](/pernas-avancado/), [drones e aviões](/voo/) ou [aprofundamentos](/aprofundamentos/). Nenhuma dessas trilhas é obrigatória.

## Por onde eu começo?

* **Esqueci a matemática.** [1.1 · Números, unidades e álgebra](/matematica/numeros-e-algebra/), e siga em ordem.
* **Sei cálculo, mas a física enferrujou.** [2.1 · Massa, força e as leis de Newton](/fisica/leis-de-newton/).
* **Quero controle.** [5.1 · O que é uma malha de controle](/controle/malha-de-controle/). Se travar nas equações diferenciais, volte à Parte 2.
* **Vim pelo Reinforcement Learning.** [8.1 · Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/). Antes, dê uma olhada em probabilidade, na Parte 1.
* **Só quero ver o robô.** [7.2 · Conheça o R180](/r180/conheca-o-r180/). Pode espiar, a gente não conta para ninguém.

Antes do primeiro código, passe em [Z1 · Preparar o ambiente](/apendices/ambiente/).

## Quero ver robô andando logo

A Parte 1 é comprida. Ninguém precisa dela inteira para ligar o primeiro robô. Pegue um destes atalhos e volte para buscar o resto quando fizer falta:

| Quero… | Siga por aqui |
| --- | --- |
| **Um robô andando**, em 7 capítulos | [1.2 · Funções](/matematica/funcoes-e-graficos/) → [1.3 · Ângulos](/matematica/triangulos-e-angulos/) → [1.4 · Vetores](/matematica/vetores/) → [1.5 · Matrizes](/matematica/matrizes/) → [3.1 · Referenciais](/robos-moveis/referenciais-no-plano/) → [3.2 · Base diferencial](/robos-moveis/base-diferencial/) → [3.3 · Odometria](/robos-moveis/odometria/) |
| **Um robô que obedece**, mais 11 | [1.7 · Derivadas](/matematica/derivadas/) → [1.8 · Regras de derivação](/matematica/regras-de-derivacao/) → [1.9 · Exponencial](/matematica/exponencial-e-taylor/) → [1.10 · Integrais](/matematica/integrais/) → [2.1 · Newton](/fisica/leis-de-newton/) → [2.2 · Atrito e mola](/fisica/rampa-atrito-e-mola/) → [2.7 · Movimento](/fisica/equacoes-diferenciais/) → [2.8 · Simulação](/fisica/simulacao-numerica/) → [5.1 · Malha](/controle/malha-de-controle/) → [5.2 · PID](/controle/pid/) → [5.4 · Seguir uma curva](/controle/seguir-uma-curva/) |
| **Um robô que aprende**, mais 11 | [1.11 · Várias variáveis](/matematica/varias-variaveis/) → [1.12 · Autovalores](/matematica/autovalores-e-svd/) → [1.14 · Probabilidade](/matematica/probabilidade/) → [2.9 · Estado](/fisica/estado/) → [5.9 · Polos](/controle/espaco-de-estados/) → [5.10 · LQR](/controle/lqr/) → [8.1 · Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/) → [8.2 · MDP](/rl/mdp-e-retorno/) → [8.3 · Bellman](/rl/bellman/) → [8.4 · Q-learning](/rl/q-learning/) → [8.5 · Redes neurais](/rl/redes-neurais/) |

Se a álgebra enferrujou, passe antes em [1.1 · Números, unidades e álgebra](/matematica/numeros-e-algebra/). O atalho pula demonstrações, e às vezes você vai topar com um símbolo desconhecido. O "Antes de começar" de cada capítulo diz de onde ele veio. Para o R180 inteiro, aí sim, faça o caminho completo.

## Como estudar sem se enganar

1. **Chute antes de rodar.** Escreva o que você acha que vai acontecer. Errar o chute ensina mais do que olhar o gráfico pronto.
2. **Faça a conta pequena à mão.** Se o caso com dois números não fecha, o caso com mil também não vai fechar.
3. **Rode, quebre e rode de novo.** Mude um parâmetro por vez. Dobre o ganho. Tire o amortecedor.
4. **Compare com o chute.** Não bateu? Confira unidade, sinal e referencial, nessa ordem.
5. **Faça os exercícios antes de abrir a resposta.** Ela fica recolhida justamente para você não ler sem querer.

Vá no seu ritmo. Um capítulo curto pode render uma noite, e um projeto pode render um fim de semana.

## Como saber se entendi mesmo?

| Se você já consegue… | Então tente… |
| --- | --- |
| Derivar uma equação | Conferir unidades, sinal e um caso limite à mão |
| Simular o movimento | Repetir com passo menor e comparar com uma solução conhecida |
| Controlar o robô ideal | Explicar o que muda com atraso, saturação e sensor quebrado |
| Ajustar parâmetros | Prever um ensaio que você não usou no ajuste |
| Treinar uma política | Testar com várias sementes e comparar com um controlador clássico |

Para defender um modelo, mostre a hipótese, o desenho, a equação, a simulação e um teste que poderia provar que você está errado. Esse último é o que quase todo mundo esquece.

## Do código para a física

Se você programa, já tem meio caminho andado:

| Na física | No código | O bug clássico |
| --- | --- | --- |
| Estado | vetor `x` com a situação atual | trocar posição por velocidade |
| Entrada | comando `u` do atuador | usar o valor pedido, e não o que saiu depois da saturação |
| Dinâmica | função `f(t, x, u)` que devolve taxas | multiplicar pelo passo de tempo duas vezes |
| Integrador | rotina que atualiza o estado | comparar instantes diferentes |
| Sensor | função `h(x, u)` que devolve medidas | tratar variável interna como se fosse medida |
| Jacobiano | matriz de derivadas locais | trocar colunas ou calcular na postura errada |

Metros, segundos, quilogramas e radianos, sempre. Os símbolos estão em [Z2 · Símbolos, unidades e convenções](/apendices/simbolos/).

Filmes, cadernos e pacotes de código ficam no [mapa do curso e downloads](/mapa/).

Bora: [1.1 · Números, unidades e álgebra](/matematica/numeros-e-algebra/)
