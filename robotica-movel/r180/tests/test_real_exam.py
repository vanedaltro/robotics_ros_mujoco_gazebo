import json
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest.mock import patch

from sim import real_exam
from sim.imu_exam import SCENES


class FinalExamTest(unittest.TestCase):
    def test_every_control_meets_the_same_robots_and_doubtful_scenes_get_more(self):
        def robots(job):  # no lugar do ensaio, devolve quem seria testado
            _, _, first = job
            return [(False, float(seed)) for seed in range(first, first + real_exam.PART)]

        with tempfile.TemporaryDirectory() as folder, patch.object(real_exam, "run", robots), \
                patch.object(real_exam, "ProcessPoolExecutor", InPlace), patch.object(real_exam, "report"), \
                redirect_stdout(StringIO()):
            path = Path(folder) / "prova.json"
            real_exam.final(100, many=30, few=10, path=path)
            results = json.loads(path.read_text())
        self.assertEqual(list(results), list(real_exam.FINALISTS))
        for scenes in results.values():
            self.assertEqual(list(scenes), list(SCENES))
            for scene, runs in scenes.items():
                count = 30 if scene in real_exam.DOUBTFUL else 10
                self.assertEqual([gap for _, gap in runs], list(range(100, 100 + count)))


class InPlace:
    def __init__(self, workers):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *_):
        pass

    map = staticmethod(map)


if __name__ == "__main__":
    unittest.main()
