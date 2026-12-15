"""Mesmo braço no protocolo reset/step; experimento sem política aprendida."""
import numpy as np
import gymnasium as gym
from mpc import LIMIT, MAX, MPC, TARGET, plant


class ArmEnv(gym.Env):
    metadata = {"render_modes": []}

    def __init__(self, impulse=0.):
        self.impulse = impulse
        self.observation_space = gym.spaces.Box(-np.inf,np.inf,shape=(2,),dtype=np.float64)
        self.action_space = gym.spaces.Box(-MAX,MAX,shape=(1,),dtype=np.float64)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.x = np.array([-np.pi/180., 0.])
        self.k = 0
        return self.x.copy(), {}

    def step(self, action):
        self.x = np.asarray(plant(*self.x,float(action[0])))
        self.k += 1
        violation = bool(abs(self.x[0]) > LIMIT)
        reward = -float((self.x[0]-TARGET)**2)
        if self.k == 30:
            # Distúrbio disponível ao controlador ANTES da próxima ação.
            self.x[1] += self.impulse
        return self.x.copy(),reward,False,self.k>=100,{"violation":violation}


if __name__ == "__main__":
    from gymnasium.utils.env_checker import check_env
    env = ArmEnv(.8)
    check_env(env,skip_render_check=True)
    x,_=env.reset(seed=0)
    ctrl=MPC()
    violations=0
    for k in range(100):
        u,_=ctrl.step(*x)
        x,_,terminated,truncated,info=env.step(np.array([u]))
        violations+=int(info["violation"])
        assert not terminated and truncated == (k==99)
    assert violations==4
    print(f"Gymnasium {gym.__version__}: 100 passos, {violations} amostras fora da faixa.")
