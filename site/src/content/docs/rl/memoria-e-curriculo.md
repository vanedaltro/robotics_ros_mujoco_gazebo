---
title: "8.15 · R180 · Memória, currículo e professor"
description: "A rede única do R180 equilibra, anda, gira e agacha. E estaciona a 5 cm de onde eu mandei. No fim da prova, o PID, velho de guerra, chega a 1,4 cm. Passei a rede por três remédios…"
---

A rede única do R180 equilibra, anda, gira e agacha. E estaciona a 5 cm de onde eu mandei. No fim da prova, o PID, velho de guerra, chega a 1,4 cm. Passei a rede por três remédios famosos para resolver isso. Dois deles pioraram a posição. Quer adivinhar quais?

**Antes de começar:** [R180 · Uma rede para rodas e pernas](/rl/rede-unica/), [PID passo a passo e anti-windup](/controle/pid/) e [PPO por dentro](/rl/ppo/).

## Primeiro remédio: memória

Desloque o centro de massa do corpo 2 mm para a frente (uma bateria fora do lugar faz isso), sem contar a ninguém, e peça ao robô para ficar parado:

![Quanto falta para o ponto, ao longo do tempo](/midia/r180-falta-para-o-ponto.png)

_Quem soma o erro volta ao ponto; quem não soma estaciona fora. Leonardo Araujo dos Santos, CC BY 4.0._

A rede sem memória para a 44 mm. O LQR, a 20 mm. Os dois que acumulam o erro ficam a menos de 1 mm. Por quê?

Pense num carrinho com força F = −kx − cv e um piso torto que empurra com aceleração d. Parado, v = 0 e a soma tem de ser zero: d − kx = 0, logo x = d/k. Para fazer força, ele **precisa** do erro. Enxergar o erro não adianta, porque a mesma foto gera sempre a mesma força.

Agora some o erro ao longo do tempo e use a soma também. Enquanto sobrar erro, a soma cresce e a força aumenta. Ela só para quando x = 0. É o I do PID, com outro crachá.

![O mesmo carrinho num piso torto](/midia/r180-com-e-sem-memoria.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

**À mão:** d = 0,4 m/s² e k = 4 s⁻² dão x = 10 cm. O programa logo abaixo confere, e já traz o segundo remédio de carona.

Puxe o piso para um lado e para o outro. Depois segure os dois carrinhos fora do ponto, espere e solte:

<cena-3d nome="carrinho-com-memoria"></cena-3d>

### Quantas leituras a memória precisa?

*Pode pular na primeira leitura.*

Somar o erro é o jeito preguiçoso. O jeito esperto é **deduzir** o empurrão. Se apliquei a aceleração $u$ e a velocidade mudou de um jeito que $u$ não explica, a sobra é o piso:

$$
\hat d=\frac{v_{t+1}-v_t}{\Delta t}-u_t
$$

**Na mão.** Apliquei 0,5 m/s² durante 0,02 s, então a velocidade devia subir 0,010 m/s. Subiu 0,018. Sobrou 0,008, e $0{,}008/0{,}02=0{,}4$ m/s²: é o piso.

Uma sobra só não presta, porque a velocidade medida tem ruído, e dividir por $\Delta t$ aumenta esse ruído. Tire a média de $N$ sobras seguidas e acontece uma coisa bonita: as velocidades do meio se cancelam, e ficam só a primeira e a última. Com ruído $\sigma$ em cada uma, o erro típico é

$$
\frac{\sqrt2\,\sigma}{N\,\Delta t}
$$

Com ruído de 0,02 m/s, um passo de 0,02 s erra por 1,41 m/s². Cinquenta passos erram por 0,028. O programa confere:

```python
import numpy as np

dt, sigma, d = 0.02, 0.02, 0.4                   # s, m/s de ruído na velocidade, m/s² do piso
rng = np.random.default_rng(0)

def palpite(N, ensaios=20000):
    """Adivinha d com N passos: o que mudou na velocidade e a força não explica."""
    forca = rng.uniform(-1, 1, (ensaios, N))
    v = np.c_[np.zeros(ensaios), np.cumsum((forca + d) * dt, axis=1)]
    lida = v + sigma * rng.standard_normal(v.shape)
    return (np.diff(lida, axis=1) / dt - forca).mean(axis=1)

for N in (1, 5, 10, 25, 50, 100):
    p = palpite(N)
    print(f"{N:3} passos ({N * dt:4.2f} s)   erro medido {p.std():.3f}   conta {np.sqrt(2) * sigma / (N * dt):.3f} m/s²")
```

```text
  1 passos (0.02 s)   erro medido 1.424   conta 1.414 m/s²
  5 passos (0.10 s)   erro medido 0.283   conta 0.283 m/s²
 10 passos (0.20 s)   erro medido 0.142   conta 0.141 m/s²
 25 passos (0.50 s)   erro medido 0.057   conta 0.057 m/s²
 50 passos (1.00 s)   erro medido 0.028   conta 0.028 m/s²
100 passos (2.00 s)   erro medido 0.014   conta 0.014 m/s²
```

O piso empurra 0,4 m/s². Com uma leitura, o erro é três vezes maior que isso: é chute. Com 10, dá para desconfiar. Com 50, um segundo de história, o erro cai para 7% do que se procura. Dobrou o histórico, caiu pela metade.

Isso ajuda a escolher o tamanho da memória de uma rede: ela precisa enxergar tempo suficiente para o desvio aparecer acima do ruído. E tem o outro lado: se o piso mudar no meio da janela, a média mistura o antigo com o novo.

## Segundo remédio: currículo

Ninguém aprende a nadar sendo jogado no mar com ressaca. Se todo empurrão do treino é forte demais, todas as tentativas caem e todas recebem a mesma nota. Nota igual não ensina nada:

![Três controles diferentes, a mesma queda, a mesma nota](/midia/r180-mesma-nota-zero.gif)

_Leonardo Araujo dos Santos, CC BY 4.0._

Currículo é começar fácil e apertar aos poucos. Cada robô simulado tem um nível, que multiplica o tamanho dos sorteios. Deu certo, sobe 0,03. Caiu, desce 0,10.

Onde isso para? Pense em quatro tentativas: três acertos sobem 0,09, e um tombo desce 0,10. Quase empata. Então o robô vai morar perto de três acertos em quatro.

Com letras, seja p a chance de sucesso. O nível sobe em média 0,03p e desce 0,10(1 − p). Empate quando 0,03p = 0,10(1 − p), ou

$$
p=\frac{0{,}10}{0{,}03+0{,}10}=77\% .
$$

O robô passa o treino acertando três em cada quatro. Difícil o bastante para ensinar, fácil o bastante para não desistir.

<cena-3d nome="escada-do-curriculo"></cena-3d>

A curva é o aluno: quanto mais difícil, menos ele acerta. As barras embaixo mostram onde a bolinha passa o tempo. Ninguém programou o nível 1,1. Ele sai do preço do acerto e do preço do tombo.

```python
import numpy as np

dt, k, c = 0.02, 4.0, 3.0

def carrinho(desnivel, usa_memoria, tempo=8.0):
    x = v = soma = 0.0
    for _ in range(round(tempo / dt)):
        soma = np.clip(soma + x * dt, -0.5, 0.5)          # memória com limite
        forca = -k * x - c * v - (3.0 * soma if usa_memoria else 0.0)
        v += (forca + desnivel) * dt
        x += v * dt
    return 100 * x

for d in (0.4, -0.2):
    print(f"desnível {d:+.1f}: conta d/k {100 * d / k:+5.1f} cm   sem memória {carrinho(d, False):+5.1f}   com memória {carrinho(d, True):+5.1f}")

def proximo_nivel(nivel, deu_certo, sobe=0.03, desce=0.10):
    return float(np.clip(nivel + (sobe if deu_certo else -desce), 0.3, 1.6))

rng = np.random.default_rng(0)
nivel, historico = 0.3, []
for ensaio in range(4000):                                # aluno de mentira: aguenta até perto de 1,2
    chance = 1 / (1 + np.exp(12 * (nivel - 1.2)))
    deu_certo = rng.uniform() < chance
    nivel = proximo_nivel(nivel, deu_certo)
    historico.append((nivel, deu_certo))
final = np.array(historico[1000:], float)
print(f"nível médio {final[:, 0].mean():.2f}, sucesso {100 * final[:, 1].mean():.0f}%, conta 0,10/0,13 = {100 * 0.10 / 0.13:.0f}%")
```

Saída:

```text
desnível +0.4: conta d/k +10.0 cm   sem memória +10.0   com memória  +0.1
desnível -0.2: conta d/k  -5.0 cm   sem memória  -5.0   com memória  -0.0
nível médio 1.09, sucesso 77%, conta 0,10/0,13 = 77%
```

E o currículo ajuda a aprender? Num pêndulo com motor fraco, treinei 20 vezes de cada jeito. Aqui o aprendizado **não é PPO**: o programa sorteia candidatos, guarda os melhores e repete em volta deles, só com NumPy. A prova é sempre a difícil:

```python
import numpy as np

W2, FORCA, DT = 9.0, 6.0, 0.02                    # pêndulo invertido com motor limitado
DIFICIL = 1.55                                    # rad/s de empurrão na prova

def aguenta(controles, empurroes):
    """Fração dos empurrões em que cada controle (linha) mantém o pêndulo em pé por 3 s."""
    kp, kd = np.asarray(controles).T[:, :, None]
    angulo = np.zeros((len(controles), len(empurroes)))
    taxa = angulo + empurroes
    vivo = np.ones_like(angulo, bool)
    for _ in range(150):
        motor = np.clip(-kp * angulo - kd * taxa, -FORCA, FORCA)
        taxa = np.where(vivo, taxa + (W2 * angulo + motor) * DT, 0.0)
        angulo = np.where(vivo, angulo + taxa * DT, 9.0)
        vivo &= abs(angulo) < 0.6
    return vivo.mean(1)

def treinar(com_curriculo, semente):
    rng = np.random.default_rng(semente)
    centro, largura = np.zeros(2), np.full(2, 1.5)
    nivel = 0.1 if com_curriculo else DIFICIL
    for _ in range(40):
        tentativas = centro + largura * rng.standard_normal((40, 2))
        empurroes = nivel * rng.choice((-1, 1), 6) * rng.uniform(0.7, 1, 6)
        notas = aguenta(tentativas, empurroes)
        if notas.max() > notas.min():             # todas iguais: não há o que comparar
            melhores = tentativas[np.argsort(notas + 1e-6 * rng.uniform(size=40))[-8:]]
            centro, largura = melhores.mean(0), melhores.std(0) + 0.25
        sucesso = aguenta([centro], nivel * np.linspace(0.7, 1, 4))[0]
        if com_curriculo:
            fator = 1.15 if sucesso > 0.8 else 0.9 if sucesso < 0.5 else 1.0
            nivel = float(np.clip(nivel * fator, 0.1, DIFICIL))
    return aguenta([centro], DIFICIL * np.array([-1, -0.85, 0.85, 1]))[0]

print(f"limite físico: {FORCA / np.sqrt(W2):.1f} rad/s")
for nome, usa in (("direto no difícil", False), ("com currículo", True)):
    provas = [treinar(usa, semente) for semente in range(20)]
    print(f"{nome:18} passaram na prova {sum(p > 0.99 for p in provas):2d} de 20 treinos")
```

Saída:

```text
limite físico: 2.0 rad/s
direto no difícil  passaram na prova  0 de 20 treinos
com currículo      passaram na prova 16 de 20 treinos
```

![À esquerda, a dificuldade subindo; à direita, a prova difícil](/midia/r180-curriculo.png)

_Versão do projeto, com outro código: 14 de 20 treinos passaram. Leonardo Araujo dos Santos, CC BY 4.0._

Por que o treino direto não sai do lugar? Olhe o terreno que cada um enxerga:

<cena-3d nome="morro-que-foge"></cena-3d>

À esquerda, as tentativas nascem numa planície: todas tiram zero, e o morro está longe demais para alguém saber que ele existe. À direita, com empurrão fraco, o pé do morro fica perto o bastante para algumas tropeçarem nele. Quando ele recua, elas já estão em cima. De vez em quando uma semente fica para trás, como na conta de 16 em 20.

**Mude e preveja:** ponha `DIFICIL = 2.1`, acima do limite físico. O currículo salva alguém?

<details>

<summary>O que aconteceu aqui</summary>

Ninguém: 0 de 20 com currículo e 0 de 20 sem. Em 1,55 rad/s, o currículo salvava 16. Acima do limite, o motor não tem força para trazer o pêndulo de volta, e aula nenhuma muda isso.

</details>

## E no R180 simulado?

Nos exemplos, os dois remédios são lindos. Agora sim, PPO: os números daqui em diante vêm dos cadernos do projeto, não dos programas acima. No R180 completo, simulado no MuJoCo, com três sementes e três milhões de decisões cada, deu isto:

| Rede treinada do zero | Posição, mm | Perdas com sorteio 50% mais largo |
| --- | --- | --- |
| sem nada | 46 / 55 / 48 | 28 / 15 / 25% |
| só memória | **67 / 75 / 59** | 18 / 23 / 18% |
| só currículo | 57 / 52 / 59 | 13 / 18 / 23% |
| os dois | 69 / 67 / 72 | **10 / 15 / 8%** |

Vale olhar essa tabela duas vezes. Dei à rede exatamente a informação que faltava, e a posição **piorou**. Só com currículo, as perdas parecem cair, mas as três sementes se misturam com as de antes: [pode ser sorte](/matematica/estatistica/). Com os dois juntos a queda é clara, de 15 a 28% para 8 a 15%. Mais resistente, sim. Mais precisa, não. Ter a informação na entrada não obriga o PPO a descobrir como usá-la.

Tentei também enxergar mais longe (γ maior), rede maior, rede menor, recompensa mais apertada e um crítico que conhece o robô por dentro. Nada trouxe a precisão. Trate isso como diário de bordo: foram duas sementes por ideia, às vezes uma, em 40 robôs de validação, e essas redes não ficaram guardadas no projeto.

## Terceiro remédio: um professor

Talvez a rede consiga fazer, e só não ache o caminho. Então mostrei a resposta. O professor é uma dupla: o torque comum vem do LQR com soma, bom de posição; o giro e as pernas vêm da rede anterior, boa de rumo.

Copiar vídeo de motorista perfeito tem uma armadilha. O aluno nunca vê o carro torto na pista. No primeiro errinho, ele está num lugar que a aula não mostrou, erra mais e vai para o mato. A solução se chama **DAgger**:

1. o aluno dirige, errando à vontade;
2. em cada situação, o professor anota o que **ele** faria ali;
3. o aluno estuda todas as anotações, novas e antigas;
4. repita. Aqui foram 12 voltas de 100 ensaios.

No [próximo capítulo](/rl/acelerometro-e-professor/) tem uma cena em que você dá as aulas e vê o aluno voltar para a pista.

![O aluno dirige e o professor comenta](/midia/r180-aluno-e-professor.png)

_Diferença típica de 1,25 mN·m num torque típico de 3,53. Leonardo Araujo dos Santos, CC BY 4.0._

A posição caiu para 28 a 30 mm na validação. Aí soltei o PPO em cima do aluno formado, para lapidar. Ele **estragou** tudo: 45 a 47 mm. O crítico começava cru e dava palpite errado com muita convicção. Só parou de piorar com quatro mudanças:

- treinar primeiro o crítico, por 300 mil decisões, com a rede parada;
- explorar menos e dar passos menores;
- juntar quatro vezes mais dados por atualização;
- guardar 12 versões e escolher a melhor em robôs reservados só para isso.

![A estrela é a versão escolhida em cada semente](/midia/r180-escolha-da-versao.png)

_O ponto zero é só a imitação. Leonardo Araujo dos Santos, CC BY 4.0._

Repare na semente laranja: ela chega ao máximo cedo e depois desaba, terminando abaixo da própria imitação. A última versão de um treino não é a melhor. É só a última. No fim, o PPO rendeu de 9 a 18 pontos em uns 750. Quem trouxe a precisão foi o professor.

## A prova final

Cem robôs inéditos. E, por justiça, dei a mesma memória ao LQR e ao MPC. Dois avisos antes da tabela:

- **"Posição" é a média do caminho inteiro**, não só do fim. Por isso o PID aparece com 27,6 mm, e não com os 1,4 cm da abertura.
- **"LQR" aqui é o clássico ajustado do [8.14](/rl/rede-unica/)**, sem soma. Não é o LQR original do 8.12. "LQR + soma" é esse mesmo clássico com a memória.

| | Posição | Rumo | Perdas | Perdas com sorteio 50% mais largo |
| --- | --- | --- | --- | --- |
| PID | 27,6 mm | 1,7° | 0% | 48% |
| LQR | 31,6 mm | 2,2° | 0% | **21%** |
| LQR + soma | 28,1 mm | 1,9° | 0% | 25% |
| MPC + soma | **20,1 mm** | 1,5° | 1% | 49% |
| rede do capítulo anterior | 47,5 a 56,6 mm | 0,3 a 0,5° | 0 a 1% | 20 a 28% |
| só imitação | 32,2 a 32,7 mm | 0,5° | 0 a 1% | 33% |
| rede nova | 32,0 a 33,1 mm | **0,4°** | 0% | 27 a 35% |

![Posição, rumo e perdas de todos](/midia/r180-prova-final.png)

_"Rede do 18" é a do capítulo anterior. Leonardo Araujo dos Santos, CC BY 4.0._

A rede nova empatou com o LQR na posição e continua atrás de PID, LQR com soma e MPC. O rumo é dela, com o desconto do sensor simulado que não deriva. E, fora da faixa, ela parece um pouco menos resistente do que a antiga. O placar honesto: muito trabalho para um empate.

![Centro de massa 2 mm à frente e um empurrão, em quatro controles](/midia/r180-quatro-controles-empurrao.gif)

_Centro de massa 2 mm à frente e um empurrão. Terminam a 22, 0, 46 e 3 mm do ponto. Leonardo Araujo dos Santos, CC BY 4.0._

O código está em `sim/single_env.py`, no projeto.

## Onde isso falha

O aluno raramente passa muito do professor. E o empurrão lateral ainda não se resolveu aqui: a rede nova, treinada só no plano, perde de 20 a 32%, contra 12% do LQR. A que treinou com esse empurrão, no capítulo anterior, também perdia de 24 a 30%. Meu palpite na época era mecânica ou tempo de reação. Era outra coisa: a roda patina e o encoder mente. O [8.16](/rl/acelerometro-e-professor/) mostra a prova e o conserto. Também não testei se um treino mais longo resolveria.

## Treino rápido

1. O piso empurra 0,2 m/s² e k = 4 s⁻². Onde o carrinho sem memória estaciona?
2. Quadruplique o número de passos da memória. O que acontece com o erro do palpite?
3. O currículo sobe 0,05 no acerto e desce 0,05 no tombo. Em que taxa ele mora?
4. No DAgger, quem dirige e quem escreve a resposta?
5. O treino acabou. Uso a última versão da rede?

<details>
<summary>Respostas do treino</summary>

1. A $0{,}2/4=0{,}05$ m, ou 5 cm do ponto
2. Cai a um quarto
3. 50%, um acerto para cada tombo
4. O aluno dirige. O professor escreve o que faria em cada situação
5. Não. Use a que foi melhor em robôs reservados para essa escolha

</details>

## Exercícios

**1.** Um carrinho com k = 5 s⁻² para a 6 cm do ponto. Qual é a aceleração d que o empurra? Dobrar k resolve?

<details>
<summary>Resposta 1</summary>

d = 5 × 0,06 = 0,30 m/s². Com k = 10, o erro cai para 3 cm e não some. Para zerar, só com memória.

</details>

**2.** Troque o currículo para subir 0,05 e descer 0,10. Em que taxa de sucesso ele se equilibra?

<details>
<summary>Resposta 2</summary>

p = 0,10/0,15 = 67%. O robô passa a treinar em situações mais difíceis e cai uma em cada três.

</details>

**3.** Por que a memória tem limite, o `np.clip`?

<details>
<summary>Resposta 3</summary>

Se algo prende o robô, o erro não cai e a soma cresceria sem parar. Quando ele se soltasse, sairia em disparada pagando uma dívida enorme. É o windup do PID, de novo.

</details>

**4.** Escolher a melhor de 12 versões usando os robôs da prova final seria trapaça?

<details>
<summary>Resposta 4</summary>

Seria. Entre 12 versões, a que tirou a maior nota também teve sorte com aqueles robôs, e o resultado publicado sairia inflado. Por isso a escolha usou outros 40.

</details>

**Próximo:** [8.16 · R180 · O acelerômetro e o professor](/rl/acelerometro-e-professor/)
