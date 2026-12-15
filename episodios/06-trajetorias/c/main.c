#include "core.h"

// Apenas o formato simples, sem aspas, das fixtures do episódio.
int main(void) {
    FILE *f=fopen("perfis.csv","r");
    if (!f) {perror("perfis.csv"); return 1;}
    char line[1024], *row[6];
    if (!fgets(line,sizeof line,f)) {fclose(f); return 1;}
    size_t count=0;
    while (fgets(line,sizeof line,f)) {
        size_t n=0;
        line[strcspn(line,"\r\n")]='\0';
        char *field=line;
        while (n<6) {
            row[n++]=field;
            char *sep=strchr(field,',');
            if (!sep) {field=NULL; break;}
            *sep='\0'; field=sep+1;
        }
        if (n!=6 || field || !check(row)) {
            fprintf(stderr,"Caso divergente na linha %zu\n",count+2);
            fclose(f); return 1;
        }
        ++count;
    }
    int failed=ferror(f) || count==0;
    fclose(f);
    if (failed) return 1;
    printf("C: %zu casos de referência\n",count);
    return 0;
}
