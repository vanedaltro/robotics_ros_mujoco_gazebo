#include <chrono>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <stdexcept>
#include <string>
#include <gz/plugin/Register.hh>
#include <gz/sim/Joint.hh>
#include <gz/sim/Model.hh>
#include <gz/sim/System.hh>
#include "pi.hh"

using namespace gz::sim;
class Controle final : public System, public ISystemConfigure,
                       public ISystemPreUpdate, public ISystemPostUpdate {
  Joint eixo{kNullEntity};
  PI pi{false};
  std::ofstream csv;
  unsigned long steps = 0;
  double ref = 3;
  double speed = 0;

public:
  void Configure(const Entity &entity, const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    eixo = Joint(Model(entity).JointByName(ecm, "x"));
    if (eixo.Entity() == kNullEntity) throw std::runtime_error("Junta x ausente");
    eixo.EnableVelocityCheck(ecm);
    eixo.EnablePositionCheck(ecm);
    const char *mode = std::getenv("CONTROLE_MODO");
    const char *path = std::getenv("CONTROLE_CSV");
    if (!mode || !path || (std::string(mode) != "pi" && std::string(mode) != "anti"))
      throw std::runtime_error("Defina CONTROLE_MODO=pi/anti e CONTROLE_CSV");
    pi.anti = std::string(mode) == "anti";
    csv.open(path);
    if (!csv) throw std::runtime_error("O CSV não pode ser gravado");
    csv << std::setprecision(14)
        << "t_s,meta_m_s,x_m,v_m_s,torque_pedido_nm,torque_aplicado_nm,integral_nm\n";
  }
  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    if (steps % 20 == 0) {
      ref = steps < 4000 ? 3.0 : 1.0;
      pi.update(ref, speed);
    }
    // A força equivalente atua na junta linear, sem roda nem contato.
    eixo.SetForce(ecm, {pi.torque / .05});
  }
  void PostUpdate(const UpdateInfo &info, const EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    ++steps;
    const auto v = eixo.Velocity(ecm);
    const auto x = eixo.Position(ecm);
    if (v && v->size() == 1) speed = (*v)[0];
    if (steps % 20 != 0) return;
    if (!v || v->size() != 1 || !x || x->size() != 1)
      throw std::runtime_error("Telemetria de posição/velocidade da junta indisponível");
    const double time = std::chrono::duration<double>(info.simTime).count();
    csv << time << ',' << ref << ',' << (*x)[0] << ',' << speed
        << ',' << pi.raw << ',' << pi.torque << ',' << pi.z << '\n';
  }
};
GZ_ADD_PLUGIN(Controle, System, ISystemConfigure, ISystemPreUpdate, ISystemPostUpdate)
