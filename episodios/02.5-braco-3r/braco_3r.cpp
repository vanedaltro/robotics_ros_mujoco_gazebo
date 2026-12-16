#include <array>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <numbers>
#include <string>

using Mat4 = std::array<std::array<double, 4>, 4>;
Mat4 operator*(const Mat4& a, const Mat4& b) {
    Mat4 out{};
    for (int i = 0; i < 4; ++i)
        for (int j = 0; j < 4; ++j)
            for (int k = 0; k < 4; ++k) out[i][j] += a[i][k] * b[k][j];
    return out;
}
Mat4 pitch_link(double q, double length) {
    auto c = std::cos(q), s = std::sin(q);
    return {{{c,0,-s,length*c},{0,1,0,0},{s,0,c,length*s},{0,0,0,1}}};
}
int main(int argc, char** argv) {
    if (argc != 4) return 2;
    auto rad = [](const char* arg) { return std::stod(arg)*std::numbers::pi/180.0; };
    auto yaw = rad(argv[1]), c = std::cos(yaw), s = std::sin(yaw);
    Mat4 a1{{{c,-s,0,0},{s,c,0,0},{0,0,1,0.10},{0,0,0,1}}};
    auto t = a1 * pitch_link(rad(argv[2]), 0.30) * pitch_link(rad(argv[3]), 0.20);
    std::cout << std::fixed << std::setprecision(12);
    for (const auto& row : t) std::cout << row[0] << ' ' << row[1] << ' ' << row[2] << ' ' << row[3] << '\n';
}
