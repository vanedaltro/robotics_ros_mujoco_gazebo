// Lê fotos de 128 x 96 da entrada e escreve os 240 números de saída de cada uma, com o mesmo yolo.hpp da placa.
#include <cstdio>
#include "../placa/src/yolo.hpp"

int main() {
  static uint8_t foto[yolo::LARGURA * yolo::ALTURA], a[yolo::MAIOR_A], b[yolo::MAIOR_B];
  float saida[5 * yolo::COLUNAS * yolo::LINHAS];
  while (fread(foto, 1, sizeof foto, stdin) == sizeof foto) {
    yolo::rede(foto, a, b, saida, [](auto tarefa, int n) { tarefa(0, n / 2); tarefa(n / 2, n); });
    fwrite(saida, sizeof saida, 1, stdout);
  }
}
