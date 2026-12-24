"""Treina a rede com as fotos do COCO e mede no val2017, que ela nunca viu.  python treino.py [épocas] [pico da taxa de aprendizado] [arquivo]"""
import io, json, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

from rede import ALTURA, COLUNAS, LARGURA, LINHAS, caixas, rede

DADOS = Path(__file__).parent / "dados"
LADO, MAX = 256, 16                       # fotos guardadas em 256 x 256; até 16 pessoas por foto
APARELHO = "mps" if torch.backends.mps.is_available() else "cpu"


def ler(item):
    abre, nome, (w, h, ps) = item
    f = Image.open(io.BytesIO(abre(nome))).convert("L")
    k = LADO / max(w, h)
    f = np.asarray(f.resize((max(1, round(w * k)), max(1, round(h * k))), Image.BILINEAR))
    foto = np.full((LADO, LADO), 114, np.uint8)
    foto[:f.shape[0], :f.shape[1]] = f
    caixa = np.zeros((MAX, 5), np.float32)
    for i, (x, y, l, a, multidao) in enumerate(sorted(ps, key=lambda p: -p[2] * p[3])[:MAX]):
        caixa[i] = [x * k, y * k, (x + l) * k, (y + a) * k, 2 if multidao else 1]
    return foto, caixa, (f.shape[1], f.shape[0])


def carregar(parte):
    pronto = DADOS / f"{parte}.npz"
    if not pronto.exists():
        marcas = json.load(open(DADOS / f"{parte}.json"))
        if parte == "val":
            z = zipfile.ZipFile(DADOS / "val2017.zip")
            itens = [(lambda n: z.read(f"val2017/{n}"), n, m) for n, m in marcas.items()]
            lidos = [ler(i) for i in itens]                      # um zip aberto não divide leitura
        else:
            itens = [(lambda n: (DADOS / "train" / n).read_bytes(), n, m) for n, m in marcas.items() if (DADOS / "train" / n).exists()]
            with ThreadPoolExecutor(8) as fila:
                lidos = list(fila.map(ler, itens))
        np.savez(pronto, fotos=np.stack([l[0] for l in lidos]), caixas=np.stack([l[1] for l in lidos]), tamanhos=np.array([l[2] for l in lidos]))
    d = np.load(pronto)
    return [torch.from_numpy(d[k]) for k in ("fotos", "caixas", "tamanhos")]


def recortar(fotos, cx, tam, janela, vira=None):
    """janela (n, 3): canto x, canto y e largura em pixels da foto guardada. Altura = 3/4 da largura."""
    n = len(fotos); x0, y0, l = janela.unbind(1); a = l * ALTURA / LARGURA
    v = torch.zeros(n, device=fotos.device) if vira is None else vira
    s = 1 - 2 * v
    theta = torch.zeros(n, 2, 3, device=fotos.device)
    theta[:, 0, 0], theta[:, 0, 2] = s * l / LADO, (2 * x0 + l) / LADO - 1
    theta[:, 1, 1], theta[:, 1, 2] = a / LADO, (2 * y0 + a) / LADO - 1
    grade = F.affine_grid(theta, (n, 1, ALTURA * 2, LARGURA * 2), align_corners=False)
    f = F.grid_sample(fotos[:, None].float() - 114, grade, align_corners=False) + 114
    f = F.avg_pool2d(f, 2)                # média de 2 x 2: diminui sem serrilhar
    c = cx.clone()
    c[..., [0, 2]] = (c[..., [0, 2]] - x0[:, None, None]) / l[:, None, None]
    c[..., [1, 3]] = (c[..., [1, 3]] - y0[:, None, None]) / a[:, None, None]
    if vira is not None:
        esp = c.clone(); esp[..., 0], esp[..., 2] = 1 - c[..., 2], 1 - c[..., 0]
        c = torch.where(v[:, None, None] > 0, esp, c)
    inteira = (c[..., 2] - c[..., 0]) * (c[..., 3] - c[..., 1])
    c[..., :4] = c[..., :4].clamp(0, 1)
    visivel = (c[..., 2] - c[..., 0]) * (c[..., 3] - c[..., 1])
    pouco = visivel < 0.25 * inteira
    c[..., 4] = torch.where((c[..., 4] > 0) & (visivel > 1e-5), torch.where(pouco, 2.0, c[..., 4]), 0.0)
    return f, c


def janela_toda(tam):
    """A foto inteira dentro de um quadro 4:3, com borda cinza no que faltar."""
    w, h = tam.float().unbind(1); l = torch.maximum(w, h * LARGURA / ALTURA)
    return torch.stack([(w - l) / 2, (h - l * ALTURA / LARGURA) / 2, l], 1)


def janela_sorteada(tam):
    j = janela_toda(tam); n = len(tam)
    k = torch.exp(torch.empty(n, device=tam.device).uniform_(np.log(0.45), np.log(1.25)))
    l = j[:, 2] * k; w, h = tam.float().unbind(1); a = l * ALTURA / LARGURA
    r = torch.rand(n, 2, device=tam.device)
    return torch.stack([torch.where(l < w, r[:, 0] * (w - l), (r[:, 0] - 0.5) * (l - w) + (w - l) / 2),
                        torch.where(a < h, r[:, 1] * (h - a), (r[:, 1] - 0.5) * (a - h) + (h - a) / 2), l], 1)


def iou(a, b):
    m = (torch.minimum(a[..., 2:4], b[..., 2:4]) - torch.maximum(a[..., :2], b[..., :2])).clamp(min=0).prod(-1)
    area = lambda c: (c[..., 2] - c[..., 0]).clamp(min=0) * (c[..., 3] - c[..., 1]).clamp(min=0)
    return m / (area(a) + area(b) - m + 1e-9)


def gabarito(c):
    """Para cada célula: 1 tem gente, 0 não tem, -1 tanto faz; e a caixa certa. A célula do centro e as vizinhas a até meia célula respondem."""
    n, d = len(c), c.device
    y, x = torch.meshgrid(torch.arange(LINHAS, device=d) + 0.5, torch.arange(COLUNAS, device=d) + 0.5, indexing="ij")
    x, y = x.reshape(1, -1, 1) / COLUNAS, y.reshape(1, -1, 1) / LINHAS
    x0, y0, x1, y1, tipo = [v[:, None] for v in c.unbind(-1)]
    dx, dy = (x - (x0 + x1) / 2).abs() * COLUNAS, (y - (y0 + y1) / 2).abs() * LINHAS
    pequena = (y1 - y0) < 0.12
    perto = (dx < 0.9) & (dy < 0.9) & (tipo == 1) & ~pequena
    dentro = (x > x0) & (x < x1) & (y > y0) & (y < y1) & ((tipo == 2) | ((tipo == 1) & pequena))
    area = torch.where(perto, (x1 - x0) * (y1 - y0) + 0.05 * (dx + dy), torch.full_like(dx, 9.0))
    qual = area.argmin(-1)
    alvo = torch.where(perto.any(-1), 1.0, torch.where(dentro.any(-1), -1.0, 0.0))
    return alvo, torch.gather(c[..., :4], 1, qual[..., None].expand(-1, -1, 4))


def perda(saida, c):
    alvo, certa = gabarito(c)
    nota, dada = caixas(saida); cru = saida[:, 0].flatten(1); tem = alvo == 1
    qualidade = iou(dada, certa)
    meta = torch.where(tem, 0.5 + 0.5 * qualidade.detach(), torch.zeros_like(cru))    # a nota aprende também a qualidade da caixa
    p = torch.sigmoid(cru)
    bce = F.binary_cross_entropy_with_logits(cru, meta, reduction="none") * (meta - p).abs() ** 1.5
    n = tem.sum().clamp(min=1)
    l1 = ((dada - certa).abs().sum(-1) * tem).sum() / n
    return 4 * (bce * (alvo >= 0)).sum() / n + 2 * ((1 - qualidade) * tem).sum() / n + l1


def limpar(nota, c, corte=0.5):
    """NMS: fica a caixa de maior nota, e as que se sobrepõem a ela saem."""
    ordem, ficam = np.argsort(-nota), []
    for i in ordem:
        if all(float(iou(torch.tensor(c[i]), torch.tensor(c[j]))) < corte for j in ficam):
            ficam.append(i)
    return ficam


def medir(f, dados, menor=0.25, corte=0.5):
    """AP50 para pessoas com altura de pelo menos 1/4 da foto. Menores e multidões não contam nem a favor nem contra."""
    fotos, cx, tam = dados; todas, acertos, total = [], [], 0
    for i in range(0, len(fotos), 250):
        x, c = recortar(fotos[i:i + 250].to(APARELHO), cx[i:i + 250].to(APARELHO), tam[i:i + 250].to(APARELHO), janela_toda(tam[i:i + 250].to(APARELHO)))
        nota, dada = (v.cpu().numpy() for v in caixas(f(x))); c = c.cpu().numpy()
        for k in range(len(c)):
            reais = c[k][c[k][:, 4] > 0]; vale = (reais[:, 4] == 1) & (reais[:, 3] - reais[:, 1] >= menor); total += vale.sum(); usada = np.zeros(len(reais), bool)
            quem = np.flatnonzero(nota[k] > 0.05); m = limpar(nota[k][quem], dada[k][quem])
            for j in quem[m]:
                if len(reais) == 0:
                    todas.append(nota[k][j]); acertos.append(0); continue
                o = iou(torch.tensor(dada[k][j])[None], torch.tensor(reais[:, :4])).numpy()
                livre = np.where(vale & ~usada, o, 0); b = livre.argmax()
                if livre[b] >= corte:
                    usada[b] = True; todas.append(nota[k][j]); acertos.append(1)
                elif (np.where(~vale, o, 0).max() < 0.3) and dada[k][j][3] - dada[k][j][1] >= menor * 0.8:
                    todas.append(nota[k][j]); acertos.append(0)
    ordem = np.argsort(-np.array(todas)); a = np.array(acertos)[ordem]; notas = np.array(todas)[ordem]
    prec, cob = np.cumsum(a) / np.arange(1, len(a) + 1), np.cumsum(a) / total
    env = np.maximum.accumulate(prec[::-1])[::-1]; ap = float(np.sum(np.diff(np.r_[0, cob]) * env))
    f1 = 2 * prec * cob / (prec + cob + 1e-9); b = f1.argmax()
    return ap, float(notas[b]), float(prec[b]), float(cob[b])


@torch.no_grad()
def media_que_alonga(medias, atuais, passo):
    """Média móvel dos pesos. Começa curta, para não carregar os pesos sorteados do início, e alonga até 0,998."""
    k = min(0.998, (1 + int(passo)) / (10 + int(passo)))
    for m, a in zip(medias, atuais):
        m.copy_(m * k + a * (1 - k)) if m.is_floating_point() else m.copy_(a)


if __name__ == "__main__":
    epocas = int(sys.argv[1]) if len(sys.argv) > 1 else 120
    pico = float(sys.argv[2]) if len(sys.argv) > 2 else 6e-3
    arquivo = sys.argv[3] if len(sys.argv) > 3 else "rede.pt"
    torch.manual_seed(0); np.random.seed(0)
    fotos, cx, tam = carregar("train"); prova = carregar("val"); menor_prova = [v[:1000] for v in prova]
    print(len(fotos), "fotos de treino,", len(prova[0]), "de prova", flush=True)
    f = rede().to(APARELHO); LOTE = 96; passos = epocas * (len(fotos) // LOTE)
    opt = torch.optim.AdamW(f.parameters(), pico, weight_decay=0.02)
    media = torch.optim.swa_utils.AveragedModel(f, multi_avg_fn=media_que_alonga, use_buffers=True)
    taxa = torch.optim.lr_scheduler.OneCycleLR(opt, pico, passos, pct_start=0.08)
    fotos, cx, tam = fotos.to(APARELHO), cx.to(APARELHO), tam.to(APARELHO); t0 = time.time()
    for e in range(epocas):
        f.train(); soma = 0.0
        for lote in torch.randperm(len(fotos), device=APARELHO).split(LOTE)[:len(fotos) // LOTE]:
            n = len(lote)
            x, c = recortar(fotos[lote], cx[lote], tam[lote], janela_sorteada(tam[lote]), (torch.rand(n, device=APARELHO) < 0.5).float())
            g = torch.exp(torch.randn(n, 1, 1, 1, device=APARELHO) * 0.35)            # sala escura, sala clara
            x = 255 * (x / 255).clamp(0, 1) ** g
            x = ((x - 114) * torch.empty(n, 1, 1, 1, device=APARELHO).uniform_(0.6, 1.3) + 114 + 12 * torch.randn(n, 1, 1, 1, device=APARELHO) + 4 * torch.randn_like(x)).clamp(0, 255)
            custo = perda(f((x - 128) / 128), c)
            opt.zero_grad(); custo.backward(); torch.nn.utils.clip_grad_norm_(f.parameters(), 5); opt.step(); taxa.step(); media.update_parameters(f)
            soma += custo.detach()
        if e % 10 == 9 or e in (1, 3, 5, 7, epocas - 1):
            media.eval()
            with torch.no_grad():
                r = medir(lambda x: media((x - 128) / 128), menor_prova)
                f.eval(); d = medir(lambda x: f((x - 128) / 128), menor_prova)
            print(f"época {e + 1:3}  perda {float(soma) / (len(fotos) // LOTE):.3f}  AP50 {r[0]:.3f} (sem a média {d[0]:.3f})  {time.time() - t0:.0f} s", flush=True)
            torch.save(media.module.state_dict(), DADOS / arquivo)
    with torch.no_grad():
        print("prova inteira: AP50 %.3f, limiar %.2f, precisão %.2f, cobertura %.2f" % medir(lambda x: media((x - 128) / 128), prova))
