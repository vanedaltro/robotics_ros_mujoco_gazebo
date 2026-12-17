# Robótica Móvel do Zero 04: duas rodas, um arco e uma matriz

Dois motores ligados à mesma base. Um gira mais rápido. Como descobrimos onde ficará a ponta do braço, sem mexer nas juntas?

## Da roda ao movimento

Visto de cima, +x local é para a frente e +y para a esquerda. Use r para o raio da roda, b para a distância entre as linhas de rolamento e ωE/ωD positivos ao rolar para a frente. A velocidade linear de cada roda é r vezes sua velocidade angular. A média dá a translação do ponto médio do eixo; a diferença, dividida por b, dá a guinada:

```text
[v] = r/2 × [ 1      1   ] [ωE]
[w]          [−2/b   2/b ] [ωD]

x_dot = v cos(θ),   y_dot = v sin(θ),   θ_dot = w.
```

Aqui a matriz muda o tipo de informação: entra velocidade de roda, sai velocidade do chassi. Em seguida integramos no tempo. A restrição de rolamento ideal é velocidade lateral local nula. Isso não impede ir para outro ponto lateral no mapa, só impede fazer esse movimento instantaneamente sem mudar a orientação primeiro.

## Caso manual: curva de 90°

Com r=0,05 m, b=0,30 m e rodas a +2/+4 rad/s, temos v=0,15 m/s e w=1/3 rad/s. O raio é v/w=0,45 m. Se a base começar no (0,0) voltada para +x e mantiver os comandos por 3π/2 s, gira +90° e chega a (0,45; 0,45) m. As duas rodas percorrem arcos de raios diferentes. Comece também com duas verificações simples: rodas iguais produzem reta; rodas opostas de igual módulo produzem giro no lugar.

Se a montagem é centrada e a ponta do braço travado está a (0,30;0;0,30) m no frame da base, o giro transforma o avanço local de 30 cm em +30 cm no eixo y do mundo. A ponta chega a (0,45;0,75;0,30) m. Para calcular a curva completa, usamos a matriz de pose em cada instante.

## Controle e teste

Use uma malha interna PI para velocidade por roda, observando saturação e anti-windup. Acima dela, um seguidor de trajetória gera v e w e usa a matriz inversa para pedir velocidades às rodas. Em baixa velocidade, compare a previsão integrada com a pose de mundo do simulador. Separe aceleração inicial, erro de rastreio do motor e derrapagem antes de atribuir a diferença à matriz.

![Captura da pose inicial renderizada no MuJoCo](../simuladores/assets/mujoco-diferencial.png)

Compare os três ensaios da base diferencial com o caso ideal. [Resultados e como executar](../simuladores/mujoco.md).

[Roteiro](../README.md) · [Cinemática diferencial e Ackermann de Lynch e Park](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-3-1-modeling-of-nonholonomic-wheeled-mobile-robots/)
