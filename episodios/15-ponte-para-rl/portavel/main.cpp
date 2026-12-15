#include <cmath>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>

int main() {
    constexpr double pi = 3.14159265358979323846;
    std::cout << std::fixed << std::setprecision(12);
    for (std::string line; std::getline(std::cin, line);) {
        if (line.find_first_not_of(" \t\r\n\v\f") == std::string::npos)
            continue;
        std::istringstream row(line);
        double q{}, w{}, reference{}, action{};
        int previous{}, step{};
        std::string extra;
        if (!(row >> q >> w >> reference >> action >> previous >> step) || row >> extra) {
            std::cerr << "esperava seis campos\n";
            return 2;
        }
        const double error = q - reference;
        const int dwell = std::abs(error) <= pi / 90 && std::abs(w) <= .20 ? previous + 1 : 0;
        const bool fail = std::abs(q) > pi / 3;
        const bool success = dwell >= 15 && !fail;
        const bool terminated = success || fail;
        const bool truncated = step >= 200 && !terminated;
        const double reward = -(error * error + .03 * w * w + .04 * action * action)
            + 2 * success - 2 * fail;
        std::cout << reward << ' ' << dwell << ' ' << success << ' ' << fail
                  << ' ' << terminated << ' ' << truncated << '\n';
    }
    return std::cin.bad() || !std::cout;
}
