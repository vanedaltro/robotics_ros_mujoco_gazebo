# Robótica do Zero #12: ROS 2 e Gazebo, do sensor ao motor

**Bloco 3 · Integração, robôs simulados e o caminho até o ESP32**

Até aqui, o nosso código podia ler o ângulo, calcular o torque e avançar a simulação na mesma função. Agora imagine três programas separados. Um mede a junta, outro decide o que fazer e o terceiro aplica o comando. **Se a medição atrasar, o que o motor recebe?** É essa pergunta que vamos testar ao colocar nosso braço na arquitetura do ROS 2.

![Fluxo: Gazebo e joint state broadcaster publicam medições; o nó Python decide; ros2_control aplica o esforço.](figuras/fluxo-ros2.png)

## 1. Quem faz o quê?

- **Gazebo Harmonic:** simula massa, inércia, gravidade, juntas e atuação. A física da bancada não depende de o controlador ser escrito em Python.
- **ROS 2 Jazzy:** estrutura os programas como **nós** e define como eles trocam mensagens. Usamos tópicos para ler medições e mandar comandos repetidos. O **publisher** envia; o **subscriber** recebe. DDS é o middleware usado pelas implementações RMW baseadas em DDS: na prática, precisa haver descoberta e compatibilidade de QoS entre os dois lados.
- **ros2_control + gz_ros2_control:** o gerenciador roda os controladores e o plugin conecta as interfaces ROS à junta no simulador. Aqui usamos uma interface de **esforço**. Não usamos um servo de posição oculto para fazer pelo nó Python o trabalho de controlar o braço.

O caminho fica assim: **Gazebo → joint_state_broadcaster → `/joint_states` → nó Python → `/esforco/commands` → controlador de esforço → junta**.

`/joint_states` usa `sensor_msgs/msg/JointState`. Leia o campo `name` e procure **`ombro`**: a ordem das juntas não precisa ser a que você imaginou. Posição é dada em radianos e velocidade em rad/s para a junta de rotação. O laboratório recusa arrays incompatíveis, nomes ambíguos e valores não finitos. O esforço enviado é um `Float64MultiArray` de **um elemento em N·m**, na ordem das juntas configurada no controlador. Em um robô com mais juntas, valide essa ordem antes da primeira atuação.

**Outros caminhos do ROS:** use um *service* para pedido/resposta, como alterar estado de um controlador. Use uma *action* para uma operação com duração e feedback, como seguir uma trajetória com possibilidade de cancelamento. Não misture a solicitação de uma trajetória com o tópico de torque que roda continuamente.

## 2. Onde entra a matemática dos episódios anteriores?

Retomamos o elo de **30 cm**, **300 g**, girando em torno de +Z no plano XY, com a gravidade apontando para −Y. Aqui 0 rad é horizontal. O estado é \(x=[q,\omega]^\top\), como no episódio 10.5. O objetivo por enquanto é regular o braço a 0 rad: começamos com **PD + feedforward**, antes de ligar o MPC à arquitetura distribuída.

$$
  \tau_{\mathrm{total}}
    = \operatorname{clip}_{[-0{,}60,\;0{,}60]}
      (0{,}44145\cos(q)-2q-0{,}25\omega).
$$

O termo gravitacional vem de \(m g L/2\). Com \(q=0{,}10\) rad e \(\omega=0{,}20\) rad/s:

1. Sustentar contra a gravidade pede aproximadamente **+0,439245 N·m**.
2. O termo proporcional pede **−0,200000 N·m** e o derivativo **−0,050000 N·m**.
3. A soma dá **+0,189245 N·m**, dentro do limite. O nó publica **`[0.189245]`** (arredondado aqui para visualização).

O ROS não altera essas equações. Ele altera **de onde vem a leitura, quando ela chega e onde o comando precisa ser aplicado**. Substituir a função PD por um controlador MPC preserva a assinatura da interface, mas exige medir novamente o orçamento de tempo e o comportamento na falta de amostras. O Jacobiano volta a entrar quando, em vez de controlar só \(q\), você quer expressar o objetivo na ponta.

## 3. Dois relógios e uma regra simples

**Primeiro relógio: tempo simulado do ROS.** Nosso nó roda com `use_sim_time:=true`. Compare o timestamp em `header.stamp` com o relógio ROS, não com segundos Unix. Assim identificamos uma leitura atrasada **na origem**. O nó descarta um carimbo zero, repetido, regressivo ou vindo do futuro.

**Segundo relógio: tempo monotônico local.** Mede quanto tempo passou desde a recepção da última amostra válida. Continua avançando se você pausar o Gazebo. A função de controle roda em timer local de 10 ms e publica esforço **zero no laboratório** quando qualquer uma das idades chega a 80 ms. Ao rebobinar a simulação, reinicie o nó para limpar o histórico das mensagens. No modo nominal, há uma amostra nova a cada intervalo do laboratório.

| Evento no replay | O que a lógica faz |
|---|---|
| Nenhum estado válido na partida | `waiting`: publica zero |
| Chega leitura mais antiga que a última aceita | descarta sem dar novo prazo ao dado anterior |
| Tempo de origem ou recepção atinge 80 ms | `stale`: publica zero |
| Relógio voltou para antes do último carimbo | `clock_reset`: publica zero na regressão detectada |
| Novo dado válido e fresco | `tracking`: calcula o torque atual |

A assinatura usa QoS de dados de sensor. **QoS não é frescor**: uma mensagem confiável ainda pode chegar tarde. Antes de culpar o algoritmo, confira `ros2 topic info /joint_states -v`, veja um `echo` com o QoS compatível e inspecione os carimbos. Frequência média também não prova que todo intervalo saiu em 10 ms. Conte faltas e meça atraso no sistema que vai rodar o robô.

**Em hardware, zero não é sinônimo de seguro.** Se o processo Python parar, ele não pode publicar zero. Se o canal de esforço falhar, a mensagem pode não chegar. E o próprio braço pode cair com torque zero. A bancada não implementa intertravamento de segurança nem watchdog de dispositivo; esse é outro requisito e precisa ficar do lado do atuador, com um estado de falha apropriado à mecânica.

## 4. Laboratório: corte o fluxo de medições

O teste com MuJoCo **não usa DDS**: injeta a interrupção diretamente na lógica do programa, com a mesma junta e o mesmo PD. A última leitura antes da falha chega aos **190 ms**. Omitimos as medições de 200 a 440 ms, inclusive. Aos **270 ms**, os 80 ms de validade terminam e o watchdog envia zero. Aos **450 ms**, chega uma leitura válida de novo. Esse período teve **18 decisões** em modo `stale`.

![Gráfico dos três casos: sem falha, watchdog e repetição do último comando.](figuras/replay-watchdog.png)

| Resultado em três cenários | Ângulo aos 450 ms, antes do novo torque |
|---|---:|
| Medições sem interrupção | −0,19° |
| Interrupção, repetindo o último torque | −2,81° |
| Interrupção, com watchdog e zero torque | **−41,44°** |

Repetir o torque anterior caiu menos **neste cenário específico** porque aquele comando continuava perto da sustentação. Não é recomendação: o controlador continuaria atuando sem feedback e poderia manter um comando inadequado em outro cenário. A comparação serve justamente para separar **rejeitar dados vencidos** de **escolher uma reação fisicamente segura**.

![GIF de duas bancadas, uma com medições normais e outra com interrupção e torque zerado pelo watchdog.](figuras/watchdog.gif)

## 5. Rode o código em duas etapas

**Primeiro, sem ROS.** `bash check.sh` roda seis testes, compila o arquivo Python do adaptador para verificação sintática, compara dez linhas de entrada/saída em **Python, Go e Rust** e executa os três cenários no MuJoCo. As portas Go/Rust são replays do contrato, não nós ROS ou drivers. As curvas e o GIF vêm das mesmas funções do laboratório.

```sh
python control.py < fixture.csv
python lab_mujoco.py --csv /tmp/braco-replay.csv
```

**Depois, com ROS 2 Jazzy e Gazebo Harmonic.** O [README](README.md) tem os comandos passo a passo para Ubuntu 24.04: gerar a URDF com **xacro**, carregar o mundo SDF, fazer bridge unidirecional do relógio, instanciar o braço, ativar os dois controladores e só então iniciar o nó Python. Use o `robot_state_publisher` quando quiser publicar os frames do braço. A simulação não exige a janela gráfica para o laboratório de tópicos.

| Arquivo | O que ele ensina |
|---|---|
| `gazebo/braco.urdf.xacro` | links, junta, inércia e interface de esforço |
| `gazebo/bancada.sdf` | mundo, gravidade e configuração de física |
| `gazebo/controllers.yaml` | broadcaster de juntas e controlador de esforço |
| `ros_node.py` | adaptação entre mensagens ROS e a função de controle |
| `fixture.csv` / `expected.csv` | contrato reproduzível em três linguagens |

**Status da validação:** teste de lógica, replay e dinâmica no MuJoCo 4.1.0 concluídos. Também expandimos o xacro para URDF e conferimos o caminho do YAML e a junta. Nesta máquina não rodei ROS 2, Gazebo Harmonic, DDS nem um braço físico. O roteiro Gazebo usa o contrato documentado da plataforma. Trate logs de integração e frequência efetiva como itens a confirmar no seu ambiente, não como resultados já medidos aqui.

**Conclusão:** fazer o braço mexer numa função não valida a comunicação entre sensor e motor. Neste episódio, verifiquei que o watchdog deixou de usar o comando anterior quando a amostra venceu. A queda para −41,44° mostra por que **saber quando parar de usar uma leitura é um problema; decidir como o equipamento deve ficar quando ela se perde é outro**. Essa distinção prepara o próximo passo rumo ao ESP32.

**Referências:** [JointState](https://docs.ros.org/en/jazzy/p/sensor_msgs/msg/JointState.html) · [QoS no ROS 2](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html) · [gz_ros2_control](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html) · [JointGroupEffortController](https://control.ros.org/jazzy/doc/ros2_controllers/effort_controllers/doc/userdoc.html).
