import { br } from '../palco.js';
import { ALTURA, LARGURA, medidas } from './_rede-gente.js';

export const descricao = 'Dois baldes de memória, A e B, e a foto ao lado. A cada camada, a rede lê de um balde e escreve no outro. O balde que recebe a camada nova apaga o que tinha antes.';
export const dica = 'Avance camada por camada. Quem é lido fica laranja, quem é escrito fica turquesa. Repare que nunca é preciso guardar mais de duas camadas.';
export const opcoes = { camera: [0.6, -8.4, 3.5], alvo: [0, 0, 1.15], proporcao: 1.55 };
export const estatica = true;

const CAMADAS = medidas(), FOTO = LARGURA * ALTURA, Z = 2.5 / 49152; // m de desenho por byte
const nomes = { cheia: '3 × 3', fundo: '3 × 3 por canal', ponto: '1 × 1' };

export default function (p) {
  const { COR, THREE } = p, L = 1.25, X = [-2.3, 0, 2.3];
  p.piso(12, 24);
  const topo = [FOTO, ...[0, 1].map((r) => Math.max(...CAMADAS.filter((_, i) => i % 2 === r).map((c) => c.bytes)))];
  const baldes = X.map((x, i) => {
    const h = topo[i] * Z, q = L / 2 + 0.03;
    for (const z of [0, h]) p.linha([[x - q, -q, z], [x + q, -q, z], [x + q, q, z], [x - q, q, z], [x - q, -q, z]], COR.apagado, 2);
    for (const [a, b] of [[-q, -q], [q, -q], [q, q], [-q, q]]) p.linha([[x + a, b, 0], [x + a, b, h]], COR.apagado, 2);
    p.rotulo(['foto', 'balde A', 'balde B'][i], [x, -q, -0.2], COR.claro);
    const agua = p.caixote(L, L, 1, COR.turquesa); agua.position.x = x;
    return { agua, r: p.rotulo('', [x, 0, h + 0.25], COR.apagado) };
  });
  const seta = p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.035);
  const passo = p.faixa('Camada', { min: 1, max: CAMADAS.length, passo: 1, valor: 1, aoMudar: mostrar });
  const lt = p.leitura('Olha'), ls = p.leitura('Escreve'), lm = p.leitura('Guardando tudo'), lb = p.leitura('Com dois baldes');

  function mostrar() {
    const k = passo.valor - 1, c = CAMADAS[k], escreve = 1 + (k % 2), le = k === 0 ? 0 : 3 - escreve;
    const nivel = [FOTO, 0, 0]; for (let i = 0; i <= k; i++) nivel[1 + (i % 2)] = CAMADAS[i].bytes;
    baldes.forEach(({ agua, r }, i) => {
      agua.visible = nivel[i] > 0; agua.scale.z = Math.max(1e-3, nivel[i] * Z); agua.position.z = agua.scale.z / 2;
      agua.material.color.setHex(i === escreve ? COR.turquesa : i === le ? COR.laranja : COR.risco);
      r.texto(nivel[i] ? `${br(nivel[i], 0)} bytes` : 'vazio');
    });
    const de = X[le], ate = X[escreve], s = Math.sign(ate - de), alto = Math.max(topo[le], topo[escreve]) * Z * 0.25 + 0.1;
    seta.mover([de + s * 0.72, -0.75, alto], [ate - s * 0.72, -0.75, alto]);
    lt(nomes[c.tipo]); ls(`${c.w} × ${c.h} × ${c.sai}`);
    lm(`${br((FOTO + CAMADAS.slice(0, k + 1).reduce((a, q) => a + q.bytes, 0)) / 1000, 0)} kB`); lb(`${br((topo[0] + topo[1] + topo[2]) / 1000, 0)} kB`);
    p.desenhar();
  }
  mostrar();
}
