# Robótica Móvel do Zero 07: duas pernas com rodas e um corpo que precisa se equilibrar

Agora não há rodinha de apoio. Cada perna tem uma roda na ponta. Se o robô inclina para a frente, precisa deslocar as rodas para manter o apoio sob o corpo. A pose da base sozinha já não descreve o problema.

## A sequência mais fácil para aprender

1. **Trave as pernas numa altura.** Comece com movimento no plano sagital, dois contatos no chão e sem curvas. Use posição, velocidade, inclinação do tronco e velocidade angular como estados reduzidos.
2. **Derive o pêndulo invertido.** Como intuição, sem motor e com pivô fixo, para pequena inclinação φ medida a partir da vertical, `φ_ddot ≈ (mgℓ/I)φ`. O sinal positivo faz um desvio pequeno crescer. O robô real não tem pivô fixo: as rodas andam, o torque reage sobre o tronco e as equações são acopladas.
3. **Controle e compare.** Teste PD de inclinação, depois LQR da linearização local com os quatro estados. Aplique o mesmo empurrão, limite de torque e critério de queda. Um PD que mantém o ângulo não necessariamente mantém posição; o LQR permite penalizar os dois.
4. **Destrave as pernas.** A posição do centro de cada roda vem da cadeia de matrizes daquela perna. Meça o efeito da altura no centro de massa, na inércia e no equilíbrio. Compare o mesmo controlador em duas alturas; depois avalie mudar os ganhos conforme a altura. Mudar os ganhos é uma hipótese a testar, não garantia de estabilidade global.

## A matriz ainda aparece, mas agora há contato

```text
T_mundo_roda = T_mundo_tronco · T_tronco_quadril · A_quadril · A_joelho · T_fixação_roda

M(q) q_ddot + h(q,q_dot) = B(q) τ + J_contato(q)ᵀ λ
```

A primeira expressão dá a pose de uma roda. A segunda soma dinâmica, torques atuados e forças do chão. O Jacobiano do contato transforma velocidades das juntas em velocidades do ponto de contato; sua transposta leva as forças de contato para as coordenadas das juntas. Quando uma roda perde contato, mudam as restrições e o modelo linear de equilíbrio deixa de descrever bem aquele trecho.

## A comparação que merece virar gráfico

Use a mesma condição inicial, duração, perturbação, limites e critério de falha para os dois controladores. Anote pico de inclinação, recuperação, deslocamento da base, esforço de controle e queda. Marque se o teste foi com altura travada ou ativa. **Ainda sem RL:** primeiro queremos uma referência que diga se alguma política futura realmente melhorou algo.

No [modelo analítico reduzido](../equilibrio/), o PD corrigiu a inclinação, mas a base ainda andava a cerca de 0,179 m/s após 2 s. É um exemplo de por que medir apenas o ângulo não basta. A cinemática 2R e os três casos deram resultados equivalentes nas cinco linguagens. Esse teste não é a execução física do bípede nem uma comparação com LQR.

![Captura da pose inicial renderizada no MuJoCo](../simuladores/assets/mujoco-bipede_rodas.png)

A pose é do bípede planar. As pernas ficaram na altura nominal durante o ensaio. [Resultados e como executar](../simuladores/mujoco.md).

[Roteiro](../README.md) · [MIT Underactuated Robotics: pêndulos e controle local](https://underactuated.csail.mit.edu/acrobot.html)
