#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <limits>

namespace {
constexpr int period_ms = 10, timeout_ms = 80, pwm_max = 1023;
struct Sample { std::uint32_t seq{}; double q{}, w{}; };
struct Output { const char* state; double torque; unsigned duty; };

class Gate {
    Sample last_{};
    int received_ms_{};
public:
    bool accept(int now, Sample sample) {
        if (now < received_ms_ || sample.seq <= last_.seq ||
            !std::isfinite(sample.q) || !std::isfinite(sample.w) ||
            std::abs(sample.q) > 3.2 || std::abs(sample.w) > 20)
            return false;
        last_ = sample;
        received_ms_ = now;
        return true;
    }
    std::uint32_t sequence() const { return last_.seq; }
    Output output(int now) const {
        if (!last_.seq) return {"espera", 0, 0};
        if (now < received_ms_ || now - received_ms_ >= timeout_ms)
            return {"vencido", 0, 0};
        const double raw = -2.2 * last_.q - 0.15 * last_.w + 0.44145 * std::cos(last_.q);
        const double torque = std::clamp(raw, -0.6, 0.6);
        const auto duty = static_cast<unsigned>(std::lround(pwm_max * std::abs(torque) / 0.6));
        return {"ativo", torque, duty};
    }
};

Sample demo_at(int now) {
    if (now >= 20 && now <= 100 && now % 10 == 0)
        return {static_cast<std::uint32_t>(now / 10 - 1), .10, .20};
    switch (now) {
        case 130: return {9, -.50, 0}; // Duplicata.
        case 200: return {10, std::numeric_limits<double>::quiet_NaN(), 0};
        case 260: return {11, .25, .20};
        case 290: return {12, -.50, 0}; // Saturação.
        default: return {};
    }
}
}

int main() {
    Gate gate;
    std::cout << "ms,entrada,seq_aceita,estado,torque_nm,duty\n"
              << std::fixed << std::setprecision(6);
    for (int now = 0; now <= 420; now += period_ms) {
        const auto sample = demo_at(now);
        const char* event = sample.seq ? (gate.accept(now, sample) ? "aceito" : "rejeitado") : "-";
        const auto out = gate.output(now);
        std::cout << now << ',' << event << ',' << gate.sequence() << ','
                  << out.state << ',' << out.torque << ',' << out.duty << '\n';
    }
    return !std::cout;
}
