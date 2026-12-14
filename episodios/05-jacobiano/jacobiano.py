"""Jacobiano translacional 2R: metros, radianos e vetores coluna."""
import numpy as np

L1, L2 = .30, .20


def direta(q):
    u, v = q
    return np.array([L1*np.cos(u)+L2*np.cos(u+v), L1*np.sin(u)+L2*np.sin(u+v)])


def jacobiano(q):
    u, v = q
    s1, c1, s12, c12 = np.sin(u), np.cos(u), np.sin(u+v), np.cos(u+v)
    return np.array([[-L1*s1-L2*s12, -L2*s12], [L1*c1+L2*c12, L2*c12]])


def dls(J, desejado, amortecimento=.03):
    """Resolve min ||J @ dq - desejado||² + lambda² ||dq||²."""
    if not np.isfinite(amortecimento) or amortecimento <= 0:
        raise ValueError("amortecimento precisa ser finito e positivo")
    return J.T @ np.linalg.solve(J@J.T + amortecimento**2*np.eye(2), desejado)


def ik_numerica(alvo, inicial, tol=1e-7, max_iter=250):
    """IK didática de posição; sem colisão, trajetória ou limites de junta."""
    alvo = np.asarray(alvo, dtype=float)
    q = np.asarray(inicial, dtype=float).copy()
    if alvo.shape != (2,) or q.shape != (2,) or not (np.isfinite(alvo).all() and np.isfinite(q).all()):
        raise ValueError("alvo e inicial precisam ser dois números finitos")
    r = np.linalg.norm(alvo)
    if not abs(L1-L2)-1e-12 <= r <= L1+L2+1e-12:
        return q, "fora do alcance", 0
    for passos in range(max_iter+1):
        erro = alvo-direta(q)
        if np.linalg.norm(erro) <= tol:
            return q, "convergiu", passos
        if passos == max_iter:
            break
        dq = dls(jacobiano(q),erro)
        tamanho = np.linalg.norm(dq)
        if tamanho < 1e-12:
            return q, "estagnou", passos
        q += dq * min(1., .2/tamanho)
    return q, "limite de iterações", max_iter


if __name__ == "__main__":
    q = np.deg2rad([0., 2.])
    J = jacobiano(q)
    v = np.array([.02,0.])
    for nome, dq in (("sem amortecimento",np.linalg.solve(J,v)), ("DLS",dls(J,v))):
        print(f"{nome}: ||qdot||={np.linalg.norm(dq):.6f} rad/s, ||Jqdot-v||={np.linalg.norm(J@dq-v)*1000:.6f} mm/s")
    for inicial in ([0.,0.],[0.,.25]):
        q,estado,passos=ik_numerica([.47,0.],inicial)
        print(f"IK de {inicial}: {estado}, {passos} passos, erro={np.linalg.norm(direta(q)-[.47,0.]):.3e} m")
