# Episódio 03 · PI e anti-windup no Gazebo Harmonic

O mesmo carrinho reduzido do episódio 01 tem **um eixo linear**: uma massa de
2 kg presa ao mundo por uma junta prismática, no eixo X e sem gravidade. O
amortecimento da junta é 1 N·s/m. Não há rodas modeladas nem teste de tração.
O raio equivalente de 0,05 m converte torque total em força na junta:
`F = τ/0,05`. Com estado `[x, v]ᵀ`, o modelo contínuo é
`ẋ = v` e `v̇ = 10τ − 0,5v`.

O Gazebo avança com passos de 0,5 ms. A cada 20 passos, o controlador lê a
velocidade da junta, calcula `e = referência − v` e calcula
`τ_pedido = 0,10·e + z`; satura o torque total em ±0,10 N·m e mantém a
força equivalente até a próxima amostra. A contribuição integral
`z ← z + 0,05·0,01·e` congela apenas quando o erro empurraria um torque já
saturado ainda mais para fora do limite, no modo com anti-windup. Para este
ensaio PI, **não** usamos feedforward. A meta é 3 m/s nos primeiros 2 s
e 1 m/s até 20 s. Com o arrasto e o limite dados, 2 m/s é o máximo
sustentável em regime na ausência de outras forças.

## Rodar no Gazebo

Em Linux Ubuntu 24.04, instale [Gazebo Harmonic](https://gazebosim.org/docs/harmonic/install_ubuntu/)
e os pacotes de desenvolvimento `libgz-sim8-dev`, `libgz-plugin2-dev`,
`build-essential`, `cmake` e `python3`. O teste é headless e não depende
de tópicos ROS 2, sensores gráficos ou hardware. O sandbox precisa permitir
que Gazebo Transport consulte interfaces locais.

```sh
bash executar.sh /tmp/controle-gazebo
```

O comando compila o plugin, roda os dois modos, grava um CSV por modo e
verifica a cadência, a mudança de meta, a saturação, a velocidade final e
o efeito do anti-windup. Os logs e o resumo ficam na pasta de saída.
No CSV, a linha em `2,00 s` mostra o comando mantido até esse instante;
na linha em `2,01 s` aparece o primeiro intervalo completo com a nova meta.

## Testar a lógica sem abrir o simulador

O teste abaixo executa o mesmo código de PI, mas avança o estado por Euler
explícito a 10 ms. Trata-se de uma referência numérica, não de uma saída
física do Gazebo.

```sh
mkdir -p /tmp/controle-euler
g++ -std=c++17 -Wall -Wextra -pedantic referencia_euler.cc -o /tmp/controle-euler/ref
/tmp/controle-euler/ref /tmp/controle-euler
python3 verificar.py /tmp/controle-euler
```

| Referência Euler | Corte do torque | Acomodação após troca da meta, ±0,02 m/s | Integral em 2 s |
|---|---:|---:|---:|
| PI sem proteção | 4,00 s | 10,88 s | 0,226608 N·m |
| PI com anti-windup | 2,00 s | 8,23 s | 0 N·m |

A acomodação é uma estimativa em passos de 0,01 s: último instante
fora da faixa, contado após 2 s. O tempo de corte conta apenas pedidos
que excedem o limite, não pedidos que já eram exatamente iguais a ele.
Os números ilustram este modelo e estes ganhos, sem extrapolar para
outra planta, piso ou robô.

### Verificação

O plugin C++ compilou contra Gazebo Sim **8.16.0**. A referência Euler
e o verificador passaram. Nesta execução em Linux, Gazebo Transport
encerrou antes de começar a física com `error in getifaddrs: Unknown error -1`.
Portanto, os números acima são da referência Euler e ainda não foram
reproduzidos no Gazebo. O comando completo está pronto para Ubuntu/CI,
onde se pode anexar os CSVs e o resumo reais.
