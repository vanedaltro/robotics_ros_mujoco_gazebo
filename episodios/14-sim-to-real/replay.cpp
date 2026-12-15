#include <algorithm>
#include <array>
#include <cmath>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>

namespace {
constexpr int steps = 220;
constexpr double pi = 3.14159265358979323846;

struct Scenario {
    std::string group, controller;
    int id{}, delay{};
    double mass{}, damping{}, friction{}, actuator{}, bias{}, noise{}, phase{},
        initial{}, kp{}, kd{}, ff{};
};

bool parse(const std::string& line, Scenario& s) {
    // A fixture deste exemplo não tem campos CSV entre aspas.
    std::string fields = line;
    std::replace(fields.begin(), fields.end(), ',', ' ');
    std::istringstream in(fields);
    std::string extra;
    return (in >> s.group >> s.id >> s.controller >> s.mass >> s.damping
            >> s.friction >> s.actuator >> s.delay >> s.bias >> s.noise >> s.phase
            >> s.initial >> s.kp >> s.kd >> s.ff)
        && !(in >> extra) && s.delay >= 0 && s.delay < steps;
}

void simulate(const Scenario& s) {
    std::array<double, steps + 1> q{}, w{};
    q[0] = s.initial;
    double sse = 0, late = 0, last_max = 0;
    int saturated = 0;
    for (int k = 0; k < steps; ++k) {
        const int j = std::max(0, k - s.delay);
        const double reference = k < 110 ? .24 : -.16;
        const double measured = q[j] + s.bias + s.noise * std::sin(.37 * k + s.phase);
        const double u = std::clamp(s.kp * (reference - measured) - s.kd * w[j]
                    + .44145 * s.ff * std::cos(measured), -.6, .6);
        const double error = (q[k] - reference) * (180. / pi);
        sse += error * error;
        saturated += std::abs(u) >= .6 - 1e-12;
        if (k >= steps - 30) {
            late += std::abs(error);
            last_max = std::max(last_max, std::abs(error));
        }
        const double acceleration = (s.actuator * u - (.44145 + s.mass * 9.81 * .30)
            * std::cos(q[k]) - s.damping * w[k] - s.friction * std::tanh(w[k] / .04))
            / (.009 + s.mass * .30 * .30);
        w[k + 1] = w[k] + .01 * acceleration;
        q[k + 1] = q[k] + .01 * w[k + 1];
    }
    std::cout << s.group << ',' << s.id << ',' << s.controller << ','
              << std::sqrt(sse / steps) << ',' << late / 30 << ','
              << 100. * saturated / steps << ',' << (last_max <= 5) << '\n';
}
}

int main(int argc, char** argv) {
    if (argc != 2) {
        std::cerr << "uso: replay_cpp fixture.csv\n";
        return 2;
    }
    std::ifstream in(argv[1]);
    std::string line;
    if (!std::getline(in, line)) return 2;
    std::cout << "group,case,controller,rmse_deg,late_error_deg,sat_pct,success\n"
              << std::fixed << std::setprecision(8);
    while (std::getline(in, line)) {
        Scenario s;
        if (!parse(line, s)) {
            std::cerr << "linha inválida na fixture\n";
            return 2;
        }
        simulate(s);
    }
    return in.bad() || !std::cout;
}
