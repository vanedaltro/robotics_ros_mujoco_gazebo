# Robótica Móvel do Zero 06: quatro rodas Mecanum e um robô que anda de lado

Na foto de referência, cada roda tem roletes inclinados. Eles liberam parte do movimento na direção dos próprios eixos; combinando as quatro rodas, forças que se cancelam num eixo podem se somar no outro.

## Uma matriz para as quatro rodas

Com a montagem em X e a convenção abaixo, use +x frente, +y esquerda, +z cima, r raio da roda e k=meio-entre-eixos + meia-bitola. Numere DE, DD, TE, TD do ponto de vista do chassi e declare o sinal de cada motor antes de ligar.

```text
[ωDE]         [1  −1  −k] [vx]
[ωDD] = 1/r × [1   1   k] [vy]
[ωTE]         [1   1  −k] [w ]
[ωTD]         [1  −1   k]
```

As quatro linhas são projeções da velocidade no chassi nas direções permitidas pela montagem dos roletes. Para vx>0, os quatro sinais são positivos. Para vy>0, aparecem (−,+,+,−). Para w>0, aparecem (−,+,−,+). Primeiro teste cada coluna separadamente, antes de combinar comandos. Um quadro montado em outra convenção pode inverter sinais.

Medindo as quatro rodas, podemos estimar as três componentes com a pseudoinversa do mapa, se ele tem posto 3. É uma estimativa do movimento ideal: se a roda patinar, os encoders não sabem quanto o chassi de fato se deslocou.

## Um exemplo que dá para conferir

Com r=0,05 m, para pedir apenas 0,20 m/s à esquerda use (−4,+4,+4,−4) rad/s. Se uma roda ultrapassar seu limite, uma opção é aplicar o mesmo fator de redução a todas para preservar a proporção do comando. Em velocidade constante e orientação fixa, a base deve andar 20 cm para a esquerda em 1 s no modelo ideal; a ponta de um braço travado se desloca junto.

## Dois níveis de simulação

Um teste cinemático pode aplicar o movimento ao chassi para conferir a matriz. Esse teste **não valida roletes, tração ou derrapagem**. Para testar contato, precisamos de roletes explícitos ou de um modelo de atrito direcional orientado pela geometria, e de medir a pose independente, principalmente a deriva longitudinal durante um comando lateral. Separe esses resultados e não use a odometria do próprio comando como verdade.

![Captura da pose inicial renderizada no MuJoCo](../simuladores/assets/mujoco-mecanum.png)

Confira os três movimentos com roletes passivos e contato. [Resultados e como executar](../simuladores/mujoco.md).

[Roteiro](../README.md) · [Robôs móveis omnidirecionais de Lynch e Park](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-2-omnidirectional-wheeled-mobile-robots-part-1-of-2/)
