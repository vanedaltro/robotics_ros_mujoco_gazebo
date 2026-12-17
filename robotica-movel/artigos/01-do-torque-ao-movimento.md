# Robótica Móvel do Zero 01: do torque ao movimento

Dois carrinhos recebem o mesmo comando de torque, mas um chega mais longe que o outro. Como explicamos a diferença? Para responder, vamos sair da geometria do nosso braço 3R e calcular, à mão, o que faz uma base começar a andar.

## 1. Pose, velocidade e aceleração

Marque com fita a posição do centro do eixo no chão. Em linha reta, `x` é a distância percorrida, `v` diz quão rápido essa posição muda, e `a` diz quão rápido muda a velocidade. Com o carrinho andando a velocidade constante, `a = 0`, mesmo enquanto `x` continua mudando.

```text
torque no eixo (N·m)
        ↓ dividir pelo raio, no modelo reduzido
força motora equivalente (N)
        ↓ descontar perdas e dividir pela massa efetiva
aceleração (m/s²)
        ↓ acumular ao longo do tempo
velocidade (m/s) → posição `m` → matriz de pose
```

A matriz de pose responde *onde o carrinho está*. As equações de movimento respondem *como ele chegou lá*.

## 2. Da roda ao chão

Em piso plano, suponha que as duas rodas motrizes recebam torques iguais, rolem sem deslizar e tenham raio `r`. A relação geométrica é `v = r·ω`: uma volta completa avança `2πr`. Para uma roda de 5 cm, são cerca de 31,4 cm por volta.

Com duas rodas idênticas em linha reta, podemos combinar as equações da translação e da rotação:

```text
F_contato − b·v = m·a                 (chassi + rodas, translação)
τ_total − r·F_contato = 2·I·a/r       (duas rodas, α = a/r)

Logo:
(m + 2·I/r²)·a = τ_total/r − b·v
```

- `I`: inércia de **cada** roda em torno do eixo, em kg·m².
- `m`: massa total que se desloca, em kg.
- `m_ef = m + 2I/r²`: massa efetiva. A parcela extra representa a energia necessária para pôr as rodas para girar; não adicionamos massa física.
- `b`: perda efetiva proporcional à velocidade, em N·s/m. É uma simplificação, não o limite de aderência do pneu.

Repare na diferença: `τ_total/r` é a força **equivalente** do motor neste modelo. A força real de contato também depende de quanto torque acelera as próprias rodas. Se a aderência for insuficiente, a condição de rolamento deixa de valer: a roda pode girar mais sem o carrinho andar na mesma proporção.

## 3. Fazendo a conta

Use `r = 0,05` m, torque de 0,05 N·m em cada roda e partida do repouso. A força motora equivalente é `0,10 / 0,05 = 2` N.

Sem perdas, com massa efetiva de 2 kg, `a = 2 / 2 = 1` m/s². Após um segundo, a velocidade é 1 m/s e a posição é `½ · 1 · 1² = 0,50` m. Com 4 kg, os mesmos 2 N produzem 0,50 m/s² e apenas 0,25 m no mesmo intervalo.

| Massa efetiva | Perda viscosa | Velocidade em 1 s | Deslocamento em 1 s |
| --- | --- | --- | --- |
| 2 kg | 0 N·s/m | 1,000 m/s | 0,500 m |
| 4 kg | 0 N·s/m | 0,500 m/s | 0,250 m |
| 2 kg | 1 N·s/m | 0,787 m/s | 0,426 m |
| 4 kg | 1 N·s/m | 0,442 m/s | 0,230 m |

![O carrinho de 2 kg alcança 50 cm e o de 4 kg alcança 25 cm em um segundo](assets/mesmo-torque-distancias.gif)

A tabela é **referência analítica**, não resultado de hardware. Para `b > 0` e partida do repouso, `v(t) = (F/b) · (1 − exp(−bt/m_ef))` e `x(t) = (F/b) · [t − (m_ef/b) · (1 − exp(−bt/m_ef))]`, com `F = τ_total/r`. Um teste útil é fazer `b = 0` e conferir o resultado simples antes de acrescentar perdas.

## 4. Onde entra a matriz que já conhecemos?

Quando andamos em linha reta, com a origem no ponto inicial e sem mudar a orientação, o deslocamento `x` entra na última coluna da matriz de pose:

```text
T_mundo_base = [1 0 0 x]
               [0 1 0 0]
               [0 0 1 0]
               [0 0 0 1]

T_mundo_ponta = T_mundo_base · T_base_montagem · A1 · A2 · A3
```

Se o braço está travado e a ponta começa 30 cm à frente da origem da base, após 1 s ela fica a 80 cm da origem do mundo no exemplo leve e a 55 cm no pesado. As matrizes das juntas são idênticas: o termo que mudou foi `x` na matriz da base.

## 5. O primeiro modelo de estado já está aqui

Escolha `s = [x, v]ᵀ` e `u = τ_total`. A primeira taxa é `x_dot = v`; a segunda é `v_dot = −(b/m_ef)·v + u/(r·m_ef)`. Logo:

```text
A = [0       1  ]     B = [     0      ]
    [0  −b/m_ef ]         [1/(r·m_ef) ]

Se o sensor mede só posição: C = [1 0], D = 0.
```

Agora a distinção fica concreta: trocar a massa muda `B`, a sensibilidade ao torque, e muda `A` se `b ≠ 0`. Não muda o formato de `T`. Vamos usar essa diferença para projetar controle em malha fechada, quando medimos a velocidade e corrigimos o torque em vez de deixá-lo fixo.

## 6. Experimento para levar aos simuladores

O [laboratório nas cinco linguagens](../01-forcas-e-movimento/) reproduz os quatro casos da tabela. O teste MuJoCo também conferiu os quatro, usando uma junta prismática para isolar o mesmo modelo reduzido. Isso valida a equação de movimento nesse experimento, não o contato de pneus. O cenário reduzido equivalente do Gazebo está no laboratório, com execução ainda não confirmada.

1. Rode os casos analíticos com o carrinho partindo do repouso.
2. Compare posição e velocidade com o mesmo torque, raio, tempo e massa efetiva; registre passo de integração, inércia, contato e modo de acionamento. Um motor comandado por velocidade faz outro experimento.
3. Use a pose no mundo fornecida pelo simulador para medir deslocamento. Depois altere uma variável de cada vez: carga, perda ou aderência. Se aparecer patinagem, acompanhe a diferença entre (r\omega) e `v`.

O próximo episódio entra em **mecânica de verdade**: forças no chão, atrito, centro de massa e por que adicionar o braço muda mais do que a posição da ponta.

[Roteiro completo e repositório da série](../README.md)
