# Robótica Móvel do Zero: das matrizes ao movimento

Continuação de [Robótica do Zero](../README.md). O braço 3R da série anterior tinha uma base fixa. Agora a própria base anda, gira, desliza lateralmente ou se equilibra. Antes de treinar qualquer política de RL, vamos prever esses movimentos à mão, controlá-los e conferir o que acontece na simulação.

## Roteiro

```mermaid
flowchart LR
  F["01 · Física: do torque ao movimento"] --> M["02 · Mecânica: contato e inércia"]
  M --> S["03 · Espaço de estados: modelo e controle"]
  S --> D["04 · Duas rodas: diferencial"]
  D --> A["05 · Quatro rodas: Ackermann"]
  A --> O["06 · Quatro rodas: Mecanum"]
  O --> B["07 · Duas rodas com pernas: equilíbrio"]
  B --> R8["08 · R180: do modelo ao PID"]
  R8 --> R9["09 · Sensores e EKF"]
  R9 --> R10["10 · LQR e MPC"]
  R10 --> R11["11 · PPO e terrenos"]
  R11 --> R12["12 · Pernas articuladas"]
  R12 --> R13["13 · Uma rede para tudo"]
```

| Episódio | Conta à mão | Experimento |
| --- | --- | --- |
| 01 · [Do torque ao movimento](artigos/01-do-torque-ao-movimento.md) | Unidades, `F = ma`, torque, raio da roda e perda viscosa | Mesmo torque, massas diferentes; comparar modelo e simulação |
| 02 · [Quando o chão decide o movimento](artigos/02-o-chao-decide.md) | Diagrama de corpo livre, peso, normal, atrito, centro de massa e inércia | [Mesma entrada, dois pisos; patinagem medida no MuJoCo](02-aderencia-patinagem/) |
| 03 · [Espaço de estados sem mistério](artigos/03-espaco-de-estados.md) | Estado, entrada e saída; derivar A/B/C/D, discretizar e linearizar perto de uma condição | Degrau em malha aberta, PI/PID com saturação e realimentação de estado |
| 04 · [Duas rodas diferenciais](artigos/04-duas-rodas-diferencial.md) | Rodas → velocidade da base → pose → matriz do braço | Reta, giro no lugar e arco de 90°; comparar odometria com pose medida pelo simulador |
| 05 · [Quatro rodas com direção Ackermann](artigos/05-quatro-rodas-ackermann.md) | Modelo bicicleta, raio de curva e ângulos interno/externo | Reta e curva; comparar pose ideal e medida em simulação |
| 06 · [Quatro rodas omnidirecionais](artigos/06-omnidirecional-mecanum.md) | Mecanum em X, matriz roda↔chassi, posto e pseudoinversa | Avanço, movimento lateral e giro; testar saturação, assimetria e deriva |
| 07 · [Duas rodas com pernas](artigos/07-duas-rodas-com-pernas.md) | Pêndulo invertido, cinemática das pernas e linearização em torno do equilíbrio | Comparar PD e LQR com empurrão, saturação e mudança de altura; dois contatos primeiro |
| 08 · [R180: do modelo ao PID](08-r180-modelo-e-pid/) | Newton e Lagrange, linearização, alocação de polos e giro diferencial | Ficar em pé, parar, virar e seguir um caminho no MuJoCo |
| 09 · [R180: sensores e EKF](09-r180-sensores-e-ekf/) | Odometria, jacobianos do filtro, Q e R | Pilotar pela estimativa; injetar falhas de encoder e giroscópio |
| 10 · [R180: LQR e MPC](10-r180-lqr-e-mpc/) | Riccati, LQG e programa quadrático | Comparar LQR, MPC linear e não linear lendo sensores simulados |
| 11 · [R180: PPO e terrenos](11-r180-ppo/) | Recompensa, vantagem e correção limitada do LQR | Robôs sorteados, rampa, lombada, piso desigual e empurrão |
| 12 · [R180: pernas articuladas](12-r180-pernas/) | Quatro barras em cinco linguagens, perna como mola | Subir e descer em equilíbrio |
| 13 · [R180: uma rede para tudo](13-r180-rede-unica/) | Política condicionada ao pedido | Uma rede para equilíbrio, posição, rumo e altura, no plano e nos terrenos |

Nas referências visuais há também um hexápode. Ele é outro tipo de robô: o episódio 07 usa **duas pernas articuladas, cada uma com uma roda na ponta**, começando sem saltos e com ambos os contatos no chão.

## As três matrizes que vamos distinguir

- **Transformação homogênea:** diz onde está a base ou a ferramenta. `T_mundo_ponta = T_mundo_base · T_base_montagem · A1 · A2 · A3`.
- **Matriz cinemática ou Jacobiano:** converte velocidades das rodas/juntas em velocidades da base, do pé ou da ferramenta, conforme o modelo.
- **Espaço de estados:** diz como o estado evolui sob uma entrada. `s_dot = f(s,u)`; no modelo linear, `s_dot = A s + B u` e `y = C s + D u`. Os fatores `A1…A3` da cadeia do braço não são a matriz `A` do modelo de controle.

Usamos +x para frente, +y para a esquerda e +z para cima no referencial da base. Ângulo positivo de guinada gira de +x para +y. Internamente, metros, segundos e radianos.

## Como vamos verificar cada laboratório

1. Derivar um caso simples à mão, com hipóteses e unidades explícitas.
2. Rodar os mesmos vetores de teste em Python, C, C++, Rust e Go.
3. Usar MuJoCo e Gazebo para experimentos com dinâmica e registrar versão, parâmetros e tolerância. Comparar com a pose independente do simulador, não com odometria em malha aberta calculada do próprio comando.
4. Separar no relatório **referência analítica**, **resultado de simulação** e **validação física**. Animação didática não conta como execução do simulador.
5. Preparar artigo, post, diagramas e animação com o código da aula. Só introduzir RL depois de ter controladores de referência e métricas de comparação.

### Referências

- [Modern Robotics, capítulo 13: robôs móveis e manipulação móvel](https://modernrobotics.northwestern.edu/chapters/chapter13/)
- [Modern Robotics: Mecanum e cinemática omnidirecional](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-2-omnidirectional-wheeled-mobile-robots-part-1-of-2/)
- [MIT Underactuated Robotics: pêndulo invertido e controle](https://underactuated.csail.mit.edu/acrobot.html)

## Ilustrações em movimento

![Quatro bases em movimento: diferencial, Ackermann, Mecanum e bípede sobre rodas](artigos/assets/quatro-bases.gif)

São esquemas animados, não capturas de simulação.

## Laboratórios disponíveis

- [R180](r180/): projeto completo de um bípede sobre rodas, com CAD, simulação em MuJoCo, testes, cadernos de teoria e políticas treinadas. É a base dos episódios 08 a 13. Os cadernos usam Python; só a conta das quatro barras tem versão nas cinco linguagens. Ainda não há roteiro do Gazebo.

  [![R180 no CAD](r180/imagens/cad-robo.png)](r180/README.md)
 
- [Mecanum em X](06-mecanum/): 145 verificações em cinco linguagens, mais testes de reta, lateral e giro.

- [Direção Ackermann](05-ackermann/): 90 verificações em cinco linguagens; reta e curvas no MuJoCo e roteiro headless do Gazebo.

- [Forças e movimento](01-forcas-e-movimento/): quatro casos iguais em Python, C, C++, Rust e Go; MuJoCo validado para o sistema reduzido com junta prismática. No [Gazebo reduzido](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49941783543/job/153931434831), velocidade de 1,9958 m/s em regime para 2,0000 m/s previstos; não testa a resposta de 1 s.
- [Cinemática das três bases com rodas](cinematica/): dez casos de referência executados em cada uma das cinco linguagens. Esses testes são matemáticos, não medições de contato.

- [Mecânica e controle](mecanica-controle/): carga nos eixos, Euler e comparação de controladores, com paridade nas cinco linguagens.
- [Equilíbrio e perna 2R](equilibrio/): três casos por linguagem; a inclinação pode estabilizar sem a base parar.

- [Quatro modelos verificados no MuJoCo, com capturas](simuladores/mujoco.md). As capturas são do MuJoCo.

- [Gazebo Harmonic, base diferencial](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49941229603/job/153929497652): pose independente publicada pelo mundo; 0,1503 m/s medidos para 0,150 m/s comandados em linha reta. Os outros cenários de Gazebo ainda não constam como validados.

Os textos acima podem ser lidos na ordem. Resultados de simulação física, limitações e tolerâncias ficam no laboratório correspondente.
