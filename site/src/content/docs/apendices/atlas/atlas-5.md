---
title: "Atlas 3D · 5 · Álgebra e cálculo"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [01 Matematica · 00:00](/midia/hd-01-matematica.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Um vetor, duas bases

O vetor branco é fixo. A base ortonormal gira. Suas duas projeções mudam, mas a norma permanece constante.

![primeira direção · segunda direção](/midia/a00.png)

$$
p=x e_1+y e_2
$$

$$
[p]_B=B^Tp\quad (B^TB=I)
$$

### 00:15 · O que uma matriz faz

Comprima a grade verticalmente. Quando k chega a zero, as colunas deixam de gerar o plano inteiro. O posto cai de dois para um.

![direção preservada · direção comprimida](/midia/a01.png)

$$
A=\mathrm{diag}(1,k)
$$

$$
\det A=k
$$

### 00:30 · Autovetores e exponencial

Cada modo decai em sua direção. Com polos −1 e −3, a componente vertical desaparece mais rápido. O ponto branco é a soma das duas.

![modo lento · modo rápido](/midia/a02.png)

$$
A v_i=\lambda_i v_i
$$

$$
x(t)=e^{At}x(0)
$$

### 00:45 · Da circunferência à elipse

A SVD separa mudança de base, escala e nova rotação. O círculo unitário vira uma elipse. Os semieixos medem os ganhos extremos.

![círculo original · imagem da transformação](/midia/a03.png)

$$
A=U\Sigma V^T
$$

$$
\sigma_1=1{,}6\quad\sigma_2=0{,}55
$$

### 01:00 · Produto e regra da cadeia

Uma haste cresce enquanto gira. A velocidade da ponta tem uma parcela radial e outra tangencial. A seta branca soma as duas.

![crescimento · rotação](/midia/a04.png)

$$
x(t)=r(t)\cos t
$$

$$
\dot x=\dot r\cos t-r\sin t
$$

### 01:15 · A curvatura local

No centro, o gradiente é zero. As duas curvas têm concavidades opostas. A Hessiana identifica uma sela, mesmo sem inclinação local.

![corte em x · corte em y](/midia/a05.png)

$$
f=x^2-y^2
$$

$$
H=\mathrm{diag}(2,-2)
$$

### 01:30 · Uma EDO com entrada constante

A solução particular sustenta 2 m/s. A solução homogênea apaga a condição inicial. Compare duas partidas sob a mesma força.

![partida em repouso · partida a 4 m/s](/midia/a06.png)

$$
\dot v+2v=4
$$

$$
v(t)=2+(v_0-2)e^{-2t}
$$

### 01:45 · Laplace e resposta ao degrau

Com estado inicial zero, um degrau de 4 gera o patamar 2. O polo do sistema é −2. O polo em zero vem da entrada.

![resposta temporal · patamar final](/midia/a07.png)

$$
G(s)=\frac{1}{s+2}
$$

$$
Y(s)=\frac{4}{s(s+2)}
$$
