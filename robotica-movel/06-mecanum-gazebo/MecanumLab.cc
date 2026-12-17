#include <array>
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
#include <gz/sim/Util.hh>

using namespace gz::sim;
class MecanumLab final : public System, public ISystemConfigure,
                        public ISystemPreUpdate, public ISystemPostUpdate {
  std::array<Joint, 4> wheels{Joint(kNullEntity), Joint(kNullEntity), Joint(kNullEntity), Joint(kNullEntity)};
  std::array<double, 4> speed{};
  Entity chassis{kNullEntity};
  std::ofstream csv;
  static constexpr unsigned long settle = 500;
  unsigned long steps = 0;

public:
  void Configure(const Entity &entity, const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    Model model(entity);
    chassis = model.LinkByName(ecm, "chassi");
    if (chassis == kNullEntity) throw std::runtime_error("Chassi ausente");
    for (unsigned i = 0; i < wheels.size(); ++i) {
      wheels[i] = Joint(model.JointByName(ecm, "eixo_" + std::to_string(i)));
      if (wheels[i].Entity() == kNullEntity) throw std::runtime_error("Eixo ausente");
      wheels[i].EnablePositionCheck(ecm);
    }
    const char *mode = std::getenv("MEC_CASO"), *path = std::getenv("MEC_CSV");
    if (!mode || !path) throw std::runtime_error("Defina MEC_CASO e MEC_CSV");
    const std::string name(mode);
    constexpr double v = .20, r = .05, k = .16 + .15;
    double vx = 0., vy = 0., yaw = 0.;
    if (name == "frente") vx = v;
    else if (name == "lateral") vy = v;
    else if (name == "giro") yaw = .30;
    else throw std::runtime_error("Caso inválido");
    // Ordem FL, FR, RL, RR. Eixos +y, comando positivo para +x.
    speed = {(vx - vy - k * yaw) / r, (vx + vy + k * yaw) / r,
             (vx + vy - k * yaw) / r, (vx - vy + k * yaw) / r};
    csv.open(path);
    if (!csv) throw std::runtime_error("Não foi possível abrir CSV");
    csv << std::setprecision(13)
        << "tempo_s,x_m,y_m,z_m,yaw_rad,fl_rad,fr_rad,rl_rad,rr_rad\n";
  }
  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    for (unsigned i = 0; i < wheels.size(); ++i)
      wheels[i].SetVelocity(ecm, {steps < settle ? 0. : speed[i]});
  }
  void PostUpdate(const UpdateInfo &info, const EntityComponentManager &ecm) override {
    if (info.paused || !csv || ++steps < settle) return;
    const auto p = worldPose(chassis, ecm);
    csv << std::chrono::duration<double>(info.simTime).count() << ','
        << p.Pos().X() << ',' << p.Pos().Y() << ',' << p.Pos().Z() << ',' << p.Rot().Yaw();
    for (auto &wheel : wheels) {
      const auto reading = wheel.Position(ecm);
      if (!reading || reading->size() != 1) throw std::runtime_error("Eixo sem leitura");
      csv << ',' << (*reading)[0];
    }
    csv << '\n';
  }
};
GZ_ADD_PLUGIN(MecanumLab, System, ISystemConfigure, ISystemPreUpdate, ISystemPostUpdate)
