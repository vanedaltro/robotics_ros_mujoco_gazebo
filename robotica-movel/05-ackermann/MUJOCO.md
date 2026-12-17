## Laboratório de contato no MuJoCo

Use um venv com Python 3.12. Testado no Linux headless com MuJoCo 4.2.0.

```sh
python -m pip install 'mujoco==4.2.0' 'Pillow>=10' 'matplotlib>=3.7'
MUJOCO_GL=egl python simular_mujoco.py --imagem mujoco-ackermann-ep05.png
python plotar_mujoco.py
```

Se não tiver EGL, rode `python simular_mujoco.py` sem `--imagem` para obter o CSV. O script gera o MJCF com a geometria usada na série e verifica a geometria no modelo compilado: entre-eixos de 60 cm, bitola de 30 cm nos dois eixos e raio de 5 cm. Chassi com junta livre, rodas cilíndricas, contato em piso plano, rodas dianteiras passivas na rolagem e ativas no esterço, propulsão por dois servos de velocidade traseiros. Não é um modelo de suspensão, pneus reais ou hardware validado.

O experimento assenta o carrinho por 0,5 s com tração zerada e esterço comandado. A partir daí aplica 0,20 m/s nominal por 3 s e compara o centro do eixo traseiro, sempre expresso no referencial inicial assentado. Tempo de integração de 1 ms, amostra a cada 10 ms (903 linhas de dados). O CSV separa valores ideais, leituras simuladas dos eixos e pose simulada no mundo. As verificações são posição dentro de 6 cm, yaw dentro de 5°, esterço dentro de 2° do alvo e espelhamento entre as curvas. As diferenças não isolam uma causa específica: a cinemática ideal presume rolagem sem escorregar, enquanto a dinâmica inclui contato e servo com resposta finita.

![Captura real do MuJoCo após a curva à esquerda](../assets/ep05-mujoco.png)

![Trajetórias ideais e simuladas](trajetorias-mujoco.png)
