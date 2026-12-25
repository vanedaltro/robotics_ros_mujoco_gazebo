---
title: "5.3 · Feedforward e torque calculado"
description: "Segure o braço esticado na horizontal. Seus músculos já estão fazendo força, e você nem errou nada ainda. Um controlador PD, no lugar deles, esperaria o braço cair um…"
---

Segure o braço esticado na horizontal. Seus músculos já estão fazendo força, e você nem errou nada ainda. Um controlador PD, no lugar deles, esperaria o braço cair um pouco, veria o erro e só então começaria a empurrar.

Se a gente já sabe que a gravidade vai puxar, por que esperar? Neste capítulo o programa manda a força que o modelo prevê e deixa a realimentação cuidar só da sobra.

**Antes de começar:** [PID passo a passo e anti-windup](/controle/pid/) e a inércia de rotação de [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/).

## Duas partes, dois trabalhos

```mermaid
flowchart LR
  R["trajetória pedida"] --> F["Modelo<br/>quanto isso custa?"]
  R --> E(("−"))
  M["medida"] --> E
  E --> C["PD ou PID<br/>corrige a sobra"]
  F --> S(("+"))
  C --> S
  S --> P["motor e robô"]
  P --> M
```

A parte de cima se chama **feedforward**, ou antecipação. Ela não olha o sensor: usa o que você pediu e o que você sabe da física. A parte de baixo é a realimentação de sempre. Uma trabalha com o previsível; a outra, com a surpresa.

## Primeiro o carrinho

Voltemos ao carrinho de $m = 8$ kg e atrito $b = 2$ N·s/m, com $m\dot v = u - bv$. Agora queremos que ele acelere numa rampa de velocidade: 0,5 m/s² durante 2 s, até 1 m/s, e fique lá.

Leia a equação ao contrário. Em vez de "dada a força, qual é o movimento?", pergunte "**dado o movimento, qual é a força?**":

$$
u_{ff} = m\,\dot v_r + b\,v_r
$$

À mão, no instante $t = 1$ s: $v_r = 0{,}5$ m/s e $\dot v_r = 0{,}5$ m/s², então $u_{ff} = 8 \times 0{,}5 + 2 \times 0{,}5 = 5$ N. Depois dos 2 s a aceleração pedida some, e ficam os 2 N que vencem o atrito.

Somada à realimentação:

$$
u = m\,\dot v_r + b\,v_r + K_p\,(v_r - v)
$$

Por que funciona? Substitua na equação do carrinho e chame $e = v_r - v$. Os termos $m\dot v_r$ e $b v_r$ se juntam com os do carrinho e sobra

$$
m\,\dot e = -(b + K_p)\,e
$$

Não tem mais referência nenhuma empurrando o erro. Se ele começa em zero, fica em zero; se algo o tira de lá, ele morre.

**Preveja:** com a massa e o atrito errados em 20%, a antecipação ainda ajuda, ou atrapalha?

```python
m, b, h = 8.0, 2.0, 0.01
def erro_medio(Kp, antecipa, m_estimada=8.0, b_estimado=2.0):
    v, soma, n = 0.0, 0.0, 0
    for i in range(1000):
        t = i * h
        ref  = min(0.5*t, 1.0)            # acelera a 0,5 m/s² até 1 m/s
        dref = 0.5 if t < 2 else 0.0
        u = Kp * (ref - v)
        if antecipa:
            u += m_estimada*dref + b_estimado*ref
        v += h * (u - b*v) / m
        soma += abs(ref - v); n += 1
    return 1000 * soma / n
print(f"só P                 {erro_medio(18, False):6.1f} mm/s")
print(f"só antecipação       {erro_medio(0, True):6.1f} mm/s")
print(f"P + antecipação      {erro_medio(18, True):6.1f} mm/s")
print("com a massa e o atrito estimados 20% abaixo:")
print(f"só antecipação       {erro_medio(0, True, 6.4, 1.6):6.1f} mm/s")
print(f"P + antecipação      {erro_medio(18, True, 6.4, 1.6):6.1f} mm/s")
```

```text
só P                  125.0 mm/s
só antecipação          1.0 mm/s
P + antecipação         1.0 mm/s
com a massa e o atrito estimados 20% abaixo:
só antecipação        179.1 mm/s
P + antecipação        24.2 mm/s
```

Com o modelo certo, a antecipação sozinha quase zera o erro (o 1 mm/s que resta é do passo de tempo). Com o modelo errado, sozinha ela fica pior que o P. Mas repare na última linha: a dupla com o modelo errado ainda erra cinco vezes menos que o P. Um chute razoável já paga a passagem.

## Agora o braço

Uma barra uniforme, com $M = 0{,}5$ kg e $L = 0{,}4$ m, gira presa pela ponta num plano vertical. O ângulo $q$ é medido a partir da horizontal, em radianos. O motor aplica o torque $u$, em N·m.

Três coisas entram na conta:

- a inércia da barra em torno da ponta, $J = ML^2/3 = 0{,}5 \times 0{,}16/3 = 0{,}0267$ kg·m²;
- o atrito da junta, $b = 0{,}02$ N·m·s/rad;
- o peso, aplicado no meio da barra, com torque $M g (L/2)\cos q$. Na horizontal vale $0{,}5 \times 9{,}81 \times 0{,}2 = 0{,}981$ N·m; na vertical, zero.

$$
J\,\ddot q + b\,\dot q + M g \tfrac{L}{2}\cos q = u
$$

### Só PD

Com $u = K_p e + K_d \dot e$ e $e = q_r - q$, os ganhos saem como no capítulo do PID: frequência $\omega_n = 8$ rad/s e amortecimento 1. Dá $K_p = J\omega_n^2 = 1{,}707$ N·m/rad e $K_d = 2\omega_n J - b = 0{,}407$ N·m·s/rad. (Aqui dá para derivar o erro inteiro sem medo do tranco do capítulo do PID: a referência é uma curva suave, não um degrau.)

Parado na horizontal, o PD só segura o peso se tiver erro. A conta rápida dá $e = 0{,}981/1{,}707 = 0{,}575$ rad, ou 33°. Só que, ao descer, o braço alivia o próprio peso: o torque cai com o cosseno. O equilíbrio é $1{,}707\,e = 0{,}981\cos e$, e por tentativa sai $e \approx 0{,}50$ rad, ou **29 graus**. O braço fica pendurado como quem perdeu a vontade.

### PD com compensação de gravidade

O primeiro remédio é somar o torque do peso, calculado no ângulo medido:

$$
u = K_p\,e + K_d\,\dot e + M g \tfrac{L}{2}\cos q
$$

Parado, o erro some. Em movimento ainda sobra um pouco, porque ninguém contou à malha quanto custa acelerar a barra.

### Torque calculado

O remédio completo usa o modelo inteiro. A gente escolhe a **aceleração** que gostaria de ver e calcula o torque que a produz:

$$
\begin{aligned}
a &= \ddot q_r + 2\omega_n\,\dot e + \omega_n^2\,e \\
u &= J\,a + b\,\dot q + M g \tfrac{L}{2}\cos q
\end{aligned}
$$

Ponha esse $u$ na equação do braço. O atrito cancela com o atrito, o peso com o peso, e sobra $J\ddot q = J a$, ou seja, $\ddot q = a$. Escreva $\ddot e = \ddot q_r - \ddot q$:

$$
\ddot e + 2\omega_n\,\dot e + \omega_n^2\,e = 0
$$

O braço, que era não linear por causa do cosseno, virou uma massa com mola e amortecedor bem comportada, em qualquer ângulo. Num braço de várias juntas, $J$ vira uma matriz e aparecem os termos de velocidade, mas a receita é a mesma: $u = M(q)\,a + C(q,\dot q)\,\dot q + g(q)$. De onde saem essas peças está em [Dinâmica do braço de dois elos](/bracos/dinamica-de-dois-elos/).

## Os três no mesmo teste

O braço vai e volta, 60° para cada lado, a 2 rad/s.

```python
import numpy as np
M, L, b, g, h = 0.5, 0.4, 0.02, 9.81, 0.001     # kg, m, N·m·s/rad, m/s², s
J = M*L**2/3                                    # barra girando pela ponta
wn = 8.0; Kp = J*wn**2; Kd = 2*wn*J - b         # malha com amortecimento crítico

def referencia(t):                              # vai e volta, 60° para cada lado
    A, w = np.radians(60), 2.0
    return A*np.sin(w*t), A*w*np.cos(w*t), -A*w*w*np.sin(w*t)

def ensaio(modo, M_est=M, T=10):
    J_est = M_est*L**2/3
    q, dq = 0.0, referencia(0)[1]
    erros, torques, traj = [], [], []
    for i in range(round(T/h)):
        qr, dqr, ddqr = referencia(i*h)
        e, de = qr - q, dqr - dq
        gravidade = M_est*g*(L/2)*np.cos(q)
        if modo == "PD":
            u = Kp*e + Kd*de
        elif modo == "PD+gravidade":
            u = Kp*e + Kd*de + gravidade
        else:                                   # torque calculado
            u = J_est*(ddqr + 2*wn*de + wn**2*e) + b*dq + gravidade
        ddq = (u - b*dq - M*g*(L/2)*np.cos(q)) / J
        dq += h*ddq; q += h*dq
        erros.append(np.degrees(e)); torques.append(u); traj.append(np.degrees(q))
    return np.array(erros), np.array(torques), np.array(traj)

print(f"J={J:.5f} kg·m²  Kp={Kp:.3f} N·m/rad  Kd={Kd:.3f} N·m·s/rad")
for modo in ("PD", "PD+gravidade", "torque calculado"):
    e, u, _ = ensaio(modo)
    print(f"{modo:17} erro máx {abs(e).max():6.2f}°   torque máx {abs(u).max():.2f} N·m")
e, u, _ = ensaio("torque calculado", M_est=0.4)
print(f"{'massa 20% menor':17} erro máx {abs(e).max():6.2f}°   torque máx {abs(u).max():.2f} N·m")
```

```text
J=0.02667 kg·m²  Kp=1.707 N·m/rad  Kd=0.407 N·m·s/rad
PD                erro máx  31.36°   torque máx 1.08 N·m
PD+gravidade      erro máx   3.74°   torque máx 1.03 N·m
torque calculado  erro máx   0.03°   torque máx 1.03 N·m
massa 20% menor   erro máx   7.82°   torque máx 1.02 N·m
```

![À esquerda, ângulo pedido e ângulo com cada controlador. À direita, o erro de cada um. O PD fica sempre abaixo do pedido; com gravidade o erro cai para poucos graus; com torque calculado fica perto de zero.](/midia/torque-calculado.png)

Olhe a coluna do torque: os quatro ensaios gastam praticamente o mesmo. O torque calculado não venceu por fazer mais força. Venceu por fazer força na hora certa.

Os três controladores estão aqui, na mesma barra. Comece com ela parada e depois faça o vai e volta. No fim, minta sobre a massa:

<cena-3d nome="braco-que-ja-sabe"></cena-3d>

**Agora você:** troque $\omega_n$ de 8 para 16 e preveja quanto cai o erro do PD parado contra a gravidade. A conta é a do $K_p$, que cresce com o quadrado de $\omega_n$.

## Onde isso falha

A última linha da tabela é o aviso. Com 20% de erro na massa, o torque calculado erra 7,8°, porque o cancelamento deixou de ser exato. Os remédios, em ordem de preço: medir melhor (uma balança resolve muita coisa), somar uma integral pequena com anti-windup, ou estimar os parâmetros com o robô em movimento, como em [Identificação de parâmetros](/estimacao/identificacao/).

Mais duas condições. A trajetória precisa ter aceleração definida: um degrau pediria torque infinito, então use curvas suaves ([Trajetórias suaves](/bracos/trajetorias/)). E a antecipação não fura o teto do motor: se o pedido satura, o cancelamento acaba ali.

:::caution

Compensação de gravidade com massa superestimada empurra o braço para cima sozinha. Teste com torque limitado, sem ninguém no alcance do braço, e comece com uma estimativa menor que a real.

:::

## Treino rápido

1. O carrinho de 8 kg acelera a 1 m/s² partindo do repouso. Qual a antecipação na largada?
2. A antecipação olha o sensor?
3. Barra na vertical. Quanto torque a compensação de gravidade manda?
4. O modelo está 20% errado. Melhor só antecipação ou a dupla com o P?
5. A referência é um degrau. O que o torque calculado pediria?

<details>

<summary>Respostas do treino</summary>

1. 8 × 1 + 2 × 0 = 8 N.
2. Não. Só o pedido e o modelo.
3. Zero.
4. A dupla.
5. Torque infinito, porque a aceleração não existe ali.

</details>

## Exercícios

**1.** No carrinho, calcule $u_{ff}$ em $t = 1{,}5$ s e em $t = 5$ s.

<details>

<summary>Resposta 1</summary>

Em 1,5 s: $v_r = 0{,}75$ m/s e aceleração 0,5 m/s², então $4 + 1{,}5 = 5{,}5$ N. Em 5 s: velocidade constante de 1 m/s, então 2 N.

</details>

**2.** O braço fica parado a 60° acima da horizontal. Que torque a compensação de gravidade manda? E que erro teria o PD sozinho?

<details>

<summary>Resposta 2</summary>

$0{,}981 \times \cos 60° = 0{,}49$ N·m. O PD sozinho pararia onde $1{,}707\,e = 0{,}981\cos q$, com $q = 60° - e$. Resolvendo por tentativa, $e \approx 0{,}49$ rad, ou uns 28°. Se você usou $\cos 60°$ dos dois lados, achou 16°. Repare que cair aumenta o torque do peso, e por isso a conta certa dá mais.

</details>

**3.** Você segura uma ferramenta de 0,2 kg na ponta da barra e não conta ao programa. Qual torque extra aparece na horizontal? Que erro parado isso deixa no torque calculado?

<details>

<summary>Resposta 3</summary>

Torque extra: $0{,}2 \times 9{,}81 \times 0{,}4 = 0{,}785$ N·m. Parado, a correção vale $J\omega_n^2 e = 1{,}707\,e$, então $e = 0{,}46$ rad, perto de 26°. (Conta feita com o braço ainda perto da horizontal.) Carga desconhecida derruba o método; avisar o programa quando a garra pega algo é metade da solução.

</details>

**4.** Por que a compensação usa o ângulo medido $q$ e o feedforward do carrinho usa a velocidade pedida $v_r$?

<details>

<summary>Resposta 4</summary>

O torque do peso depende de onde o braço **está**, e só o valor medido cancela o termo exatamente. No carrinho, usar $v_r$ deixa o atrito real no polinômio do erro, aí ele ajuda a amortecer. Também dá para usar $q_r$ na gravidade: a conta fica livre do ruído do sensor e pode ser feita antes, mas o cancelamento deixa de ser exato quando há erro.

</details>

**Próximo:** [5.4 · Seguir uma curva](/controle/seguir-uma-curva/)
