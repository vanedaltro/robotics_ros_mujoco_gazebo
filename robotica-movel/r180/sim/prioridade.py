"""Prioridade de tempo real para a tarefa que conversa com a placa.

Com o Mac ocupado, a resposta da placa chega na hora, mas o sistema demora uns 5 ms para acordar quem espera por ela.
"""

import ctypes
import sys

POLICY = 2  # THREAD_TIME_CONSTRAINT_POLICY, de mach/thread_policy.h
WORK = 2.0  # ms de processador que a tarefa pode usar por período


class Timebase(ctypes.Structure):
    _fields_ = [("numer", ctypes.c_uint32), ("denom", ctypes.c_uint32)]


def system():
    library = ctypes.CDLL(None)
    library.mach_thread_self.restype = ctypes.c_uint32
    return library


def limits(library, cycle):
    """Período, processador e prazo, nas unidades do relógio do Mac. O 1 deixa o sistema interromper a tarefa."""
    base = Timebase()
    library.mach_timebase_info(ctypes.byref(base))
    ticks = [int(1e6 * ms * base.denom / base.numer) for ms in (cycle, WORK, cycle)]
    return (ctypes.c_uint32 * 4)(*ticks, 1)


def hurry(cycle):
    """Pede que a tarefa atual acorde na hora, a cada cycle ms. Só existe no macOS; diz se conseguiu."""
    if sys.platform != "darwin":
        return False
    library = system()
    return library.thread_policy_set(library.mach_thread_self(), POLICY, limits(library, cycle), 4) == 0
