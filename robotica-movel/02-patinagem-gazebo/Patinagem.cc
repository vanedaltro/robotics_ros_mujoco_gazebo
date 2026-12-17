#include <chrono>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <memory>
#include <stdexcept>
#include <gz/plugin/Register.hh>
#include <gz/sim/Joint.hh>
#include <gz/sim/Model.hh>
#include <gz/sim/System.hh>
#include <gz/sim/Util.hh>

using namespace gz::sim;

class Patinagem final : public System, public ISystemConfigure,
                       public ISystemPreUpdate, public ISystemPostUpdate {
  static constexpr double wheel_radius = 0.05;
  static constexpr double wheel_torque = 0.10;
  static constexpr double enable_time = 0.35;
  Joint left{kNullEntity};
  Joint right{kNullEntity};
  Entity chassis = kNullEntity;
  std::ofstream csv;
  double previous_t = -1.0;
  gz::math::Vector3d previous_pos;

  static double seconds(const UpdateInfo &info) {
    return std::chrono::duration<double>(info.simTime).count();
  }

public:
  void Configure(const Entity &entity,
                 const std::shared_ptr<const sdf::Element> &,
                 EntityComponentManager &ecm, EventManager &) override {
    Model model(entity);
    left = Joint(model.JointByName(ecm, "motor_esq"));
    right = Joint(model.JointByName(ecm, "motor_dir"));
    chassis = model.LinkByName(ecm, "chassi");
    if (left.Entity() == kNullEntity || right.Entity() == kNullEntity ||
        chassis == kNullEntity)
      throw std::runtime_error("Modelo diferencial sem links/juntas esperados");
    left.EnableVelocityCheck(ecm);
    right.EnableVelocityCheck(ecm);
    const char *path = std::getenv("PATINAGEM_CSV");
    if (!path) throw std::runtime_error("Defina PATINAGEM_CSV");
    csv.open(path);
    if (!csv) throw std::runtime_error("Não foi possível gravar o CSV");
    csv << std::setprecision(12)
        << "t_s,tau_nm_por_roda,x_m,y_m,yaw_rad,v_base_m_s,r_omega_esq_m_s,r_omega_dir_m_s\n";
  }

  void PreUpdate(const UpdateInfo &info, EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    const double t = seconds(info);
    const double command = t >= enable_time ? wheel_torque : 0.0;
    left.SetForce(ecm, {command});
    right.SetForce(ecm, {command});
  }

  void PostUpdate(const UpdateInfo &info,
                  const EntityComponentManager &ecm) override {
    if (info.paused || !csv) return;
    if (info.iterations % 10 != 0) return;
    const double t = seconds(info);
    auto pose = worldPose(chassis, ecm);
    auto lv = left.Velocity(ecm);
    auto rv = right.Velocity(ecm);
    auto local_x = pose.Rot().RotateVector(gz::math::Vector3d(1, 0, 0));
    local_x.Z(0);
    if (previous_t >= 0.0 && t > previous_t && lv && rv &&
        lv->size() == 1 && rv->size() == 1 && local_x.Length() > 1e-9) {
      local_x.Normalize();
      const double v = (pose.Pos() - previous_pos).Dot(local_x) / (t - previous_t);
      csv << t << ',' << (t >= enable_time ? wheel_torque : 0.0) << ','
          << pose.Pos().X() << ',' << pose.Pos().Y() << ',' << pose.Rot().Yaw()
          << ',' << v << ',' << wheel_radius * (*lv)[0] << ','
          << wheel_radius * (*rv)[0] << '\n';
    }
    previous_t = t;
    previous_pos = pose.Pos();
  }
};

GZ_ADD_PLUGIN(Patinagem, System, ISystemConfigure, ISystemPreUpdate,
              ISystemPostUpdate)
