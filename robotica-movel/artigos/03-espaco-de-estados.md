# Robótica Móvel do Zero 03: espaço de estados sem mistério

Dois carrinhos podem estar no mesmo ponto. Um está parado; o outro passa a 1 m/s. A matriz de pose dos dois pode ser idêntica, mas o que acontecerá no instante seguinte não é. Por isso o estado do modelo inclui velocidade.

```text
referência → controlador → torque limitado → carrinho → posição/velocidade
                 ↑                                      │
                 └────────────── sensor ────────────────┘
```

![Entrada, estado e saída mostram onde entram as matrizes A, B, C e D](assets/espaco-de-estados.png)

## Derivando A, B, C e D

Pegue o caso em linha reta do primeiro episódio. Use `s=[x,v]ᵀ`, entrada `u=τ_total` e saída medida `y=x`:

```text
x_dot = v
v_dot = −(b/m_ef)·v + u/(r·m_ef)

A = [0  1       ]   B = [0         ]    C = [1 0]   D = 0
    [0  −b/m_ef ]       [1/(r·m_ef)]
```

Um número em A liga um estado a uma taxa; em B, uma entrada a uma taxa. C diz o que você mede. D seria a influência instantânea da entrada na saída sem passar pelo estado; neste caso é zero. Se também medirmos a velocidade, C pode ser a identidade 2×2 e D um vetor coluna de zeros.

## Uma iteração na mão

Use `m_ef=2 kg`, `r=0,05 m`, `b=1 N·s/m`, `u=0,10 N·m` e `dt=0,1 s`. Partimos de `[0,0]ᵀ`. No passo de Euler explícito calculamos as duas taxas a partir do estado **antigo**:

```text
t=0,0: x=0,00 m, v=0,00 m/s
t=0,1: x=0,00 m, v=0,10 m/s
t=0,2: x=0,01 m, v=0,195 m/s
```

Com dois passos iguais, `A_d ≈ I + dt·A` e `B_d ≈ dt·B`. Isso é uma aproximação didática, não a discretização exata. Para medir o erro do integrador, compare com a solução analítica, repita com passo menor e mantenha a mesma duração.

## Da entrada fixa ao controle

Em malha aberta, o comando de torque não reage à carga. Em malha fechada, o erro `v_ref − v` altera a força que pedimos ao motor. No modelo deste episódio, um P sem feedforward tem `u=K_p·(v_ref−v)`. Para `v_ref=1 m/s` e `K_p=0,10 N·m/(m/s)`, o regime satisfaz `0=−b·v+K_p·(1−v)/r` e dá só `v=2/3 m/s`. Com compensação nominal `u_ff=r·b·v_ref=0,05 N·m` e sem saturação, a meta é alcançável no modelo. Um PI pode corrigir viés persistente, mas precisa de anti-windup quando o torque satura.

## Tudo é linear?

Não. Quando o carrinho vira, `x_dot=v cos(θ)` e `y_dot=v sin(θ)`. Podemos manter o modelo não linear para integrar trajetórias e linearizá-lo em torno de um ponto ou trajetória para projetar um controlador local. Nesse caso, A é o Jacobiano de `f(s,u)` **em relação ao estado** e B, em relação à entrada. Isso tem parentesco com o Jacobiano do braço, mas não é a mesma derivada: no braço ele liga velocidades de juntas à velocidade da ponta.

## Laboratório

Compare degrau em malha aberta, P, P com feedforward e PI com anti-windup. Use a mesma referência e o mesmo limite de torque; altere a carga ou injete uma perturbação. Reporte tempo de acomodação, erro em regime e tempo em saturação. Não tire conclusão de sim-to-real só por reproduzir o modelo linear em dois programas.

O [laboratório nas cinco linguagens](../mecanica-controle/) deu a mesma saída para todos os casos. No teste numérico de saturação (3 m/s por 2 s e depois 1 m/s, limite de torque ±0,10 N·m), o PI sem proteção ficou 4,00 s no limite e levou 10,88 s para se acomodar após a troca de referência. Com anti-windup, os números foram 2,00 s e 8,23 s. São resultados do modelo reduzido e desse ajuste; não são um ganho garantido em qualquer robô.

[Roteiro da série](../README.md)
