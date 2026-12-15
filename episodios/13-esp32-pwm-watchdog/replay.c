#include <stdio.h>
#include "firmware/main/control.h"
int main(void) {
    Gate gate={0};
    puts("ms,entrada,seq_aceita,estado,torque_nm,duty");
    for (int64_t now=0;now<=420;now+=PERIOD_MS) {
        Sample s=demo_at(now);
        const char *event=s.seq?(accept(&gate,now,s)?"aceito":"rejeitado"):"-";
        Output o=output(&gate,now);
        printf("%lld,%s,%u,%s,%.6f,%u\n",(long long)now,event,(unsigned)gate.last.seq,o.state,o.torque,o.duty);
    }
}
