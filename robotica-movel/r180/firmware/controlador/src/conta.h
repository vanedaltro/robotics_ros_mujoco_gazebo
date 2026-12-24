// Contas pequenas que mais de um arquivo usa.
#pragma once

static inline float limita(float x, float menor, float maior) { return x < menor ? menor : x > maior ? maior : x; }
