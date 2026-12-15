import csv
from math import isclose
from sys import argv
with open(argv[1]) as f:
    expected=list(csv.DictReader(f))
assert len(expected)==224
for pathname in argv[2:]:
    with open(pathname) as f:
        got=list(csv.DictReader(f))
    assert len(got)==len(expected)
    for a,b in zip(expected,got):
        for key in ("group","case","controller","success"):
            assert a[key]==b[key], (pathname,key,a,b)
        for key in ("rmse_deg","late_error_deg","sat_pct"):
            assert isclose(float(a[key]),float(b[key]),abs_tol=2e-8,rel_tol=0), (pathname,key,a,b)
print(f"{len(expected)} resultados no mesmo fixture: {len(argv) - 2} saídas conferidas contra Python (tolerância 2e−8).")
