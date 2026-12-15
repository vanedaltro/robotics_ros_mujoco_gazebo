# Robótica do Zero #13 · ESP32, PWM e watchdog

[Artigo](artigo.md) · [Post para LinkedIn](post-linkedin.md) · [Traço do replay](traco.csv)

![Replay animado de PWM, expiração e retomada.](figuras/watchdog.gif)

## Laboratório no computador (validado)

Requer Python 3.10+ para o replay, compiladores C11 e C++17, Go e Rust. O teste básico não instala bibliotecas.

```sh
bash check.sh
```

O C do replay e o firmware usam o mesmo `firmware/main/control.h`. Go, Rust e C++ são replays independentes; não são binários para ESP32. A validação compara CSV completo em cinco linguagens e testa os limites no Python. A visualização pode ser recriada com Pillow e fontes DejaVu no Linux:

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python lab_mujoco.py
python gerar_figuras.py
```

O cenário simulado usa feedback real do MuJoCo via Gymnasium. A interrupção é injetada no código, não na rede. A ação do ambiente é N·m, nunca duty. Com pausa, o watchdog retorna zero nos passos de 180 a 250 ms; a partir de 260 ms o feedback volta. O estado medido aos 260 ms aparece no artigo. O Gazebo continua no [episódio 12](../12-ros2-gazebo); nenhum teste ROS/Gazebo foi executado neste episódio.

## Bancada opcional: só LED, sem motor

Alvo do exemplo: **ESP32 clássico** (por exemplo ESP32-DevKitC V4, IO18 exposto) e [ESP-IDF 5.5](https://docs.espressif.com/projects/esp-idf/en/release-v5.5/esp32/get-started/index.html). Confira a pinagem da sua placa. Com a placa desligada, ligue IO18 → resistor de **330 Ω** → ânodo de um LED simples; ligue o cátodo ao GND da placa. Não use este circuito com motor, bobina ou carga de potência.

Na pasta `firmware`, com o ambiente do ESP-IDF carregado:

```sh
idf.py set-target esp32
idf.py build
# Substitua PORTA pelo dispositivo USB da sua placa:
idf.py -p PORTA flash monitor
```

O disparo é curto: reinicie a placa para repetir, ou use analisador lógico no IO18 com GND comum. Espera-se saída inicialmente baixa, PWM de 5 kHz, mudança após entrada válida, intervalo apagado na pausa e retomada com nova amostra. O firmware usa uma sequência sintética de execução única; não há sensor ou interface serial de comandos. `CONFIG_FREERTOS_HZ=1000` define o tick configurado, não um compromisso de latência. A tarefa pode perder amostras de demonstração se for atrasada. O firmware ESP-IDF e a medição do pino ficam pendentes de teste; só o núcleo C portátil e a física simulada foram executados.

O watchdog verifica idade **local de recepção** e assume sessão única. Não detecta atrasos anteriores à recepção ou uma tarefa parada. Não é uma parada de emergência. Não acople um motor com este exemplo.

## Captura do MuJoCo

![Braço no laboratório MuJoCo aos 220 ms, com o watchdog vencido e torque zerado; não é um teste com o ESP32.](figuras/mujoco-captura.png)

Braço no laboratório MuJoCo aos 220 ms, com o watchdog vencido e torque zerado; não é um teste com o ESP32.

Para gerar novamente, na pasta do episódio com as dependências do laboratório:

```bash
MUJOCO_GL=egl python capturar_mujoco.py
```

O comando acima usa EGL para renderização sem janela no Linux.
