// Controlador do R180: das leituras dos sensores até o torque das rodas e o ângulo dos servos.
//
// C puro, sem nada do ESP32, para o mesmo código rodar na placa e ser testado no computador.
// Unidades: m, s, rad, N·m. Ordem de uso, a cada 8 ms:
//
//   controle_sente  (a cada 4 ms)  estima velocidade e posição
//   controle_pede                  recebe o próximo pedido e guarda a leitura no histórico
//   controle_entrada               monta as 296 entradas da rede
//   controle_age                   guarda a ação que o controlador escolheu
//   controle_atua   (a cada 4 ms)  transforma a ação em comandos para rodas e servos
#pragma once

#include <stdbool.h>

#define CONTROLE_LEITURAS 16   // números por leitura no histórico
#define CONTROLE_HISTORICO 120 // 0,96 s, uma leitura a cada 8 ms
#define CONTROLE_FUTURO 4      // instantes à frente que a rede enxerga no pedido
#define CONTROLE_ENTRADAS 296
#define CONTROLE_ACOES 4

#ifdef __cplusplus
extern "C" {
#endif

// O que os sensores medem. Lados na ordem esquerda, direita.
typedef struct {
    float inclinacao, giro;         // corpo para a frente
    float rolagem, giro_rolagem;    // corpo de lado
    float rumo, giro_rumo;          // direção no chão
    float aceleracao[3];            // m/s², nos eixos da placa da IMU
    float rodas[2];                 // ângulo de cada roda em relação à canela
} Leitura;

// Onde o robô deve estar e o que vem depois.
typedef struct {
    float x, y, rumo, velocidade, giro, perna;
    float futuro[CONTROLE_FUTURO][2]; // velocidade e giro daqui a 24, 48, 80 e 120 ms
} Pedido;

typedef struct {
    float torque[2];
    float servo[2];
} Comando;

// Junta rodas e acelerômetro. A roda que patina é ignorada por um tempo.
typedef struct {
    bool iniciado;
    float velocidade, desvio;
    int fora; // períodos seguidos em que as rodas discordam
} FiltroVelocidade;

typedef struct {
    Pedido pedido;
    Leitura leitura;
    FiltroVelocidade filtro;
    float acao[CONTROLE_ACOES];
    float servo[2];          // ângulo pedido a cada servo, já com o limite de velocidade
    float angulos[2];        // ângulo de cada roda em relação ao chão
    float x, y, velocidade;  // odometria
    float erro[3];           // quanto falta para a frente, para a esquerda e de rumo
    float soma[3];           // erro acumulado
    float historico[CONTROLE_HISTORICO][CONTROLE_LEITURAS];
    int proxima;             // posição do histórico que será escrita
} Controle;

// servo é o ângulo em que as pernas começam. O robô deve estar parado.
void controle_inicia(Controle *c, const Leitura *leitura, const Pedido *pedido, float servo);
void controle_sente(Controle *c, const Leitura *leitura);
void controle_pede(Controle *c, const Pedido *pedido);
void controle_entrada(const Controle *c, float entrada[CONTROLE_ENTRADAS]);
void controle_age(Controle *c, const float acao[CONTROLE_ACOES]);
void controle_atua(Controle *c, Comando *comando);

float controle_perna(const Controle *c); // comprimento médio das pernas, pelo ângulo pedido aos servos
float controle_servo(float perna);       // ângulo do servo para um comprimento de perna

#ifdef __cplusplus
}
#endif
