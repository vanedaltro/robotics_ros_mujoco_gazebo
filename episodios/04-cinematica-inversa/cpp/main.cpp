// Rode a partir do diretório do episódio (CSV sem campos entre aspas).
#include <array>
#include <cmath>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include "../geometria.h"

int main(int argc, char **argv) {
    const char *path = argc == 2 ? argv[1] : "alvos.csv";
    std::ifstream input(path);
    std::string line;
    if (!std::getline(input,line)) { std::cerr << "CSV indisponível: " << path << '\n'; return 1; }
    unsigned casos=0;
    while (std::getline(input,line)) {
        std::istringstream row(line);
        std::string field;
        if (!std::getline(row, field, ',')) return 1;
        std::array<double,3> v{};
        for (double &value : v) {
            if (!std::getline(row,field,',')) return 1;
            std::istringstream number(field);
            if (!(number >> value) || !(number >> std::ws).eof() || !std::isfinite(value)) return 1;
        }
        if (std::getline(row,field,',') || !conferir(v.data())) {
            std::cerr << "Caso inválido: " << line << '\n';
            return 1;
        }
        ++casos;
    }
    if (input.bad() || casos == 0) return 1;
    std::cout << "C++: " << casos << " casos conferidos\n";
}
