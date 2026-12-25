---
title: "Z4 · Atlas de animações 3D"
description: "Uma seta encolhe até virar tangente. Uma mola perde energia em espiral. Um robô tira uma roda do chão. Este é o índice de tudo o que se mexe no livro: os filmes, as…"
---

Uma seta encolhe até virar tangente. Uma mola perde energia em espiral. Um robô tira uma roda do chão. Este é o índice de tudo o que se mexe no livro: os filmes, as cenas curtas e os pacotes com o código de cada uma.

**Como assistir:** pause antes da mudança de cena, preveja para onde a seta vai e só então avance. Errou? Ótimo, achou o que estudar. Cada item traz o link do capítulo em que a conta é feita.

**As cores:** nas cenas dos nove filmes, a legenda vem sempre na mesma ordem. O primeiro nome está em **turquesa** e o segundo, em **laranja**. Em "trajetória · drone", a trajetória é turquesa e o drone, laranja. Duas exceções, no filme 2: em "A altura é uma função" e "O plano tangente", a malha do terreno aparece em azul.

Os números gravados dentro de alguns vídeos e nos nomes dos pacotes são de uma edição anterior. Vale o capítulo do link.

## Nove filmes de dois minutos

Cada filme tem oito cenas de 15 segundos. Para estudar uma perna robótica, veja o 6 e o 7 em sequência: o primeiro transforma velocidades, o segundo mostra como a massa muda os torques.

Cada filme tem também um guia antigo, com as equações das cenas; os quatro primeiros trazem também uma conta para refazer. Os guias usam a numeração de uma edição anterior.

### 1 · Limites

▶ [Assistir: Limites em 3D](/midia/hd-01-limites-3d.mp4) · Capítulo: [1.7 · Derivadas: a taxa de variação](/matematica/derivadas/)

Equações das cenas e uma conta para refazer: [guia do filme 1](/apendices/atlas/atlas-1/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Uma hélice no espaço.** O drone faz uma curva de raio 1 m enquanto sobe meio metro por segundo.

![trajetória · drone](/midia/c00.png)

**00:15 · Dois instantes próximos.** O ponto branco é agora. O laranja é onde o drone estará $h$ segundos depois.

![trajetória · ponto Q](/midia/c01.png)

**00:30 · O deslocamento entre P e Q.** A seta em linha reta é menor que o caminho pela hélice.

![arco percorrido · deslocamento](/midia/c02.png)

**00:45 · Divida pelo intervalo de tempo.** Agora a seta é a velocidade média.

![trajetória · velocidade média](/midia/c03.png)

**01:00 · Aproxime pela direita.** Reduza $h$ sem zerar: a seta encosta na tangente.

![tangente · velocidade média](/midia/c04.png)

**01:15 · Aproxime pela esquerda.** Q está no passado, e o limite é o mesmo.

![tangente · velocidade média](/midia/c05.png)

**01:30 · A velocidade instantânea.** A rapidez fica em 1,118 m/s; a direção muda o tempo todo.

![velocidade · drone](/midia/c06.png)

**01:45 · Curva exige aceleração.** A seta aponta para o eixo da hélice: muda a direção, não o módulo.

![velocidade · aceleração](/midia/c07.png)

</details>

### 2 · Derivadas

▶ [Assistir: Derivadas em 3D](/midia/hd-02-derivadas-3d.mp4) · Capítulo: [1.11 · Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/)

Equações das cenas e uma conta para refazer: [guia do filme 2](/apendices/atlas/atlas-2/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · A altura é uma função.** O ponto é um robô no terreno; a altura depende de duas coordenadas.

![terreno · posição](/midia/c08.png)

**00:15 · Corte paralelo ao eixo x.** Fixe y em 0,5 m. A reta laranja mede a subida por metro nessa direção.

![corte em x · tangente](/midia/c09.png)

**00:30 · Corte paralelo ao eixo y.** Agora fixe x em 1 m: a mesma superfície, outra inclinação.

![corte em y · tangente](/midia/c10.png)

**00:45 · O plano tangente.** Ele prevê a altura perto do ponto e erra nas bordas.

![superfície · plano local](/midia/c11.png)

**01:00 · Para onde subir mais rápido?** Na direção do gradiente.

![gradiente · direção escolhida](/midia/c12.png)

**01:15 · A regra da cadeia em movimento.** Some as parcelas de cada eixo para obter a velocidade vertical.

![trajetória · velocidade](/midia/c13.png)

**01:30 · Erro da aproximação linear.** Neste terreno, dobrar a distância quadruplica o erro.

![altura real · erro vertical](/midia/c14.png)

**01:45 · Da inclinação à atitude.** Compare a normal do solo com a vertical.

![vertical · normal ao solo](/midia/c15.png)

</details>

### 3 · Integrais

▶ [Assistir: Integrais em 3D](/midia/hd-03-integrais-3d.mp4) · Capítulo: [1.10 · Integrais: somar pequenos pedaços](/matematica/integrais/)

Equações das cenas e uma conta para refazer: [guia do filme 3](/apendices/atlas/atlas-3/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Uma carga com espessura variável.** Base de 1 m por 1 m, altura de 1 a 3 m. Qual o volume, e onde ela se equilibra?

![superfície · perfil frontal](/midia/c16.png)

**00:15 · Primeiro, uma fatia.** A área cresce enquanto a borda laranja avança.

![perfil · área acumulada](/midia/c17.png)

**00:30 · Aproxime com retângulos.** Cada um deixa um triângulo de fora.

![perfil exato · retângulos](/midia/c18.png)

**00:45 · Do retângulo ao prisma.** Cada coluna contribui com base vezes altura.

![superfície · colunas](/midia/c19.png)

**01:00 · A soma dupla converge.** Com $n$ divisões por lado, o volume é $2-1/n$.

![rampa exata · aproximação](/midia/c20.png)

**01:15 · Integre uma direção por vez.** A área da fatia vai de 1,5 a 2,5 m².

![rampa · fatia](/midia/c21.png)

**01:30 · Do volume para a massa.** A 3 kg/m³, a carga completa tem 6 kg.

![contorno · volume integrado](/midia/c22.png)

**01:45 · Onde apoiar a carga?** 4,17 cm além do meio em cada eixo.

![centro da base · projeção da massa](/midia/c23.png)

</details>

### 4 · Equações diferenciais

▶ [Assistir: Equações diferenciais em 3D](/midia/hd-04-equacoes-diferenciais-3d.mp4) · Capítulos: [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/), [2.8 · Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/) e [2.9 · Estado: a memória do sistema](/fisica/estado/)

Equações das cenas e uma conta para refazer: [guia do filme 4](/apendices/atlas/atlas-4/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Uma força que restaura.** A mola reage à posição; o amortecedor, à velocidade.

![posição da massa · força resultante](/midia/c24.png)

**00:15 · Escolha o estado.** Posição, velocidade e tempo num só ponto. Cada volta perde amplitude.

![trajetória de estado · estado atual](/midia/c25.png)

**00:30 · A equação vira matriz.** A direção em cada ponto vem da matriz vezes o estado.

![órbita · direção local](/midia/c26.png)

**00:45 · Por que a espiral encolhe?** A parte real negativa reduz a amplitude; a imaginária faz girar.

![órbita amortecida · estado](/midia/c27.png)

**01:00 · A energia explica a perda.** Sem amortecimento, a altura se mantém. Com ele, desce.

![sem perdas · com perdas](/midia/c28.png)

**01:15 · Euler contra a solução exata.** Com passo de 0,45 s, a órbita calculada cresce. O sistema real é estável; o erro é do método.

![exata · Euler](/midia/c29.png)

**01:30 · Reduza o erro de integração.** Mesmo passo, agora com RK4.

![exata · RK4](/midia/c30.png)

**01:45 · Feche a malha.** Sem amortecedor físico, o controle cria um usando a velocidade medida.

![sem controle · realimentação](/midia/c31.png)

</details>

### 5 · Álgebra e cálculo

▶ [Assistir: Álgebra e cálculo](/midia/hd-01-matematica.mp4) · Capítulos: [1.5 · Matrizes e sistemas lineares](/matematica/matrizes/), [1.8 · Regras de derivação, máximos e mínimos](/matematica/regras-de-derivacao/), [1.9 · Exponencial, logaritmo e aproximação de Taylor](/matematica/exponencial-e-taylor/), [1.11 · Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/), [1.12 · Autovalores](/matematica/autovalores-e-svd/) e [1.13 · Mínimos quadrados e SVD](/matematica/minimos-quadrados/)

Equações das cenas: [guia do filme 5](/apendices/atlas/atlas-5/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Um vetor, duas bases.** O vetor branco fica; a base gira. As projeções mudam, o tamanho não.

![primeira direção · segunda direção](/midia/a00.png)

**00:15 · O que uma matriz faz.** Comprima a grade até zero: o posto cai de dois para um.

![direção preservada · direção comprimida](/midia/a01.png)

**00:30 · Autovetores e exponencial.** Polos em −1 e −3: a componente vertical some mais depressa.

![modo lento · modo rápido](/midia/a02.png)

**00:45 · Da circunferência à elipse.** Os semieixos medem o maior e o menor ganho.

![círculo original · imagem da transformação](/midia/a03.png)

**01:00 · Produto e regra da cadeia.** Uma haste cresce enquanto gira: uma parcela radial, outra tangencial.

![crescimento · rotação](/midia/a04.png)

**01:15 · A curvatura local.** Gradiente zero e curvas opostas: é uma sela.

![corte em x · corte em y](/midia/a05.png)

**01:30 · Uma EDO com entrada constante.** Duas partidas, a mesma velocidade final de 2 m/s.

![partida em repouso · partida a 4 m/s](/midia/a06.png)

**01:45 · Laplace e resposta ao degrau.** Compare a resposta com o patamar final.

![resposta temporal · patamar final](/midia/a07.png)

</details>

### 6 · Jacobiano

▶ [Assistir: Jacobiano](/midia/hd-02-jacobiano.mp4) · Capítulos: [4.3 · Dois elos, uma ponta: cinemática direta](/bracos/braco-de-dois-elos/), [4.5 · Jacobiano e singularidades](/bracos/jacobiano/) e [4.8 · Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/)

Equações das cenas: [guia do filme 6](/apendices/atlas/atlas-6/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Da junta à posição.** A curva mostra por onde a ponta passa quando o joelho gira.

![primeiro elo · segundo elo](/midia/a08.png)

**00:15 · Primeira coluna do Jacobiano.** Trave o joelho e mova o quadril: a ponta gira em torno da base.

![raio desde a base · coluna 1](/midia/a09.png)

**00:30 · Segunda coluna do Jacobiano.** Trave a base: a ponta gira em torno do joelho.

![raio desde a junta · coluna 2](/midia/a10.png)

**00:45 · Some as contribuições.** A seta branca é a soma das duas coloridas.

![parcela do quadril · parcela do joelho](/midia/a11.png)

**01:00 · Manipulabilidade e singularidade.** Quando a perna estica, a elipse vira um segmento.

![elos · elipse de velocidades](/midia/a12.png)

**01:15 · A inversa perto da singularidade.** O amortecimento limita as taxas e aceita algum erro.

![pedido · velocidade amortecida](/midia/a13.png)

**01:30 · Da força ao torque.** O braço está na horizontal; siga a força aplicada.

![braço horizontal · força aplicada](/midia/a14.png)

**01:45 · Jacobiano no espaço.** O eixo de rotação e a velocidade da ponta, em 3D.

![eixo de rotação · velocidade da ponta](/midia/a15.png)

</details>

### 7 · Multicorpos

▶ [Assistir: Multicorpos](/midia/hd-03-multicorpos.mp4) · Capítulos: [4.10 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) e [4.11 · Newton–Euler e validação](/bracos/newton-euler/)

Equações das cenas: [guia do filme 7](/apendices/atlas/atlas-7/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Defina os corpos.** Duas massas de 1 kg, hastes de 1 m, ângulos a partir da vertical para baixo.

![massa 1 · massa 2](/midia/a16.png)

**00:15 · Cada corpo contribui para T.** A primeira junta também move a segunda massa.

![velocidade 1 · velocidade 2](/midia/a17.png)

**00:30 · A matriz de massa depende da pose.** Dobre o segundo elo: fica mais fácil girar a base.

![raio da primeira massa · raio da segunda](/midia/a18.png)

**00:45 · Altura e gravidade.** Para ficar parado, o motor precisa compensar o peso.

![altura · peso](/midia/a19.png)

**01:00 · Euler–Lagrange em ação.** Solte sem torque nem atrito e confira a soma das energias.

![primeira massa · segunda massa](/midia/a20.png)

**01:15 · Coriolis e termos centrífugos.** Taxas constantes, e mesmo assim é preciso torque.

![primeiro elo · segundo elo](/midia/a21.png)

**01:30 · Dinâmica inversa e direta.** Do movimento ao torque, e de volta.

![trajetória · ponta](/midia/a22.png)

**01:45 · Acople o contato.** A base se move, e o apoio reage.

![base móvel · reação do apoio](/midia/a23.png)

</details>

### 8 · Contato

▶ [Assistir: Contato](/midia/hd-04-contato.mp4) · Capítulos: [4.12 · Vínculos, reações e forças de contato](/bracos/vinculos/) e [4.13 · Impacto e restituição](/bracos/impacto/)

Equações das cenas: [guia do filme 8](/apendices/atlas/atlas-8/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Rolamento como restrição.** A roda avança e gira, mas não anda de lado.

![direção permitida · direção lateral](/midia/a24.png)

**00:15 · Uma restrição de posição.** O pêndulo fica preso à circunferência; a velocidade, à tangente.

![comprimento fixo · velocidade tangente](/midia/a25.png)

**00:30 · Polígono de suporte.** Parado em piso plano, a projeção do centro de massa tem de cair dentro dele.

![apoios · projeção do centro](/midia/a26.png)

**00:45 · Centro de pressão.** Passe a carga de um apoio ao outro sem mudar a soma.

![normal esquerda · normal direita](/midia/a27.png)

**01:00 · O ZMP durante a aceleração.** Acelere para a direita: ele vai para trás.

![projeção do centro · ZMP calculado](/midia/a28.png)

**01:15 · Cone de atrito em 3D.** Com normal de 10 N e coeficiente 0,5, a força lateral chega a 5 N.

![limite de aderência · força solicitada](/midia/a29.png)

**01:30 · Perda de contato.** Compare o piso com a altura do centro de massa.

![piso · centro de massa](/midia/a30.png)

**01:45 · Impacto sem tração lateral.** Siga a trajetória da massa antes e depois do choque.

![trajetória · massa](/midia/a31.png)

</details>

### 9 · Rotações e motores

▶ [Assistir: Rotações e motores](/midia/hd-05-corpos-rigidos.mp4) · Capítulos: [4.6 · Rotações em 3D](/bracos/rotacoes-3d/), [4.15 · Inércia e rotação de um corpo rígido](/bracos/corpo-rigido/) e [V1 · Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/)

Equações das cenas: [guia do filme 9](/apendices/atlas/atlas-9/), com a numeração de uma edição anterior.

<details>

<summary>Ver as oito cenas</summary>

**00:00 · Rotações em SO(3).** Os três eixos giram juntos, sem mudar ângulos nem comprimentos.

![eixo x local · eixo y local](/midia/a32.png)

**00:15 · Movimento rígido em SE(3).** O sensor mantém distância fixa do chassi; o mapa vê rotação e translação.

![origem móvel · sensor](/midia/a33.png)

**00:30 · Eixos paralelos.** Leve o eixo do centro para a ponta da barra. A massa é a mesma; a inércia, não.

![centro de massa · eixo de giro](/midia/a34.png)

**00:45 · Tensor e precessão.** O momento angular fica parado; o eixo do corpo dança em volta dele.

![momento angular · eixo do corpo](/midia/a35.png)

**01:00 · Motor e transmissão.** Redução de 4 para 1: menos velocidade, mais torque, 90% de rendimento.

![entrada · saída](/midia/a36.png)

**01:15 · Folga na inversão.** A saída espera parada até o dente encostar do outro lado.

![entrada reduzida · saída](/midia/a37.png)

**01:30 · Limites elétricos de um BLDC.** Em alta rotação, sobra menos corrente.

![limite de corrente · torque disponível](/midia/a38.png)

**01:45 · Potência no rotor.** Dobre a rotação: oito vezes a potência de eixo.

![empuxo · potência relativa](/midia/a39.png)

</details>

## Da equação ao experimento

[Movimento.mp4](/midia/movimento.mp4) tem oito cenas de 15 segundos:

| Início | Cena | Capítulo |
|---|---|---|
| 00:00 | A Hessiana na origem de uma sela | [5.9 · Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) |
| 00:15 | As duas colunas do Jacobiano de posição | [4.5 · Jacobiano e singularidades](/bracos/jacobiano/) |
| 00:30 | Força e deslocamento virtual | [4.8 · Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/) |
| 00:45 | Odometria em piso liso | [3.3 · Odometria e o erro que se acumula](/robos-moveis/odometria/) |
| 01:00 | Extensão das pernas em apoio duplo | [10.4 · Projeto · Duas pernas com rodas](/projetos/projeto-duas-pernas/) |
| 01:15 | Voo com rajada lateral | [V6 · Projeto · Drone com MPC](/voo/drone-com-mpc/) |
| 01:30 | Primeiro contato de um elo com a barreira | [4.19 · Projeto · Manipulador de seis juntas](/bracos/projeto-manipulador/) |
| 01:45 | Discos com atrito e vínculo de distância | [10.6 · Projeto · Mini motor de física](/projetos/projeto-motor-de-fisica/) |

- [Derivacoes.ipynb](/midia/derivacoes.ipynb): demonstrações com a saída salva.
- [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip): fontes do filme em Manim, modelos MJCF, programas de controle, gráficos e séries numéricas.
- [Fundamentos.zip](/midia/fundamentos.zip): laboratório e cenas de [1.4 · Vetores](/matematica/vetores/), [1.7 · Derivadas: a taxa de variação](/matematica/derivadas/), [2.1 · Massa, força e as leis de Newton](/fisica/leis-de-newton/) e [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/). O `LEIA-ME.md` ensina a renderizar.

## Cálculo, carros e aviões

Todas têm 8 s. Código, notebook e fontes em [Modelagem.zip](/midia/modelagem.zip), que inclui o ensaio de direção no MuJoCo e o do Cessna no JSBSim.

- [1.11 · Várias variáveis: gradiente, Jacobiano e linearização](/matematica/varias-variaveis/) · [Vídeo](/midia/m1.mp4)
- [X1 · Integrais múltiplas e campos vetoriais](/aprofundamentos/campos-vetoriais/) · [Vídeo](/midia/m2.mp4)
- [2.7 · Equações diferenciais do movimento](/fisica/equacoes-diferenciais/) · [Vídeo](/midia/d1.mp4)
- [2.8 · Simulação numérica: Euler, RK4 e passo de tempo](/fisica/simulacao-numerica/) · [Vídeo](/midia/d2.mp4)
- [3.5 · Direção Ackermann e modelo bicicleta](/robos-moveis/ackermann/) · [Vídeo](/midia/v1.mp4)
- [3.7 · Pneus e dinâmica lateral](/robos-moveis/pneus/) · [Vídeo](/midia/v2.mp4)
- [V8 · Aerodinâmica da asa fixa](/voo/asa-aerodinamica/) · [Vídeo](/midia/a1.mp4)
- [V9 · Mecânica de voo em seis graus de liberdade](/voo/asa-mecanica/) · [Vídeo](/midia/a2.mp4)
- [V10 · Superfícies de controle e propulsão](/voo/asa-comandos/) · [Vídeo](/midia/a3.mp4)
- [V11 · Equilíbrio de voo e linearização](/voo/asa-equilibrio/) · [Vídeo](/midia/a4.mp4)
- [V12 · Dinâmica longitudinal e lateral](/voo/asa-modos/) · [Vídeo](/midia/a5.mp4)
- [V13 · Piloto automático](/voo/asa-piloto/) · [Vídeo](/midia/a6.mp4)

## Modelagem

Cenas de 8 s. Laboratórios e fontes em [Robotica-38-45.zip](/midia/robotica-38-45.zip).

- [2.13 · Como modelar um sistema físico](/fisica/como-modelar/) · [3D](/midia/t38.mp4): a marca dourada gira enquanto o centro da roda avança. [2D](/midia/p38.mp4): carrinho com força constante e resistência viscosa.
- [4.10 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) · [3D](/midia/t39.mp4): dois elos ligados por uma junta. [2D](/midia/p39.mp4): a inércia muda com a abertura do cotovelo.
- [4.12 · Vínculos, reações e forças de contato](/bracos/vinculos/) · [3D](/midia/t40.mp4): haste de comprimento constante. [2D](/midia/p40.mp4): tração na passagem pelo ponto mais baixo.
- [P1 · Dinâmica centroidal e ZMP](/pernas-avancado/zmp/) · [3D](/midia/t41.mp4): centro de massa sobre quatro contatos. [2D](/midia/p41.mp4): o ZMP vai para a borda na aceleração.
- [10.4 · Projeto · Duas pernas com rodas](/projetos/projeto-duas-pernas/) · [3D](/midia/t42.mp4): tronco sobre duas guias telescópicas. [2D](/midia/p42.mp4): a carga passa de uma roda à outra.
- [X10 · Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/) · [3D](/midia/t43.mp4): partículas num tubo, cada uma na sua velocidade. [2D](/midia/p43-u04u9.mp4): o perfil parabólico e a média.
- [V2 · Dinâmica do quadricóptero](/voo/dinamica-do-drone/) · [3D](/midia/t44.mp4): o empuxo gira com o corpo.
- [V1 · Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/) · [2D](/midia/p44.mp4): rotação e empuxo na partida do motor.
- [X5 · Trajetórias linearizadas e sistemas híbridos](/aprofundamentos/sistemas-hibridos/) · [3D](/midia/t45.mp4): a esfera perde energia a cada impacto. [2D](/midia/p45.mp4): altura com quedas e trocas de velocidade.

## Controle e validação

Código, resultados em CSV e fontes em [Controle-46-60.zip](/midia/controle-46-60.zip).

- [4.10 · Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/) · [2D](/midia/p10.mp4): Euler explícito ganha energia; o simplético oscila perto do valor inicial.
- [5.2 · PID passo a passo e anti-windup](/controle/pid/) · [2D](/midia/p19.mp4): quanto do erro e do ruído passa pela malha. Verde é $|S|$, laranja é $|T|$.
- [X10 · Fluidos, aerodinâmica e rajadas](/aprofundamentos/fluidos/) · [2D](/midia/p43.mp4): uma rajada com memória.
- [X5 · Trajetórias linearizadas e sistemas híbridos](/aprofundamentos/sistemas-hibridos/) · [2D](/midia/p45-sjljo.mp4): duas partidas, o mesmo ápice de um metro.
- [9.7 · Motores, transmissões e baterias](/robo-real/motores-e-baterias/) · [2D](/midia/p46.mp4): a corrente cai à medida que o motor acelera.
- [6.1 · Ruído e calibração](/estimacao/ruido-e-calibracao/) · [2D](/midia/p47.mp4): verde é a estimativa; laranja, a previsão para médias de $m$ amostras.
- [5.5 · Amostragem, filtros e atraso](/controle/amostragem-e-atraso/) · [2D](/midia/p48.mp4): verde reduz a taxa direto; laranja filtra antes.
- [6.7 · Identificação de parâmetros](/estimacao/identificacao/) · [2D](/midia/p49.mp4): verde estima o atrito viscoso; laranja, o seco.
- [6.8 · Estimação de atitude](/estimacao/atitude/) · [2D](/midia/p50.mp4) e [3D](/midia/t50.mp4): verde usa só o giroscópio; laranja corrige a deriva.
- [5.12 · Restrições e programação quadrática](/controle/programacao-quadratica/) · [2D](/midia/p51.mp4): a força migra para o apoio direito.
- [5.15 · Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/) · [2D](/midia/p52.mp4): verde parte de 0,5 rad; laranja, de 1,8 rad, e satura.
- [V4 · Controle geométrico de atitude](/voo/atitude-geometrica/) · [2D](/midia/p53.mp4) e [3D](/midia/t53.mp4): ângulo em verde, norma do erro em laranja.
- [5.14 · Controle ótimo e MPC não linear](/controle/mpc-nao-linear/) · [2D](/midia/p54.mp4): só o primeiro comando é aplicado; depois, planeja tudo de novo.
- [P3 · Corpo inteiro e troca de apoio](/pernas-avancado/troca-de-apoio/) · [2D](/midia/p55.mp4) e [3D](/midia/t55.mp4): a roda laranja chega a zero na borda do apoio. Cálculo quase estático.
- [V5 · Trajetórias de mínimo snap](/voo/minimo-snap/) · [2D](/midia/p56.mp4) e [3D](/midia/t56.mp4): subida de um metro, simulada em laranja e pedida em verde.
- [V14 · Aviões: controle lateral e navegação](/voo/navegacao-de-avioes/) · [2D](/midia/p57.mp4) e [3D](/midia/t57.mp4): o avião começa um metro a leste e volta à linha.
- [V17 · VTOL: transição e voo longitudinal](/voo/vtol/) · [2D](/midia/p58.mp4) e [3D](/midia/t58.mp4): verde é a asa; laranja, a parcela vertical dos rotores.
- [9.10 · Tempo real, SIL e HIL](/robo-real/tempo-real/) · [2D](/midia/p59.mp4): verde aplica o comando na hora; laranja espera três amostras.
- [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/) · [2D](/midia/p60.mp4): verde usa a velocidade nominal; laranja tem ruído e velocidade menor.

## Missões e modelos

Dez modelos, testes e registros em [Projetos-61-70.zip](/midia/projetos-61-70.zip).

- [X6 · Incerteza e controle robusto](/aprofundamentos/controle-robusto/) · [2D](/midia/p61.mp4) · [3D](/midia/t61.mp4)
- [X8 · Contato, pneus e terramecânica](/aprofundamentos/terramecanica/) · [2D](/midia/p62.mp4) · [3D](/midia/t62.mp4)
- [3.8 · Planejamento de caminho e busca em grafos](/robos-moveis/planejamento/) · [2D](/midia/p63.mp4) · [3D](/midia/t63.mp4)
- [6.10 · Localização e SLAM](/estimacao/slam/) · [2D](/midia/p64.mp4) · [3D](/midia/t64.mp4)
- [10.1 · Projeto · Robô diferencial autônomo](/projetos/projeto-robo-diferencial/) · [2D](/midia/p65.mp4) · [3D](/midia/t65.mp4)
- [10.2 · Projeto · Veículo Ackermann](/projetos/projeto-ackermann/) · [2D](/midia/p66.mp4) · [3D](/midia/t66.mp4)
- [10.3 · Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/) · [2D](/midia/p67.mp4) · [3D](/midia/t67.mp4)
- [V7 · Projeto · Drone com navegação estimada](/voo/projeto-drone/) · [2D](/midia/p68.mp4) · [3D](/midia/t68.mp4)
- [V15 · Projeto · Piloto automático no JSBSim](/voo/projeto-asa-fixa/) · [2D](/midia/p69.mp4) · [3D](/midia/t69.mp4)
- [V17 · VTOL: transição e voo longitudinal](/voo/vtol/) · [2D](/midia/p70.mp4) · [3D](/midia/t70.mp4)

## VTOL em seis graus de liberdade

Capítulos: [V18 · Projeto · VTOL que faz curva: monte o avião](/voo/projeto-vtol/) e [V19 · Projeto · VTOL que faz curva: ensine a voar](/voo/projeto-vtol-piloto/). Fontes e dados da missão em [VTOL-6DOF.zip](/midia/vtol-6dof.zip).

- [3D · Trajetória no JSBSim, com o nariz em dourado e o desvio vertical ampliado](/midia/rota.mp4)
- [3D · Atitude do veículo e forças dos quatro rotores](/midia/atitude.mp4)
- [2D · Sustentação da asa e tração dos rotores na transição](/midia/carga.mp4)
- [2D · Erros de posição dos dois integradores durante a rajada](/midia/erro.mp4)

## Apoio variável, voo e bancada

Modelos, testes e fontes em [Projetos-71-76.zip](/midia/projetos-71-76.zip).

- [P4 · Troca de apoio, salto e degraus](/pernas-avancado/locomocao-hibrida/) · [2D: reações do piso nas trocas de apoio](/midia/p71.mp4) · [3D: troca de apoio](/midia/t71.mp4) · [3D: impulsão e volta ao apoio duplo](/midia/t77.mp4) · [3D: dois degraus de 15 mm](/midia/t78.mp4)
- [X9 · Tração, frenagem e direção integradas](/aprofundamentos/controle-integrado/) · [2D: velocidade e referência](/midia/p72.mp4) · [3D: veículo seguindo um arco](/midia/t72.mp4)
- [V16 · Decolagem, aproximação e pouso](/voo/pouso/) · [2D: altura do Cessna, da partida à parada](/midia/p73.mp4) · [3D: a trajetória no JSBSim](/midia/t73.mp4)
- [6.12 · Sensores imperfeitos e perda de posição](/estimacao/sensores-imperfeitos/) · [2D: erro com e sem rejeição da medida](/midia/p74.mp4) · [3D: posição estimada e verdadeira](/midia/t74.mp4)
- [9.23 · Falhas de sensores e atuadores](/robo-real/falhas/) · [2D: altura com e sem redistribuição](/midia/p75.mp4) · [3D: forças após a falha de um rotor](/midia/t75.mp4)
- [9.22 · Da simulação à bancada](/robo-real/identificar-e-validar/) · [2D: velocidade na bancada virtual e previsão](/midia/p76.mp4) · [3D: fases dos eixos](/midia/t76.mp4)

## CFD, aprendizagem e navegação

Modelos, testes e fontes em [Projetos-77-82.zip](/midia/projetos-77-82.zip). Para comparar o controlador em C no computador e no emulador ARM, use [Controle-ARM.zip](/midia/controle-arm.zip).

- [X11 · CFD: do balanço de fluxo à turbulência](/aprofundamentos/cfd/) · [2D: velocidade média e máxima na rede](/midia/p77.mp4) · [3D: escoamento num canal com cilindro](/midia/t77-pvg1x.mp4)
- [X7 · Controle adaptativo](/aprofundamentos/controle-adaptativo/) · [2D: erro antes e depois da mudança de carga](/midia/p78.mp4) · [3D: respostas fixa, adaptativa e de referência](/midia/t78-yvuae.mp4)
- [8.4 · Aprender sem modelo: Monte Carlo, TD e Q-learning](/rl/q-learning/) · [2D: a roda em dois níveis de atrito](/midia/p79.mp4) · [3D: rotação no MuJoCo e torque da política](/midia/t79.mp4)
- [6.11 · SLAM visual-inercial em 3D](/estimacao/slam-3d/) · [2D: erro inercial e após o ajuste visual](/midia/p80.mp4) · [3D: marcos e trajetórias](/midia/t80.mp4)
- [9.14 · Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/) · [2D: pulsos e atraso do ciclo](/midia/p81.mp4) · [3D: fase do encoder e PWM](/midia/t81.mp4)
- [9.22 · Da simulação à bancada](/robo-real/identificar-e-validar/) · [2D: erros antes e depois da calibração](/midia/p82.mp4) · [3D: quadrado com duas geometrias](/midia/t82.mp4)

As seis cenas mais recentes, sobre CFD, PPO, fechamento de ciclo, degraus, prazos e frenagem, estão na tabela de vídeos do [Z3 · Caderno de verificação](/apendices/verificacao/).

**Fim do livro.** Para escolher por onde recomeçar, volte ao capítulo do vídeo que mais surpreendeu você.
