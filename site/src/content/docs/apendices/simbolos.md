---
title: "Z2 · Símbolos, unidades e convenções"
description: "Você encontrou um K. É ganho do LQR ou ganho do Kalman? E esse T, é tempo, energia, empuxo ou uma transformação?"
---

Você encontrou um $K$. É ganho do LQR ou ganho do Kalman? E esse $T$, é tempo, energia, empuxo ou uma transformação?

O alfabeto tem poucas letras e a robótica junta várias áreas, cada uma com seus costumes. Trocar tudo por símbolos inéditos deixaria este livro sozinho no mundo. A saída foi fixar o que dá, listar o que se repete e dizer como desempatar. Quando um capítulo define uma letra de outro jeito, vale a definição dele. Travou em uma **palavra** ou em uma sigla? Ela está no [glossário](/apendices/glossario/).

## Como desempatar em dez segundos

1. Procure a definição no próprio capítulo.
2. Olhe a **unidade**. $\tau=0{,}2$ s é constante de tempo; $\tau=0{,}2$ N·m é torque.
3. Olhe o **tamanho**. Um $J$ que é número é inércia ou custo; um $J$ que multiplica velocidades de junta é Jacobiano.
4. Olhe o índice: $k_t$, $k_p$ e $k$ são três coisas.

## Como se escreve

| Escrita | Significa |
|---|---|
| $x$, $\mathbf x$ | número, vetor. Quando o contexto é claro, o vetor pode vir sem negrito |
| $\dot x$, $\ddot x$ | primeira e segunda derivada no tempo |
| $f'(x)$ | derivada em relação à variável da função |
| $\hat x$ | estimativa de $x$; sobre um vetor de direção, vetor de módulo 1 |
| $\bar x$ | média, ou valor de referência |
| $x^*$ | valor ótimo |
| $x_k$ | valor na amostra $k$ |
| $\Delta x$, $\delta x$ | variação; desvio pequeno em torno de uma referência |
| $A^T$, $A^{-1}$, $A^+$ | transposta, inversa, pseudoinversa |
| $\lVert\mathbf x\rVert$ | norma, o comprimento do vetor |
| $\nabla f$ | gradiente |
| $E[X]$, $\operatorname{Var}(X)$ | esperança, variância |
| $\mathcal N(\mu,\sigma^2)$ | gaussiana de média $\mu$ e variância $\sigma^2$ |

No texto, a vírgula separa decimais (0,5). No código é ponto (`0.5`). Nas fórmulas você verá $\operatorname{sen}$ ou $\sin$: é a mesma função. Vetores são colunas.

## Símbolos fixos

### Movimento e física

| Símbolo | Nome | Unidade |
|---|---|---|
| $t$, $h$ | tempo, passo de tempo | s |
| $x,\ y,\ z$ | posição | m |
| $v$, $a$ | velocidade, aceleração | m/s, m/s² |
| $m$ | massa | kg |
| $g$ | gravidade, 9,81 se não houver aviso | m/s² |
| $F$, $N$ | força, reação normal | N |
| $\mu$ | coeficiente de atrito | sem unidade |
| $k$ | constante de mola | N/m |
| $b$ | amortecimento viscoso | N·s/m, ou N·m·s/rad se for de rotação |
| $\alpha$ | inclinação da rampa | rad |
| $r$ | raio da roda | m |
| $d$ | bitola, a distância entre as rodas | m |
| $\ell$ | comprimento de uma haste ou perna | m |
| $\theta$ | ângulo de junta, ou inclinação para a frente (pitch) | rad |
| $\psi$ | rumo | rad |
| $\omega$ | velocidade angular | rad/s |
| $\tau$ | torque | N·m |
| $I$ | momento de inércia | kg·m² |
| $T$, $U$ | energia cinética, energia potencial | J |
| $\rho$ | densidade | kg/m³ |
| $\kappa$ | escorregamento do pneu | sem unidade |

### Motor

| Símbolo | Nome | Unidade |
|---|---|---|
| $V$, $i$ | tensão, corrente | V, A |
| $R$, $L$ | resistência, indutância | Ω, H |
| $k_t$ | constante de torque | N·m/A |
| $k_e$ | constante de contra-eletromotriz | V·s/rad |
| $\eta$ | rendimento, a fração da potência que sobra na saída | sem unidade |

No Sistema Internacional, $k_t$ e $k_e$ têm o mesmo valor numérico para o motor ideal.

### Drones e aviões

| Símbolo | Nome | Unidade |
|---|---|---|
| $\Omega$ | velocidade de giro de um rotor | rad/s |
| $k_f$ | coeficiente de empuxo: o rotor empurra com $k_f\Omega^2$ | N·s²/rad² |
| $k_m$ | coeficiente de torque de arrasto: o rotor reage com $k_m\Omega^2$ | N·m·s²/rad² |
| $\beta$ | derrapagem: o ar chega de lado | rad |
| $\chi$ | curso: a direção em que o avião anda sobre o chão | rad |
| $\delta_e$, $\delta_a$, $\delta_r$ | deflexão das superfícies: profundor, aileron, leme | rad |

Curso e rumo são primos, não gêmeos. O rumo $\psi$ diz para onde o nariz aponta; o curso $\chi$, para onde o avião vai. Com vento de lado, os dois discordam. Os rotores estão em [Empuxo dos rotores e mistura](/voo/empuxo-e-mistura/), as superfícies em [Superfícies de controle e propulsão](/voo/asa-comandos/) e o curso em [Aviões: controle lateral e navegação](/voo/navegacao-de-avioes/).

### Controle e estimação

| Símbolo | Nome |
|---|---|
| $\mathbf x$, $\mathbf u$, $\mathbf y$ | estado, comando, medição |
| $e$ | erro, referência menos medida, salvo aviso |
| $K_p$, $K_i$, $K_d$ | ganhos proporcional, integral e derivativo |
| $A$, $B$, $C$ | matrizes do modelo linear: dinâmica, comando e medição |
| $s$ | variável de Laplace, em 1/s, quando aparece numa função de transferência como $G(s)$ |
| $\lambda$ | autovalor; em otimização, multiplicador |
| $w$, $v$ | em estimação, ruído do processo e da medição |

### Aprendizagem por reforço

| Símbolo | Nome |
|---|---|
| $s$, $a$, $r$ | estado, ação, recompensa |
| $\pi(a\mid s)$ | política: probabilidade de cada ação em cada estado |
| $\gamma$ | desconto, entre 0 e 1 |
| $V(s)$, $Q(s,a)$ | valor do estado, valor da ação naquele estado |
| $\theta$ | parâmetros da rede, e não um ângulo |
| $\varepsilon$ | chance de explorar, ou limite de corte no PPO |

Em reforço, $s$ é sempre o estado, porque toda a literatura escreve assim. Laplace não aparece nesses capítulos. No resto do livro o $s$ tem outros empregos, listados logo abaixo.

## As letras que trabalham em dois empregos

Algumas têm três ou quatro. A vida está cara para todo mundo.

| Letra | Pode ser | Como saber |
|---|---|---|
| $b$ | amortecimento; ângulo do segundo elo; lado direito de $A\mathbf x=\mathbf b$; desvio de um sensor; bitola em [Da simulação à bancada](/robo-real/identificar-e-validar/); **meia** bitola em [Projeto · Equilíbrio sobre duas pernas telescópicas](/projetos/projeto-equilibrio/) | unidade. Se for bitola, confira se é inteira ou metade: errar aqui dobra o giro. Textos e código antigos às vezes chamam o amortecimento de $c$ |
| $d$ | bitola; distância; derivada, como em $dt$ | nunca vem sozinho quando é derivada |
| $s$ | variável de Laplace; estado em reforço; comprimento de arco, como em $s=r\theta$; posição ao longo de um caminho; tempo normalizado de 0 a 1 em [Trajetórias suaves](/bracos/trajetorias/) e [Trajetórias de mínimo snap](/voo/minimo-snap/); superfície deslizante em [Estabilidade, Lyapunov e controle não linear](/controle/lyapunov/); $9\kappa$, um escorregamento reescalado, em [Contato, pneus e terramecânica](/aprofundamentos/terramecanica/) | 1/s é Laplace, m é arco ou posição. De 0 a 1 é tempo normalizado. Combinação do erro com a derivada dele é superfície deslizante |
| $\alpha$ | rampa; ângulo de ataque da asa; aceleração angular; coeficiente de filtro; taxa de aprendizado | rampa e ataque são ângulos, em rad. Aceleração angular vem em rad/s². Filtro e aprendizado são números sem unidade, em geral entre 0 e 1 |
| $\varphi$ ou $\phi$ | inclinação do R180 em relação ao equilíbrio, na [Parte 7](/r180/) e em [Do controle ao aprendizado](/rl/do-controle-ao-aprendizado/); rolagem em drones e aviões; fase de uma onda; ângulo de atrito do solo; vetor de sinais no [controle adaptativo](/aprofundamentos/controle-adaptativo/) | no R180, $\varphi=0$ é o ponto em que ele se equilibra, e não a vertical exata. Dentro de um seno, somado a $\omega t$, é fase. Se é vetor, são sinais |
| $\tau$ | torque; constante de tempo | N·m ou s |
| $\gamma$ | desconto; ângulo de trajetória em voo; ângulo de um triângulo; ganho de adaptação no controle adaptativo | capítulo |
| $\delta$ | ângulo de esterço de um carro; com índice, superfície de um avião; antes de outra letra, desvio pequeno; surpresa da diferença temporal em reforço | $\delta x$ é desvio, $\delta_e$ é profundor |
| $\kappa$ | escorregamento do pneu; curvatura do caminho | escorregamento não tem unidade, curvatura vem em 1/m |
| $\eta$ | rendimento; tamanho do passo em otimização e aprendizado | potência ou gradiente por perto |
| $\rho$ | densidade; distância até o alvo na navegação; razão de probabilidades no PPO | kg/m³, m, ou sem unidade |
| $\Omega$ | giro de um rotor; giro do robô inteiro em [Projeto · Robô diferencial autônomo](/projetos/projeto-robo-diferencial/); matriz feita com a velocidade angular | tamanho e capítulo. Em pé, sem itálico, Ω é ohm |
| $\ell$ | comprimento; custo de um passo no controle ótimo | m, ou o que se soma para minimizar |
| $\theta$ | ângulo; parâmetros de uma rede ou de um modelo a identificar | se tem gradiente em relação a ele, são parâmetros |
| $k$ | mola; índice da amostra; coeficiente de empuxo | índice quando subscrito |
| $k_t$ | constante de torque. Uma mola de torção é escrita por extenso ou com outro índice | N·m/A contra N·m/rad |
| $h$ | passo de tempo; altura do terreno ou do centro de massa; função de medição | s, m, ou função de $\mathbf x$ |
| $g$ | gravidade; função de vínculo ou de guarda | $g(\mathbf q)=0$ é vínculo |
| $p$ | posição; quantidade de movimento; polo; probabilidade; taxa de rolagem em voo | unidade |
| $r$ | raio; recompensa; resíduo; taxa de guinada em voo | capítulo |
| $q$ | ângulos das juntas; quatérnio; taxa de arfagem; pressão dinâmica | quatérnio tem quatro componentes e módulo 1 |
| $v$ | velocidade; ruído de medição; autovetor | tamanho |
| $D$ | arrasto; transmissão direta do modelo linear; eixo "para baixo" em NED | capítulo |
| $E$ | energia; erro; esperança, quando seguida de colchetes | $E[\cdot]$ é sempre esperança |
| $H$ | Hessiana; matriz de medição; hamiltoniano; às vezes matriz de massa | Kalman: medição. Otimização: Hessiana |
| $I$ | inércia; matriz identidade | a identidade não tem unidade |
| $J$ | Jacobiano; inércia, de um rotor, uma roda, uma barra ou um corpo inteiro; custo | matriz que multiplica $\dot{\mathbf q}$, kg·m², ou o que se minimiza |
| $K$ | ganho do LQR; ganho do Kalman | um leva estado a comando; o outro leva erro de medição a correção do estado |
| $L$ | comprimento; lagrangiano; indutância; ganho do observador; sustentação | capítulo |
| $M$ | massa da base; matriz de massa; momento aerodinâmico | tamanho |
| $N$ | reação normal; relação de redução; projetor no núcleo; horizonte do MPC; número de amostras | tamanho e capítulo |
| $P$ | covariância do estado; matriz de custo do LQR; potência | Kalman ou LQR |
| $Q$ | peso do estado no LQR; covariância do ruído do processo; valor da ação; matriz ortogonal em QR | veja a próxima tabela |
| $R$ | rotação; peso do comando; covariância da medição; resistência; raio da curva; raio da roda em alguns projetos e em [Contato, pneus e terramecânica](/aprofundamentos/terramecanica/); recompensa | os dois raios vêm em m: o da roda tem centímetros, o da curva costuma ter metros. Para peso e covariância, veja a próxima tabela |
| $T$ | energia cinética; período; empuxo; transformação homogênea; temperatura de softmax | o sobrescrito $^T$ é transposta |
| $V$ | tensão; valor do estado; função de Lyapunov; velocidade do ar | unidade |
| $W$ | trabalho; pesos de uma rede; matriz de alocação | capítulo |

### LQR e Kalman lado a lado

São problemas gêmeos, e por isso ganharam letras gêmeas:

| | [LQR](/controle/lqr/) | [Kalman](/estimacao/kalman/) |
|---|---|---|
| $Q$ | quanto incomoda o estado sair do lugar | quanto o modelo erra a cada passo |
| $R$ | quanto custa o comando | quanto a medição erra |
| $P$ | custo futuro acumulado | incerteza atual |
| $K$ | comando por unidade de erro de estado | correção por unidade de surpresa na medição |

Se os dois aparecem no mesmo capítulo, o texto usa índices ou diz de qual está falando.

## Eixos e ângulos

Para robôs no chão, braços e quadricópteros: **$x$ para a frente, $y$ para a esquerda, $z$ para cima**. Vale $x\times y=z$, a regra da mão direita. Ângulo positivo é anti-horário visto da ponta do eixo. Com isso, $\psi>0$ vira para a esquerda, e $\theta>0$ em torno de $y$ inclina para a frente.

:::caution

**Aviões usam outra convenção, chamada NED:** $x$ para a frente, $y$ para a **direita**, $z$ para **baixo**. Subir diminui $z$, e pitch positivo levanta o nariz. Antes de levar uma equação de um lado para o outro, converta os eixos.

:::

O zero de um ângulo depende do problema. Olhe o desenho do capítulo antes de copiar uma equação:

| Sistema | Zero do ângulo |
|---|---|
| Braço de dois elos | horizontal; o segundo ângulo é medido a partir do prolongamento do primeiro elo |
| Pêndulo e dupla haste | vertical, para baixo |
| Robô que se equilibra | vertical, para cima |
| Perna suspensa | vertical, para baixo |
| Rumo no plano | eixo $x$ do mapa |

Trocar o zero de "para baixo" por "para cima" troca $\operatorname{sen}\theta$ por $-\operatorname{sen}\theta$. É a diferença entre um pêndulo que volta e um que cai.

### Rotações

A matriz $R$ leva do **corpo para o mundo**: $\mathbf p_{\rm mundo}=R\,\mathbf p_{\rm corpo}$. Para voltar, use $R^T$.

Um quatérnio aqui é (vetor, escalar), ou $(x,y,z,w)$, como no SciPy. O MuJoCo guarda o escalar primeiro. O mesmo giro de 90° em torno de $z$ nos dois:

```python
import numpy as np
from scipy.spatial.transform import Rotation

giro = Rotation.from_euler("z", 90, degrees=True)
x, y, z, w = giro.as_quat()
print("SciPy  (x, y, z, w):", np.round([x, y, z, w], 4))
print("MuJoCo (w, x, y, z):", np.round([w, x, y, z], 4))
```

```text
SciPy  (x, y, z, w): [0.     0.     0.7071 0.7071]
MuJoCo (w, x, y, z): [0.7071 0.     0.     0.7071]
```

Trocar a ordem não dá erro. Dá um robô de lado. A história completa está em [Quatérnios](/bracos/quaternios/).

### Quem empurra quem

$F$, sem outro aviso, é a força que **o mundo faz sobre o robô**. Ela causa nas juntas o torque $J^TF$, e para segurar parado o motor aplica $-J^TF$. Outros livros chamam de $F$ a força da ponta sobre o mundo, e a fórmula do motor fica $+J^TF$. As duas estão certas; misturá-las, não. Veja [Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/).

## Unidades que mais enganam

| De | Para | Conta |
|---|---|---|
| graus | rad | multiplique por $\pi/180$ |
| rpm | rad/s | multiplique por $2\pi/60\approx0{,}1047$ |
| Hz | rad/s | multiplique por $2\pi$ |
| km/h | m/s | divida por 3,6 |
| kgf | N | multiplique por 9,81 (o valor exato por definição é 9,80665) |
| kgf·cm, comum em servos | N·m | multiplique por 0,0981 |
| g·cm² | kg·m² | multiplique por $10^{-7}$ |
| mAh | C (coulomb) | multiplique por 3,6 |

Algumas igualdades que ajudam a conferir: N = kg·m/s²; J = N·m; W = J/s = V·A. O radiano não tem dimensão e some das contas, por isso torque e energia têm as mesmas unidades sem serem a mesma coisa.

## O alfabeto grego, para ler em voz alta

| Letra | Nome | Letra | Nome | Letra | Nome |
|---|---|---|---|---|---|
| $\alpha$ | alfa | $\eta$ | eta | $\rho$ | rô |
| $\beta$ | beta | $\theta$ | teta | $\sigma$, $\Sigma$ | sigma |
| $\gamma$, $\Gamma$ | gama | $\lambda$, $\Lambda$ | lambda | $\tau$ | tau |
| $\delta$, $\Delta$ | delta | $\mu$ | mi | $\varphi$, $\Phi$ | fi |
| $\varepsilon$ | épsilon | $\nu$ | ni | $\psi$, $\Psi$ | psi |
| $\zeta$ | zeta | $\xi$ | csi | $\omega$, $\Omega$ | ômega |
| $\kappa$ | capa | $\pi$, $\Pi$ | pi | $\chi$ | qui |

Em código, escreva o nome: `theta`, `omega`, `tau_motor`. Melhor ainda com a unidade junto, como em `omega_rad_s`.

**Próximo:** [Glossário: as siglas e as palavras](/apendices/glossario/)
