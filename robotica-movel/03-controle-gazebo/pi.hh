#pragma once
#include <algorithm>

// z é a contribuição integral, em N·m, não a integral bruta do erro.
struct PI {
  bool anti;
  double z = 0.0;
  double raw = 0.0;
  double torque = 0.0;

  double update(double ref, double speed) {
    const double error = ref - speed;
    raw = .10 * error + z;
    torque = std::clamp(raw, -.10, .10);
    if (!anti || raw == torque || (raw - torque) * error < 0)
      z += .05 * .01 * error;
    return torque;
  }
};
