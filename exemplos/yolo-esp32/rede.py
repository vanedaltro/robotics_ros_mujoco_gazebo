"""O YOLO de bolso: foto cinza de 128 × 96 entra, grade de 8 × 6 com [há gente?, x, y, largura, altura] sai."""
import torch
from torch import nn

LARGURA, ALTURA, COLUNAS, LINHAS = 128, 96, 8, 6
# (tipo, saídas, passo). "cheia" olha 3x3 em todos os canais; "fundo" olha 3x3 em cada canal; "ponto" mistura os canais em 1x1.
PLANTA = [("cheia", 16, 2),
          ("fundo", 16, 2), ("ponto", 32, 1),
          ("fundo", 32, 1), ("ponto", 48, 1),
          ("fundo", 48, 2), ("ponto", 96, 1),
          ("fundo", 96, 1), ("ponto", 96, 1),
          ("fundo", 96, 2), ("ponto", 176, 1),
          ("fundo", 176, 1), ("ponto", 176, 1),
          ("fundo", 176, 1), ("ponto", 176, 1),
          ("fundo", 176, 1), ("ponto", 176, 1)]


def rede():
    camadas, entra = [], 1
    for tipo, sai, passo in PLANTA:
        lado = 1 if tipo == "ponto" else 3
        camadas += [nn.Conv2d(entra, sai, lado, passo, lado // 2, groups=entra if tipo == "fundo" else 1, bias=False),
                    nn.BatchNorm2d(sai), nn.ReLU()]
        entra = sai
    return nn.Sequential(*camadas, nn.Conv2d(entra, 5, 1))


def contas():
    """Multiplicações por foto e pesos."""
    total, pesos, entra, w, h = 0, 0, 1, LARGURA, ALTURA
    for tipo, sai, passo in [*PLANTA, ("ponto", 5, 1)]:
        w, h = w // passo, h // passo
        p = {"cheia": 9 * entra * sai, "fundo": 9 * sai, "ponto": entra * sai}[tipo]
        total, pesos, entra = total + p * w * h, pesos + p, sai
    return total, pesos


def caixas(saida):
    """Saída crua (n, 5, 6, 8) para nota e caixas [x0, y0, x1, y1] em fração da foto."""
    n = len(saida)
    y, x = torch.meshgrid(torch.arange(LINHAS, device=saida.device), torch.arange(COLUNAS, device=saida.device), indexing="ij")
    s = torch.sigmoid(saida)
    cx, cy = (x + 2 * s[:, 1] - 0.5) / COLUNAS, (y + 2 * s[:, 2] - 0.5) / LINHAS
    w, h = s[:, 3], s[:, 4]
    c = torch.stack([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], -1)
    return s[:, 0].reshape(n, -1), c.reshape(n, -1, 4)


if __name__ == "__main__":
    print("%.2f milhões de contas, %d pesos" % (contas()[0] / 1e6, contas()[1]))
