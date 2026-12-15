from pathlib import Path
import mujoco
import numpy as np
from lab import A, B, G0, DT, nonlinear

m = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco.xml")))
site = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_SITE, "ponta")
assert m.opt.timestep == DT


def step(x, u):
    d = mujoco.MjData(m)
    d.qpos[0], d.qvel[0], d.ctrl[0] = x[0], x[1], G0 + u
    mujoco.mj_step(m, d)
    return np.r_[d.qpos.copy(), d.qvel.copy()]


if __name__ == "__main__":
    origin, h = np.zeros(2), 1e-5
    a = np.column_stack([(step(e*h, 0)-step(-e*h, 0))/(2*h) for e in np.eye(2)])
    b = (step(origin,h)-step(origin,-h))/(2*h)
    print("A/B: erros absolutos máximos", np.max(abs(a-A)), np.max(abs(b-B[:,0])))
    np.testing.assert_allclose(a,A,atol=1e-9,rtol=0)
    np.testing.assert_allclose(b,B[:,0],atol=1e-9,rtol=0)
    worst=0.
    for q0,w0 in ((0.,.6),(0.,-.6),(.02,0.),(.6,0.)):
        d = mujoco.MjData(m)
        d.qpos[0],d.qvel[0],d.ctrl[0] = q0,w0,G0
        x=np.array([q0,w0])
        for k in range(100):
            mujoco.mj_step(m,d)
            x=nonlinear(x,0.)
            worst=max(worst,abs(d.qpos[0]-x[0]))
        mujoco.mj_forward(m,d)
        np.testing.assert_allclose(d.site_xpos[site,:2], .30*np.array([np.cos(x[0]),np.sin(x[0])]),atol=1e-10)
    assert worst < 1e-10
    print(f"MuJoCo {mujoco.__version__}; 400 passos; erro angular máximo: {worst:.3e} rad")
