#include <cmath>
#include <cstdio>
#include "placa/src/maquina.hpp"
#include "placa/src/pid.hpp"

const char *nome(Modo m) {
  return m == Modo::Parado ? "parado" : m == Modo::Ligado ? "ligado" : "falha";
}

int main() {
  const float H = 0.010f;
  Pid pid({.kp = 0.02f, .ki = 0.16f, .kd = 0}, 1);
  Modo modo = Modo::Parado;
  float roda = 0, pwm = 0;                       // rad/s, de -1 a 1
  int sem_pulso = 0;                             // ciclos com comando alto e roda parada

  for (int ciclo = 0; ciclo <= 300; ciclo++) {
    const float t = ciclo * H, medida = t < 2.4f ? roda : 0;
    sem_pulso = std::abs(pwm) > 0.4f && medida == 0 ? sem_pulso + 1 : 0;
    modo = proximo(modo, {.ligar = true, .rearmar = false, .tudo_bem = sem_pulso < 20});
    if (modo == Modo::Ligado) pwm = pid.passo(36.8f, medida, H);
    else { pwm = 0; pid.zera(); }

    if (ciclo % 60 == 0 || ciclo == 241) {
      std::printf("%4.2f s  %-6s  roda %5.1f rad/s  pwm %4.2f\n", t, nome(modo), roda, pwm);
    }
    const float ganho = t < 1.2f ? 73.6f : 55.2f;
    roda += (1 - std::exp(-H / 0.120f)) * (ganho * pwm - roda);
  }
}
