"""Passa a rede treinada para 8 bits, escreve placa/src/pesos.h, mede quanto se perdeu e confere o C++ com o Python."""
import subprocess
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

from rede import ALTURA, COLUNAS, LARGURA, LINHAS, PLANTA, contas, rede
from treino import APARELHO, DADOS, carregar, janela_sorteada, janela_toda, medir, recortar

AQUI = Path(__file__).parent


def juntar(f):
    """Junta cada normalização com a convolução de antes: sobra um peso e um viés."""
    camadas = []
    for i in range(len(PLANTA)):
        conv, bn = f[3 * i], f[3 * i + 1]
        g = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        camadas.append((conv.weight * g[:, None, None, None], bn.bias - bn.running_mean * g, conv.stride[0], conv.groups))
    return camadas + [(f[-1].weight, f[-1].bias, 1, 1)]


def passar(camadas, x):
    """Rede com vírgula; devolve a saída de cada camada depois da ReLU."""
    saidas = []
    for i, (w, b, passo, g) in enumerate(camadas):
        x = F.conv2d(x, w, b, passo, w.shape[-1] // 2, groups=g)
        if i < len(camadas) - 1:
            x = F.relu(x)
        saidas.append(x)
    return saidas


def quantizar(camadas, fotos):
    """Passo de cada saída: o que perde menos ao cortar as fotos de calibração. Pesos: um passo por canal."""
    tetos = []
    for s in passar(camadas, (fotos - 128) / 128)[:-1]:
        v = s.flatten()[torch.randperm(s.numel(), device=s.device)[:400_000]]; m = float(v.max()); melhor = (1e9, m)
        for k in np.linspace(0.3, 1, 36):
            p = m * k / 255
            melhor = min(melhor, (float(((v / p).round().clamp(0, 255) * p - v).square().mean()), m * k))
        tetos.append(melhor[1])
    prontas, entra = [], 1 / 128
    for i, (w, b, passo, g) in enumerate(camadas):
        w, b = w.cpu().double(), b.cpu().double()
        pw = (w.abs().amax((1, 2, 3)) / 127).clamp(min=1e-8)
        q = (w / pw[:, None, None, None]).round().clamp(-127, 127)
        vies = (b / (pw * entra)).round()
        if i == 0:                                              # a foto entra de 0 a 255, e 128 é o zero dela
            vies -= 128 * q.sum((1, 2, 3))
        d = dict(q=q, vies=vies, passo=passo, g=g)
        if i < len(tetos):
            sai = tetos[i] / 255; fator = pw * entra / sai / 8
            desl = 30 - torch.floor(torch.log2(fator)); assert desl.min() > 32 and desl.max() < 62
            d |= dict(desl=desl - 32, mult=(fator * 2 ** desl).round().clamp(max=2 ** 31 - 1)); entra = sai
        else:
            d |= dict(escala=(pw * entra).float())
        prontas.append(d)
    return prontas


def inteira(camadas, x):
    """A mesma conta do C++, em Python. x: fotos em bytes, (n, 1, 96, 128)."""
    x = x.cpu().round().clamp(0, 255).float()
    for i, c in enumerate(camadas):
        if c["q"].shape[-1] == 3:
            x = F.pad(x, (1, 1, 1, 1), value=128 if i == 0 else 0)
        s = F.conv2d(x, c["q"].float(), None, c["passo"], groups=c["g"]).long() + c["vies"].long()[:, None, None]
        if "mult" not in c:
            return s.float() * c["escala"][:, None, None]
        d = c["desl"].long()[:, None, None]
        assert s.abs().max() < 2 ** 28                          # vezes 8 ainda cabe em 32 bits
        alto = s * 8 * c["mult"].long()[:, None, None] >> 32
        x = ((alto + (1 << (d - 1))) >> d).clamp(0, 255).float()


def escrever(camadas, limiar):
    def lista(tipo, nome, v):
        v = v.flatten().long().tolist()
        corpo = "\n".join("  " + ",".join(map(str, v[i:i + 24])) + "," for i in range(0, len(v), 24))
        return f"inline constexpr {tipo} {nome}[{len(v)}] = {{\n{corpo}\n}};\n"
    t = ["// Gerado por quantizar.py. Não edite.\n#pragma once\nnamespace yolo {\n"]
    w, h, entra, linhas, maior = LARGURA, ALTURA, 1, [], [0, 0]
    for i, ((tipo, sai, passo), c) in enumerate(zip(PLANTA, camadas)):
        t += [lista("int8_t", f"P{i}", c["q"]), lista("int32_t", f"V{i}", c["vies"]), lista("int32_t", f"M{i}", c["mult"]), lista("uint8_t", f"D{i}", c["desl"])]
        linhas.append(f"  {{Tipo::{tipo}, {entra}, {sai}, {passo}, P{i}, V{i}, M{i}, D{i}}},")
        w, h, entra = w // passo, h // passo, sai; maior[i % 2] = max(maior[i % 2], w * h * sai)
    u = camadas[-1]
    t += [lista("int8_t", "FIM_PESOS", u["q"]), lista("int32_t", "FIM_VIES", u["vies"]),
          f"inline constexpr float FIM_ESCALA[5] = {{{', '.join(f'{v:.9g}f' for v in u['escala'].tolist())}}};\n",
          f"inline constexpr int LARGURA = {LARGURA}, ALTURA = {ALTURA}, COLUNAS = {COLUNAS}, LINHAS = {LINHAS}, FIM_ENTRA = {entra};\n",
          f"inline constexpr int MAIOR_A = {maior[0]}, MAIOR_B = {maior[1]};\ninline constexpr float LIMIAR = {limiar:.2f}f;\n",
          "inline constexpr Camada CAMADAS[] = {\n" + "\n".join(linhas) + "\n};\n}  // namespace yolo\n"]
    (AQUI / "placa/src/pesos.h").write_text("".join(t))
    # Os mesmos inteiros em binário, para a cena do site rodar a rede no navegador.
    b = [np.asarray(v, tipo).tobytes() for c in camadas[:-1] for v, tipo in
         ((c["vies"], np.int32), (c["mult"], np.int32), (c["desl"], np.uint8), (c["q"].flatten(), np.int8))]
    b += [np.asarray(u["vies"], np.int32).tobytes(), np.asarray(u["escala"], np.float32).tobytes(), np.asarray(u["q"].flatten(), np.int8).tobytes()]
    (AQUI / "dados/yolo-esp32.bin").write_bytes(b"".join(b))


if __name__ == "__main__":
    torch.manual_seed(0)
    f = rede().to(APARELHO); f.load_state_dict(torch.load(DADOS / "rede.pt", map_location=APARELHO)); f.eval()
    with torch.no_grad():
        treino, prova = carregar("train"), carregar("val")
        t = [v[:768].to(APARELHO) for v in treino]
        camadas = juntar(f)
        q = quantizar(camadas, recortar(*t, janela_sorteada(t[2]))[0])
        antes = medir(lambda x: f((x - 128) / 128), prova)
        depois = medir(lambda x: inteira(q, x).to(APARELHO), prova)
        print("com vírgula: AP50 %.3f  limiar %.2f  precisão %.2f  cobertura %.2f" % antes)
        print("8 bits:      AP50 %.3f  limiar %.2f  precisão %.2f  cobertura %.2f" % depois)
        escrever(q, depois[1])
        p = [v[:300] for v in prova]
        fotos = recortar(p[0], p[1], p[2], janela_toda(p[2]))[0].round().clamp(0, 255)
        subprocess.run(["clang++", "-std=c++20", "-O2", "-Wall", "-o", "testes/conferir", "testes/conferir.cpp"], cwd=AQUI, check=True)
        fotos.byte().numpy().tofile(DADOS / "prova.bin")
        r = subprocess.run([AQUI / "testes/conferir"], input=fotos.byte().numpy().tobytes(), capture_output=True, check=True).stdout
        cpp, py = np.frombuffer(r, np.float32).reshape(300, 5, LINHAS, COLUNAS), inteira(q, fotos).numpy()
        print("C++ e Python: maior diferença em 300 fotos =", np.abs(cpp - py).max())
        total, pesos = contas()
        print(f"{total / 1e6:.1f} milhões de contas, {pesos} pesos, pesos.h pronto")
