---
title: "Atlas 3D · 2 · Derivadas"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [02 Derivadas 3D · 00:00](/midia/hd-02-derivadas-3d.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · A altura é uma função

O ponto representa um robô no terreno. Use metros em cada eixo. A altura depende de duas coordenadas horizontais.

![terreno · posição](/midia/c08.png)

$$
z=f(x,y)=\frac{x^2+y^2}{5}
$$

$$
f(1,0{,}5)=0{,}25
$$

### 00:15 · Corte paralelo ao eixo x

Fixe y em 0,5 m e mova apenas x. A inclinação da reta laranja mede a variação de altura por metro nessa direção.

![corte em x · tangente](/midia/c09.png)

$$
f(x,0{,}5)=\frac{x^2+0{,}25}{5}
$$

$$
f_x=\frac{2x}{5}
$$

### 00:30 · Corte paralelo ao eixo y

Agora fixe x em 1 m. A mesma superfície oferece outra inclinação quando a direção de movimento muda.

![corte em y · tangente](/midia/c10.png)

$$
f(1,y)=\frac{1+y^2}{5}
$$

$$
f_y=\frac{2y}{5}
$$

### 00:45 · O plano tangente

As duas tangentes definem um plano em (1; 0,5). O plano prevê a altura perto desse ponto. A superfície se afasta dele nas bordas.

![superfície · plano local](/midia/c11.png)

$$
dz=f_x\,dx+f_y\,dy
$$

$$
z_{lin}=0{,}25+0{,}4\Delta x+0{,}2\Delta y
$$

### 01:00 · Para onde subir mais rápido?

No plano horizontal, gire uma direção unitária. A maior taxa de subida ocorre quando ela se alinha ao gradiente.

![gradiente · direção escolhida](/midia/c12.png)

$$
\nabla f=(0{,}4,\,0{,}2)
$$

$$
D_{\mathbf{u}}f=\nabla f\cdot\mathbf{u}
$$

### 01:15 · A regra da cadeia em movimento

O robô avança em duas direções. Some as parcelas de cada eixo para obter a velocidade vertical. Ela muda de sinal no fundo.

![trajetória · velocidade](/midia/c13.png)

$$
\dot z=f_x\dot x+f_y\dot y
$$

$$
\dot x=0{,}5\quad\dot y=0{,}25
$$

### 01:30 · Erro da aproximação linear

O segmento laranja mede a diferença entre a altura verdadeira e a prevista. Dobrar a distância quadruplica o erro neste terreno.

![altura real · erro vertical](/midia/c14.png)

$$
f(P+\Delta)-f_{lin}=\frac{\Vert \Delta\Vert ^2}{5}
$$

$$
\Delta=(\Delta x,0)
$$

### 01:45 · Da inclinação à atitude

A normal à superfície dá uma referência para orientar o chassi. Compare a normal com a vertical à medida que o terreno inclina.

![vertical · normal ao solo](/midia/c15.png)

$$
\mathbf{n}=(-f_x,-f_y,1)
$$

$$
\alpha=\arctan\Vert \nabla f\Vert
$$

### Reproduza a conta

```python
import sympy as sp
import numpy as np
from IPython.display import display
t,h,x,y = sp.symbols("t h x y",real=True)
```

```python
f = (x**2+y**2)/5
P = {x:1,y:sp.Rational(1,2)}
grad = sp.Matrix([f.diff(x),f.diff(y)])
delta = sp.Matrix([x-P[x],y-P[y]])
plano = f.subs(P)+grad.subs(P).dot(delta)
erro = sp.simplify(f-plano)
display(grad,grad.subs(P),plano,erro)
assert sp.simplify(erro-delta.dot(delta)/5)==0
print('Erro para deslocamento de 0,5 m em x',erro.subs({x:1.5,y:.5}).evalf())
```
