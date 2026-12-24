"""Baixa do COCO as marcações, as 5 mil fotos de prova e 12 mil de treino: 10 mil com pessoas de tamanho razoável e 2 mil sem ninguém.

São cerca de 3 GB.  python baixar.py
"""
import json, random, shutil, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen

DADOS = Path(__file__).parent / "dados"
COCO = "http://images.cocodataset.org"
PACOTES = {"anotacoes.zip": "annotations/annotations_trainval2017.zip", "val2017.zip": "zips/val2017.zip"}


def baixar_pacote(nome):
    destino = DADOS / nome
    if not destino.exists():
        parcial = destino.with_suffix(".parte")
        with urlopen(f"{COCO}/{PACOTES[nome]}", timeout=60) as r, open(parcial, "wb") as f:
            shutil.copyfileobj(r, f)
        parcial.rename(destino)


def marcas(parte):
    """{arquivo: (largura, altura, [[x, y, w, h, multidão]])} só com pessoas."""
    with zipfile.ZipFile(DADOS / "anotacoes.zip") as z:
        d = json.loads(z.read(f"annotations/instances_{parte}2017.json"))
    fotos = {i["id"]: (i["file_name"], (i["width"], i["height"], [])) for i in d["images"]}
    for a in d["annotations"]:
        if a["category_id"] == 1:
            fotos[a["image_id"]][1][2].append([*a["bbox"], a["iscrowd"]])
    return dict(fotos.values())


def baixar(nome):
    destino = DADOS / "train" / nome
    if destino.exists():
        return destino.stat().st_size
    for _ in range(3):
        try:
            corpo = urlopen(f"{COCO}/train2017/{nome}", timeout=30).read()
            destino.write_bytes(corpo)
            return len(corpo)
        except OSError:
            pass
    return 0


if __name__ == "__main__":
    DADOS.mkdir(exist_ok=True)
    for nome in PACOTES:
        baixar_pacote(nome)
    treino = marcas("train")
    json.dump(marcas("val"), open(DADOS / "val.json", "w"))
    com, sem = [], []
    for nome, (w, h, ps) in treino.items():
        if not ps:
            sem.append(nome)
        elif not any(p[4] for p in ps) and len(ps) <= 6 and max(p[2] * p[3] for p in ps) > 0.05 * w * h:
            com.append(nome)
    random.seed(0)
    escolhidas = random.sample(com, 10_000) + random.sample(sem, 2_000)
    json.dump({n: treino[n] for n in escolhidas}, open(DADOS / "train.json", "w"))
    print(len(com), "candidatas com pessoas;", len(sem), "sem", flush=True)
    (DADOS / "train").mkdir(exist_ok=True)
    with ThreadPoolExecutor(16) as fila:
        tamanhos = list(fila.map(baixar, escolhidas))
    print(f"{sum(t > 0 for t in tamanhos)} fotos, {sum(tamanhos) / 1e9:.2f} GB, {tamanhos.count(0)} falhas")
