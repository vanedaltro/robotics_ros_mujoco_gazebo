#include "../c/core.h"

#include <array>
#include <fstream>
#include <iostream>
#include <string>

// Mesmo núcleo numérico, com leitura independente usando a biblioteca de C++.
int main() {
    std::ifstream input{"perfis.csv"};
    std::string line;
    if (!std::getline(input,line)) return 1;
    std::size_t count=0;
    while (std::getline(input,line)) {
        if (!line.empty() && line.back()=='\r') line.pop_back();
        std::array<char*, 6> fields{};
        std::size_t n=0;
        fields[n++]=line.data();
        for (std::size_t i=0;i<line.size();++i) {
            if (line[i]!=',') continue;
            if (n==fields.size()) return 1;
            line[i]='\0';
            fields[n++]=line.data()+i+1;
        }
        if (n!=fields.size() || !check(fields.data())) {
            std::cerr << "Caso divergente na linha " << count+2 << '\n';
            return 1;
        }
        ++count;
    }
    if (!input.eof() || !count) return 1;
    std::cout << "C++: " << count << " casos de referência\n";
}
