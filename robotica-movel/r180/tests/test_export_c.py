import ctypes
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import numpy as np

from sim.export_c import FOLDER, OFFSET, TIMING, finalist, header, real_header
from sim.quantize import forward, layers

INPUTS = np.random.default_rng(0).normal(0, 1, (300, 296)).astype(np.float32)
INPUTS[-1] = 10  # o limite da entrada: confere a saturação, mas não entra na escolha dos passos


class Net(ctypes.Structure):
    _fields_ = [("weights1", ctypes.c_void_p), ("weights2", ctypes.c_void_p)]


def compiled(net, folder):
    """Compila rede.c com esta rede e devolve as versões inteira e real como funções de Python."""
    for path in (FOLDER / "rede.c", FOLDER / "rede.h", TIMING / "rede_real.c", TIMING / "rede_real.h"):
        shutil.copy(path, folder)
    (Path(folder) / "rede_dados.h").write_text(header(net))
    (Path(folder) / "rede_real_dados.h").write_text(real_header(net, INPUTS[:2]))
    library = Path(folder) / "rede.so"
    sources = [str(Path(folder) / name) for name in ("rede.c", "rede_real.c")]
    subprocess.run(["cc", "-O2", "-shared", "-fPIC", *sources, "-o", str(library), "-lm"], check=True)
    code = ctypes.CDLL(str(library))
    whole = [(np.round(w / 2.0**step) + OFFSET).astype(np.uint8) for (w, _), step in zip(net.weights[:2], net.steps)]
    weights = Net(*(w.ctypes.data for w in whole))
    weights.keep = whole

    def call(function, *first):
        def act(x):
            x, action = np.ascontiguousarray(x, np.float32), np.zeros(4, np.float32)
            function(*first, x.ctypes.data_as(ctypes.c_void_p), action.ctypes.data_as(ctypes.c_void_p))
            return action
        return lambda rows: np.array([act(x) for x in rows])

    return call(code.rede_inteira, ctypes.byref(weights)), call(code.rede_real)


@unittest.skipUnless(shutil.which("cc"), "sem compilador C")
class ExportTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.net = finalist(INPUTS[:-1])
        cls.integer, cls.real = map(staticmethod, compiled(cls.net, cls.folder.name))

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_integer_code_matches_the_simulated_rounding(self):
        np.testing.assert_allclose(self.integer(INPUTS), self.net.predict(INPUTS)[0], atol=2e-3)

    def test_float_code_matches_the_original_network(self):
        np.testing.assert_allclose(self.real(INPUTS), np.clip(forward(INPUTS, layers()), -1, 1), atol=1e-4)


if __name__ == "__main__":
    unittest.main()
