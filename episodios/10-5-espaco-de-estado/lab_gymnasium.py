"""Wrapper de estado completo ou encoder ideal, sem treino de agente."""
import gymnasium as gym
import numpy as np
from lab import C, G0, nonlinear


class ArmEnv(gym.Env):
    metadata = {"render_modes": []}

    def __init__(self, encoder_only=False):
        self.encoder_only = encoder_only
        self.observation_space = gym.spaces.Box(-np.inf,np.inf,shape=(1 if encoder_only else 2,),dtype=np.float64)
        self.action_space = gym.spaces.Box(-.6,.6,shape=(1,),dtype=np.float64)

    def _obs(self):
        return C @ self.x if self.encoder_only else self.x.copy()

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.x = np.array([0., float((options or {}).get("omega", .6))])
        self.k = 0
        return self._obs(), {}

    def step(self, action):
        self.x = nonlinear(self.x, float(action[0])-G0)
        self.k += 1
        return self._obs(), 0., False, self.k >= 40, {}


if __name__ == "__main__":
    from gymnasium.utils.env_checker import check_env
    for encoder in (False,True):
        env=ArmEnv(encoder)
        check_env(env,skip_render_check=True)
        a,_=env.reset(options={"omega":.6})
        b,_=env.reset(options={"omega":-.6})
        assert bool(np.array_equal(a,b)) == encoder
        for _ in range(40):
            _,_,_,done,_=env.step(np.array([G0]))
        assert done
    print(f"Gymnasium {gym.__version__}; dois modos de observação validados.")
