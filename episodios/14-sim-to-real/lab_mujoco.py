"""Segundo motor de física: não é teste em robô real."""
import json
import gymnasium as gym
import mujoco
import numpy as np
from sim import DT, LIMIT, eval_cases, summary

class Arm(gym.Env):
    def __init__(self, world):
        m=.30+world.payload
        center=(.30*.15+world.payload*.30)/m
        inertia=.009+world.payload*.30**2-m*center**2
        xml=f"""<mujoco><compiler angle="radian"/>
          <option timestep="{DT}" gravity="0 -9.81 0" integrator="Euler">
            <flag eulerdamp="disable"/>
          </option>
          <worldbody><body>
            <joint name="ombro" type="hinge" axis="0 0 1" damping="{world.damping}" frictionloss="{world.friction}"/>
            <inertial mass="{m}" pos="{center} 0 0" diaginertia=".0001 {inertia} {inertia}"/>
            <geom type="capsule" fromto="0 0 0 .30 0 0" size=".015" contype="0" conaffinity="0"/>
          </body></worldbody>
          <actuator><motor joint="ombro" gear="{world.gain}" ctrllimited="true" ctrlrange="-.60 .60"/></actuator>
        </mujoco>"""
        self.m=mujoco.MjModel.from_xml_string(xml)
        self.d=mujoco.MjData(self.m)
        self.q0=world.q0
        self.action_space=gym.spaces.Box(-LIMIT,LIMIT,(1,),np.float64)
        self.observation_space=gym.spaces.Box(-np.inf,np.inf,(2,),np.float64)

    def read(self):
        return np.array([self.d.qpos[0],self.d.qvel[0]])

    def reset(self,*,seed=None,options=None):
        super().reset(seed=seed)
        mujoco.mj_resetData(self.m,self.d)
        self.d.qpos[0]=self.q0
        mujoco.mj_forward(self.m,self.d)
        return self.read(),{}

    def step(self,action):
        self.d.ctrl[0]=action[0]
        mujoco.mj_step(self.m,self.d)
        return self.read(),0.,False,False,{}

def integrate(world):
    arm=Arm(world)
    arm.reset(seed=14)
    def advance(u):
        obs,*_=arm.step(np.array([u]))
        if not np.isfinite(obs).all():
            raise ValueError("estado inválido")
        return float(obs[0]),float(obs[1])
    return advance

if __name__=="__main__":
    import warnings
    from gymnasium.utils.env_checker import check_env
    from sim import World
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore",message=".*Box observation space.*infinity.*")
        check_env(Arm(World()),skip_render_check=True)
    print(f"MuJoCo {mujoco.__version__}; Gymnasium {gym.__version__}")
    print(json.dumps(summary(eval_cases(integrate)),indent=2))
