// A parte do robô que não sabe que existe uma placa. Roda igual no computador e no ESP32.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include "maquina.hpp"
#include "pid.hpp"

constexpr float CICLO = 0.020f;                    // s
constexpr float VOLTS_MOTOR = 6.0f;                // o motor é de 6 V; a bateria chega a 8,4
constexpr float VOLTA = 6.2831853f;                // rad

struct Medidas {                                   // troque pelas do SEU robô
  float raio_e = 0.0325f, raio_d = 0.0325f;        // m
  float bitola = 0.150f;                           // m
  float contagens = 1320;                          // por volta da roda
};

struct Par { float e = 0, d = 0; };                // esquerda e direita
struct Pose { float x = 0, y = 0, rumo = 0; };     // m, m, rad

/** Soma o que as rodas andaram. */
inline Pose anda(Pose p, Par giro, const Medidas &m) {
  const float e = giro.e * m.raio_e, d = giro.d * m.raio_d;
  const float meio = p.rumo + (d - e) / m.bitola / 2;
  return {p.x + (e + d) / 2 * std::cos(meio), p.y + (e + d) / 2 * std::sin(meio), p.rumo + (d - e) / m.bitola};
}

/** Um pedaço da missão: andar em linha reta ou girar no lugar. */
struct Trecho { float metros = 0, giro = 0; };

/** Velocidade que falta para chegar, sem passar de `maxima` nem morrer antes do fim. */
inline float chega(float falta, float ganho, float minima, float maxima) {
  return std::copysign(std::clamp(ganho * std::abs(falta), minima, maxima), falta);
}

/** Segue uma lista de trechos e diz a que velocidade cada roda deve girar. */
class Missao {
 public:
  void comeca(std::array<Trecho, 8> trechos, int quantos) { trechos_ = trechos; quantos_ = quantos; atual_ = 0; inicio_ = {}; v_ = 0; }
  bool acabou() const { return atual_ >= quantos_; }

  Par passo(const Pose &p, const Medidas &m) {
    if (acabou()) return {};
    const Trecho &t = trechos_[atual_];
    const float dx = p.x - inicio_.x, dy = p.y - inicio_.y;
    const float andou = dx * std::cos(inicio_.rumo) + dy * std::sin(inicio_.rumo);
    const float desvio = dy * std::cos(inicio_.rumo) - dx * std::sin(inicio_.rumo);
    const float falta_metros = t.metros - andou, falta_giro = inicio_.rumo + t.giro - p.rumo;

    const bool reta = t.metros != 0;
    if (reta ? std::abs(falta_metros) < 0.004f : std::abs(falta_giro) < 0.01f) {
      inicio_ = {inicio_.x + t.metros * std::cos(inicio_.rumo), inicio_.y + t.metros * std::sin(inicio_.rumo), inicio_.rumo + t.giro};
      atual_++;
      v_ = 0;
      return {};
    }
    const float quer = reta ? chega(falta_metros, 2, 0.03f, 0.25f) : 0;
    v_ += std::clamp(quer - v_, -0.5f * CICLO, 0.5f * CICLO);       // 0,5 m/s²: a roda não patina
    const float giro = reta ? 4 * falta_giro - 8 * desvio : chega(falta_giro, 3, 0.25f, 1.5f);
    return {(v_ - giro * m.bitola / 2) / m.raio_e, (v_ + giro * m.bitola / 2) / m.raio_d};
  }

 private:
  std::array<Trecho, 8> trechos_{};
  int quantos_ = 0, atual_ = 0;
  Pose inicio_{};
  float v_ = 0;
};

enum class Defeito { Nenhum, SemPulso, AoContrario, SemForca, BateriaFraca, Atraso };

struct Leitura {
  int e = 0, d = 0;                                // contagens desde o ciclo anterior
  float bateria = 0;                               // V, antes do botão de emergência
  float motores = 0;                               // V, depois do botão
  bool no_prazo = true;
};

/** Um ciclo inteiro: lê, confere, decide. Devolve o PWM de cada motor, de -1 a 1. */
class Robo {
 public:
  explicit Robo(Medidas m = {}) : m_(m) {}

  void comeca(std::array<Trecho, 8> trechos, int quantos) {
    if (modo_ != Modo::Parado) return;
    missao_.comeca(trechos, quantos);
    pose_ = {};
    ligar_ = true;
  }
  void para() { ligar_ = false; }
  void rearma() { rearmar_ = true; }

  Par passo(const Leitura &l) {
    const Par giro{l.e * VOLTA / m_.contagens, l.d * VOLTA / m_.contagens};
    pose_ = anda(pose_, giro, m_);
    const Par roda{giro.e / CICLO, giro.d / CICLO};

    const Defeito agora = confere(l, roda);
    if (modo_ == Modo::Ligado && agora != Defeito::Nenhum) defeito_ = agora;
    if (missao_.acabou()) ligar_ = false;
    if (modo_ == Modo::Parado && agora != Defeito::Nenhum) ligar_ = false;   // pedido recusado não fica na espera
    const Modo antes = modo_;
    modo_ = proximo(modo_, {.ligar = ligar_, .rearmar = rearmar_, .tudo_bem = agora == Defeito::Nenhum});
    if (modo_ == Modo::Falha) ligar_ = false;        // rearmar não religa
    if (antes == Modo::Falha && modo_ == Modo::Parado) defeito_ = Defeito::Nenhum;
    rearmar_ = false;

    if (modo_ != Modo::Ligado) {
      volts_ = {};
      pid_e_.zera();
      pid_d_.zera();
      return {};
    }
    const Par alvo = missao_.passo(pose_, m_);
    volts_ = {pid_e_.passo(alvo.e, roda.e, CICLO), pid_d_.passo(alvo.d, roda.d, CICLO)};
    return {volts_.e / l.bateria, volts_.d / l.bateria};
  }

  Modo modo() const { return modo_; }
  Defeito defeito() const { return defeito_; }
  const Pose &pose() const { return pose_; }

 private:
  Defeito confere(const Leitura &l, Par roda) {
    const bool calada = (std::abs(volts_.e) > 3 && l.e == 0) || (std::abs(volts_.d) > 3 && l.d == 0);
    const bool contra = volts_.e * roda.e < -2 || volts_.d * roda.d < -2;
    calada_ = calada ? calada_ + 1 : 0;
    contra_ = contra ? contra_ + 1 : 0;
    fraca_ = l.bateria < 6.4f ? fraca_ + 1 : 0;
    if (!l.no_prazo) return Defeito::Atraso;
    if (l.motores < 5) return Defeito::SemForca;     // botão apertado ou fusível aberto
    if (fraca_ >= 50) return Defeito::BateriaFraca;  // 1 s abaixo de 3,2 V por célula
    if (calada_ >= 15) return Defeito::SemPulso;     // 0,3 s
    if (contra_ >= 15) return Defeito::AoContrario;
    return Defeito::Nenhum;
  }

  Medidas m_;
  Missao missao_;
  Pose pose_;
  Pid pid_e_{{.kp = 0.14f, .ki = 1.4f, .kd = 0}, VOLTS_MOTOR}, pid_d_{{.kp = 0.14f, .ki = 1.4f, .kd = 0}, VOLTS_MOTOR};
  Par volts_;
  Modo modo_ = Modo::Parado;
  Defeito defeito_ = Defeito::Nenhum;
  bool ligar_ = false, rearmar_ = false;
  int calada_ = 0, contra_ = 0, fraca_ = 0;
};

inline constexpr std::array<Trecho, 8> RETA{{{.metros = 2}}};
inline constexpr std::array<Trecho, 8> PIAO{{{.giro = 10 * VOLTA}}};
inline constexpr std::array<Trecho, 8> QUADRADO{{{.metros = 1}, {.giro = VOLTA / 4}, {.metros = 1}, {.giro = VOLTA / 4},
                                                 {.metros = 1}, {.giro = VOLTA / 4}, {.metros = 1}, {.giro = VOLTA / 4}}};
