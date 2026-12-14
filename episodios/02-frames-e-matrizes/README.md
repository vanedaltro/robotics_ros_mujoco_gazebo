# Episódio 2 · Frames, rotações e matrizes

[Artigo](artigo.md) · [Post para LinkedIn](post-linkedin.md)

Rode na pasta deste episódio:

```bash
python matrizes.py
go run go/main.go
rustc --edition 2021 rust/main.rs -o /tmp/robo-ep2
/tmp/robo-ep2
```

Os exemplos leem o mesmo CSV do episódio 1. A versão opcional com NumPy usa `@` e confere também as matrizes completas contra Python puro:

```bash
python -m pip install numpy
python matrizes_numpy.py
```

Veja a [animação com x, y e z](artigo.md#veja-a-matriz-mudar). Para a comparação independente, use o ambiente Python com as [dependências do episódio 1](../01-elos-e-juntas/requirements.txt) e execute `python matrizes.py --mujoco`. Os modelos são compartilhados; não é preciso cadastrar um novo braço. Para Gazebo, siga o [roteiro de ROS 2](../01-elos-e-juntas/README.md#gazebo-harmonic--ros-2-jazzy). Compare apenas após as juntas assentarem. Esse roteiro não valida a ponta de forma independente nem constitui benchmark.

Tolerância das verificações: 10⁻¹² m contra o CSV e, na opção de simulação, também contra o site da ponta no MuJoCo.

Validado em Linux com Python 3.12, MuJoCo 4.1.0 e Gymnasium 1.4.0: cinco poses e duas ordens de composição. Os verificadores em Go 1.25.4 e Rust 1.92.0 também passaram nas cinco poses. NumPy 2.5.5: cinco poses, matrizes completas e duas ordens verificadas. Gazebo não executado neste episódio.
