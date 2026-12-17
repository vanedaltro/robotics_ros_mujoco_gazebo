# Robótica Móvel do Zero 02: quando o chão decide o movimento

Uma roda pode girar rápido e o robô quase não sair do lugar. No primeiro episódio assumimos rolamento sem escorregamento; agora vamos descobrir em que condições vale fazer essa suposição.

## Desenhe o corpo livre antes de abrir o simulador

```text
                      ↓ peso mg (centro de massa)
                ┌───────────────────┐
                │       chassi      │
                └───────────────────┘
               roda                roda
             ↑ N_trás           ↑ N_frente
     ──────────┴───────────────────┴──────── chão
        → F de tração nos contatos motrizes
```

**Peso** é uma força em newtons. **Massa** mede quanto o robô resiste a mudar de velocidade. **Inércia rotacional** mede quanto uma peça resiste a mudar sua rotação. **Normal** é a força perpendicular ao piso. A soma das normais num piso plano, sem aceleração vertical, é o peso; a parte suportada pelas rodas motrizes não precisa ser todo o peso.

![Como a posição do centro de massa redistribui a força normal entre os eixos](assets/forcas-no-chao.png)

## Um cálculo que cabe no papel

Imagine que as rodas motrizes juntas sustentam 12 N. Se o coeficiente de atrito estático é 0,5, no modelo simples o limite combinado de força tangencial é 6 N, supondo o mesmo coeficiente em ambos os contatos. Uma exigência de 4 N cabe; uma de 8 N não cabe sem escorregar. Se há força lateral ao mesmo tempo, ela também usa parte do limite de aderência. No simulador, o modelo de atrito pode representar essa combinação de outro modo.

Use dois sinais diferentes:

- **Roda:** velocidade periférica calculada de seu encoder, `r·ω`.
- **Chassi:** velocidade longitudinal medida no mundo e projetada no eixo local +x.

Em linha reta, concordam no ideal. Compare cada roda com a velocidade longitudinal do **seu próprio** contato se o chassi estiver girando. O nosso laboratório primeiro mantém a reta justamente para não misturar deslizamento com geometria de curva.

## Por que o braço muda o resultado?

O braço levantado ou estendido muda o centro de massa. Num exemplo estático com dois apoios, entre-eixos de 0,60 m e peso de 30 N, se o centro de massa está a 0,20 m do apoio traseiro, o equilíbrio de torque em torno dele dá `N_frente × 0,60 = 30 × 0,20`. Assim a frente sustenta 10 N e a traseira 20 N. Se o braço deslocar o centro de massa para 0,40 m, os valores se invertem.

Se apenas a traseira traciona e o coeficiente é 0,5, a capacidade ideal da traseira passa de 10 N para 5 N. A matriz diz onde o braço está; o balanço de forças e torques explica por que a mesma base agora perde aderência mais cedo. A conta é estática; uma arrancada também pode transferir carga.

## Laboratório

Mantemos velocidade inicial, raio, massa, torque e janela de medição iguais. Mudamos apenas a aderência do piso ou a posição do braço. Medimos deslocamento, `r·ω − v_x` e normais quando disponíveis. A primeira corrida é de controle, com torque baixo; a segunda busca o início do deslizamento. Não comparamos valores de parâmetros de atrito entre motores de simulação como se fossem medições do mesmo pneu real.

O [código nas cinco linguagens](../mecanica-controle/) verificou a troca de carga de 10/20 N para 20/10 N e o limite estático traseiro de 10 N para 5 N. Este resultado é do cálculo estático, não uma medição de patinagem.

**Conclusão:** não basta saber girar a roda. É o contato que transmite a força ao chão. No episódio seguinte, guardamos posição e velocidade em um vetor de estado e passamos a usar a medida para corrigir o torque.

[Roteiro da série](../README.md)
