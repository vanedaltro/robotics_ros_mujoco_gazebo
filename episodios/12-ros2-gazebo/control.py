"""Contrato do elo simulado. Não é controlador de segurança para hardware."""
from dataclasses import dataclass
from math import cos, isfinite
import csv
import sys

NS = 1_000_000
MAX_AGE_NS = 80 * NS
MAX_TORQUE = .60
G = .44145


@dataclass(frozen=True)
class Sample:
    stamp: int
    received: int
    q: float
    w: float


def read_joint(names, positions, velocities, target="ombro"):
    if names.count(target) != 1 or len(names) != len(positions) or len(names) != len(velocities):
        return None
    j = names.index(target)
    q, w = positions[j], velocities[j]
    return (q,w) if isfinite(q) and isfinite(w) else None


def torque(q, w):
    return max(-MAX_TORQUE, min(MAX_TORQUE, G*cos(q) - 2*q - .25*w))


class Gate:
    def __init__(self):
        self.last = None

    def accept(self, s, sim_now):
        if s.stamp <= 0 or s.stamp > sim_now or not all(map(isfinite,(s.q,s.w))):
            return False
        if self.last is not None and s.stamp <= self.last.stamp:
            return False
        self.last = s
        return True

    def command(self, wall, sim):
        s = self.last
        if s is None:
            return "waiting", 0.
        if sim < s.stamp or wall < s.received:
            return "clock_reset", 0.
        if wall-s.received >= MAX_AGE_NS or sim-s.stamp >= MAX_AGE_NS:
            return "stale", 0.
        return "tracking", torque(s.q,s.w)


def replay(source, sink):
    gate = Gate()
    for wall, sim, stamp, q, w in csv.reader(source):
        wall,sim=int(wall)*NS,int(sim)*NS
        accepted="-"
        if stamp:
            s=Sample(int(stamp)*NS,wall,float(q),float(w))
            accepted="ok" if gate.accept(s,sim) else "drop"
        status,u=gate.command(wall,sim)
        print(f"{wall//NS},{accepted},{status},{u:.9f}",file=sink)


if __name__=="__main__":
    replay(sys.stdin,sys.stdout)
