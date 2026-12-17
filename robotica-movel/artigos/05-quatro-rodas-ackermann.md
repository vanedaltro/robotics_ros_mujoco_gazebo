# Robótica Móvel do Zero 05: por que o carro não gira no lugar?

No carrinho diferencial, podemos girar as rodas em sentidos opostos e girar no lugar. Neste carro, as rodas traseiras apontam para a frente e as dianteiras esterçam. Se o carro estiver parado, virar o volante muda a orientação das rodas, não a do chassi.

## A bicicleta escondida no carro

Coloque uma roda virtual no meio de cada eixo. Defina L como entre-eixos, δ como esterço virtual, e v como velocidade no centro do eixo traseiro. Em piso plano, baixa velocidade e sem deslizar lateralmente:

```text
x_dot = v cos(θ)
y_dot = v sin(θ)
θ_dot = v tan(δ)/L
R = L/tan(δ)       (raio assinado; δ=0 é movimento reto)
```

Por exemplo: L=0,60 m, δ=30°, v=0,20 m/s. O raio é 1,039 m e a guinada é 0,192 rad/s, cerca de 11,0°/s. A posição do braço vem da mesma composição de matrizes do episódio anterior. O que mudou foi a regra que gera θ.

## As duas rodas não viram igual

Para uma curva à esquerda de raio R>0 e bitola b, a roda interna está a R−b/2 do centro instantâneo de rotação e a externa a R+b/2, quando medimos ao longo do eixo traseiro. Use `atan(L/(R−b/2))` para a interna e `atan(L/(R+b/2))` para a externa. Com b=0,30 m e o raio acima, obtemos cerca de 34,0° dentro e 26,8° fora. Em curva à direita, trocam os lados e o sinal do esterço. O modelo bicicleta com um δ virtual evita ajustar as duas rodas na equação de pose, mas o desenho 3D e o simulador podem representar as duas.

## Controle e teste

Separe PID de velocidade e comando de esterço. No caminho curvo, um seguidor gera a curvatura desejada, depois `δ=atan(L·curvatura)`. Limite o ângulo e a taxa de esterço, senão o simulador recebe um comando que o mecanismo não consegue seguir. Teste v=0, reta e arco, usando pose de mundo independente. Em alta velocidade ou com derrapagem, precisamos de dinâmica de pneus; o modelo bicicleta cinemático não prevê forças laterais.

![Captura da pose inicial renderizada no MuJoCo](../simuladores/assets/mujoco-ackermann.png)

Compare o raio ideal com a posição e a guinada medidos. [Resultados e como executar](../simuladores/mujoco.md).

[Roteiro](../README.md) · [Cinemática diferencial e Ackermann de Lynch e Park](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-3-1-modeling-of-nonholonomic-wheeled-mobile-robots/)
