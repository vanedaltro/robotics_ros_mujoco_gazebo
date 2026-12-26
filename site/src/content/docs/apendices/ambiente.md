---
title: "Z1 · Preparar o ambiente: Python, NumPy, SymPy e MuJoCo"
description: "Vamos resolver isso uma vez e nunca mais. No fim desta página, todo código do livro que usa Python puro, NumPy, SciPy, SymPy, Matplotlib e MuJoCo vai rodar na sua…"
---

`ModuleNotFoundError: No module named 'mujoco'`. Você acabou de instalar o MuJoCo. Acabou! O terminal até agradeceu. O que aconteceu é que você instalou em um Python e está rodando outro, e o seu computador provavelmente tem uns três.

Vamos resolver isso uma vez e nunca mais. No fim desta página, todo código do livro que usa Python puro, NumPy, SciPy, SymPy, Matplotlib e MuJoCo vai rodar na sua máquina.

**Antes de começar:** saber abrir um terminal. Só isso.

## Quem faz o quê

| Ferramenta | Para que serve aqui |
| --- | --- |
| Python | a linguagem de tudo |
| NumPy | contas com vetores e matrizes |
| SciPy | resolver equações diferenciais e otimizar |
| SymPy | conta com letras: deriva, integra e simplifica |
| Matplotlib | gráficos |
| MuJoCo | simulador de robôs, com contato e atrito |
| Jupyter | caderno que mistura texto, código e gráfico |

## Instalar

Você precisa do Python 3.12, de [python.org](https://www.python.org/downloads/).

Crie uma pasta para o livro e, dentro dela, um **ambiente virtual**: uma instalação de Python separada, só deste projeto. Se algo der errado, você apaga a pasta `.venv` e começa de novo, sem machucar o resto do computador. No macOS e no Linux, dentro da pasta:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install numpy scipy sympy matplotlib mujoco jupyterlab
```

No Windows, os comandos para criar e ativar o ambiente são outros. Siga a [documentação oficial do venv](https://docs.python.org/pt-br/3/library/venv.html) e depois use a mesma linha de instalação. Não testamos este roteiro no Windows.

Depois de ativar, o nome `.venv` aparece no começo da linha do terminal. **Toda vez** que abrir um terminal novo, ative de novo. Metade dos problemas mora aí. Usar `python -m pip`, em vez de só `pip`, garante que a instalação vá para o Python que você está usando.

### Deu certo?

Salve como `testar.py` e rode com `python testar.py`:

```python
import sys
from importlib.metadata import version

print("Python", sys.version.split()[0])
for pacote in ["numpy", "scipy", "sympy", "matplotlib", "mujoco"]:
    print(pacote, version(pacote))
```

```
Python 3.12.9
numpy 2.5.5
scipy 1.18.1
sympy 1.14.0
matplotlib 3.11.2
mujoco 4.2.0
```

Essas são as versões usadas para conferir a Parte 2 e este apêndice, em um Mac. Versões próximas devem funcionar. Se um resultado seu sair muito diferente do impresso no livro, instale exatamente estas, escrevendo por exemplo `mujoco==4.2.0` na linha de instalação.

### Usar o Jupyter

Com o ambiente ativo, `jupyter lab` abre o caderno no navegador. Cada caixa de código é uma **célula**; Shift+Enter executa. O perigo clássico: as células lembram tudo que já rodou, em qualquer ordem. Se algo ficar estranho, use *Restart Kernel and Run All Cells*.

Os exemplos do livro são independentes, a não ser que o texto diga o contrário. Cada um traz os seus `import`.

## Cinco minutos com cada um

### NumPy: a conta vale para a fila inteira

```python
import numpy as np

tempo = np.linspace(0, 2, 5)        # 5 instantes entre 0 e 2 s
velocidade = 3 * tempo              # a conta vale para o vetor inteiro
print(tempo)
print(velocidade)

A = np.array([[2, 1], [1, 3]])
b = np.array([5, 10])
print("A @ b =", A @ b)
print("solução de A·x = b:", np.linalg.solve(A, b))
assert np.allclose(A @ np.linalg.solve(A, b), b)
```

```
[0.  0.5 1.  1.5 2. ]
[0.  1.5 3.  4.5 6. ]
A @ b = [20 35]
solução de A·x = b: [1. 3.]
```

`@` multiplica matrizes; `*` multiplica elemento por elemento. Trocar um pelo outro não dá erro, dá resultado errado, o que é bem pior.

`assert` significa "tenho certeza disto; se for mentira, pare tudo". O livro usa muito. Para números com vírgula, compare com `np.allclose`, nunca com `==`, porque o computador arredonda.

Seno e cosseno recebem **radianos**. Tem um ângulo em graus? `np.radians(30)`.

### SymPy: álgebra sem errar sinal

```python
import sympy as sp

s, r, theta = sp.symbols("s r theta", positive=True)
equacao = sp.Eq(s, r * theta)
print("raio:", sp.solve(equacao, r)[0])

volta = (r * theta).subs({r: sp.Rational(1, 10), theta: 2 * sp.pi})
print("uma volta:", volta, "m =", round(float(volta), 4), "m")

t = sp.symbols("t")
posicao = 2 * t**2
print("velocidade:", sp.diff(posicao, t))
print("de volta à posição:", sp.integrate(sp.diff(posicao, t), t))

rapida = sp.lambdify(t, posicao, "numpy")
print("em t = 3:", rapida(3))
```

```
raio: s/theta
uma volta: pi/5 m = 0.6283 m
velocidade: 4*t
de volta à posição: 2*t**2
em t = 3: 18
```

`lambdify` transforma a fórmula em uma função rápida, para usar dentro de uma simulação. Mais truques em [Como modelar um sistema físico](/fisica/como-modelar/).

### Matplotlib: seu primeiro gráfico

```python
import matplotlib.pyplot as plt
import numpy as np

tempo = np.linspace(0, 5, 200)
velocidade = 2 * (1 - np.exp(-tempo))
plt.plot(tempo, velocidade, label="velocidade")
plt.axhline(2, linestyle="--", label="limite")
plt.xlabel("tempo (s)")
plt.ylabel("velocidade (m/s)")
plt.legend()
plt.savefig("primeiro-grafico.png", dpi=150)
print("gráfico salvo")
```

```
gráfico salvo
```

Deve aparecer um arquivo com uma curva que sobe e encosta em 2 m/s. Para ver em uma janela, troque o `savefig` por `plt.show()`. Escreva sempre a unidade nos eixos. O você do mês que vem agradece.

### MuJoCo: solte uma bola

O MuJoCo lê a descrição do mundo em XML. Um corpo livre, uma esfera, um metro de altura:

```python
import mujoco

xml = """
<mujoco>
  <worldbody>
    <body pos="0 0 1">
      <freejoint/>
      <geom type="sphere" size=".05" mass="1"/>
    </body>
  </worldbody>
</mujoco>
"""
modelo = mujoco.MjModel.from_xml_string(xml)
dados = mujoco.MjData(modelo)
while dados.time < 0.3:
    mujoco.mj_step(modelo, dados)
print(f"t = {dados.time:.3f} s, altura = {dados.qpos[2]:.4f} m")
print(f"fórmula: {1 - 9.81 * dados.time**2 / 2:.4f} m")
```

```
t = 0.300 s, altura = 0.5556 m
fórmula: 0.5585 m
```

`modelo` guarda o que não muda (massas, formas). `dados` guarda o que muda (posições, velocidades, tempo). Os 3 mm de diferença vêm do passo de tempo padrão, de 2 ms, assunto de [Simulação numérica](/fisica/simulacao-numerica/).

Para **ver** a cena se mexendo em uma janela, siga para [MuJoCo: construir e testar um robô](/robo-real/mujoco/). No macOS, programas que abrem a janela do MuJoCo devem ser rodados com `mjpython` no lugar de `python`; ele vem junto com o pacote.

## O método das três ferramentas

Este é o melhor hábito que o livro pode te dar. Resolva o **mesmo problema** de três jeitos que não conversam entre si:

1. em **Python**, simule e anote o resultado;
2. em **SymPy**, resolva com letras e substitua os mesmos valores;
3. em **MuJoCo**, monte o mesmo sistema, com o mesmo início e o mesmo tempo.

Depois compare posição e velocidade nos *mesmos instantes*. Se dois concordam e um não, você já sabe onde procurar.

O problema: massa de 2 kg, amortecedor de 4 N·s/m, mola de 10 N/m, força constante de 2 N, partindo do repouso. Onde ela está aos 6 s?

**Python:**

```python
from scipy.integrate import solve_ivp

m, b, k, u = 2.0, 4.0, 10.0, 2.0

def massa_mola(t, x):
    posicao, velocidade = x
    return [velocidade, (u - b * velocidade - k * posicao) / m]

solucao = solve_ivp(massa_mola, (0, 6), [0, 0], rtol=1e-9, atol=1e-11)
print(f"Python: x(6 s) = {solucao.y[0, -1]:.6f} m")
```

```
Python: x(6 s) = 0.199715 m
```

**SymPy:**

```python
import sympy as sp

t = sp.symbols("t", real=True)
x = sp.Function("x")
equacao = sp.Eq(2 * x(t).diff(t, 2) + 4 * x(t).diff(t) + 10 * x(t), 2)
exata = sp.dsolve(equacao, ics={x(0): 0, x(t).diff(t).subs(t, 0): 0}).rhs
print("SymPy: x(t) =", sp.simplify(exata))
print(f"SymPy: x(6 s) = {float(exata.subs(t, 6)):.6f} m")
```

```
SymPy: x(t) = (2*exp(t) - sin(2*t) - 2*cos(2*t))*exp(-t)/10
SymPy: x(6 s) = 0.199715 m
```

**MuJoCo:**

```python
import mujoco

xml = """
<mujoco>
  <option timestep="0.001" gravity="0 0 0"/>
  <worldbody>
    <body>
      <joint name="x" type="slide" axis="1 0 0" damping="4" stiffness="10"/>
      <geom type="box" size=".1 .1 .1" mass="2"/>
    </body>
  </worldbody>
  <actuator>
    <motor joint="x"/>
  </actuator>
</mujoco>
"""
modelo = mujoco.MjModel.from_xml_string(xml)
dados = mujoco.MjData(modelo)
dados.ctrl[0] = 2
mujoco.mj_step(modelo, dados, nstep=6000)
print(f"MuJoCo: x({dados.time:.0f} s) = {dados.qpos[0]:.6f} m")
```

```
MuJoCo: x(6 s) = 0.199715 m
```

Três caminhos, seis casas iguais. Comece sempre por um problema pequeno assim. Só depois passe para a base móvel, as articulações e o voo. Há treze pontos de partida prontos em [Treze experimentos curtos em Python](/apendices/experimentos-python/). Para conta com letras, siga para [Derivações completas com SymPy](/apendices/derivacoes-sympy/).

**Experimento.** Troque o amortecimento para 40 em *um* dos três, sem mexer nos outros. A diferença aparece aos 6 s? E se você comparar só a posição depois de um minuto? É por isso que comparamos ao longo do caminho, não só no fim.

<details>

<summary>O que aconteceu aqui</summary>

Aparece aos 6 s: 0,1557 m contra 0,1997 m. Depois de um minuto, os dois estão em 0,2000 m, e a diferença some.

O fim depende só da mola e da força. O amortecimento está no caminho.

</details>

## Os arquivos .zip do livro

Alguns capítulos têm um pacote para baixar. Extraia a pasta **inteira** (não abra o caderno de dentro do zip), leia o `LEIA-ME.md` se houver, ative o seu ambiente e abra o `jupyter lab` naquela pasta. Os cadernos importam módulos que estão ao lado deles; mover só o `.ipynb` quebra tudo.

## Quando der errado

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| `No module named ...` | ambiente desativado, ou Jupyter usando outro Python | ative o ambiente e rode `testar.py` |
| O terminal não acha `python` | fora do ambiente | ative, ou use `python3` |
| Janela do MuJoCo não abre no Mac | rodou com `python` | use `mjpython` |
| Resultado absurdo com ângulos | graus onde cabiam radianos | `np.radians` |
| `NameError` em um caderno | célula anterior não rodou | *Restart Kernel and Run All Cells* |
| Erro falando em `shapes` ou `mismatch` | tamanhos de matriz incompatíveis | imprima `A.shape` e `b.shape` |

Leia a mensagem de erro **de baixo para cima**. A última linha diz o que houve; as de cima dizem onde.

## Exercícios

**1.** Rode `testar.py` com o ambiente desativado. O que muda?

**2.** No NumPy, com `A = np.array([[1, 2], [3, 4]])`, calcule de cabeça `A * A` e `A @ A`. Depois confira.

**3.** Com o SymPy, ache a derivada de $t^3\sin t$ e confira integrando de volta.

**4.** Na queda da bola, acrescente `<option timestep="0.001"/>` dentro de `<mujoco>`. O erro deve cair para quanto?

<details>

<summary>Resposta 1</summary>

Depende da sua máquina. Em geral aparece outra versão do Python, ou um `PackageNotFoundError` no primeiro pacote que o Python do sistema não tem. É essa a cara do problema do início da página.

</details>

<details>

<summary>Resposta 2</summary>

`A * A` é `[[1, 4], [9, 16]]`, elemento por elemento. `A @ A` é `[[7, 10], [15, 22]]`: linha vezes coluna, como em 1×1 + 2×3 = 7.

</details>

<details>

<summary>Resposta 3</summary>

$3t^2\sin t+t^3\cos t$. `sp.integrate(sp.diff(f, t), t)` devolve $t^3\sin t$, a menos de uma constante, que o SymPy não escreve.

</details>

<details>

<summary>Resposta 4</summary>

Mais ou menos à metade, uns 1,5 mm. O integrador padrão tem erro proporcional ao passo.

</details>

**Próximo:** [Experimentos em Python](/apendices/experimentos-python/)
