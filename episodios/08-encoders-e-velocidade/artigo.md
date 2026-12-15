# Robótica do Zero #8: quanto o braço girou quando o encoder pulou de 4095 para 2?

O motor girou um pouquinho para a frente. O sensor passou de **4095 para 2**. Se a gente subtrair esses números diretamente, o robô vai achar que a junta girou quase uma volta para trás em 10 ms. É um erro de leitura que pode virar erro de controle: antes de escrever o PID, precisamos saber o que a medida significa.

No [episódio 7](../07-dinamica-torque/artigo.md), o modelo conhecia posição e velocidade. Aqui o controlador recebe somente uma **contagem de posição**. Vamos reconstruir o deslocamento, estimar a velocidade e ver o que se perde ao suavizar a leitura.

## 1. Da junta às 4096 posições

Usamos um encoder virtual absoluto de **12 bits e uma volta**, na junta do ombro do mesmo braço de dois elos. Existem 2¹² = 4096 códigos, de 0 a 4095. Cada contagem representa **360°/4096 = 0,087890625°**, ou 2π/4096 rad. É resolução, não garantia de exatidão. No laboratório o código arredonda para baixo; na prática, desalinhamento, folga, desvio de zero e ruído podem afetar a medida.

| Tempo real | Contagem recebida | Incremento circular |
|---:|---:|---:|
| 0 ms | 4092 | — |
| 10 ms | 4095 | +3 |
| 20 ms | 2 | +3 |
| 30 ms | 6 | +4 |
| 40 ms | 9 | +3 |
| 50 ms | 13 | +4 |

## 2. Faça a conta à mão: 4095 → 0 → 1 → 2

![Diagrama: 4095, 0, 1 e 2 são códigos adjacentes na passagem pelo zero; três passos equivalem a 0,26367 grau.](assets/encoder-volta.png)

![GIF: o braço cruza zero, com timestamp, contagem bruta, deslocamento circular e velocidade mudando a cada leitura. O desenho amplia o deslocamento angular.](assets/braco-encoder.gif)

De 4095 a 2, a diferença bruta é −4093. Some 4096: sobra **+3**. Multiplique por 0,087890625°: **+0,263671875°**. Divida por 0,010 s: **+26,3671875°/s**. Sem corrigir, a mesma leitura daria **−35.973,63°/s**. No sentido inverso, 1 → 4094 são **−3** contagens, não +4093.

Em geral, queremos a diferença com sinal no intervalo [−N/2, N/2), usando resto não negativo:

```text
Δc = ((c_atual − c_anterior + N/2) mod N) − N/2
Δθ = Δc · 360°/N
ω̄ = Δθ / (t_atual − t_anterior)
```

O deslocamento real entre **leituras recebidas consecutivas** deve ser menor que meia volta em módulo, com margem para erro. Meia volta exata tem dois sentidos igualmente possíveis; o código devolve erro. Mais de meia volta pode virar um deslocamento curto **plausível mas errado**, que o encoder sozinho não consegue detectar. Use um limite de velocidade e um limite de intervalo ou uma medição multivolta quando não puder garantir essa hipótese. Para desenrolar a posição (*unwrap*), some os incrementos a partir da primeira leitura; isso não recupera voltas anteriores ao primeiro registro.

## 3. Pacote perdido: o relógio faz parte da fórmula

Se a leitura a 20 ms sumir, o próximo par será 4095 → 6. Ele percorreu **+7 contagens em 20 ms**: 30,76171875°/s. Dividir por um período fixo de 10 ms daria 61,5234375°/s. O código valida timestamps crescentes. Na prática, use o instante de **aquisição** em um relógio monotônico; atraso de transporte não é tempo de movimento.

```python
from encoder import speed, unwrap

print(speed((0.010, 4095), (0.030, 6)))  # 30.76171875 °/s
print(list(unwrap([(0.01, 4095), (0.02, 2)])))
# [(0.01, 4095), (0.02, 4098)]
```

Python usa `%` com divisor positivo; Go precisa normalizar o resto negativo, e Rust oferece `rem_euclid`. Os três leem o mesmo [CSV](casos.csv).

## 4. Janela maior: menos degraus, leitura mais atrasada

Com 10 ms, uma contagem muda a estimativa em **8,789°/s**. Com 40 ms, em **2,197°/s**. Na tabela, 4092 → 9 de 0 a 40 ms equivale a **+13 contagens**, ou **28,564°/s**. Essa estimativa é a média do movimento na janela. Quando a velocidade muda, ela pode reagir tarde: para aceleração constante e amostragem regular, a média equivale à velocidade no centro da janela, **20 ms atrás** para 40 ms. Essa é uma interpretação do cálculo, não atraso medido de hardware.

## 5. Laboratório: MuJoCo + Gymnasium

Usei o MuJoCo para conferir os sensores de junta nas posições e velocidades de uma referência prescrita. O ambiente Gymnasium expõe só a contagem; a verdade de referência fica em `info` para avaliação, nunca entra no estimador. Não integramos a física nem comandamos o braço: a ação é fixa e os estados são prescritos.

A referência é q(t) = 359,7° + 30°·t + 8°·sen(3t), com t em segundos. São 301 amostras nominais por execução a cada 10 ms. Comparei a velocidade média sobre 1 e 4 **intervalos recebidos**, avaliando a velocidade instantânea verdadeira no **fim** da janela, nos mesmos 254 instantes por semente. O ruído gaussiano de 0,2° de desvio padrão entra **antes** da quantização. No terceiro cenário, descartei uma leitura a cada sete, e a janela de 4 intervalos pode durar mais que 40 ms.

| Condição | 1 intervalo: RMSE (°/s) | 4 intervalos: RMSE (°/s) |
|---|---:|---:|
| Só quantização | 3,58 | 1,40 |
| Quantização + ruído | 26,82 | 6,99 |
| Quantização + ruído + perdas | 25,03 | 6,10 |

São médias dos RMSEs de três sementes (7, 19, 37). **Nesse ensaio**, a janela maior diminuiu o erro total ao amortecer quantização e ruído. O número com perdas não torna a perda desejável: algumas janelas acabam mais longas e podem reagir mais devagar. Em uma mudança súbita de velocidade, a média de 40 ms dilui o salto por mais tempo. Em malha fechada, meça também o atraso e a resposta a degraus.

**O que foi verificado:** dez casos compartilhados em Python, Go e Rust, continuidade do ângulo em Python, verificador do ambiente Gymnasium e leituras do simulador MuJoCo. Não testei um encoder físico, ESP32 ou Gazebo/ROS 2 neste episódio. Para Gazebo ou para o ESP32, reutilize o CSV como contrato e só compare depois de alinhar unidades, zero e timestamps de aquisição.

### Onde modelar as incertezas do sensor

```text
Ângulo ideal → viés + ruído → quantização circular → atraso ou perda → estimador
```

- **Viés** é um erro de zero: por exemplo, +0,5° em todas as leituras. **Ruído** varia de amostra para amostra. **Quantização** converte o ângulo em contagens inteiras. **Atraso** conserva a leitura, mas muda o instante de entrega; **perda** remove a leitura. Mantenha o timestamp da aquisição separado do timestamp de chegada.
- **MuJoCo + Python.** Use `jointpos` como fonte ideal e aplique o modelo na observação, sem alterar o estado da física. No MuJoCo 4.1, o atributo XML `noise` guarda informação para o seu código e não injeta ruído sozinho. [Histórico oficial: remoção do ruído nativo](https://mujoco.readthedocs.io/en/4.1.0/changelog.html#version-3-1-4-april-10th-2024).
- **Gazebo Harmonic + ROS 2.** Leve as posições de junta do sistema `JointStatePublisher` por uma bridge configurada para `sensor_msgs/msg/JointState`. Um nó Python aplica o mesmo encoder virtual e publica contagem e timestamp de aquisição em outro tópico. O controlador lê só esse segundo tópico; guarde o ideal apenas para medir erro. [Exemplo oficial da bridge para estados das juntas](https://gazebosim.org/docs/harmonic/ros2_interop/). Esse caminho foi documentado, não executado aqui.

O laboratório injeta **ruído, quantização e perdas**. Viés e atraso aparecem como extensões propostas, não como resultados medidos.

## Extra sugerido: Kalman antes do PID, sem renumerar a série

Eu faria um **8.5** curto: estado x = [posição, velocidade]ᵀ, medição de posição, previsão com o Δt real e correção quando chega uma amostra. Compare com a diferença simples e com a janela de quatro intervalos usando os **mesmos** dados. Em falha de leitura, o filtro só prevê e sua incerteza cresce quando o modelo inclui ruído de processo. Corrija o *wrap* antes do filtro linear ou trate o resíduo como circular. Kalman não resolve voltas ambíguas por si só; se o modelo ou o ruído estiverem mal ajustados, ele pode atrasar ou errar.

Depois, no episódio 9, o PID pode começar com velocidade ideal para separar o que é problema de controle do que é problema de estimativa. O encoder e o filtro entram como um segundo teste.

**Referências:** [sensores jointpos e jointvel no MuJoCo](https://mujoco.readthedocs.io/en/stable/XMLreference.html#sensor-jointpos) · [API de ambientes Gymnasium](https://gymnasium.farama.org/api/env/)
