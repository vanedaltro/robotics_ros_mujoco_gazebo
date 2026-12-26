---
title: "9.22 · Da simulação à bancada"
description: "No simulador, o motor obedece como um anjo. Na bancada, ele responde mais devagar, engasga ao inverter e termina num lugar que ninguém pediu. A vontade é sair girando…"
---

No simulador, o motor obedece como um anjo. Na bancada, ele responde mais devagar, engasga ao inverter e termina num lugar que ninguém pediu. A vontade é sair girando os ganhos.

Segura a chave de fenda. Primeiro descubra se o seu **modelo** prevê medições que ele nunca viu. Neste capítulo você ajusta um motor a partir de um registro, testa a previsão do jeito difícil e depois mede um robô inteiro andando em quadrado. Os dados do motor são de uma bancada **virtual**; os do quadrado vêm de um experimento físico publicado.

**Antes de começar:** [Identificação de parâmetros](/estimacao/identificacao/), [Mínimos quadrados e SVD](/matematica/minimos-quadrados/), [Odometria e o erro que se acumula](/robos-moveis/odometria/) e [Tempo real, SIL e HIL](/robo-real/tempo-real/).

## Um motor em dois números

Hipótese simples: o comando $u$, entre −1 e 1, produz uma velocidade $\omega$ que se aproxima aos poucos do valor final.

$$
J\dot\omega+b\,\omega=k_u u,\qquad \tau=\frac{J}{b},\qquad K=\frac{k_u}{b}
$$

$K$ é a velocidade final por unidade de comando, em rad/s. $\tau$ é a constante de tempo, em segundos. Com comando constante durante um passo $h$, a distância até o valor final encolhe por $e^{-h/\tau}$. Daí a versão em passos:

$$
\omega_{k+1}=a\,\omega_k+b_d\,u_{k-d},\qquad a=e^{-h/\tau},\qquad b_d=K(1-a)
$$

O $d$ é um possível atraso extra, em passos.

**Na mão.** Com $h=0{,}01$ s, um ajuste deu $a=0{,}95$ e $b_d=0{,}9$. Então $K=0{,}9/0{,}05=18$ e $\tau=-0{,}01/\ln0{,}95=0{,}195$ s.

Um limite importante: só aparecem as **razões** $J/b$ e $k_u/b$. Dobre $J$, $b$ e $k_u$ juntos, e a velocidade é idêntica. Para separar os três, é preciso medir torque ou inércia por outro caminho.

## Ajustar num trecho, testar em outro

A bancada virtual gera 20 s de dados, a 100 medições por segundo. Os 12 primeiros, com comando em degraus, servem para ajustar. Os 8 finais, com ondas suaves, ficam trancados para o teste.

Cada linha da regressão diz "a próxima velocidade é $a$ vezes a atual mais $b_d$ vezes o comando". Testamos cinco atrasos e ficamos com o de menor erro **no trecho de ajuste**.

```python
import numpy as np

H = 0.01
K_REAL, TAU_REAL = 18.0, 0.14
rng = np.random.default_rng(76)

# bancada virtual: 12 s de degraus para ajustar, 8 s de ondas para testar
t = np.arange(2000) * H
degraus = np.repeat(rng.uniform(-0.8, 0.8, 24), 50)
ondas = 0.65 * np.sin(2.3 * t[1200:]) + 0.18 * np.cos(8 * t[1200:])
u = np.concatenate([degraus, ondas])
a_real = np.exp(-H / TAU_REAL)
w = np.zeros(2000)
for k in range(1999):
    w[k + 1] = a_real * w[k] + (1 - a_real) * K_REAL * u[k]
y = w + rng.normal(0, 0.06, 2000)

# ajuste: y[k+1] = a y[k] + b u[k - atraso]
N = 1200
melhor = None
for atraso in range(5):
    alvo = y[5:N]
    linhas = np.column_stack([y[4:N - 1], u[4 - atraso:N - 1 - atraso]])
    (a, b), *_ = np.linalg.lstsq(linhas, alvo)
    erro = np.mean((linhas @ [a, b] - alvo) ** 2)
    print(f"atraso {atraso}   erro de um passo {np.sqrt(erro):.4f} rad/s")
    if melhor is None or erro < melhor[0]:
        melhor = erro, atraso, a, b
_, atraso, a, b = melhor
print(f"escolhido: atraso {atraso}   K = {b / (1 - a):.3f}   tau = {-H / np.log(a):.5f} s")
```

```text
atraso 0   erro de um passo 0.0838 rad/s
atraso 1   erro de um passo 0.1249 rad/s
atraso 2   erro de um passo 0.1554 rad/s
atraso 3   erro de um passo 0.1808 rad/s
atraso 4   erro de um passo 0.2028 rad/s
escolhido: atraso 0   K = 17.987   tau = 0.13927 s
```

Os valores verdadeiros eram 18 e 0,14. Muito bom. Mas não relaxe com $\tau$: a derivada dele é

$$
\frac{d\tau}{da}=\frac{h}{a\,(\ln a)^2}
$$

Com $a$ perto de 1, o logaritmo é quase zero, e um errinho em $a$ vira um errão em $\tau$. Além disso, a velocidade com ruído também aparece do lado direito da regressão, o que puxa o resultado para um lado. Repita o ensaio e compare.

## A previsão livre

Agora o teste do jeito difícil. O modelo recebe a última velocidade do ajuste e só os comandos. Daí em diante, ele se alimenta das **próprias** previsões, sem espiar as medições.

```python
def prever(a, b, atraso):
    previsto = y.copy()
    for k in range(N - 1, 1999):
        previsto[k + 1] = a * previsto[k] + b * u[k - atraso]
    return previsto[N:]

def rmse(previsto):
    return np.sqrt(np.mean((y[N:] - previsto) ** 2))

print(f"previsão livre, modelo ajustado:   {rmse(prever(a, b, atraso)):.4f} rad/s")
a_errado = np.exp(-H / 0.20)
b_errado = 18 * (1 - a_errado)
print(f"previsão livre, tau errado (0,20): {rmse(prever(a_errado, b_errado, 0)):.4f} rad/s")
um_passo = a_errado * y[N - 1:-1] + b_errado * u[N - 1:-1]
print(f"um passo à frente, tau errado:     {rmse(um_passo):.4f} rad/s")
```

```text
previsão livre, modelo ajustado:   0.0613 rad/s
previsão livre, tau errado (0,20): 1.0819 rad/s
um passo à frente, tau errado:     0.1043 rad/s
```

RMSE é a raiz da média dos quadrados dos erros. O modelo ajustado erra 0,061, praticamente o ruído do sensor, 0,06.

E olhe as duas últimas linhas. Um modelo com $\tau$ mais de 40% errado parece decente quando prevê só um passo, porque a cada passo ganha a medição de presente. Na previsão livre, o erro aparece dez vezes maior. Quando alguém mostrar uma curva colada nos dados, pergunte qual das duas é.

Aqui você faz o ajuste na mão. O motor é o mesmo; o sorteio do ruído é outro.

<cena-3d nome="previsao-livre"></cena-3d>

![Velocidade medida e previsão livre praticamente sobrepostas](/midia/p76.png)

*Verde: medição sintética. Dourado: previsão livre. As linhas quase se cobrem. O "76" é de uma edição anterior.* [Animação 2D](/midia/p76.mp4)

![Dois eixos lado a lado, com marcas do ângulo integrado](/midia/t76.png)

*Os ângulos de cada eixo, somando as velocidades. Um erro pequeno e constante de velocidade vira diferença de ângulo que cresce.* [Animação 3D](/midia/t76.mp4)

Depois, olhe **onde** o erro mora. Concentrado na inversão de sentido? Suspeite de folga, atrito ou zona morta. Crescendo com o tempo? Aquecimento ou bateria. São pistas para o próximo ensaio, não sentenças.

## O seu registro

Na bancada, grave três colunas: tempo, comando **aplicado** e velocidade medida. Com um encoder de $C$ contagens por volta:

$$
\hat\omega_k=\frac{2\pi}{C}\cdot\frac{n_k-n_{k-1}}{t_k-t_{k-1}}
$$

Use o intervalo **medido**, não o que você pediu. Trate a volta do contador ao zero. Guarde os dados brutos, a versão do firmware, a redução e a carga. Se faltar um trecho, separe em dois; não invente o meio.

O [Projetos-71-76.zip](/midia/projetos-71-76.zip) tem o leitor pronto: `python p76.py meu_registro.csv`, com cabeçalho `t,u,y`, comando entre −1 e 1 e uma linha a cada 10 ms. O pacote também traz `bancada.py`, em que as mensagens somem de 2,50 a 2,64 s. A última leitura válida é de 2,49 s; após quatro ciclos sem novidade, em 2,53 s, o programa pede comando zero; e uma fila de dois ciclos só entrega esse zero em 2,55 s. Seu robô continua obedecendo à última ordem durante esses 60 ms.

## Agora o robô inteiro

Um robô diferencial percorre um quadrado e jura que voltou à origem. A trena diz outra coisa. A culpa é do diâmetro das rodas, da distância entre elas ou do piso?

Partindo da odometria, com raios $R_E$ e $R_D$ e bitola $d$:

$$
\Delta s_E=R_E\Delta\phi_E,\qquad\Delta s_D=R_D\Delta\phi_D,\qquad\Delta\psi=\frac{\Delta s_D-\Delta s_E}{d}
$$

Quanto o rumo muda se cada parâmetro estiver um pouco errado? Derivando:

$$
\delta\Delta\psi\approx-\frac{\Delta\phi_E}{d}\,\delta R_E+\frac{\Delta\phi_D}{d}\,\delta R_D-\frac{\Delta\psi}{d}\,\delta d
$$

Leia como um detetive:

- **Na reta**, $\Delta\psi=0$ e a bitola some. Raios diferentes entortam o caminho.
- **No giro parado**, a bitola errada aparece com força.
- Fazendo o quadrado **nos dois sentidos**, os dois erros deixam assinaturas diferentes.

```python
def quadrado(sentido, raio_e, raio_d, bitola):
    REAL_E, REAL_D, BITOLA_REAL = 0.0498, 0.0502, 0.302
    x = y = rumo = 0.0
    for lado in range(4):
        for avanco, giro, partes in [(4.0, 0.0, 80), (0.0, sentido * np.pi / 2, 20)]:
            # quanto cada roda gira, segundo a geometria do programa
            gira_e = (avanco - bitola * giro / 2) / raio_e / partes
            gira_d = (avanco + bitola * giro / 2) / raio_d / partes
            # o que acontece no chão, com a geometria real
            arco_e, arco_d = gira_e * REAL_E, gira_d * REAL_D
            dpsi = (arco_d - arco_e) / BITOLA_REAL
            ds = (arco_d + arco_e) / 2 * np.sinc(dpsi / (2 * np.pi))
            for _ in range(partes):
                x += ds * np.cos(rumo + dpsi / 2)
                y += ds * np.sin(rumo + dpsi / 2)
                rumo += dpsi
    return x, y

for nome, geometria in {"nominal": (0.05, 0.05, 0.30), "corrigida": (0.0498, 0.0502, 0.302)}.items():
    for sentido in (1, -1):
        x, y = quadrado(sentido, *geometria)
        print(f"{nome:9}  sentido {sentido:2}   termina a ({100 * x:6.1f}, {100 * y:6.1f}) cm da origem")
```

```text
nominal    sentido  1   termina a (  85.3,  -57.0) cm da origem
nominal    sentido -1   termina a ( -73.4, -117.7) cm da origem
corrigida  sentido  1   termina a (   0.0,   -0.0) cm da origem
corrigida  sentido -1   termina a (   0.0,    0.0) cm da origem
```

Rodas com 0,2 mm de erro cada, bitola com 2 mm, e o robô termina a mais de **um metro** depois de 16 m. O fechamento perfeito com a geometria corrigida é só teste de conta: piso ideal, sem escorregar.

<cena-3d nome="quadrado-torto"></cena-3d>

(O `np.sinc` transforma arco em corda; ele já multiplica por $\pi$ por dentro, daí a divisão por $2\pi$.)

![Dois percursos quadrados em perspectiva: um fecha, o outro termina deslocado](/midia/t82.png)

*Dourado: geometria nominal. Verde: corrigida. O "82" é de uma edição anterior.* [Animação 3D](/midia/t82.mp4)

## Medir sem esconder a bagunça

Meça a posição final com algo **independente** da odometria: trena e marcas no chão, ou uma câmera calibrada. Sempre o mesmo ponto do chassi e os mesmos eixos.

Repita em cada sentido. Calcule o centro dos erros de cada sentido e fique com o mais distante da origem:

$$
\mu_s=\frac1{n_s}\sum_i e_{s,i},\qquad E=\max\left(\|\mu_{hor}\|,\ \|\mu_{anti}\|\right)
$$

Essa é a ideia do método UMBmark. Juntar os dois sentidos numa média só poderia cancelar erros opostos e dar um zero mentiroso.

```python
def erro_sistematico(erros):
    centros = [np.mean(lista, axis=0) for lista in erros.values()]
    return max(np.linalg.norm(centro) for centro in centros)

erros = {
    "horário":      np.array([[20, 0], [40, 0]]),
    "anti-horário": np.array([[0, 20], [0, 12]]),
}
for sentido, lista in erros.items():
    print(f"{sentido:13} centro {lista.mean(axis=0)} mm   desvio {lista.std(axis=0, ddof=1).round(1)} mm")
print(f"erro sistemático: {erro_sistematico(erros):.0f} mm")
print(f"maior erro individual: {max(np.linalg.norm(e, axis=1).max() for e in erros.values()):.0f} mm")
antes = np.array([317, 349, 310, 310, 310, 403, 423, 232])
depois = np.array([21, 32, 31, 14, 26, 35, 20, 12])
print("redução (%):", (100 * (1 - depois / antes)).round(1))
print("mediana:", np.median(100 * (1 - depois / antes)).round(2))
```

```text
horário       centro [30.  0.] mm   desvio [14.1  0. ] mm
anti-horário  centro [ 0. 16.] mm   desvio [0.  5.7] mm
erro sistemático: 30 mm
maior erro individual: 40 mm
redução (%): [93.4 90.8 90.  95.5 91.6 91.3 95.3 94.8]
mediana: 92.49
```

Informe também o desvio e o maior erro individual. Se a tarefa tolera 35 mm, os 30 de erro sistemático passam, mas uma das voltas errou 40. A média das repetições fica mais certa quando você repete; o erro de uma trena torta, não.

## Um experimento de verdade

Os números `antes` e `depois` acima são **reais**, medidos em mm num robô físico por Borenstein e Feng, em [Correction of Systematic Odometry Errors in Mobile Robots, 1995](https://johnloomis.org/ece445/topics/odometry/borenstein/paper59.pdf), tabela I.

![Barras com o erro antes e depois da calibração em oito experiências](/midia/p82.png)

*Dourado: antes. Verde: depois do último ajuste, em mm. O "82" é de uma edição anterior.* [Animação 2D](/midia/p82.mp4)

Leia com cuidado. A sétima experiência teve **dois** ajustes: 423 caiu para 66 e depois para 20. As experiências 3, 4 e 5 partem da mesma medição inicial, então não são oito provas independentes. E a tabela traz só resumos; não dá para recuperar a dispersão de cada volta.

Para os seus dados: `python p82.py erros.csv`, do [Projetos-77-82.zip](/midia/projetos-77-82.zip), com cabeçalho `sentido,dx_mm,dy_mm` e −1 para horário. Escolha a tolerância **antes** de olhar o resultado, alterne os sentidos e use uma série para ajustar e outra para validar.

## Onde isso falha

- **Melhorou só no quadrado.** Teste também uma curva contínua, uma reta de outro tamanho e outro piso.
- **Piorou com carga.** O pneu amassou e o raio efetivo mudou.
- **Piorou só nas curvas rápidas.** Provavelmente escorregou, e nenhuma calibração de geometria conserta isso.
- **O ganho é de qual eixo?** O valor medido no eixo do motor não vale na roda sem passar pela redução.

## Experimento

No motor, coloque um atraso real de 2 passos na geração dos dados, trocando `u[k]` por `u[k - 2]` a partir de `k = 2`. O ajuste descobre? E o que acontece com $\tau$ se você proibir atrasos no modelo?

<details>

<summary>O que aconteceu aqui</summary>

Descobre: escolhe atraso 2, com $K=17{,}99$ e $\tau=0{,}139$ s, praticamente os valores certos.

Se você deixar só o atraso 0, ele responde $\tau=0{,}181$ s. A demora existe, e o modelo a guarda no único lugar que sobrou. O erro de um passo denuncia: 0,144 contra 0,084.

</details>

## Treino rápido

1. Um ajuste deu $a=0{,}9$ e $b_d=1$. Quanto vale $K$?
2. Com $h=0{,}01$ s, quanto vale $\tau$?
3. A bitola está errada. O robô entorta na reta?
4. A curva do modelo cobre os dados. Que pergunta você faz?
5. O erro é de 30 cm para a direita em um sentido e 30 cm para a esquerda no outro. A média dá zero. O robô está calibrado?

<details>

<summary>Respostas do treino</summary>

1. 1/(1 − 0,9) = 10.
2. −0,01/ln 0,9 = 0,095 s.
3. Não. Ela só aparece quando ele gira.
4. É previsão de um passo ou previsão livre?
5. Não. Calcule cada sentido separado e fique com o maior: 30 cm.

</details>

## Exercícios

**1.** Um encoder tem 2048 contagens por volta. Qual a velocidade com 32 contagens em 10 ms? E a resolução?

<details>

<summary>Resposta 1</summary>

$2\pi\times32/(2048\times0{,}01)=9{,}817$ rad/s. Uma contagem vale 0,307 rad/s. Uma janela maior melhora a resolução e aumenta o atraso.

</details>

**2.** Em `bancada.py`, a fila passa a cinco ciclos. Quando o zero é aplicado, e quanto tempo depois da última leitura?

<details>

<summary>Resposta 2</summary>

A detecção continua em 2,53 s. Cinco ciclos de 10 ms levam a 2,58 s. Desde 2,49 s são 90 ms.

</details>

**3.** A roda direita é 0,4 mm maior em raio que a esquerda. Bitola 0,302 m, 80 rad em cada roda. Quanto o rumo muda?

<details>

<summary>Resposta 3</summary>

Diferença de arcos: $0{,}0004\times80=0{,}032$ m. Dividindo por 0,302: 0,106 rad, uns 6,1°. As duas rodas giraram exatamente o mesmo.

</details>

**4.** Na sétima experiência, calcule as reduções de 423 para 66 e de 423 para 20. Por que não somar?

<details>

<summary>Resposta 4</summary>

$84{,}4\%$ e $95{,}3\%$, ambas sobre o valor inicial. A segunda já contém a primeira. De 66 para 20, a melhora é de 69,7% sobre o valor do meio.

</details>

**Próximo:** [9.23 · Falhas de sensores e atuadores](/robo-real/falhas/)
