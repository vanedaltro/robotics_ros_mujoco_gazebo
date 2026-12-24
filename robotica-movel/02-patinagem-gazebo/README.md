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

## Resultados

Gazebo Sim **8.16.0**, medianas entre 0,65 e 1,55 s:

| Piso | Avanço na janela | Borda da roda | Chassi | Diferença |
| --- | ---: | ---: | ---: | ---: |
| Aderente (1,0) | 58,52 cm | 0,6754 m/s | 0,6732 m/s | 0,0022 m/s |
| Liso (0,05) | 27,39 cm | 0,8542 m/s | 0,3020 m/s | 0,5521 m/s |

As duas rodas deram o mesmo resultado na precisão mostrada, e o desvio de yaw ficou
abaixo de 0,001° nos dois pisos.

**Por que as rodas têm perda viscosa.** A primeira versão não tinha nenhuma perda na
junta. No piso liso, a roda disparou até 33 m/s na borda, o robô girou 23,8° e o
verificador recusou o ensaio. `comparar.py` agora dá a cada roda **0,005 N·m·s/rad**,
o mesmo valor do modelo do MuJoCo. O limite de 5° não mudou.

**Não compare os números com os do MuJoCo.** Lá, cada junta também tem 0,002 kg·m² de
inércia de motor, que o SDF não tem. Por isso o robô do Gazebo acelera mais. Os
coeficientes de atrito e as janelas de medição também são outros.

Os testes de `python3 -m unittest test_comparar` usam XML e CSVs **sintéticos**, sem
simulação física. Nenhum destes números veio de um robô real.
