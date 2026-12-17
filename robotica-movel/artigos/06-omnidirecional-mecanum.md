# Robótica Móvel do Zero 06: quatro rodas Mecanum e um carrinho que anda de lado

No episódio 4, o carrinho diferencial precisava girar para mudar a direção em que andava. No episódio 5, o Ackermann fazia uma curva com as rodas dianteiras esterçadas. Agora as quatro rodas continuam apontadas para a frente. Mesmo assim, elas conseguem empurrar o chassi para a esquerda sem mudar o rumo.

![Animação ideal: a mesma base Mecanum segue em reta, anda de lado e gira no lugar](../assets/ep06-tres-movimentos.gif)

## 1. Onde nasce o movimento lateral

Cada roda tem um motor no eixo principal e pequenos **roletes passivos inclinados a 45°** na borda. Os contatos com o solo impedem movimento ao longo do eixo do rolete ideal, mas deixam que ele role livremente na direção perpendicular. As rodas nas diagonais opostas usam a mesma orientação. Combinando os sinais dos quatro motores, um componente do movimento pode se somar enquanto os outros se cancelam.

![Vista de cima com quatro rodas rotuladas, eixos da base, bitola e entre-eixos](../assets/ep06-roletes-x.png)

Neste exemplo, +x aponta para a frente, +y para a esquerda e +ω é anti-horário visto de cima. Velocidade de roda positiva significa girar no sentido que levaria uma roda convencional para a frente. A ordem é sempre **DE, DD, TE, TD**: dianteira esquerda, dianteira direita, traseira esquerda, traseira direita. A base tem entre-eixos de 0,32 m, bitola de 0,30 m e raio **nominal de comando** r = 0,05 m. Chamaremos de a = 0,16 m a metade do entre-eixos e de b = 0,15 m a metade da bitola.

**Dica de montagem:** compare o eixo do rolete que toca o chão. Olhar apenas para a face superior da roda pode inverter a inclinação aparente. Na dúvida, teste separadamente +x, +y e +ω em baixa velocidade e confira a pose em uma referência externa, sem confiar só nos encoders.

## 2. Como derivar a primeira linha à mão

Quando o chassi gira, o centro de uma roda na posição (xᵢ, yᵢ) carrega uma parte da velocidade de rotação do corpo:

- Componente longitudinal da roda: vₓ − ω · yᵢ.
- Componente lateral da roda: vᵧ + ω · xᵢ.

A orientação do rolete define um sinal sᵢ de +1 ou −1. Com 45°, a restrição ideal é **r · ωᵢ = (vₓ − ω · yᵢ) + sᵢ · (vᵧ + ω · xᵢ)**. O coeficiente de giro sai da geometria: **−yᵢ + sᵢ · xᵢ**.

Na roda DE, xᵢ = +0,16, yᵢ = +0,15 e sᵢ = −1. A conta da última coluna é −0,15 − 0,16 = **−0,31 m**. Resultado: **ωDE = [vₓ − vᵧ − 0,31ω] / 0,05**. As outras linhas repetem a mesma conta com sinais diferentes.

![Matriz 4×3 de comando das rodas e correspondência das colunas com avanço, lateral e giro](../assets/ep06-matriz-chave.png)

| Roda | vₓ | vᵧ | ω |
| --- | ---: | ---: | ---: |
| DE | 1 | −1 | −(a+b) |
| DD | 1 | 1 | a+b |
| TE | 1 | 1 | −(a+b) |
| TD | 1 | −1 | a+b |

Multiplique essa tabela pelo vetor do chassi e divida cada linha pelo raio nominal r. Eis os três ensaios com 2 segundos de comando:

| Comando | DE, DD, TE, TD (rad/s) | Pose ideal |
| --- | --- | --- |
| Reta a +0,20 m/s | +4, +4, +4, +4 | x = +40 cm |
| Lateral a +0,20 m/s | −4, +4, +4, −4 | y = +40 cm |
| Giro a +0,30 rad/s | −1,86, +1,86, −1,86, +1,86 | θ = +0,60 rad = +34,38° |

Essas velocidades são no referencial do robô. Se o chassi gira durante o movimento, você precisa transformar (vₓ, vᵧ) pelos senos e cossenos do rumo antes de integrar a pose no mundo. Andar no +y do chassi não é necessariamente andar no +y do mapa.

## 3. Quatro leituras, três movimentos: onde entra a pseudoinversa

Para o exemplo simétrico, as três colunas da tabela são ortogonais. Dá para inverter o cálculo com somas simples. Seja k = a+b:

- vₓ = r · (ωDE + ωDD + ωTE + ωTD) / 4.
- vᵧ = r · (−ωDE + ωDD + ωTE − ωTD) / 4.
- ω = r · (−ωDE + ωDD − ωTE + ωTD) / (4k).

Isso é a **pseudoinversa** da matriz de comando: ela dá o movimento mais coerente com as quatro leituras por mínimos quadrados. Nem toda combinação de quatro velocidades tem uma solução exata. No modelo ideal, **ωDE + ωDD − ωTE − ωTD = 0**. Fora disso, há uma parte das leituras que não cabe no modelo. Pode ser escorregamento, erro de calibração ou um encoder ruim. Resíduo zero também não prova aderência: todas as rodas podem escorregar juntas e ainda satisfazer a equação.

### Limite de velocidade: recortar cada motor ou reduzir tudo?

Para vₓ = 0,20 m/s, vᵧ = 0,15 m/s e ω = 0,30 rad/s, as rodas pedem **[−0,86; 8,86; 5,14; 2,86]**. Se o limite for 5 rad/s, multiplique as quatro por **5/8,86 ≈ 0,564**. A direção e a proporção entre translação e giro ficam preservadas, mas tudo fica mais lento. Se recortar cada roda de forma independente, o vetor vira [−0,86; 5; 5; 2,86]: a estimativa do chassi fica (0,15; 0,10; 0,15) nas respectivas unidades. E esse vetor de rodas já tem resíduo diferente de zero. Não é uma previsão confiável de pose real.

No controle, a cinemática distribui o pedido para quatro motores. Um controlador em cada roda compara referência e encoder; uma malha externa pode corrigir a pose com uma medição independente. A matriz 4×3 não é a matriz A de espaço de estados: ela transforma velocidades, não prevê por si só como o corpo responde a torque, inércia ou contato.

## 4. MuJoCo: o teste que uma reta não pega

Rodamos os mesmos comandos com quatro rodas e 48 roletes passivos. Primeiro testamos a versão anterior; depois espelhamos a orientação física dos roletes, mantendo as mesmas entradas. Na reta, as duas montagens deram **43,39 cm**. Mas o comando lateral previsto para a esquerda levou a montagem antiga **37,19 cm para a direita**. Com a orientação compatível com a matriz, foram **37,13 cm para a esquerda**. O giro com o mesmo comando mudou de **2,37° para 36,59°**.

![Renderização do MuJoCo com três ensaios simultâneos e pose medida](../06-mecanum/ep06-mujoco-replay.gif)

| Ensaio, 2 s | Ideal | MuJoCo 4.2.0, orientação corrigida |
| --- | --- | --- |
| Reta | +40,00 cm em x | +43,39 cm em x |
| Lateral | +40,00 cm em y | +37,13 cm em y |
| Giro | +34,38° | +36,59° |

Comparamos a pose medida pelo simulador com o modelo ideal, a partir da pose após 0,5 s de assentamento. O raio de 5 cm é o usado pelo comando. A geometria de cápsulas do MuJoCo tem centros dos roletes a 4,6 cm e raio de cápsula de 0,8 cm; o contato varia durante uma volta. Os ensaios não isolam o efeito de raio, atrito e acionamento. Não são medições de precisão de um robô físico.

## 5. Gazebo Harmonic

O [laboratório Gazebo](../06-mecanum-gazebo/) usa os mesmos comandos por 2 s, com juntas físicas para os roletes e pose medida no mundo. Os três ensaios passaram no [teste automatizado](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50109638821), com 2.001 amostras por comando.

| Ensaio, 2 s | Ideal | Gazebo Harmonic |
| --- | --- | --- |
| Reta | +40,00 cm em x | +43,78 cm em x |
| Lateral | +40,00 cm em y | +34,85 cm em y; −1,82 cm em x; −0,19° de giro |
| Giro | +34,38° | +38,21°; deslocamento menor que 0,01 cm |

Os simuladores concordaram no sentido do movimento, não na distância exata. O teste verifica o eixo dominante, a velocidade das rodas e a altura do chassi. As geometrias de contato diferem entre simuladores; o teste não isola o efeito de cada diferença nem valida hardware.

![Câmera do Gazebo: reta, deslocamento lateral e giro, lado a lado](../06-mecanum-gazebo/ep06-gazebo-replay.gif)

Na câmera, a guia azul indica +x e a verde, +y. [Execução da câmera e arquivos originais](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50112046341).

**Conclusão:** um teste em reta não basta para validar a montagem Mecanum. O material reproduzível compara a matriz ideal, o movimento lateral com sinal e a pose medida no mundo. No próximo episódio, passamos para o robô com duas pernas e uma roda em cada ponta.

[Código e instruções do laboratório](../06-mecanum/) · [Lynch e Park: cinemática de bases omnidirecionais](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-2-omnidirectional-wheeled-mobile-robots-part-1-of-2/)
