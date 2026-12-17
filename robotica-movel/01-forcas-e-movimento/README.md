# Robótica Móvel 01: da força ao movimento

Por que o mesmo torque faz um carrinho leve arrancar mais depressa? Porque o motor acelera o chassi **e** põe as rodas para girar. Este exemplo começa pela física de **uma reta**; não é ainda o modelo de curva.

| Grandeza | Valor |
| --- | ---: |
| Massa translacional do conjunto, incluindo rodas | 1,2 ou 3,2 kg |
| Raio de cada roda motriz | 0,05 m |
| Inércia rotacional de cada roda | 0,001 kg·m² |
| Torque por roda, no eixo | 0,05 N·m |
| Arrasto viscoso equivalente | 0 ou 1 N·s/m |

## Da conta à matriz

Assuma piso plano, repouso inicial, motores iguais, rolamento sem escorregar e nenhuma limitação de tração. Como ω = v/r, as rodas armazenam energia cinética como se acrescentassem 2J/r² à massa de translação. Portanto, mₑ = 1,2 + 2×0,001/0,05² = **2 kg** (ou **4 kg** no segundo carrinho).

O esforço generalizado no deslocamento é (τₑ+τ𝒹)/r = **2 N**. Essa divisão não é uma medição da força de contato em cada pneu: parte do torque acelera a própria roda. A aceleração inicial é 2/2 = **1 m/s²**. Conforme ganha velocidade, o arrasto modelado como b·v passa a reduzir a aceleração.

```text
estado: s = [x, v]ᵀ       entrada: u = [τ_esq, τ_dir]ᵀ
A = [ 0       1   ]       B = [     0          0    ]
    [ 0     −b/mₑ ]           [ 1/(r·mₑ)   1/(r·mₑ) ]

ṡ = A·s + B·u
```

As duas entradas aparecem para mostrar onde os torques entram; este modelo de reta só vale quando os torques simétricos não produzem giro. **Sem arrasto:** após 1 s, o carrinho de massa efetiva 2 kg atinge x = 0,5 m e v = 1 m/s; o de 4 kg atinge x = 0,25 m e v = 0,5 m/s. **Com arrasto:** k = b/mₑ, v = (a/k)(1−exp(−kt)) e x = (a/k²)(kt−1+exp(−kt)). Não use essas expressões com k = 0; use o caso sem arrasto.

## Execute e compare

```bash
python3 modelo.py
cc -std=c11 modelo.c -lm -o /tmp/movel-c && /tmp/movel-c
c++ -std=c++17 modelo.cpp -o /tmp/movel-cpp && /tmp/movel-cpp
rustc modelo.rs -o /tmp/movel-rs && /tmp/movel-rs
go run modelo.go
```

Cada versão imprime as mesmas quatro linhas (x em m, v em m/s), na ordem massa efetiva 2 kg e 4 kg, cada uma primeiro sem arrasto e depois com arrasto. Compare também o sinal: inverter os dois torques inverte x e v no mesmo modelo.

## Simuladores: o que este capítulo verifica

- **MuJoCo:** `python3 -m pip install mujoco` em um ambiente virtual, depois `python3 mujoco_lab.py`. O teste usa uma junta linear, massas efetivas de 2 e 4 kg e força de 2 N para verificar o modelo reduzido. Não testa pneus nem tração.
- **Gazebo Harmonic:** `gz sim gazebo.sdf` abre o gabarito da junta prismática com arrasto. Para o caso 2 kg com b = 1, dê Play e envie a força com `gz topic -t /model/carro/joint/x/cmd_force -m gz.msgs.Double -p 'data: 2.0'`. Para repetir o ensaio sem interface gráfica, rode `bash gazebo_smoke.sh`. No [teste em CI](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/49941783543/job/153931434831), a velocidade média entre duas poses mundiais próximas do regime estacionário foi **1,995846 m/s**, contra **2,000000 m/s** previstos por F/b (diferença de 0,21%). As poses foram medidas em 15,490 s e 17,604 s do relógio do mundo, não do início da força. Isso verifica apenas a velocidade próxima do equilíbrio desse caso, não a tabela de 1 s nem contato de pneus. [Documentação do plugin no Harmonic](https://gazebosim.org/api/sim/8/classgz_1_1sim_1_1systems_1_1ApplyJointForce.html).
- Robô físico, derrapagem e medição experimental ficam fora deste laboratório.

## Referência numérica (modelo analítico, 1 s)

```csv
massa_efetiva_kg,b,x_m,v_m_s
2,0,0.500000000,1.000000000
2,1,0.426122639,0.786938681
4,0,0.250000000,0.500000000
4,1,0.230406265,0.442398434
```
