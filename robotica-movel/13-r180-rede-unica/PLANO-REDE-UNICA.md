# O caminho até a melhor rede única

Este documento diz onde estamos, o que deu errado, o que falta e como saber se deu certo. Os números vêm dos cadernos 18 a 27 e de um teste novo, na seção 4. **Tudo é simulação: nada foi testado no robô.**

Os caminhos `sim/` e os arquivos `.json` citados aqui ficam em [`robotica-movel/r180`](../r180/README.md).

**A meta:** uma rede só, com PPO no treino, que não perca do melhor clássico em nada e ganhe em alguma coisa.

## 1 · Onde estamos

**A meta ainda não foi cumprida. Falta um item de catorze, e ele é pequeno.** A melhor rede é `../r180/politicas/corpo_imu_pernas_1.zip`, do [caderno 26](26-segurar-as-pernas.ipynb).

| Contra o LQR ajustado | Quedas | Posição |
|---|---|---|
| Lombada, degrau, meia rampa | **ganha** | **ganha** |
| Empurrão lateral, plano, robô 50% além da faixa | empata | **ganha** |
| Rampa de 15° | empata | **perde** por 0,6 ± 0,6 mm, em 1.800 robôs |

O MPC é mais preciso que ela em algumas cenas, mas cai mais em todas.

### O PPO fez só uma parte do trabalho

```mermaid
flowchart LR
  A["Imitação<br/>caderno 22"] --> B["Imitação, com as<br/>cenas perdidas<br/>caderno 23"]
  B --> C["PPO, 500 mil decisões<br/>caderno 23"]
  C --> D["Aula do torque<br/>caderno 25"]
  D --> E["Aula das pernas<br/>caderno 26"]
```

A rede aprendeu quase tudo **imitando** um professor, um MPC que conhece o robô sorteado. O PPO entrou em uma etapa e trocou precisão por menos quedas. Isso ajudou, mas só em uma de três sementes. As quatro etapas de imitação foram repetidas em três sementes e funcionaram em todas.

Dizer "treinada com PPO" sem essa explicação seria enganoso.

## 2 · As dificuldades

### Resolvidas

| Dificuldade | Como apareceu | O que resolveu | Caderno |
|---|---|---|---|
| O ruído do PPO sacudia as pernas | a rede nunca descobria para que elas servem | suavizar em 0,1 s o pedido ao servo | [18](18-rede-unica.ipynb) |
| Parava longe do ponto | 48 a 57 mm, contra 32 do LQR | soma do erro na entrada **e** um professor que a usa | [21](21-memoria-curriculo-professor.ipynb) |
| O PPO estragava a rede já treinada | de 28 a 30 mm para 45 a 47 | treinar o crítico primeiro, passos menores, guardar versões | [21](21-memoria-curriculo-professor.ipynb) |
| Caía no empurrão lateral | a roda patina e o encoder mente | acelerômetro da IMU junto com as rodas | [22](22-imu-e-professor.ipynb) |
| Corpo torto para o lado | o professor respondia "a ação anterior mais um pouquinho" | ensinar o ângulo final, não o próximo passo | [22](22-imu-e-professor.ipynb) |
| Errava as cenas raras | o erro médio de imitação não as mostra | repetir as cenas perdidas | [23](23-rampa-e-lombada.ipynb) |
| Tombava no empurrão forte | 78 quedas em 600, contra 40 do LQR | trocar um comando por vez, achar o culpado e corrigir só ele | [25](25-empurrao-lateral.ipynb), [26](26-segurar-as-pernas.ipynb) |

### Abertas

**1. O PPO não é confiável.** Partindo de uma rede boa, ele só passou da nota inicial em **2 de 6 treinos**: uma semente no caderno 23 e uma no 24. No 24, encarecer a queda de 50 para 1000, usar quatro vezes mais dados por atualização e tirar as cenas impossíveis não resolveu. A causa **não é conhecida**. As suspeitas estão na etapa 4.

**2. Precisão e segurança brigam na rampa.** Quem corrige a posição com força cai mais. A rede do [caderno 27](27-parar-na-rampa.ipynb) para 3,4 mm mais perto que o LQR, mas caiu 198 vezes em 1.800, contra 172 dele.

**3. Correções vazam.** A aula do caderno 27 só mudava o comando com o robô parado, e a rede piorou **andando**. O que derruba são instantes raros antes da queda, que o erro médio esconde.

**4. Todas as sementes recentes são parentes.** As redes dos cadernos 25 a 27 descendem de uma só, `corpo_imu_ppo_1`. Elas provam que as aulas se repetem, e não que o caminho inteiro se repete.

**5. O robô do simulador é um palpite.** Motor, atraso, atrito e IMU são estimativas. A seção 4 mostra que isso pesa muito mais que 0,6 mm.

### Erros de método, para não repetir

- **Poucos robôs.** Com 50, a rede parecia perder na lombada. Com 300, empatava. Com 600, uma rede passou na prova. Com 1.800, ela caía mais.
- **Validação sem uma das cenas da prova.** Foi assim que a fraqueza no empurrão passou despercebida.
- **Tamanho sorteado.** Metade das cenas era fácil, e todos pareciam iguais. Hoje a prova usa o tamanho máximo.
- **Adversário fraco.** O LQR precisa receber os mesmos sensores e o mesmo cuidado no ajuste.

## 3 · O que já foi tentado e não ajudou

| Tentativa | Resultado |
|---|---|
| memória e currículo, com PPO do zero | mais resistente, e menos precisa: 67 a 72 mm |
| enxergar mais futuro, $\gamma$ de 0,995 e 0,998 | 57 a 65 mm, pior |
| rede com 64 neurônios por camada | 51 a 65 mm, sem ganho |
| crítico que conhece o robô e o terreno | sem ganho consistente, em duas tentativas |
| professor mais suave, ou que conhece a inclinação | não compensou, em seis versões |
| PPO somado ao LQR | empate com o LQR sozinho |
| professor corrigindo a rampa também andando | mais quedas |
| duas versões da aula `limpo` | as quedas a mais diminuíram, sem sumir |

Uma rede com 256 neurônios por camada melhorou um pouco, de 43 a 47 mm, e é a usada desde o caderno 22. Várias dessas comparações tiveram só duas sementes: elas orientam, não provam.

## 4 · O que o treino ainda não simula

Peguei a melhor rede e o LQR, sem treinar de novo, e acrescentei **um defeito por vez**. São 100 robôs de validação por célula. Os tamanhos são hipóteses, não medidas.

| Quedas em 100 | LQR, plano | Rede, plano | LQR, rampa 15° | Rede, rampa 15° |
|---|---:|---:|---:|---:|
| faixa normal, atraso de até 12 ms | 0 | 0 | 10 | 10 |
| encoder com 617 contagens por volta | 0 | 0 | 10 | 10 |
| uma roda 10% mais forte, a outra 10% mais fraca | 0 | 0 | 11 | 14 |
| atraso de 20 ms | **7** | 1 | **27** | **21** |
| atraso de 28 ms | **47** | **32** | **74** | **81** |
| atrito seco de 2 mN·m por roda | 0 | 0 | **42** | **19** |
| atrito seco de 5 mN·m por roda | 4 | 0 | **93** | **72** |
| tensão no lugar de torque, sem compensar a velocidade | **100** | **83** | **100** | **98** |

Em negrito, a diferença clara contra a primeira linha (p < 0,05). Para repetir: `python -m sim.imu_gaps`, uns 3 minutos.

> **Correção:** as linhas de atrito seco, aqui e na tabela do motor por tensão, usaram o ajuste padrão do MuJoCo. Com ele, a roda gira devagar mesmo com torque menor que o atrito, então o efeito real deve ser maior que o da tabela. `sim/real_env.py` já usa o ajuste certo.

**O que isso muda:**

1. **O comando do motor vem primeiro.** A ponte H aplica tensão, e o treino supõe torque. A força do motor cai quando a roda gira. Sem compensar isso no firmware, nenhum dos dois controles serve. A conta já existe em `sim/motor.py`.
2. **O atraso precisa ser medido.** A faixa normal vai até 12 ms, e só alguns robôs do treino chegam a 20 ms. Com 28 ms, o robô cai até no plano.
3. **O atrito seco nem existe no treino.** O simulador só tem o viscoso, que some com a roda parada. O redutor real também resiste parado.
4. **Encoder e rodas um pouco diferentes podem esperar.**

### O motor por tensão, com a compensação do firmware

O firmware pode somar ao pedido a força que o motor perde ao girar. Testei essa conta em `sim/drive.py`, com os mesmos 100 robôs e as constantes de catálogo do motor:

| Quedas em 100 | LQR, plano | Rede, plano | LQR, rampa 15° | Rede, rampa 15° |
|---|---:|---:|---:|---:|
| torque perfeito, como no treino | 0 | 0 | 10 | 10 |
| compensação ideal | 0 | 0 | 12 | 12 |
| velocidade pelo encoder, sem filtro | 0 | 0 | 11 | 13 |
| encoder com filtro de 10 ms | 0 | 0 | **20** | **18** |
| compensação atrasada junto com o comando | 0 | 0 | **19** | **16** |
| bateria fraca, sem o firmware saber | 1 | 0 | **30** | 15 |
| atrito seco de 2 mN·m por roda | 0 | 0 | **47** | **20** |
| o mesmo atrito, compensado | 0 | 0 | **33** | 9 |

As três últimas linhas usam o encoder sem filtro. Para repetir: `python -m sim.drive`, uns 5 minutos.

**O que o firmware precisa fazer:**

1. **Compensar a velocidade da roda.** Com o encoder, isso basta para voltar ao nível do treino.
2. **Não filtrar essa velocidade.** O encoder dá saltos de 2,5 rad/s, mas o atraso do filtro derruba mais que os saltos.
3. **Fazer a conta na hora de aplicar a tensão**, com a leitura mais nova, e não junto com a decisão do controle.
4. **Medir a tensão da bateria** e corrigir o PWM por ela.
5. **Somar o atrito seco medido.** Aqui o firmware sabia o valor exato. No robô ele será aproximado.

O LQR não foi reajustado para esses defeitos, então a vantagem da rede nas últimas linhas ainda não conta como vitória.

Faltam testar: folga do redutor, vibração na IMU, deriva do rumo e pneu macio.

## 5 · O plano

A ordem importa. Refinar a rede em um simulador errado ensina a coisa errada com mais precisão.

### Etapa 1 · Medir o robô

Quem liga o robô é você, com as rodas no ar sempre que der.

| Medida | Como | Onde entra |
|---|---|---|
| Massa de cada conjunto | balança de 0,1 g | `r180.json` |
| Centro de massa | equilibrar o corpo em um eixo, em duas posições | `r180.json` |
| **Tensão, velocidade e torque do motor** | rodas no ar: degraus de tensão e leitura do encoder. Torque parado: braço preso e balança, em pulsos curtos | `r180.json`, em `motor` |
| **Tensão da bateria** | multímetro e leitura do ESP32, cheia e quase vazia, com os motores puxando | faixa de `motor`, em `sim/rl_env.py` |
| **Atrito seco** | menor tensão que faz a roda girar, nos dois sentidos | parâmetro novo no sorteio |
| **Atraso total** | degrau de tensão e tempo até o encoder e a IMU reagirem, com o relógio do ESP32 | `delay`, em `sim/rl_env.py` |
| Ruído e desvio da IMU | 10 minutos parada, depois com os motores girando | `ACCEL_NOISE` e `ACCEL_BIAS`, em `sim/imu_env.py`; `NOISE`, em `sim/rl_env.py` |
| Servo | degrau de ângulo com o peso do robô, filmado | `etapa_b.json` |
| Atrito do pneu | inclinar o piso até o robô, travado, escorregar | `etapa_a.json` |

**Pronta quando** cada linha tiver um valor **e uma faixa**, com pelo menos cinco repetições.

### Etapa 2 · Corrigir o simulador

1. Colocar o motor comandado por tensão, com compensação, e o atrito seco no ambiente de treino. O modelo já existe em `sim/drive.py`; falta sortear os valores e treinar com ele.
2. Trocar os sorteios pelas faixas medidas, com folga.
3. Gravar o robô real com o LQR e repetir o mesmo trajeto no simulador.
4. Reajustar PID, LQR e MPC no simulador novo. Sem isso, a comparação não vale.

**Pronta quando** a gravação real couber dentro da faixa de respostas dos robôs sorteados.

### Etapa 3 · Refazer a base, com três famílias

Repetir a sequência inteira a partir de três sementes, sem escolher a melhor no meio: imitação, cenas perdidas, cenas novas e aulas do torque e das pernas. Metade dos ensaios em cenas fortes, porque a prova cobra o tamanho máximo.

**Pronta quando** as três redes ficarem de pé tanto quanto o LQR, ou mais, em todas as cenas da validação.

### O que já foi tentado no robô realista

`sim/real_env.py` sorteia atrito seco, bateria medida com erro, atraso e motores desiguais. `sim/real_train.py` ensinou esses defeitos por imitação, com três sementes. **Não ajudou.** Quedas em 80 robôs novos por cena, 560 ensaios:

| Cena | LQR reajustado | `pernas_1` | `real_0` | `real_1` | `real_2` |
|---|---:|---:|---:|---:|---:|
| rampa | 32 | 19 | 18 | 15 | 17 |
| lombada | 37 | 38 | 33 | 44 | 36 |
| degrau | 12 | 9 | 12 | 9 | 9 |
| meia rampa | 6 | 8 | 19 | 12 | 15 |
| lateral | 4 | 2 | 3 | 4 | 4 |
| plano | 2 | 0 | 1 | 1 | 1 |
| 50% além | 24 | 17 | 24 | 27 | 27 |
| **total** | 117 | **93** | 110 | 112 | 109 |

O LQR foi reajustado para este robô, `imu giro+soma 0.03 0.005 0.06`, para a comparação ser justa. A hipótese é que o professor é o limite: ele conhece os defeitos e também cai bastante. Refazer: `python -m sim.real_exam 1005600 80 "imu giro+soma 0.03 0.005 0.06" corpo_imu_pernas_1 corpo_imu_real_0`.

Depois veio o PPO com âncora, a ideia 1 da etapa 4 (`sim/real_ppo.py`): a rede paga por se afastar da inicial, e cada queda custa 200. Foram 6 milhões de decisões por semente. **Não passou no critério.** Quedas em 100 robôs novos por cena, 700 ensaios:

| Cena | LQR reajustado | `pernas_0` → PPO | `pernas_1` → PPO | `pernas_2` → PPO |
|---|---:|---:|---:|---:|
| rampa | 30 | 20 → 16 | 15 → 11 | 15 → 11 |
| lombada | 36 | 38 → 38 | 42 → 37 | 43 → 39 |
| degrau | 10 | 7 → 7 | 8 → 9 | 6 → 9 |
| meia rampa | 8 | 8 → 8 | 6 → 10 | 9 → 5 |
| lateral | 2 | 4 → 4 | 5 → 9 | 5 → 4 |
| plano | 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| 50% além | 31 | 23 → 22 | 22 → 22 | 23 → 21 |
| **total** | 117 | 100 → 95 | 98 → 98 | 101 → **89** |

- **Rampa:** quatro quedas a menos em cada semente, mas de 8 a 10 mm mais longe do ponto nos ensaios em que ninguém caiu.
- **Sementes 1 e 2:** caíram mais em alguma cena (degrau, meia rampa ou lateral).
- **A escolha enganou:** nos 60 robôs usados para escolher a versão, as três pareciam melhores (78 → 72, 82 → 62 e 81 → 69 quedas). Em robôs novos, a vantagem da semente 1 sumiu.
- **Lombada:** 30 dos 100 robôs caíram com os sete controles.

Refazer: `python -m sim.real_exam 1007000 100 "imu giro+soma 0.03 0.005 0.06" corpo_imu_pernas_1 corpo_imu_real_ppo_1`.

### Por que tantos caem na lombada: falta torque

Os 30 robôs que caíram com os sete controles tombam para a frente no começo da subida, que chega a 23°. Repeti os mesmos 30 mudando um fator por vez. Quedas em 30:

| Mudança | `pernas_1` | LQR reajustado |
|---|---:|---:|
| nenhuma | 30 | 30 |
| motor 20% mais forte | 11 | 12 |
| corpo com 0,8 da massa | 8 | 12 |
| lombada de 10 mm em vez de 12 mm | 10 | 10 |
| lombada de 8 mm | 1 | 1 |
| sem atraso | 25 | 25 |
| piso aderente | 27 | 27 |

O limite de 0,025 N·m por roda é nosso, uma hipótese conservadora do projeto, e não do motor. O Pololu 5161, do formato N20, tem 0,084 N·m teóricos parado. O fabricante aconselha no máximo 25% da corrente de rotor bloqueado como regra geral, e até 2 kgf·cm por instantes na caixa de redução.

Soma das quedas em lombada, rampa, meia rampa e 50% além, com 30 robôs por cena (1.007.000 a 1.007.029):

| Limite por roda | `pernas_1` | LQR reajustado |
|---|---:|---:|
| 0,025 N·m | 29 | 38 |
| 0,035 N·m | 26 | **14** |
| 0,050 N·m | 25 | 27 |

A rede quase não aproveita a folga porque nunca treinou com ela. **Com 0,035 o LQR passa à frente**, então mudar o limite exige treinar a rede de novo. É um teste exploratório, em robôs de validação já usados.

As tabelas acima são do limite de 0,025 N·m. O código de hoje usa o limite novo, então repetir aqueles comandos dá outros números.

### Com o motor escolhido e o limite novo

O motor do projeto passou a ser o **Pololu 5161**: 11 g, com encoder. No robô realista, cada roda agora aceita picos de **0,035 N·m**. Um modelo de aquecimento baixa o limite para 0,021 N·m, um quarto do torque travado, quando o motor trabalha demais. O tempo de aquecimento, 4 s, é uma suposição e precisa ser medido.

Refiz tudo com esse limite: o ajuste do LQR (`imu giro+soma 0.03 0.0035 0.03`), a imitação (`corpo_imu_forte_0`, `_1` e `_2`) e o PPO com âncora (`corpo_imu_forte_ppo_0`, `_1` e `_2`).

**O primeiro PPO saiu errado por culpa do código.** O ambiente de treino copiava o limite de ação do robô antigo, e a rede treinava e era medida sem os picos. Parecia que o PPO piorava tudo. O erro foi corrigido, tem um teste, e os treinos foram repetidos.

Quedas em 100 robôs novos por cena, 700 ensaios. Os três números são as sementes 0, 1 e 2:

| Cena | LQR reajustado | `pernas_1` | Antes do PPO | Depois do PPO |
|---|---:|---:|---:|---:|
| rampa | 2 | 24 | 4 / 0 / 3 | 3 / 1 / 2 |
| lombada | 12 | 46 | 14 / 19 / 13 | 13 / 12 / 14 |
| degrau | **2** | 5 | 12 / 9 / 15 | 13 / 8 / 11 |
| meia rampa | 10 | **2** | 10 / 10 / 8 | 10 / 13 / 10 |
| lateral | 7 | 11 | 7 / 14 / 8 | 9 / 10 / 11 |
| plano | 0 | 0 | 0 / 3 / 3 | 1 / 2 / 3 |
| 50% além | **22** | 30 | 33 / 33 / 35 | 31 / 34 / 30 |
| **total** | **55** | 118 | 80 / 88 / 85 | 80 / 80 / 81 |

Erro médio de posição, em mm. Antes e depois são a média das três sementes:

| Cena | LQR reajustado | `pernas_1` | Antes | Depois |
|---|---:|---:|---:|---:|
| rampa | 40,6 | **33,4** | 44,4 | 43,6 |
| lombada | 34,7 | **22,3** | 31,5 | 32,7 |
| degrau | 34,6 | **28,2** | 41,1 | 40,2 |
| meia rampa | 37,1 | **33,2** | 34,6 | 34,0 |
| lateral | 35,6 | **24,5** | 40,0 | 39,2 |
| plano | 33,4 | **21,5** | 43,4 | 40,5 |
| 50% além | 55,5 | **46,3** | 65,3 | 66,2 |

- **O PPO não passou no critério.** O total de quedas mudou em 0, -8 e -4, o que cabe no acaso. A precisão só melhorou com clareza na semente 0, em 2,0 ± 1,1 mm.
- **O LQR cai menos que as três redes**, e isso não é acaso (p < 0,01 em cada uma). O pior caso é o degrau. Na rampa e na lombada, elas empatam.
- **A escolha enganou de novo:** nos 60 robôs que escolhem a versão, o PPO parecia tirar 5, 7 e 8 quedas.
- **A `pernas_1` é a mais precisa**, mas nunca treinou com os picos e cai muito na rampa e na lombada.

Refazer: `python -m sim.real_exam 1012000 100 "imu giro+soma 0.03 0.0035 0.03" corpo_imu_pernas_1 corpo_imu_forte_0 corpo_imu_forte_ppo_0`. Os resultados de cada robô estão em `politicas/validacao_forte.json`.

### O crítico do PPO era fraco

O crítico é a parte do PPO que julga se uma situação é boa ou ruim. **A causa era o alvo do treino**: o PPO de costume ensina o crítico, em grande parte, com o palpite do próprio crítico. Se ele começa errado, quase não se corrige. O crítico novo aprende à parte, com o resultado do ensaio inteiro e as 5 últimas rodadas (`train_critic`, em `sim/real_ppo.py`). O resto do PPO não mudou.

Quanto cada um explica do resultado futuro, em 720 ensaios novos, com 2 milhões de decisões de treino (semente 0):

| Quem prevê | Quanto explica |
|---|---:|
| o crítico antigo | 15% |
| **o crítico novo** | **31%** |
| um crítico treinado à parte, com as mesmas entradas | 27% |

O crítico novo chegou ao que as entradas permitem. **Mesmo assim, as quedas não diminuíram.** Quedas em 100 robôs novos por cena, sementes 0, 1 e 2:

| Cena | LQR reajustado | Antes do PPO | PPO, crítico antigo | PPO, crítico novo |
|---|---:|---:|---:|---:|
| rampa | 4 | 5 / 6 / 9 | 5 / 4 / 7 | 8 / 6 / 8 |
| lombada | 20 | 11 / 14 / 14 | 10 / 9 / 13 | 9 / 17 / 17 |
| degrau | 8 | 11 / 15 / 19 | 9 / 12 / 12 | 7 / 14 / 15 |
| meia rampa | 11 | 13 / 11 / 11 | 13 / 8 / 9 | 11 / 12 / 9 |
| lateral | 8 | 10 / 9 / 7 | 11 / 10 / 9 | 12 / 8 / 7 |
| plano | 1 | 1 / 1 / 4 | 1 / 1 / 1 | 1 / 1 / 2 |
| 50% além | 25 | 35 / 41 / 39 | 34 / 37 / 33 | 35 / 37 / 35 |
| **total** | **77** | 86 / 97 / 103 | 83 / 81 / 84 | 83 / 95 / 93 |

Testes com as três sementes juntas, em quedas por 700 ensaios:

| Comparação | Quedas | p |
|---|---:|---:|
| crítico novo × antes do PPO | 90,3 × 95,3 | 0,24 |
| crítico novo × crítico antigo | 90,3 × 82,7 | 0,05 |
| crítico novo × LQR, nas seis cenas dentro da faixa | 54,7 × 52,0 | 0,73 |
| crítico novo × LQR, em 50% além | 35,7 × **25,0** | 0,0007 |

- **Não passou no critério.** A posição melhorou nas três sementes contra a rede inicial (4,2 ± 1,3, 1,7 ± 1,3 e 3,2 ± 1,2 mm), mas as quedas não. Contra o PPO de crítico antigo, há até um sinal de mais quedas.
- **O PPO de crítico antigo reduz um pouco as quedas.** Juntando esta validação e a anterior, são 163 × 180 quedas em 1.400 ensaios (p = 0,002). Separadas, isso não aparecia. O LQR segue à frente, com 132.
- **A diferença para o LQR está em 50% além.** Nas outras seis cenas, juntas, não há diferença clara.
- **Suspeita:** no treino, só cerca de 3% dos ensaios têm um robô tão diferente quanto os dessa cena. Nela, o atraso também parece pesar mais na rede do que no LQR, mas isso é só exploratório.

Refazer: `python -m sim.real_exam 1013000 100 "imu giro+soma 0.03 0.0035 0.03" corpo_imu_forte_0 corpo_imu_forte_ppo_0 corpo_imu_critico_0`. Os resultados de cada robô estão em `../r180/politicas/validacao_critico.json`. As redes `corpo_imu_forte_ppo_*` foram treinadas com o crítico antigo; o código de hoje treina com o novo.

### Etapa 4 · Fazer o PPO funcionar

Um teste por vez, em três sementes, partindo das redes da etapa 3. São **hipóteses**, na ordem em que eu tentaria:

| | Mudança | A suspeita por trás |
|---|---|---|
| 1 | **testada duas vezes, não passou (tabelas acima)**: punir a rede por se afastar da rede inicial, com um peso que diminui | em cinco dos seis treinos, a primeira versão avaliada já era pior que a inicial |
| 1b | **testada, não passou (tabelas acima)**: treinar melhor o crítico, sem mudar mais nada | ele explicava 15% do resultado; agora explica 31%, e as quedas não diminuíram |
| 1c | **próxima**: mais robôs muito diferentes, na imitação e no PPO | eles são cerca de 3% do treino, e é neles que a rede perde para o LQR |
| 2 | começar parte dos ensaios 0,5 a 1 s antes de uma queda gravada | quedas são raras, e o PPO vê poucas por atualização |
| 3 | um limite de quedas separado da nota, em vez de um preço fixo | com um preço só, a rede troca quedas por milímetros |
| 4 | centenas de robôs ao mesmo tempo, em GPU | hoje são 24, e a nota varia muito com o sorteio |

A 4 exige portar o ambiente, então vem por último.

**Pronta quando** o PPO melhorar a nota inicial nas **três** sementes, sem piorar quedas em nenhuma cena. Se as quatro falharem, a resposta honesta é ficar com a imitação e dizer isso.

### Etapa 5 · Prova final

- Robôs nunca usados, os mesmos para todos, com o terreno no tamanho máximo.
- **1.800 robôs** nas cenas em dúvida e 600 nas outras. Com 600, uma piora de 15% nas quedas passou despercebida.
- Rede escolhida **antes** da prova, só com a validação.
- **As três sementes** precisam passar, e não só a escolhida. É mais exigente que a regra de hoje e vale daqui para a frente.

### Etapa 6 · O robô de verdade

1. Rodar a rede no ESP32-S3 e medir o tempo. No ESP32 original já deu 2,5 ms. Ela tem 142.852 números: 571 kB em 32 bits, mais que os 512 kB de RAM interna do chip. Em 8 bits ela cai para 145 kB e anda igual no simulador (veja abaixo). A decisão tem de sair em menos de 8 ms, e esse tempo conta no atraso.
2. Robô suspenso, com os sinais conferidos um a um.
3. Preso por um cordão, só parado. Primeiro o LQR, depois a rede.
4. Andar no plano. Rampas e empurrões só depois, começando pequenos.

O LQR fica pronto para assumir, e o motor desliga se a inclinação passar do limite.

#### A rede em 8 bits

A biblioteca da Espressif para o ESP32-S3, a [ESP-DL](https://github.com/espressif/esp-dl), usa números inteiros com escala simétrica e passo em potência de 2. `sim/quantize.py` aplica essa regra à `corpo_imu_pernas_1`, **sem treinar de novo**. São 100 robôs por cena, sempre os mesmos.

| Pesos / sinais | Pesos e desvios | Quedas: plano, rampa 15°, lateral | Posição contra a original, em mm |
|---|---:|---:|---:|
| original, 32 bits | 571 kB | 0, 10, 3 | |
| 16 / 16 | 287 kB | 0, 10, 3 | 0,0 · **+0,1** · -0,1 |
| 8 / 16 | 144 kB | 0, 12, 3 | **+1,5 · +5,4 · +6,3** |
| 8 / 16, nivelada | 144 kB | 0, 10, 3 | +0,3 · **+2,6** · -0,1 |
| **8 / 16, nivelada, última camada em 16** | **145 kB** | 0, 8, 3 | **-0,3** · **+2,9** · **-0,6** |
| 8 / 8, nivelada, última camada em 16 | 145 kB | 0, 7, 3 | **+1,3 · +4,7** · +0,6 |
| 8 / 8 | 144 kB | 0, 12, 4 | **+2,4 · +7,0 · +5,3** |
| 6 / 16, nivelada | 109 kB | 0, 12, 5 | **+6,0 · +12,5 · +9,8** |
| 4 / 16, nivelada | 73 kB | **quase todos caem** | |

Em negrito nas diferenças, o intervalo de 95% não tem o zero.

Repeti a finalista em **300 robôs novos** por cena: 22 quedas contra 21 na rampa, com +0,6 ± 0,6 mm, e 25 contra 24 no empurrão lateral, com -0,7 ± 0,4 mm. Não há diferença clara nas quedas, e os 2,9 mm da rampa não se repetiram.

**O que aprendi:**

1. **De 8 bits para cima, a perda aparece na precisão, e não nas quedas.** Com 6 bits a precisão piora muito, e com 4 a rede deixa de funcionar.
2. **Os pesos da entrada precisam ser nivelados.** Poucos chegam a 3,4, e a maioria fica perto de 0,15. Multiplicar cada sinal por uma potência de 2 e dividir os pesos dele não muda a rede, e corta o erro do torque pela metade.
3. **A última camada merece 16 bits.** Ela tem só 1.028 números e é a que mais erra.
4. **Ajustar os desvios não ajudou.** O erro muda com a situação, não é constante.

#### O tempo no chip

Medido em um ESP32 WROOM-32 (ESP32-D0WD-V3, 240 MHz), com o programa de [firmware/rede_esp32](../r180/firmware/rede_esp32/). É o ESP32 original, e não o S3 do projeto. São 200 decisões por versão, sem Wi-Fi e sem mais nada rodando.

| Versão | Média | Pior caso |
|---|---:|---:|
| 32 bits, na flash | 76,5 ms | 76,7 ms |
| 8/16 bits, na flash | 21,2 ms | 21,3 ms |
| 8/16 bits, na RAM, em C comum | 6,1 ms | 6,8 ms |
| **8/16 bits, na RAM, com a instrução MAC16** | **2,5 ms** | **3,2 ms** |

- **A rede precisa ficar na RAM.** Na flash, só ler os pesos já passa dos 8 ms. A versão de 32 bits não cabe na RAM.
- **As contas batem.** O mesmo código em C, no computador, difere do Python em até 0,1% em 29.531 decisões. No chip, 8 exemplos diferem em até 0,05%.
- **Sobra RAM:** 186 kB livres, já com os pesos copiados.
- **Esse tempo é parte do atraso.** Ainda faltam somar a leitura da IMU e dos encoders e o PWM.

#### A placa no controle do simulador

O controlador inteiro já roda no ESP32, em C: ele recebe as leituras dos sensores simulados, estima a velocidade e a posição, monta as 296 entradas, roda a rede e devolve o torque e os servos. O MuJoCo faz o papel do robô. Dá para pilotar com um controle de videogame em um parque de obstáculos e ver tudo em um painel no terminal: veja [firmware](../r180/firmware/).

| Pela USB, no WROOM-32 | Tempo |
|---|---:|
| controlador inteiro | 2,5 ms |
| ida e volta com a USB | 5,7 ms |
| limite | 8 ms |

- **O C repete o Python.** As 296 entradas batem com as do treino, e o robô termina com o mesmo erro com a placa e com o C no computador.
- **O LQR e o PID também estão na placa**, com os ajustes das provas. Dá para trocar com o robô andando.
- **O simulador espera a placa.** Este teste prova as contas e o tempo delas, e não o que acontece quando uma resposta atrasa.
- **Pelo Wi-Fi funciona, mas não em tempo real.** A espera média foi de 19 ms com a rede, quase toda no caminho até o roteador e dele até a placa.

**O que falta:** medir no S3, que tem instruções vetoriais e deve ser mais rápido, e com a IMU e os encoders ligados. Também não testei a rede quantizada com os defeitos da seção 4.

Para repetir: `python -m sim.quantize` mostra o erro das ações em segundos. Com `quedas` leva uns 7 minutos e com `confirma`, uns 4. Os dois só rodam o que falta em `politicas/quantizacao*.json`.

## 6 · Regras do jogo

**O critério**, escrito em `sim/imu_exam.py` antes das provas, sempre contra o LQR:

- **Quedas:** teste do sinal nas cenas que só um dos dois perdeu. Há diferença se p < 0,05.
- **Posição:** diferença média entre os robôs que ficaram de pé com os dois. Há diferença se o intervalo de 95% não tem o zero.
- **"Melhor em tudo":** nenhuma diferença a favor do LQR e pelo menos uma a favor da rede.

**Sementes já gastas.** Repetir robôs vistos favorece quem foi ajustado neles.

| Uso | Gastas | Próxima livre |
|---|---|---|
| Prova final | 2.000.000 a 8.000.000, uma por milhão | **9.000.000** |
| Validação | 1.000.000 a 1.005.679, 1.006.000 a 1.006.059 e 1.009.000 a 1.009.059 para escolher o PPO da âncora, 1.007.000 a 1.007.099, 1.008.000 a 1.008.139, 1.010.000 a 1.010.099, 1.011.000 a 1.011.059, 1.012.000 a 1.012.099 e 1.013.000 a 1.013.099 | **1.014.000** |
| Treino, em blocos de 10 milhões | blocos até 142 | **bloco 150** |

## 7 · Repetir a rede atual

Rode em `robotica-movel/r180`. Cada linha continua da anterior. A receita usa a semente 1 e substitui os arquivos em `../r180/politicas/`.

```bash
python -m sim.imu_train 1             # caderno 22, uns 35 min com três sementes ao mesmo tempo
python -m sim.imu_train 1 reforco     # caderno 23, uns 50 min
python -m sim.imu_polish 1            # caderno 23, o PPO
python -m sim.imu_lateral 1           # caderno 25, uns 40 min
python -m sim.imu_lateral 1 pernas    # caderno 26, uns 35 min
python -m sim.imu_gaps                # seção 4 deste plano
python -m sim.drive                   # seção 4, o motor por tensão; lê o resultado do anterior
```

A teoria está no [T12](../r180/teoria/T12-ppo.ipynb) (PPO), [T15](../r180/teoria/T15-rede-unica.ipynb) (rede única), [T16](../r180/teoria/T16-memoria-e-curriculo.ipynb) (memória e currículo) e [T17](../r180/teoria/T17-professor-e-fusao.ipynb) (professor e sensores).
