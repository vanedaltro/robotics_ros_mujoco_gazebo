// O firmware contra um robô simulado: calibra, faz o quadrado e provoca cada defeito.
#include <cassert>
#include <cstdio>
#include "placa/src/robo.hpp"

/** O robô "de verdade": rodas, motores e bitola um pouco diferentes do que o programa pensa. */
struct Mundo {
  Medidas chao{.raio_e = 0.0327f, .raio_d = 0.0323f, .bitola = 0.156f, .contagens = 1320};
  Par forca{3.67f, 3.30f};                         // rad/s por volt: o motor direito é 10% mais fraco
  Par roda, angulo;
  Pose pose;
  float bateria = 7.6f;
  bool botao_apertado = false, fio_solto = false, encoder_trocado = false;
  int lido_e = 0, lido_d = 0;

  /** Um ciclo do programa e, em seguida, 20 ms de física. */
  void vive(Robo &robo) {
    const Par pwm = robo.passo(le());
    anda_um_ciclo(pwm, robo.modo() == Modo::Ligado && !botao_apertado);
  }
  void anda_um_ciclo(Par pwm, bool ponte_ligada = true) {
    const float h = 0.001f;
    for (int k = 0; k < 20; k++) {
      roda.e = motor(roda.e, forca.e, pwm.e, ponte_ligada, h);
      roda.d = motor(roda.d, forca.d, pwm.d, ponte_ligada, h);
      angulo.e += h * roda.e;
      angulo.d += h * roda.d;
      pose = anda(pose, {h * roda.e, h * roda.d}, chao);
    }
  }
  float motor(float w, float ganho, float pwm, bool ponte_ligada, float h) const {
    const float volts = pwm * bateria, atrito = 0.5f;
    if (w == 0 && std::abs(volts) < atrito) return 0;
    const float puxa = ganho * (volts - std::copysign(atrito, w != 0 ? w : volts));
    const float novo = w + h / 0.10f * (puxa - (ponte_ligada ? w : 0));   // solto, o motor não freia
    return w * novo < 0 ? 0 : novo;                // o atrito para a roda, não a empurra
  }
  Leitura le() {
    const int e = std::floor(angulo.e / VOLTA * chao.contagens), d = std::floor(angulo.d / VOLTA * chao.contagens);
    Leitura l{.e = e - lido_e, .d = d - lido_d, .bateria = bateria, .motores = botao_apertado ? 0 : bateria};
    lido_e = e;
    lido_d = d;
    if (fio_solto) l.e = 0;
    if (encoder_trocado) l.e = -l.e;
    return l;
  }
};

const char *nome(Defeito d) {
  constexpr const char *NOMES[]{"nenhum", "sem pulso", "ao contrario", "sem forca", "bateria fraca", "atraso"};
  return NOMES[static_cast<int>(d)];
}

/** Roda até parar. Devolve onde o robô ficou de verdade. */
Pose faz(const Medidas &m, const std::array<Trecho, 8> &missao, int trechos) {
  Mundo mundo;
  Robo robo(m);
  robo.comeca(missao, trechos);
  int ciclo = 0;
  do mundo.vive(robo);
  while (robo.modo() == Modo::Ligado && ++ciclo < 6000);
  for (int k = 0; k < 50; k++) mundo.vive(robo);
  assert(robo.modo() == Modo::Parado && robo.defeito() == Defeito::Nenhum);
  return mundo.pose;
}

template <typename Estraga>
void provoca(const char *caso, Defeito esperado, Estraga estraga) {
  Mundo mundo;
  Robo robo;
  robo.comeca(RETA, 1);
  for (int k = 0; k < 100; k++) mundo.vive(robo);
  const float antes = mundo.pose.x;
  estraga(mundo);
  int ciclos = 0;
  for (; robo.modo() != Modo::Falha && ciclos < 500; ciclos++) mundo.vive(robo);
  for (int k = 0; k < 100; k++) mundo.vive(robo);
  std::printf("%-24s %-14s %4.0f ms, andou %4.1f cm\n", caso, nome(robo.defeito()), 1000 * ciclos * CICLO, 100 * (mundo.pose.x - antes));
  assert(robo.defeito() == esperado && mundo.roda.e == 0 && mundo.roda.d == 0);

  mundo.botao_apertado = mundo.fio_solto = mundo.encoder_trocado = false;
  mundo.bateria = 7.6f;
  for (int k = 0; k < 50; k++) mundo.vive(robo);
  assert(robo.modo() == Modo::Falha);              // consertar não religa
  robo.rearma();
  for (int k = 0; k < 50; k++) mundo.vive(robo);
  assert(robo.modo() == Modo::Parado && mundo.roda.e == 0);
}

/** Pedir uma missão com o botão apertado não pode virar um arranque quando ele for solto. */
void solta_o_botao() {
  Mundo mundo;
  Robo robo;
  mundo.botao_apertado = true;
  robo.comeca(RETA, 1);
  for (int k = 0; k < 50; k++) mundo.vive(robo);
  mundo.botao_apertado = false;
  for (int k = 0; k < 100; k++) mundo.vive(robo);
  std::printf("soltar o botao           robo %s\n", mundo.pose.x == 0 ? "parado" : "ANDOU SOZINHO");
  assert(mundo.pose.x == 0 && robo.modo() == Modo::Parado);
}

int main() {
  Mundo solto;
  while (solto.pose.x < 2 && solto.angulo.e < 200) solto.anda_um_ciclo({0.4f, 0.4f});
  std::printf("mesmo PWM nas duas rodas: aos 2 m, %.0f cm para o lado\n", 100 * solto.pose.y);

  const Medidas antes;
  const Pose reta = faz(antes, RETA, 1), piao = faz(antes, PIAO, 1), torto = faz(antes, QUADRADO, 8);
  std::printf("reta de 2 m:   andou %.3f m, desvio de %.1f cm\n", reta.x, 100 * reta.y);
  std::printf("dez voltas:    girou %.0f graus\n", piao.rumo * 360 / VOLTA);
  std::printf("quadrado:      acabou a %.1f cm da largada\n", 100 * std::hypot(torto.x, torto.y));

  // As três medidas de trena viram três números
  const float medio = antes.raio_e * reta.x / 2;
  const float bitola = antes.bitola * (medio / antes.raio_e) * (10 * VOLTA / piao.rumo);
  const float diferenca = 2 * reta.y * bitola * antes.raio_e / (reta.x * 2);
  const Medidas novas{medio - diferenca / 2, medio + diferenca / 2, bitola, antes.contagens};
  std::printf("calibrado:     raios %.2f e %.2f mm, bitola %.1f mm\n", 1000 * novas.raio_e, 1000 * novas.raio_d, 1000 * novas.bitola);

  const Pose certo = faz(novas, QUADRADO, 8);
  std::printf("quadrado:      acabou a %.1f cm da largada\n\n", 100 * std::hypot(certo.x, certo.y));
  assert(std::hypot(certo.x, certo.y) < 0.03f);

  provoca("botao de emergencia", Defeito::SemForca, [](Mundo &m) { m.botao_apertado = true; });
  provoca("fio do encoder solto", Defeito::SemPulso, [](Mundo &m) { m.fio_solto = true; });
  provoca("fios do encoder trocados", Defeito::AoContrario, [](Mundo &m) { m.encoder_trocado = true; });
  provoca("bateria no fim", Defeito::BateriaFraca, [](Mundo &m) { m.bateria = 6.3f; });
  solta_o_botao();
}
