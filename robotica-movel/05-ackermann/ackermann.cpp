#include <array>
#include <cmath>
#include <cstdlib>
#include <iomanip>
#include <iostream>
#include <numbers>

bool scalar(const char *s, double &out) {
    char *end;
    out = std::strtod(s, &end);
    return end != s && *end == '\0' && std::isfinite(out);
}

int main(int argc, char **argv) {
    constexpr double L = .60, b = .30, r = .05;
    double v, d, t;
    if (argc != 4 || !scalar(argv[1], v) || !scalar(argv[2], d)
        || !scalar(argv[3], t) || std::abs(d) > std::numbers::pi / 3 || t < 0) {
        std::cerr << "uso: ackermann v delta_rad t (|delta| <= pi/3, t >= 0)\n";
        return 2;
    }
    const double k = std::tan(d) / L, w = v*k, f = L*k;
    const double a = 1-b*k/2, z = 1+b*k/2, h = w*t/2;
    const double s = v*t*(h == 0 ? 1 : std::sin(h)/h);
    const std::array x{k,w,std::atan2(f,a),std::atan2(f,z),v*a/r,v*z/r,
        v*std::hypot(a,f)/r,v*std::hypot(z,f)/r,s*std::cos(h),s*std::sin(h),2*h};
    for (std::size_t i=0; i < x.size(); ++i)
        std::cout << (i == 0 ? "" : ",") << std::setprecision(17) << x[i];
    std::cout << '\n';
}
