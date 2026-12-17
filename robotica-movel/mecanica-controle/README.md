# Mecânica e controle: episódios 02 e 03

Dois laboratórios analíticos pequenos, sem dependências. O primeiro verifica o **limite** de aderência estática; o segundo calcula uma **trajetória** usando um modelo reduzido. Não simulam o contato de pneus nem substituem os experimentos em MuJoCo/Gazebo.

## 02 · Peso, reação normal e aderência

Trecho plano, carro parado, dois apoios, peso de 30 N, distância entre eixos de 0,60 m. Tomando momentos em torno do apoio traseiro: **N_frente = peso · x_CM / entre-eixos**, **N_trás = peso − N_frente**. Para x_CM de 0,20 m, as normais dianteira/traseira valem 10/20 N. Com x_CM de 0,40 m, valem 20/10 N. Se só o eixo traseiro traciona e μ=0,5, seu limite cai de 10 N para 5 N.

Num caso separado, a normal combinada das rodas motrizes é 12 N: 4 N de tração cabem no limite de 6 N; 8 N não cabem. O teste não prevê velocidade de patinagem ou força depois de perder aderência. Ele também não calcula transferência dinâmica de carga. Um par adicional mantém a demanda em 4 N: com μ=0,50 o limite é 6 N; com μ=0,25 o limite é 3 N. A linha `mesmo_pedido` lista μ, demanda, limite e 1/0 para dentro/fora do limite. Para observar a patinagem, rode o [laboratório de contato do episódio 02](../02-aderencia-patinagem/).

## 03 · Espaço de estados e limite de torque

Com massa efetiva 2 kg, raio 0,05 m e perda viscosa 1 N·s/m, o estado [x,v] evolui por ẋ=v e v̇=10u−0,5v, onde u é o torque total. Validamos primeiro Euler explícito com dt=0,1 s e u=0,10 N·m: [0; 0,1] após um passo, [0,01; 0,195] após dois. A atualização da posição usa a velocidade antiga.

Depois usamos dt=0,01 s, limite ±0,10 N·m e referência propositalmente inalcançável de 3 m/s nos primeiros 2 s, reduzida a 1 m/s até 20 s. Com o arrasto desse modelo, 0,10 N·m sustentaria só 2 m/s. Ganhos: Kp=0,10 N·m/(m/s), Ki=0,05 N·m/m; feedforward nominal r·b·referência. No PI com anti-windup, congelamos a contribuição integral quando o comando é cortado e o erro o empurraria ainda mais para fora do limite. Se o erro corrigir na direção do intervalo, deixamos integrar.

| Modo | Velocidade final (m/s) | Tempo em que o comando foi cortado (s) | Acomodação aproximada após a troca da meta (s) |
| --- | ---: | ---: | ---: |
| Torque fixo | 1,999911 | 0 | Não acomodou |
| P | 0,666667 | 2 | Não acomodou |
| P com feedforward | 1,000000 | 2 | 1,71 |
| PI sem proteção | 1,000569 | 4 | 10,88 |
| PI com anti-windup | 0,999847 | 2 | 8,23 |

O tempo de corte conta amostras cujo pedido ultrapassa o limite, não amostras exatamente no limite. Acomodação usa a última amostra fora de ±0,02 m/s após a troca, com resolução de 0,01 s. Não é um ranking universal: o feedforward usa a perda exata do modelo, e os resultados mudam com ganhos e parâmetros. O teste mostra principalmente como o PI sem proteção acumula erro quando a meta é inalcançável.

## Rodar

```sh
python3 lab.py
cc -std=c11 lab.c -lm -o /tmp/movel23-c && /tmp/movel23-c
c++ -std=c++17 lab.cpp -o /tmp/movel23-cpp && /tmp/movel23-cpp
rustc lab.rs -o /tmp/movel23-rust && /tmp/movel23-rust
go run lab.go
```

As cinco versões foram executadas e produziram o mesmo [resultado](resultados.csv). Na linha `controle`, as colunas são modo (0 a 4, na ordem da tabela), posição final, velocidade final, passos cortados e índice da última amostra fora da faixa após a troca. `normal` lista caso, normal dianteira, traseira e limite de tração traseira. `tracao` lista demanda e 1/0 para dentro/fora do limite.
