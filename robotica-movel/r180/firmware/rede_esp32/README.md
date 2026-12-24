# A rede do R180 no ESP32

Mede quanto tempo o chip leva para decidir com a melhor rede e confere se ele chega às mesmas ações do computador. **Não aciona nenhum pino.** Deixe a placa só no USB, sem motores nem bateria.

```bash
# na pasta de cima, com o ambiente do projeto
python -m sim.export_c                 # escreve src/rede_dados.h, menos de 1 minuto

# aqui, com o PlatformIO instalado
pio run -t upload                      # apaga o programa que estiver na placa
pio device monitor
```

Antes de gravar, dá para guardar o que está na placa: `esptool --port PORTA --baud 230400 read-flash 0 0x400000 copia.bin`. Para voltar: `esptool --port PORTA --baud 230400 write-flash 0 copia.bin`. Não publique essa cópia: ela pode ter senhas de Wi-Fi.

| Arquivo | O que faz |
|---|---|
| `src/rede.c` | a rede em inteiros e a original em 32 bits. Compila também no computador, e `tests/test_export_c.py` compara com o Python |
| `src/main.cpp` | copia os pesos para a RAM, mede 200 decisões de cada versão e repete |
| `src/rede_dados.h` | pesos e exemplos, gerado. Não vai para o Git |

Os resultados estão no [plano da rede única](../../../13-r180-rede-unica/PLANO-REDE-UNICA.md).
