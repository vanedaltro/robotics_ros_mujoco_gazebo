---
title: "Atlas 3D · 1 · Limites"
description: "Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante."
---

▶ [01 Limites 3D · 00:00](/midia/hd-01-limites-3d.mp4)

Pause a cada 15 segundos. Antes de avançar, indique o que muda e o que permanece constante.

### 00:00 · Uma hélice no espaço

O drone faz uma curva de raio 1 m enquanto sobe meio metro por segundo. A linha turquesa mostra a trajetória.

![trajetória · drone](/midia/c00.png)

$$
\mathbf{r}(t)=(\cos t,\,\sin t,\,t/2)
$$

$$
x^2+y^2=1
$$

### 00:15 · Dois instantes próximos

O ponto branco marca o instante de referência. O ponto laranja mostra onde o drone estará h segundos depois.

![trajetória · ponto Q](/midia/c01.png)

$$
P=\mathbf{r}(0)=(1,0,0)
$$

$$
Q=\mathbf{r}(h)
$$

### 00:30 · O deslocamento entre P e Q

A seta liga os dois pontos em linha reta. O deslocamento é menor que a distância percorrida ao longo da hélice.

![arco percorrido · deslocamento](/midia/c02.png)

$$
\Delta\mathbf{r}=\mathbf{r}(h)-\mathbf{r}(0)
$$

$$
=(\cos h-1,\,\sin h,\,h/2)
$$

### 00:45 · Divida pelo intervalo de tempo

A seta laranja agora mostra a velocidade média, com origem em P. Sua componente vertical já é exata para qualquer h diferente de zero.

![trajetória · velocidade média](/midia/c03.png)

$$
\overline{\mathbf{v}}=\frac{\Delta\mathbf{r}}{h}
$$

$$
\overline{v}_z=\frac{h/2}{h}=0{,}5
$$

### 01:00 · Aproxime pela direita

Reduza h sem zerá-lo. A seta laranja se aproxima da direção tangente, em turquesa.

![tangente · velocidade média](/midia/c04.png)

$$
\lim_{h\to 0^+}\frac{\cos h-1}{h}=0
$$

$$
\lim_{h\to 0^+}\frac{\sin h}{h}=1
$$

### 01:15 · Aproxime pela esquerda

Agora Q está no passado. Dividir pelo tempo negativo inverte o sentido do deslocamento. O limite é o mesmo.

![tangente · velocidade média](/midia/c05.png)

$$
h<0\quad\Rightarrow\quad Q=\mathbf{r}(h)
$$

$$
\lim_{h\to0^-}\overline{\mathbf{v}}=(0;1;0{,}5)
$$

### 01:30 · A velocidade instantânea

A tangente acompanha o drone. A rapidez permanece em 1,118 m/s, embora a direção da velocidade mude a cada instante.

![velocidade · drone](/midia/c06.png)

$$
\mathbf{v}(t)=(-\sin t,\,\cos t,\,1/2)
$$

$$
\Vert \mathbf{v}\Vert =\sqrt{5}/2
$$

### 01:45 · Curva exige aceleração

A seta laranja aponta para o eixo da hélice. A aceleração muda a direção da velocidade sem alterar seu módulo.

![velocidade · aceleração](/midia/c07.png)

$$
\mathbf{a}(t)=(-\cos t,-\sin t,0)
$$

$$
\mathbf{a}\cdot\mathbf{v}=0
$$

### Reproduza a conta

```python
import sympy as sp
import numpy as np
from IPython.display import display
t,h,x,y = sp.symbols("t h x y",real=True)
```

```python
r = sp.Matrix([sp.cos(t),sp.sin(t),t/2])
media = (r.subs(t,h)-r.subs(t,0))/h
v = r.diff(t)
a = v.diff(t)
display(media,v,a)
for lado in ['+','-']:
    assert media.applyfunc(lambda e: sp.limit(e,h,0,dir=lado)) == v.subs(t,0)
assert sp.trigsimp(v.dot(a))==0
print('Rapidez em m/s', sp.trigsimp(v.norm()))
```
