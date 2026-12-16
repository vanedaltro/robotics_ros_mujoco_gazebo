#include <math.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct { double e[4][4]; } Mat4;
static Mat4 mult(Mat4 a, Mat4 b) {
    Mat4 out = {{{0}}};
    for (int i = 0; i < 4; ++i)
        for (int j = 0; j < 4; ++j)
            for (int k = 0; k < 4; ++k) out.e[i][j] += a.e[i][k] * b.e[k][j];
    return out;
}
static Mat4 pitch_link(double q, double length) {
    double c = cos(q), s = sin(q);
    Mat4 a = {{{c,0,-s,length*c},{0,1,0,0},{s,0,c,length*s},{0,0,0,1}}};
    return a;
}
int main(int argc, char **argv) {
    if (argc != 4) return 2;
    double yaw = strtod(argv[1], NULL)*acos(-1.0)/180.0;
    double q2 = strtod(argv[2], NULL)*acos(-1.0)/180.0;
    double q3 = strtod(argv[3], NULL)*acos(-1.0)/180.0;
    double c = cos(yaw), s = sin(yaw);
    Mat4 a1 = {{{c,-s,0,0},{s,c,0,0},{0,0,1,0.10},{0,0,0,1}}};
    Mat4 t = mult(mult(a1, pitch_link(q2, 0.30)), pitch_link(q3, 0.20));
    for (int i = 0; i < 4; i++)
        printf("%.12f %.12f %.12f %.12f\n",t.e[i][0],t.e[i][1],t.e[i][2],t.e[i][3]);
    return 0;
}
