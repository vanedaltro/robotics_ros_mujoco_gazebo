// O YOLO de bolso, só com inteiros até a última camada. Compila igual no ESP32 e no computador.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace yolo {

enum class Tipo : uint8_t { cheia, fundo, ponto };

struct Camada {
  Tipo tipo;
  int entra, sai, passo;
  const int8_t* pesos;      // cheia: [sai][3][3]   fundo: [sai][3][3]   ponto: [sai][entra]
  const int32_t* vies;      // [sai]
  const int32_t* mult;      // [sai]  resultado = conta * 8 * mult / 2^(32 + desloca)
  const uint8_t* desloca;   // [sai]
};

struct Caixa { float nota, x0, y0, x1, y1; };   // em fração da foto

}  // namespace yolo

#include "pesos.h"          // gerado por quantizar.py

namespace yolo {

// Só a metade alta do produto de 64 bits interessa, e o ESP32 a calcula em uma instrução.
// O 8 dá folga aos canais de peso grande: sem ele, o deslocamento deles daria zero ou menos.
inline uint8_t volta_para_8_bits(int32_t conta, int32_t mult, int32_t meio, int desloca) {
  const int32_t alto = int32_t(int64_t(conta * 8) * mult >> 32);
  return uint8_t(std::clamp<int32_t>((alto + meio) >> desloca, 0, 255));   // cortar em 0 já é a ReLU
}

// Soma de x[i] * w[i]. No ESP32 original, "mula" multiplica e acumula em um ciclo; no resto do mundo, C++ comum.
// O chip lê bytes sem sinal; "sext" devolve o sinal dos pesos.
inline int32_t soma_ponto(const uint8_t* x, const int8_t* w, int n) {
  int32_t s = 0;
#ifdef __XTENSA__
  int blocos = n / 4, x0, x1, w0, w1;
  n -= blocos * 4;
  if (blocos) {
    asm volatile(
        "wsr.acclo %[s]\n wsr.acchi %[s]\n"
        "loopnez %[blocos], 1f\n"
        "l8ui %[x0], %[x], 0\n l8ui %[w0], %[w], 0\n l8ui %[x1], %[x], 1\n l8ui %[w1], %[w], 1\n"
        "sext %[w0], %[w0], 7\n sext %[w1], %[w1], 7\n"
        "mula.aa.ll %[x0], %[w0]\n mula.aa.ll %[x1], %[w1]\n"
        "l8ui %[x0], %[x], 2\n l8ui %[w0], %[w], 2\n l8ui %[x1], %[x], 3\n l8ui %[w1], %[w], 3\n"
        "sext %[w0], %[w0], 7\n sext %[w1], %[w1], 7\n"
        "mula.aa.ll %[x0], %[w0]\n mula.aa.ll %[x1], %[w1]\n"
        "addi %[x], %[x], 4\n addi %[w], %[w], 4\n"
        "1:\n rsr.acclo %[s]\n"
        : [s] "+r"(s), [x] "+r"(x), [w] "+r"(w), [x0] "=&r"(x0), [x1] "=&r"(x1), [w0] "=&r"(w0), [w1] "=&r"(w1)
        : [blocos] "r"(blocos)
        : "memory");
  }
#else
  for (; n >= 4; n -= 4, x += 4, w += 4)
    s += x[0] * w[0] + x[1] * w[1] + x[2] * w[2] + x[3] * w[3];
#endif
  for (; n > 0; --n) s += *x++ * *w++;
  return s;
}

// Janela 3 x 3 na beirada da foto. "fora" é o valor de quem cai para fora.
inline int32_t soma_beirada(const uint8_t* x, int w, int h, int canais, int cx, int cy, const int8_t* p, int fora) {
  int32_t s = 0;
  for (int j = -1; j <= 1; ++j)
    for (int i = -1; i <= 1; ++i, ++p) {
      const int px = cx + i, py = cy + j;
      const bool dentro = px >= 0 && py >= 0 && px < w && py < h;
      s += (dentro ? x[(py * w + px) * canais] : fora) * *p;
    }
  return s;
}

// Calcula os canais [de, ate) da camada. Dois núcleos podem fazer metades diferentes ao mesmo tempo.
inline void canais(const Camada& c, const uint8_t* x, uint8_t* y, int w, int h, int de, int ate) {
  for (int k = de; k < ate; ++k) {
    uint8_t* saida = y + k;
    const int32_t vies = c.vies[k], mult = c.mult[k];
    const int desloca = c.desloca[k], meio = 1 << (desloca - 1), entra = c.entra, sai = c.sai, passo = c.passo;
    if (c.tipo == Tipo::ponto) {
      const int8_t* p = c.pesos + k * entra;
      const uint8_t* e = x;
      for (int i = 0; i < w * h; ++i, e += entra, saida += sai)
        *saida = volta_para_8_bits(soma_ponto(e, p, entra) + vies, mult, meio, desloca);
    } else {
      const bool cheia = c.tipo == Tipo::cheia;      // só a primeira: um canal entra, a foto
      const int8_t* p = c.pesos + k * 9;
      const int p0 = p[0], p1 = p[1], p2 = p[2], p3 = p[3], p4 = p[4], p5 = p[5], p6 = p[6], p7 = p[7], p8 = p[8];
      const uint8_t* e = cheia ? x : x + k;
      const int linha = w * entra, anda = entra * passo, fora = cheia ? 128 : 0;
      for (int cy = 0; cy < h; cy += passo) {
        const bool meio_da_foto = cy > 0 && cy < h - 1;
        const uint8_t *m = e + cy * linha, *a = m - linha, *b = m + linha;
        for (int cx = 0; cx < w; cx += passo, a += anda, m += anda, b += anda, saida += sai) {
          const int32_t s = meio_da_foto && cx > 0 && cx < w - 1
              ? a[-entra] * p0 + a[0] * p1 + a[entra] * p2 + m[-entra] * p3 + m[0] * p4 + m[entra] * p5 +
                    b[-entra] * p6 + b[0] * p7 + b[entra] * p8
              : soma_beirada(e, w, h, entra, cx, cy, p, fora);
          *saida = volta_para_8_bits(s + vies, mult, meio, desloca);
        }
      }
    }
  }
}

// A última camada não volta para 8 bits: vira número com vírgula, pronto para as sigmoides.
inline void ultima(const uint8_t* x, float* saida) {
  for (int k = 0; k < 5; ++k)
    for (int i = 0; i < COLUNAS * LINHAS; ++i)
      saida[k * COLUNAS * LINHAS + i] = (soma_ponto(x + i * FIM_ENTRA, FIM_PESOS + k * FIM_ENTRA, FIM_ENTRA) + FIM_VIES[k]) * FIM_ESCALA[k];
}

// Roda a rede inteira. "divide(tarefa, n)" chama tarefa(de, ate) até cobrir n canais, em um núcleo ou em dois.
template <class Divide>
void rede(const uint8_t* foto, uint8_t* a, uint8_t* b, float* saida, Divide divide) {
  const uint8_t* x = foto;
  uint8_t* y = a;
  int w = LARGURA, h = ALTURA;
  for (const Camada& c : CAMADAS) {
    divide([&](int de, int ate) { canais(c, x, y, w, h, de, ate); }, c.sai);
    w /= c.passo;
    h /= c.passo;
    x = y;
    y = (y == a) ? b : a;
  }
  ultima(x, saida);
}

inline float sigmoide(float v) { return 1.0f / (1.0f + std::exp(-v)); }

inline float iou(const Caixa& a, const Caixa& b) {
  const float w = std::min(a.x1, b.x1) - std::max(a.x0, b.x0), h = std::min(a.y1, b.y1) - std::max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return w * h / ((a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - w * h);
}

// Lê as 48 células e deixa só a melhor caixa de cada pessoa. Devolve quantas ficaram.
inline int caixas(const float* s, float limiar, Caixa* saida, int maximo) {
  constexpr int N = COLUNAS * LINHAS;
  Caixa todas[N];
  int n = 0, ficam = 0;
  for (int i = 0; i < N; ++i) {
    const float nota = sigmoide(s[i]);
    if (nota < limiar) continue;
    const float x = (i % COLUNAS + 2 * sigmoide(s[N + i]) - 0.5f) / COLUNAS;
    const float y = (i / COLUNAS + 2 * sigmoide(s[2 * N + i]) - 0.5f) / LINHAS;
    const float w = sigmoide(s[3 * N + i]) / 2, h = sigmoide(s[4 * N + i]) / 2;
    todas[n++] = {nota, x - w, y - h, x + w, y + h};
  }
  std::sort(todas, todas + n, [](const Caixa& a, const Caixa& b) { return a.nota > b.nota; });
  for (int i = 0; i < n && ficam < maximo; ++i)
    if (std::none_of(saida, saida + ficam, [&](const Caixa& f) { return iou(f, todas[i]) > 0.5f; })) saida[ficam++] = todas[i];
  return ficam;
}

}  // namespace yolo
