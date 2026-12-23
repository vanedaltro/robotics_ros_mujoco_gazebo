---
title: "Atlas 3D · 3 · Integrais"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [03 Integrais 3D · 00:00](/midia/hd-03-integrais-3d.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Uma carga com espessura variável

A base mede 1 m por 1 m. A altura varia de 1 a 3 m. Queremos o volume e a posição em que essa carga se equilibra.

![superfície · perfil frontal](/midia/c16.png)

$$
h(x,y)=1+x+y
$$

$$
0\leq x,y\leq1
$$

### 00:15 · Primeiro, uma fatia

Na borda y = 0, cada faixa tem altura 1 + x. A área cresce enquanto a borda laranja avança.

![perfil · área acumulada](/midia/c17.png)

$$
h(x,0)=1+x
$$

$$
A=\int_0^1(1+x)\,dx
$$

### 00:30 · Aproxime com retângulos

Usamos a altura na ponta esquerda. Cada retângulo deixa um pequeno triângulo de fora. Aumente o número de faixas.

![perfil exato · retângulos](/midia/c18.png)

$$
\Delta x=1/n
$$

$$
A_n=\sum_{i=0}^{n-1}(1+i/n)\Delta x
$$

### 00:45 · Do retângulo ao prisma

Divida agora a base nos dois eixos. Cada coluna contribui com a área da base vezes a altura do canto inferior.

![superfície · colunas](/midia/c19.png)

$$
\Delta V=h(x_i,y_j)\,\Delta x\Delta y
$$

$$
\Delta x=\Delta y=1/n
$$

### 01:00 · A soma dupla converge

Com n divisões por lado, há n ao quadrado colunas. Aumentar n aproxima o topo em degraus da rampa verdadeira.

![rampa exata · aproximação](/midia/c20.png)

$$
V_n=2-\frac{1}{n}
$$

$$
\lim_{n\to\infty}V_n=2\;\mathrm{m^3}
$$

### 01:15 · Integre uma direção por vez

Cada corte transversal tem uma área diferente. Deslize a fatia ao longo de y para ver como a área vai de 1,5 a 2,5 m².

![rampa · fatia](/midia/c21.png)

$$
A(y)=\int_0^1(1+x+y)\,dx
$$

$$
A(y)=1{,}5+y
$$

### 01:30 · Do volume para a massa

Com densidade uniforme de 3 kg/m³, cada metro cúbico acrescenta 3 kg. A carga completa tem massa de 6 kg.

![contorno · volume integrado](/midia/c22.png)

$$
V=\int_0^1(1{,}5+y)\,dy=2
$$

$$
m=\rho V\quad\rho=3\;\mathrm{kg/m^3}
$$

### 01:45 · Onde apoiar a carga?

A projeção do centro de massa está 4,17 cm além do meio em cada eixo. O deslocamento é pequeno porque a base tem 1 m de lado.

![centro da base · projeção da massa](/midia/c23.png)

$$
\bar x=\frac{\iint xh\,dx\,dy}{V}
$$

$$
\bar x=\bar y=\frac{13}{24}\;\mathrm{m}
$$

### Reproduza a conta

```python
import sympy as sp
import numpy as np
from IPython.display import display
t,h,x,y = sp.symbols("t h x y",real=True)
```

```python
altura = 1+x+y
def integral(expr):
    return sp.integrate(expr,(x,0,1),(y,0,1))
V = integral(altura)
cm = [integral(u*altura)/V for u in [x,y]]
print('Volume em m³',V,'Massa em kg',3*V,'Projeção do centro em m',cm)
assert cm==[sp.Rational(13,24)]*2
for n in [2,3,4,6,8,12,16]:
    aprox=sum(1+i/n+j/n for i in range(n) for j in range(n))/n**2
    assert np.isclose(aprox,2-1/n)
    print(n*n,'prismas',aprox,'m³')
```
