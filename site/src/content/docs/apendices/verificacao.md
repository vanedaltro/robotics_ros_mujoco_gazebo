---
title: "Z3 · Caderno de verificação"
description: "Você fez a conta e deu 0,28. Está certo? Este caderno tem 88 perguntas curtas, com resposta numérica, espalhadas pelo livro inteiro. Serve para testar se você…"
---

Você fez a conta e deu 0,28. Está certo? Este caderno tem 88 perguntas curtas, com resposta numérica, espalhadas pelo livro inteiro. Serve para testar se você entendeu um capítulo e para achar o erro quando o número não bate.

## Como usar

1. Desenhe o sistema.
2. Escreva a hipótese que permite usar a equação.
3. Chute a ordem de grandeza.
4. Faça à mão. Só então olhe a última coluna.

O pacote [Verificacao-88.zip](/midia/verificacao-88.zip) confere tudo no computador. Extraia, abra um terminal na pasta e rode `python conferir.py`. Ele usa só a biblioteca padrão do Python e para se algum valor sair da tolerância. Testado com Python 3.12: os 88 casos passaram. O "caso" da primeira coluna é o nome usado dentro do programa.

Uma correção: no `conferir.py`, o comentário do caso 73 fala em "lei de arredondamento". A conta e o resultado, 0,025 rad, são da lei de **aproximação**. A de arredondamento daria 0,112 rad com a mesma razão vertical.

Unidades do SI, salvo indicação. O programa imprime ponto decimal; a tabela usa vírgula.

## O número não bateu. E agora?

- **Sinal trocado.** Desenhe os eixos e as forças. A força está no corpo certo? A rotação foi para o lado certo?
- **Errou por um fator fixo.** Confira graus e radianos, raio e diâmetro, rpm e rad/s. Compare as unidades dos dois lados antes de mexer num ganho.
- **O erro cresce com o tempo.** Corte o passo pela metade, com a mesma duração. Se continuar, procure viés, atraso ou parâmetro errado.
- **A simulação acerta e o robô não.** Alimente o modelo com o comando medido e use uma referência externa. Volte a [A simulação funcionou. E agora?](/robo-real/robo-real/)

Deu negativo? Pergunte se pode. Uma força normal negativa num piso que não gruda é aviso de que o contato já tinha acabado.

## Matemática e física

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| F1 | [1.4 · Vetores](/matematica/vetores/) | Projete (3, 4) na direção unitária (4/5, −3/5). | 0 |
| F2 | [1.7 · Derivadas: a taxa de variação](/matematica/derivadas/) | Para $x=t^2$, estime a velocidade em 3 s pela diferença central. | 6 |
| F3 | [2.1 · Massa, força e as leis de Newton](/fisica/leis-de-newton/) | Carrinho de 2 kg, forças opostas de 8 e 2 N. Aceleração? | 3 |
| F4 | [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) | Velocidade inicial igual a $F/b$, com $F=6$ e $b=2$. Velocidade depois? | 3 |
| 01 | [1.1 · Números, unidades e álgebra](/matematica/numeros-e-algebra/) | Uma volta sem deslizar, raio 0,10 m. Avanço em metros? | 0,628319 |
| 02 | [1.8 · Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/) | Derive $t^2+2t^3$ em $t=1$. | 8 |
| M1 | [1.11 · Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/) | No passo (0,2; −0,1) m do exemplo, subtraia a previsão linear da mudança real de altura. Que erro sobra? | 0,0125 |
| M2 | [X1 · Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/) | Média de $1-r^2$ no disco de raio 1, usando o Jacobiano polar. | 0,5 |
| 03 | [2.2 · Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/) | Viga em balanço com carga na ponta. Dobrou o comprimento: razão entre as flechas? | 8 |
| 04 | [2.5 · Rolamento: da roda ao chão](/fisica/rolamento/) | Disco maciço rolando numa rampa de 30°. Aceleração em m/s²? | 3,27 |
| 05 | [1.12 · Autovalores, SVD e mínimos quadrados](/matematica/autovalores-e-svd/) | Projete (1, 3) sobre (1, 1). Produto escalar do resíduo com a coluna? | 0 |
| D1 | [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) | $m=4$ e $k=4$. Amortecimento crítico? | 8 |
| D2 | [2.8 · Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/) | Euler explícito com $h\lambda=-2{,}1$. Razão entre o segundo estado e o inicial? | 1,21 |
| 06 | [2.10 · Números complexos, Laplace e função de transferência](/fisica/laplace/) | Teste a raiz mais lenta em $s^2+4s+3$. | 0 |
| 38 | [2.11 · Como modelar um sistema físico](/fisica/como-modelar/) | Entrada de 4 N, massa efetiva de 2 kg, em repouso. Aceleração inicial? | 2 |

## Robôs móveis, braços e contato

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 07 | [3.3 · Odometria e o erro que se acumula](/robos-moveis/odometria/) | Variâncias 4 e 4, covariância 3. Variância da diferença? | 2 |
| V1 | [3.5 · Direção Ackermann e modelo bicicleta](/robos-moveis/ackermann/) | Raio 5 m, meia bitola 0,8 m, entre-eixos 2,5 m. Ângulo da roda interna em graus? | 30,76272 |
| V2 | [3.7 · Pneus e dinâmica lateral](/robos-moveis/pneus/) | O pneu aguenta 4 kN e já usa 3 kN para frear. Quanto sobra de lado, em kN? | 2,645751 |
| 63 | [3.8 · Planejamento de caminho e busca em grafos](/robos-moveis/planejamento/) | Trajetória quíntica de 1,2 m com velocidade máxima de 0,6 m/s. Duração mínima em s? | 3,75 |
| 20 | [4.1 · Dois elos, uma ponta: cinemática direta](/bracos/braco-de-dois-elos/) | Dois elos de 1 m, ângulos relativos $\pi/2$ e $-\pi/2$. Coordenada x da ponta? | 1 |
| 09 | [4.3 · Jacobiano e singularidades](/bracos/jacobiano/) | Braço de dois elos de 1 m, esticado. Determinante do Jacobiano? | 0 |
| 10 | [4.8 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) | Atrito viscoso $b=2$, inércia 4, momento 6. Derivada da energia em W? | −4,5 |
| 39 | [4.8 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) | Matriz de inércia com linhas (3, 1) e (1, 1). Determinante? | 2 |
| 18 | [4.10 · Vínculos, reações e forças de contato](/bracos/vinculos/) | Inércia com linhas (2, 1) e (1, 2), força (1, 0). Segunda aceleração, sem guia? | −0,333333 |
| 40 | [4.10 · Vínculos, reações e forças de contato](/bracos/vinculos/) | 1 kg no ponto mais baixo, a 4 m/s, raio 1 m. Tração em N? | 25,81 |
| 21 | [4.11 · Impacto e restituição](/bracos/impacto/) | Energia normal de 9 J, restituição 0,6. Energia perdida em J? | 5,76 |
| 13 | [4.4 · Rotações em 3D](/bracos/rotacoes-3d/) | Gire (1, 0, 0) por 90° em torno de z. Componente y? | 1 |

## Controle

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 48 | [5.5 · Amostragem, filtros e atraso](/controle/amostragem-e-atraso/) | Atraso de 20 ms a 6 Hz. Defasagem em graus? | −43,2 |
| 08 | [5.6 · Resposta em frequência e margens](/controle/resposta-em-frequencia/) | Na fronteira $K=6$, módulo de $s^3+3s^2+2s+6$ em $s=j\sqrt2$. | 0 |
| 11 | [5.7 · Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) | Ganho 10,5, desvio 0,2, velocidade zero. Comando antes de saturar? | −2,1 |
| 51 | [5.10 · Restrições e programação quadrática](/controle/programacao-quadratica/) | Apoio direito com 50 N no centro, mais 250 N por metro de deslocamento, limite de 85 N. Excesso em N com 0,16 m? | 5 |
| 54 | [5.12 · Controle ótimo e MPC não linear](/controle/mpc-nao-linear/) | Gradiente de 16 comandos por diferenças centrais. Quantas avaliações? | 32 |
| 19 | [5.13 · Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/) | Com $A=-2$ e $Q=1$, resolva $2AP=-Q$. | 0,25 |
| 52 | [5.13 · Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/) | Torque saturado em −12 N·m, gravidade 9,55 N·m, inércia 1. Aceleração angular? | −21,55 |

## Sensores e estimação

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 47 | [6.1 · Ruído e calibração](/estimacao/ruido-e-calibracao/) | Viés de 0,31 m/s² por 10 s. Erro de posição em m? | 15,5 |
| 17 | [6.2 · Covariância e regra de Bayes](/estimacao/bayes-e-covariancia/) | Estimativa 2 com variância 4, medida 5 com variância 1. Média combinada? | 4,4 |
| 50 | [6.4 · Filtro de Kalman](/estimacao/kalman/) | Joseph escalar: $P=4$, $H=1$, $K=0{,}8$, ruído de variância 1. Variância final? | 0,8 |
| 16 | [6.7 · Identificação de parâmetros](/estimacao/identificacao/) | Mínimos quadrados pela origem, com as três velocidades do exemplo. Coeficiente de atrito? | 0,019929 |
| 49 | [6.7 · Identificação de parâmetros](/estimacao/identificacao/) | Mínimos quadrados recursivos com $P=2$, regressor 3 e esquecimento 1. Ganho? | 0,315789 |
| 64 | [6.10 · Localização e SLAM](/estimacao/slam/) | Direção (0,6; 0,8), desvio de 0,04 m. Primeira componente do Jacobiano normalizado? | 15 |
| 80 | [6.11 · SLAM visual-inercial em 3D](/estimacao/slam-3d/) | $fB=43{,}2$ e disparidade de 6 px. Sensibilidade em m por px? | 1,2 |
| 85 | [6.11 · SLAM visual-inercial em 3D](/estimacao/slam-3d/) | Quadro de 51 ms seguido de um de 20 ms, a 30 Hz. Latência do segundo em ms? | 37,666667 |
| 74 | [6.12 · Sensores imperfeitos e perda de posição](/estimacao/sensores-imperfeitos/) | 3 s sem posição, viés de 0,02 m/s². Deriva em m? | 0,09 |

## Aprendizagem e robô real

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 79 | [8.4 · Aprender sem modelo: Monte Carlo, TD e Q-learning](/rl/q-learning/) | $Q=-2$, alvo −1,45, taxa 0,12. Novo valor? | −1,934 |
| 84 | [8.8 · PPO por dentro](/rl/ppo/) | Razão 1,4, vantagem −1, corte de 0,2. Objetivo? | −1,4 |
| 46 | [9.5 · Motores, transmissões e baterias](/robo-real/motores-e-baterias/) | Motor bloqueado, 12,6 V e 0,92 Ω. Corrente em A? | 13,695652 |
| 59 | [9.6 · Tempo real, SIL e HIL](/robo-real/tempo-real/) | Atraso de três passos de 20 ms. Ganho crítico em s⁻¹? | 22,252093 |
| 81 | [9.7 · Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/) | 60 pulsos por janela. Metade da janela, mesma velocidade. Pulsos esperados? | 30 |
| 87 | [9.7 · Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/) | Quantos dos cinco ciclos do exemplo passam de 1 ms? | 1 |
| 76 | [9.8 · Da simulação à bancada](/robo-real/identificar-e-validar/) | Polo discreto 0,95, passo de 10 ms. Constante de tempo em s? | 0,194957 |
| 82 | [9.8 · Da simulação à bancada](/robo-real/identificar-e-validar/) | Centros (30, 0) e (0, 16) mm. Erro sistemático em mm? | 30 |
| 75 | [9.9 · Falhas de sensores e atuadores](/robo-real/falhas/) | Perda de 2,4525 N a 0,32 m, inércia 0,14 kg·m². Aceleração em rad/s²? | 5,605714 |
| 88 | [9.10 · A simulação funcionou. E agora?](/robo-real/robo-real/) | Ajuste o atraso, em s, só com os dois pontos de ajuste. | 0,1224 |

## Projetos e pernas

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 65 | [10.1 · Projeto · Robô diferencial autônomo](/projetos/projeto-robo-diferencial/) | Avanço de 0,4 m/s, parcela de giro 0,19 m/s, raio 0,08 m. Roda esquerda em rad/s? | 2,625 |
| 60 | [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/) | Esterço máximo 0,35 rad, entre-eixos 1,2 m, raio 6 m. Folga em rad? | 0,152604 |
| 66 | [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/) | 1200 kg a 8 m/s, curva de 32 m. Força lateral em N? | 2400 |
| 67 | [10.3 · Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/) | 11 posições guardadas, uma delas quatérnio unitário. Quantas coordenadas independentes? | 10 |
| 42 | [10.4 · Projeto · Duas pernas com rodas](/projetos/projeto-duas-pernas/) | Bitola 0,5 m, centro 0,1 m à esquerda. Fração da carga na esquerda? | 0,7 |
| 41 | [P1 · Dinâmica centroidal e ZMP](/pernas-avancado/zmp/) | $c_x=0$, altura 0,6 m, aceleração 2, taxa de momento por massa 0,3. ZMP em m? | −0,152905 |
| 12 | [P1 · Dinâmica centroidal e ZMP](/pernas-avancado/zmp/) | Pêndulo linear: $x=0{,}05$ m, $v=0{,}6$ m/s, $\omega_0=3$ por segundo. Ponto de captura em m? | 0,25 |
| 55 | [P3 · Corpo inteiro e troca de apoio](/pernas-avancado/troca-de-apoio/) | 98,1 N, bitola 0,5 m, deslocamento 0,24 m, atrito 0,6. Força máxima da roda leve em N? | 1,1772 |
| 71 | [P4 · Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/) | Carga de 98,1 N, diferença de 120 N entre apoios. Menor reação em N? (Negativa: o contato acabou.) | −10,95 |
| 86 | [P5 · Terreno desconhecido e escadas](/pernas-avancado/terreno-desconhecido/) | Degrau de 30 cm, pé de 12 cm no centro, incerteza de 5 cm descontada duas vezes. Folga em cm? | −1 |

## Drones e aviões

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 14 | [V1 · Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/) | Mesmo empuxo, raio dobrado. Razão de potência induzida ideal? | 0,5 |
| 44 | [V1 · Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/) | Partida do rotor, constante de 50 ms, empuxo quadrático. Tempo até 90% em s? | 0,148487 |
| 15 | [V2 · Dinâmica do quadricóptero](/voo/dinamica-do-drone/) | Drone com arfagem de 0,01 rad. Aceleração para a frente em m/s²? | 0,0981 |
| 53 | [V4 · Controle geométrico de atitude](/voo/atitude-geometrica/) | Custo $1-\cos\theta$ para 150°. | 1,866025 |
| 56 | [V5 · Trajetórias de mínimo snap](/voo/minimo-snap/) | Mesmo deslocamento em metade do tempo. Razão entre as quartas derivadas máximas? | 16 |
| 68 | [V7 · Projeto · Drone com navegação estimada](/voo/projeto-drone/) | Quatro rotores, 1,2 kg, coeficiente 0,000012. Rotação de pairado em rad/s? | 495,227221 |
| A1 | [V8 · Aerodinâmica da asa fixa](/voo/asa-aerodinamica/) | Peso 21% maior. Razão entre as velocidades de estol? | 1,1 |
| A2 | [V9 · Mecânica de voo em seis graus de liberdade](/voo/asa-mecanica/) | Rumo leste, vento de 3 m/s para o norte, sem derrapar em relação ao solo. Velocidade lateral do ar no corpo? | 3 |
| A3 | [V10 · Superfícies de controle e propulsão](/voo/asa-comandos/) | $q=0$ e $\alpha=0{,}05$ rad. Deflexão que zera o momento, em rad? | −0,004545 |
| A4 | [V11 · Equilíbrio de voo e linearização](/voo/asa-equilibrio/) | Curva coordenada a 14 m/s, inclinação 30°. Raio em m? | 34,605704 |
| A5 | [V12 · Dinâmica longitudinal e lateral](/voo/asa-modos/) | Parte real −0,06384 por segundo. Fração da amplitude após 2 s? | 0,880135 |
| A6 | [V13 · Piloto automático](/voo/asa-piloto/) | Dois comandos, cinco estados. Quantos números tem $K$? | 10 |
| 57 | [V14 · Aviões: controle lateral e navegação](/voo/navegacao-de-avioes/) | Energia por massa sobe 7 W/kg, 2 kg, 14 m/s, arrasto 2,6 N. Tração em N? | 3,6 |
| 69 | [V15 · Projeto · Piloto automático no JSBSim](/voo/projeto-asa-fixa/) | Curva coordenada a 51 m/s, inclinação 0,25 rad. Raio em m? | 1038,363044 |
| 73 | [V16 · Decolagem, aproximação e pouso](/voo/pouso/) | Na lei de aproximação, razão vertical de −1,65 m/s. Atitude pedida em rad? | 0,025 |
| 58 | [V17 · VTOL: transição e voo longitudinal](/voo/vtol/) | 6 m/s, densidade 1,225, área 0,55, $C_L=0{,}7$, 2 kg. Empuxo que falta em N? | 11,13075 |
| 70 | [V18 · Projeto · VTOL em seis graus de liberdade](/voo/projeto-vtol/) | Empuxo de base 4,905 N, momento 0,8 N·m, coeficiente 0,035 m. Menor força pedida em N? (Negativa: inviável.) | −0,809286 |

## Aprofundamentos

| Caso | Capítulo | Pergunta | Resposta |
|---|---|---|---:|
| 45 | [X5 · Trajetórias linearizadas e sistemas híbridos](/aprofundamentos/sistemas-hibridos/) | Queda de 2 m, restituição 0,72. Altura após o segundo quique em m? | 0,537477 |
| 61 | [X6 · Incerteza e controle robusto](/aprofundamentos/controle-robusto/) | Combine 0,5 e 1 para obter 0,7. Peso do segundo? | 0,4 |
| 78 | [X7 · Controle adaptativo](/aprofundamentos/controle-adaptativo/) | $a=4$, $b=2$, ganho 0,5. Polo em s⁻¹? | −3 |
| 62 | [X8 · Contato, pneus e terramecânica](/aprofundamentos/terramecanica/) | Limite de 137,34 N, 100 N já usados para a frente. Sobra lateral em N? | 94,13966 |
| 72 | [X9 · Tração, frenagem e direção integradas](/aprofundamentos/controle-integrado/) | Atrito 0,72, 3000 N laterais atrás. Sobra longitudinal em N, com a carga estática do exemplo? | 2215,445 |
| 43 | [X10 · Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/) | Tubo 10% mais fino, mesma queda de pressão. Razão das vazões? | 0,6561 |
| 77 | [X11 · CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/) | Passo pela metade, erro dividido por quatro. Ordem do método? | 2 |
| 83 | [X11 · CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/) | Empuxos de 10,8, 10,2 e 10,05 N. Extrapole com ordem 2 e razão 2. | 10 |

## Mais ensaios no pacote

- `ensaios.py`: seis experiências curtas, sobre CFD, PPO, fechamento de volta, degraus, prazos e frenagem.
- `stereo.py`: casa pontos entre `esquerda.png` e `direita.png`. Precisa de OpenCV e NumPy.
- `gerar_par.py`: recria as duas imagens. **Ele sobrescreve os arquivos**; use uma cópia da pasta.
- `supervisor.c`: o supervisor de prazos, para compilar no computador.

O `LEIA-ME.md` do pacote traz os comandos. Ele cita Python 3.11 e diz que a renderização das cenas não foi validada; os vídeos abaixo foram gerados depois, com Manim Community 0.19.0.

**Fontes das animações:** [Fontes-Manim-83-88.zip](/midia/fontes-manim-83-88.zip). Há dois arquivos `cenas.py` em circulação; use o deste pacote para reproduzir os vídeos.

| Classe | Vídeo | Capítulo |
|---|---|---|
| `Cap83` | [Convergência do empuxo · 12 s](/midia/cap83.mp4) | [X11 · CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/) |
| `Cap84` | [O corte do PPO · 14 s](/midia/cap84.mp4) | [8.8 · PPO por dentro](/rl/ppo/) |
| `Cap85` | [Fechamento de ciclo · 16 s](/midia/cap85.mp4) | [6.11 · SLAM visual-inercial em 3D](/estimacao/slam-3d/) |
| `Cap86` | [Margem de apoio no degrau · 15 s](/midia/cap86.mp4) | [P5 · Terreno desconhecido e escadas](/pernas-avancado/terreno-desconhecido/) |
| `Cap87` | [Violação do prazo de controle · 11 s](/midia/cap87.mp4) | [9.7 · Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/) |
| `Cap88` | [Distância de parada e atraso · 14 s](/midia/cap88.mp4) | [9.10 · A simulação funcionou. E agora?](/robo-real/robo-real/) |

## O que estes testes não dizem

Cada caso confere **uma** consequência de **uma** fórmula. O caso 86 testa a margem geométrica do pé e não sabe nada de equilíbrio. O 88 acha um atraso, mas só uma segunda experiência, com relógios sincronizados, diz se ele é do freio ou da câmera. Número igual não substitui hipótese certa nem ensaio físico.

**Próximo:** [Z4 · Atlas de animações 3D](/apendices/atlas/)
