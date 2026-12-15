"""Confere a mesma malha em MuJoCo headless, usando velocidade ideal da simulação."""
from pathlib import Path
import mujoco
from pid import INITIAL, simulate, report


def main():
    model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco.xml")))
    print("MuJoCo", mujoco.__version__)
    for name, protect in (("pid", False), ("anti-windup", True)):
        data = mujoco.MjData(model)
        data.qpos[0] = INITIAL
        mujoco.mj_forward(model, data)

        def advance(q, v, torque):
            assert abs(data.qpos[0]-q) < 1e-12 and abs(data.qvel[0]-v) < 1e-12
            data.ctrl[0] = torque
            mujoco.mj_step(model, data)
            return float(data.qpos[0]), float(data.qvel[0])

        reference = simulate(protect)
        physics = simulate(protect, advance=advance)
        delta = max(abs(a[1]-b[1]) for a,b in zip(reference, physics))
        assert delta < 1e-10, delta
        report(name, physics)
        print(f"  maior diferença angular vs. modelo: {delta:.3e} rad")


if __name__ == "__main__":
    main()
