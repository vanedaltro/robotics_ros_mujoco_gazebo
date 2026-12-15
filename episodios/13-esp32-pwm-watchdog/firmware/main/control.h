#ifndef ROBOTICA_CONTROL_H
#define ROBOTICA_CONTROL_H
#include <math.h>
#include <stdbool.h>
#include <stdint.h>

enum { PERIOD_MS=10, TIMEOUT_MS=80, PWM_MAX=1023 };
typedef struct { uint32_t seq; double q, w; } Sample;
typedef struct { Sample last; int64_t received_ms; } Gate;
typedef struct { const char *state; double torque; unsigned duty; } Output;

static inline bool accept(Gate *g, int64_t now, Sample s) {
    if (now < g->received_ms || s.seq <= g->last.seq ||
        !isfinite(s.q) || !isfinite(s.w) || fabs(s.q)>3.2 || fabs(s.w)>20)
        return false;
    g->last=s; g->received_ms=now;
    return true;
}
static inline Output output(const Gate *g, int64_t now) {
    if (!g->last.seq) return (Output){"espera",0,0};
    if (now < g->received_ms || now-g->received_ms>=TIMEOUT_MS)
        return (Output){"vencido",0,0};
    const double raw=-2.2*g->last.q-0.15*g->last.w+0.44145*cos(g->last.q);
    const double t=fmax(-0.6,fmin(0.6,raw));
    return (Output){"ativo",t,(unsigned)floor(PWM_MAX*fabs(t)/0.6+0.5)};
}
static inline Sample demo_at(int64_t slot) {
    if (slot>=20 && slot<=100 && slot%10==0)
        return (Sample){(uint32_t)(slot/10-1),.10,.20};
    if (slot==130) return (Sample){9,-.50,0}; /* duplicata */
    if (slot==200) return (Sample){10,NAN,0}; /* sensor inválido */
    if (slot==260) return (Sample){11,.25,.20};
    if (slot==290) return (Sample){12,-.50,0}; /* satura */
    return (Sample){0,0,0};
}
#endif
