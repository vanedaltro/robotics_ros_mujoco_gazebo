#include <cmath>
#include <complex>
#include <cstdio>
#include <cstdlib>

// Um ponto (x, z) vira o complexo x + i z. Girar em torno de +Y é multiplicar por e^(-i a).
using Ponto = std::complex<double>;
constexpr Ponto B{-0.016, -0.039}, C{-0.028, -0.039}, D{-0.025, -0.014}, E{0.0, -0.081};

double angulo(Ponto antes, Ponto depois) { return -std::arg(depois * std::conj(antes)); }

int main(int argc, char** argv) {
    if (argc != 2) return 2;
    const double q = std::strtod(argv[1], nullptr);
    const Ponto b = B * std::polar(1.0, -q);
    const double bc = std::abs(C - B), cd = std::abs(C - D), d = std::abs(D - b);
    const double ao_longo = (bc * bc - cd * cd + d * d) / (2 * d);
    const double h2 = bc * bc - ao_longo * ao_longo;
    if (h2 < 0) { std::fprintf(stderr, "o laço não fecha\n"); return 1; }
    const Ponto c = b + (D - b) / d * Ponto{ao_longo, std::sqrt(h2)};
    const double canela = angulo(C - B, c - b);
    const Ponto e = b + (E - B) * std::polar(1.0, -canela);
    std::printf("%.12f,%.12f,%.12f,%.12f\n", canela, angulo(C - D, c - D), e.real(), e.imag());
}
