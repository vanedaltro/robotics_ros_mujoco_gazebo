# Mecanum: três ensaios no MuJoCo

```sh
python -m pip install 'mujoco==4.2.0' 'Pillow>=10'
python simular_mujoco.py
MUJOCO_GL=egl python animar_mujoco.py  # FFmpeg no PATH; Linux headless
ffmpeg -y -i ep06-mujoco-replay.mp4 -vf 'fps=12,scale=840:-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse' -loop 0 ep06-mujoco-replay.gif
```

O modelo tem 4 rodas e 48 roletes passivos articulados, 12 por roda. Entre-eixos 0,32 m, bitola 0,30 m; r = 0,05 m no cálculo do comando. O cilindro do cubo não encosta no chão; são as cápsulas dos roletes que fazem contato. Seus centros estão a 46 mm do eixo principal e as cápsulas têm raio de 8 mm. A distância até o chão e a relação entre a rotação de cada roda e o avanço dependem do relevo da roda, do contato e da dinâmica. O raio usado no comando é uma hipótese, e não uma medição da distância de rolamento.

Comparamos com a geometria anterior em commit 2d75c24b5861d1a2c945b365cb563e9474b2abd2: mesmo raio no comando, mesmos alvos e mesmo protocolo. A frente saiu igual (+43,39 cm), mas a geometria anterior fez a translação lateral para a direita (−37,19 cm) e quase não girou (+2,37°). A geometria ajustada espelha a orientação axial dos roletes em cada roda, de modo a usar a mesma convenção do laboratório: +x para a frente, +y para a esquerda, yaw positivo anti-horário, rodas na ordem DE, DD, TE e TD. Ela produziu +37,13 cm à esquerda e +36,59° no giro.

A dinâmica tem passo de 1 ms. O chassi assenta em repouso por 0,5 s e então medimos durante 2 s. O CSV usa amostras espaçadas de 10 ms e pose do centro do chassi no mundo em relação à pose assentada. A pose é independente da estimativa pelas rodas. A verificação usa os testes qualitativos do modelo anterior para detectar movimento errado, não critérios de aprovação de exatidão. Não houve teste em hardware real.

![Reta, translação à esquerda e giro no MuJoCo](ep06-mujoco-replay.gif)
