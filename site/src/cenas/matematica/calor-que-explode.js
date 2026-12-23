import { br } from '../palco.js';

export const descricao = 'Temperatura ao longo de uma barra de 10 centímetros. A curva turquesa usa passos bem finos; os pontos laranja usam o passo escolhido, e explodem em zigue-zague quando ele passa do limite.';
export const dica = 'O limite é Δt = 0,125 s, ou seja, r = 0,5. Fique um pouco abaixo e depois um pouco acima: o erro troca de sinal a cada passo e cresce.';
export const opcoes = { plano: true, altura: 6.8, alvo: [2.25, 0, 0.75] };

const FATIAS = 20, DX = 0.1 / FATIAS, ALFA = 1e-4, FINO = 0.01, TETO = 78;
const naTela = (j, u) => [(5 * j) / FATIAS, 0, u / 20]; // 10 cm viram 5 unidades; 20 °C, uma

function passo(u, dt) {
  const r = (ALFA * dt) / (DX * DX);
  return u.map((v, j) => (j === 0 || j === FATIAS ? 0 : v + r * (u[j - 1] - 2 * v + u[j + 1])));
}

export default function (p) {
  const { COR } = p;
  let fina, grossa, relogio, falta, explodiu;
  p.linha([naTela(0, 0), naTela(FATIAS, 0)], COR.apagado, 1.5);
  p.linha([naTela(0, -40), naTela(0, 70)], COR.apagado, 1.5);
  for (const u of [-30, 0, 30, 60]) p.rotulo(`${br(u, 0)} °C`, [-0.45, 0, u / 20]);
  p.rotulo('10 cm', naTela(FATIAS, -46)); p.rotulo('5 cm', naTela(FATIAS / 2, -46));
  const curva = p.linha([], COR.turquesa, 4), zigue = p.linha([], COR.laranja, 2);
  const pontos = Array.from({ length: FATIAS + 1 }, () => p.bola(0.06, COR.laranja));
  const aviso = p.rotulo('explodiu', naTela(17, 72), COR.vermelho);

  const dt = p.faixa('Passo Δt', { min: 0.02, max: 0.16, passo: 0.005, valor: 0.1, unidade: 's', aoMudar: () => p.recomecar() });
  const razao = p.leitura('r = αΔt/Δx²'), maior = p.leitura('Maior |u|'), tempo = p.leitura('Tempo');

  p.inicio(() => {
    fina = Array.from({ length: FATIAS + 1 }, (_, j) => (Math.abs(j - FATIAS / 2) <= 1 ? 60 : 0));
    grossa = fina.slice(); relogio = 0; falta = 0; explodiu = false;
  });
  p.fisica(FINO, (h) => {
    if (explodiu) return;
    fina = passo(fina, h); relogio += h; falta += h;
    if (falta < dt.valor - 1e-9) return;
    falta -= dt.valor;
    grossa = passo(grossa, dt.valor);
    explodiu = Math.max(...grossa.map(Math.abs)) > TETO;
  });
  p.quadro(() => {
    curva.pontos(fina.map((u, j) => naTela(j, u)));
    // Fora do quadro não ajuda ninguém: o desenho para no teto, a leitura não.
    const vista = grossa.map((u, j) => naTela(j, Math.max(-40, Math.min(TETO, u))));
    zigue.pontos(vista); pontos.forEach((b, j) => b.position.set(vista[j][0], -1, vista[j][2]));
    aviso.visible = explodiu;
    razao(br((ALFA * dt.valor) / (DX * DX), 2)); tempo(`${br(relogio, 1)} s`);
    maior(`${br(Math.max(...grossa.map(Math.abs)), 1)} °C`);
  });
}
