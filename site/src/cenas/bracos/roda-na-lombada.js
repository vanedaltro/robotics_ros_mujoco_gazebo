import { br, limitar } from '../palco.js';

export const descricao = 'Duas rodas passam pela mesma lombada. A turquesa pode sair do chão. A laranja é obrigada pela conta a ficar encostada, e uma seta mostra a força que o chão faria nela.';
export const dica = 'Aumente a velocidade até a seta virar para baixo e ficar vermelha: é a conta inventando cola. Nesse mesmo instante a roda turquesa decola.';
export const opcoes = { plano: true, altura: 1.45, alvo: [0.75, 0, 0.28], proporcao: 2.3 };

export const MASSA = 5, ALTURA = 0.08, G = 9.81; // com 5 kg, cada newton de apoio dá 0,2 m/s², como no capítulo
const LENTO = 0.22, DE = -0.7, ATE = 2.4, RAIO = 0.11, DT = 0.0005, W = 2 * Math.PI;
export const chao = (x) => (x > 0 && x < 1 ? (ALTURA / 2) * (1 - Math.cos(W * x)) : 0);
/** Normal que o chão precisaria fazer para a roda acompanhar o perfil, em N. */
export const normal = (x, v) => MASSA * (G + (x > 0 && x < 1 ? (ALTURA / 2) * W * W * Math.cos(W * x) * v * v : 0));
/** A roda de verdade: apoiada enquanto a normal é positiva, em queda livre depois. Itens [x, z, apoiada]. */
export function passagem(v) {
  const lista = []; let voa = false, z = 0, vz = 0;
  for (let x = DE; x <= ATE; x += v * DT) {
    if (!voa && normal(x, v) < 0) { voa = true; z = chao(x); vz = (ALTURA / 2) * W * Math.sin(W * x) * v; }
    else if (voa) { z += vz * DT; vz -= G * DT; if (z <= chao(x)) voa = false; } if (!voa) z = chao(x);
    lista.push([x, z, !voa]);
  }
  return lista;
}

export default function (p) {
  const { COR } = p, perfil = Array.from({ length: 141 }, (_, i) => -1.6 + i * 0.035), DESCE = -0.36;
  [[0.12, COR.turquesa], [DESCE, COR.laranja]].forEach(([z0]) => p.linha(perfil.map((x) => [x, 0.2, z0 + chao(x)]), COR.claro, 4));
  const roda = (cor) => { const r = p.roda(RAIO, 0.05, cor), raio = p.malha(new p.THREE.BoxGeometry(1.7 * RAIO, 0.06, 0.02), COR.claro); r.add(raio); return r; }, livre = roda(COR.turquesa), presa = roda(COR.laranja), rastro = p.linha([], COR.turquesa, 2, { tracejada: true });
  const forca = p.seta([0, 0, 0], [0, 0, 1], COR.amarelo, 0.014), nomeL = p.rotulo('pode sair do chão', [-0.85, 0, 0.5], COR.turquesa), nomeP = p.rotulo('obrigada a encostar', [-0.85, 0, 0], COR.laranja); nomeL.center.set(0, 0.5); nomeP.center.set(0, 0.5);
  const v = p.faixa('Velocidade', { min: 1, max: 4.5, passo: 0.1, valor: 3.5, unidade: 'm/s', aoMudar: () => p.recomecar() }), ln = p.leitura('Força do chão na laranja'), lm = p.leitura('Menor força pedida'), lv = p.leitura('Maior altura sobre o chão');
  let t, dados; p.inicio(() => { t = 0; dados = passagem(v.valor); lm(`${br(normal(0.5, v.valor), 1)} N`); lv(`${br(100 * Math.max(...dados.map(([x, z]) => z - chao(x))), 1)} cm`); });
  p.quadro((_, dt) => {
    t += dt * LENTO; if (t > (ATE - DE) / v.valor + 0.15) t = 0; const k = limitar(Math.round(t / DT), 0, dados.length - 1), [x, z] = dados[k], N = normal(x, v.valor), zc = DESCE + chao(x);
    livre.position.set(x, 0, 0.12 + z + RAIO); presa.position.set(x, 0, zc + RAIO); livre.rotation.y = presa.rotation.y = x / RAIO;
    rastro.pontos(dados.slice(0, k + 1).filter((_, i) => i % 12 === 0).map(([a, b]) => [a, 0.1, 0.12 + b + RAIO]));
    const fim = limitar(N * 0.0022, -0.28, 0.42); forca.mover([x, -0.3, zc], [x, -0.3, zc + fim]); forca.children.forEach((m) => m.material.color.set(N < 0 ? COR.vermelho : COR.amarelo)); ln(N < 0 ? `${br(N, 1)} N: puxa` : `${br(N, 1)} N`);
  });
}
