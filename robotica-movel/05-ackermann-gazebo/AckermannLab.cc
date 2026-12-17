#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <stdexcept>
#include <string>
#include <gz/plugin/Register.hh>
#include <gz/sim/Joint.hh>
#include <gz/sim/Model.hh>
#include <gz/sim/System.hh>
#include <gz/sim/Util.hh>

using namespace gz::sim;
class AckermannLab final : public System, public ISystemConfigure,
                          public ISystemPreUpdate, public ISystemPostUpdate {
  Joint rearL{kNullEntity}, rearR{kNullEntity}, steerL{kNullEntity}, steerR{kNullEntity};
  Entity chassis{kNullEntity};
  double deltaL{}, deltaR{}, driveL{4}, driveR{4};
  std::ofstream csv;
  static constexpr unsigned long settle = 500;
  unsigned long steps = 0;
  static double angle(Joint &j, const EntityComponentManager &ecm) {
    auto p = j.Position(ecm);
    if (!p || p->size() != 1) throw std::runtime_error("Junta sem leitura");
    return (*p)[0];
  }
public:
  void Configure(const Entity &entity, const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    Model model(entity);
    rearL = Joint(model.JointByName(ecm, "giro_traseira_esq"));
    rearR = Joint(model.JointByName(ecm, "giro_traseira_dir"));
    steerL = Joint(model.JointByName(ecm, "esterco_esq"));
    steerR = Joint(model.JointByName(ecm, "esterco_dir"));
    chassis = model.LinkByName(ecm, "chassi");
    if (chassis == kNullEntity) throw std::runtime_error("Chassi ausente");
    for (Joint *j : {&rearL, &rearR, &steerL, &steerR}) {
      if (j->Entity() == kNullEntity) throw std::runtime_error("Junta ausente");
      j->EnablePositionCheck(ecm);
    }
    const char *mode = std::getenv("ACK_CASO");
    const char *path = std::getenv("ACK_CSV");
    if (!mode || !path) throw std::runtime_error("Defina ACK_CASO e ACK_CSV");
    const std::string name(mode);
    if (name == "curva") {
      constexpr double L = .60, h = .15, v = .2, wheelRadius = .05;
      const double radius = L / std::tan(std::acos(-1.) / 6.);
      deltaL = std::atan2(L, radius - h);
      deltaR = std::atan2(L, radius + h);
      driveL = v / wheelRadius * (1. - h / radius);
      driveR = v / wheelRadius * (1. + h / radius);
    } else if (name != "reta") throw std::runtime_error("Caso inválido");
    csv.open(path);
    if (!csv) throw std::runtime_error("Não foi possível abrir CSV");
    csv << std::setprecision(13)
        << "tempo_s,x_m,y_m,yaw_rad,delta_e_rad,delta_d_rad,roda_e_rad,roda_d_rad\n";
  }
  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    rearL.SetVelocity(ecm, {steps < settle ? 0. : driveL});
    rearR.SetVelocity(ecm, {steps < settle ? 0. : driveR});
    if (steps == 0) return;
    steerL.SetVelocity(ecm, {std::clamp(30. * (deltaL - angle(steerL, ecm)), -4., 4.)});
    steerR.SetVelocity(ecm, {std::clamp(30. * (deltaR - angle(steerR, ecm)), -4., 4.)});
  }
  void PostUpdate(const UpdateInfo &info, const EntityComponentManager &ecm) override {
    if (info.paused || !csv || ++steps < settle) return;
    const auto p = worldPose(chassis, ecm);
    csv << std::chrono::duration<double>(info.simTime).count() << ','
        << p.Pos().X() << ',' << p.Pos().Y() << ',' << p.Rot().Yaw() << ','
        << angle(steerL, ecm) << ',' << angle(steerR, ecm) << ','
        << angle(rearL, ecm) << ',' << angle(rearR, ecm) << '\n';
  }
};
GZ_ADD_PLUGIN(AckermannLab, System, ISystemConfigure, ISystemPreUpdate, ISystemPostUpdate)
