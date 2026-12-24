#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <stdexcept>
#include <string>

#include <gz/math/Vector3.hh>
#include <gz/plugin/Register.hh>
#include <gz/sim/Joint.hh>
#include <gz/sim/Model.hh>
#include <gz/sim/System.hh>
#include <gz/sim/Util.hh>

using namespace gz::sim;

class RodarLab final : public System, public ISystemConfigure,
                       public ISystemPreUpdate, public ISystemPostUpdate {
  std::array<Joint, 2> wheels{Joint(kNullEntity), Joint(kNullEntity)};
  Entity body{kNullEntity};
  std::ofstream csv;
  std::string mode;
  double x = 0., theta = 0.05, v = 0., omega = 0.;
  double previousTime = 0., requested = 0., applied = 0.;

public:
  void Configure(const Entity &entity, const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    const Model model(entity);
    body = model.LinkByName(ecm, "corpo");
    if (body == kNullEntity) throw std::runtime_error("Corpo ausente");
    const std::array<const char *, 2> names{"motor_e", "motor_d"};
    for (unsigned i = 0; i < wheels.size(); ++i) {
      wheels[i] = Joint(model.JointByName(ecm, names[i]));
      if (wheels[i].Entity() == kNullEntity)
        throw std::runtime_error("Motor de roda ausente");
      wheels[i].EnablePositionCheck(ecm);
    }
    const char *name = std::getenv("EP07_CASO"), *path = std::getenv("EP07_CSV");
    if (!name || !path) throw std::runtime_error("Defina EP07_CASO e EP07_CSV");
    mode = name;
    if (mode != "livre" && mode != "pd" && mode != "lqr")
      throw std::runtime_error("Caso inválido");
    csv.open(path);
    if (!csv) throw std::runtime_error("Falha ao abrir CSV");
    csv << std::setprecision(14)
        << "tempo_s,x_m,y_m,z_m,theta_rad,v_m_s,omega_rad_s,"
           "roda_e_rel_rad,roda_d_rel_rad,torque_pedido_nm,torque_por_roda_nm\n";
  }

  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    if (mode == "pd") {
      // PD angular escolhido para a segunda rodada; veja a calibração no README.
      requested = 3.0 * theta + .30 * omega;
    } else if (mode == "lqr") {
      // u = -K*s. Ganhos de projeto: ver ganhos.py.
      requested = .79405234 * x + 1.02601915 * v + 4.74355754 * theta +
                  .81981464 * omega;
    }
    applied = std::clamp(requested, -.7, .7);
    for (auto &wheel : wheels)
      wheel.SetForce(ecm, {applied});
  }

  void PostUpdate(const UpdateInfo &info, const EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    const double time = std::chrono::duration<double>(info.simTime).count();
    if (time <= previousTime) return;
    const auto pose = worldPose(body, ecm);
    const auto vertical = pose.Rot().RotateVector(gz::math::Vector3d(0, 0, 1));
    const double newTheta = std::atan2(vertical.X(), vertical.Z());
    const double newX = pose.Pos().X(), dt = time - previousTime;
    const double deltaTheta = newTheta - theta;
    v = (newX - x) / dt;
    omega = std::atan2(std::sin(deltaTheta), std::cos(deltaTheta)) / dt;
    x = newX;
    theta = newTheta;
    previousTime = time;
    csv << time << ',' << x << ',' << pose.Pos().Y() << ',' << pose.Pos().Z()
        << ',' << theta << ',' << v << ',' << omega;
    for (const auto &wheel : wheels) {
      const auto position = wheel.Position(ecm);
      if (!position || position->size() != 1)
        throw std::runtime_error("Roda sem leitura de posição");
      csv << ',' << (*position)[0];
    }
    csv << ',' << requested << ',' << applied << '\n';
  }
};

GZ_ADD_PLUGIN(RodarLab, System, ISystemConfigure, ISystemPreUpdate, ISystemPostUpdate)
