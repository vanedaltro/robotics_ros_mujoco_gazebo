---
title: "2.5 · Rolamento: da roda ao chão"
description: "Um robô passa por você a 1 m/s. Neste exato instante, um pedaço da roda dele está parado. Parado mesmo, zero metros por segundo, enquanto o resto do robô vai embora."
---

Um robô passa por você a 1 m/s. Neste exato instante, um pedaço da roda dele está parado. Parado mesmo, zero metros por segundo, enquanto o resto do robô vai embora.

Parece pegadinha, mas é o segredo da roda. E explica por que um motor girando nem sempre vira um robô andando.

**Antes de começar:** [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/) e [Rampa, atrito e mola](/fisica/rampa-atrito-e-mola/).

## Desenrole a roda

Pinte uma marca na borda de uma roda de raio $r$ e faça-a dar uma volta sem escorregar. A borda inteira encosta no chão, como fita desenrolando. O avanço é o comprimento da borda, $2\pi r$. Para um giro qualquer $\theta$ em radianos:

$$
s=r\theta.
$$

Derive uma vez e outra:

$$
v=r\omega,\qquad a=r\dot\omega.
$$

Aqui $v$ e $a$ são a velocidade e a aceleração do *centro* da roda. Essas três igualdades são a **condição de rolamento sem deslizar**. Elas não são uma lei da natureza. São um acordo entre a roda e o chão, e o atrito é o fiador.

**Na mão.** Roda de 10 cm de raio a 10 rad/s: o robô anda a $0{,}1\times10=1$ m/s. Uma volta avança 0,628 m.

## Quem está parado?

Cada ponto da roda faz duas coisas ao mesmo tempo: vai para a frente com o centro e gira em volta dele. Some as duas velocidades.

![Três rodas: translação, giro e a soma das duas, com o ponto de contato parado e o topo a 2v](/midia/rolamento-soma.png)

Na translação, todo ponto anda a $v$ para a frente. No giro, a borda anda a $r\omega$, sempre tangente. Então:

* no **topo**, as duas apontam para a frente: $v+r\omega=2v$;
* no **chão**, elas se opõem: $v-r\omega=0$.

O ponto de contato está parado. Um instante depois ele já subiu, e outro ponto tomou o lugar.

```python
import numpy as np

raio = 0.1         # m
omega = 10.0       # rad/s, avançando para +x
centro_v = raio * omega

for nome, angulo in [("chão", -90), ("frente", 0), ("topo", 90), ("trás", 180)]:
    a = np.radians(angulo)
    # giro horário: a borda anda na direção (sen, -cos)
    giro = raio * omega * np.array([np.sin(a), -np.cos(a)])
    total = giro + np.array([centro_v, 0.0])
    print(f"{nome:6s} vx = {total[0]:+.2f}  vz = {total[1]:+.2f}  rapidez = {np.linalg.norm(total):.2f} m/s")
```

```
chão   vx = +0.00  vz = -0.00  rapidez = 0.00 m/s
frente vx = +1.00  vz = -1.00  rapidez = 1.41 m/s
topo   vx = +2.00  vz = -0.00  rapidez = 2.00 m/s
trás   vx = +1.00  vz = +1.00  rapidez = 1.41 m/s
```

Se você seguir a marca pintada ao longo do tempo, ela desenha uma curva com nome de flor: a **cicloide**. Nos bicos, encostada no chão, a marca para.

Olhe para o ponto de contato. Depois mude a rapidez do centro e quebre o acordo com o chão.

<cena-3d nome="cicloide"></cena-3d>

![Roda rolando e o arco de cicloide deixado por um ponto da borda](/midia/b11.png)

No quadro, a curva laranja é o rastro do ponto da borda. A numeração na imagem é de uma edição anterior. [Ver a cicloide se formar, em 04:00 do filme](/midia/robotica-manim.mp4).

Consequência que vai reaparecer o livro inteiro: como o ponto de contato está parado, o atrito que segura a roda é o **estático**. E, como potência é força vezes velocidade, com velocidade zero esse atrito **não gasta energia**. Ele só troca de bolso: tira do avanço e põe no giro, ou o contrário.

## Roda solta na rampa: por que ela perde do bloco?

Um bloco sem atrito desce uma rampa com $a=g\operatorname{sen}\alpha$. Uma roda na mesma rampa desce mais devagar, mesmo sem perder energia. Por quê? Porque parte do esforço da gravidade vai para o giro.

Vamos à conta. Descida positiva, massa $m$, inércia $I$, raio $r$. O atrito, de tamanho $f$, aponta *para cima* da rampa: é ele que impede a borda de escorregar e faz a roda girar.

**Translação:** as forças ao longo da rampa.

$$
ma=mg\operatorname{sen}\alpha-f
$$

**Giro:** em torno do centro, o peso e a normal não têm braço. Só o atrito tem, e o braço é $r$.

$$
I\dot\omega=f\,r
$$

**Rolamento:** $a=r\dot\omega$, ou $\dot\omega=a/r$.

**Com números primeiro.** Disco de 1 kg a 30°. A gravidade puxa 4,905 N rampa abaixo. No disco, $I=\tfrac12mr^2$, e as duas últimas equações juntas dizem que o atrito vale metade de $ma$, ou $f=0{,}5\,a$. A primeira vira $a=4{,}905-0{,}5\,a$. Junte: $1{,}5\,a=4{,}905$ e $a=3{,}27$ m/s². O bloco faria 4,905. Agora com letras, para valer para qualquer roda.

Três equações, três incógnitas ($a$, $f$ e $\dot\omega$). Ponha a terceira na segunda e isole o atrito:

$$
I\,\frac ar=fr\quad\Rightarrow\quad f=\frac{I}{r^2}\,a.
$$

Leve isso para a primeira:

$$
ma=mg\operatorname{sen}\alpha-\frac{I}{r^2}a\quad\Rightarrow\quad\left(m+\frac{I}{r^2}\right)a=mg\operatorname{sen}\alpha.
$$

Olhe o parêntese. A roda se comporta como um bloco com massa extra de $I/r^2$. É o preço do giro, cobrado em quilos. Dividindo por ele:

$$
a=\frac{g\operatorname{sen}\alpha}{1+\dfrac{I}{mr^2}}.
$$

Para o **disco**, $I=\tfrac12mr^2$ e o denominador é 1,5. Para o **aro**, $I=mr^2$ e é 2. A 30°:

| Corpo | Aceleração | Atrito necessário (1 kg) | μ mínimo |
| --- | --- | --- | --- |
| Bloco sem atrito | 4,905 m/s² | 0 | 0 |
| Disco | 3,270 m/s² | 1,635 N | 0,192 |
| Aro | 2,4525 m/s² | 2,4525 N | 0,289 |

Massa e raio cancelam. Bolinha de gude, moeda, pneu de trator: só a *forma* da distribuição de massa conta.

<cena-3d nome="corrida-na-rampa"></cena-3d>

### O chão precisa concordar

A última coluna vem de cobrar $f\leq\mu N$, com $N=mg\cos\alpha$. Para o disco, $f=\tfrac13mg\operatorname{sen}\alpha$, logo

$$
\mu_s\geq\tfrac13\tan\alpha.
$$

Para o aro, a fração é $\tfrac12$. Se o chão não tem esse atrito, o acordo se desfaz: a roda escorrega, $v=r\omega$ deixa de valer e o atrito vira o cinético. Esta função escolhe o caso certo (usando o mesmo μ para os dois atritos, por simplicidade):

```python
from math import cos, radians, sin

def descer(massa, raio, inercia, angulo, mu):
    """Devolve aceleração do centro, atrito e se a roda desliza."""
    alfa = radians(angulo)
    g = 9.81
    beta = inercia / (massa * raio**2)
    aceleracao = g * sin(alfa) / (1 + beta)
    atrito = beta * massa * aceleracao
    limite = mu * massa * g * cos(alfa)
    if atrito <= limite:
        return aceleracao, atrito, False
    return g * sin(alfa) - limite / massa, limite, True

massa, raio = 1.0, 0.1
for nome, inercia in [("disco", massa * raio**2 / 2), ("aro", massa * raio**2)]:
    for mu in [0.5, 0.15]:
        a, f, desliza = descer(massa, raio, inercia, 30, mu)
        print(f"{nome:5s} mu={mu:.2f}  a={a:.4f} m/s²  atrito={f:.3f} N  desliza={desliza}")
```

```
disco mu=0.50  a=3.2700 m/s²  atrito=1.635 N  desliza=False
disco mu=0.15  a=3.6306 m/s²  atrito=1.274 N  desliza=True
aro   mu=0.50  a=2.4525 m/s²  atrito=2.452 N  desliza=False
aro   mu=0.15  a=3.6306 m/s²  atrito=1.274 N  desliza=True
```

No piso liso, os dois descem empatados. Quem escorrega não paga o giro inteiro, então disco e aro viram blocos com o mesmo atrito.

A conta: escorregando, o atrito vale $\mu mg\cos\alpha$ para os dois, e $a=g\operatorname{sen}\alpha-\mu g\cos\alpha=4{,}905-1{,}274=3{,}631$ m/s². A inércia nem aparece.

**Experimento.** Procure, por tentativa, o μ em que o disco troca de regime. Compare com $\tan30°/3$.

<details>

<summary>O que aconteceu aqui</summary>

A troca acontece entre 0,192, que ainda desliza, e 0,193, que já rola. A conta dá $\tan30°/3=0{,}1925$.

</details>

### E o simulador, concorda?

Em vez de desenhar uma rampa no MuJoCo, inclinamos a gravidade 30°. Para a roda dá no mesmo, e o chão continua plano.

```python
import mujoco
import numpy as np

xml = """
<mujoco>
  <option timestep="0.0005" gravity="4.905 0 -8.4957"/>
  <worldbody>
    <geom type="plane" size="20 2 .1" friction="0.8 0 0"/>
    <body pos="0 0 .1">
      <freejoint/>
      <geom type="cylinder" size=".1 .02" euler="90 0 0" mass="1" friction="0.8 0 0"/>
    </body>
  </worldbody>
</mujoco>
"""
modelo = mujoco.MjModel.from_xml_string(xml)
dados = mujoco.MjData(modelo)
mujoco.mj_step(modelo, dados, nstep=2000)
v = dados.qvel[0]
omega = dados.qvel[4]
print(f"t = {dados.time:.2f} s, v = {v:.3f} m/s, r·omega = {0.1 * omega:.3f} m/s")
print("previsto pela fórmula:", round(9.81 * np.sin(np.pi / 6) / 1.5, 3), "m/s")
```

```
t = 1.00 s, v = 3.269 m/s, r·omega = 3.270 m/s
previsto pela fórmula: 3.27 m/s
```

Bate até a terceira casa. A diferença de 1 mm/s vem do contato do simulador, que é ligeiramente macio e deixa a roda escorregar um pouquinho.

## A mesma história pela energia

A altura perdida vira velocidade *e* giro:

$$
mgh=\tfrac12mv^2+\tfrac12I\omega^2.
$$

Troque $\omega$ por $v/r$ e ponha $v^2$ em evidência:

$$
mgh=\tfrac12\left(m+\frac{I}{r^2}\right)v^2\quad\Rightarrow\quad v=\sqrt{\frac{2gh}{1+I/(mr^2)}}.
$$

A mesma massa extra, por outro caminho. No disco, dois terços da energia vão para o avanço e um terço para o giro. O atrito nem apareceu na conta, porque não gasta energia.

## E quando a roda tem motor?

Na roda solta da rampa, o atrito segurava a roda para trás. Na roda **motriz**, ele se inverte. O motor aplica um torque $\tau$, a borda empurra o chão para trás e o chão empurra o robô para a frente com uma força $F_t$, a tração:

$$
I\dot\omega=\tau-r\,F_t.
$$

Parte do torque acelera a própria roda, e o resto vira tração. Em velocidade constante ($\dot\omega=0$), a conta é direta: $F_t=\tau/r$. No arranque, a tração é um pouco menor; se a inércia da roda for desprezível, $\tau/r$ continua uma boa aproximação. Com 0,3 N·m em uma roda de 10 cm, são 3 N.

Se $\tau/r$ passar do que o chão aguenta, a roda patina. O encoder então conta voltas que não viraram caminho. É assim que um robô acredita ter chegado à cozinha estando ainda no corredor, assunto de [Odometria e o erro que se acumula](/robos-moveis/odometria/).

O modelo completo do carrinho com roda motriz é montado em [Como modelar um sistema físico](/fisica/como-modelar/).

## Onde isso falha

Pneu de verdade amassa. O contato vira uma mancha, não um ponto, e sempre há um pequeno escorregamento quando existe tração. O raio que vale em $s=r\theta$ é um pouco menor que o da régua. Em um robô, descubra o raio efetivo fazendo-o andar uns metros e dividindo a distância pelo ângulo contado no encoder.

## Treino rápido

Rodas rolando sem escorregar.

1. Raio de 5 cm, giro de 4 rad. Quanto a roda avançou?
2. O centro anda a 0,8 m/s. Qual a velocidade do topo e a do ponto de contato?
3. O giro necessário para andar a 1,5 m/s com raio de 10 cm
4. Um aro de 2 kg desce a rampa. Ele se comporta como um bloco de quantos quilos?
5. A tração de um motor de 0,2 N·m em uma roda de 4 cm de raio, em velocidade constante

<details>
<summary>Respostas do treino</summary>

1. $0{,}05\times4=0{,}2$ m
2. 1,6 m/s e zero
3. $1{,}5/0{,}1=15$ rad/s
4. 4 kg: 2 dele e 2 de $I/r^2$. O peso continua sendo o de 2 kg, por isso ele desce mais devagar
5. $0{,}2/0{,}04=5$ N

</details>

## Exercícios

**1.** Uma roda de 6 cm de diâmetro (o tamanho da do R180) gira a 120 rpm sem escorregar. Qual é a velocidade do robô? E a do ponto mais alto da roda?

**2.** Uma esfera maciça tem $I=\tfrac25mr^2$. Com que aceleração ela desce uma rampa de 20°? Que μ mínimo precisa?

**3.** Disco, aro e bloco sem atrito são soltos de uma altura de 0,5 m. Calcule a velocidade de cada um lá embaixo.

**4.** No modelo do R180, as duas rodas somam 0,02268 kg, com raio de 3 cm, e são tratadas como discos. Quanta massa extra o giro delas acrescenta ao robô de 0,316 kg?

**5.** Um robô de 4 kg, com todo o peso nas rodas motrizes e μ = 0,6, tem rodas de 5 cm de raio. Qual torque total faz as rodas patinarem partindo do repouso? Despreze a inércia delas.

<details>

<summary>Resposta 1</summary>

120 rpm são 2 voltas por segundo, ou $4\pi=12{,}57$ rad/s. Com raio de 3 cm, $v=0{,}03\times12{,}57=0{,}377$ m/s. O topo vai ao dobro: 0,754 m/s.

</details>

<details>

<summary>Resposta 2</summary>

$a=9{,}81\times\operatorname{sen}20°/1{,}4=2{,}40$ m/s². O atrito é $\frac{2/5}{7/5}=\tfrac27$ de $mg\operatorname{sen}\alpha$, então $\mu\geq\tfrac27\tan20°=0{,}104$.

</details>

<details>

<summary>Resposta 3</summary>

Bloco: $\sqrt{2\times9{,}81\times0{,}5}=3{,}13$ m/s. Disco: divida por $\sqrt{1{,}5}$, 2,56 m/s. Aro: divida por $\sqrt2$, 2,21 m/s.

</details>

<details>

<summary>Resposta 4</summary>

Para discos, $I/r^2=\tfrac12M=0{,}01134$ kg. É 3,6% da massa do robô. Pequeno, mas a inércia do rotor do motor, multiplicada pela redução ao quadrado, pode ser bem maior. Isso está no próximo capítulo.

</details>

<details>

<summary>Resposta 5</summary>

O chão dá no máximo $0{,}6\times39{,}24=23{,}5$ N. O torque limite é $23{,}5\times0{,}05=1{,}18$ N·m, somando as rodas.

</details>

**Próximo:** [2.6 · Eletricidade e motor de corrente contínua](/fisica/eletricidade-e-motor/)
