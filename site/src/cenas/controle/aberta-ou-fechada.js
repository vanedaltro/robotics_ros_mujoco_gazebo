import { br } from '../palco.js';
import { grafico, repetir } from './_comum.js';

export const descricao = 'Dois carrinhos recebem a mesma ordem, 1 metro por segundo. Um manda força fixa, o outro mede a velocidade e corrige. Aos 20 segundos começa uma ladeira, e um gráfico mostra a velocidade dos dois.';
export const dica = 'Aumente a ladeira e compare os dois. Depois suba o ganho até 38 com leitura a cada 0,05 s, e repita com 0,5 s. Por fim, estrague o sensor.';
export const opcoes = { plano: true, altura: 3.3, alvo: [0, 0, 1.12], proporcao: 1.35 };

const M = 8, B = 2, T = 40, LADEIRA = 20, PISTA = 3.4;
/** O laço do capítulo, com a ladeira entrando aos 20 s. Devolve a velocidade a cada h segundos. */
export function simular({ fechada, Kp = 18, h = 0.05, ladeira = 1, leitura = 1 }) {
  let v = 0; const lista = [0];
  for (let k = 0; k < Math.round(T / h); k++) {
    const u = fechada ? Kp * (1 - leitura * v) : B;
    v += (h * (u - B * v - (k * h >= LADEIRA - 1e-9 ? ladeira : 0))) / M; lista.push(v);
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p;
  const pistas = [['aberta', 0.62, COR.laranja], ['fechada', 0, COR.turquesa]].map(([nome, z, cor]) => {
    const pista = p.adicionar(new THREE.Group()), carro = new THREE.Group(), corpo = p.caixote(0.36, 0.2, 0.13, cor), forca = p.seta([0, 0, 0], [0, 0, 1], COR.claro, 0.018); corpo.position.z = 0.15;
    const rodas = [-0.11, 0.11].map((x) => { const r = p.roda(0.07, 0.05, COR.claro), raio = p.caixote(0.02, 0.06, 0.11, COR.risco); r.position.set(x, -0.13, 0.07); r.add(raio); return r; });
    const chao = p.caixote(PISTA, 0.3, 0.03, COR.risco); chao.position.z = -0.015; carro.add(corpo, forca, ...rodas); pista.add(chao, carro); pista.position.z = z;
    p.rotulo(`malha ${nome}`, [-PISTA / 2, -0.2, z + 0.4], cor).center.set(0, 0.5);
    return { pista, carro, rodas, forca, x: 0 };
  });
  const g = grafico(p, { em: [-1.55, 0, 1.4], largura: 3.1, altura: 1.05, t: [0, T], v: [0, 1.6] });
  g.nivel(1, COR.amarelo); p.rotulo('velocidade', [-1.55, 0, 2.58]).center.set(0, 0.5); p.rotulo('pedido: 1 m/s', [1.55, 0, 2.18], COR.amarelo).center.set(1, 0.5);
  p.linha([g.ponto(LADEIRA, 0), g.ponto(LADEIRA, 1.6)], COR.apagado, 1.5, { tracejada: true }); p.rotulo('ladeira →', g.ponto(LADEIRA, 1.6)).center.set(-0.08, 0.5);
  const curvas = [g.curva(COR.laranja, 3), g.curva(COR.turquesa, 3)], pontos = [g.marca(COR.laranja, 0.018), g.marca(COR.turquesa, 0.018)];

  const muda = { aoMudar: () => p.recomecar() };
  const ladeira = p.faixa('Força da ladeira', { min: 0, max: 2, passo: 0.1, valor: 1, unidade: 'N', ...muda }), Kp = p.faixa('Ganho Kp', { min: 2, max: 60, passo: 2, valor: 18, unidade: 'N·s/m', ...muda });
  const passo = p.escolha('Leitura a cada', [[0.05, '0,05 s'], [0.5, '0,5 s']], muda), sensor = p.faixa('Sensor lê a menos', { min: 0, max: 20, passo: 5, valor: 0, unidade: '%', ...muda });
  const agora = p.leitura('Agora, na fechada'), plano = p.leitura('No plano (aberta, fechada)'), subida = p.leitura('Na ladeira (aberta, fechada)');
  let dados, h;
  const numero = (v) => (Math.abs(v) > 50 ? 'disparou' : `${br(v, 2)} m/s`);
  p.inicio(() => {
    h = Number(passo.valor); const leitura = 1 - sensor.valor / 100;
    dados = [false, true].map((fechada) => simular({ fechada, Kp: Kp.valor, h, ladeira: ladeira.valor, leitura }));
    dados.forEach((d, i) => { const n = Math.max(1, Math.round(0.1 / h)); curvas[i].dados(d.map((v, k) => [k * h, v]).filter((_, k) => k % n === 0)); pistas[i].x = 0; });
    const meio = Math.round(LADEIRA / h), par = (k) => dados.map((d) => numero(d.at(k))).join(' e '); plano(par(meio)); subida(par(-1));
  });
  let antes = 0;
  repetir(p, T, (t) => {
    const dt = Math.max(0, t - antes); antes = t; const k = Math.min(dados[0].length - 1, Math.floor(t / h + 1e-9)), inclina = t >= LADEIRA ? Math.asin(ladeira.valor / (M * 9.81)) : 0;
    pistas.forEach((q, i) => {
      const v = dados[i][k], u = i ? Kp.valor * (1 - (1 - sensor.valor / 100) * v) : B, vis = Math.max(-3, Math.min(3, v)); q.x += vis * dt * 0.5;
      const volta = PISTA - 0.5; q.carro.position.x = ((((q.x % volta) + volta) % volta) - volta / 2); q.rodas.forEach((r) => { r.rotation.y = q.x / 0.07; }); q.pista.rotation.y = -inclina;
      const s = Math.max(-0.5, Math.min(0.5, u * 0.07)); q.forca.mover([0, -0.15, 0.3], [s, -0.15, 0.3]); pontos[i].em(t, v);
    });
    agora(numero(dados[1][k]));
  }, { ritmo: 4 });
}
