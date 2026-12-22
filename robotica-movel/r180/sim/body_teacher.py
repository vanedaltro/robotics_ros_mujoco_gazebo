"""Aula antes do treino: a rede imita o controlador clássico e corrige os próprios erros (DAgger).

Na primeira rodada quem dirige é o professor. Nas outras dirige a rede, e o professor só anota o que faria
em cada situação. Assim ela aprende a voltar dos lugares aonde os erros dela a levam.
"""

from concurrent.futures import ProcessPoolExecutor

import numpy as np
import torch

DISTANCE = 0.05  # ajuste do professor, o "clássico firme"
ROUNDS, EPISODES = 14, 24


def forward(weights, obs):
    """Média da política em NumPy, para os processos não carregarem o torch a cada chamada."""
    for w, b in weights[:-1]:
        obs = w @ obs + b
        obs = np.where(obs > 0, obs, np.exp(np.minimum(obs, 0)) - 1)  # ELU
    w, b = weights[-1]
    return np.clip(w @ obs + b, -1, 1)


def layers(policy):
    linear = [m for m in policy.mlp_extractor.policy_net if isinstance(m, torch.nn.Linear)] + [policy.action_net]
    return [(m.weight.detach().numpy().copy(), m.bias.detach().numpy().copy()) for m in linear]


def lesson(job):
    """Um ensaio. Devolve o que a rede viu e o que o professor faria."""
    seed, weights, make, teach = job
    env = make()
    obs, _ = env.reset(seed=seed)
    teacher = teach(env, DISTANCE)
    seen, answers, done = [], [], False
    while not done:
        answer = np.clip(teacher(env), -1, 1)
        seen.append(obs)
        answers.append(answer)
        obs, _, fell, over, _ = env.step(teacher if weights is None else forward(weights, obs))
        done = fell or over
    return np.array(seen, np.float32), np.array(answers, np.float32)


def imitate(model, seed, makers, teach, workers=8, rounds=ROUNDS, episodes=EPISODES):
    """makers são os ambientes, em rodízio, e teach a classe do professor.

    Ajusta a política do PPO às respostas do professor. Devolve [(situações vistas, erro médio)]."""
    policy, history, seen, answers = model.policy, [], [], []
    policy.set_training_mode(True)
    optimizer = torch.optim.Adam([*policy.mlp_extractor.policy_net.parameters(), *policy.action_net.parameters()], 1e-3)
    generator = torch.Generator().manual_seed(seed)
    first = 10_000_000 * (seed + 1)  # longe das sementes de validação e de teste
    with ProcessPoolExecutor(workers) as pool:
        for k in range(rounds):
            weights = layers(policy) if k else None
            jobs = [(first + k * episodes + i, weights, makers[i % len(makers)], teach) for i in range(episodes)]
            for a, b in pool.map(lesson, jobs):
                seen.append(a)
                answers.append(b)
            x, y = torch.from_numpy(np.concatenate(seen)), torch.from_numpy(np.concatenate(answers))
            losses = []
            for batch in torch.randint(len(x), (1500, 512), generator=generator):
                guess = policy.action_net(policy.mlp_extractor.forward_actor(x[batch]))
                loss = torch.nn.functional.mse_loss(guess, y[batch])
                optimizer.zero_grad()
                loss.backward()
                optimizer.step()
                losses.append(loss.item())
            history.append((len(x), float(np.sqrt(np.mean(losses[-200:])))))
    return history
