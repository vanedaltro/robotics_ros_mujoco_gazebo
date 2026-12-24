#pragma once
#include <algorithm>

struct Ganhos {
  float kp, ki, kd;
};

class Pid {
 public:
  Pid(Ganhos g, float limite) : g_(g), limite_(limite) {}

  float passo(float alvo, float medida, float h) {
    const float erro = alvo - medida;
    const float derivada = comecou_ ? (medida - anterior_) / h : 0;
    anterior_ = medida;
    comecou_ = true;

    const float livre = g_.kp * erro + integral_ - g_.kd * derivada;
    const float saida = std::clamp(livre, -limite_, limite_);
    const bool ajuda_a_sair = (livre > saida) != (erro > 0);
    if (livre == saida || ajuda_a_sair) integral_ += g_.ki * erro * h;
    return saida;
  }

  void zera() { integral_ = anterior_ = 0; comecou_ = false; }

 private:
  Ganhos g_;
  float limite_;
  float integral_ = 0, anterior_ = 0;
  bool comecou_ = false;
};
