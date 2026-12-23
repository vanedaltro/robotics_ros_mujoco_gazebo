import { br } from '../palco.js';
import { fotos } from './_vit.js';
import { quadro } from './_yolo.js';

export const descricao = 'Uma foto é cortada em pedaços quadrados. Os pedaços se afastam e entram em uma fila numerada. Mudar o tamanho do pedaço muda quantas fichas a fila tem.';
export const dica = 'Mude o corte e olhe a última conta: cada ficha olha para todas, então cortar cada lado em duas vezes mais pedaços multiplica as conversas por 16.';
export const opcoes = { plano: true, altura: 3.5, alvo: [0, 0, 0], proporcao: 1.2 };

const L = 2.4;
export default function (p) {
  const { COR, THREE } = p, { foto } = fotos[0], ouro = new THREE.Color(COR.amarelo), base = quadro(p, 64, L); base.visible = false; base.pintar((l, c) => { const v = foto[64 * l + c]; return [v, v, v]; });
  const jogos = Object.fromEntries([16, 8, 4].map((lado) => {
    const n = 64 / lado, g = p.adicionar(new THREE.Group()), pecas = Array.from({ length: n * n }, (_, k) => {
      const i = Math.floor(k / n), j = k % n, geo = new THREE.PlaneGeometry(L / n, L / n), uv = geo.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, (j + uv.getX(q)) / n, (n - 1 - i + uv.getY(q)) / n);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: base.material.map, side: 2 })); m.rotation.x = Math.PI / 2; g.add(m); return { m, i, j, k };
    }); return [lado, { g, n, pecas }];
  }));
  const r1 = p.rotulo('ficha 1', [0, 0, 0], COR.amarelo), r2 = p.rotulo('última ficha', [0, 0, 0], COR.amarelo), marca = p.linha([], ouro.getHex(), 3);
  let corte = 1; const LADOS = [16, 8, 4], botao = p.botao('Pedaço: 8 × 8', () => { corte = (corte + 1) % 3; botao.textContent = `Pedaço: ${LADOS[corte]} × ${LADOS[corte]}`; p.recomecar(); }, { destaque: true });
  const lf = p.leitura('Fichas'), lc = p.leitura('Quem olha × para quem');
  function mostrar(t) {
    const { n, pecas } = jogos[LADOS[corte]], colunas = n * 2, passo = 3.4 / colunas, esc = (passo * 0.82) / (L / n), suave = (v) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
    for (const q of Object.values(jogos)) q.g.visible = q.n === n;
    const abre = suave((t - 0.6) / 1.2), ultimo = pecas.length - 1;
    for (const { m, i, j, k } of pecas) {
      const vai = suave((t - 2 - (2.2 * k) / pecas.length) / 0.9), x0 = ((j - (n - 1) / 2) * L * (1 + 0.16 * abre)) / n, z0 = (((n - 1) / 2 - i) * L * (1 + 0.16 * abre)) / n, linhas = n / 2, x1 = ((k % colunas) - (colunas - 1) / 2) * passo, z1 = ((linhas - 1) / 2 - Math.floor(k / colunas)) * passo * 1.25;
      m.position.set(x0 + vai * (x1 - x0), 0, z0 + vai * (z1 - z0) + 0.35 * Math.sin(Math.PI * vai)); m.scale.setScalar(1 + vai * (esc - 1));
    }
    const fim = t > 5.3, a = pecas[0].m.position, b = pecas[ultimo].m.position; r1.visible = r2.visible = marca.visible = fim; r1.position.set(a.x + 0.12, 0, a.z + passo * 0.6 + 0.12); r2.position.set(b.x - 0.2, 0, b.z - passo * 0.6 - 0.12);
    lf(br(n * n, 0)); lc(br(n ** 4, 0));
  }
  p.inicio(() => mostrar(0)); p.quadro((t) => mostrar(t));
}
