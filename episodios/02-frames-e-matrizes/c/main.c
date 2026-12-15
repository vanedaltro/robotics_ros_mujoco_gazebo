/* Rode a partir do diretório do episódio (CSV sem campos entre aspas). */
#include <stdlib.h>
#include <string.h>
#include "../geometria.h"

int main(int argc, char **argv) {
    const char *path = argc == 2 ? argv[1] : "../01-elos-e-juntas/poses.csv";
    FILE *f = fopen(path, "r");
    if (!f) { perror(path); return 1; }
    char line[512];
    unsigned casos=0;
    if (fgets(line,sizeof line,f)) while (fgets(line,sizeof line,f)) {
        char *p = line;
        double v[4];
        int ok=1;
        for (int k=0;k<4;++k) {
            char *end;
            v[k]=strtod(p,&end);
            if (p==end || !isfinite(v[k]) ||
                (k<4-1 ? *end!=',' : *end && *end!='\r' && *end!='\n')) { ok=0; break; }
            p=end+1;
        }
        if (!ok || !conferir(v)) { fprintf(stderr,"Caso inválido: %s",line); fclose(f); return 1; }
        ++casos;
    }
    int erro=ferror(f);
    fclose(f);
    if (erro || !casos) return 1;
    printf("C: %u casos conferidos\n",casos);
    return 0;
}
