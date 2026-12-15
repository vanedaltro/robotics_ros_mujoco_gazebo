# Episódio 8 · Encoders, ruído e velocidade

[Artigo, diagramas e GIF](artigo.md) · [Texto do post](post-linkedin.md)

## Rode os mesmos dez casos em três linguagens

Na pasta do episódio:

```sh
python3 testar.py
go run go/main.go
rustc rust/main.rs -o /tmp/robotica-ep8
/tmp/robotica-ep8
```

## Laboratório com sensores simulados

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install 'mujoco==4.1.0' 'gymnasium==1.4.0' numpy
python laboratorio.py
```

O laboratório roda sem janela gráfica. Ele usa estados prescritos, mede erro de estimativa no fim da janela e não verifica controle em malha fechada. As duas figuras podem ser regeneradas com `python -m pip install Pillow` e `python desenhar.py`. O desenho amplia o movimento angular.
