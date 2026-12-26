---
title: "4.4 · Cinemática inversa: dois cotovelos"
description: "Ponha o dedo em um ponto da mesa. Agora, sem tirar o dedo, levante o cotovelo. O dedo não saiu do lugar e o braço mudou inteiro. Seu braço tem mais de um jeito de…"
---

Ponha o dedo em um ponto da mesa. Agora, sem tirar o dedo, levante o cotovelo. O dedo não saiu do lugar e o braço mudou inteiro. Seu braço tem mais de um jeito de estar no mesmo ponto, e o robô também.

**Quero a ponta ali. Que ângulos eu mando para os motores?** A **cinemática inversa** responde com um triângulo: a distância até o alvo fixa o cotovelo, e a direção do alvo fixa o ombro. Quase sempre saem duas respostas, uma com o cotovelo para cada lado.

**Antes de começar:** a [cinemática direta](/bracos/braco-de-dois-elos/), com as mesmas convenções: $a$ parte da horizontal e $b$ parte do prolongamento do primeiro elo. Também ajuda lembrar do [arco tangente](/matematica/triangulos-e-angulos/).

## Primeiro o cotovelo

O alvo está em $(x,y)$. A distância dele ao ombro não depende do ângulo do ombro: girar o braço inteiro não muda o tamanho. Então a distância só pode vir do cotovelo. Vamos calculá-la.

Eleve ao quadrado as duas fórmulas da cinemática direta e some:

$$
x^2+y^2=l_1^2+l_2^2+2l_1l_2\left[\cos a\cos(a+b)+\operatorname{sen}a\operatorname{sen}(a+b)\right]
$$

O colchete é a fórmula do cosseno da diferença entre $a+b$ e $a$, ou seja, $\cos b$. O ombro sumiu, como prometido. Isole:

$$
\cos b=\frac{x^2+y^2-l_1^2-l_2^2}{2\,l_1l_2}
$$

É a lei dos cossenos disfarçada. Se o resultado for menor que −1 ou maior que 1, o alvo está fora do alcance: não existe ângulo com aquele cosseno.

Dois ângulos têm o mesmo cosseno, um positivo e um negativo. São os dois cotovelos. (Em [Triângulos e ângulos](/matematica/triangulos-e-angulos/) medimos por dentro do cotovelo, e esticado valia 180°. Aqui esticado vale 0°, e por isso o cosseno troca de sinal.) O seno é $\pm\sqrt{1-\cos^2b}$ e o ângulo sai de $b=\operatorname{atan2}(\operatorname{sen}b,\cos b)$. A função `atan2` recebe os dois e acerta o quadrante sozinha.

## Depois o ombro

Com o cotovelo já dobrado, finja que o braço é uma peça rígida. Se o ombro estivesse em zero, a ponta apareceria em $(l_1+l_2\cos b,\;l_2\operatorname{sen}b)$, em um certo ângulo. Mas você quer que ela apareça na direção do alvo. O ombro gira a diferença:

$$
a=\operatorname{atan2}(y,x)-\operatorname{atan2}(l_2\operatorname{sen}b,\;l_1+l_2\cos b)
$$

## Um alvo de verdade

Elos de 1 m e alvo em (1; 0,8) m. O quadrado da distância é 1,64. Então $\cos b=(1,64-2)/2=-0,18$. O arco cosseno dá **100,4°**: cotovelo bem dobrado, um pouco além do ângulo reto. A direção do alvo é 38,7° e, com os elos iguais, a ponta "rígida" aparece na metade da dobra, em 50,2°. O ombro fica em 38,7° − 50,2° = **−11,5°**. Na outra solução, 38,7° + 50,2° dá **88,8°** com todas as casas decimais.

![As duas posturas chegam ao mesmo alvo. Uma é o reflexo da outra na linha pontilhada que liga o ombro ao alvo.](/midia/dois-cotovelos.png)

Mude o alvo e troque de cotovelo:

<cena-3d nome="dois-cotovelos"></cena-3d>

```python
import numpy as np

def direta(a, b, elo1=1.0, elo2=1.0):
    return np.array([elo1 * np.cos(a) + elo2 * np.cos(a + b),
                     elo1 * np.sin(a) + elo2 * np.sin(a + b)])

def inversa(x, y, elo1=1.0, elo2=1.0):
    """Devolve as duas posturas (a, b), em radianos."""
    cosseno = (x**2 + y**2 - elo1**2 - elo2**2) / (2 * elo1 * elo2)
    if abs(cosseno) > 1 + 1e-9:
        raise ValueError("alvo fora do alcance")
    if np.hypot(x, y) < 1e-9:
        raise ValueError("alvo no ombro: infinitas posturas")
    cosseno = np.clip(cosseno, -1, 1)
    posturas = []
    for sinal in (1, -1):
        seno = sinal * np.sqrt(1 - cosseno**2)
        b = np.arctan2(seno, cosseno)
        a = np.arctan2(y, x) - np.arctan2(elo2 * seno, elo1 + elo2 * cosseno)
        posturas.append((a, b))
    return posturas

for a, b in inversa(1.0, 0.8):
    print(f"a = {a:+.5f} rad ({np.degrees(a):+6.1f}°)   b = {b:+.5f} rad ({np.degrees(b):+6.1f}°)   volta em {direta(a, b).round(6)}")

for alvo in [(3, 0), (0, 0)]:
    try:
        inversa(*alvo)
    except ValueError as motivo:
        print(alvo, "->", motivo)
```

Saída:

```
a = -0.20115 rad ( -11.5°)   b = +1.75178 rad (+100.4°)   volta em [1.  0.8]
a = +1.55063 rad ( +88.8°)   b = -1.75178 rad (-100.4°)   volta em [1.  0.8]
(3, 0) -> alvo fora do alcance
(0, 0) -> alvo no ombro: infinitas posturas
```

O teste de ouro da cinemática inversa é este "volta em": jogue os ângulos na direta e veja se o alvo reaparece. Um alvo só pode dar sorte, então vale sortear mil, com elos diferentes:

```python
sorteio = np.random.default_rng(3)
pior = 0
for a, b in sorteio.uniform(-np.pi, np.pi, (1000, 2)):
    alvo = direta(a, b, 0.4, 0.25)
    for postura in inversa(*alvo, 0.4, 0.25):
        pior = max(pior, np.linalg.norm(direta(*postura, 0.4, 0.25) - alvo))
print(f"pior erro em 1000 alvos: {pior:.1e} m")
```

Saída:

```
pior erro em 1000 alvos: 3.1e-16 m
```

O último dígito do seu computador pode variar; o que importa é ser desprezível.

## Qual dos dois cotovelos?

A matemática não escolhe por você. Escolha pelo mundo: um cotovelo bate na mesa, o outro estoura o limite do motor, ou simplesmente um está mais perto da postura atual. Em um movimento contínuo, o critério é ficar perto. Se o programa pular de uma solução para a outra no meio do caminho, o braço inteiro chicoteia.

Aqui a ponta desce uma linha reta vertical de 1,6 m em 80 passos, sempre escolhendo a postura mais próxima:

```python
atual = np.array([0.3, 1.2])      # onde as juntas estão agora (rad)

def mais_perto(posturas, atual):
    def distancia(postura):
        diferenca = np.array(postura) - atual
        return np.linalg.norm(np.arctan2(np.sin(diferenca), np.cos(diferenca)))
    return min(posturas, key=distancia)

maior_salto = 0
for y in np.linspace(0.8, -0.8, 81):
    nova = np.array(mais_perto(inversa(1.0, y), atual))
    if y < 0.8:
        maior_salto = max(maior_salto, np.abs(nova - atual).max())
    atual = nova
print("postura final:", atual.round(3), "  maior passo de junta:", round(np.degrees(maior_salto), 2), "graus")
```

Saída:

```
postura final: [-1.551  1.752]   maior passo de junta: 1.24 graus
```

Nenhuma junta precisou girar mais que 1,24° por passo. As diferenças de ângulo passam pelo `arctan2` para que 179° e −179° contem como vizinhos.

**Mude e preveja:** comece com `atual = np.array([1.5, -1.2])`. Qual será o sinal do cotovelo no fim?

<details>

<summary>O que aconteceu aqui</summary>

Negativo: o cotovelo termina em −1,75 rad. O método anda em passos pequenos e fica do lado em que começou. Quer o outro cotovelo? Comece do outro lado.

</details>

## Quando a conta fica esquisita

Três lugares merecem respeito.

Na **borda do alcance**, o braço está esticado e os dois cotovelos viram um só. O cosseno vale 1, mas o arredondamento pode dar 1,0000000001 e a raiz quadrada explode. Por isso o `np.clip`.

**Bem perto da borda**, mover a ponta um tiquinho exige girar muito as juntas. A posição tem solução, mas a velocidade fica cara. O porquê está em [Jacobiano e singularidades](/bracos/jacobiano/).

No **ombro**, com elos iguais, o braço dobrado fecha sobre si e a ponta cai no eixo. Qualquer ângulo de ombro serve. O programa avisa em vez de inventar um.

## Onde isso falha

Essa solução fechada existe porque são duas juntas e um alvo de dois números. Com três ou mais juntas pode haver infinitas posturas; com seis, a conta fechada só sai para geometrias especiais. Nesses casos se usa um método iterativo, que empurra as juntas pouco a pouco na direção certa. Ele precisa do Jacobiano, que vem a seguir.

![Os dois elos e o arco que a ponta faz quando só o cotovelo gira: mexer no cotovelo muda a distância até o ombro. A numeração na imagem é de uma edição anterior.](/midia/a08.png)

O vídeo [HD-02-Jacobiano.mp4](/midia/hd-02-jacobiano.mp4) começa por essa cena e já dá um gostinho do que vem.

## Treino rápido

1. Elos de 1 m e alvo a 2 m do ombro. Quanto dobra o cotovelo?
2. Elos de 1 m e alvo a √2 m. Qual a dobra?
3. Elos de 1 m e alvo a 2,5 m. Quantas soluções?
4. Deu cos b = 0,5. Quais os ângulos?
5. Qual o jeito mais rápido de testar a resposta?

<details>

<summary>Respostas do treino</summary>

1. Nada: b = 0. As duas posturas viram uma.
2. cos b = 0, então b = ±90°.
3. Nenhuma. O cosseno passaria de 1.
4. +60° e −60°.
5. Jogar os ângulos na cinemática direta e ver se o alvo reaparece.

</details>

## Exercícios

**1.** Elos de 0,3 m, alvo em (0,3; 0,3) m. Ache as duas posturas sem calculadora.

**2.** Elos de 1 m. Qual a dobra do cotovelo para alcançar um ponto a 1 m do ombro?

**3.** Elos de 1 m e alvo em (1,999; 0) m, a 1 mm do alcance máximo. Quanto o cotovelo ainda está dobrado?

**4.** Seu robô tem $b$ limitado entre 0° e 150°. Que postura sobra? Que alvos deixam de ser alcançáveis?

<details>

<summary>Resposta 1</summary>

O quadrado da distância é 0,18 e l₁² + l₂² também é 0,18, então cos b = 0 e b = ±90°. As posturas são **(0°, 90°)** e **(90°, −90°)**: os dois lados de um quadrado.

</details>

<details>

<summary>Resposta 2</summary>

O triângulo é equilátero. cos b = (1 − 2)/2 = −1/2, logo b = **±120°**. É 120°, e não 60°, porque b se mede do prolongamento do primeiro elo.

</details>

<details>

<summary>Resposta 3</summary>

b = 2·acos(0,9995) = **3,6°**, com 1,8° no ombro. Um milímetro na ponta custou 3,6° no cotovelo.

</details>

<details>

<summary>Resposta 4</summary>

Só a de b positivo. Perde-se o miolo: com b = 150° e elos de 1 m, a menor distância é √(2 + 2 cos 150°) = 0,518 m. Tudo mais perto que isso fica inalcançável.

</details>

**Próximo:** [4.5 · Jacobiano e singularidades](/bracos/jacobiano/)
