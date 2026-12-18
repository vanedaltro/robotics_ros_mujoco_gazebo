# Episódio 7: ficou em pé, mas parou no lugar?

Laboratório **analítico** para um robô com uma roda na ponta de cada perna. Visto de lado, com pernas mantidas numa postura nominal e rodas atuando juntas, o corpo se parece com um pêndulo invertido sobre uma base móvel. O modelo reduzido não resolve contato, torque, atrito, atuação das pernas, roll ou yaw. O comando é **aceleração longitudinal da base** em m/s², não torque do motor. Não use os ganhos deste exemplo num robô físico sem identificar o sistema real.

## 1. A matriz da perna responde onde está o eixo da roda

Em uma perna planar 2R, q₁ é medido desde +x em direção a +z, q₂ é relativo ao primeiro elo, e L₁ = L₂ = 0,12 m. Usamos coordenadas de coluna (x, z, 1):

```text
T(q, L) = [ cos q  -sin q  L cos q ]
          [ sin q   cos q  L sin q ]
          [   0       0      1    ]

T_quadril_roda = T(q1, L1) · T(q2, L2)
x_roda = L1 cos(q1) + L2 cos(q1 + q2)
z_roda = L1 sin(q1) + L2 sin(q1 + q2)
```

- Estendida: (−90°, 0°) → x = 0, z = −0,24 m.
- Dobrada: (−60°, −60°) → x = 0, z = −0,12√3 m ≈ −0,2078 m. As parcelas horizontais de +6 cm e −6 cm se cancelam. O eixo fica 3,22 cm mais perto do quadril. Isso não mede quanto o centro de massa se desloca.

## 2. A matriz de estado responde o que acontece depois

Tomamos θ positivo quando o corpo inclina para +x e medimos a partir da vertical. No modelo de massa puntiforme, sobre uma base que acelera u, a aceleração angular é (g sin θ − u cos θ)/h. Perto da vertical, sin θ ≈ θ e cos θ ≈ 1. Com g = 9,81 m/s² e altura efetiva h = 0,50 m:

```text
estado s = [x, v, θ, ω]ᵀ
ẋ = v                   v̇ = u
θ̇ = ω                   ω̇ ≈ (g/h) θ − u/h

        [ 0  1   0   0 ]        [  0   ]
A =     [ 0  0   0   0 ]    B = [  1   ]
        [ 0  0   0   1 ]        [  0   ]
        [ 0  0  g/h  0 ]        [ −1/h ]

ṡ = A s + B u
```

A aceleração da base para a frente reduz a aceleração angular nesse sinal; a gravidade aumenta uma inclinação já existente. Ad e Bd são calculadas por discretização exata sob comando constante por 0,01 s (*zero-order hold*). Nos executáveis, s[k+1] = Ad s[k] + Bd u[k].

## 3. O que cada controle tenta fazer

- **PD angular:** u = 18θ + 3ω. Se θ = 0,05 rad e ω = 0, começa em +0,90 m/s²; 10 ms depois a base já tem v ≈ 0,009 m/s e x ≈ 45 µm. Esse controlador não recebe x nem v. Quando θ e ω ficam quase zero, não há motivo na equação para frear o deslocamento restante.
- **LQR de estado completo:** penaliza x, v, θ e ω com Q = diag(4, 1, 45, 2) e esforço com R = 0,2, pela soma infinita de sᵀQs + Ru². O ganho vem da equação algébrica de Riccati (DARE), com u = −Ks. Ele depende do modelo, das unidades, do tempo de amostragem e dos pesos escolhidos; não demonstra superioridade sobre qualquer PID. O LQR padrão é calculado sem restrições. A saturação externa usada aqui limita o comando, não transforma o LQR em otimização restrita.
- **Sem controle:** u = 0. O ensaio é interrompido na primeira amostra em que a inclinação chega a 15°, um limite didático do modelo linear. O script não simula a queda.

Todos começam na mesma inclinação de 0,05 rad (≈2,86°), sem movimento e em x = 0. PD e LQR têm exatamente o mesmo limite de ±2 m/s².

## 4. O que medimos no modelo reduzido

| Controle, aos 5 s | Posição relativa ao início | Velocidade | Inclinação | Pico de deslocamento | Comandos saturados |
|---|---:|---:|---:|---:|---:|
| PD angular | +86,37 cm | +17,43 cm/s | ≈0° | 86,37 cm | 0 |
| LQR | −0,061 cm | +0,054 cm/s | +0,0017° | 7,62 cm | 2 |

Sem controle, a inclinação ultrapassou o limite de validade (15°) a 0,53 s. Com PD, o corpo está quase perfeitamente na vertical aos 5 s, mas continua andando. **Equilíbrio angular e regulação de posição não são o mesmo requisito.** O ganho de LQR usa todos os estados medidos no modelo; para um sistema real, posição, velocidade, ângulo e taxa podem depender de sensores e de um estimador. A tabela não representa MuJoCo, Gazebo ou hardware.

## Reproduza

```bash
python3 equilibrio.py > resultado.csv
cc -std=c11 -O2 equilibrio.c -lm -o /tmp/ep07-c
c++ -std=c++20 -O2 equilibrio.cpp -o /tmp/ep07-cpp
go build -o /tmp/ep07-go equilibrio.go
rustc --edition=2021 -O equilibrio.rs -o /tmp/ep07-rust
/tmp/ep07-c > resultado-c.csv
```

Os cinco programas exportam o mesmo esquema CSV: cada linha mostra o estado antes do comando, e a última amostra do cenário fica sem comando porque não há próximo passo. No arquivo `trajetorias.csv`, são 54 linhas sem controle e 501 linhas para cada controle. O verificador testa cada célula com tolerância de 10⁻¹⁰, dimensões/valores de Ad, Bd e K, convergência de DARE, estabilidade linear sem saturação, 4 direções controláveis e a conta geométrica da perna. Os executáveis não dependem de NumPy ou SciPy; essas bibliotecas só entram no projeto e no verificador.

```bash
python3 -m pip install numpy scipy
python3 projetar.py
python3 verificar.py
```

Referência: [Underactuated Robotics (MIT): Cart-Pole](https://underactuated.csail.mit.edu/acrobot.html#cart_pole).

## Materiais da aula e contato no simulador

- [Artigo completo](../artigos/07-duas-rodas-com-pernas.md) e [texto do post](post-linkedin.md).
- [MuJoCo: comando de torque, CSV e como reproduzir](MUJOCO.md).
- Para refazer o desenho e o GIF matemático: `python -m pip install matplotlib pillow`, depois `python renderizar.py --csv trajetorias.csv`.

```mermaid
flowchart LR
  A["Perna 2R e matriz da pose"] --> B["A e B: modelo de movimento"]
  B --> C["PD, LQR e saturação"]
  C --> D["Medir pose em simulação"]
```

- [Gazebo Harmonic: laboratório separado e instruções](../07-equilibrio-gazebo/). O SDF usa pernas fixas na postura nominal, não servos como no MuJoCo.
