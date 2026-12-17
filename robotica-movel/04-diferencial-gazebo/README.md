# Episódio 04 · Reta, giro e curva da base diferencial no Gazebo

Usamos o mesmo SDF do carrinho diferencial da série, sem trocar as rodas,
os contatos, o chassi ou o apoio passivo. O raio das rodas é **0,05 m** e a
bitola, **0,30 m**. Para medir sem sincronização de tópicos externos,
substituímos o plugin DiffDrive por um plugin de laboratório. Ele envia
as velocidades às duas juntas em cada passo. **Não escrevemos a pose do
chassi**: ela é resultado da física do Gazebo.

| Caso | Roda esq. e dir. (rad/s) | Duração simulada da manobra | Pose ideal `x, y, ψ` |
| --- | --- | ---: | --- |
| Reta | +2, +2 | 3,000 s | 0,30 m, 0,00 m, 0° |
| Giro | −3, +3 | 1,571 s | 0,00 m, 0,00 m, 90° |
| Arco | +2, +4 | 4,712 s | 0,45 m, 0,45 m, 90° |

Cada execução começa com o carrinho recém-criado e 0,30 s de acomodação.
A simulação amostra a pose e o ângulo das rodas a cada 1 ms. As durações
são as mesmas do cenário cinemático, arredondadas ao passo. No giro,
`v = 0` e `ω = 1 rad/s`; na curva, `v = 0,15 m/s` e
`ω = 1/3 rad/s`; daí `R = v/ω = 0,45 m`.

## Três quantidades diferentes

1. **Ideal:** convertemos o comando em incrementos de ângulo de roda,
   multiplicando pela duração. É cinemática sem escorregamento.
2. **Odometria:** a cada amostra, lemos os ângulos das juntas do simulador,
   tomamos os incrementos e integramos a trajetória. É odometria feita
   neste laboratório, **não** a saída do plugin DiffDrive.
3. **Mundo:** lemos a pose real do link do chassi no mundo do Gazebo
   usando `worldPose`. A primeira pose após acomodação é a origem da
   comparação. O cálculo não usa ângulos de roda.

Ruído, escorregamento e irregularidades do piso podem separar odometria
e posição real. Neste modelo sem ruído e com contato idealizado, o
desvio não mede precisão de um robô físico. A checagem exige que o
comando e a média medida em cada junta fiquem a até 0,35 rad/s,
e que a pose mundial se aproxime do ideal a até 10 cm e 18°. A diferença
entre odometria e mundo é um resultado para analisar, não uma igualdade
forçada pelo verificador.

## Rodar

Em Ubuntu 24.04, instale [Gazebo Harmonic](https://gazebosim.org/docs/harmonic/install_ubuntu/)
e os cabeçalhos e ferramentas (`libgz-sim8-dev libgz-plugin2-dev cmake
build-essential python3`). Também funciona em princípio com Gazebo
Harmonic dos pacotes vendor do ROS 2 Jazzy, ao carregar o ambiente.
O laboratório não depende de ROS, câmera ou interface gráfica.

```sh
bash executar.sh /tmp/gazebo-ep04
```

Se o SDF da base estiver em outra pasta, passe seu caminho como segundo
argumento. Os CSVs, logs e resumo JSON ficam no diretório de saída. A
receita de GitHub Actions para Ubuntu/Jazzy está em
[.github/workflows/gazebo-movel-ep04.yml](../../.github/workflows/gazebo-movel-ep04.yml).

**Verificação local:** o plugin foi compilado e linkado contra Gazebo Sim
8.16.0. Os testes abaixo verificam a cinemática e a leitura de dados
sintéticos que contêm mudanças de frame e travessias de ±π. O servidor
local parou antes da física com `error in getifaddrs: Unknown error -1`;
nenhuma medição física desses três casos foi obtida nesta execução.

```sh
python3 -m unittest test_verificar
```
