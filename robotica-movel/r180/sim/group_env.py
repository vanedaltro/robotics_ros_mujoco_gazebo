"""Vários ambientes por processo. Com um por processo, a troca de mensagens custa mais que a física."""

from multiprocessing import get_context

import numpy as np
from stable_baselines3.common.vec_env import CloudpickleWrapper, DummyVecEnv, VecEnv

KEPT = ("episode", "terminal_observation", "TimeLimit.truncated")


def work(pipe, makers):
    env = DummyVecEnv(makers.var)
    pipe.send((env.observation_space, env.action_space))
    try:
        while True:
            order, value = pipe.recv()
            if order == "step":
                obs, rewards, dones, infos = env.step(value)
                pipe.send((obs, rewards, dones, [{k: info[k] for k in KEPT if k in info} for info in infos]))
            elif order == "seed":
                env.seed(value)
            elif order == "reset":
                pipe.send(env.reset())
            else:
                break
    except (EOFError, KeyboardInterrupt):
        pass
    env.close()


class GroupVecEnv(VecEnv):
    """makers é a lista de ambientes que cada processo simula, um depois do outro."""

    def __init__(self, makers, workers):
        context, each = get_context("spawn"), len(makers)
        self.each, self.pipes, self.processes = each, [], []
        for _ in range(workers):
            ours, theirs = context.Pipe()
            process = context.Process(target=work, args=(theirs, CloudpickleWrapper(makers)), daemon=True)
            process.start()
            theirs.close()
            self.pipes.append(ours)
            self.processes.append(process)
        observation_space, action_space = [pipe.recv() for pipe in self.pipes][0]
        super().__init__(workers * each, observation_space, action_space)

    def seed(self, seed=None):
        for i, pipe in enumerate(self.pipes):
            pipe.send(("seed", None if seed is None else seed + i * self.each))

    def reset(self):
        for pipe in self.pipes:
            pipe.send(("reset", None))
        return np.concatenate([pipe.recv() for pipe in self.pipes])

    def step_async(self, actions):
        for pipe, part in zip(self.pipes, np.split(actions, len(self.pipes))):
            pipe.send(("step", part))

    def step_wait(self):
        obs, rewards, dones, infos = zip(*[pipe.recv() for pipe in self.pipes])
        return np.concatenate(obs), np.concatenate(rewards), np.concatenate(dones), sum(infos, [])

    def close(self):
        for pipe, process in zip(self.pipes, self.processes):
            pipe.send(("close", None))
            process.join()

    def env_is_wrapped(self, wrapper_class, indices=None):
        return [False] * self.num_envs

    def get_attr(self, name, indices=None):
        if name == "render_mode":
            return [None] * self.num_envs
        raise NotImplementedError

    def set_attr(self, name, value, indices=None):
        raise NotImplementedError

    def env_method(self, name, *args, indices=None, **kwargs):
        raise NotImplementedError
