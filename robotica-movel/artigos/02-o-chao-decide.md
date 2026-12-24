# Robótica Móvel do Zero 02: quando o chão decide o movimento

No episódio anterior, usamos **v = r·ω** para transformar o giro da roda em avanço. Essa conta assume que o pneu rola sem escorregar. Desta vez, aplicamos o mesmo torque ao mesmo robô em dois pisos. No piso liso, as rodas giraram mais rápido e o carrinho avançou **3,00 cm**. No piso aderente, avançou **25,67 cm**.

## 1. Antes de abrir o simulador: desenhe as forças

Imagine o carrinho de lado. A força da gravidade, **P = m·g**, aponta para baixo e passa pelo centro de massa. O chão empurra para cima nos contatos: são as **forças normais**. Em piso plano e sem aceleração vertical, a soma delas é igual ao peso. As rodas motrizes só recebem uma parte desse apoio; o rodízio dianteiro sustenta o resto.

O motor aplica **torque** na roda. Na arrancada, o pneu tenta empurrar o piso para trás, e o piso empurra o pneu para a frente. Essa força do chão no pneu é a tração. Em piso muito liso, o pneu pode girar mais sem empurrar o chassi na mesma proporção. A inércia da roda também entra na conta: parte do torque acelera a própria roda. Por isso, dividir torque por raio só dá uma força *equivalente*; não mede a força de contato.

![Vista lateral do robô com peso, forças normais e tração; exemplo com limites de 6 N e 3 N](assets/ep02-corpo-livre-e-aderencia.png)

## 2. A conta à mão: os mesmos 4 N, dois pisos

Em reta, o modelo de atrito estático limita a força tangencial de cada contato a **|F| ≤ μₛ·N**. Com o mesmo coeficiente nas duas rodas, podemos somar os limites. Para este exemplo, imagine duas rodas com cargas iguais sustentando, juntas, **12 N** e uma demanda de tração de **4 N**, igualmente dividida:

| Piso | Coeficiente μₛ | Limite combinado | O pedido de 4 N cabe? |
| --- | ---: | ---: | --- |
| Mais aderente | 0,50 | 0,50 × 12 = 6 N | Sim |
| Mais liso | 0,25 | 0,25 × 12 = 3 N | Não |

O limite não diz quanta força o pneu está fazendo: no primeiro piso, ele só precisa transmitir os 4 N pedidos. O modelo estático também não prevê a velocidade depois que escorrega. Se as rodas tiverem cargas diferentes ou o robô estiver em curva, é preciso verificar os contatos separadamente, incluindo a força lateral.

## 3. Como saber se a roda está patinando?

Compare **dois sensores independentes**, e não dois números obtidos da mesma leitura:

1. **Quanto a roda gira:** meça a variação do ângulo e calcule `r·Δθ/Δt`, a velocidade na sua borda.
2. **Quanto ela avança:** use duas poses mundiais consecutivas para medir o avanço do **centro da mesma roda**, projetado na direção longitudinal do chassi. No simulador, as poses vêm do próprio mundo; no robô, uma câmera ou outra referência independente pode ajudar.

Em reta e com rolamento ideal, os dois valores coincidem. Compare por roda: em curva, as rodas interna e externa percorrem distâncias diferentes. Um pequeno resíduo não basta para declarar patinagem; em hardware, ruído, raio efetivo e sincronização de sensores também importam.

![Animação didática: duas rodas na mesma velocidade, uma rola e outra gira bem mais do que avança](assets/ep02-rolamento-e-patinagem.gif)

## 4. Seu braço mudou de posição? Refaça a conta dos apoios

Agora, um exemplo estático separado: peso de **30 N**, dois apoios separados por **0,60 m**. Tome momentos em torno do apoio traseiro. O peso tem braço de alavanca `x_CM`; a normal dianteira tem braço de `0,60 m`. A reação traseira passa pelo pivô e não contribui para o torque nessa conta.

```text
N_frente × 0,60 = 30 × x_CM
N_trás = 30 − N_frente

x_CM = 0,20 m  →  N_frente = 10 N  |  N_trás = 20 N
x_CM = 0,40 m  →  N_frente = 20 N  |  N_trás = 10 N
```

Se apenas a traseira traciona e μₛ = 0,50, seu limite cai de **10 N para 5 N**. A matriz de pose que vimos antes ajuda a localizar o braço; com as massas dos elos, encontramos o centro de massa total. O balanço de forças e torques então explica quanto apoio sobra nas rodas motrizes. Uma arrancada também pode transferir carga, algo que esta conta estática não modela.

## 5. Laboratório: o que o MuJoCo mediu

Usamos o mesmo chassi diferencial com rodízio, sem braço. Esperamos **0,5 s** para assentar a base e aplicamos **0,10 N·m por roda por 1 s**. Mudamos somente o atrito tangencial dos pares pneu–piso; os contatos do rodízio ficaram iguais. As velocidades abaixo são médias de **0,20 a 1,00 s**; a distância é o deslocamento ao fim de **1 s**. A guinada ficou abaixo de **1°** nos dois ensaios.

| Piso no simulador | Avanço | Borda da roda | Centro da roda | Diferença absoluta média |
| --- | ---: | ---: | ---: | ---: |
| Aderente (μ = 0,80) | 25,67 cm | 0,3160 m/s | 0,2960 m/s | 0,0200 m/s |
| Liso (μ = 0,05) | 3,00 cm | 0,6413 m/s | 0,0330 m/s | 0,6083 m/s |

As duas rodas deram o mesmo resultado na precisão mostrada. No piso liso, a velocidade periférica da roda quase dobrou, mas o robô percorreu cerca de **8,6 vezes menos distância**. O ensaio com MuJoCo **4.1.0 e 4.2.0** reproduziu os números na precisão mostrada. Os coeficientes acima pertencem ao ensaio simulado e não são os valores do exemplo de 12 N, nem medições de pneus reais.

![Velocidade medida na borda e no centro da roda em cada piso no MuJoCo](assets/ep02-mujoco-medicoes.png)

**Gazebo Harmonic:** um [laboratório separado](../02-patinagem-gazebo/) repete a ideia em outro motor de física. O robô avançou 58,52 cm no piso aderente e 27,39 cm no liso. No liso, a borda da roda ia a 0,85 m/s e o chassi a 0,30 m/s. A conclusão é a mesma, mas os números não se comparam com a tabela: a inércia do motor, os coeficientes e a janela de medição são outros.

## 6. Do papel ao código

A parte da conta à mão pode ser escrita assim em Python:

```python
normal_motrizes_n = 12.0
pedido_n = 4.0
for mu in (0.50, 0.25):
    limite_n = mu * normal_motrizes_n
    print(limite_n, pedido_n <= limite_n)
# 6.0 True
# 3.0 False
```

- [Laboratório 02: instruções, CSV e como reproduzir](../02-aderencia-patinagem/).
- [Python, C, C++, Rust e Go: carga, limite de aderência e verificação dos casos](../mecanica-controle/).
- [Ensaio MuJoCo de patinagem](../simuladores/mujoco_patinagem.py) e [documentação oficial do contato no MuJoCo](https://mujoco.readthedocs.io/en/stable/modeling.html#contact-parameters).

**Conclusão:** a rotação do encoder pode crescer enquanto o avanço cai. Se a odometria usar só as rodas no piso liso, vai imaginar um deslocamento que não aconteceu. Para detectar a diferença, precisamos medir o chassi também. No episódio seguinte, esses sinais entram no modelo em espaço de estados e no controle do torque.

[Roteiro da série](../README.md)
