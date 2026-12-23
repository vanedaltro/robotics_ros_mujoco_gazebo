import { br } from '../palco.js';
import { radianos } from './_comum.js';

export const descricao = 'Um braço de três juntas com um referencial em cada uma. Um referencial laranja percorre a tabela de Denavit e Hartenberg, um movimento de cada vez.';
export const dica = 'Em cada quadro, vermelho é x, turquesa é y e azul é z. Confira: o z azul fica sempre em cima do eixo da junta seguinte.';
export const opcoes = { proporcao: 1.3, camera: [0.93, -0.42, 0.56], alvo: [0.02, 0.12, 0.2], zoom: true };

const TORCE = Math.PI / 2;
const NOMES = ['gira θ em z', 'anda d em z', 'anda a em x', 'torce α em x'];
/** Linhas θ, d, a, α do capítulo, em metros e radianos. */
export const tabela = (q) => [[q[0], 0.1, 0, TORCE], [q[1], 0, 0.3, 0], [q[2], 0, 0.2, 0]];

/** Transformação depois de `s` movimentos da tabela (12 no total). A parte quebrada de s é um movimento pela metade. */
export function percorrer(THREE, q, s) {
  const T = new THREE.Matrix4(), M = new THREE.Matrix4();
  tabela(q).flat().forEach((valor, i) => {
    const v = valor * Math.min(1, Math.max(0, s - i));
    T.multiply([() => M.makeRotationZ(v), () => M.makeTranslation(0, 0, v), () => M.makeTranslation(v, 0, 0), () => M.makeRotationX(v)][i % 4]());
  });
  return T;
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(2, 20);
  const quadro = (tamanho, grossura, cores = [COR.vermelho, COR.turquesa, COR.azul]) => {
    const g = new THREE.Group();
    cores.forEach((cor, i) => { const fim = [0, 0, 0]; fim[i] = tamanho; g.add(p.seta([0, 0, 0], fim, cor, grossura)); });
    g.matrixAutoUpdate = false;
    return p.adicionar(g);
  };
  const quadros = [0, 1, 2, 3].map(() => quadro(0.09, 0.0028));
  const viajante = quadro(0.13, 0.004), casca = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 16), p.material(COR.laranja));
  viajante.add(casca);
  const elos = [0.024, 0.017, 0.014].map((raio) => p.malha(new THREE.CylinderGeometry(raio, raio, 1, 24), COR.claro, { transparent: true, opacity: 0.35, depthWrite: false }));
  const nomes = ['base', 'ombro', 'cotovelo', 'ponta'].map((n) => p.rotulo(n));

  const q = [['Base q₁', 90], ['Ombro q₂', 0], ['Cotovelo q₃', 90]].map(([nome, valor]) => p.faixa(nome, { min: -180, max: 180, passo: 5, valor, unidade: '°', casas: 0 }));
  let s = 0, meta = 0;
  p.botao('Próximo movimento', () => { meta = meta >= 12 ? 0 : meta + 1; if (meta === 0) s = 0; }, { destaque: true });
  const linha = p.leitura('Movimento da tabela'), ponta = p.leitura('Ponta (x; y; z)');
  p.inicio(() => { s = meta = 0; });

  p.quadro((_, dt) => {
    // Com a cena pausada não há tempo para animar: o quadro vai direto ao destino.
    s = p.tocando ? Math.min(meta, s + 1.6 * dt) : meta;
    const angulos = q.map((f) => radianos(f.valor));
    const onde = quadros.map((g, i) => { g.matrix.copy(percorrer(THREE, angulos, 4 * i)); return new THREE.Vector3().setFromMatrixPosition(g.matrix); });
    viajante.matrix.copy(percorrer(THREE, angulos, s));
    elos.forEach((elo, i) => {
      const d = onde[i + 1].clone().sub(onde[i]);
      elo.position.copy(onde[i]).addScaledVector(d, 0.5);
      elo.scale.y = d.length();
      elo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    });
    nomes.forEach((r, i) => r.position.copy(onde[i]).add(new THREE.Vector3(0.02, -0.05, -0.025)));
    const i = Math.max(0, meta - 1), valor = tabela(angulos).flat()[i];
    linha(meta === 0 ? 'ainda na base' : `${1 + Math.floor(i / 4)}ª linha: ${NOMES[i % 4]} (${i % 4 === 0 || i % 4 === 3 ? `${br((valor * 180) / Math.PI, 0)}°` : `${br(valor, 2)} m`})`);
    ponta(`(${onde[3].toArray().map((v) => br(v, 2)).join('; ')}) m`);
  });
}
