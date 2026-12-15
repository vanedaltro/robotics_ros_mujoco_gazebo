import csv
from math import isclose, radians
from pathlib import Path
from encoder import delta, encode, speed, unwrap

rows = list(csv.DictReader(Path(__file__).with_name("casos.csv").open()))
for r in rows:
    a, b = (float(r["t0_ms"])/1000, int(r["c0"])), (float(r["t1_ms"])/1000, int(r["c1"]))
    if r["delta"] == "erro":
        try:
            speed(a, b)
        except ValueError:
            continue
        raise AssertionError(r["caso"])
    assert delta(a[1], b[1]) == int(r["delta"]), r["caso"]
    assert isclose(speed(a, b), float(r["deg_s"]), abs_tol=1e-9), r["caso"]
samples = [(k/100, encode(radians(4092.1*360/4096 + .3*k))) for k in range(6)]
assert [c for _, c in samples] == [4092, 4095, 2, 6, 9, 13]
assert [c for _, c in unwrap(samples)] == [4092, 4095, 4098, 4102, 4105, 4109]
print(f"Python: {len(rows)} casos + teste de continuidade")
