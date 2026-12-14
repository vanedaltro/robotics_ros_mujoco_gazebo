# Episódio 03 · Cinemática direta

[Artigo, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Rodar a partir deste diretório

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install numpy
python cinematica.py
python testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/fk-2r
/tmp/fk-2r
```

As três versões usam [poses.csv](poses.csv). Posições em metros, entradas do CSV em graus, funções trigonométricas em radianos. O teste NumPy inclui ainda uma torção 3D de 90°.

## Conferir posição e orientação no MuJoCo

Com o repositório completo, pois este teste usa o modelo do episódio 1:

```sh
python -m pip install mujoco
python testar.py --mujoco
```

As poses são configuradas pelo nome das juntas. O teste usa tolerância absoluta de 1e−10 m para posição e 1e−10 para cada elemento da matriz de orientação. Para Gymnasium ou o roteiro Gazebo + ROS 2 veja o [episódio 1](../01-elos-e-juntas/README.md). Este teste não executa Gazebo.

## Regenerar os visuais

```sh
python -m pip install pillow
python assets/gerar_visuais.py
python assets/gerar_dh_3d.py
```

O script usa as fontes DejaVu Sans regular e bold. O GIF dura 8,4 s e mostra cinemática analítica, sem renderização de um simulador.

O segundo gerador projeta os quatro passos do DH clássico em 3D e destaca as células da matriz em cada etapa.
