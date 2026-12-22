#include <algorithm>
#include <array>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

using Row = std::array<double,4>;

Row inverse(double r, double k, double x, double y, double w) {
    const double z=k*w;
    return {(x-y-z)/r,(x+y+z)/r,(x+y-z)/r,(x-y+z)/r};
}

Row forward(double r, double k, const Row &q) {
    const auto [a,b,c,d] = q;
    return {r*(a+b+c+d)/4,r*(-a+b+c-d)/4,r*(-a+b-c+d)/(4*k),(a+b-c-d)/4};
}

int main(int argc, char **argv) {
    try {
        if (argc < 4 || argc > 8) throw std::invalid_argument("argumentos");
        std::vector<double> v, out;
        auto append=[&](const Row &q){out.insert(out.end(),q.begin(),q.end());};
        for (int i=2;i<argc;++i) {
            std::size_t end;
            const std::string s=argv[i];
            double x=std::stod(s,&end);
            if (end!=s.size() || !std::isfinite(x)) throw std::invalid_argument("valor");
            v.push_back(x);
        }
        const double r=v[0], k=v[1];
        if (r<=0 || k<=0) throw std::invalid_argument("geometria");
        const std::string mode=argv[1];
        if (mode=="inverse" && argc==7) append(inverse(r,k,v[2],v[3],v[4]));
        else if (mode=="forward" && argc==8) append(forward(r,k,{v[2],v[3],v[4],v[5]}));
        else if (mode=="limit" && argc==8 && v[2]>=0) {
            const double cap=v[2];
            const auto raw=inverse(r,k,v[3],v[4],v[5]);
            double peak=0;
            for (double q:raw) peak=std::max(peak,std::abs(q));
            const double s=peak>cap?cap/peak:1;
            Row common{}, cut{};
            for (unsigned i=0;i<4;++i) {common[i]=s*raw[i]; cut[i]=std::clamp(raw[i],-cap,cap);}
            out.push_back(s);
            append(common); append(cut); append(forward(r,k,common)); append(forward(r,k,cut));
        } else throw std::invalid_argument("modo");
        for (double x:out) if (!std::isfinite(x)) throw std::overflow_error("saída");
        for (unsigned i=0;i<out.size();++i) std::cout<<(i?",":"")<<std::setprecision(17)<<out[i];
        std::cout<<'\n';
    } catch(const std::exception &) {
        std::cerr<<"uso: mecanum inverse|forward|limit r k argumentos (valores finitos)\n";
        return 2;
    }
}
