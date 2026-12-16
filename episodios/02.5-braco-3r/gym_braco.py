"""Ambiente didático de cinemática: uma ação é uma pose, não um torque."""
from pathlib import Path

import gymnasium as gym
import mujoco
import numpy as np


class Braco3R(gym.Env):
    def __init__(self):
        self.model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco_3r.xml")))
        self.data = mujoco.MjData(self.model)
        self.action_space = gym.spaces.Box(-180.0, 180.0, (3,), dtype=np.float64)
        self.observation_space = gym.spaces.Box(-1.0, 1.0, (3,), dtype=np.float64)

    def _pose(self, angles):
        self.data.qpos[:] = np.deg2rad(angles)
        mujoco.mj_forward(self.model, self.data)
        return self.data.site("ponta").xpos.copy()

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        return self._pose([0, 0, 0]), {}

    def step(self, action):
        if not self.action_space.contains(action):
            raise ValueError("esperava três ângulos em graus, entre −180 e 180")
        return self._pose(action), 0.0, False, False, {}


if __name__ == "__main__":
    from gymnasium.utils.env_checker import check_env
    from conferir import CASES, near, oracle

    env = Braco3R()
    check_env(env, skip_render_check=True)
    env.reset(seed=25)
    for q in CASES:
        xyz, *_ = env.step(np.array(q))
        near(xyz,[row[3] for row in oracle(q)[:3]])
    print(f"Gymnasium {gym.__version__}: check_env e {len(CASES)} posições conferidas")
