# Gazebo Harmonic: encoders versus avanço no chão

Complemento do episódio 2. O modelo diferencial do repositório tem duas rodas
motrizes de raio 0,05 m e um apoio dianteiro passivo. O ensaio remove o
controlador de velocidade `DiffDrive`. Assim, o mesmo comando de torque
de **0,10 N·m por roda** é aplicado aos dois pisos, após 0,35 s de
acomodação. Não se comanda a velocidade nem a pose do chassi. O raio é
o mesmo em ambos, logo `2 × 0,10 / 0,05 = 4 N` é a força motora equivalente;
não é a força de contato medida.

## Requisitos e execução

Em Ubuntu 24.04, instale [Gazebo Harmonic](https://gazebosim.org/docs/harmonic/install_ubuntu/)
e as ferramentas de compilação e cabeçalhos
(`build-essential cmake libgz-sim8-dev libgz-plugin2-dev python3`).
Não é necessário ROS 2 ou ambiente gráfico. A experiência usa o motor
de física padrão do Harmonic (DART) e os campos de atrito do SDF.

Com esta pasta dentro de `robotica-movel/`:

```bash
./executar.sh /tmp/patinagem
```

O segundo argumento opcional é o caminho explícito para `diferencial.sdf`.
A saída contém dois SDFs, dois CSVs, os logs do simulador e `resumo.json`.
Compare os SDFs com `diff -u aderente.sdf liso.sdf`: apenas os dois campos
que representam a fricção do piso mudam (1,0 versus 0,05). Esses são
parâmetros do motor de física, não coeficientes medidos nem uma reprodução
numérica das cargas e dos coeficientes do exemplo no papel.

## Como interpretar

- `r_omega_esq_m_s` e `r_omega_dir_m_s`: a velocidade tangencial inferida
  da velocidade angular de cada junta.
- `v_base_m_s`: obtida da diferença entre duas poses mundiais do chassi,
  projetada no +X horizontal local. Não vem do encoder nem do odômetro
  do controlador.
- A comparação usa a mediana de `|r·ω − v_base|` por roda na janela de
  0,65 a 1,55 s. São **medianas das diferenças amostra a amostra**, não
  diferenças entre duas medianas. Um desvio de yaw acima de 5° invalida o
  teste: numa curva, cada roda tem sua própria velocidade longitudinal.
- O verificador exige mais deslocamento no piso aderente e erro mediano
  no piso liso acima de 0,10 m/s e pelo menos três vezes o do piso
  aderente em ambas as rodas. Se falhar, preserve os logs: não é
  evidência de patinagem até passar. Os limiares testam este cenário,
  não constituem critérios universais de diagnóstico.

A API de [Joint](https://gazebosim.org/api/sim/8/classgz_1_1sim_1_1Joint.html)
é usada para ler velocidade e aplicar torque. O simulador só é confirmado
quando o mundo foi executado e os dois CSVs reais foram conferidos.

### Estado da validação inicial

O plugin C++ foi compilado com Gazebo Sim **8.16.0**. `bash -n executar.sh`
e os três testes de `python3 -m unittest test_comparar` passaram.
Esses testes usam XML e CSVs **sintéticos**, sem simulação física.
No ambiente Linux de preparação, Gazebo Transport/ZeroMQ encerrou a
inicialização com `Operation not permitted (src/ip_resolver.cpp:542)`,
inclusive em loopback. Nenhum CSV físico foi produzido nessa execução.
Rode em um host Ubuntu com acesso normal às interfaces locais ou em CI
antes de divulgar números de patinagem obtidos no Gazebo.
