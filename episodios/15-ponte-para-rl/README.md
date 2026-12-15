# Episódio 15 · A ponte para Reinforcement Learning

[Artigo com conta e diagramas](artigo.md) · [Texto do post](post-linkedin.md) · [Resultados por caso](resultados.csv)

![PID e MPC no mesmo alvo](figuras/comparar.gif)

O episódio encerra o Bloco 3 com um ambiente Gymnasium + MuJoCo e dois controladores de referência. Python executa o ambiente e mede PID/MPC. Go, Rust, C e C++ conferem o contrato portátil de recompensa, permanência, sucesso, falha e truncamento. Não implementam o motor de física nem os controladores completos. Nenhuma política de RL foi treinada; o braço físico, Gazebo e ESP32 não foram testados neste capítulo.

## Rodar

```bash
cd episodios/15-ponte-para-rl
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
bash check.sh
python benchmark.py
python gerar_figuras.py
```

`check.sh` pede Go, Rust e compiladores C11 e C++17. O gerador das figuras usa DejaVu Sans; instale a família de fontes DejaVu se ela não estiver no sistema. `benchmark.py` sobrescreve CSV e JSON; a latência depende da CPU e da carga do sistema. Os resultados publicados são de uma única execução em CPU, com Python 3.12.16, MuJoCo 4.1.0 e Gymnasium 1.4.0. Os 48 casos de avaliação foram gerados com a semente 150615; [o benchmark](benchmark.py) registra as distribuições e o protocolo. Para a próxima política aprendida, use outras sementes durante o treino e mantenha o teste separado.

## Captura do MuJoCo

![Braço do ambiente Gymnasium + MuJoCo, caso 0 com a referência PID; não houve treino de RL.](figuras/mujoco-captura.png)

Braço do ambiente Gymnasium + MuJoCo, caso 0 com a referência PID; não houve treino de RL.

Para gerar novamente, na pasta do episódio com as dependências do laboratório:

```bash
MUJOCO_GL=egl python capturar_mujoco.py
```

O comando acima usa EGL para renderização sem janela no Linux.
