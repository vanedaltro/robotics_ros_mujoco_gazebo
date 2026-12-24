# Painel do R180

Mostra no terminal o que o robô simulado sente e o que o controlador decide, ao vivo. Escrito em Rust com a [Termite](https://github.com/vanedaltro/termite).

![O painel ao vivo](../imagens/painel.png)

```bash
cargo run --release                   # q ou Esc fecha
cargo run --release -- --retrato 5    # ouve 5 segundos e imprime uma tela em texto
cargo test
```

Use um terminal de pelo menos 150 colunas por 40 linhas. O painel só ouve: abrir, fechar ou travar não afeta a simulação.

| Quadro | O que mostra |
|---|---|
| Entradas | ângulos, giros, velocidade estimada e quanto falta até o ponto pedido |
| Saídas | as quatro ações do controlador, o torque de cada roda e o ângulo de cada servo |
| Placa | qual controlador decidiu, o ciclo de controle medido e o previsto, o tempo de conta, a espera pela placa e as mensagens repetidas |
| Gráficos | inclinação, rolagem e torques dos últimos 10 segundos |

- **Ciclo medido** é o tempo de relógio entre duas decisões: perto de 8 ms com a rede e de 4 ms com o LQR ou o PID.
- **Espera, em 8 ms** é quanto desse tempo a simulação ficou esperando a placa. Acima de 8 ms, ela atrasa.
- **Quedas**, na segunda linha, são contadas para cada controlador.

As mensagens são JSON por UDP em `127.0.0.1:5180`, 31 por segundo. O formato está em [`src/estado.rs`](src/estado.rs), e quem manda é a classe `Panel` de `sim/hil.py`.

A velocidade e os erros mostrados são os que o Python calcula com as mesmas leituras, e os testes conferem que o C chega aos mesmos números.
