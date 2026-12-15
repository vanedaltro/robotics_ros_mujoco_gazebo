# Robótica do Zero #11: MPC, o braço que planeja e muda de ideia

**Bloco 2 · Controle preditivo por modelo (Model Predictive Control)**

Imagine o braço quase no alvo, mas ainda subindo rápido. Se olhar só o ângulo, parece que está tudo bem. Se simular os próximos dois passos, dá para ver que ele vai ultrapassar o limite. O MPC faz essa conta antes de mandar o torque ao motor.

No [extra 10.5](../10-5-espaco-de-estado/artigo.md), tiramos A e B das equações do braço. Agora vamos usá-las para olhar à frente. Depois comparamos com o PID do episódio 9, com a mesma compensação de gravidade do episódio 10.

![Ciclo do MPC: medir, prever, aplicar apenas o primeiro comando e medir novamente.](figuras/capa.png)

## 1. O que o MPC faz a cada leitura?

1. Lê ou estima o **estado atual**: aqui, ângulo e velocidade da junta.
2. Prevê a trajetória para várias sequências de torques.
3. Descarta as que violam os limites **no modelo** e escolhe, entre as demais, a que minimiza um custo.
4. Aplica **só o primeiro comando**. Na leitura seguinte, começa a conta de novo.

O intervalo de previsões é o **horizonte**. Ele avança a cada medição, por isso se chama *receding horizon*. A estimativa do estado pode vir de um observador ou do filtro de Kalman, mas nos experimentos deste episódio damos o estado ideal do simulador aos dois controladores para isolar a comparação.

## 2. Faça o primeiro plano à mão

Use o elo de 30 cm e 300 g. A horizontal é 0°, o alvo é +1,5°, o limite didático é ±2° e o motor aceita ±0,60 N·m. Na horizontal, sustentar o elo custa 0,44145 N·m. Defina \(u\) como torque **adicional**, então o motor recebe \(\tau = 0{,}44145+u\).

Com \(I=0{,}009\) kg·m², \(b=0{,}02\) N·m·s/rad e \(h=0{,}04\) s, use a versão amostrada do extra 10.5, perto da horizontal:

$$
\omega_{k+1} = \omega_k + \frac{h}{I}(u_k-b\omega_k),\quad
q_{k+1} = q_k+h\omega_{k+1}.
$$

As previsões internas usam **radianos**. Na tabela de papel, convertimos o ângulo e a velocidade para graus e graus por segundo **antes** de calcular o custo didático:

$$
\mathcal J = \sum_{i=1}^{2}(q_{i,\deg}-1{,}5)^2
       + 2(u_0^2+u_1^2)+(0{,}04\,\omega_{2,\deg/s})^2 .
$$

Os numerinhos dão peso ao erro de posição, à ação do motor e à velocidade no fim do horizonte. Não são uma medida de energia. Começando em repouso, testamos 16 pares de comandos, escolhidos entre −0,15, 0, +0,15 e +0,18 N·m; **5 pares passam** nos dois limites. Veja três contas:

- \(u_0=+0{,}18\) pede **0,62145 N·m** ao motor, portanto é rejeitado antes de prever.
- \(u_0=+0{,}15\) leva a \(\omega_1=0{,}6667\) rad/s e \(q_1=0{,}026667\) rad ≈ **1,528°**. Se o próximo comando for \(u_1=0\), a junta continua com velocidade pela inércia: \(q_2 ≈ \mathbf{2{,}920°}\), fora do limite.
- Se \(u_1=-0{,}15\), \(\omega_2 ≈ -0{,}05926\) rad/s e \(q_2 ≈ \mathbf{1{,}392°}\). O custo é **0,120870**, menor entre os planos viáveis. Frear aqui significa mandar menos que o torque de sustentação, não inverter o sinal do motor.

![Tabela dos planos previstos: acelerar e frear, manter, ou exceder os limites.](figuras/conta-a-mao.png)

**Primeiro comando de verdade: 0,59145 N·m por 40 ms.** O segundo ainda não foi enviado. Agora introduzimos uma perturbação didática: na próxima leitura, o ângulo é o previsto, mas a velocidade medida é **0,10 rad/s**, em vez de 0,6667. Refazendo a mesma conta, o melhor plano passa a \(u=(0,0)\), com previsões **1,706°** e **1,927°**. O próximo comando vai ser **0,44145 N·m**, não os 0,29145 N·m do freio previsto. É o feedback mudando o plano.

![Animação do braço e dos comandos: calcula, aplica o primeiro e replana ao receber a leitura perturbada.](figuras/replanejar.gif)

## 3. Do papel ao código

O experimento usa um relógio diferente do exemplo à mão: **10 ms** por amostra e **150 ms** de horizonte. Para evitar testar \(6^{15}\) combinações, mantemos cada comando candidato por 5 passos dentro da previsão: **3 blocos de 50 ms**, \(6^3=216\) sequências. É *move blocking*. No laço real, o comando ainda é reavaliado a cada **10 ms**, não a cada bloco.

O preditor linear conserva a mesma compensação constante no entorno da horizontal. As três entradas, repetidas na malha de previsão, são desvios de torque escolhidos entre −0,30, −0,15, −0,075, 0, +0,075 e +0,15 N·m. Todas respeitam o limite do motor após somar 0,44145. Vetorizamos as previsões de posição e rejeitamos as sequências que passam de ±2° em qualquer amostra prevista. O escore usa radianos: soma de erros quadráticos de ângulo, mais \(0{,}003\sum u^2\) e \(0{,}025\omega_\mathrm{final}^2\). É uma escolha de pesos deste laboratório, não a função de custo da conta de papel.

```python
from mpc import MPC

mpc = MPC()
torque_total, sem_plano = mpc.step(q_lido_rad, omega_lida_rad_s)
# Envie só esse torque na próxima amostra simulada.
# Leia o novo estado antes de chamar step novamente.
```

**Se não houver plano viável**, rodamos um PD de contingência para o centro, saturado pelo limite do motor. Não fingimos que encontramos uma solução. Também não garantimos recuperação nem ausência de violações. Uma perturbação pode deixar uma velocidade alta demais para frear a tempo. E o limite de posição é verificado **nas amostras**, não entre elas.

## 4. PID e MPC no mesmo braço

Os dois recebem as mesmas leituras e a mesma compensação constante. Começam em −1°, miram +1,5°, usam o mesmo limite de ±0,60 N·m e rodam por 1 s no mesmo modelo não linear do MuJoCo. O PID tem anti-windup, \(K_p=2\), \(K_i=10\), \(K_d=0{,}25\) e derivada na velocidade medida. O ensaio injeta, quando indicado, uma alteração instantânea de velocidade em 300 ms. Não é contato físico nem simulação de um motor específico.

| Cenário | Erro angular RMS PID → MPC | Amostras fora de ±2° PID → MPC | Vezes sem plano no MPC |
|---|---:|---:|---:|
| Sem impulso | 0,721° → **0,529°** | 27 → **0** | 0 |
| Impulso de +0,8 rad/s | 0,864° → **0,566°** | 27 → **4** | 5 |
| Impulso de −0,8 rad/s | 0,688° → **0,589°** | 20 → **0** | 0 |

![Curvas PID e MPC após impulso positivo, com o limite de 2° marcado e ultrapassagem visível nos dois controladores.](figuras/comparativo.png)

No impulso positivo, o pico ficou em **3,118° no PID** contra **2,198° no MPC**. A integral de torque total ao quadrado subiu de **0,19061 para 0,19188 (N·m)²·s**: o episódio não demonstra economia de energia. Mostra que, com os ajustes escolhidos, o MPC acompanhou melhor o alvo e passou menos tempo fora do limite. Um novo ajuste do PID, outro peso ou outro horizonte podem mudar a comparação.

**Quanto custou calcular?** Em CPU Linux em nuvem, 20 repetições de cada cenário renderam 6.000 decisões por controlador. O p95 por cenário ficou entre **0,034 e 0,037 ms** no MPC e entre **0,00052 e 0,00067 ms** no PID. Nenhuma chamada medida de decisão ultrapassou 10 ms. O cronômetro inclui o cálculo do comando e a contingência, **não** leitura de sensor, comunicação, escalonamento nem avanço do simulador. Isso não certifica 100 Hz em ROS 2 ou no ESP32.

**Validação.** O script compara o erro angular do MuJoCo 4.1.0 com as equações não lineares e encontrou no máximo \(7{,}46\times 10^{-16}\) rad nos cenários fixos. Go e Rust reproduzem a escolha do plano, o replanejamento e as contagens de violações e de contingências usando a planta analítica; não há benchmark de velocidade entre linguagens.

## 5. Quando faz sentido usar?

Eu começaria com **PID + feedforward** quando a tarefa é simples, a saturação é rara e latência e manutenção são prioritárias. Testaria **MPC** quando velocidade, limites, antecipação ou interação entre juntas mudam a decisão. Para um problema linear com custo quadrático e entradas contínuas, um solver QP é uma alternativa à nossa grade. Para trajetórias longe do ponto de trabalho, vale testar outro preditor, inclusive um modelo não linear. Horizonte maior, modelo mais fiel, grade mais fina e robustez são decisões diferentes; nenhuma vem de graça.

**Conclusão:** com o impulso positivo, o MPC caiu de **27 para 4 amostras fora da faixa**, mas ainda passou do limite e ficou sem plano cinco vezes. A vantagem que o laboratório comprova é que o MPC **detectou o risco no plano e mudou a ação antes de repetir um comando antigo**. Ele não transforma uma restrição impossível numa operação garantida.

[Livro de Rawlings, Mayne e Diehl](https://sites.engineering.ucsb.edu/~jbraw/mpc/index.html) · [Exemplo de MPC com QP no OSQP](https://osqp.org/docs/examples/mpc.html) · [Integração de juntas por esforço com Gazebo e ROS 2](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html)
