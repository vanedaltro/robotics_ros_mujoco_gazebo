"""Mesmo modelo analítico por trás da interface reset/step do Gymnasium."""
import numpy as np
import gymnasium as gym
from gymnasium import spaces
from gymnasium.utils.env_checker import check_env
from pid import analytic, PID, DT, INITIAL, LIMIT, STEPS, simulate


class Braco(gym.Env):
    def __init__(self):
        super().__init__()
        self.observation_space = spaces.Box(-np.inf, np.inf, shape=(2,), dtype=np.float64)
        self.action_space = spaces.Box(-LIMIT, LIMIT, shape=(1,), dtype=np.float64)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.q, self.v, self.k = INITIAL, 0., 0
        return np.array([self.q, self.v]), {}

    def step(self, action):
        if not self.action_space.contains(action):
            raise ValueError("Ação deve ser um torque dentro do limite do motor")
        self.q, self.v = analytic(self.q, self.v, float(action[0]))
        self.k += 1
        # Apenas uma métrica didática: neste episódio não há treino de RL.
        reward = -abs(self.q)
        return np.array([self.q, self.v]), reward, False, self.k >= STEPS, {"t": self.k * DT}


if __name__ == "__main__":
    env = Braco()
    check_env(env, skip_render_check=True)
    for mode in (False, True):
        obs, _ = env.reset(seed=9)
        ctrl = PID(mode)
        for k, row in enumerate(simulate(mode)[1:], start=1):
            action, _, _ = ctrl.step(0., *obs)
            obs, _, term, trunc, info = env.step(np.asarray([action], dtype=np.float64))
            np.testing.assert_allclose(obs, row[1:3], rtol=0., atol=1e-12)
            assert not term and trunc == (k == STEPS) and info["t"] == row[0]
    env.close()
    print("Gymnasium: check_env e 1.600 transições conferidas; sem treino de RL.")
