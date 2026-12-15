# Episódio 8.5 · Kalman e EKF

[Artigo](artigo.md) · [Texto para LinkedIn](post-linkedin.md) · [Diagrama animado](prever-e-corrigir.svg) (abra em navegador se o preview não animar).

Execute na pasta deste episódio:

```sh
python3 kalman.py
go run go/main.go
rustc rust/main.rs -o /tmp/robotica-ekf && /tmp/robotica-ekf
cc -std=c99 -Wall -Wextra c/main.c -lm -o /tmp/robotica-ekf-c && /tmp/robotica-ekf-c
```

As mesmas entradas são geradas nos quatro programas, com RMSE esperado de uma implementação independente e checagem de covariância. Não há dependências externas.
