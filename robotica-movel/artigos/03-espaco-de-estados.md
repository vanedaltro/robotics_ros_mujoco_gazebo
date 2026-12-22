# Robótica Móvel do Zero 03: espaço de estados e o motor que chegou ao limite

## Comece pelo feedback: como o carrinho sabe que está devagar?

Imagine que a meta é **1,00 m/s**, mas o carrinho está a **0,40 m/s**. Em **malha aberta**, o motor recebe um comando sem usar a velocidade medida para corrigi-lo. Em **malha fechada**, a leitura volta: o controlador compara o que se quer com o que aconteceu e ajusta o comando. É isso que chamamos de **feedback** ou **realimentação**.

![Diagrama de blocos: a meta entra no comparador; o controlador manda um comando ao atuador; o carrinho se move; o sensor retorna a medida à entrada negativa](assets/ep03-feedback-diagrama.png)

- **Referência:** a velocidade desejada, 1,00 m/s.
- **Comparador (Σ):** subtrai a velocidade medida da referência. Na primeira amostra, o erro é 1,00 − 0,40 = **0,60 m/s**.
- **Controlador:** neste exemplo, um P de ganho 0,10 pede **0,060 N·m**. No laboratório mais adiante, passamos a um PI.
- **Atuador:** o driver aciona o motor, que aplica o torque. O carrinho é a **planta**, isto é, o sistema físico que responde ao torque.
- **Sensor:** mede a resposta. Aqui tratamos a medição como ideal; num carrinho real, um encoder mede rotação e podemos estimar a velocidade da base se a roda não estiver patinando. A leitura retorna ao sinal **−**: uma velocidade maior reduz o erro se a meta continuar igual.

![GIF: um pulso azul acompanha o comando e um pulso verde acompanha a leitura do sensor em dois ciclos da malha](assets/ep03-feedback-animado.gif)

Com o modelo do carrinho e um passo didático de 0,25 s, a primeira ação leva a velocidade de 0,40 a **0,50 m/s**. No ciclo seguinte, o erro cai para 0,50 m/s e o torque pedido para **0,050 N·m**. As setas mostram o percurso da informação, não o tempo físico de propagação. O [script da animação](../03-espaco-de-estados/animar_feedback.py) reproduz a figura e o GIF.

Para explorar o mapa da área: [introdução da Acrome Robotics](https://acrome.net/post/what-is-control-engineering) e [vídeo Control System Overview | Control Theory Map](https://www.youtube.com/watch?v=x1DYSBOKM0c).

A **engenharia de controle** projeta maneiras de fazer um sistema seguir uma meta, como manter a velocidade de um carrinho mesmo quando a carga muda. No **controle clássico**, é comum estudar a relação entre o comando e a saída medida e ajustar, por exemplo, um PID a partir do erro. No **controle moderno**, uma abordagem comum é descrever o que acontece dentro do sistema em **espaço de estados**: guardamos posição e velocidade num vetor e usamos as matrizes **A, B, C e D** para relacionar estado, comando e medições. Isso permite, por exemplo, usar posição e velocidade juntas para estacionar. As duas abordagens podem conviver: neste episódio, usamos as matrizes para descrever o carrinho e um PI clássico para controlar sua velocidade.

Imagine dois carrinhos em pistas paralelas, alinhados na mesma marca: $x=0$. Um está parado; o outro já passa a 1 m/s. Se desligarmos os dois motores nesse instante, qual deles vai sair da marca?

Neste episódio vamos da física às matrizes A, B, C e D, fazemos duas contas à mão e fechamos a malha com um PI. Depois pedimos 3 m/s de um motor que só consegue sustentar 2 m/s para descobrir o que acontece quando o torque chega ao limite.

![Dois carrinhos alinhados em x = 0; com torque zero, A fica parado e B continua andando, enquanto os valores de x e v mudam](assets/ep03-dois-carrinhos.gif)

*Na animação, as pistas têm a mesma origem longitudinal, embora estejam lado a lado. O carrinho A começa com estado $[0,0]^T$ e o B com $[0,1]^T$. Com torque zero, A fica parado. B desacelera por causa do arrasto, mas em 1 s já andou 0,79 m. É uma ilustração da equação, não uma filmagem ou um teste de contato.*

## 1. Da física às matrizes

Do episódio 1: em linha reta e no modelo reduzido sem patinagem, o torque total das rodas motrizes $u$ equivale à força $u/r$, onde $r$ é o raio da roda. Vamos usar uma massa efetiva $m=2\,\mathrm{kg}$, um raio $r=0{,}05\,\mathrm{m}$ e uma perda viscosa $bv$, com $b=1\,\mathrm{N\,s/m}$. Agrupar a inércia no parâmetro $m$ e usar perda proporcional à velocidade são simplificações; aqui não modelamos o contato do pneu com o chão.

$$
\begin{aligned}
F_{\mathrm{líquida}} &= u/r-bv= m\,\dot v \\
\dot x &= v \\
\dot v &= \frac{u}{r m}-\frac{b}{m}v=10u-0.5v
\end{aligned}
$$

Empilhe posição e velocidade em $s=[x,v]^T$. A primeira linha da equação de estado é a taxa da posição, a segunda é a taxa da velocidade. Coloque os coeficientes do estado em **A**, os da entrada em **B**. Se a medida for posição, **C** escolhe a primeira componente. **D** seria um efeito direto do torque na medida, sem passar pelo estado. Aqui não há esse atalho.

$$
\dot s=As+Bu,\qquad y=Cs+Du
$$
$$
A=\begin{bmatrix}0&1\\0&-0.5\end{bmatrix}\qquad
B=\begin{bmatrix}0\\10\end{bmatrix}\qquad
C=\begin{bmatrix}1&0\end{bmatrix}\qquad
D=0
$$

![Entrada, estado e saída: onde entram as matrizes A, B, C e D](assets/ep03-matrizes.png)

| Matriz | A pergunta que ela responde | No carrinho |
| --- | --- | --- |
| **A** (2×2) | O que o próprio estado faz com as suas taxas? | A velocidade faz a posição mudar; o arrasto reduz a velocidade. |
| **B** (2×1) | O que o comando do motor faz com essas taxas? | Torque altera a aceleração, sem mudar a posição na hora. |
| **C** (1×2) | Que parte do estado chega à saída? | Uma régua virtual lê a posição; para ler velocidade, trocamos a linha de C. |
| **D** (1×1) | O comando aparece diretamente na saída? | Para posição ou velocidade, não. Na saída aceleração do modelo idealizado, sim. |

Leia célula por célula: $A_{12}=1$ copia $v$ para $\dot x$; $A_{22}=-0.5$ diz que a perda se opõe à velocidade; $B_{21}=10$ transforma torque em aceleração. Para controlar a velocidade no nosso teste, a medida é $y=v$, então trocamos **C** para $[0\;1]$. A dinâmica A/B continua igual.

**Uma leitura com números.** Se $x=0{,}20$ m, $v=0{,}50$ m/s e $u=0{,}05$ N·m, A contribui com $-0{,}25$ m/s² para a aceleração e B com $+0{,}50$ m/s². A aceleração líquida é $+0{,}25$ m/s², mas a régua ainda marca $0{,}20$ m naquele instante. Se a saída escolhida fosse a aceleração longitudinal desse modelo, $C=[0\;\;-0.5]$ e $D=10$, pois $\dot v=-0.5v+10u$. O símbolo $y$ aqui é **a saída do modelo**, não a coordenada lateral da pista.

### A mesma malha, com e sem abrir o bloco da planta

![Comparação animada: à esquerda, realimentação clássica; à direita, matrizes do mesmo carrinho](assets/ep03-feedback-vs-estados.gif)

O **diagrama clássico** mostra todo o caminho: meta → controlador P → motor → carrinho → sensor → comparador. A vista de **espaço de estados** abre a planta e sua equação de saída. No mesmo passo do GIF, o motor aplica $u=0.060$ N·m: **B** contribui com $+0.60$ m/s², **A** com $-0.20$ m/s² de arrasto. Em 0,25 s, o carrinho vai de 0,40 a 0,50 m/s. **C = [0  1]** seleciona a velocidade; **D = 0** diz que o torque não aparece diretamente na leitura. A velocidade medida volta ao comparador e o P calcula o próximo comando. O ganho do controlador **não** é a matriz B, e D **não** é a seta de feedback.

[Script para reproduzir a animação lado a lado](../03-espaco-de-estados/animar_feedback_estados.py).

#### Onde entram a referência e a realimentação?

![Malha fechada com referência no sinal mais, planta A/B/C/D e medida retornando no sinal menos. Abaixo, um robô com os mesmos sinais no controlador, driver, motores e encoders](assets/ep03-malha-fechada-robo.gif)

As equações da planta recebem **o torque** $u$, não a referência $r$. A referência de 1,00 m/s chega pelo sinal **+** do comparador; a velocidade medida chega pelo **−**. O controlador calcula o erro e manda um comando ao driver. Só então o motor aplica o torque: $B$ descreve sua contribuição às taxas do estado e $A$, a dinâmica do próprio estado. Escolhemos a saída velocidade com $C=[0\;1]$; $D=0$ quer dizer que o torque não aparece diretamente na leitura. A realimentação é a **seta externa verde**, não a matriz D.

No desenho do robô, **azul** indica meta e comando; **laranja**, a atuação dos motores; **verde**, os pulsos de rotação dos encoders e o retorno da estimativa de velocidade. O controlador estima a velocidade da base a partir das rodas quando não há patinagem. Na bancada do episódio, o simulador fornece diretamente a velocidade da junta linear. O carrinho da figura é uma ilustração de como os blocos se conectam em hardware, não um protótipo testado.

[Script desta animação](../03-espaco-de-estados/animar_malha_robo.py).

#### Por dentro da planta: A, B, C e D como blocos separados

![Diagrama animado com B e A entrando no somador de taxas, integrador, C na saída e ramo D zero](assets/ep03-blocos-abcd.gif)

1. **B** recebe o torque $u$ e entrega $Bu$ ao somador de taxas. **A** recebe o estado atual $s$ e devolve $As$ ao mesmo somador. O somador tem dois sinais de **+**: o sinal negativo do arrasto já está dentro de A.
2. O **integrador** recebe $\dot s=As+Bu$ e devolve $s=[x,v]^T$, a partir de um estado inicial $s(0)$. A integração acumula taxas no tempo; não é outra matriz do modelo.
3. **C** seleciona a velocidade do estado. A saída soma $Cs$ com $Du$. No carrinho, **D = 0**: o caminho pontilhado até a saída existe na forma geral, mas não transmite torque diretamente à leitura.
4. A seta **verde de fora** leva a velocidade medida ao sinal negativo do comparador. A seta **roxa de dentro** só calcula a dinâmica: ela não passa por nenhum sensor. Assumimos atuador ideal nesse recorte: o torque pedido pelo P é o que entra em B.

[Versão estática para conferir as setas](assets/ep03-blocos-abcd.png) · [Script da animação](../03-espaco-de-estados/animar_blocos_abcd.py).

## 2. Faça duas iterações à mão

Fixe $u=0.10\,\mathrm{N\,m}$ e faça duas atualizações com Euler explícito e $\Delta t=0.1\,\mathrm{s}$. Calcule ambas as taxas com o estado **antigo**:

```text
Partida: x = 0 m e v = 0 m/s
1º passo: x = 0 + 0,1·0 = 0 m
          v = 0 + 0,1·(1 − 0,5·0) = 0,100 m/s
2º passo: x = 0 + 0,1·0,100 = 0,010 m
          v = 0,100 + 0,1·(1 − 0,5·0,100) = 0,195 m/s
```

Em forma matricial, $A_d \approx I+\Delta t\,A$ e $B_d \approx \Delta t\,B$. A posição não andar na primeira iteração é um efeito de Euler, não uma pausa do motor real. A solução contínua para esse exemplo, $v(t)=2(1-e^{-0.5t})$, dá aproximadamente 0,19033 m/s em 0,2 s. Reduza o passo e compare no **mesmo instante**.

```python
import numpy as np

A = np.array([[0., 1.], [0., -0.5]])
B = np.array([0., 10.])
s = np.zeros(2)
for _ in range(2):
    s = s + 0.1 * (A @ s + B * 0.10)
    print(s)  # [0.  0.1] e [0.01  0.195]
```

## 3. Feche a malha: P, feedforward e PI

Em malha aberta, o torque é fixo. Em malha fechada, lemos $v$, calculamos $e=v_{ref}-v$ e ajustamos o torque. O **P** usa $K_p e$. Com meta de 1 m/s e $K_p=0.10$, a velocidade acaba em $2/3$ m/s neste modelo: é preciso deixar um erro para que o P continue produzindo o torque que compensa a perda. **Feedforward** adiciona uma estimativa desse torque, $rbv_{ref}$. Se $b$ estiver errado, pode sobrar erro. O **PI** soma uma parcela integral que acumula o erro ao longo do tempo.

```text
meta → erro (meta − medida) → PI → limite de torque → bancada
          ↑                                             │
          └──────────────── velocidade medida ─────────┘
```

A 3 m/s, o arrasto é 3 N; o limite de 0,10 N·m só fornece 2 N. Se a integral continuar crescendo durante o corte, ela fica grande demais quando mudamos a referência. Isso é **windup**. Nossa proteção congela a integral quando o erro empurra ainda mais para fora do limite; deixa integrar quando o erro ajuda a trazer o pedido de volta. A documentação do [ROS 2 control_toolbox](https://docs.ros.org/en/rolling/p/control_toolbox/generated/classcontrol__toolbox_1_1Pid.html) chama essa família de estratégia de *conditional integration*.

```python
# z é a contribuição integral, em N·m. v vem da medição.
erro = referencia - v
pedido = 0.10 * erro + z
torque = max(-0.10, min(0.10, pedido))
if pedido == torque or (pedido - torque) * erro < 0:
    z += 0.05 * erro * 0.01  # atualização para o próximo ciclo
```

![Animação das curvas da velocidade e da integral, comparando o PI com e sem anti-windup](assets/ep03-anti-windup.gif)

## 4. O que o laboratório mostrou

Mesmos ganhos nos dois PIs, $K_p=0.10\,\mathrm{N\,m/(m/s)}$, $K_i=0.05\,\mathrm{N\,m/m}$, amostragem de 10 ms, limite de ±0,10 N·m. A referência é 3 m/s até 2 s, depois 1 m/s até 20 s. Acomodação mede desde a troca até o retorno definitivo à faixa de 1,00 ± 0,02 m/s. Na tabela, Euler reporta a última amostra fora da faixa; MuJoCo reporta a primeira amostra dentro logo depois. Há 0,01 s entre essas duas amostras. Contamos como saturação apenas o tempo em que o pedido foi **cortado**.

| Teste | Corte sem / com proteção | Acomodação sem / com proteção |
| --- | ---: | ---: |
| Modelo de Euler, cinco linguagens | 4,00 / 2,00 s | 10,88 / 8,23 s |
| MuJoCo, junta linear | 4,01 / 2,00 s | 10,89 / 8,24 s |

O teste MuJoCo aplica força equivalente na junta de um eixo. Na troca de meta, as duas bancadas simuladas estavam a 1,264 m/s. A contribuição integral era 0,227 N·m sem proteção e zero com ela. Sem proteção, a velocidade subiu até 1,749 m/s mesmo depois de a meta cair para 1 m/s. Com proteção, a velocidade já começou a descer na primeira amostra seguinte. São resultados deste modelo, não de um carrinho real em piso irregular.

![Curvas do modelo analítico e faixa de acomodação](assets/ep03-controle.png)

![Captura de uma bancada com junta linear no MuJoCo](assets/ep03-mujoco-bancada.png)

## 5. E aquelas outras matrizes da série?

- A **transformação homogênea** diz onde ficou a base, ou a ferramenta.
- O **Jacobiano cinemático** diz como a velocidade das juntas ou rodas muda a velocidade da ponta ou da base.
- As matrizes de **espaço de estados** descrevem a evolução no tempo. Em um sistema não linear $\dot s=f(s,u)$, A é a derivada parcial de $f$ em relação a $s$ e B, a derivada em relação a $u$, avaliadas num ponto de trabalho. Esse Jacobiano é da dinâmica, não da pose.

Em linha reta, fizemos um modelo linear reduzido. Ao virar, aparecem $\dot x=v\cos\theta$ e $\dot y=v\sin\theta$. Linearizar perto de uma condição pode ajudar a projetar um controlador local, mas não torna a mesma aproximação válida em toda curva ou piso. O modelo de estados também serve para projetar realimentação de estado, observadores e controladores como [LQR](https://underactuated.mit.edu/lqr.html). Neste episódio usamos **PI**, sem treinar uma política de RL.

## 6. O que é controle moderno?

A abordagem de **espaço de estados**, comum no controle moderno, descreve o que acontece por dentro da planta: quais variáveis guardam a dinâmica, quais comandos atuam nelas e quais sensores permitem observá-las. A partir disso, podemos projetar um controlador que use **várias partes do estado juntas**. Quando não medimos tudo diretamente, podemos estimar estados a partir de um modelo e de medições, quando elas dão informação suficiente. Um [observador](https://ctms.engin.umich.edu/CTMS/index.php?example=Introduction&section=ControlStateSpace) é um exemplo.

Pense no mesmo carrinho, agora **estacionando numa marca**. Se ele está 20 cm à frente e continua andando para a frente, só olhar a distância perde uma informação importante. Uma lei simples de realimentação de estado usa posição **e** velocidade:

$$
u=-k_x(x-x_{\mathrm{alvo}})-k_v v
$$

O primeiro termo puxa para a marca; o segundo freia o movimento. Para $k_x=0{,}10$ N·m/m, $k_v=0{,}05$ N·m/(m/s), erro de posição de $+0{,}20$ m e velocidade de $+0{,}50$ m/s, o pedido é $-0{,}020-0{,}025=-0{,}045$ N·m. É um exemplo à mão, separado do benchmark de PI. Perto dessa marca, sem saturar e com velocidade-alvo zero, podemos escrever o modelo em malha fechada como $\dot s_e=(A-BK)s_e$, em que $s_e=[x-x_{\mathrm{alvo}},v]^T$ e $K=[k_x\;\;k_v]$. Isso mostra onde o ganho do controlador entra na matriz da dinâmica. O caderno [Estabilidade](../../teoria/03-estabilidade.ipynb) usa esta matriz para prever se o carrinho para, oscila ou foge da marca.

**E o PI?** O laboratório usa o PI clássico para seguir uma referência de velocidade, e usa espaço de estados para descrever a bancada. Os dois convivem. Controle clássico também pode usar modelos; é comum trabalhar com função de transferência e resposta em frequência. Espaço de estados fica particularmente útil quando há várias entradas e saídas, como rodas esquerda/direita e velocidade/guinada. Não significa usar IA, nem que um PI é uma escolha pior.

## Rode e altere o experimento

- [Cálculo em Python, C, C++, Rust e Go](../mecanica-controle/).
- [Bancada, comandos e resultados](../03-espaco-de-estados/).
- [Script que gera o GIF de abertura](../03-espaco-de-estados/animar_dois_carrinhos.py).
- [Versão Gazebo Harmonic](../03-controle-gazebo/): veja o estado da execução na documentação do laboratório.
- Exercício: repita com meta inicial de 1,5 m/s. O fato de a meta ser sustentável em regime não implica que o motor nunca vai saturar durante a partida. Compare o tempo cortado e o gráfico da integral.

O próximo episódio sai do trilho: duas velocidades de roda vão definir quanto a base anda e quanto gira.

[Roteiro da série](../README.md)
