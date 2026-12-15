"""Ponte didática: usa torque do controlador em física simulada, nunca o duty."""
from math import degrees
from pathlib import Path
import gymnasium as gym
import mujoco
import numpy as np
from replay import Gate

class Braco(gym.Env):
    def __init__(self):
        self.model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco.xml")))
        self.data = mujoco.MjData(self.model)
        self.action_space = gym.spaces.Box(-0.6, 0.6, (1,), np.float64)
        self.observation_space = gym.spaces.Box(-np.inf, np.inf, (2,), np.float64)

    def observe(self):
        return np.array([self.data.qpos[0], self.data.qvel[0]])

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        mujoco.mj_resetData(self.model,self.data)
        self.data.qpos[0] = 0.10
        self.data.qvel[0] = 0.20
        mujoco.mj_forward(self.model,self.data)
        return self.observe(), {}

    def step(self, action):
        self.data.ctrl[0] = action[0]
        mujoco.mj_step(self.model,self.data)
        obs = self.observe()
        return obs, 0.0, False, False, {}

def run(dropout):
    env, gate = Braco(), Gate()
    obs, _ = env.reset(seed=13)
    for t in range(0,421,10):
        if not (dropout and 110 <= t < 260):
            gate.accept(t, t//10+1, *obs)
        state, torque, _ = gate.output(t)
        yield t, degrees(obs[0]), state, torque
        obs, *_ = env.step(np.array([torque]))

if __name__=="__main__":
    from gymnasium.utils.env_checker import check_env

    check_env(Braco(),skip_render_check=True)
    print("MuJoCo",mujoco.__version__,"Gymnasium",gym.__version__)
    for name, fault in [("normal",False),("pausa",True)]:
        rows=list(run(fault))
        stale=[row[0] for row in rows if row[2]=="vencido"]
        print(name, "primeiro_timeout", next(iter(stale),None), "q260", rows[26][1])
        assert stale==(list(range(180,260,10)) if fault else [])
        assert all(np.isfinite(row[1]) for row in rows)
