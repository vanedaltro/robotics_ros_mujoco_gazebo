# Robótica do Zero #14 · Sim-to-Real e randomização da dinâmica

[Artigo](artigo.md) · [Post para LinkedIn](post-linkedin.md) · [Resultados portáteis](resumo-portatil.txt) · [Resultados MuJoCo](resumo-mujoco.txt)

![Braços simulados comparando mundo ideal e cenário reservado perturbado.](figuras/sim-to-real.gif)

## Teste rápido em cinco linguagens

Em um ambiente com Python 3.10+, Go, Rust e compiladores C11 e C++17:

```sh
bash check.sh
```

São seis testes unitários e **224 resultados pareados** (112 plantas × 2 controladores) em Python, C, C++, Go e Rust. O verificador aceita diferença absoluta de até 2e-8 nas métricas impressas. Go, Rust, C e C++ reproduzem a física didática; não instalam Gymnasium nem controlam hardware. O CSV gerado pelo laboratório é a entrada comum, não uma interface de ingestão de dados externos.

## Regenerar e cruzar com uma segunda simulação

```sh
python3 sim.py --gerar           # ajusta em sementes de ajuste; recria fixture.csv
python3 sim.py --csv > metricas.csv
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python lab_mujoco.py             # MuJoCo + verificação da interface Gymnasium
python gerar_figuras.py          # Pillow; fontes DejaVu no Linux
```

- `fixture.csv`: grupo, caso, controlador, carga kg, amortecimento N·m·s/rad, atrito N·m, multiplicador do torque, passos de atraso, viés rad, amplitude periódica rad, fase, pose inicial rad, Kp, Kd e escala de feedforward. Cada par compartilha os parâmetros do cenário.
- O controlador vê observações com atraso e erro; o avaliador usa a pose sem ruído. A espera é simulada por um buffer de observações, não por rede real.
- O modelo portátil usa Euler semi-implícito e atrito suavizado por tanh; no MuJoCo, a junta usa `frictionloss`. Não comparamos números de um motor com o outro como teste de paridade.
- Métricas: RMSE por execução ao longo de 220 passos, erro absoluto médio nos 30 últimos passos, porcentagem saturada e sucesso (todos os últimos 30 erros dentro de ±5°). Agregamos por grupo, com P90 por posto mais próximo acima.
- O GIF usa o caso 4 pré-selecionado para ilustrar as diferentes trajetórias; a conclusão usa todos os cenários. No teste reservado, houve redução do RMSE, não aumento dos sucessos.
- Nenhum teste em placa ou robô físico. O [episódio 13](../13-esp32-pwm-watchdog/) mostra a etapa do LED. Nenhum ensaio novo de ROS/Gazebo foi feito aqui.

Este projeto é didático. Aplique critérios de bancada e proteção independente antes de atuar em qualquer mecanismo físico. O stress do simulador não é um procedimento para repetir em hardware.

## Captura do MuJoCo

![Braço no MuJoCo no caso reservado 0, após 140 passos com o controlador ajustado com randomização.](figuras/mujoco-captura.png)

Braço no MuJoCo no caso reservado 0, após 140 passos com o controlador ajustado com randomização.

Para gerar novamente, na pasta do episódio com as dependências do laboratório:

```bash
MUJOCO_GL=egl python capturar_mujoco.py
```

O comando acima usa EGL para renderização sem janela no Linux.
