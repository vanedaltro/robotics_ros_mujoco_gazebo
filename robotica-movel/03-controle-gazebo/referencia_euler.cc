// Teste independente do Gazebo: usa o mesmo PI, mas integra a EDO à mão.
#include "pi.hh"
#include <fstream>
#include <iomanip>
#include <iostream>
#include <string>

int main(int argc, char **argv) {
  if (argc != 2) return 2;
  for (std::string mode : {"pi", "anti"}) {
    std::ofstream csv(std::string(argv[1]) + "/" + mode + ".csv");
    if (!csv) return 3;
    csv << std::setprecision(12) << "t_s,meta_m_s,x_m,v_m_s,torque_pedido_nm,torque_aplicado_nm,integral_nm\n";
    double x = 0, v = 0;
    PI pi{mode == "anti"};
    int cut = 0, last = 0;
    for (int n = 0; n < 2000; ++n) {
      const double ref = n < 200 ? 3.0 : 1.0;
      const double u = pi.update(ref, v);
      x += .01 * v;
      v += .01 * (10 * u - .5 * v);
      cut += std::abs(pi.raw) > .100000000001;
      if (n >= 200 && std::abs(v - 1) > .02) last = n + 1;
      csv << (n+1)*.01 << ',' << ref << ',' << x << ',' << v << ','
          << pi.raw << ',' << u << ',' << pi.z << '\n';
    }
    if ((mode == "pi" && (cut != 400 || last != 1288)) ||
        (mode == "anti" && (cut != 200 || last != 1023))) {
      std::cerr << "Divergência em relação ao laboratório Euler: " << mode << '\n';
      return 1;
    }
  }
}
