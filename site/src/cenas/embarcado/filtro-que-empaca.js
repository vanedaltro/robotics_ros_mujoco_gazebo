import { br } from '../palco.js';

export const descricao = 'Dois ponteiros presos no mesmo eixo. O laranja é o sensor. O turquesa é um filtro feito com números inteiros, que persegue o laranja e para antes de chegar.';
export const dica = 'Com zero bits a mais, o filtro para em 85 e não anda mais. Aumente os bits e veja a fresta sumir. Mude o sensor para testar na descida.';
export const opcoes = { camera: [0.6, -4.6, 1.5], alvo: [0, 0, 0.75], proporcao: 1.5 };

const ANGULO = (u) => (Math.PI * (140 - u)) / 200, R = 1.75; // 100 unidades = 90°

export default function (p) {
  const { COR, THREE } = p, ponta = (u, r) => [r * Math.cos(ANGULO(u)), 0.09, r * Math.sin(ANGULO(u))];
  p.piso(8, 16);
  p.linha(Array.from({ length: 61 }, (_, k) => ponta(2 * k, R)), COR.apagado, 2);
  for (let u = 0; u <= 120; u += 10) { p.linha([ponta(u, R - 0.05), ponta(u, R + 0.05)], COR.apagado, 2); if (u % 20 === 0) p.rotulo(`${u}`, ponta(u, R + 0.2), COR.apagado); }
  const barra = (cor, larg, y) => { const g = new THREE.Group(), m = p.caixote(R - 0.1, 0.06, larg, cor); m.position.set((R - 0.1) / 2, y, 0); g.add(m); return p.adicionar(g); };
  const sensor = barra(COR.laranja, 0.05, 0.05), filtro = barra(COR.turquesa, 0.11, -0.05);
  const eixo = p.roda(0.13, 0.28, COR.claro), fresta = p.linha([], COR.vermelho, 6);
  eixo.position.z = 0;
  let alvo, estado;
  const bits = p.faixa('Bits a mais no filtro', { min: 0, max: 6, passo: 1, valor: 0, aoMudar: () => p.recomecar() });
  p.botao('Mudar o sensor', () => { alvo = alvo === 100 ? 20 : 100; }, { destaque: true });
  const ls = p.leitura('Sensor'), lf = p.leitura('Filtro'), lq = p.leitura('Falta');
  p.inicio(() => { alvo = 100; estado = 0; });
  p.fisica(0.05, () => { estado += Math.trunc((alvo * 2 ** bits.valor - estado) / 16); }); // o mesmo que o C++ faz com int32_t
  p.quadro(() => {
    const v = estado / 2 ** bits.valor, falta = alvo - v, parado = Math.trunc((alvo * 2 ** bits.valor - estado) / 16) === 0;
    sensor.rotation.y = -ANGULO(alvo); filtro.rotation.y = -ANGULO(v);
    fresta.pontos(parado && falta ? Array.from({ length: 13 }, (_, k) => ponta(v + (falta * k) / 12, R)) : []);
    ls(`${alvo}`); lf(br(v, 2)); lq(`${br(Math.abs(falta), 2)}${parado ? ', e parou' : ''}`);
  });
}
