# Quatro bases executadas no MuJoCo

Para reproduzir localmente em Python:

```bash
python -m pip install mujoco
python mujoco_diferencial.py
python mujoco_ackermann.py
python mujoco_mecanum.py
python mujoco_bipede_rodas.py
```

Executado também em Linux, MuJoCo 4.2.0, CPU. A pose mundial vem do simulador. As capturas abaixo mostram a pose inicial renderizada por ele, com cores e luz ajustadas para visualização, sem alterar a física dos ensaios.

| Base | Resultado verificado | Captura |
| --- | --- | --- |
| Diferencial | Curva termina em (0,416; 0,408) m e 85,15°. Referência ideal: (0,45; 0,45) m e 90°. | [Pose inicial](assets/mujoco-diferencial.png) |
| Ackermann | Com esterço virtual de 30°, (0,549; 0,151) m e 31,22°. Ideal: (0,567; 0,168) m e 33,08°. | [Pose inicial](assets/mujoco-ackermann.png) |
| Mecanum | Com roletes passivos, 0,326 m à frente, 0,294 m ao lado e 15,18° de giro em três ensaios distintos de 2 s. | [Pose inicial](assets/mujoco-mecanum.png) |
| Bípede com rodas | De um desvio inicial de 5°, o caso planar chegou a −0,03° em 3 s com controle; no caso sem controle, o pico foi 90,70°. | [Pose inicial](assets/mujoco-bipede_rodas.png) |

O bípede mantém as pernas em uma configuração nominal: não modela marcha, salto, mudança ativa de altura ou estabilidade em 3D. Os testes não são comparações com hardware nem entre políticas de RL. Para regenerar as capturas no Linux com EGL: `python -m pip install Pillow` e `MUJOCO_GL=egl python capturar.py`.

O [Gazebo está sendo validado separadamente](https://github.com/vanedaltro/robotics_ros_mujoco_gazebo/pull/1).
