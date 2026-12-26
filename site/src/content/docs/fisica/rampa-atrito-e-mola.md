---
title: "2.2 · Rampa, atrito e mola"
description: "Uma caixa está na carroceria inclinada de um robô. A gravidade puxa a caixa ladeira abaixo e, mesmo assim, ela fica lá, paradinha. Você inclina mais um pouco, e nada.…"
---

Uma caixa está na carroceria inclinada de um robô. A gravidade puxa a caixa ladeira abaixo e, mesmo assim, ela fica lá, paradinha. Você inclina mais um pouco, e nada. Mais um grau, e ela despenca de uma vez.

Quem segurava? E por que desistiu tão de repente?

Para responder, precisamos de três forças que aparecem em todo robô: o peso repartido em uma rampa, o atrito e a mola.

**Antes de começar:** [Massa, força e as leis de Newton](/fisica/leis-de-newton/) e [Triângulos, ângulos e o círculo](/matematica/triangulos-e-angulos/).

## A rampa reparte o peso em dois

O peso aponta sempre para o centro da Terra, não importa a rampa. Mas o bloco só consegue se mover *ao longo* dela. Então vale a pena girar os eixos: um ao longo da rampa, positivo para baixo, e outro perpendicular a ela.

![Bloco na rampa com o peso decomposto em mg sen α ao longo da rampa e mg cos α contra ela](/midia/peso-na-rampa.png)

A seta laranja é o peso inteiro, $mg$. As setas azul e rosa são as duas partes dele. Elas não são forças novas: juntas, *são* o peso.

### Por que o ângulo do triângulo é o mesmo da rampa?

Essa é a passagem que os livros pulam. Comece com a rampa deitada, $\alpha=0$. A direção perpendicular ao piso é a vertical, a mesma do peso, e o ângulo entre as duas é zero. Agora levante a rampa de 30°. A perpendicular gira junto, 30°. O peso não gira. Logo, o ângulo entre o peso e a perpendicular virou 30°. Sempre igual ao da rampa.

No triângulo da figura, o peso é a hipotenusa. O lado encostado no ângulo α é o que aperta a rampa, e fica com o cosseno. O lado oposto é o que desce a rampa, e fica com o seno:

$$
F_{\rm descida}=mg\operatorname{sen}\alpha,\qquad F_{\rm aperto}=mg\cos\alpha.
$$

Na dúvida entre seno e cosseno, teste o piso plano. Com $\alpha=0$ nada puxa para o lado, então a descida tem de dar zero, e $\operatorname{sen}0=0$. Confere.

### A segunda lei, eixo por eixo

Perpendicular à rampa, o bloco não afunda nem voa. A aceleração é zero:

$$
N-mg\cos\alpha=0\quad\Rightarrow\quad N=mg\cos\alpha.
$$

Ao longo da rampa, sem atrito, sobra só a parte da descida. Chamando de $s$ a posição medida rampa abaixo:

$$
m\ddot s=mg\operatorname{sen}\alpha\quad\Rightarrow\quad \ddot s=g\operatorname{sen}\alpha.
$$

A massa cancelou. Bloco leve e bloco pesado descem iguais, porque o pesado é puxado com mais força mas também é mais teimoso.

**Na mão.** Para 1 kg a 30°: peso 9,81 N, descida $9{,}81\times0{,}5=4{,}905$ N, normal $9{,}81\times0{,}866=8{,}496$ N e aceleração 4,905 m/s². A 90° a conta dá 9,81 m/s²: a rampa virou um precipício, e o bloco cai livre.

![Quadro do filme com um bloco na rampa, peso em laranja e normal em verde](/midia/b05.png)

O quadro mostra as duas forças reais, peso e normal. A seta branca curta é o que sobra delas, apontando rampa abaixo. O θ da imagem é o nosso α, e a numeração gravada é de uma edição anterior. [Ver o trecho em 01:36 do filme](/midia/robotica-manim.mp4).

## Atrito: a força que copia o pedido até cansar

Empurre uma geladeira com o dedo. Ela não anda, então a resultante é zero. O chão devolveu exatamente a força do seu dedo. Empurre com a mão: o chão devolve mais. O **atrito estático** não tem um valor fixo. Ele vale o que for preciso para nada escorregar, até um máximo:

$$
|F_{\rm atrito}|\leq \mu_s N.
$$

$\mu_s$ (letra grega mi) é o **coeficiente de atrito estático**, um número sem unidade que depende do par de materiais. $N$ é a normal: quanto mais apertado, mais agarra.

Passou do máximo, escorrega. Aí vale o **atrito cinético**, $F=\mu_k N$, contrário ao deslizamento e em geral um pouco menor que o máximo estático.

![Gráfico: a força de atrito cresce junto com o pedido até o limite de 5 N e então cai para 3,5 N](/midia/atrito-pedido-e-limite.png)

Na figura, com limite de 5 N, um pedido de 3 N recebe 3 N de atrito. Aos 5 N o contato cede e o atrito cai. É por isso que a caixa despenca "de uma vez": na hora em que solta, ainda perde parte do que a segurava.

:::caution

O erro campeão é escrever "atrito = μN" para um corpo parado. Isso é o **limite**, não o valor. Um bloco parado em piso plano, sem ninguém empurrando, tem atrito zero.

:::

### Em que ângulo a caixa escorrega?

A caixa fica parada enquanto o pedido couber no limite:

$$
mg\operatorname{sen}\alpha\leq\mu_s\,mg\cos\alpha.
$$

Divida os dois lados por $mg\cos\alpha$, que é positivo. Como seno dividido por cosseno é a tangente:

$$
\tan\alpha\leq\mu_s.
$$

A massa sumiu de novo. Com $\mu_s=0{,}5$, o ângulo limite é $\arctan 0{,}5=26{,}565°$. A 25°, a tangente é 0,466 e a caixa fica. A 30° é 0,577 e ela vai embora.

Suba a inclinação devagar e ache o ponto em que a caixa desiste.

<cena-3d nome="rampa-e-atrito"></cena-3d>

![Demanda em verde cruzando o limite estático em laranja perto de 26,6 graus](/midia/b06.png)

A curva verde é o pedido, $\operatorname{sen}\alpha$, e a laranja é o limite, $0{,}5\cos\alpha$. Antes do cruzamento, o atrito dá conta. (A numeração na imagem é de uma edição anterior.) [Ver o trecho em 02:00 do filme](/midia/robotica-manim.mp4).

Isso vira um truque de bancada: para medir o μ de um pneu, trave a roda, incline a tábua até escorregar e tire a tangente do ângulo.

```python
from math import cos, degrees, atan, radians, sin

massa = 1.0       # kg
g = 9.81          # m/s²
mu_estatico = 0.5

print("ângulo  pedido  limite  situação")
for angulo in [0, 15, 25, 30, 45]:
    alfa = radians(angulo)
    pedido = massa * g * sin(alfa)
    limite = mu_estatico * massa * g * cos(alfa)
    situacao = "parado" if pedido <= limite else "desliza"
    print(f"{angulo:4d}°   {pedido:5.2f} N {limite:5.2f} N  {situacao}")

print(f"ângulo limite: {degrees(atan(mu_estatico)):.3f}°")
```

```
ângulo  pedido  limite  situação
   0°    0.00 N  4.91 N  parado
  15°    2.54 N  4.74 N  parado
  25°    4.15 N  4.45 N  parado
  30°    4.90 N  4.25 N  desliza
  45°    6.94 N  3.47 N  desliza
ângulo limite: 26.565°
```

**Experimento.** Mude a massa para 100 kg e preveja quais linhas trocam de situação. Depois troque μ para 0,8.

<details>

<summary>O que aconteceu aqui</summary>

Com 100 kg, nenhuma linha troca. O peso que puxa e o atrito que segura crescem juntos, e a massa some da conta.

Com μ = 0,8, só a rampa de 45° desliza. O limite é $\arctan0{,}8=38{,}7°$.

</details>

### O pneu aguenta o comando?

A mesma conta limita a tração de um robô. O controlador pede uma força; o chão entrega até μN e nem um newton a mais.

```python
def tracao(pedido, normal, mu):
    """Força que o chão consegue entregar, em newtons."""
    limite = mu * max(normal, 0.0)
    return max(-limite, min(pedido, limite))

print(tracao(3, 10, 0.6))
print(tracao(-12, 10, 0.6))
print(tracao(-12, 0, 0.6))
```

```
3
-6.0
-0.0
```

Pedir 3 N passa inteiro. Pedir 12 N para trás vira 6 N. Com a roda no ar, a normal é zero e a tração também (o Python escreve `-0.0`, mas é zero mesmo). Se o seu simulador acelera um robô que está voando, falta esse limite.

Esse recorte diz quanto o chão entrega. Ele não diz a que velocidade a roda patina. Essa parte vem em [Rolamento: da roda ao chão](/fisica/rolamento/) e em [Pneus e dinâmica lateral](/robos-moveis/pneus/).

## Nem toda resistência é atrito seco

Quatro coisas freiam um robô, cada uma com sua regra. Misturar é pedir para contar a mesma perda duas vezes.

| Resistência | Como se comporta | Parado vale |
| --- | --- | --- |
| Atrito seco no contato | até $\mu_s N$ parado, $\mu_k N$ deslizando | o que for pedido |
| Atrito viscoso (graxa, amortecedor) | $-b\,v$, cresce com a velocidade | zero |
| Resistência ao rolamento | quase constante; vem do pneu amassando | até o seu limite |
| Arrasto do ar | cresce com $v^2$ | zero |

O $b$ do atrito viscoso é o **amortecimento**, em N·s/m. Com $b=2$ N·s/m e 3 m/s, a força é de 6 N para trás. O sinal menos diz que ela sempre briga com a velocidade.

## Mola: quanto mais estica, mais reclama

Puxe uma mola 1 cm e ela puxa de volta. Puxe 2 cm e ela puxa o dobro. É a **lei de Hooke**:

$$
F_{\rm mola}=-k\,x.
$$

$x$ é o quanto a mola saiu do comprimento natural, em metros. $k$ é a **rigidez**, em N/m: quantos newtons para esticar um metro. O sinal menos conta a história toda. Se você puxa para a direita ($x>0$), ela puxa para a esquerda. Se comprime, ela empurra. A mola sempre quer voltar.

**Na mão.** Pendure 2 kg em uma mola de 500 N/m. Em repouso, a mola segura o peso inteiro:

$$
kx=mg\quad\Rightarrow\quad x=\frac{19{,}62}{500}=0{,}0392\ \text{m}.
$$

Desceu 3,9 cm. É o quanto a suspensão "senta" só com o peso do robô.

Duas molas **lado a lado** dividem a carga e ficam mais duras: $k=k_1+k_2$. Duas **em fila** sentem a mesma força e somam os esticamentos, então ficam mais moles: $1/k=1/k_1+1/k_2$.

**Na mão.** Duas molas de 100 N/m. Lado a lado, 200 N/m. Em fila, $1/k=1/100+1/100=2/100$, ou seja, 50 N/m. Confira a segunda com 10 N: cada mola estica 10 cm, o conjunto estica 20 cm, e $10/0{,}2=50$.

Junte massa, mola e um amortecedor $-bv$ e você tem uma suspensão. O movimento dela está em [Equações diferenciais do movimento](/fisica/equacoes-diferenciais/).

## Surpresa: a perna do robô também é mola

O robô apoia em uma perna e o encoder jura que nada mexeu. Só que a ponta desceu 4 mm. Quem mexeu foi o metal.

### Puxando uma barra

Pegue uma barra de comprimento $L$ e seção de área $A$, puxada por uma força $F$. Três definições:

* **tensão** é força por área, $\sigma=F/A$, em pascals (N/m²);
* **deformação** é quanto esticou em relação ao tamanho, $\varepsilon=\Delta L/L$, sem unidade;
* **módulo de Young** $E$ é a rigidez do *material*: $\sigma=E\varepsilon$. No alumínio, por volta de 70 GPa, ou seja, $70\times10^9$ Pa.

Substitua as duas primeiras na terceira e isole a força:

$$
\frac FA=E\,\frac{\Delta L}{L}\quad\Rightarrow\quad F=\underbrace{\frac{EA}{L}}_{k}\,\Delta L.
$$

Olha a lei de Hooke aí. A rigidez da *peça* depende do material e da forma. Dobrou o comprimento, metade da rigidez.

**Na mão.** Uma tira de alumínio de 20 cm, com seção de 20 mm × 3 mm. A área é $6\times10^{-5}$ m², então $k=70\times10^9\times6\times10^{-5}/0{,}2=2{,}1\times10^7$ N/m. Puxe com 5 N e ela estica 0,24 *milésimo* de milímetro. Guarde essa tira: daqui a pouco a gente vai entortá-la com os mesmos 5 N.

### Entortando uma viga

Este pedaço usa [Integrais](/matematica/integrais/) duas vezes seguidas. Na primeira leitura, pule para o **Na mão** no fim da seção: basta saber que a ponta desce $FL^3/(3EI)$.

Puxar é difícil; entortar é muito mais fácil. Prenda uma régua na mesa e empurre a ponta livre com força $F$. A uma distância $x$ da parte presa, a força da ponta tem uma alavanca $L-x$, e por isso o esforço de flexão ali é $F(L-x)$. (Força vezes alavanca é torque, assunto de [Rotação, torque e centro de massa](/fisica/rotacao-e-torque/).) A viga responde curvando:

$$
EI\,y''(x)=F(L-x).
$$

$y$ é o quanto a viga desceu em $x$, e $y''$, a derivada segunda, mede a curvatura. $I$ aqui é o **segundo momento de área**, que diz o quanto a forma da seção resiste a dobrar. Para um retângulo de largura $b$ e altura $h$, vale $I=bh^3/12$, em m⁴. (Nesta fórmula $b$ é largura, não amortecimento.)

Integre uma vez. Na parte presa a inclinação é zero, então não sobra constante:

$$
EI\,y'(x)=F\left(Lx-\frac{x^2}{2}\right).
$$

Integre de novo, com $y(0)=0$:

$$
EI\,y(x)=F\left(\frac{Lx^2}{2}-\frac{x^3}{6}\right).
$$

Na ponta, $x=L$, e $\tfrac12-\tfrac16=\tfrac13$:

$$
y(L)=\frac{FL^3}{3EI}.
$$

O SymPy concorda:

```python
import sympy as sp

x, L, F, E, I = sp.symbols("x L F E I", positive=True)
curvatura = F * (L - x) / (E * I)
inclinacao = sp.integrate(curvatura, (x, 0, x))
deflexao = sp.integrate(inclinacao, (x, 0, L))
print(sp.simplify(deflexao))
```

```
F*L**3/(3*E*I)
```

**Na mão.** Tira de alumínio de 20 cm, seção de 20 mm × 3 mm, com 5 N na ponta. Deitada, $I=0{,}02\times0{,}003^3/12=4{,}5\times10^{-11}$ m⁴ e a ponta desce **4,2 mm**. Em pé, com os 3 mm na largura e os 20 mm na altura, $I=2\times10^{-9}$ m⁴ e ela desce **0,095 mm**. Mesma peça, mesmo peso, 44 vezes mais rígida. Antes de imprimir um suporte mais grosso, tente girá-lo.

## Onde isso falha

O coeficiente μ não é uma constante da natureza. Muda com poeira, umidade, temperatura e borracha gasta, então use folga. Hooke só vale até certo ponto: estique demais e a mola não volta. E a conta da viga supõe que ela dobra pouco. Uma haste fina *comprimida* pode fazer pior: ceder de lado de repente, a **flambagem**.

## Treino rápido

Use $g=9{,}81$ m/s².

1. A força que puxa 2 kg rampa abaixo, a 30°
2. O ângulo em que uma caixa começa a escorregar com $\mu_s=0{,}4$
3. Uma caixa parada em piso plano, com $\mu_s=0{,}5$ e normal de 10 N. Ninguém empurra. Quanto vale o atrito?
4. A força de uma mola de 200 N/m comprimida 3 cm
5. A rigidez de duas molas de 300 N/m em fila

<details>
<summary>Respostas do treino</summary>

1. $2\times9{,}81\times0{,}5=9{,}81$ N
2. $\arctan0{,}4\approx21{,}8°$
3. Zero. Os 5 N são o limite, não o valor
4. $200\times0{,}03=6$ N, empurrando de volta
5. 150 N/m: em fila, fica mais mole

</details>

## Exercícios

**1.** Um robô de 3 kg desce uma rampa de 20° sem atrito. Ache a normal e a aceleração.

**2.** Uma caixa de 2 kg está parada em piso plano, com $\mu_s=0{,}6$ e $\mu_k=0{,}4$. Você empurra com 5 N, depois com 15 N. Quanto vale o atrito em cada caso e qual é a aceleração?

**3.** Que μ mínimo permite a um robô ficar parado, freado, em uma rampa de 15°?

**4.** Quatro molas iguais, lado a lado, sustentam um robô de 8 kg e cedem 1 cm. Qual é a rigidez de cada uma?

**5.** Na viga, o que acontece com a descida da ponta se você dobrar o comprimento? E se dobrar a altura da seção?

<details>

<summary>Resposta 1</summary>

$N=3\times9{,}81\times\cos20°=27{,}66$ N. $a=9{,}81\times\operatorname{sen}20°=3{,}36$ m/s². A massa só importou na normal.

</details>

<details>

<summary>Resposta 2</summary>

O limite estático é $0{,}6\times19{,}62=11{,}77$ N. Com 5 N, a caixa fica: atrito de 5 N e aceleração zero. Com 15 N, passa do limite e desliza: o atrito cai para $0{,}4\times19{,}62=7{,}85$ N e $a=(15-7{,}85)/2=3{,}58$ m/s².

</details>

<details>

<summary>Resposta 3</summary>

$\mu_s\geq\tan15°=0{,}268$. Isso vale para qualquer massa, supondo que todas as rodas estejam freadas.

</details>

<details>

<summary>Resposta 4</summary>

O peso é 78,48 N. A rigidez total é $78{,}48/0{,}01=7848$ N/m. Lado a lado as rigidezes somam, então cada mola tem 1962 N/m.

</details>

<details>

<summary>Resposta 5</summary>

O comprimento aparece ao cubo: dobrar multiplica a descida por 8. A altura também está ao cubo, só que embaixo, dentro de $I$: dobrar divide a descida por 8.

</details>

**Próximo:** [2.3 · Trabalho, energia e impulso](/fisica/energia-e-impulso/)
