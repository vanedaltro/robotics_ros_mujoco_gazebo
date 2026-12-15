"""Gymnasium expõe somente o encoder. MuJoCo fornece a referência prescrita."""
from math import cos, radians, sin
from pathlib import Path
import gymnasium as gym
import mujoco
import numpy as np
from encoder import encode, unwrap, N

DT = .01
STEPS = 300

def reference(t):
    return radians(359.7 + 30*t + 8*sin(3*t)), radians(30 + 24*cos(3*t))

class BracoPrescrito(gym.Env):
    observation_space = gym.spaces.Discrete(N)
    action_space = gym.spaces.Discrete(1)

    def __init__(self, noise_deg=0.):
        self.model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("modelo.xml")))
        self.data = mujoco.MjData(self.model)
        self.noise_deg = noise_deg

    def _sample(self):
        t = self.k*DT
        q, dq = reference(t)
        self.data.qpos[:] = q, radians(60)
        self.data.qvel[:] = dq, 0
        mujoco.mj_forward(self.model, self.data)
        angle, velocity = map(float, self.data.sensordata[:2])
        obs = encode(angle + radians(self.np_random.normal(0, self.noise_deg)))
        return obs, {"t": t, "q_rad": angle, "dq_rad_s": velocity}

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.k = 0
        return self._sample()

    def step(self, action):
        if not self.action_space.contains(action) or self.k >= STEPS:
            raise ValueError("somente ação 0; faça reset ao fim")
        self.k += 1
        obs, info = self._sample()
        return obs, 0., False, self.k >= STEPS, info

def capture(noise, seed):
    env = BracoPrescrito(noise)
    obs, info = env.reset(seed=seed)
    samples = [(info["t"], obs)]
    errors = []
    for _ in range(STEPS):
        obs, _, _, _, info = env.step(0)
        samples.append((info["t"], obs))
        errors.extend(abs(a-b) for a,b in zip(reference(info["t"]), (info["q_rad"], info["dq_rad_s"])))
    env.close()
    assert max(errors) < 1e-12
    return samples

def evaluate(seed):
    clean = capture(0, seed)
    noisy = capture(.2, seed)
    dropped = [s for i,s in enumerate(noisy) if i%7 != 3]
    assert any(b[1]<a[1] for a,b in zip(clean,clean[1:]))
    def errors(samples, span, end_times):
        continuous = list(unwrap(samples))
        data = {b[0]: ((b[1]-a[1])*360/N/(b[0]-a[0]))
                for j,b in enumerate(continuous) if j>=span
                for a in [continuous[j-span]]}
        # Compara a velocidade instantânea ao final da janela: penaliza atraso.
        return [data[t] - np.degrees(reference(t)[1]) for t in end_times]
    common = [t for t,_ in dropped[4:]]
    results = [errors(clean,1,common), errors(clean,4,common),
               errors(noisy,1,common), errors(noisy,4,common),
               errors(dropped,1,common), errors(dropped,4,common)]
    return [float(np.sqrt(np.mean(np.square(e)))) for e in results]

if __name__ == "__main__":
    from gymnasium.utils.env_checker import check_env
    check_env(BracoPrescrito(), skip_render_check=True)
    table = np.array([evaluate(seed) for seed in (7, 19, 37)])
    print(f"MuJoCo {mujoco.__version__} / Gymnasium {gym.__version__}")
    print("Ordem: limpo 1/4, ruído 1/4, ruído + perdas 1/4. RMSE em graus/s.")
    print(np.round(table, 3))
    print("Média de três RMSE:", np.round(table.mean(axis=0), 3))
