---
title: "9.24 · A simulação funcionou. E agora?"
description: "O robô parou a 50 cm no simulador. No chão, passou da marca e só parou a 62,3 cm. Você mexeria no ganho do controlador?"
---

O robô parou a 50 cm no simulador. No chão, passou da marca e só parou a 62,3 cm. Você mexeria no ganho do controlador?

Antes de pegar a chave de ajuste, faça uma pergunta: **quando começou a frenagem?** Se o robô ainda andava a 1 m/s durante 120 ms entre o pedido e o início da desaceleração, ele percorreu 12 cm nesse intervalo. Nenhum ganho recupera o chão que já ficou para trás.

**Antes de começar:** [Da simulação à bancada](/robo-real/identificar-e-validar/) e [Controle em microcontrolador: PWM, prazos e watchdog](/robo-real/microcontrolador/).

Um modelo representa **alguns** efeitos da realidade, para responder a **uma** pergunta. O mesmo modelo pode acertar o consumo de bateria em uma hora e errar feio os primeiros 100 ms de uma parada. A conclusão útil diz o que ele prevê, em quais condições e com qual erro.

## Escreva o teste antes de olhar o resultado

Se você escolhe a tolerância depois de ver os números, ela sempre passa. Todos os dados deste capítulo são **sintéticos**, e o 1 cm abaixo serve para estudar previsão. Não é distância de segurança para ninguém.

| Decisão | Neste ensaio |
|---|---|
| O que prever? | Distância do pedido de parada até o repouso |
| Em quais condições? | Piso plano e seco, mesma carga, de 0,25 a 1 m/s |
| Como medir? | Referência externa de posição, com relógio sincronizado ao comando |
| O que registrar? | Velocidade inicial, comando enviado e aplicado, corrente, tensão, posição, carga, firmware e piso |
| Como decidir? | Maior erro absoluto contra 1 cm; investigar toda subestimação |
| O que invalida uma rodada? | Perda de sincronismo ou condição fora do combinado. Guarde o registro e o motivo |

Defina também o que é "parado". Um zero do encoder pode ser a roda travada com o robô ainda deslizando. Escolha um limiar e exija que a velocidade fique abaixo dele por um tempo.

## O laboratório de frenagem

Desenhe a velocidade no tempo. Freando com desaceleração constante $a$, ela desce em linha reta até zero em $v/a$ segundos. A distância é a área do triângulo:

$$
d_0(v)=\frac{v^2}{2a}
$$

Se houver um atraso $\tau$ antes de o freio agir, aparece na frente um retângulo de altura $v$ e largura $\tau$:

$$
d_1(v)=v\tau+\frac{v^2}{2a}
$$

**Na mão.** A 1 m/s, com $a=1$ m/s²: 0,50 m sem atraso; com 0,12 s, 0,62 m. Bate com a surpresa da abertura.

<cena-3d nome="freada-atrasada"></cena-3d>

| Velocidade (m/s) | Previsão sem atraso (m) | Observação sintética (m) | Uso |
|---:|---:|---:|---|
| 0,25 | 0,03125 | 0,062 | ajuste |
| 0,50 | 0,12500 | 0,184 | teste |
| 0,75 | 0,28125 | 0,373 | ajuste |
| 1,00 | 0,50000 | 0,623 | teste |

![Distância de parada contra velocidade: a curva com atraso passa pelos pontos, a sem atraso fica abaixo](/midia/88.gif)

*Azul: modelo inicial. Laranja: com 120 ms. Os pontos são os dados sintéticos. O "88" gravado é a numeração de uma edição anterior.* [Vídeo · Distância de parada e atraso · 14 s](/midia/cap88.mp4) · [Código em Manim](/midia/fontes-manim-83-88.zip), classe `Cap88`.

### Estimar o atraso

Cada ponto de ajuste deixa um resto: $d_i-d_0(v_i)-v_i\tau$. Queremos o $\tau$ que minimiza a soma dos quadrados dos restos. Derive em relação a $\tau$ e iguale a zero:

$$
-2\sum_iv_i\,[d_i-d_0(v_i)-v_i\tau]=0\ \Rightarrow\ \hat\tau=\frac{\sum_iv_i\,[d_i-d_0(v_i)]}{\sum_iv_i^2}
$$

```python
ajuste = [(0.25, 0.062), (0.75, 0.373)]      # velocidade (m/s), distância (m)
teste = [(0.50, 0.184), (1.00, 0.623)]

def base(v):
    return v * v / 2                          # freando a 1 m/s²

soma_cima = sum(v * (d - base(v)) for v, d in ajuste)
soma_baixo = sum(v * v for v, d in ajuste)
atraso = soma_cima / soma_baixo
print(f"atraso estimado: {1000 * atraso:.1f} ms")
for nome, tau in [("sem atraso", 0.0), ("com atraso", atraso)]:
    erros = [1000 * (d - base(v) - v * tau) for v, d in teste]
    print(f"{nome}   erros no teste: {erros[0]:6.1f} e {erros[1]:6.1f} mm")
```

```text
atraso estimado: 122.4 ms
sem atraso   erros no teste:   59.0 e  123.0 mm
com atraso   erros no teste:   -2.2 e    0.6 mm
```

O pior erro caiu de 123 mm para 2,2 mm, em velocidades que o ajuste não viu. Passou no critério de 1 cm.

Comemore pouco. **Um relógio desalinhado entre câmera e comando produz exatamente o mesmo padrão.** O bom ajuste não distingue as duas causas; é preciso medir o atraso diretamente.

### E se a desaceleração também for desconhecida?

Escreva $d=\tau v+\beta v^2$, com $\beta=1/(2a)$. Duas velocidades dão um sistema com determinante $v_1v_2(v_2-v_1)$. Se forem iguais, ou uma for zero, ele se anula: impossível separar as causas. Mesmo com velocidades diferentes, dois pontos para duas incógnitas encaixam sempre, e não sobra nada para revelar o ruído. Meça mais velocidades.

## Suba um degrau de cada vez

1. **Reveja a física.** Unidades, sinais, referenciais. Reduza o passo de integração; se o resultado mudar muito, o problema é numérico.
2. **Troque uma hipótese por vez.** Saturação, atraso, ruído, atrito, pacotes perdidos. Anote qual reproduz o sintoma.
3. **Reproduza os sinais.** Os mesmos dados no simulador e no firmware. Se os comandos divergirem, é programa, não física.
4. **Placa real com robô simulado.** Inclua falha e reinício.
5. **Isole um componente.** Sensor, motor e transmissão separados, em bancada protegida. Roda suspensa não mede aderência.
6. **Integre em ambiente controlado.** Menor energia possível, acesso restrito, parada independente testada. Pare diante de qualquer movimento inesperado.
7. **Amplie uma condição por vez.** Outra carga, outro piso. Piorou? Volte à última condição que tinha evidência.

## O que corrigir primeiro?

O formato do erro entrega o suspeito:

| Padrão | Hipótese | Experimento que separa |
|---|---|---|
| Quase constante em metros | origem deslocada | meça uma distância conhecida, parado |
| Proporcional a $v$ | atraso ou relógios desalinhados | registre pedido, corrente e movimento no mesmo relógio |
| Proporcional a $v^2$ | desaceleração errada | meça a inclinação da velocidade durante a frenagem |
| Encoder parado, câmera vendo movimento | deslizamento | compare giro e deslocamento em pisos diferentes |
| Acerta com o comando medido, mas a malha oscila | atraso, saturação ou integrador | registre o comando antes e depois do limitador |

Uma pergunta corta o problema ao meio: com **o comando que foi realmente aplicado**, o modelo acerta? Se sim, procure entre o pedido e o motor. Se não, procure na física, nas condições iniciais ou no instrumento.

## Quando parar de ajustar

- **Reserve sessões inteiras para teste.** Linhas vizinhas da mesma execução são quase cópias, e separá-las esconde o problema.
- **Usou o teste para escolher outra equação?** Ele virou treino. Colete outra sessão.
- **Repita** em dias, cargas e baterias diferentes. Informe dispersão e a maior subestimação.
- **Respeite o instrumento.** Se ele pode errar 12 mm, um erro de 2,2 mm não prova precisão de 10 mm.
- **Fora da faixa medida**, escreva "extrapolação" do lado.

## A ficha do projeto

Feche com uma ficha curta: versão do modelo e do firmware, pergunta, faixa estudada, dados brutos, critério decidido antes, pior falha e próxima experiência. Para o nosso exemplo:

> Em dois testes sintéticos reservados, o modelo com atraso previu a parada com erro absoluto máximo de 2,2 mm. Falta medir o atraso com relógios sincronizados e repetir num robô físico, em bancada protegida e após avaliar os riscos. Os dados sintéticos não demonstram segurança nem validam a operação em campo.

Reparou que ela diz o que **não** sabe? É a parte mais útil para quem vier depois.

## Onde isso falha

- **A freada não é uma reta.** O pneu escorrega, o motor perde força e a bateria muda. Com desaceleração variável, meça a curva inteira de velocidade.
- **O atraso também varia.** Um valor médio esconde o dia ruim. Para decidir a distância, use o pior atraso medido, não o típico.
- **Quatro pontos são poucos.** Eles mostram o método. Não dizem com que frequência o robô passa da marca.
- **Piso, carga e ladeira.** O modelo só vale onde foi testado. Uma descida de poucos graus já muda a conta.

## Experimento

Ajuste usando só o ponto de 0,25 m/s. Quanto muda o atraso estimado? E o erro a 1 m/s? Repita só com 0,75. Qual velocidade informa mais sobre o atraso, e por quê?

<details>

<summary>O que aconteceu aqui</summary>

Quase nada: 123,0 ms com o ponto de 0,25, 122,3 ms com o de 0,75 e 122,4 ms com os dois. A 1 m/s, o erro fica em 0,0 e 0,7 mm.

Quem informa mais é o de 0,75. O atraso vira distância multiplicado pela velocidade, então o mesmo erro de trena, em milímetros, atrapalha três vezes menos.

</details>

## Treino rápido

1. A 0,8 m/s, freando a 1 m/s² e sem atraso, em quanto o robô para?
2. E com 100 ms de atraso?
3. A velocidade dobrou. O que acontece com cada pedaço da distância?
4. O erro é de 3 cm em qualquer velocidade. Quem é o suspeito?
5. Você mudou a equação depois de olhar o teste. Ele ainda serve?

<details>

<summary>Respostas do treino</summary>

1. 0,64/2 = 0,32 m.
2. Mais 0,08 m: 0,40 m.
3. O do atraso dobra. O da freada fica quatro vezes maior.
4. A origem da medida, não o atraso.
5. Não. Ele virou treino. Colete outra sessão.

</details>

## Exercícios

**1.** Em piso úmido, a 1 m/s, a parada passa a 0,81 m. O atraso medido continua em 0,1224 s. Qual desaceleração explica?

<details>

<summary>Resposta 1</summary>

Tire o trecho do atraso: $0{,}81-0{,}1224=0{,}6876$ m. Então $a=1/(2\times0{,}6876)=0{,}727$ m/s². É uma hipótese sobre aderência. Confira o perfil de velocidade com referência externa e deixe piso úmido fora do domínio aprovado até validar.

</details>

**2.** O erro foi de 3 cm em todas as velocidades. Atraso?

<details>

<summary>Resposta 2</summary>

Não. Um atraso daria erro proporcional à velocidade. Erro constante sugere origem ou marca de referência deslocada. Meça uma distância conhecida com o robô parado.

</details>

**3.** Você mediu 0,062 m a 0,25 m/s com um instrumento que erra até 5 mm. Qual a incerteza do atraso estimado só com esse ponto?

<details>

<summary>Resposta 3</summary>

$\tau=(d-d_0)/v$, então o erro é $0{,}005/0{,}25=0{,}02$ s, ou 20 ms em cima de 123 ms. A 1 m/s, o mesmo instrumento daria 5 ms. Velocidade alta informa mais, se a bancada permitir com segurança.

</details>

Para saber mais: [NASA, comparação de previsões com experimentos](https://www.grc.nasa.gov/WWW/wind/valid/tutorial/valassess.html). Mais ensaios em [Caderno de verificação](/apendices/verificacao/).

**Próximo:** [10.1 · Projeto · Robô diferencial autônomo](/projetos/projeto-robo-diferencial/)
