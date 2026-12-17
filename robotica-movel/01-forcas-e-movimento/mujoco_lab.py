import math
import mujoco
from modelo import estado

from itertools import product

for m, b in product((1.2, 3.2), (0.0, 1.0)):
    model = mujoco.MjModel.from_xml_string(f"""
<mujoco><option timestep="0.0005" gravity="0 0 0" integrator="RK4"/>
<worldbody><body name="carro"><joint name="x" type="slide" axis="1 0 0" damping="{b}"/>
<geom type="box" size=".1 .08 .04" mass="{m+0.8}" contype="0" conaffinity="0"/>
</body></worldbody><actuator><motor joint="x" gear="1"/></actuator></mujoco>""")
    data = mujoco.MjData(model)
    data.ctrl[0] = 2.0
    for _ in range(2000):
        mujoco.mj_step(model, data)
    ref_x, ref_v = estado(1, m, .05, .001, b, .05, .05)
    assert math.isclose(data.qpos[0], ref_x, abs_tol=1e-7)
    assert math.isclose(data.qvel[0], ref_v, abs_tol=1e-7)
    print(f"m_eff={m+0.8:g}, b={b:g}: x={data.qpos[0]:.9f} m, v={data.qvel[0]:.9f} m/s")
