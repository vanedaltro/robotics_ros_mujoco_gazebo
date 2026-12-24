# YOLO no ESP32

Um YOLO pequeno, em 8 bits, que acha pessoas rodando dentro de um ESP32 comum, sem PSRAM. A câmera do computador faz as fotos, a USB leva cada uma para a placa e a placa devolve as caixas. A explicação está no capítulo [9.14 · YOLO no ESP32](https://vanedaltro.github.io/robotics_ros_mujoco_gazebo/robo-real/yolo-no-esp32/).

## Rodar com os pesos prontos

Os pesos em 8 bits já estão em `placa/src/pesos.h`. Gravar **substitui** o programa que está na sua placa.

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pio run -d placa -t upload
python demo.py
```

Abra http://localhost:8032 e clique em "Ligar a câmera". As fotos não são gravadas nem saem do computador. Com mais de uma placa ligada, passe a porta: `python demo.py /dev/ttyUSB0`.

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `baixar.py` | baixa cerca de 3 GB do COCO: 12 mil fotos de treino e 5 mil de prova |
| `rede.py` | a rede: 128 × 96 em cinza entra, grade de 8 × 6 sai |
| `treino.py` | treina e mede nas fotos de prova |
| `quantizar.py` | passa para 8 bits, escreve `pesos.h` e confere C++ com Python |
| `placa/src/yolo.hpp` | a rede em C++, igual no ESP32 e no computador |
| `placa/src/main.cpp` | recebe a foto pela USB, divide a conta nos dois núcleos e responde |
| `esp.py`, `demo.py`, `pagina.html` | a conversa com a placa e a página da câmera |
| `testes/placa.py` | compara os 240 números da placa com os do computador e mede o tempo |

## Refazer do zero

```bash
python baixar.py
python treino.py 150
python quantizar.py
pio run -d placa -t upload
python testes/placa.py
```

O treino levou 19 minutos na placa de vídeo de um Mac M2 Max. `quantizar.py` usa o `clang++`.

As marcações do COCO são CC BY 4.0. As fotos são de seus autores no Flickr e não estão neste repositório.
