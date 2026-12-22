# Robótica Móvel do Zero 04: duas rodas, um arco e uma matriz

O motor da esquerda gira a 2 rad/s e o da direita a 4 rad/s. O robô vira para que lado? E por que a posição que ele calcula pelos encoders não bate exatamente com a posição que o simulador vê? Vamos fazer a conta à mão e depois comparar as três trajetórias: **comando**, **odometria** e **pose no mundo**.

![Dois motores sobre o mesmo eixo: onde o raio da roda, a bitola e o sinal de cada roda entram nas equações](assets/ep04-matriz-rodas.png)

## 1. A média faz avançar. A diferença faz virar.

O robô tem duas rodas motrizes, uma de cada lado. A origem da base está no meio do eixo. Visto de cima, +x local é para a frente, +y local é para a esquerda, e girar para a esquerda dá guinada positiva. Chamamos de r o raio da roda e de b a **bitola**, medida de uma linha de rolamento até a outra, não a largura externa do chassi.

![Vista lateral animada: roda motriz, chassi e rodízio anterior; o carrinho percorre 30 cm em 3 s](assets/ep04-vista-lateral.gif)

Na reta ideal, as duas rodas recebem +2 rad/s: com raio de 5 cm, o carrinho avança a 10 cm/s e percorre 30 cm em 3 s. De lado, uma roda motriz esconde a outra porque ambas estão no mesmo eixo. O rodízio da frente sustenta a base e não recebe comando. A bitola de 30 cm é medida de um lado ao outro, na vista de cima; os 30 cm da animação são distância percorrida.

Num piso ideal, sem patinagem, uma roda que gira a ω rad/s avança a r · ω m/s. Com a base andando a v e girando a w, a roda esquerda, que fica do lado de dentro de uma curva à esquerda, anda a v − w·b/2. A direita anda a v + w·b/2. Some as duas para descobrir v, subtraia direita menos esquerda para descobrir w:

| Linha da matriz | Coluna da roda esquerda (ωE) | Coluna da roda direita (ωD) |
| --- | ---: | ---: |
| Avanço (v) | r/2 | r/2 |
| Guinada (w) | −r/b | +r/b |

Para multiplicar, use o vetor das rodas na ordem (ωE, ωD). Multiplique cada coeficiente pela velocidade da sua coluna e some:

- **Avanço:** v = (r/2) · ωE + (r/2) · ωD.
- **Guinada:** w = (−r/b) · ωE + (r/b) · ωD.

A primeira linha tira a média; a segunda mede quanto uma roda ganha da outra. No código, a ordem é **esquerda, direita** e a convenção é giro positivo de roda = avanço. Em hardware, se um encoder vier com sinal invertido por causa da montagem, corrija isso antes de preencher o vetor.

![Animação do modelo ideal comparando reta, giro no lugar e curva de 90 graus](assets/ep04-reta-giro-curva.gif)

| Movimento | Rodas E / D (rad/s) | v (m/s) | w (rad/s) | Resultado ideal |
| --- | ---: | ---: | ---: | --- |
| Reta | +2 / +2 | 0,10 | 0 | 0,30 m em 3 s |
| Giro no lugar | −3 / +3 | 0 | +1 | 90° em π/2 s |
| Curva à esquerda | +2 / +4 | 0,15 | +1/3 | (0,45; 0,45) m e 90° em 3π/2 s |

## 2. Faça a curva de 90° à mão

Com r = 0,05 m, b = 0,30 m e rodas a +2 e +4 rad/s, as velocidades lineares são 0,10 m/s e 0,20 m/s. Logo:

1. A velocidade do centro é (0,10 + 0,20)/2 = 0,15 m/s.
2. A guinada é (0,20 − 0,10)/0,30 = 1/3 rad/s.
3. O raio do arco do centro é R = v/w = 0,45 m. Os raios das rodas esquerda e direita são 0,45 − 0,15 = 0,30 m e 0,45 + 0,15 = 0,60 m.
4. Para girar π/2 rad, precisamos de (π/2)/(1/3) = 3π/2 ≈ 4,712 s. Partindo da origem e olhando para +x, o centro da curva está em (0; 0,45). Após um quarto de volta, o robô chega a **(0,45; 0,45) m**, mirando +y.

O mundo vê as velocidades pelas projeções ẋ = v·cos(θ), ẏ = v·sen(θ) e θ̇ = w. A roda convencional **não desliza de lado no modelo ideal**. O robô pode chegar a outro ponto lateral do mapa fazendo uma curva; não pode, porém, deslocar-se lateralmente em relação ao próprio chassi no mesmo instante. Essa é uma restrição não holonômica. [Lynch e Park, Modern Robotics](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-3-1-modeling-of-nonholonomic-wheeled-mobile-robots/).

**E o braço?** Se a montagem estiver centrada e a ponta travada em (0,30; 0; 0,30) m no frame da base, no fim da curva o avanço de 30 cm aponta para +y do mundo. A ponta prevista é (0,45; 0,75; 0,30) m. A operação é T(mundo←base) · T(base←montagem) · T(montagem←ponta). É uma transformação de coordenadas, não uma simulação de um braço montado no carrinho.

## 3. Controle: da trajetória de volta para as rodas

Se o controlador de trajetória pede v e w, invertemos a conta: ωE = (v − b·w/2)/r e ωD = (v + b·w/2)/r. Ao pedir v = 0,15 m/s e w = 1/3 rad/s, voltam 2 e 4 rad/s. Em um robô físico, uma malha por roda compara esses alvos com o encoder e aciona o motor. O PI com anti-windup do episódio anterior é uma opção para essa malha interna; aqui os experimentos usam o atuador de velocidade do simulador, não um novo PI de trajetória.

```mermaid
flowchart LR
    A["v e w desejados"] --> B["Matriz inversa"] --> C["Alvo de cada roda"]
    C --> D["Atuador de velocidade"] --> E["Rodas reais ou simuladas"]
    E --> F["Leituras angulares"] --> G["Odometria"]
    F -. "feedback em um controlador por roda" .-> D
    E --> H["Pose no mundo, medida independentemente"]
```

## 4. Laboratório: três trajetórias, três perguntas

1. **Comando ideal:** onde o robô deveria chegar se as rodas seguissem exatamente os alvos e rolassem sem patinar?
2. **Odometria das rodas:** integre os incrementos de ângulo realmente medidos. Por amostra, ΔsE = r·ΔφE, ΔsD = r·ΔφD, Δθ = (ΔsD − ΔsE)/b. O centro anda Δs = (ΔsE + ΔsD)/2 na direção do **meio** do passo: Δx = Δs·cos(θ + Δθ/2) e Δy = Δs·sen(θ + Δθ/2). O caderno [Odometria](../../teoria/04-odometria-e-incerteza.ipynb) compara essa escolha com outras e mostra como a incerteza cresce. A odometria usa as rodas observadas, não os comandos. Ainda pressupõe rolamento ideal.
3. **Pose mundial:** leia a posição e a orientação que o simulador calcula para o chassi, sem reconstruir a trajetória pelos encoders. É a referência independente **dentro do simulador**, não uma medição de um robô físico.

![Comparação em MuJoCo: posição na reta, guinada no giro e trajetórias no arco](assets/ep04-mujoco-odometria.png)

| Ensaio em MuJoCo | Comando ideal amostrado | Via rodas medidas | Pose no mundo |
| --- | ---: | ---: | ---: |
| Reta: avanço | 30,00 cm | 28,98 cm | 27,66 cm |
| Giro: guinada | 90,01° | 87,11° | 81,19° |
| Curva: posição final | (45,00; 44,99) cm | (44,95; 43,52) cm | (44,10; 40,85) cm |
| Curva: guinada final | 89,99° | 88,03° | 85,17° |

Na curva, comando e odometria ficaram a **1,47 cm** um do outro. A partida explica parte da diferença, mas o erro de rastreio das rodas continuou ao longo do ensaio. Odômetro e pose mundial terminaram separados por mais **2,81 cm** e **2,87°**. Esse segundo desvio mostra onde a hipótese de rolamento ideal já não descreve exatamente o contato do modelo. Ele **não isola** patinagem: envolve também a geometria efetiva do contato e a influência do rodízio. São duas distâncias entre pares de pontos, não parcelas escalares para somar.

A pose é relativa ao início de cada trecho após 0,5 s de assentamento. A física roda a 1 ms; as durações são arredondadas para passos inteiros. Isso explica por que o alvo amostrado no giro é 90,01° e no arco é 89,99°, embora o gabarito contínuo seja 90°. O ensaio anterior usava pose absoluta no mundo; para comparar estes três estimadores, zere os referenciais no mesmo ponto.

![Captura do modelo diferencial no fim da curva no MuJoCo. O braço não faz parte do ensaio](assets/ep04-mujoco-curva.png)

**Conclusão:** antes de ajustar o controlador, descubra **onde** a diferença apareceu. Se está entre comando e ângulo medido, investigue o rastreio da roda. Se aparece entre odometria e posição independente, revise as hipóteses do modelo e do contato antes de atribuir a uma causa específica. Na próxima aula, quatro rodas com direção Ackermann mudam a geometria da curva.

[Código e reprodução](../04-base-diferencial/) · [Bancada Gazebo](../04-diferencial-gazebo/) · [Roteiro](../README.md)
