# R180 V7 | Especificação para simulação e controle

## 1. Missão do projeto Codex

Implemente em Python e MuJoCo um robô de duas rodas que se equilibra como um pêndulo invertido. Ele deve ficar parado sem apoio, avançar, recuar, girar por tração diferencial e mudar a altura sem perder o equilíbrio. Cada lado tem um servo no quadril, uma perna de quatro barras com articulações passivas e um motor com encoder na roda. São quatro atuadores ao todo. Não existe motor de joelho.

Comece com um modelo livre em 3D com as pernas rígidas na posição nominal. Entregue primeiro um teste reproduzível que mostre a queda sem controle e a recuperação com realimentação nas mesmas condições. Depois implemente as pernas móveis. Mantenha um modelo simples de referência para comparar. Ajuste o PID com testes e otimização antes de treinar políticas.

Este pacote fornece a referência de engenharia. O MJCF, os ganhos e os resultados dinâmicos ainda precisam ser implementados e medidos. O movimento no FreeCAD é cinemático. Não demonstra estabilidade física, torque disponível ou autonomia.

### Arquivos de entrada no ZIP

- `r180.json` contém medidas em SI, poses e origens das malhas.
- `verificar.py` confere o fechamento geométrico e a soma das massas. Rode `python3 verificar.py` antes de modificar o projeto.
- `referencias/R180-V7-Embutido.FCStd` é a montagem original. Preserve-a.
- `referencias/R180-Guia-V7.pdf` apresenta o mecanismo, os componentes e os pesos.
- `visual/*.obj` contém dez malhas trianguladas em metros, sem materiais, na orientação neutra e com origem local por elo. Os cabos flexíveis das pernas foram omitidos. As malhas são opcionais e podem ser simplificadas em cópias. Use primitivas para contato e inércias explícitas para os elos. Desative colisão e contribuição de massa das malhas visuais. Confira visualmente os eixos e escalas após importação.

## 2. Arquitetura física

| Conjunto | Conteúdo e função | Massa estimada |
|---|---|---:|
| Cabeça removível | ESP32-S3, câmera frontal, IMU auxiliar, antena, LiPo 1S 600 mAh, gerenciamento BQ24074 e regulador 3,3 V | 82 g |
| Corpo | ESP32-S3-MINI-1U, IMU principal, DRV8833, PCA9685, conversores, 2 SG90, bateria Tattu Long 2S 450 mAh, carenagem e fixadores | 154 g |
| Perna esquerda | Braço, biela, canela, ferragens, N20 HP, encoder e roda | 40 g |
| Perna direita | Conjunto espelhado | 40 g |
| Total | Duas baterias incluídas | 316 g |

A cabeça executa visão, comunicação e missão. O corpo mantém o equilíbrio local mesmo quando a câmera, a rede ou a comunicação falham. A cabeça inicia a comunicação SPI. O corpo recebe metas de velocidade, giro, altura e modo. Os seis contatos são +5 V, GND, MOSI, MISO, SCLK e CS. Modele a cabeça rigidamente fixada ao chassi durante a marcha, com opção de removê-la entre episódios. Não transfira o controle crítico para a cabeça.

Dimensões em largura × profundidade × altura. Robô neutro 131 × 83 × 176 mm até a antena. Cabeça 70 × 78 × 54 mm com antena. Corpo 89 × 83 × 40 mm. A carenagem envolve os 8 mm inferiores da cabeça. Folga nominal de 0,6 mm. Quatro pares de ímãs e três guias. A retenção física e as placas ainda precisam de validação.

A placa da cabeça mede 51 × 56 mm. A célula reservada mede 35 × 25 × 6 mm e fica sob a placa. A placa do corpo mede 62,5 × 25,4 mm. A ponte H ocupa 18,5 × 16,3 mm. A bateria central de 61 × 16 × 15 mm entra pela traseira. A IMU do corpo fornece a atitude para o controle. A IMU da cabeça é auxiliar.

## 3. Referenciais e medidas

Use metros, kg, segundos, radianos, N e N·m. Defina o piso em z = 0, gravidade (0, 0, −9,81), +X para a frente da câmera, +Y para a esquerda do robô, +Z para cima. Avanço positivo, giro positivo à esquerda, pitch positivo quando o topo se inclina para a frente em torno de +Y. O quaternion de identidade em MuJoCo é (1,0,0,0).

Na pose nominal, transforme um ponto do CAD em mm com (x,y,z) = (−Ycad, Xcad, Zcad − 4) / 1000. O piso do arquivo está em Zcad = 4 mm. Os nomes históricos D/E do CAD não definem os sinais. Pela convenção física acima, Xcad positivo vira o lado esquerdo. Use os nomes left/right do JSON e teste a direção na tela.

A origem do tronco é o ponto médio do eixo dos quadris, em (0, 0, 111) mm. No XML use pos="0 0 0.111". A cabeça tem origem 11 mm acima desse ponto. O eixo das rodas está a 30 mm do piso. A distância lateral entre os centros dos pneus é 121 mm. A largura externa de 131 mm inclui os cubos. Raio nominal 30 mm, banda de rodagem 8 mm. O centro de cada roda está a ±60,5 mm da linha central.

### Quatro barras por lado

Defina s = +1 para esquerda e −1 para direita. A tabela usa mm na pose nominal. A coluna y indica o plano de referência do elo. Os pivôs são linhas paralelas a Y, portanto as distâncias cinemáticas são as projeções no plano XZ.

| Ponto | x | y | z sobre o piso | Função |
|---|---:|---:|---:|---|
| A | 0 | s × 42 | 111 | Servo, início do braço ativo |
| B | −16 | s × 52 | 72 | Articulação passiva entre braço e canela |
| C | −28 | s × 52 | 72 | União da canela com a biela |
| D | −25 | s × 47 | 97 | Pivô da biela fixo no chassi |
| E | 0 | s × 60,5 | 30 | Centro da roda e eixo motriz |

AB = 42,154 mm, BC = 12 mm, CD = 25,179 mm, DA = 28,653 mm e BE = 44,944 mm em projeção. Use as coordenadas exatas para gerar o modelo. A e D são fixos entre si. B, C e E pertencem à mesma canela rígida. A biela fica atrás. Não adicione uma junta entre B e E além da rotação da roda em E.

### Árvore MJCF sugerida

Crie o tronco com freejoint. Para cada lado, use os seguintes deslocamentos locais em mm, convertidos para metros ao gerar XML. Todos os corpos têm orientação identidade em q = 0 e juntas hinge com eixo local (0,1,0).

| Filho | Pai | Deslocamento local (x, y, z) | Articulação |
|---|---|---|---|
| head | trunk | (0, 0, 11) | fixa |
| arm | trunk | (0, 42s, 0) | A com servo |
| shin | arm | (−16, 10s, −39) | B livre |
| wheel | shin | (16; 8,5s; −42) | E motorizada e sem limite angular |
| guide | trunk | (−25, 47s, −14) | D livre |

Feche o laço em C com uma restrição equality/connect por lado, usando dois sites inicialmente coincidentes. No referencial de shin, C = (−12, 0, 0) mm. No referencial de guide, C = (−3, 5s, −25) mm. A coordenada lateral compensa a separação entre as chapas. Evite weld em C, pois bloquearia a rotação. Monitore os resíduos e o condicionamento, já que a geometria planar pode gerar restrições redundantes. Não aplique atuadores em B, C ou D.

Para a roda, use cilindro de raio 0.030 e meia largura 0.004 com eixo ao longo de Y. O cilindro do MuJoCo começa em Z. Verifique o eixo após a rotação. Comece com colisão roda–piso e geometrias simples de proteção para detectar quedas. Exclua contatos espúrios entre peças contíguas. Não use o casco visual inteiro como um único colisor convexo.

### Poses de referência extraídas da V7

| Pose | Servo A relativo ao neutro | E atrás de A | Distância vertical A–E | Altura total |
|---|---:|---:|---:|---:|
| Estendida | −15,994° | 5,440 mm | 86,836 mm | 181,836 mm |
| Neutra | 0° | 0 mm | 81 mm | 176 mm |
| Comprimida | +12,800° | 1,013 mm | 72,962 mm | 167,962 mm |

Curso vertical amostrado de 13,874 mm, aproximadamente 13,9 mm. A altura pressupõe duas rodas no piso e o corpo nivelado. O intervalo acima corresponde à animação com margem, não a batentes físicos nem a pulsos PWM calibrados. O eixo também se desloca longitudinalmente. Não modele a perna como uma junta prismática vertical. Gere uma tabela contínua de cinemática direta e use o ramo que passa pela pose neutra. Não interpole a posição de cada elo de forma independente. Use as três poses do JSON como testes. Ao iniciar uma pose flexionada, inicialize também as juntas passivas e ajuste a altura do tronco.

## 4. Dinâmica inicial

As massas incluem PLA maciço equivalente a 1,24 g/cm³, fixadores, eletrônica e cabos estimados. Não há pesagem nem tensores de inércia medidos. Os dois SG90 já estão no corpo. Uma divisão provisória para cada lado, em gramas, é braço 5, biela 2, canela com motor 21,66 e roda 11,34. A soma é 40 g. O motor de 11 g já faz parte da canela.

Para começar com pernas travadas, agregue as massas não rotativas das duas pernas ao corpo e mantenha duas rodas independentes. Massa suspensa agregada de 0,29332 kg e duas rodas de 0,01134 kg. Se modelar a cabeça separadamente, desconte seus 0,082 kg desse agregado. Não atribua toda a massa ao eixo do quadril. Distribua os componentes por suas posições, estime os tensores por primitivas e aplique o teorema dos eixos paralelos. Mostre o centro de massa e o ponto de equilíbrio calculados para cada altura. Verifique os momentos principais e a simetria lateral. O alvo de pitch pode precisar de uma compensação diferente de zero.

### Rodas e servos

- Dois Pololu 5161 HP 6 V com redução de aproximadamente 51,446:1 e encoder incremental em quadratura. Referência sem carga de 590 rpm, cerca de 61,8 rad/s. Com raio de 30 mm isso equivale a 1,85 m/s sem carga. Comece com comandos menores que 0,2 m/s.
- A referência teórica de rotor bloqueado é 0,86 kgf·cm, aproximadamente 0,0843 N·m no eixo de saída, e 1,6 A por motor. Nunca use o torque de bloqueio como limite contínuo. A bateria 2S é a fonte do conversor. O modelo do N20 considera 6 V nos terminais.
- Para o primeiro estudo, limite o torque de cada roda a ±0,025 N·m como hipótese conservadora a validar. Depois modele tensão, força contraeletromotriz, corrente, atrito, folga, queda no driver, inércia refletida e saturação. Não multiplique novamente pela redução um torque já referido à saída. Use torque na junta para que a reação atue na canela. Proíba força externa estabilizadora no tronco.
- O encoder fornece 12 contagens por volta do motor com ambas as bordas dos dois canais já incluídas. Aproximadamente 617,35 contagens por volta da roda, ou 0,305 mm por contagem ideal. Não multiplique por quatro novamente. Modele quantização, janela de estimação e ruído. A rotação medida é relativa à canela. Para odometria com flexão inclua a rotação da canela e o deslocamento do eixo.
- Os SG90 recebem posição, têm malha interna e não fornecem leitura externa de ângulo no modelo básico. Diferencie alvo e posição real. Comece com um servo PD saturado, limites de velocidade e atraso configuráveis. Meça torque sustentado, tempo de resposta, zona morta e folga antes de afirmar viabilidade. A polaridade elétrica pode ser espelhada. O PCA9685 gera os sinais de comando.

## 5. Estratégia de controle

### Etapa A — equilíbrio em altura fixa

Use um cenário com gravidade e atrito, sem apoio oculto. Comece de preferência com uma versão planar para depurar sinais e depois valide em 3D livre. Sugestões iniciais de simulação, todas configuráveis, são passo físico de 1 ms, controle de pitch a 250 Hz, velocidade a 50 Hz e comandos de altura a 50 Hz. Diferencie tempo simulado de tempo de parede. Verifique convergência com passo de 0,5 ms.

1. Gere uma queda com controle desligado. Incline o conjunto inteiro em torno do eixo das rodas sem penetrar o piso. Registre +3° e −3°.
2. Defina θ como pitch positivo para a frente e q como velocidade angular positiva em torno de +Y. Defina o torque positivo nas duas juntas para rolar em +X. Confirme os sinais com pequenos pulsos antes de ajustar ganhos.
3. Ajuste primeiro o PD interno. Use e = θ − θ_ref e torque comum u = Kp·e + Kd·q + Ki·integral(e). Comece com Ki = 0. Se o robô cai para a frente, a roda deve avançar para trazer a base sob o centro de massa. Confirme o sinal no simulador. Derive pelo giroscópio filtrado e não pela diferença bruta do erro.
4. Aplique limites de torque, anti-windup, limites de inclinação e reinicialização dos integradores em queda. Introduza integral apenas se o erro persistente justificar. Não trate os ganhos do simulador como ganhos prontos para o protótipo.
5. Use velocidade média das rodas para estimar avanço. A malha externa PI converte v_ref − v em θ_ref limitado, somado ao pitch de equilíbrio. Comece com limite de ±3°. Adicione uma malha lenta de posição se precisar segurar o ponto de parada. Equilibrar pitch sozinho não elimina deriva.
6. Controle de direção por torque diferencial. Com rodas positivas para a frente e yaw positivo para a esquerda, τ_esq = u − Δ e τ_dir = u + Δ. Limite Δ à margem restante após alocar u. A estabilidade tem prioridade sobre o giro.
7. Primeiro use o estado ideal como referência de depuração. Depois, no controlador realista, leia somente giroscópio, acelerômetro, encoders e comandos disponíveis. Inclua viés, ruído e atraso. Implemente filtro complementar e teste aceleração longitudinal. Use a orientação verdadeira somente para avaliar o estimador.

### Etapa B — pernas e equilíbrio variável

Ative os quatro elos, inicialmente com servos em zero. Compare a resposta com a versão rígida. Faça transições simétricas lentas, com perfil suave de dois a quatro segundos. Recalcule o equilíbrio em função da altura, inclua o movimento horizontal da roda e monitore forças de contato, saturação dos servos e erro em C. Introduza assimetria apenas depois. No piso plano, pernas em alturas diferentes exigem inclinação lateral da carroceria, deformação ou perda de contato. Não fixe simultaneamente o tronco nivelado e os dois pneus no chão. Teste primeiro um pequeno desnível sob uma roda.

### Etapa C — LQR e aprendizado

Linearize em torno de equilíbrios encontrados numericamente. Comece com estado longitudinal [posição, velocidade, pitch, taxa de pitch], torque comum como entrada e controle diferencial separado. Verifique controlabilidade, discretização, polos e validade local. Compare PD/PID e LQR nas mesmas sementes. Use ganhos por altura se necessário. Só depois considere PPO, preferencialmente como correção residual limitada. Mantenha observações compatíveis com os sensores reais, penalize queda, deriva, erro de velocidade, energia, oscilações e saturação. Separe sementes de treino e avaliação. Não use aprendizado para mascarar sinais trocados ou restrições inválidas.

## 6. Validação e entregas

Metas iniciais de engenharia para o simulador, ainda sem resultados experimentais.

| Teste | Meta proposta |
|---|---|
| Geometria | Erro de posição de E abaixo de 0,2 mm nas três poses de referência. Registrar resíduo de C em movimento |
| Queda livre | Confirmar queda sem controle a partir de ±3° e ausência de travas artificiais |
| Equilíbrio | A partir de ±3°, retornar a ±1° do equilíbrio em até 2 s e permanecer estável por 30 s |
| Parado | Após acomodação, RMS de pitch abaixo de 1° e deriva menor que 10 cm em 30 s |
| Movimento | Degraus de +0,15 e −0,15 m/s, parada e giro nos dois sentidos. Medir erro e saturação |
| Flexão | Três ciclos simétricos sem queda. Registrar contatos das rodas e picos de torque dos SG90 |
| Robustez | Repetir com massa ±15%, atrito variável, atraso e impulsos externos graduais. Informar taxa de sucesso e limites |

Defina queda, por exemplo, como inclinação absoluta superior a 35° ou contato do casco com o piso. Use tempo máximo do episódio, semente fixa e reset determinístico. Na perda de comunicação, reduza as referências de velocidade e giro a zero mantendo o equilíbrio local. Separe isso do desligamento dos atuadores por queda. Não habilite hardware real nesta etapa.

Entregue um ambiente Python reproduzível com versão do MuJoCo registrada, MJCF simples e articulado, controladores independentes do simulador, parâmetros com unidades, testes automatizados, execução sem interface, visualizador e vídeo. Registre CSV e gráficos de pitch, referência, velocidade, posição, yaw, altura, torques, contatos, erros de fechamento e tensão estimada. Inclua README com comandos reais executados e limitações. Mantenha a fonte CAD intacta e registre hipóteses em arquivo separado.

## 7. Fontes e rastreabilidade

- Geometria e poses extraídas do R180-V7-Embutido.FCStd, simulação “02 • Curso com margem”, quadros 60, 181 e 1. O guia visual registra as hipóteses de peso.
- Motor e encoder — https://www.pololu.com/product/5161
- Roda — https://www.pololu.com/product/1420/specs
- MJCF e restrições — https://mujoco.readthedocs.io/en/stable/XMLreference.html#equality-connect
- Simulação e controle — https://mujoco.readthedocs.io/en/stable/programming/simulation.html
