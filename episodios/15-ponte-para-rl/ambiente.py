"""Braço vertical de 1 junta: Gymnasium e MuJoCo, sem acesso a hardware."""
import math
from dataclasses import dataclass
import gymnasium as gym
import mujoco
import numpy as np

DT, LIMIT, BUDGET = .01, .60, 200
BAND, MAX_ANGLE, DWELL = math.pi/90, math.pi/3, 15

def score(q, w, target, a, prev_dwell, step):
    err = q-target
    dwell = prev_dwell+1 if abs(err)<=BAND and abs(w)<=.20 else 0
    fail = bool(abs(q)>MAX_ANGLE)
    success = bool(dwell>=DWELL and not fail)
    terminated = success or fail
    truncated = bool(step>=BUDGET and not terminated)
    reward = -(err*err+.03*w*w+.04*a*a) + 2*success-2*fail
    return reward, dwell, success, fail, terminated, truncated

@dataclass(frozen=True)
class Case:
    q: float
    w: float
    target: float
    payload: float
    damping: float
    impulse: float

def new_case(rng):
    return Case(
        rng.uniform(-.55,.10),rng.uniform(-.25,.25),
        rng.uniform(-.13,.28),rng.uniform(0,.045),
        rng.uniform(.018,.05),rng.uniform(-.90,.90))

class ArmEnv(gym.Env):
    metadata={"render_modes":[]}
    def __init__(self):
        self.action_space = gym.spaces.Box(-1.,1.,(1,),np.float64)
        self.observation_space = gym.spaces.Box(-np.inf,np.inf,(5,),np.float64)

    def _obs(self):
        return np.array([self.d.qpos[0],self.d.qvel[0],self.case.target,
                         self.dwell/DWELL,self.t/BUDGET],np.float64)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        c=(options or {}).get("case")
        self.case=c if c is not None else new_case(self.np_random)
        c=self.case
        mass=.30+c.payload
        com=(.30*.15+c.payload*.30)/mass
        i=.009+c.payload*.30**2-mass*com**2
        self.m=mujoco.MjModel.from_xml_string(f"""<mujoco>
          <option timestep="{DT}" gravity="0 -9.81 0" integrator="Euler">
            <flag eulerdamp="disable"/>
          </option><worldbody><body>
            <joint name="ombro" type="hinge" axis="0 0 1" damping="{c.damping}"/>
            <inertial mass="{mass}" pos="{com} 0 0" diaginertia=".0001 {i} {i}"/>
            <geom type="capsule" fromto="0 0 0 .30 0 0" size=".015" contype="0" conaffinity="0"/>
          </body></worldbody><actuator><motor joint="ombro" ctrllimited="true" ctrlrange="-.60 .60"/></actuator></mujoco>""")
        self.d=mujoco.MjData(self.m)
        self.d.qpos[0],self.d.qvel[0]=c.q,c.w
        mujoco.mj_forward(self.m,self.d)
        self.t=self.dwell=0
        self.done=False
        return self._obs(),{}

    def step(self, action):
        if self.done:
            raise RuntimeError("chame reset após terminated ou truncated")
        a=np.asarray(action,np.float64)
        if a.shape!=(1,) or not np.isfinite(a).all():
            raise ValueError("esperada uma ação finita de shape (1,)")
        a=float(np.clip(a[0],-1,1))
        self.d.ctrl[0]=LIMIT*a
        if self.t==10:
            self.d.qvel[0]+=self.case.impulse
        mujoco.mj_step(self.m,self.d)
        self.t+=1
        q,w=self.d.qpos[0],self.d.qvel[0]
        r,self.dwell,ok,fail,end,cut=score(q,w,self.case.target,a,self.dwell,self.t)
        self.done=end or cut
        return self._obs(), float(r), end, cut, {
            "success":ok, "failure":fail, "torque":LIMIT*a, "a":a}
