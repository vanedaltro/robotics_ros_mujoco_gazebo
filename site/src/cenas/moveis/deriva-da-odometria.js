import { br } from '../palco.js';
import { baseDiferencial, graus } from './_comum.js';

export const descricao = 'Um robô anda 5 metros achando que vai reto. O fantasma mostra onde ele acha que está; o robô de verdade se afasta porque uma roda é maior.';
export const dica = 'O fantasma turquesa é a conta dos encoders. O laranja é o robô. O desvio cresce com o quadrado da distância: na metade do caminho ele ainda é só um quarto.';
export const opcoes = { camera: [6.1, -3.5, 2.7], alvo: [3, 0, 0] };

const R = 0.1, D = 0.4, METROS = 5, V = 1.4; // V é só o ritmo do filme, em m/s

export default function (p) {
  const { COR } = p;
  const piso = p.piso(14, 28); piso.position.x = 2.5;
  const real = baseDiferencial(p, COR.laranja), conta = baseDiferencial(p, COR.turquesa, true);
  const trilhaR = p.linha([], COR.laranja, 4), trilhaC = p.linha([], COR.turquesa, 3, { tracejada: true });
  const vao = p.linha([], COR.vermelho, 3), nome = p.rotulo('', [0, 0, 0], COR.vermelho);
  for (let i = 0; i <= METROS; i++) p.rotulo(`${i} m`, [i, -0.45, 0]);

  const erro = p.faixa('Raio direito maior', { min: -2, max: 3, passo: 0.1, valor: 1, unidade: '%', aoMudar: () => p.recomecar() });
  const lerX = p.leitura('A conta diz que andou'), lerP = p.leitura('Rumo de verdade'), lerY = p.leitura('Desvio lateral');

  // Arco exato: as duas rodas giram igual, mas a direita rende mais chão.
  const pose = (s) => {
    const e = erro.valor / 100, avanco = s * (1 + e / 2), psi = (s * e) / D;
    return Math.abs(psi) < 1e-9 ? [avanco, 0, 0] : [(avanco / psi) * Math.sin(psi), (avanco / psi) * (1 - Math.cos(psi)), psi];
  };
  p.quadro((t) => {
    const s = Math.min(METROS, V * t), [x, y, psi] = pose(s);
    real.robo.position.set(x, y, 0); real.robo.rotation.z = psi; conta.robo.position.x = s;
    for (const roda of [...real.rodas, ...conta.rodas]) roda.rotation.y = s / R;
    trilhaR.pontos(s ? Array.from({ length: 41 }, (_, i) => { const [a, b] = pose((s * i) / 40); return [a, b, 0.008]; }) : []);
    trilhaC.pontos(s ? [[0, 0, 0.006], [s, 0, 0.006]] : []);
    const visivel = Math.abs(y) > 0.02;
    vao.pontos(visivel ? [[s, 0, 0.32], [s, y, 0.32]] : []); nome.visible = visivel;
    nome.texto(`${br(100 * Math.abs(y), 1)} cm`); nome.position.set(s, y / 2, 0.5);
    lerX(`${br(s, 2)} m`); lerP(`${br(graus(psi), 2)}°`); lerY(`${br(100 * y, 1)} cm`);
  });
}
