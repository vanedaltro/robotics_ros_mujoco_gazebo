# Robótica do Zero #13: do simulador ao ESP32, com PWM e watchdog

No episódio anterior, o ROS 2 entregava a leitura do ombro a um controlador Python. Hoje vamos explorar o que muda quando o controle roda perto do sensor e da saída. Antes de pensar em mover um braço real, o primeiro teste é bem mais simples: fazer um LED acender com a intensidade esperada, apagar quando a leitura para de chegar e voltar apenas com dados válidos.

## 1. O que vai para o ESP32?

O computador pode calcular trajetórias, rodar o MPC ou enviar referências. O microcontrolador pode cuidar do loop local: ler o sensor, calcular o comando, limitar a saída e decidir se a leitura ainda é recente. Assim, uma pausa no computador não precisa virar um comando velho rodando indefinidamente. Neste exemplo a referência é fixa e as amostras são **sintéticas**: ainda não há serial, DDS, encoder nem ponte ROS↔ESP32.

A figura mostra onde o comando sai do controle e entra no PWM.

![Diagrama do fluxo: medição, PD com gravidade, watchdog e LED; no MuJoCo, torque assinado chega ao motor simulado.](figuras/fluxo.png)

O mesmo valor calculado tem dois destinos. No **MuJoCo**, passamos o torque assinado ao atuador da física. No exemplo do **ESP32**, transformamos apenas sua magnitude em brilho. Não ligue um motor ao GPIO e não trate brilho como calibração de torque: a relação real depende do driver, corrente, motor, transmissão e carga.

## 2. A conta na mão: de radianos a duty

Usamos o mesmo ombro didático: elo de 0,30 m e 0,30 kg, com a gravidade no plano do movimento. O zero do ângulo é o braço horizontal. O centro de massa fica a 0,15 m do pivô. O termo de gravidade vem de 0,30 × 9,81 × 0,15 = 0,44145 N·m. Multiplica-se por cos(q) porque o braço de alavanca para a gravidade vertical é a projeção horizontal.

Com referência parada em zero, o proporcional corrige a posição e o derivativo amortece a velocidade. Usamos Kp = 2,2 e Kd = 0,15. A compensação de gravidade sustenta o elo sem esperar o erro aparecer:

```text
τ_bruto = −2,2q − 0,15ω + 0,44145 cos(q)
τ       = limitar(τ_bruto, −0,60, +0,60)
duty    = arredondar(1023 × |τ| / 0,60)
```

Para q = 0,10 rad e ω = 0,20 rad/s: o proporcional dá −0,22 N·m, o derivativo −0,03 N·m e a gravidade +0,439245 N·m. O total é **+0,189245 N·m** e fica dentro do limite. Na escala escolhida, o duty fica em **323**, cerca de **31,5%** dos 1024 ticks do período.

A figura abaixo liga cada termo da conta à escala do LED.

![Conta manual: posição e velocidade entram no controle; o torque limitado vira o duty do LED.](figuras/conta.png)

O PWM roda a 5 kHz: um período dura 200 µs. Já os passos do replay têm 10 ms. São dois relógios diferentes: o periférico gera os pulsos, e a tarefa decide quando mudar o duty. O sinal de τ continua no log para fins didáticos; o LED recebe **|τ|**, por isso acende também quando o torque é negativo.

## 3. Quais leituras mantêm a saída ligada?

Cada amostra tem sequência, posição e velocidade. O relógio monotônico local marca **quando ela foi aceita**, sem depender da hora do computador. A primeira espera mantém o duty em zero. Depois da primeira amostra válida, a regra é:

```python
idade_ms = agora_ms - ultima_aceita_ms
if idade_ms >= 80:
    return "vencido", 0
```

Duplicatas, sequências antigas e leituras inválidas não renovam o prazo. Isso mede idade **desde a chegada**, não quanto tempo o pacote ficou atrasado antes de chegar. Numa conexão real, o próximo passo seria identificar a sessão, validar a origem, limitar atrasos e deixar a retomada explícita. Este demo não implementa protocolo, autenticação ou reinício de sequência na mesma sessão.

No GIF, acompanhe o instante em que o relógio chega a 180 ms.

![Replay: última leitura válida aos 100 ms, duty zero aos 180 ms e retomada aos 260 ms.](figuras/watchdog.gif)

Aos 100 ms, a última leitura boa mantém duty 323. A duplicata aos 130 ms não renova o relógio. Aos **180 ms**, 100 + 80, a saída vai a zero. Uma leitura NaN aos 200 ms não reacende o LED. Aos **260 ms**, chega uma nova leitura válida: o torque muda para −0,152274 N·m e a magnitude rende duty 260. Aos 290 ms, o comando satura em +0,60 N·m e o duty vai a 1023.

## 4. O que o laboratório confirmou

**Replay no computador:** seis testes Python verificam espera, cálculo manual, limite de 80 ms, rejeições, saturação e retomada. Python, C, Go e Rust produziram **43 linhas idênticas**. O teste C usa o mesmo núcleo do exemplo de firmware.

**Física no MuJoCo + Gymnasium:** iniciamos o braço em q = 0,10 rad, ω = 0,20 rad/s e perturbamos somente a entrega das amostras. No instante de recuperação, 260 ms e antes de aplicar a nova ação, o ombro estava a **−0,43°** com leitura contínua e **−11,61°** na simulação com pausa. O teste confirma que cortar o comando apaga o LED do demo, mas o braço simulado continua sujeito à gravidade.

**Bancada física:** o exemplo de firmware usa o LEDC para PWM e `esp_timer_get_time()` para contar o tempo local. O binário ESP-IDF, o sinal no pino e o atraso real ainda não foram testados. Em bancada, comece apenas com um LED e resistor. Para medir o prazo real, capture o duty em analisador lógico ou osciloscópio, em vez de inferir jitter pelos logs.

## 5. O limite desse watchdog

Este watchdog de amostras só funciona enquanto a tarefa que calcula e aplica a saída continua rodando. O LEDC pode manter o último duty se essa tarefa travar. Num robô real, zerar o torque também pode deixar o braço cair. Uma proteção real precisa ser avaliada para a mecânica e o acionamento, com proteção independente da mesma tarefa e comportamento definido para perda de energia ou de comunicação. O exemplo do LED serve para testar a lógica, não para autorizar movimento.

**Conclusão:** eu levaria para o ESP32 primeiro o cálculo, a validação da amostra e os testes repetíveis. Só depois de medir sinal e atraso na placa passaria para encoder e acionamento. O insight do laboratório é bem concreto: **o LED apagou no replay no prazo esperado, enquanto o braço da simulação mudou de posição sem sustentação.**

- [Código e passo a passo da bancada](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/tree/main/episodios/13-esp32-pwm-watchdog)
- [Espressif: LEDC no ESP32](https://docs.espressif.com/projects/esp-idf/en/release-v5.5/esp32/api-reference/peripherals/ledc.html)
- [Espressif: relógio monotônico ESP Timer](https://docs.espressif.com/projects/esp-idf/en/release-v5.5/esp32/api-reference/system/esp_timer.html)
- [Episódio 12: ROS 2 e Gazebo](https://www.linkedin.com/pulse/rob%C3%B3tica-do-zero-12-ros-2-e-gazebo-sensor-ao-motor-santos-daltro-jcdnf/)
