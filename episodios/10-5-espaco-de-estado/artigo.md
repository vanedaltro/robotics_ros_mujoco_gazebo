# Robótica do Zero #10.5: do torque à ponta do braço com espaço de estado

Dois braços começam na horizontal. Os encoders mostram **0°** nos dois e os motores recebem **o mesmo torque**. Um sobe, o outro desce. Qual informação falta? **A velocidade.** A posição é o que o encoder mede naquele instante; o **estado** inclui o que o modelo precisa para prever o próximo instante.

Este extra liga três peças da série: as matrizes de cinemática, a dinâmica do braço e o controle que usaremos no MPC. Vamos preencher as matrizes à mão antes de rodar o código.

![Dois braços no mesmo ângulo inicial e com velocidades opostas; os ângulos divergem a cada quadro.](figuras/dois-estados.gif)

## 1. Cinemática e espaço de estado respondem a perguntas diferentes

- **Cinemática direta:** dadas as juntas `q`, onde está a ponta? `p = h(q)`. As matrizes homogêneas dos episódios anteriores compõem rotações e translações.
- **Cinemática inversa:** dada a posição desejada da ponta, que ângulos servem? Pode haver duas soluções, uma ou nenhuma, dependendo do alvo e dos limites.
- **Dinâmica:** dados posição, velocidade e torque, o que muda em seguida? Aqui aparecem inércia, gravidade e amortecimento.
- **Controle:** qual torque mandar agora para perseguir o objetivo sem exceder os limites?

Uma transformação homogênea muda a referência de uma coordenada. A matriz **A** do controle avança **no tempo** uma aproximação do estado. Mesmo quando duas matrizes têm o mesmo tamanho, as entradas e unidades delas podem não ter nada em comum.

## 2. As quatro matrizes e a conta à mão

![Estado, entrada e saída ao lado das equações com A, B, C e D.](figuras/matrizes.png)

Vamos voltar ao elo do episódio 10, que gira no plano vertical: comprimento de 0,30 m, massa de 0,30 kg e eixo da junta perpendicular ao plano. Escolhemos a horizontal como `q = 0`, com sentido anti-horário positivo. O estado é `x = [q, ω]ᵀ`. O comando físico é `τ`. O encoder ideal mede só `y = q`.

Em tempo contínuo, com inércia `I = 0,009 kg·m²` e amortecimento `b = 0,02 N·m·s/rad`:

$$
\dot q = \omega,\qquad I\dot\omega = \tau - 0{,}44145\cos q - b\omega .
$$

Na horizontal, com velocidade zero, 0,44145 N·m sustenta o elo. Definimos o ponto de trabalho `x₀ = [0,0]ᵀ`, `τ₀ = 0,44145 N·m` e escrevemos `Δτ = τ − τ₀`. Como a derivada de `cos(q)` em zero é zero, a gravidade residual desaparece **da aproximação de primeira ordem**. Não desaparece do braço real nem do simulador.

O modelo contínuo local é `Δẋ = A꜀Δx + B꜀Δτ`:

$$
A_c=\begin{bmatrix}0&1\\0&-b/I\end{bmatrix},
\quad B_c=\begin{bmatrix}0\\1/I\end{bmatrix}.
$$

Em cada intervalo `h = 0,01 s`, o **Euler semi-implícito** calcula primeiro a nova velocidade e usa **essa** velocidade para atualizar o ângulo:

$$
\omega_{k+1}=a\,\omega_k+(h/I)\Delta\tau_k,\qquad
q_{k+1}=q_k+h\omega_{k+1},\qquad a=1-hb/I .
$$

Substitua a primeira equação na segunda. Os coeficientes de `qₖ` e `ωₖ` formam as colunas de **A**; o coeficiente de `Δτₖ` forma **B**:

$$
\Delta x_{k+1}=A\Delta x_k+B\Delta\tau_k,\qquad
A=\begin{bmatrix}1&ha\\0&a\end{bmatrix},\quad
B=\begin{bmatrix}h^2/I\\h/I\end{bmatrix}.
$$

Aqui `a ≈ 0,97778`, `ha ≈ 0,009778`, `h²/I ≈ 0,011111` e `h/I ≈ 1,111111`. **Teste de papel:** começando em repouso, aplique 0,09 N·m acima da sustentação (τ total = 0,53145 N·m, dentro do limite de ±0,60 N·m). Em 10 ms, `ω₁ = 0,10 rad/s` e `q₁ = 0,001 rad` (≈ 0,0573°). Essa é a segunda lei de Newton escrita de um jeito que o computador pode iterar. Esta discretização é a usada no laboratório; não é a conversão exata por retenção de ordem zero.

A saída é outra equação: `Δyₖ = CΔxₖ + DΔτₖ`. Para ler o **encoder**, `C = [1, 0]` e `D = [0]`. **C** escolhe o ângulo. **D** diz se a entrada muda a saída diretamente no mesmo instante: neste caso, um torque muda a posição **por meio do estado futuro**, não instantaneamente. Se o sensor fosse um acelerômetro ou a grandeza de saída fosse aceleração angular, a estrutura de saída poderia mudar.

## 3. Onde entra o Jacobiano?

![Braço 2R com eixo x/y, ombro, cotovelo, deslocamento real e linearizado, e colunas de C e J ao lado.](figuras/jacobiano-2r.png)

No braço planar de dois elos (0,30 e 0,20 m), com `q₂` relativo ao primeiro elo:

$$
p_x=L_1\cos q_1+L_2\cos(q_1+q_2),\qquad
p_y=L_1\sin q_1+L_2\sin(q_1+q_2).
$$

Derive `pₓ` e `pᵧ` com respeito a `q₁` e depois a `q₂`. As **linhas** dizem qual coordenada da ponta muda; as **colunas** dizem qual junta mexemos. Como girar o ombro gira o conjunto inteiro, a primeira coluna é `[−pᵧ, pₓ]ᵀ`. Girar o cotovelo afeta só o segundo elo, então a segunda é `[−L₂ sin(q₁+q₂), L₂ cos(q₁+q₂)]ᵀ`.

Em `q₀ = [30°, −60°]ᵀ`, a ponta está em aproximadamente `[0,4330; 0,0500] m`. Para pequenas mudanças, `Δp ≈ J(q₀)Δq`. Se `Δx = [Δq₁, Δq₂, Δω₁, Δω₂]ᵀ`, escrevemos **`C = [J(q₀) | 0₂×₂]`** quando a saída é a **posição da ponta**. Velocidade não muda a posição do instante corrente; se a saída fosse velocidade cartesiana, ela entraria em `ṗ = J(q)ω`. No braço esticado, o Jacobiano da posição pode perder posto: a ponta não pode se mover instantaneamente em todas as direções, ainda que o motor consiga acelerar as juntas.

Há Jacobianos também em **A e B**, mas eles derivam **outra função**. Para um modelo discreto geral `xₖ₊₁ = F(xₖ, uₖ)` e `yₖ = H(xₖ, uₖ)`, linearizados no ponto de trabalho, `A = ∂F/∂x`, `B = ∂F/∂u`, `C = ∂H/∂x` e `D = ∂H/∂u`. O Jacobiano de posição da ponta é o caso particular em que `H` usa a cinemática da ponta. **Não copie as matrizes de uma junta para duas:** a dinâmica 2R pode acoplar os elos. O laboratório deriva a dinâmica de **uma** junta e mede a geometria de **duas**.

## 4. O que se chama de controle moderno?

É a família de métodos que trabalha explicitamente com **estados, entradas e saídas**. Isso é útil quando há vários motores e sensores, quando nem tudo é medido e quando precisamos prever como as variáveis se afetam. Um PID continua útil: com alvo fixo e sem integral, o PD com compensação do episódio 10 tem a forma de um caso simples de **feedback de estado**.

Antes da lista, uma ideia que ela usa. A cada passo a matriz multiplica o estado, e existem combinações do estado que ela só estica por um número: os **autovalores**, ou **polos**. Depois de n passos o erro foi multiplicado por esse número n vezes. Se o módulo é menor que 1, ele some. É isso que "dentro do círculo unitário" quer dizer. Um par complexo, como a ± bi, significa que o erro some **oscilando**; aqui o módulo é √(0,9167² + 0,06455²) ≈ 0,919, então a oscilação encolhe para cerca de 43% depois de 10 passos. O caderno [Estabilidade](../../teoria/03-estabilidade.ipynb) mostra isso em gráficos e animação, e explica posto, controlabilidade e observabilidade com números.

- **Feedback de estado:** escolha `Δτ = −KΔx`. Inserindo na planta, a matriz vira `A − BK`. No nosso exemplo local, `K = [1,0  0,12]` como vetor linha gera polos `0,9167 ± 0,06455i`: estão dentro do círculo unitário, então o modelo **linear discreto sem saturação** converge ao equilíbrio. Isso não garante a mesma coisa longe da horizontal.
- **Controlabilidade:** o torque consegue afetar todos os componentes do estado ao longo de alguns passos? No exemplo, `[B | AB]` tem posto 2. Isso não remove o teto de torque do motor.
- **Observabilidade:** conseguimos inferir os estados a partir de uma sequência de leituras e entradas conhecidas? Para este modelo ideal, mesmo lendo só o ângulo, `[C; CA]` tem posto 2. No mundo real, duas leituras ruidosas não são uma medida perfeita da velocidade. O observador ou o **Kalman Filter** do extra 8.5 combina previsão com medições.
- **LQR:** calcula `K` para um modelo linear a partir de um custo quadrático que pondera erro de estado e esforço de controle. Na forma padrão, não impõe limites rígidos de torque. Os ganhos acima são didáticos, **não** resultado de LQR.
- **MPC:** prevê vários próximos passos, otimiza respeitando restrições representadas no modelo e aplica apenas o primeiro comando antes de medir de novo. É o assunto do próximo episódio.

## 5. Código, validação e o que os resultados dizem

Trecho do cálculo em Python/NumPy. Em Go e Rust, as mesmas operações aparecem em funções curtas sem dependências externas:

```python
import numpy as np
from lab import A, B, fk, jac, Q0

dx = np.array([0.0, 0.0])             # rad, rad/s
dx_next = A @ dx + B[:, 0] * 0.09     # [0.001, 0.1]
dq = np.array([0.01, -0.005])        # rad
p_linear = fk(Q0) + jac(Q0) @ dq
p_exata = fk(Q0 + dq)
erro_mm = 1000 * np.linalg.norm(p_exata - p_linear)
```

| Experimento | Resultado medido |
|---|---:|
| Mesmo encoder, velocidades iniciais ±0,6 rad/s | Em 10 ms, os ângulos são **+0,3361° e −0,3361°** |
| Mesmas condições, 400 ms na dinâmica não linear | **+9,53°** e **−8,45°** |
| Aproximação da ponta com Δq = [0,01; −0,005] rad | **0,0164 mm** de erro |
| Aproximação da ponta com Δq = [0,60; −0,30] rad | **57,74 mm** de erro |
| Erro angular máximo linear vs. não linear em 400 ms, partida em 0,02 rad | **0,000622 rad** |
| Mesmo teste partindo em 0,60 rad | **0,808 rad** |

**O que foi testado:** seis testes Python, quatro resultados numéricos iguais em Python/Go/Rust, duas opções de observação verificadas com o checker do Gymnasium e 400 passos comparados com MuJoCo 4.1.0. O simulador e a **equação não linear** ajustada à mesma integração diferiram no máximo `1,78 × 10⁻¹⁵ rad`; isso verifica a implementação, não a precisão da aproximação linear em grandes movimentos. Também conferimos A e B por perturbações de torque e estado no próprio simulador. Sem teste em hardware; a configuração de Gazebo/ROS 2 está no README como roteiro de reprodução.

**Conclusão:** a cinemática dá a posição da ponta; a dinâmica prevê o próximo estado; o Jacobiano conecta pequenas mudanças das articulações ao deslocamento da ponta. O erro sobe de **0,0164 mm para 57,74 mm** quando trocamos o pequeno deslocamento pelo grande nesta pose. Para o MPC do próximo episódio, vale começar perto do ponto de trabalho ou usar uma previsão não linear quando a trajetória se afasta dele.

**Referências:** [MIT Underactuated Robotics: modelos e linearização](https://underactuated.csail.mit.edu/acrobot.html) · [MuJoCo: integração numérica](https://mujoco.readthedocs.io/en/stable/computation/).
