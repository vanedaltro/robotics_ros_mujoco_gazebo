"""Interface Gymnasium para o mesmo modelo analítico, sem aprendizado."""
import gymnasium as gym
from gymnasium import spaces
from gymnasium.utils.env_checker import check_env
import numpy as np
from feedforward import CASOS, INITIAL, LIMIT, STEPS, avancar, comando, simular


class BracoComCarga(gym.Env):
    def __init__(self, carga):
        super().__init__()
        self.carga = carga
        self.observation_space = spaces.Box(-np.inf, np.inf, (2,), dtype=np.float64)
        self.action_space = spaces.Box(-LIMIT, LIMIT, (1,), dtype=np.float64)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.k, self.q, self.v = 0, INITIAL, 0.
        return np.array([self.q, self.v]), {}

    def step(self, action):
        if not self.action_space.contains(action):
            raise ValueError("Torque fora do espaço de ação")
        self.q, self.v = avancar(self.q, self.v, float(action[0]), self.carga)
        self.k += 1
        return np.array([self.q, self.v]), -abs(self.q), False, self.k >= STEPS, {}


if __name__ == "__main__":
    check_env(BracoComCarga(0.), skip_render_check=True)
    for caso in CASOS:
        env = BracoComCarga(caso.carga)
        obs, _ = env.reset(seed=10)
        for k, r in enumerate(simular(caso)[1:], start=1):
            u = comando(*obs, caso.estimada)[-1]
            obs, _, term, trunc, _ = env.step(np.array([u]))
            np.testing.assert_allclose(obs, r[1:3], rtol=0., atol=1e-12)
            assert not term and trunc == (k == STEPS)
        env.close()
    print(f"Gymnasium {gym.__version__}: {len(CASOS)*STEPS} transições verificadas")
