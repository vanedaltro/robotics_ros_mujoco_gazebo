# Robótica Móvel do Zero 07: ficou em pé. Mas parou?

Equilibre um cabo de vassoura na palma da mão. Para impedir que ele tombe, você move a mão na direção da queda. Quando o cabo volta à vertical, sua mão pode estar em outro lugar e ainda em movimento. Um robô com duas pernas e uma roda em cada ponta tem o mesmo dilema: corrigir a inclinação é um objetivo; voltar ao ponto de partida é outro.

![Animação do modelo reduzido: PD continua andando, LQR volta](../07-equilibrio-rodas/assets/ep07-em-pe-ou-parado.gif)

O que vamos comparar: a mesma inclinação inicial, o mesmo limite de comando e cinco segundos para observar **ângulo, posição e velocidade**. Não é um teste de empurrão, salto ou recuperação de uma queda. A primeira conta é de um modelo matemático; depois vamos ao contato roda–chão em simulação.

## 1. Do braço 2R à perna 2R

Olhe o robô de lado. As duas pernas são simétricas e, nesta vista, se sobrepõem. Comece no quadril, com +x para a frente e +z para cima. O primeiro ângulo, q₁, é medido de +x em direção a +z. O segundo, q₂, é relativo à coxa, e não ao chão. Cada elo tem 12 cm.

![Perna 2R: quadril, joelho e eixo da roda, com dimensões e fórmulas](../07-equilibrio-rodas/assets/ep07-perna-2r.png)

Usando vetores coluna e coordenadas homogêneas no plano x–z:

```text
T_quadril→eixo = R(q₁) · Tx(L₁) · R(q₂) · Tx(L₂)
                [c −s  0]              [1  0  L]
R(q)          = [s  c  0]     Tx(L)   = [0  1  0]
                [0  0  1]              [0  0  1]
```

A última coluna da matriz resultante dá o eixo no frame do quadril: **x = L₁ cos(q₁) + L₂ cos(q₁+q₂)** e **z = L₁ sen(q₁) + L₂ sen(q₁+q₂)**. O produto escrito da esquerda para a direita encadeia os frames; ao aplicar a matriz a um ponto coluna, o fator da direita atua primeiro.

- **Perna esticada:** (q₁, q₂) = (−90°, 0°) → x = 0 e z = −24,00 cm.
- **Perna dobrada:** (−60°, −60°) → x = 12 × 0,5 + 12 × (−0,5) = 0; z = −12√3 ≈ −20,78 cm.

A perna encurtou 3,22 cm na vertical. Isso **não** prova que o centro de massa do robô subiu ou desceu no mesmo valor: para saber isso, precisamos das massas e das poses dos elos e do tronco. O comprimento efetivo ℓ na seção a seguir é um parâmetro escolhido para o modelo didático, não a soma das duas barras.

## 2. Da geometria para a dinâmica

A posição do eixo vem da cinemática. A dinâmica responde outra pergunta: o que muda na próxima fração de segundo quando acelero essa base? Modele o robô como um pêndulo invertido com ponto de massa a distância efetiva ℓ. Tome θ = 0 na vertical e θ > 0 quando o topo inclina para a frente. O comando u é a **aceleração longitudinal ideal da base**, não a força nem o torque do motor.

O peso faz o pêndulo continuar tombando; acelerar a base para frente se opõe a isso. A equação do modelo com base comandada é ℓ·θ̈ = g·sen(θ) − u·cos(θ). Perto da vertical, sen(θ) ≈ θ e cos(θ) ≈ 1. Daí **θ̈ ≈ (g/ℓ)θ − u/ℓ**.

Escolha s = [x, v, θ, ω]ᵀ, com ω = θ̇, ℓ = 0,50 m e g = 9,81 m/s²:

```text
        estados →  x   v   θ      ω        entrada → u
   ẋ               0   1   0      0                  0
   v̇           A = 0   0   0      0              B = 1
   θ̇               0   0   0      1                  0
   ω̇               0   0  19,62   0                 −2
```

Assim, ṡ = A·s + B·u. A mostra o que o estado faz por conta própria; B mostra o efeito do comando. Se o experimento observa todo o estado, C = I₄ e D = 0₄×₁. Se mede só posição e inclinação, C contém apenas essas duas linhas da identidade. Medir x e θ não significa medir v e ω sem ruído; no mundo real, sensores, encoders e um estimador entram nessa parte. O laboratório discretiza A e B com comando constante em cada janela de 10 ms, não com Euler.

## 3. Feedback: qual erro você está tentando zerar?
![Diagrama de blocos com referência, feedback e matrizes A, B, C e D](../07-equilibrio-rodas/assets/ep07-abc-d.svg)

```mermaid
flowchart LR
  R["Referência: posição e inclinação zero"] --> E["Desvio do estado"]
  E --> C["PD: θ e ω / LQR: x, v, θ e ω"]
  C --> S["Limite do comando"]
  S --> P["Planta: modelo ou robô simulado"]
  P --> M["Medição de posição, velocidade e inclinação"]
  M --> E
```

- **PD angular:** u = 18θ + 3ω, limitado a ±2 m/s². Corrige inclinação e taxa de inclinação. Não tem como distinguir um robô parado de um robô que está em pé e indo embora.
- **LQR:** u = −K·s antes do mesmo limite. Escolhemos os pesos Q = diag(4, 1, 45, 2) e R = 0,2. Q penaliza o desvio do estado; R penaliza usar o comando. A solução de Riccati discreta dá K ≈ [−4,1483; −5,8409; −45,0618; −10,1110]. Esses ganhos valem para **este** modelo, unidades e passo. O recorte simula um limite; não transforma o LQR em solução ótima do problema com restrições.
- **Primeiro passo à mão:** s₀ = [0, 0, 0,05, 0]. Sem controle, θ̈ ≈ 0,981 rad/s². O PD pede 0,90 m/s², e θ̈ passa para −0,819 rad/s². O LQR pede 2,253 m/s²; o limite entrega 2,00 e θ̈ ≈ −3,019 rad/s². É a inclinação **acelerando de volta**, não um salto instantâneo de ângulo.

## 4. O que saiu do código após 5 segundos?

| Modelo reduzido | Posição x | Velocidade v | Inclinação θ |
| --- | ---: | ---: | ---: |
| PD só de inclinação | +86,37 cm | +17,43 cm/s | ≈ 0° |
| LQR com estado completo | −0,061 cm | +0,054 cm/s | +0,0017° |

No LQR, a excursão máxima foi de 7,62 cm. Só dois comandos atingiram o limite. O caso sem controle cruzou 15° em 0,53 s; encerramos ali porque já não queremos interpretar a aproximação linear como medida de queda. Aqui não se conclui que todo LQR vença todo PID: comparamos uma malha que acompanha apenas a inclinação e outra que inclui a posição no objetivo.

![Curvas de inclinação e posição, com o resultado final lado a lado](../07-equilibrio-rodas/assets/ep07-em-pe-conclusao.png)

## 5. MuJoCo: o resultado com rodas e chão

No MuJoCo, não impomos u em m/s². Aplicamos **torque igual a cada roda**, em N·m, e medimos posição e inclinação pelo estado da simulação. As duas pernas têm juntas articuladas mantidas na postura nominal por servos. O ensaio é sagital: não cobre guinada, inclinação lateral, salto ou mudança ativa de altura. Ambos os controladores partem da mesma inclinação inicial de +5°, com as rodas posicionadas para o contato inicial. O feedback de estado do MuJoCo usa ganhos ajustados para torque, **não** o K do LQR acima.

| MuJoCo 4.2.0 após 5 s | Posição x | Velocidade v | Inclinação θ |
| --- | ---: | ---: | ---: |
| PD só de inclinação | +57,42 cm | +15,71 cm/s | +0,148° |
| Feedback de estado ajustado para torque | magnitude <0,01 cm | magnitude <0,01 cm/s | aproximadamente 0° |

A segunda base saiu no máximo 2,37 cm do início. Nos dois ensaios, o torque não saturou e as duas rodas conservaram contato. Os números não precisam coincidir com o modelo reduzido: ali comandamos aceleração ideal, aqui comandamos rodas e temos massas, inércia, juntas e contato. Nenhum desses ensaios é validação de hardware.

![Render do MuJoCo: PD à esquerda, feedback de estado à direita](../07-equilibrio-rodas/ep07-mujoco-pd-estado.gif)
## 6. Gazebo Harmonic: uma segunda bancada

O [laboratório do Gazebo](../07-equilibrio-gazebo/) usa um SDF com duas pernas rígidas na postura nominal, juntas reais de roda e contato com o piso. Ele testa ausência de realimentação, PD angular e LQR projetado para um modelo próprio de torque. Registra pose independente, inclinação, velocidade e saturação. Não compare diretamente os ganhos nem os números com o MuJoCo: aqui as pernas são fixas e a inclinação inicial é de 0,05 rad. Foram 5.000 amostras por caso. O PD da primeira tentativa não estabilizou: com 0,027 N·m por roda no começo, a inclinação ainda acelerava para a frente. Ajustamos o PD para τ = 3θ + 0,30ω por roda e repetimos o teste com o mesmo limite de ±0,70 N·m por roda. O LQR não mudou.

| Gazebo Harmonic após 5 s | Posição x | Velocidade média nos últimos 100 ms | Inclinação final |
| --- | ---: | ---: | ---: |
| PD só de inclinação | +25,43 cm | +5,41 cm/s | +0,0040° |
| LQR projetado para torque | −0,038 cm | +0,107 cm/s | −0,0086° |

O LQR se afastou no máximo 3,20 cm da origem antes de voltar. Nenhum dos dois controladores saturou nesta segunda rodada. Sem controle, o pico de inclinação foi 92,44°. Esses resultados não demonstram robustez fora do cenário testado.

![Câmera real do Gazebo: PD avança além da linha amarela; LQR volta para perto dela](../07-equilibrio-gazebo/gazebo-ep07-pd-lqr.gif)

[Execução da física e telemetria](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50218936132) · [Execução da câmera e MP4](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/actions/runs/50218936128).

## 7. Conclusão

Cinemática diz **onde está o eixo**; espaço de estados diz **como o movimento evolui**; realimentação decide **o que corrigir**. Se a meta é ficar no ponto, registre também posição e velocidade. A inclinação quase zerada nos dois ensaios não conta a história inteira. No próximo capítulo, poderemos trocar a pose perfeita do simulador por encoders e IMU com ruído e escorregamento.

[Laboratório reproduzível](../07-equilibrio-rodas/) · [MIT Underactuated Robotics: Cart-Pole](https://underactuated.csail.mit.edu/acrobot.html#cart_pole) · [MIT: Linear Quadratic Regulators](https://underactuated.csail.mit.edu/lqr.html)
