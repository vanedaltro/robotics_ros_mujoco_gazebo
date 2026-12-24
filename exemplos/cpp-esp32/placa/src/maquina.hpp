#pragma once

enum class Modo { Parado, Ligado, Falha };

struct Entrada {
  bool ligar = false;                            // o que a pessoa quer
  bool rearmar = false;                          // a pessoa viu a falha e liberou
  bool tudo_bem = false;                         // sensores, prazos e limites
};

inline Modo proximo(Modo atual, const Entrada &e) {
  switch (atual) {
    case Modo::Parado: return e.ligar && e.tudo_bem ? Modo::Ligado : Modo::Parado;
    case Modo::Ligado: return !e.tudo_bem ? Modo::Falha : (e.ligar ? Modo::Ligado : Modo::Parado);
    case Modo::Falha: return e.rearmar && e.tudo_bem ? Modo::Parado : Modo::Falha;
  }
  return Modo::Falha;                            // valor impossível: trate como falha
}
