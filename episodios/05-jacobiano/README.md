# Episódio 05 · Jacobiano, singularidades e IK numérica

[Artigo, diagramas e GIF](artigo.md) · [Rascunho do post](post-linkedin.md)

## Execute a partir deste diretório

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install numpy
python jacobiano.py
python testar.py
go run go/main.go
rustc --edition=2021 rust/main.rs -o /tmp/jac2r
/tmp/jac2r
```

As três versões usam [poses.csv](poses.csv), desenvolvem o Jacobiano 2×2, verificam as derivadas com diferenças finitas centrais e incluem um passo amortecido. A IK iterativa e a comparação de estratégias estão no Python.

## Conferir com o MuJoCo

Use o repositório completo, pois o teste lê o XML do episódio 1:
```sh
python -m pip install mujoco
python testar.py --mujoco
```

O teste compara apenas a parte translacional nos eixos x e y de mj_jacSite. Não avalia controle, limites físicos de velocidade ou integração Gazebo.

## Regenerar as figuras

```sh
python -m pip install pillow
python assets/gerar_visuais.py
```

As figuras usam as fontes DejaVu Sans. O GIF usa a geometria de J, não um vídeo de simulação.
