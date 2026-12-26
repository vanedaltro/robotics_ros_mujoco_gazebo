---
title: "V12 · Dinâmica longitudinal e lateral"
description: "Você dá um toquinho no profundor e solta. O nariz responde num piscar de olhos. Depois, sem ninguém mexer em nada, o avião passa meio minuto subindo e descendo…"
---

Você dá um toquinho no profundor e solta. O nariz responde num piscar de olhos. Depois, sem ninguém mexer em nada, o avião passa meio minuto subindo e descendo devagar, como em uma montanha-russa preguiçosa. São dois movimentos no mesmo avião. Como separar um do outro?

Com autovalores. Cada jeito natural de o avião se mexer aparece como um número, e o número diz se ele some, se balança e em quanto tempo.

**Antes de começar:** [equilíbrio e linearização](/voo/asa-equilibrio/), com `aviao.py` e `equilibrio.py` salvos, [autovalores](/matematica/autovalores-e-svd/) e [números complexos](/fisica/laplace/).

## Dois aviões dentro de um

Em voo reto, um avião simétrico se divide em dois problemas que não conversam:

* **longitudinal**, o que se vê de lado: velocidade u, velocidade vertical w, taxa de arfagem q e ângulo θ. Comandos: profundor e tração;
* **lateral**, o que se vê de trás: velocidade lateral v, taxas p e r e rolagem φ. Comandos: aileron e leme.

Posição e rumo ficam de fora: para o ar, tanto faz onde você está. Na matriz A, basta escolher as linhas e colunas de cada grupo. Os pedaços que misturam os dois devem ser zero, e a gente confere. Em uma curva ou com um motor só na asa esquerda, eles não são.

## Como ler um autovalor

Se $A\xi=\lambda\xi$, a combinação de estados ξ evolui como $e^{\lambda t}\xi$, sem mudar de forma. Quando λ = σ + jω:

* σ negativo: some, com constante de tempo −1/σ. Positivo: cresce, corra;
* ω diferente de zero: balança, com período 2π/ω.

Autovalores complexos vêm em pares conjugados, e o par inteiro é um movimento só. Bora ver os do nosso avião a 14 m/s:

```python
import numpy as np
from aviao import derivada
from equilibrio import equilibrio, jacobiano

x0, u0 = equilibrio()
A = jacobiano(lambda x: derivada(x, u0), x0)
longitudinal = [3, 5, 10, 7]
lateral = [4, 9, 11, 6]
print("mistura entre os blocos:", np.abs(A[np.ix_(longitudinal, lateral)]).max() < 1e-7, np.abs(A[np.ix_(lateral, longitudinal)]).max() < 1e-7)

def descrever(raiz):
    texto = f"{raiz:.4f}  decai em {-1 / raiz.real:.3f} s"
    if raiz.imag > 0:
        texto += f"  período {2 * np.pi / raiz.imag:.2f} s"
    return texto

for nome, indices in [("longitudinal", longitudinal), ("lateral", lateral)]:
    print(nome)
    for raiz in np.linalg.eigvals(A[np.ix_(indices, indices)]):
        if raiz.imag >= 0:
            print("  ", descrever(complex(raiz)))
```

```text
mistura entre os blocos: True True
longitudinal
   -7.9658+5.9880j  decai em 0.126 s  período 1.05 s
   -0.0638+0.7074j  decai em 15.664 s  período 8.88 s
lateral
   -18.6380+0.0000j  decai em 0.054 s
   -3.3671+6.8101j  decai em 0.297 s  período 0.92 s
   -0.0648+0.0000j  decai em 15.432 s
```

"Decai em" é o tempo para cair a 37%. São cinco movimentos, todos estáveis, com constantes de tempo que vão de 0,05 s a 15 s.

## Quem participa de cada modo?

O autovalor diz o ritmo. O **autovetor** diz quem dança. Para comparar metros por segundo com radianos, divida as velocidades pela velocidade do avião e depois ponha o maior em 1:

```python
def participacao(indices, escalas, nomes):
    raizes, vetores = np.linalg.eig(A[np.ix_(indices, indices)])
    for raiz, vetor in zip(raizes, vetores.T):
        if raiz.imag >= 0:
            tamanho = np.abs(vetor) / escalas
            tamanho = tamanho / tamanho.max()
            print(np.round(raiz, 2), " ".join(f"{n}={t:.2f}" for n, t in zip(nomes, tamanho)))

participacao(longitudinal, [14, 14, 1, 1], ["u/V", "alfa", "q", "teta"])
participacao(lateral, [14, 1, 1, 1], ["beta", "p", "r", "phi"])
```

```text
(-7.97+5.99j) u/V=0.01 alfa=0.14 q=1.00 teta=0.10
(-0.06+0.71j) u/V=0.97 alfa=0.05 q=0.71 teta=1.00
(-18.64+0j) beta=0.00 p=1.00 r=0.04 phi=0.05
(-3.37+6.81j) beta=0.14 p=0.48 r=1.00 phi=0.06
(-0.06+0j) beta=0.07 p=0.07 r=0.62 phi=1.00
```

Agora dá para dar nome aos bois.

### Os dois longitudinais: o avião visto de perfil

**Período curto** (primeira linha). Só ângulo de ataque e arfagem; a velocidade nem fica sabendo. É a cauda trazendo o nariz de volta. Some em 0,13 s, antes de completar um ciclo.

**Fugoide** (segunda linha). Velocidade e arfagem trocam de papel, com α quase parado. O avião desce e ganha velocidade, a velocidade dá sustentação, ele sobe e perde velocidade. É [energia cinética virando potencial](/fisica/energia-e-impulso/) e voltando, a cada 8,9 s. Quem freia essa troca é o arrasto, com ajuda do amortecimento de arfagem. Os dois são fracos nesse ritmo, e por isso ela demora tanto a sumir.

![Verde é a fugoide, laranja é o período curto, com amplitudes igualadas para comparar o ritmo. O rótulo "A5" é de uma edição anterior.](/midia/a5.png)

[Assistir à animação dos dois ritmos · 8 s](/midia/a5.mp4)

### Os três laterais

**Rolagem** (terceira linha). Praticamente só p. É o amortecimento das asas: pare o aileron e a rolagem para em 0,05 s.

***Dutch roll*** (quarta linha). O nariz vai de um lado para o outro, a derrapagem acompanha e as asas balançam junto. O nome costuma ser atribuído ao gingado dos patinadores holandeses. Período de 0,92 s.

**Espiral** (última linha). Inclinação e guinada lentas. Aqui o avião nivela sozinho, em uns 15 s. Em muitos aviões de verdade essa raiz é positiva: solte os controles e a curva vai apertando devagar.

Escolha um movimento por vez e repare no relógio: o filme do período curto é em câmera lenta, e o da fugoide, acelerado.

<cena-3d nome="ritmos-do-aviao"></cena-3d>

Os dois gráficos abaixo saem do modelo completo, não do linear:

![À esquerda, 1,5 m/s a mais de velocidade excitam a fugoide: velocidade e altitude oscilam em oposição. À direita, uma derrapagem de 5° excita o Dutch roll; quando ele some, resta uma pequena rolagem que a espiral desfaz devagar.](/midia/modos-r2xf3.png)

Note que a altitude não volta ao zero: fica 2 m acima. A energia extra que demos virou altura, e nenhum modo natural corrige altitude. Isso é trabalho para o [piloto automático](/voo/asa-piloto/).

## Mude e preveja

Em `aviao.py`, troque o amortecimento `- 8 * q` por `- 2 * q`. O período curto fica menos amortecido, claro. E a fugoide, muda? Aposte antes de rodar, e depois desfaça a troca.

<details>
<summary>O que aparece</summary>

O período curto vai para −6,34 ± 4,65j. A surpresa é a fugoide, que passa a levar 72 s para cair a 37%, contra 16 s antes. O amortecimento de arfagem ajudava os dois modos.

</details>

## Onde isso falha

Esses números são do avião didático a 14 m/s. Outra velocidade, outro centro de massa, outros modos. E um ensaio curto engana: em 2 s, a fugoide e a espiral mal começaram, e você pode jurar que o avião voa em linha reta. Para ir mais fundo, o MIT tem [aulas abertas de estabilidade e controle de aeronaves](https://ocw.mit.edu/courses/16-333-aircraft-stability-and-control-fall-2004/pages/lecture-notes/).

**Para baixar:** [Modelagem.zip](/midia/modelagem.zip).

## Treino rápido

1. O que a parte real de um autovalor diz? E a imaginária?
2. O avião sobe e desce devagar, trocando altura por velocidade. Que modo é esse?
3. O nariz balança de um lado para o outro e as asas vão junto. E esse?
4. Você voou 2 s, e o gráfico ficou reto. O avião está estável?
5. Raiz espiral positiva. O avião cai na hora?

<details>

<summary>Respostas do treino</summary>

1. A real diz se some e em quanto tempo. A imaginária, se balança e com que ritmo.
2. A fugoide.
3. O *Dutch roll*.
4. Não dá para saber. A fugoide e a espiral mal começaram em 2 s.
5. Não. A curva vai apertando aos poucos, e dá tempo de corrigir se alguém estiver olhando.

</details>

## Exercícios

**1.** Depois de 2 s, quanto resta da amplitude da fugoide? Quantos ciclos dela cabem em 30 s?

<details>
<summary>Resposta 1</summary>

$e^{-0{,}0638\cdot2}=0{,}88$: restam 88%. Em 30 s cabem 30/8,88 = 3,4 ciclos.

</details>

**2.** Por que olhar só o gráfico de θ pode esconder um modo?

<details>
<summary>Resposta 2</summary>

O modo pode aparecer pouco em θ ou ter sido pouco excitado. No período curto, o número de θ é dez vezes menor que o de q. Olhe também velocidade, altitude e taxas.

</details>

**3.** Um avião tem raiz espiral de +0,02. Em quanto tempo uma inclinação de 5° vira 10°? O piloto consegue lidar com isso?

<details>
<summary>Resposta 3</summary>

$\ln2/0{,}02=35$ s. Consegue com folga, se estiver olhando. Dentro de uma nuvem, sem referência, é assim que se entra em espiral sem perceber.

</details>

**4.** Use energia para prever quanto o avião do gráfico deve subir, com 1,5 m/s a mais.

<details>
<summary>Resposta 4</summary>

$(15{,}5^2-14^2)/(2\cdot9{,}81)=2{,}26$ m, se nada se perdesse e a velocidade voltasse a 14. No gráfico ele termina perto de 2 m, porque o arrasto cobrou uma parte.

</details>

**Próximo:** [V13 · Piloto automático](/voo/asa-piloto/)
