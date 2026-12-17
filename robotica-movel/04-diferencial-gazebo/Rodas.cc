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
class Rodas final : public System, public ISystemConfigure,
                    public ISystemPreUpdate, public ISystemPostUpdate {
  Joint left{kNullEntity}, right{kNullEntity};
  Entity chassis = kNullEntity;
  double wl = 0.0, wr = 0.0;
  std::ofstream csv;
  static constexpr unsigned long settle = 300;
  unsigned long steps = 0;

public:
  void Configure(const Entity &entity, const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    Model model(entity);
    left = Joint(model.JointByName(ecm, "motor_esq"));
    right = Joint(model.JointByName(ecm, "motor_dir"));
    chassis = model.LinkByName(ecm, "chassi");
    if (left.Entity() == kNullEntity || right.Entity() == kNullEntity ||
        chassis == kNullEntity) throw std::runtime_error("Juntas ou chassi ausentes");
    left.EnablePositionCheck(ecm);
    right.EnablePositionCheck(ecm);
    const char *mode = std::getenv("RODAS_CASO");
    const char *path = std::getenv("RODAS_CSV");
    if (!mode || !path) throw std::runtime_error("Defina RODAS_CASO e RODAS_CSV");
    const std::string name(mode);
    if (name == "reta") { wl = 2; wr = 2; }
    else if (name == "giro") { wl = -3; wr = 3; }
    else if (name == "curva") { wl = 2; wr = 4; }
    else throw std::runtime_error("Caso inválido");
    csv.open(path);
    if (!csv) throw std::runtime_error("CSV inacessível");
    csv << std::setprecision(13) << "tempo_s,x_m,y_m,yaw_rad,theta_esq_rad,theta_dir_rad\n";
  }

  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    left.SetVelocity(ecm, {steps < settle ? 0.0 : wl});
    right.SetVelocity(ecm, {steps < settle ? 0.0 : wr});
  }

  void PostUpdate(const UpdateInfo &info, const EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    ++steps;
    if (steps < settle) return;
    const auto p = worldPose(chassis, ecm);
    const auto pl = left.Position(ecm), pr = right.Position(ecm);
    if (!pl || !pr || pl->size() != 1 || pr->size() != 1)
      throw std::runtime_error("Leituras das duas juntas indisponíveis");
    double t = std::chrono::duration<double>(info.simTime).count();
    csv << t << ',' << p.Pos().X() << ',' << p.Pos().Y() << ',' << p.Rot().Yaw()
        << ',' << (*pl)[0] << ',' << (*pr)[0] << '\n';
  }
};

GZ_ADD_PLUGIN(Rodas, System, ISystemConfigure, ISystemPreUpdate, ISystemPostUpdate)
