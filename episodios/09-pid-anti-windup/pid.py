"""PID de posição para um braço didático de um elo, em rad e N·m."""
import csv
import math
import sys
from dataclasses import dataclass

DT, LIMIT, KP, KI, KD = .01, .60, 2., 10., .25
LENGTH, MASS, G, DAMPING = .30, .30, 9.81, .02
J = MASS * LENGTH**2 / 3
GRAV = MASS * G * LENGTH / 2
INITIAL = -math.pi / 6
STEPS, BAND = 800, math.radians(.60)


def clamp(value):
    return max(-LIMIT, min(LIMIT, value))


@dataclass
class PID:
    protect: bool
    integral: float = 0.

    def step(self, target, q, qdot):
        """Retorna torque aplicado, pedido efetivo antes do corte e estado I."""
        error = target - q
        base = KP * error - KD * qdot   # D na medição, não na referência
        change = KI * error * DT        # integral armazenada como torque
        proposed = base + self.integral + change
        # A integração pode diminuir a saturação, mas não pode agravá-la.
        if not self.protect or not (
            (proposed > LIMIT and change > 0)
            or (proposed < -LIMIT and change < 0)
        ):
            self.integral += change
        requested = base + self.integral
        return clamp(requested), requested, self.integral


def analytic(q, v, torque):
    v += DT * (torque - GRAV * math.cos(q) - DAMPING * v) / J
    return q + DT * v, v


def simulate(protect, start=INITIAL, advance=analytic):
    ctrl, q, v = PID(protect), start, 0.
    rows = [(0., q, v, 0., 0., 0.)]
    for k in range(STEPS):
        torque, requested, integral = ctrl.step(0., q, v)
        q, v = advance(q, v, torque)
        rows.append(((k + 1) * DT, q, v, torque, requested, integral))
    return rows


def metrics(rows):
    last_out = max((k for k, r in enumerate(rows) if abs(r[1]) > BAND), default=-1)
    settle = (last_out + 1) * DT if last_out < STEPS else math.inf
    return (math.degrees(max(r[1] for r in rows)), settle,
            sum(abs(r[4]) > LIMIT for r in rows[1:]), rows[-1][3])


def report(name, rows):
    over, settle, satur, torque = metrics(rows)
    print(f"{name} {over:.6f} {settle:.2f} {satur:d} {torque:.6f}")


if __name__ == "__main__":
    writer = None
    if "--csv" in sys.argv:
        writer = csv.writer(sys.stdout)
        writer.writerow(("modo","t","q","qdot","torque","pedido","integral"))
    for label, protect in (("pid", False), ("anti-windup", True)):
        rows = simulate(protect)
        if writer:
            writer.writerows((label, *row) for row in rows)
        else:
            report(label, rows)
