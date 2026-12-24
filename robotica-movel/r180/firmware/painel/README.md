# Painel do R180

Mostra no terminal o que o robô simulado sente e o que a rede decide, ao vivo. Escrito em Rust com a [Termite](https://github.com/vanedaltro/termite).

```bash
cargo run --release                   # q ou Esc fecha
cargo run --release -- --retrato 5    # ouve 5 segundos e imprime uma tela em texto
cargo test
```

Use um terminal de pelo menos 150 colunas por 40 linhas. O painel só ouve: abrir, fechar ou travar não afeta a simulação.

| Quadro | O que mostra |
|---|---|
| Entradas | ângulos, giros, velocidade estimada e quanto falta até o ponto pedido |
| Saídas | as quatro ações da rede, o torque de cada roda e o ângulo de cada servo |
| Placa | tempo do controlador, ida e volta, decisões acima de 8 ms e mensagens repetidas |
| Gráficos | inclinação, rolagem e torques dos últimos 10 segundos |

As mensagens são JSON por UDP em `127.0.0.1:5180`, 31 por segundo. O formato está em [`src/estado.rs`](src/estado.rs), e quem manda é a classe `Panel` de `sim/hil.py`.

A velocidade e os erros mostrados são os que o Python calcula com as mesmas leituras, e os testes conferem que o C chega aos mesmos números.
