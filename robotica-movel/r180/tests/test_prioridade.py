import ctypes
import sys
import threading
import unittest
from unittest import mock

from sim.pilotar import Drive
from sim.placa import Local
from sim.prioridade import POLICY, hurry, limits, system


def policy():
    """O que o sistema guardou para a tarefa atual."""
    library, found = system(), (ctypes.c_uint32 * 4)()
    count, default = ctypes.c_uint32(4), ctypes.c_int(0)
    library.thread_policy_get(library.mach_thread_self(), POLICY, found, ctypes.byref(count), ctypes.byref(default))
    return list(found), bool(default.value)


def elsewhere(work):
    """Roda em outra tarefa, para não mudar a prioridade dos outros testes."""
    result = []
    task = threading.Thread(target=lambda: result.append(work()))
    task.start()
    task.join()
    return result[0]


class HurryTest(unittest.TestCase):
    @unittest.skipUnless(sys.platform == "darwin", "só existe no macOS")
    def test_system_accepts_the_deadline(self):
        done, (found, default) = elsewhere(lambda: (hurry(8.0), policy()))
        self.assertTrue(done)
        self.assertFalse(default)
        period, _, deadline, _ = limits(system(), 8.0)
        self.assertEqual((found[0], found[2]), (period, deadline))  # o sistema pode dar mais processador que o pedido

    def test_other_systems_go_on_without_it(self):
        with mock.patch("sim.prioridade.sys.platform", "linux"):
            self.assertFalse(hurry(8.0))

    def test_only_the_real_time_pilot_hurries(self):
        board = Local()
        self.addCleanup(board.close)
        for fast in (False, True):
            drive = Drive(board, "plano", fast=fast)
            self.addCleanup(drive.panel.line.close)
            drive.stop.set()
            with mock.patch("sim.pilotar.hurry") as asked:
                drive.run()
            self.assertEqual(asked.call_count, int(not fast))


if __name__ == "__main__":
    unittest.main()
