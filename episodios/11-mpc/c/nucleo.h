#ifndef EP11_NUCLEO_H
#define EP11_NUCLEO_H
#include <math.h>
#include <stdio.h>

typedef struct { double q, w; } Estado;
typedef struct { double cost, a, b, q1, q2; } Plano;
typedef struct { double torque; int fallback; } Controle;
static const double gravidade = .44145, torque_max = .60;

static double sq(double x) { return x*x; }
static double deg(double x) { return x*180/acos(-1.); }

static Estado passo(Estado x, double torque_liquido, double dt) {
    x.w += dt*(torque_liquido-.02*x.w)/.009;
    x.q += dt*x.w;
    return x;
}

/* Versão curta: duas decisões, com limites de torque e posição. */
static Plano conta_a_mao(Estado x) {
    const double grade[] = {-.15, 0, .15, .18}, limite = 2*acos(-1.)/180;
    Plano melhor = {INFINITY, 0, 0, 0, 0};
    for (int i=0; i<4; ++i) for (int j=0; j<4; ++j) {
        double a = grade[i], b = grade[j];
        if (fmax(fabs(gravidade+a), fabs(gravidade+b)) > torque_max) continue;
        Estado x1 = passo(x, a, .04), x2 = passo(x1, b, .04);
        if (fmax(fabs(x1.q), fabs(x2.q)) > limite) continue;
        double custo = sq(deg(x1.q)-1.5)+sq(deg(x2.q)-1.5)+2*(a*a+b*b)+sq(.04*deg(x2.w));
        if (custo < melhor.cost) {
            Plano candidato = {custo, a, b, x1.q, x2.q};
            melhor = candidato;
        }
    }
    return melhor;
}

/* Três blocos, cinco passos por bloco; devolve só a primeira decisão. */
static Controle escolher(Estado x) {
    const double grade[] = {-.30, -.15, -.075, 0, .075, .15};
    const double limite = 2*acos(-1.)/180, alvo = 1.5*acos(-1.)/180;
    double melhor = INFINITY, primeiro = 0;
    for (int i=0; i<6; ++i) for (int j=0; j<6; ++j) for (int k=0; k<6; ++k) {
        const double seq[] = {grade[i], grade[j], grade[k]};
        double custo = 0;
        int viavel = 1;
        Estado futuro = x;
        for (int bloco=0; bloco<3; ++bloco) for (int t=0; t<5; ++t) {
            double u = seq[bloco];
            futuro = passo(futuro, u, .01);
            custo += sq(futuro.q-alvo)+.003*u*u;
            if (fabs(futuro.q) > limite) viavel = 0;
        }
        custo += .025*sq(futuro.w);
        if (viavel && custo < melhor) {
            melhor = custo;
            primeiro = seq[0];
        }
    }
    if (isinf(melhor)) {
        Controle fallback = {fmax(-torque_max,fmin(torque_max,gravidade-2*x.q-.25*x.w)), 1};
        return fallback;
    }
    Controle resultado = {gravidade+primeiro, 0};
    return resultado;
}

static int exemplo(void) {
    const double pi = acos(-1.);
    const Estado inicial = {0, 0};
    const Plano a = conta_a_mao(inicial);
    const Estado replanejar = {a.q1, .1};
    const Plano b = conta_a_mao(replanejar);
    printf("%.9f %.9f %.9f %.9f %.9f %.9f %.9f %.9f\n",
           a.cost, a.a, a.b, deg(a.q1), deg(a.q2), b.cost, b.a, b.b);
    const double impulsos[] = {0, .8, -.8};
    for (int i=0; i<3; ++i) {
        Estado x = {-pi/180, 0};
        int violacoes = 0, fallback = 0;
        for (int k=0; k<100; ++k) {
            if (k==30) x.w += impulsos[i];
            const Controle c = escolher(x);
            fallback += c.fallback;
            x = passo(x, c.torque-gravidade*cos(x.q), .01);
            if (fabs(x.q) > 2*pi/180) ++violacoes;
        }
        printf("%d %d\n", violacoes, fallback);
    }
    return 0;
}
#endif
