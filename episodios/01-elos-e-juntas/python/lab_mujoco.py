"""Gymnasium expõe poses prescritas; ainda não é um ambiente de controle/RL."""
from math import radians, pi
from pathlib import Path

import gymnasium as gym
from gymnasium import spaces
import mujoco
import numpy as np

from arm import casos


class Braco2R(gym.Env):
    def __init__(self):
        self.model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("arm.xml")))
        self.data = mujoco.MjData(self.model)
        self.action_space = spaces.Box(-pi, pi, (2,), dtype=np.float64)
        self.observation_space = spaces.Box(-1., 1., (2,), dtype=np.float64)
        self.juntas = [self.model.joint(nome).qposadr.item() for nome in ("ombro", "cotovelo")]

    def _pose(self, q):
        self.data.qpos[self.juntas] = q
        mujoco.mj_forward(self.model, self.data)
        return (self.data.site("ponta").xpos - self.data.body("base").xpos)[:2].copy()

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        mujoco.mj_resetData(self.model, self.data)
        return self._pose([0., 0.]), {}

    def step(self, action):
        action = np.asarray(action, dtype=np.float64)
        if not self.action_space.contains(action):
            raise ValueError("Informe dois ângulos válidos em radianos")
        return self._pose(action), 0., False, False, {}


if __name__ == "__main__":
    from gymnasium.utils.env_checker import check_env
    env = Braco2R()
    check_env(env, skip_render_check=True)
    print(f"MuJoCo {mujoco.__version__} | Gymnasium {gym.__version__}")
    erro_max = 0.
    for a, b, ref in casos():
        env.reset(seed=7)
        xy, _, _, _, _ = env.step([radians(a), radians(b)])
        erro = float(np.linalg.norm(xy - ref))
        erro_max = max(erro_max, erro)
        print(f"{a:+.0f}°, {b:+.0f}° → ({xy[0]:+.6f}, {xy[1]:+.6f}) m; erro {erro:.2e} m")
        assert erro < 1e-9
    print(f"Erro máximo: {erro_max:.3e} m")
    env.close()
