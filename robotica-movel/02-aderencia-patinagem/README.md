# Laboratório 02 · Aderência e patinagem

[Artigo ilustrado](../artigos/02-o-chao-decide.md) · [Roteiro](../README.md)

## 1. Refaça a conta sem simulador

O [laboratório analítico nas cinco linguagens](../mecanica-controle/) compara a demanda de 4 N com os limites de 6 N e 3 N (normal combinada de 12 N, μ de 0,50 e 0,25). Contém também o cálculo da carga nos apoios. São casos estáticos: não simulam pneus.

## 2. Rode o teste de contato no MuJoCo

A partir desta pasta, em um ambiente Python com MuJoCo 4.1.0 ou 4.2.0:

```sh
python -m pip install mujoco==4.2.0 numpy
python ../simuladores/mujoco_patinagem.py --csv /tmp/medicoes-patinagem.csv
```

A geometria é importada do laboratório diferencial do repositório. Trocamos os servos de velocidade por motores de torque unitário e fixamos o atrito tangencial dos dois pares pneu–piso. O rodízio conserva seus parâmetros. A simulação assenta o chassi por 0,5 s, aplica 0,10 N·m por roda por 1 s e amostra a cada 10 ms. Não é necessário abrir uma janela.

[CSV de referência](medicoes-patinagem.csv): 100 amostras por roda em cada piso (400 linhas no total). `x_m` e `y_m` são o deslocamento do chassi em eixos mundiais. `periferia_m_s` vem do ângulo da junta. `centro_m_s` vem da pose mundial do centro da mesma roda projetada no +x local horizontal do chassi. O diagnóstico `delta_m_s` é a diferença assinada. A tabela do artigo usa a média do valor absoluto entre 0,20 e 1,00 s. O script verifica que o piso liso tem avanço menor, resíduo maior nas duas rodas e que o ensaio se mantém praticamente reto.

## 3. Gazebo Harmonic

[Implementação e instruções de execução](../02-patinagem-gazebo/). A compilação e os testes de análise passaram. A simulação de contato no Gazebo ainda não foi validada: o runtime local interrompeu a inicialização antes da física.

## 4. Regenere as ilustrações

```sh
python -m pip install matplotlib pillow
python ilustrar.py
```

O gráfico de velocidades vem do CSV; o GIF é uma animação didática com valores próprios, não uma captura do simulador. Em nenhum dos ensaios há braço modelado nem teste em robô físico.
