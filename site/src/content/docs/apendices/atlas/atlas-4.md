---
title: "Atlas 3D · 4 · Equações diferenciais"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [04 Equacoes Diferenciais 3D · 00:00](/midia/hd-04-equacoes-diferenciais-3d.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Uma força que restaura

A suspensão se desloca sobre um eixo. A mola reage à posição e o amortecedor à velocidade. As duas forças somadas aceleram a massa.

![posição da massa · força resultante](/midia/c24.png)

$$
F_k=-kq\qquad F_b=-b\dot q
$$

$$
m\ddot q=-kq-b\dot q
$$

### 00:15 · Escolha o estado

Use m = 2 kg, k = 10 N/m e b = 4 N·s/m. Agora o ponto no espaço registra posição, velocidade e tempo. Cada volta perde amplitude.

![trajetória de estado · estado atual](/midia/c25.png)

$$
x=(q,v)^{\mathsf{T}}
$$

$$
\dot q=v\qquad\dot v=-5q-2v
$$

### 00:30 · A equação vira matriz

Visto de cima, o eixo do tempo quase desaparece. No plano de fase, a direção local vem da multiplicação da matriz pelo estado.

![órbita · direção local](/midia/c26.png)

$$
\dot x=A x
$$

$$
A_{1,:}=(0,1)\quad A_{2,:}=(-5,-2)
$$

### 00:45 · Por que a espiral encolhe?

A parte real negativa reduz a amplitude. A parte imaginária de 2 rad/s produz uma volta a cada π segundos.

![órbita amortecida · estado](/midia/c27.png)

$$
\lambda^2+2\lambda+5=0
$$

$$
\lambda=-1\pm 2i
$$

### 01:00 · A energia explica a perda

O eixo vertical agora mede energia. Sem amortecimento, a órbita conserva a altura. Com amortecimento, ela desce até a origem.

![sem perdas · com perdas](/midia/c28.png)

$$
E=\frac{mv^2+kq^2}{2}
$$

$$
\dot E=-bv^2\leq0
$$

### 01:15 · Euler contra a solução exata

Euler avança pela tangente. Com esse passo, a órbita calculada cresce, embora o sistema físico seja estável. O eixo vertical volta a ser tempo.

![exata · Euler](/midia/c29.png)

$$
x_{j+1}=(I+hA)x_j
$$

$$
h=0{,}45\;\mathrm{s}
$$

### 01:30 · Reduza o erro de integração

Com o mesmo passo, Runge–Kutta de quarta ordem combina quatro inclinações. Compare os estados nos instantes de amostragem.

![exata · RK4](/midia/c30.png)

$$
k_1=Ax_j\quad k_2=A(x_j+hk_1/2)
$$

$$
x_{j+1}=x_j+\frac{h}{6}(k_1+2k_2+2k_3+k_4)
$$

### 01:45 · Feche a malha

Retire o amortecedor físico. O controlador usa a velocidade medida para criar amortecimento. A oscilação diminui mesmo sem atrito mecânico.

![sem controle · realimentação](/midia/c31.png)

$$
m\ddot q+kq=u
$$

$$
u=-4v\quad\Rightarrow\quad\dot E=-4v^2
$$

### Reproduza a conta

```python
import sympy as sp
import numpy as np
from IPython.display import display
t,h,x,y = sp.symbols("t h x y",real=True)
```

```python
q = sp.exp(-t)*(sp.cos(2*t)+sp.sin(2*t)/2)
v = q.diff(t)
assert sp.simplify(2*v.diff(t)+4*v+10*q)==0
A = sp.Matrix([[0,1],[-5,-2]])
print('Polos',A.eigenvals())
energia = v**2+5*q**2
assert sp.simplify(energia.diff(t)+4*v**2)==0
exata = sp.lambdify(t,sp.Matrix([q,v]),'numpy')
M = np.array(A,float)
def comparar(dt,n):
    euler = np.array([1.,0.])
    rk4 = euler.copy()
    for j in range(1,n+1):
        euler = euler+dt*(M@euler)
        k1 = M@rk4
        k2 = M@(rk4+dt*k1/2)
        k3 = M@(rk4+dt*k2/2)
        k4 = M@(rk4+dt*k3)
        rk4 = rk4+dt*(k1+2*k2+2*k3+k4)/6
        real = exata(dt*j).ravel()
        print(f't = {dt*j:.2f} s   erro de posição em m   Euler {abs(euler[0]-real[0]):.5f}   RK4 {abs(rk4[0]-real[0]):.5f}')
comparar(.45,10)
```
