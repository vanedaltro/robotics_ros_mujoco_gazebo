"""Replay didático em milissegundos, com posição e velocidade sintéticas."""
from dataclasses import dataclass
from math import cos, floor, isfinite

PERIOD, TIMEOUT, PWM = 10, 80, 1023

@dataclass
class Gate:
    seq: int = 0
    received: int = 0
    q: float = 0.0
    w: float = 0.0

    def accept(self, t, seq, q, w):
        if (t < self.received or seq <= self.seq or not all(map(isfinite, (q, w)))
                or abs(q) > 3.2 or abs(w) > 20):
            return False
        self.seq, self.received, self.q, self.w = seq, t, q, w
        return True

    def output(self, t):
        if not self.seq:
            return "espera", 0.0, 0
        if not 0 <= t - self.received < TIMEOUT:
            return "vencido", 0.0, 0
        torque = max(-0.6, min(0.6, -2.2*self.q - 0.15*self.w + 0.44145*cos(self.q)))
        return "ativo", torque, floor(PWM * abs(torque)/0.6 + 0.5)

def trace():
    g = Gate()
    events = {t: (t//10-1, 0.10, 0.20) for t in range(20, 101, 10)}
    events.update({130: (9, -0.50, 0), 200: (10, float("nan"), 0),
                   260: (11, 0.25, 0.20), 290: (12, -0.50, 0)})
    for t in range(0, 421, PERIOD):
        event = "-"
        if t in events:
            event = "aceito" if g.accept(t, *events[t]) else "rejeitado"
        yield t, event, g.seq, *g.output(t)

if __name__ == "__main__":
    print("ms,entrada,seq_aceita,estado,torque_nm,duty")
    for t, event, seq, state, torque, duty in trace():
        print(f"{t},{event},{seq},{state},{torque:.6f},{duty}")
